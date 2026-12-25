package com.future.demo.binlog;

import com.github.shyiko.mysql.binlog.BinaryLogClient;
import com.github.shyiko.mysql.binlog.event.EventHeader;
import com.github.shyiko.mysql.binlog.event.EventHeaderV4;
import com.github.shyiko.mysql.binlog.event.EventType;

import java.io.IOException;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.AtomicReference;

/**
 * 基于 mysql-binlog-connector-java，按 Unix 时间戳查找 binlog 文件与位置。
 * <p>
 * 复制到其他项目：只需复制本文件，并引入以下依赖：
 * <ul>
 *   <li>com.github.shyiko:mysql-binlog-connector-java</li>
 *   <li>org.mariadb.jdbc:mariadb-java-client（MySQL 可换 mysql-connector-j，并设置 jdbcUrl）</li>
 * </ul>
 * <pre>{@code
 * BinlogPositionFinder finder = new BinlogPositionFinder(
 *     BinlogPositionFinder.Config.builder()
 *         .host("127.0.0.1").port(3306)
 *         .username("root").password("secret")
 *         .build()
 * );
 * Result result = finder.findByDurationBeforeNow(Duration.ofMinutes(30));
 * System.out.println(result.getPosition());
 *
 * // 需要进度输出时，传入 ConsoleProgressListener：
 * // new BinlogPositionFinder(config, new BinlogPositionFinder.ConsoleProgressListener())
 * }</pre>
 */
public final class BinlogPositionFinder {

    private final Config config;
    private final ProgressListener progressListener;

    public BinlogPositionFinder(Config config) {
        this(config, null);
    }

    public BinlogPositionFinder(Config config, ProgressListener progressListener) {
        this.config = config;
        this.progressListener = progressListener;
    }

    public Result findByDurationBeforeNow(Duration offset) throws Exception {
        long targetTimestampSeconds = toEpochSeconds(System.currentTimeMillis() - offset.toMillis());
        return findByTimestampSeconds(targetTimestampSeconds);
    }

    public Result findByTimestampMillis(long epochMillis) throws Exception {
        return findByTimestampSeconds(toEpochSeconds(epochMillis));
    }

    public Result findByTimestampSeconds(long targetTimestampSeconds) throws Exception {
        targetTimestampSeconds = toEpochSeconds(targetTimestampSeconds);

        List<String> binlogFiles = queryBinlogFiles();
        if (binlogFiles.isEmpty()) {
            throw new IllegalStateException("无 binlog 文件，请确认 log_bin 已启用");
        }

        MasterStatus masterStatus = queryMasterStatus();
        notifyMasterStatus(masterStatus);
        notifyScanStart(targetTimestampSeconds);

        List<String> searchOrder = resolveSearchOrder(binlogFiles);

        Position fallback = null;
        ScanResult lastScanResult = null;
        for (String filename : searchOrder) {
            ScanResult scanResult = scanBinlogFile(filename, targetTimestampSeconds, masterStatus);
            lastScanResult = scanResult;
            if (scanResult.matched != null) {
                return new Result(scanResult.matched, targetTimestampSeconds, true);
            }
            fallback = scanResult.fallback;
            if (scanResult.oldestTimestamp > 0 && scanResult.oldestTimestamp > targetTimestampSeconds) {
                continue;
            }
            break;
        }

        if (fallback == null) {
            throw new IllegalStateException("未找到任何 binlog 事件，请确认 binlog 已启用且有数据");
        }

        notifyApproximateResult(lastScanResult, targetTimestampSeconds, fallback);
        return new Result(fallback, targetTimestampSeconds, false);
    }

    public static long toEpochSeconds(long raw) {
        if (raw <= 0) {
            return raw;
        }
        if (raw > 4_102_444_800L) {
            return raw / 1000;
        }
        return raw;
    }

    public static LocalDateTime toLocalDateTime(long epochSeconds) {
        if (epochSeconds <= 0) {
            return null;
        }
        return LocalDateTime.ofInstant(
                Instant.ofEpochSecond(toEpochSeconds(epochSeconds)),
                ZoneId.systemDefault()
        );
    }

    // -------------------------------------------------------------------------
    // 内部实现
    // -------------------------------------------------------------------------

    private List<String> resolveSearchOrder(List<String> binlogFiles) {
        if (config.getScanMode() == Config.ScanMode.ALL_FILES_OLDEST_FIRST) {
            return new ArrayList<>(binlogFiles);
        }
        List<String> searchOrder = new ArrayList<>(binlogFiles);
        Collections.reverse(searchOrder);
        int limit = config.getMaxRecentFilesToScan();
        if (limit > 0 && searchOrder.size() > limit) {
            searchOrder = searchOrder.subList(0, limit);
        }
        return searchOrder;
    }

