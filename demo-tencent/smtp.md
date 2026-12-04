**QQ 邮箱**

1. 登录 QQ 邮箱 → 设置 → 账户
2. 开启 POP3/SMTP 或 IMAP/SMTP，并生成**授权码**
3. 服务器：`smtp.qq.com`，SSL 端口：`465` 或 `587`
4. 用户名：QQ 邮箱地址；密码：授权码（不是 QQ 密码）

### Wazuh Postfix 注意事项

Wazuh 通过 Postfix 走 QQ 邮箱中继发信时，上游需认证。**请用 587 + STARTTLS**；不要用 465（除非再开 `smtp_tls_wrappermode`），否则发不出邮件。

正确配置示例：

```yaml
# 上游需认证的 SMTP。QQ 邮箱用 587+STARTTLS；勿用 465（除非再开 smtp_tls_wrappermode）
RELAYHOST: "[smtp.qq.com]:587"
RELAYHOST_USERNAME: "your@qq.com"
RELAYHOST_PASSWORD: "your-smtp-auth-code"
POSTFIX_smtp_tls_security_level: "encrypt"
POSTFIX_inet_protocols: "ipv4"
```

说明：

- `RELAYHOST_PASSWORD` 填 QQ 邮箱**授权码**，不是 QQ 登录密码
- `POSTFIX_smtp_tls_security_level: "encrypt"` 强制 TLS，配合 587 的 STARTTLS
- `POSTFIX_inet_protocols: "ipv4"` 避免 IPv6 连通问题导致发信失败
