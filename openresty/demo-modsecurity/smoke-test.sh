#!/usr/bin/env bash
# ModSecurity 冒烟测试：正常请求 200，恶意参数 403
set -euo pipefail

BASE_URL="${BASE_URL:-http://127.0.0.1:80}"
MAX_WAIT="${MAX_WAIT:-30}"

echo "等待服务就绪: ${BASE_URL}"
for i in $(seq 1 "${MAX_WAIT}"); do
    if curl -s -o /dev/null -w "%{http_code}" "${BASE_URL}/" | grep -qE '^[0-9]{3}$'; then
        break
    fi
    if [[ "${i}" -eq "${MAX_WAIT}" ]]; then
        echo "超时：服务未在 ${MAX_WAIT}s 内就绪"
        exit 1
    fi
    sleep 1
done

echo "== 正常请求（期望 200）=="
code_ok="$(curl -s -o /tmp/demo-modsecurity-ok.txt -w "%{http_code}" "${BASE_URL}/")"
body_ok="$(cat /tmp/demo-modsecurity-ok.txt)"
echo "HTTP ${code_ok}: ${body_ok}"
if [[ "${code_ok}" != "200" ]]; then
    echo "失败：期望 200，实际 ${code_ok}"
    exit 1
fi

echo "== 自定义规则拦截（期望 403）=="
code_block="$(curl -s -o /tmp/demo-modsecurity-block.txt -w "%{http_code}" "${BASE_URL}/?test=attack")"
echo "HTTP ${code_block}"
if [[ "${code_block}" != "403" ]]; then
    echo "失败：期望 403，实际 ${code_block}"
    echo "响应体: $(cat /tmp/demo-modsecurity-block.txt)"
    exit 1
fi

# 默认 CRS PL1 对弱片段（如 delete from a）不一定拦截，改用典型注入
echo "== OWASP CRS SQL注入拦截（期望 403）=="
code_sqli="$(curl -s -o /tmp/demo-modsecurity-sqli.txt -w "%{http_code}" \
    --get --data-urlencode "q=1' OR '1'='1" "${BASE_URL}/")"
echo "HTTP ${code_sqli}"
if [[ "${code_sqli}" != "403" ]]; then
    echo "失败：期望 403，实际 ${code_sqli}"
    echo "响应体: $(cat /tmp/demo-modsecurity-sqli.txt)"
    exit 1
fi

echo "冒烟测试通过"