    private ScanResult scanBinlogFile(String filename, long targetTimestampSeconds, MasterStatus masterStatus)
            throws IOException {
        BinaryLogClient client = new BinaryLogClient(
                config.getHost(), config.getPort(), config.getUsername(), config.getPassword()
        );
        client.setBinlogFilename(filename);
        client.setBinlogPosition(4);
        client.setKeepAlive(false);

        AtomicReference<Position> matched = new AtomicReference<>();
        AtomicReference<Position> oldest = new AtomicReference<>();
        AtomicReference<Position> latest = new AtomicReference<>();
        AtomicReference<Position> lastBeforeTarget = new AtomicReference<>();
        AtomicLong eventCount = new AtomicLong();
        AtomicLong lastProgressTime = new AtomicLong();
        AtomicLong lastEventTimeMs = new AtomicLong(System.currentTimeMillis());
        AtomicLong oldestTimestamp = new AtomicLong();
        AtomicLong newestTimestamp = new AtomicLong();
        AtomicReference<String> lastFilename = new AtomicReference<>(filename);
        long startTimeMs = System.currentTimeMillis();

        notifyFileScanStart(filename);

        ScheduledExecutorService watchdog = Executors.newSingleThreadScheduledExecutor(r -> {
            Thread t = new Thread(r, "binlog-idle-watchdog");
            t.setDaemon(true);
            return t;
        });
        watchdog.scheduleAtFixedRate(() -> {
            if (matched.get() != null) {
                return;
            }
            long idleMs = System.currentTimeMillis() - lastEventTimeMs.get();
            if (idleMs < config.getIdleDisconnectMs()) {
                return;
            }
            Position tail = latest.get();
            notifyIdleDisconnect(tail, idleMs / 1000);
            disconnectQuietly(client);
        }, 1, 1, TimeUnit.SECONDS);

        client.registerEventListener(event -> {
            lastEventTimeMs.set(System.currentTimeMillis());
            EventHeader header = event.getHeader();
            long count = eventCount.incrementAndGet();

            if (header.getEventType() == EventType.FORMAT_DESCRIPTION) {
                return;
            }
            if (!(header instanceof EventHeaderV4)) {
                return;
            }

            EventHeaderV4 headerV4 = (EventHeaderV4) header;
            String currentFile = client.getBinlogFilename();
            long position = headerV4.getPosition();
            long eventTimestamp = toEpochSeconds(header.getTimestamp());

            if (currentFile == null || currentFile.isEmpty() || position <= 0) {
                return;
            }

            Position current = new Position(currentFile, position, toLocalDateTime(eventTimestamp));
            oldest.compareAndSet(null, current);
            latest.set(current);
            if (eventTimestamp > 0) {
                oldestTimestamp.compareAndSet(0, eventTimestamp);
                newestTimestamp.set(eventTimestamp);
                if (eventTimestamp < targetTimestampSeconds) {
                    lastBeforeTarget.set(current);
                }
            }

            maybeNotifyProgress(
                    count, currentFile, position, eventTimestamp,
                    targetTimestampSeconds, oldestTimestamp.get(),
                    startTimeMs, lastProgressTime, lastFilename, false
            );

            if (eventTimestamp > 0 && eventTimestamp >= targetTimestampSeconds) {
                matched.set(current);
                maybeNotifyProgress(
                        count, currentFile, position, eventTimestamp,
                        targetTimestampSeconds, oldestTimestamp.get(),
                        startTimeMs, lastProgressTime, lastFilename, true
                );
                disconnectQuietly(client);
                return;
            }

            if (filename.equals(masterStatus.file) && position >= masterStatus.position) {
                disconnectQuietly(client);
            }
        });

        try {
            client.connect();
        } finally {
            watchdog.shutdownNow();
        }

        if (matched.get() == null && latest.get() != null) {
            maybeNotifyProgress(
                    eventCount.get(), latest.get().getFilename(), latest.get().getPosition(),
                    newestTimestamp.get(), targetTimestampSeconds, oldestTimestamp.get(),
                    startTimeMs, lastProgressTime, lastFilename, false
            );
        }

        Position fallback = lastBeforeTarget.get();
        if (fallback == null) {
            fallback = latest.get() != null ? latest.get() : oldest.get();
        }

        return new ScanResult(
                matched.get(),
                fallback,
                oldestTimestamp.get(),
                newestTimestamp.get()
        );
    }

