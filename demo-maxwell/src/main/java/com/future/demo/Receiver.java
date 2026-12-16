package com.future.demo;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rabbitmq.client.Channel;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.core.ExchangeTypes;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.rabbit.annotation.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

/**
 * 批量消费 Maxwell 写入 RabbitMQ 的 CDC JSON 消息。
 * <p>
 * 开启 {@code demo.audit.enabled} 时，把 query / data / old 打成审计日志
 * （query 来自 MariaDB Annotate_rows + Maxwell {@code --output_row_query}）。
 * </p>
 *
 * @author Dexterleslie.Chan
 */
@Component
public class Receiver {
    private static final Logger logger = LoggerFactory.getLogger(Receiver.class);
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    /** 已消费消息条数 */
    private final AtomicLong consumed = new AtomicLong();
    /** 批量回调次数 */
    private final AtomicLong batchCallbacks = new AtomicLong();
    /** 单次回调 List 的最大条数 */
    private final AtomicLong maxBatchSize = new AtomicLong();
    /** 首条消息消费时间（epoch millis） */
    private final AtomicLong firstConsumeAt = new AtomicLong();
    /** 末条消息消费时间（epoch millis） */
    private final AtomicLong lastConsumeAt = new AtomicLong();

    private final boolean auditEnabled;

    public Receiver(@Value("${demo.audit.enabled:true}") boolean auditEnabled) {
        this.auditEnabled = auditEnabled;
    }

    public AtomicLong getConsumed() {
        return consumed;
    }

    public AtomicLong getBatchCallbacks() {
        return batchCallbacks;
    }

    public long getMaxBatchSize() {
        return maxBatchSize.get();
    }

    public long getFirstConsumeAt() {
        return firstConsumeAt.get();
    }

    public long getLastConsumeAt() {
        return lastConsumeAt.get();
    }

    public void resetStats() {
        consumed.set(0);
        batchCallbacks.set(0);
        maxBatchSize.set(0);
        firstConsumeAt.set(0);
        lastConsumeAt.set(0);
    }

    @RabbitListener(
            containerFactory = "batchListenerContainerFactory",
            bindings = @QueueBinding(
                    value = @Queue(value = Config.QueueName, durable = "true"),
                    exchange = @Exchange(
                            value = Config.ExchangeName,
                            type = ExchangeTypes.FANOUT,
                            durable = "true"
                    ),
                    key = ""
            )
    )
    public void receiveMessages(List<Message> messages, Channel channel) throws Exception {
        if (messages == null || messages.isEmpty()) {
            return;
        }

        for (Message message : messages) {
            String body = new String(message.getBody(), StandardCharsets.UTF_8);
            JsonNode json = OBJECT_MAPPER.readTree(body);
            String database = textOrNull(json, "database");
            String table = textOrNull(json, "table");
            String type = textOrNull(json, "type");
            JsonNode data = json.path("data");
            JsonNode old = json.path("old");

            if (auditEnabled) {
                audit(json, database, table, type, data, old);
            } else if (logger.isDebugEnabled()) {
                // 性能测试时避免 INFO 刷屏拖慢吞吐，细节看 DEBUG
                logger.debug("CDC database={}, table={}, type={}, data={}, old={}",
                        database, table, type, data, old.isMissingNode() ? null : old);
            }
        }

        // 整批处理后对最后一条 deliveryTag 做 multiple=true 确认
        Message last = messages.get(messages.size() - 1);
        long deliveryTag = last.getMessageProperties().getDeliveryTag();
        channel.basicAck(deliveryTag, true);

        long now = System.currentTimeMillis();
        firstConsumeAt.compareAndSet(0, now);
        lastConsumeAt.set(now);
        int batchSize = messages.size();
        long total = consumed.addAndGet(batchSize);
        long batches = batchCallbacks.incrementAndGet();
        maxBatchSize.accumulateAndGet(batchSize, Math::max);

        if (logger.isDebugEnabled()) {
            logger.debug("batch consumed size={}, total={}, batches={}, maxBatchSize={}",
                    batchSize, total, batches, maxBatchSize.get());
        }
    }

    /** query 为原 DML，data/old 为行级证据。 */
    private void audit(JsonNode json, String database, String table, String type,
                       JsonNode data, JsonNode old) {
        String query = textOrNull(json, "query");
        String dataJson = jsonToString(data);
        String oldJson = old.isMissingNode() ? null : jsonToString(old);

        logger.info("AUDIT {}.{} type={} query={} data={} old={}",
                database, table, type, query, dataJson, oldJson);
    }

    private static String textOrNull(JsonNode json, String field) {
        JsonNode node = json.get(field);
        if (node == null || node.isMissingNode() || node.isNull()) {
            return null;
        }
        String text = node.asText();
        return text.isEmpty() ? null : text;
    }

    private static String jsonToString(JsonNode node) {
        if (node == null || node.isMissingNode() || node.isNull()) {
            return null;
        }
        return node.toString();
    }
}
