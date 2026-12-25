package com.future.demo;

import com.future.demo.binlog.BinlogPositionFinder;
import org.junit.Test;

import java.time.Duration;
import java.time.format.DateTimeFormatter;

public class Tests {

    private static final String HOST = "127.0.0.1";
    private static final int PORT = 3306;
    private static final String USER = "root";
    private static final String PASSWORD = "123456";

    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    @Test
    public void test() throws Exception {
        BinlogPositionFinder finder = new BinlogPositionFinder(
                BinlogPositionFinder.Config.builder()
                        .host(HOST)
                        .port(PORT)
                        .username(USER)
                        .password(PASSWORD)
                        .build()
        );

        BinlogPositionFinder.Result result = finder.findByDurationBeforeNow(Duration.ofMinutes(30));

        System.out.println("目标时间: " + formatTime(result.getTargetTime()));
        System.out.println("binlog 文件: " + result.getPosition().getFilename());
        System.out.println("binlog pos: " + result.getPosition().getPosition());
        System.out.println("position 时间: " + formatTime(result.getPosition().getTimestamp()));
        System.out.println("精确匹配: " + result.isExactMatch());
    }

    private static String formatTime(java.time.LocalDateTime time) {
        return time != null ? time.format(FORMATTER) : "-";
    }
}