    private List<String> queryBinlogFiles() throws SQLException {
        List<String> files = new ArrayList<>();
        try (Connection conn = openConnection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery("SHOW BINARY LOGS")) {
            while (rs.next()) {
                files.add(rs.getString("Log_name"));
            }
        }
        return files;
    }

    private MasterStatus queryMasterStatus() throws SQLException {
        try (Connection conn = openConnection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery("SHOW MASTER STATUS")) {
            if (!rs.next()) {
                throw new IllegalStateException("SHOW MASTER STATUS 无结果");
            }
            return new MasterStatus(rs.getString("File"), rs.getLong("Position"));
        }
    }

    private Connection openConnection() throws SQLException {
        return DriverManager.getConnection(config.getJdbcUrl(), config.getUsername(), config.getPassword());
    }

    private void maybeNotifyProgress(
            long eventCount, String filename, long position, long eventTimestamp,
            long targetTimestampSeconds, long oldestTimestamp,
            long startTimeMs, AtomicLong lastProgressTime, AtomicReference<String> lastFilename,
            boolean finished
    ) {
        if (progressListener == null) {
            return;
        }
        long now = System.currentTimeMillis();
        boolean intervalReached = now - lastProgressTime.get() >= config.getProgressIntervalMs();
        boolean countReached = eventCount % config.getProgressEventInterval() == 0;
        boolean fileChanged = !filename.equals(lastFilename.get());
        if (!finished && !intervalReached && !countReached && !fileChanged) {
            return;
        }
        lastProgressTime.set(now);
        lastFilename.set(filename);
        progressListener.onProgress(new ScanProgress(
                eventCount, filename, position, eventTimestamp,
                targetTimestampSeconds, oldestTimestamp,
                (now - startTimeMs) / 1000, finished
        ));
    }

    private void notifyScanStart(long targetTimestampSeconds) {
        if (progressListener != null) {
            progressListener.onScanStart(targetTimestampSeconds);
        }
    }

    private void notifyMasterStatus(MasterStatus masterStatus) {
        if (progressListener != null) {
            progressListener.onMasterStatus(masterStatus.file, masterStatus.position);
        }
    }

    private void notifyFileScanStart(String filename) {
        if (progressListener != null) {
            progressListener.onFileScanStart(filename);
        }
    }

    private void notifyIdleDisconnect(Position tail, long idleSeconds) {
        if (progressListener != null) {
            String filename = tail != null ? tail.getFilename() : "-";
            long position = tail != null ? tail.getPosition() : 0;
            progressListener.onIdleDisconnect(filename, position, idleSeconds);
        }
    }

    private void notifyApproximateResult(ScanResult lastScanResult, long targetTimestampSeconds, Position fallback) {
        if (progressListener != null && lastScanResult != null) {
            progressListener.onApproximateResult(
                    lastScanResult.newestTimestamp, targetTimestampSeconds, fallback
            );
        }
    }

    private static void disconnectQuietly(BinaryLogClient client) {
        try {
            client.disconnect();
        } catch (IOException e) {
            throw new RuntimeException(e);
        }
    }

    private static final class MasterStatus {
        final String file;
        final long position;

        MasterStatus(String file, long position) {
            this.file = file;
            this.position = position;
        }
    }

    private static final class ScanResult {
        final Position matched;
        final Position fallback;
        final long oldestTimestamp;
        final long newestTimestamp;

        ScanResult(Position matched, Position fallback, long oldestTimestamp, long newestTimestamp) {
            this.matched = matched;
            this.fallback = fallback;
            this.oldestTimestamp = oldestTimestamp;
            this.newestTimestamp = newestTimestamp;
        }
    }

    // -------------------------------------------------------------------------
    // 公开类型（随本文件一起复制）
    // -------------------------------------------------------------------------

    /** binlog 文件、位置及对应事件时间 */
    public static final class Position {
        private final String filename;
        private final long position;
        private final LocalDateTime timestamp;

        public Position(String filename, long position, LocalDateTime timestamp) {
            this.filename = filename;
            this.position = position;
            this.timestamp = timestamp;
        }

        public String getFilename() {
            return filename;
        }

        public long getPosition() {
            return position;
        }

        public LocalDateTime getTimestamp() {
            return timestamp;
        }

        @Override
        public String toString() {
            return filename + ":" + position + (timestamp != null ? "@" + timestamp : "");
        }
    }

