# OpenResty + Rsyslog + ELK 日志演示

ELK 配置参考 `demonstration/demo-elk/elk-es7`（Elasticsearch / Kibana / Logstash 7.8.0）。rsyslog 使用官方镜像 `rsyslog/rsyslog:2026-10`，跑在 Compose 网络内。

采集链路：OpenResty Lua 将 JSON 审计日志经 TCP syslog 发到容器 `demo-rsyslog` → Logstash（TCP JSON）→ Elasticsearch → Kibana。rsyslog 用 LinkedList 异步转发；内存队列到高水位或 Logstash 暂不可达时溢写 `/var/spool/rsyslog`。`docker compose down` 会保留 rsyslog 队列卷，`down -v` 才会删除。

整条链路只使用本 Compose 中的容器，不依赖宿主机 rsyslog、journald、`/dev/log` 或 logrotate。OpenResty 不再把 access 日志写到 `./logs/access.json`。

每条 access 日志由 Lua 组装，包含请求 **headers** / **query** / **post** / **request_body**，以及响应 **response_headers** / **response_body**（默认截断至 512KB，见 `resp_body_max`）。验证码 PNG 等非 UTF-8 的 request/response body 会先转成 base64，并写入 `request_body_encoding` / `response_body_encoding`，避免 lua-cjson 输出非法 `\xHH` 导致 Logstash 解析失败。生产环境请对 `Authorization` / `Cookie` / `Set-Cookie` 等敏感头脱敏。

多个 OpenResty 往同一套 ELK 写日志时，在 `.env` 里配置 `APPLICATION_NAME`，日志会写入字段 `application_name`，Kibana 可按该字段过滤。未设置时默认为 `openresty`。

内置 `access_log syslog` 只能走 UDP，约 512KB 的 `request_body` 会触发 `Message too large`。本演示改为 Lua TCP 发送，因此 `k6-test-access-log.js` 的 6 条请求都可以进入 ELK。

OpenResty 使用镜像 `registry.cn-hangzhou.aliyuncs.com/yyd-public/yyd-openresty:1.2.2`，已编译 NAXSI。`location /` 启用拦截：命中规则后内部转到 `/request_denied` 并返回 403。NAXSI 明细写到 OpenResty 错误日志（`docker logs demo-openresty-log-rsyslog`）。k6 使用的查询参数名 `from` 会命中 SQL 关键字规则 1000（`ARGS|NAME`）；压测 JSON 字段 `msg` 的随机串可能含 `0x` / `hex` / `from`，会命中规则 1002、1000。这些误报已在 `naxsi.rules` 中加白名单。

## 运行

```bash
# 按需修改 .env 中的 APPLICATION_NAME
# APPLICATION_NAME=demo-openresty

# 启动全部服务（OpenResty / rsyslog / ELK 均为容器）
docker compose up -d
```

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

NAXSI：正常请求返回 200；带攻击特征的请求返回 403。

```bash
curl -i 'http://localhost/?q=hello'
curl -i 'http://localhost/?q=<script>alert(1)</script>'
docker logs demo-openresty-log-rsyslog 2>&1 | grep NAXSI
```

### k6 测试 NAXSI 拦截

```bash
k6 run k6-test-naxsi.js

BASE_URL=http://localhost k6 run k6-test-naxsi.js
```

脚本发送 1 次 XSS 请求，期望返回 403，响应体含 `errorCode: 600`。请求头带 `X-Request-Source: k6-naxsi`，拦截后的审计日志仍会进入 ELK。跑完后可查：

```bash
curl -s 'http://localhost:9200/openresty/_search?pretty' -H 'Content-Type: application/json' -d '{
  "query": { "term": { "headers.x-request-source.keyword": "k6-naxsi" } }
}'
docker logs demo-openresty-log-rsyslog 2>&1 | grep NAXSI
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
- POST 约 512KB JSON（≤ `client_body_buffer_size` 时可写入 `request_body`）
- POST multipart：上传 `fixtures/upload-sample.txt`（见 `request_body`）
- POST 约 1MB 文件（超过 buffer 时通常无 `request_body`）

跑完后在 Kibana 查看索引 `openresty*`。

在 Kibana 中创建 Index Pattern `openresty*` 查看日志。

### k6 基准压测 bm（测 rsyslog → ELK 延迟）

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
