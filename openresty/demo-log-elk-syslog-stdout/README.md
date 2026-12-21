# OpenResty stdout + Docker syslog driver + ELK 日志演示

ELK 配置参考 `demonstration/demo-elk/elk-es7`（Elasticsearch / Kibana / Logstash 7.8.0）。rsyslog 使用官方镜像 `rsyslog/rsyslog:2026-10`，跑在 Compose 网络内。

采集链路：OpenResty JSON `access_log` 写 stdout → Docker syslog logging driver → 容器 `demo-rsyslog`（宿主机 `127.0.0.1:1514`）→ Logstash（TCP JSON）→ Elasticsearch → Kibana。

OpenResty 不再自己连 rsyslog，也不把 access 日志写到 `./logs/access.json`。rsyslog 仍跑在容器里，不依赖宿主机 rsyslog、journald、`/dev/log` 或 logrotate。Docker daemon 从宿主机侧发送 syslog，因此需要把容器 `1514` 映射出来。

每条 access 日志由 Lua 组装，包含请求 **headers** / **query** / **post** / **request_body**（默认截断至 14KB，见 `req_body_max`），以及响应 **response_headers** / **response_body**（默认截断至 4KB，见 `resp_body_max`）。验证码 PNG 等非 UTF-8 的 request/response body 会先转成 base64，并写入 `request_body_encoding` / `response_body_encoding`，避免 lua-cjson 输出非法 `\xHH` 导致 Logstash 解析失败。生产环境请对 `Authorization` / `Cookie` / `Set-Cookie` 等敏感头脱敏。

多个 OpenResty 往同一套 ELK 写日志时，在 `.env` 里配置 `APPLICATION_NAME`，日志会写入字段 `application_name`，Kibana 可按该字段过滤。未设置时默认为 `openresty`。

Docker logging driver 默认把超过 16KB 的 stdout 行拆成多段，syslog driver 不会自动拼回。因此本演示截断 request/response body，保证单条 JSON 能完整进入 ELK。

使用 syslog driver 后，`docker compose logs demo-openresty-log` 看不到容器输出，请到 Kibana / ES 验证。

## 运行

```bash
# 按需修改 .env 中的 APPLICATION_NAME
# APPLICATION_NAME=demo-openresty

# 启动全部服务（OpenResty / rsyslog / ELK 均为容器）
docker compose up -d
```

若本机已有其他 demo 占用 80 / 9200 / 5601，先关掉那一套再启动。

关闭：

```bash
docker compose down -v
```

## 验证

- Elasticsearch：http://localhost:9200
- Kibana：http://localhost:5601

```bash
curl -s http://localhost/
curl -s 'http://localhost:9200/openresty/_search?pretty'
curl -s 'http://localhost:9200/openresty/_search?pretty' -H 'Content-Type: application/json' -d '{
  "query": { "term": { "application_name.keyword": "demo-openresty" } }
}'
```

查看 rsyslog / Logstash 是否已接入：

```bash
docker compose logs demo-rsyslog
docker compose logs demo-elk-logstash | grep 5514
```

### k6 压测（header / query / body）

```bash
# 每个接口只调用 1 次（共 6 条请求）
k6 run k6-test-access-log.js

# 可改目标地址
BASE_URL=http://localhost k6 run k6-test-access-log.js
```

脚本依次各打 1 次：
- GET：自定义 header + query
- POST form：header + query + 表单 body（写入日志 `post`）
- POST JSON：header + query + JSON body（写入日志 `request_body`）
- POST 约 512KB JSON（`request_body` 截断至 `req_body_max`，并标记 `request_body_truncated`）
- POST multipart：上传 `fixtures/upload-sample.txt`（见 `request_body`）
- POST 约 1MB 文件（超过 buffer 时通常无 `request_body`）

跑完后在 Kibana 查看索引 `openresty*`。

在 Kibana 中创建 Index Pattern `openresty*` 查看日志。

### k6 基准压测 bm（测 syslog driver → ELK 延迟）

```bash
# 默认 16 VU × 15s，持续 POST 随机 JSON
k6 run k6-bm-access-log.js

BASE_URL=http://localhost VUS=4 DURATION=15s k6 run k6-bm-access-log.js
```

每条 JSON 含 `client_sent_at_ms`。压测结束后在 ES 对比 `@timestamp` 与 `request_body` 中的该字段，可估算端到端写入延迟：

```bash
curl -s 'http://localhost:9200/openresty/_search?pretty' -H 'Content-Type: application/json' -d '{
  "size": 1,
  "sort": [{ "@timestamp": "desc" }],
  "query": { "match_phrase": { "headers.x-request-source": "k6-bm" } }
}'
```

### 长字段高亮（highlight.max_analyzed_offset）

参考 `elk-es7`：索引模板与 `init-ilm.sh` 将 `index.highlight.max_analyzed_offset` 设为 `3000000`，避免 Kibana 高亮超长字段时报错。对已存在索引，重启 `demo-elk-ilm-init` 或手动执行：

```bash
curl -X PUT "http://localhost:9200/openresty*/_settings" \
  -H "Content-Type: application/json" \
  -d '{"index.highlight.max_analyzed_offset": 3000000}'
```

## 总结

目前采用 **OpenResty TCP → rsyslog → Logstash**。

另外两条采集链路的限制：

- **OpenResty Bind Mount → Filebeat → Logstash**：日志文件 `access.json` 会无限膨胀，需要借助 crond 定期清理。
- **OpenResty stdout + Docker syslog driver → rsyslog → Logstash**：Docker syslog driver 单条消息不能超过 16KB。