    /** 查找结果 */
    public static final class Result {
        private final Position position;
        private final long targetTimestampSeconds;
        private final boolean exactMatch;

        public Result(Position position, long targetTimestampSeconds, boolean exactMatch) {
            this.position = position;
            this.targetTimestampSeconds = targetTimestampSeconds;
            this.exactMatch = exactMatch;
        }

        public Position getPosition() {
            return position;
        }

        public long getTargetTimestampSeconds() {
            return targetTimestampSeconds;
        }

        public LocalDateTime getTargetTime() {
            return toLocalDateTime(targetTimestampSeconds);
        }

        public boolean isExactMatch() {
            return exactMatch;
        }
    }

    /** 扫描配置 */
    public static final class Config {
        public enum ScanMode {
            ALL_FILES_OLDEST_FIRST,
            LATEST_N_FILES
        }

        private final String host;
        private final int port;
        private final String username;
        private final String password;
        private final String jdbcUrl;
        private final ScanMode scanMode;
        private final int maxRecentFilesToScan;
        private final long idleDisconnectMs;
        private final long progressIntervalMs;
        private final int progressEventInterval;

        private Config(Builder builder) {
            this.host = builder.host;
            this.port = builder.port;
            this.username = builder.username;
            this.password = builder.password;
            this.jdbcUrl = builder.jdbcUrl != null
                    ? builder.jdbcUrl
                    : String.format("jdbc:mariadb://%s:%d/?connectTimeout=5000", host, port);
            this.scanMode = builder.scanMode;
            this.maxRecentFilesToScan = builder.maxRecentFilesToScan;
            this.idleDisconnectMs = builder.idleDisconnectMs;
            this.progressIntervalMs = builder.progressIntervalMs;
            this.progressEventInterval = builder.progressEventInterval;
        }

        public static Builder builder() {
            return new Builder();
        }

        public String getHost() {
            return host;
        }

        public int getPort() {
            return port;
        }

        public String getUsername() {
            return username;
        }

        public String getPassword() {
            return password;
        }

        public String getJdbcUrl() {
            return jdbcUrl;
        }

        public ScanMode getScanMode() {
            return scanMode;
        }

        public int getMaxRecentFilesToScan() {
            return maxRecentFilesToScan;
        }

        public long getIdleDisconnectMs() {
            return idleDisconnectMs;
        }

        public long getProgressIntervalMs() {
            return progressIntervalMs;
        }

        public int getProgressEventInterval() {
            return progressEventInterval;
        }

        public static final class Builder {
            private String host;
            private int port = 3306;
            private String username;
            private String password;
            private String jdbcUrl;
            private ScanMode scanMode = ScanMode.LATEST_N_FILES;
            private int maxRecentFilesToScan = 2;
            private long idleDisconnectMs = 5_000;
            private long progressIntervalMs = 2_000;
            private int progressEventInterval = 10_000;

            public Builder host(String host) {
                this.host = host;
                return this;
            }

            public Builder port(int port) {
                this.port = port;
                return this;
            }

            public Builder username(String username) {
                this.username = username;
                return this;
            }

            public Builder password(String password) {
                this.password = password;
                return this;
            }

            public Builder jdbcUrl(String jdbcUrl) {
                this.jdbcUrl = jdbcUrl;
                return this;
            }

            public Builder scanMode(ScanMode scanMode) {
                this.scanMode = scanMode;
                return this;
            }

            public Builder maxRecentFilesToScan(int maxRecentFilesToScan) {
                this.maxRecentFilesToScan = maxRecentFilesToScan;
                return this;
            }

            public Builder idleDisconnectMs(long idleDisconnectMs) {
                this.idleDisconnectMs = idleDisconnectMs;
                return this;
            }

            public Builder progressIntervalMs(long progressIntervalMs) {
                this.progressIntervalMs = progressIntervalMs;
                return this;
            }

            public Builder progressEventInterval(int progressEventInterval) {
                this.progressEventInterval = progressEventInterval;
                return this;
            }

            public Config build() {
                if (host == null || host.isEmpty()) {
                    throw new IllegalArgumentException("host 不能为空");
                }
                if (username == null) {
                    throw new IllegalArgumentException("username 不能为空");
                }
                if (password == null) {
                    throw new IllegalArgumentException("password 不能为空");
                }
                return new Config(this);
            }
        }
    }

