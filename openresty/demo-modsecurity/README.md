# ModSecurity + OWASP CRS 冒烟测试

验证 `demo-build-base-image` 编译出的 OpenResty 镜像已正确集成 ModSecurity，并加载 OWASP CRS。

## 前置条件

1. 构建带 ModSecurity 的基础镜像（见 `../demo-build-base-image`）：

```bash
cd ../demo-build-base-image
docker compose build
```

2. 下载 OWASP CRS：

```bash
cd ../demo-modsecurity
chmod +x fetch-crs.sh smoke-test.sh
./fetch-crs.sh
```

本 demo 默认使用镜像：

`registry.cn-hangzhou.aliyuncs.com/future-public/demo-openresty-base-dev`

## 快速开始

```bash
docker compose up -d
./smoke-test.sh
```

手动验证：

```bash
# 期望 200 + Hello world!
curl -i http://127.0.0.1/

# 自定义规则，期望 403
curl -i 'http://127.0.0.1/?test=attack'

# OWASP CRS SQL 注入，期望 403
curl -i --get --data-urlencode "q=1' OR '1'='1" http://127.0.0.1/
```

修改 `modsecurity.conf` 或 CRS 后需 reload：

```bash
docker exec demo-modsecurity /usr/local/openresty/nginx/sbin/nginx -s reload
```

查看 Wazuh JSON 审计日志：

```bash
# 触发拦截后
tail -1 logs/modsec_audit.log | python3 -m json.tool
```

Wazuh agent 可监控宿主机路径：`demo-modsecurity/logs/modsec_audit.log`。

## 文件说明

| 文件 | 说明 |
|------|------|
| `nginx.conf` | 开启 `modsecurity`，监听 `8080` |
| `modsecurity.conf` | 引擎配置 + OWASP CRS；审计日志为 Wazuh JSON |
| `fetch-crs.sh` | 下载 CRS v3.3.5 到 `owasp-crs/` |
| `owasp-crs/` | CRS 规则目录（`fetch-crs.sh` 生成，已 gitignore） |
| `logs/` | `modsec_audit.log`（JSON，已 gitignore） |
| `smoke-test.sh` | 断言正常 200 / 自定义规则 403 / CRS SQL 注入 403 |
| `docker-compose.yaml` | 挂载配置、CRS 与日志目录 |

## 清理

```bash
docker compose down
```

## 说明

- 当前使用 OWASP CRS **v3.3.5**（可通过 `CRS_VERSION=x.y.z ./fetch-crs.sh` 调整）。
- 审计日志为 **Wazuh JSON**（`SecAuditLogFormat JSON`），输出到 `logs/modsec_audit.log`。
- 默认 Paranoia Level 1；弱 SQL 片段（如 `delete from a`）可能达不到异常分阈值而不拦截，冒烟用例使用 `1' OR '1'='1`。
- 生产环境请按需调整 `crs-setup.conf`（paranoia / 阈值）与审计日志。