    /** 扫描进度快照 */
    public static final class ScanProgress {
        private final long eventCount;
        private final String filename;
        private final long position;
        private final long currentTimestampSeconds;
        private final long targetTimestampSeconds;
        private final long oldestTimestampSeconds;
        private final long elapsedSeconds;
        private final boolean finished;

        public ScanProgress(
                long eventCount, String filename, long position,
                long currentTimestampSeconds, long targetTimestampSeconds,
                long oldestTimestampSeconds, long elapsedSeconds, boolean finished
        ) {
            this.eventCount = eventCount;
            this.filename = filename;
            this.position = position;
            this.currentTimestampSeconds = currentTimestampSeconds;
            this.targetTimestampSeconds = targetTimestampSeconds;
            this.oldestTimestampSeconds = oldestTimestampSeconds;
            this.elapsedSeconds = elapsedSeconds;
            this.finished = finished;
        }

        public long getEventCount() {
            return eventCount;
        }

        public String getFilename() {
            return filename;
        }

        public long getPosition() {
            return position;
        }

        public long getCurrentTimestampSeconds() {
            return currentTimestampSeconds;
        }

        public long getTargetTimestampSeconds() {
            return targetTimestampSeconds;
        }

        public long getOldestTimestampSeconds() {
            return oldestTimestampSeconds;
        }

        public long getElapsedSeconds() {
            return elapsedSeconds;
        }

        public boolean isFinished() {
            return finished;
        }

        public String formatTimeProgress() {
            if (currentTimestampSeconds <= 0 || oldestTimestampSeconds <= 0
                    || targetTimestampSeconds <= oldestTimestampSeconds) {
                return "-";
            }
            if (currentTimestampSeconds >= targetTimestampSeconds) {
                return "100%";
            }
            double pct = 100.0 * (currentTimestampSeconds - oldestTimestampSeconds)
                    / (targetTimestampSeconds - oldestTimestampSeconds);
            return String.format("%.1f%%", pct);
        }
    }

    /** 扫描进度回调，可接入日志框架 */
    public interface ProgressListener {
        void onScanStart(long targetTimestampSeconds);

        void onMasterStatus(String filename, long position);

        void onFileScanStart(String filename);

        void onProgress(ScanProgress progress);

        void onIdleDisconnect(String filename, long position, long idleSeconds);

        void onApproximateResult(long newestTimestampSeconds, long targetTimestampSeconds, Position position);
    }

    /** 将扫描进度输出到标准输出 */
    public static final class ConsoleProgressListener implements ProgressListener {
        @Override
        public void onScanStart(long targetTimestampSeconds) {
            System.out.println("开始扫描 binlog，目标时间: " + formatTimestamp(targetTimestampSeconds));
        }

        @Override
        public void onMasterStatus(String filename, long position) {
            System.out.println("当前 master 位置: " + filename + ":" + position);
        }

        @Override
        public void onFileScanStart(String filename) {
            System.out.printf("扫描文件 %s ...%n", filename);
        }

        @Override
        public void onProgress(ScanProgress progress) {
            String currentTimeStr = progress.getCurrentTimestampSeconds() > 0
                    ? formatTimestamp(progress.getCurrentTimestampSeconds()) : "-";
            System.out.printf(
                    "[进度%s] 事件: %,d | 文件: %s | pos: %,d | 当前: %s | 目标: %s | 时间进度: %s | 耗时: %ds%n",
                    progress.isFinished() ? "·完成" : "",
                    progress.getEventCount(),
                    progress.getFilename(),
                    progress.getPosition(),
                    currentTimeStr,
                    formatTimestamp(progress.getTargetTimestampSeconds()),
                    progress.formatTimeProgress(),
                    progress.getElapsedSeconds()
            );
        }

        @Override
        public void onIdleDisconnect(String filename, long position, long idleSeconds) {
            System.out.printf("[进度] %ds 无新事件（末尾=%s:%d），强制结束本文件扫描%n",
                    idleSeconds, filename, position);
        }

        @Override
        public void onApproximateResult(long newestTimestampSeconds, long targetTimestampSeconds, Position position) {
            System.out.printf(
                    "[提示] binlog 中最新事件时间 (%s) 早于目标时间 (%s)，返回最接近的位置 %s%n",
                    formatTimestamp(newestTimestampSeconds),
                    formatTimestamp(targetTimestampSeconds),
                    position
            );
        }

        private static String formatTimestamp(long timestampSeconds) {
            return DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")
                    .withZone(ZoneId.systemDefault())
                    .format(Instant.ofEpochSecond(toEpochSeconds(timestampSeconds)));
        }
    }
}
