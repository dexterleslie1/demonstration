## Wazuh 是什么？

**Wazuh** 是一套开源的 **HIDS / XDR / SIEM** 平台，用于主机入侵检测、日志分析、文件完整性监控、漏洞与合规检查等。它由三块中心组件，再配合各主机上的 Agent：

| 组件 | 作用 |
| :--- | :--- |
| **Wazuh Manager** | 接收 Agent 数据、套用规则、产生告警、管理 Agent |
| **Wazuh Indexer** | 存储与检索安全事件（基于 OpenSearch） |
| **Wazuh Dashboard** | Web 控制台，查看告警、Agent、合规结果等 |
| **Wazuh Agent** | 装在被监控主机上，采集日志、进程、文件变更等 |

它常与 **auditd** 搭配：Agent 可采集 audit 日志，把“谁对敏感文件做了什么”汇总到 Dashboard。

官方仓库：[wazuh/wazuh-docker](https://github.com/wazuh/wazuh-docker)  
官方文档：[Deployment on Docker](https://documentation.wazuh.com/current/deployment-options/docker/index.html)

---

## 用 Docker Compose 运行（单机 single-node）

演示 / 实验环境推荐 **single-node**：Manager、Indexer、Dashboard 各一个容器，用官方 `docker-compose.yml` 一键拉起。

### 1. 环境要求

*   系统：Linux（或 Windows + WSL2），架构 AMD64 / ARM64
*   软件：Docker Engine、Docker Compose、Git
*   资源建议：≥ **4 核 CPU**、**8GB 内存**、**50GB** 磁盘

宿主机必须调高 `vm.max_map_count`（Indexer 需要），否则可能起不来：

```bash
sudo sysctl -w vm.max_map_count=262144
```

开机持久化：

```bash
echo "vm.max_map_count=262144" | sudo tee /etc/sysctl.d/99-wazuh-max-map-count.conf
sudo sysctl --system
```

### 2. 克隆官方仓库

版本号按官方当前发布 tag 选择（下文以 `v4.14.10` 为例）：

```bash
git clone https://github.com/wazuh/wazuh-docker.git -b v4.14.10
cd wazuh-docker/single-node
```

### 3. 生成证书

首次部署先生成组件间通信用的自签证书：

```bash
docker compose -f generate-indexer-certs.yml run --rm generator
```

证书会落在 `config/wazuh_indexer_ssl_certs/`。

### 4. 启动栈

后台启动：

```bash
docker compose up -d
```

查看状态与日志：

```bash
docker compose ps
docker compose logs -f
```

Indexer 启动大约需要一分钟；Dashboard 日志里短暂出现连不上 `9200` 或 `Wazuh dashboard server is not ready yet` 属于正常现象。

### 5. 访问 Dashboard

浏览器打开：

```text
https://<DOCKER_HOST_IP>
```

本机可直接用 `https://localhost`。自签证书会触发浏览器警告，演示环境可先继续访问。

默认账号（官方 single-node 默认值）：

| 项目 | 值 |
| :--- | :--- |
| 用户名 | `admin` |
| 密码 | `SecretPassword` |

生产或长期环境请按官方文档修改默认密码。

### 6. 对外端口

| 端口 | 用途 | 公网是否建议暴露 |
| :--- | :--- | :--- |
| `443` | Dashboard HTTPS | 按需：需要从外部浏览器访问控制台才暴露，否则仅限内网/VPN；务必改默认密码并保留自签证书升级为正式证书 |
| `1514` | Agent 数据上报（Agent → Manager），Agent 注册成功后日常传输日志、FIM、告警等事件走此端口 | 按需：仅当有公网侧 Agent 需要上报时才暴露（可用防火墙限制为 Agent 来源 IP）；通信已加密 |
| `1515` | Agent 注册（enrollment，Agent → Manager 的 `authd`），首次连接时校验身份并下发唯一 key（如启用 `use_password` 还需提供注册口令，见后文「被监控端装 Agent」） | 谨慎：注册只在加新 Agent 时需要，建议平时关闭/仅临时开放，并务必开启 `use_password` 防止任意主机注册 |
| `55000` | Manager API（`wazuh-apid` 监听），HTTPS REST API，可用于查询/管理 Agent、查看告警、改分组等；Dashboard 后端也通过它取数。默认账号与 Dashboard 相同（`admin`），生产环境应改密码并限制访问来源 | 不建议：Dashboard 访问走内网即可，外部直接调用 API 才需要暴露；如必须暴露应改密码并用防火墙白名单限制来源 |
| `9200` | Indexer API（基于 OpenSearch），HTTPS REST 接口，负责安全事件的存储与检索；Dashboard 和 Manager 的告警索引写入都走它。账号同为 `admin / SecretPassword`。启动初期日志里短暂出现连不上 `9200` 属正常现象（Indexer 启动约需一分钟） | 不建议：仅 Manager 与 Dashboard 需要访问它，均在内网容器网络内；暴露公网等于把全部告警数据直接暴露，风险高 |
| `514/udp` | Syslog 接收（可选，需在 Manager 配置 `<remote>` 中开启）：可让网络设备、服务器等直接把 syslog 转发给 Manager，由 Wazuh 规则引擎解析产生告警 | 按需：仅当需要接收公网设备/服务器的 syslog 时暴露；注意 syslog 默认不加密，可被伪造，建议限制来源并优先用加密方式 |

### 7. 停止与清理

停止容器（保留数据卷）：

```bash
docker compose down
```

连同数据卷一起删掉（会清空索引与配置数据，慎用）：

```bash
docker compose down -v
```

---

## 可选：多机 multi-node

需要更高可用时，用仓库里的 `multi-node/`（Indexer×3、Manager×2、Dashboard、Nginx）。资源建议 ≥ **16GB** 内存、**100GB** 磁盘。步骤同样是：克隆 → 进 `multi-node` → 生成证书 → `docker compose up -d`。

**不要**在同一台 Docker 主机上同时跑 `single-node` 和 `multi-node`，端口、容器名和卷会冲突。

---

## 可选：邮件告警（Docker Compose 加 Postfix 中继）

Wazuh **不支持带认证的 SMTP**（如 Gmail）。演示环境可在同一套 `single-node` Compose 里加一个 Postfix 容器做中继：Manager 无认证投递到 Postfix，再由 Postfix 登录上游 SMTP 发出去。

说明：Postfix **没有** Docker 官方镜像；下文用社区常用的出站中继镜像 `boky/postfix`，并**钉死版本号**（勿用 `latest`）。版本可按 [GitHub Releases](https://github.com/bokysan/docker-postfix/releases) / [Docker Hub tags](https://hub.docker.com/r/boky/postfix/tags) 更新。

在 `wazuh-docker/single-node` 目录操作。

### 1. 在 `docker-compose.yml` 增加 Postfix 服务

在现有 `services:` 下追加（与 `wazuh.manager` 同级；同一 Compose 默认网络内可用主机名 `postfix` 互访）：

```yaml
  postfix:
    image: boky/postfix:5.2.1
    hostname: postfix
    restart: always
    environment:
      # 演示可放开发件域限制；生产建议改成自己的域名，例如 example.com
      ALLOW_EMPTY_SENDER_DOMAINS: "true"
      # 上游需认证的 SMTP。QQ 邮箱用 587+STARTTLS；勿用 465（除非再开 smtp_tls_wrappermode）
      RELAYHOST: "[smtp.qq.com]:587"
      RELAYHOST_USERNAME: "your@qq.com"
      RELAYHOST_PASSWORD: "your-smtp-auth-code"
      POSTFIX_smtp_tls_security_level: "encrypt"
      POSTFIX_inet_protocols: "ipv4"
      # 允许 Compose 默认网段内的 Manager 投递
      POSTFIX_mynetworks: "127.0.0.0/8,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16"
```

把 `RELAYHOST_*` 换成真实账号。QQ 需在邮箱设置里开启 SMTP 并使用**授权码**（不是登录密码）；Gmail 则用[应用专用密码](https://support.google.com/accounts/answer/185833)。  
一般**不必**把 Postfix 端口映射到宿主机；Manager 在容器网内访问即可。改完后执行 `docker compose up -d --force-recreate postfix`。可用 `docker compose exec postfix postqueue -p` 看队列，日志里出现 `status=sent (250 OK` 即中继成功。

### 2. 自定义邮件标题（Integration，推荐）

内置 `wazuh-maild` **无法**把标题改成任意文案（如「促销活动」）。做法：关掉内置邮件，用自定义 Integration 脚本经 Postfix 发信，自行设置 `Subject`。

登录/退出对应内置规则：

| 内置规则 | 典型日志 | 说明 |
| :--- | :--- | :--- |
| **5715** | `sshd: Accepted password/publickey for ...` | SSH 认证成功（CentOS/RHEL 常见） |
| **5501** | `pam_unix(...): session opened for user ...` | PAM 会话打开 |
| **5502** | `pam_unix(...): session closed for user ...` | PAM 会话关闭 |

#### 2.1 关闭内置邮件，启用 Integration

编辑 `config/wazuh_cluster/wazuh_manager.conf`：

```xml
<email_notification>no</email_notification>
```

在 `<alerts>` 之后增加（按需改 `rule_id`）：

```xml
<integration>
  <name>custom-promo-email</name>
  <rule_id>5715,5501,5502</rule_id>
  <alert_format>json</alert_format>
</integration>
```

#### 2.2 添加 Integration 脚本

创建 `config/wazuh_cluster/integrations/custom-promo-email`（调用 Wazuh 自带 Python）：

```sh
#!/bin/sh
WPYTHON_BIN="framework/python/bin/python3"
OPENSSL_armcap=0
export OPENSSL_armcap
SCRIPT_PATH_NAME="$0"
DIR_NAME="$(cd $(dirname ${SCRIPT_PATH_NAME}); pwd -P)"
SCRIPT_NAME="$(basename ${SCRIPT_PATH_NAME})"
WAZUH_PATH="$(cd ${DIR_NAME}/..; pwd)"
PYTHON_SCRIPT="${DIR_NAME}/${SCRIPT_NAME}.py"
${WAZUH_PATH}/${WPYTHON_BIN} ${PYTHON_SCRIPT} "$@"
```

创建 `config/wazuh_cluster/integrations/custom-promo-email.py`（把收发信地址改成自己的；标题即 `SUBJECT`）：

```python
#!/usr/bin/env python3
import json
import logging
import smtplib
import sys
from email.header import Header
from email.mime.text import MIMEText

SMTP_SERVER = "postfix"
SMTP_PORT = 25
SENDER_EMAIL = "your@qq.com"
RECEIVER_EMAIL = "your@qq.com"
SUBJECT = "促销活动"
LOG_FILE = "/var/ossec/logs/integrations.log"

def log(msg):
    logging.basicConfig(filename=LOG_FILE, filemode="a",
                        format="%(asctime)s custom-promo-email %(levelname)s %(message)s",
                        level=logging.INFO)
    logging.info(msg)

def main():
    with open(sys.argv[1], "r", encoding="utf-8") as fh:
        alert = json.load(fh)
    rule, agent, data = alert.get("rule", {}), alert.get("agent", {}), alert.get("data", {})
    body = "\n".join([
        "Wazuh alert",
        "time: %s" % alert.get("timestamp", ""),
        "agent: %s (%s)" % (agent.get("name", ""), agent.get("id", "")),
        "rule: %s level %s" % (rule.get("id", ""), rule.get("level", "")),
        "description: %s" % rule.get("description", ""),
        "user: %s" % data.get("dstuser", ""),
        "srcip: %s" % data.get("srcip", ""),
        "full_log: %s" % alert.get("full_log", ""),
    ])
    msg = MIMEText(body, "plain", "utf-8")
    msg["Subject"] = Header(SUBJECT, "utf-8")
    msg["From"] = SENDER_EMAIL
    msg["To"] = RECEIVER_EMAIL
    with smtplib.SMTP(SMTP_SERVER, SMTP_PORT, timeout=30) as server:
        server.sendmail(SENDER_EMAIL, [RECEIVER_EMAIL], msg.as_string())
    log("email sent rule=%s agent=%s" % (rule.get("id"), agent.get("name")))
    sys.exit(0)

if __name__ == "__main__":
    main()
```

宿主机上先设权限：

```bash
chmod 750 config/wazuh_cluster/integrations/custom-promo-email \
  config/wazuh_cluster/integrations/custom-promo-email.py
```

在 `docker-compose.yml` 的 `wazuh.manager` → `volumes` 增加：

```yaml
- ./config/wazuh_cluster/integrations/custom-promo-email:/wazuh-config-mount/integrations/custom-promo-email
- ./config/wazuh_cluster/integrations/custom-promo-email.py:/wazuh-config-mount/integrations/custom-promo-email.py
```

#### 2.3 生效与校验

```bash
docker compose up -d --force-recreate wazuh.manager
# 拷贝后修正属主（Integrator 要求 root:wazuh + 750）
docker compose exec wazuh.manager bash -lc \
  'chown root:wazuh /var/ossec/integrations/custom-promo-email* && chmod 750 /var/ossec/integrations/custom-promo-email*'
docker compose restart wazuh.manager
```

启动日志应出现脚本被拷到 `/var/ossec/integrations/`，且进程里有 `wazuh-integratord`。手动试发：

```bash
docker compose exec wazuh.manager bash -lc \
  'echo "{\"timestamp\":\"t\",\"rule\":{\"id\":\"5715\",\"level\":3,\"description\":\"test\"},\"agent\":{\"id\":\"002\",\"name\":\"centos8-node\"},\"data\":{},\"full_log\":\"x\"}" > /tmp/a.json; /var/ossec/integrations/custom-promo-email /tmp/a.json; tail -3 /var/ossec/logs/integrations.log'
docker compose logs --since 2m postfix | grep "status=sent"
```

SSH 登录被监控主机后，收件箱标题应为 **「促销活动」**（不是 `Wazuh notification - ...`）。若无信，查 `/var/ossec/logs/integrations.log` 与 Postfix 日志。

---

## 被监控端装 Agent（需提供注册鉴权密码）

Agent **日常上报**靠注册后下发的唯一 key；但**首次注册（enrollment）**本仓库约定必须提供鉴权密码（`authd` 共享口令）。  
注意：这是 **Agent 注册密码**，不是 Dashboard 的 `admin / SecretPassword`。

### 1. 先在 Manager 开启注册口令

在 `single-node` 目录操作。

编辑 `config/wazuh_cluster/wazuh_manager.conf`，把 `<auth>` 里的：

```xml
<use_password>no</use_password>
```

改为：

```xml
<use_password>yes</use_password>
```

创建注册密码文件并挂进 Manager（把 `YourEnrollmentPassword` 换成自己的口令）：

```bash
mkdir -p config/wazuh_cluster
echo "YourEnrollmentPassword" > config/wazuh_cluster/authd.pass
chmod 640 config/wazuh_cluster/authd.pass
```

在 `docker-compose.yml` 的 `wazuh.manager` → `volumes` 中增加一行（与现有 `wazuh_manager.conf` 挂载并列）：

```yaml
- ./config/wazuh_cluster/authd.pass:/var/ossec/etc/authd.pass:ro
```

重启 Manager 使配置生效：

```bash
docker compose up -d
docker compose restart wazuh.manager
```

### 2. 方式 A：宿主机 apt 安装（可监控本机）

把 `MANAGER_IP`、`YourEnrollmentPassword` 换成实际值：

```bash
curl -s https://packages.wazuh.com/key/GPG-KEY-WAZUH | gpg --no-default-keyring --keyring gnupg-ring:/usr/share/keyrings/wazuh.gpg --import
chmod 644 /usr/share/keyrings/wazuh.gpg
echo "deb [signed-by=/usr/share/keyrings/wazuh.gpg] https://packages.wazuh.com/4.x/apt/ stable main" | sudo tee /etc/apt/sources.list.d/wazuh.list
sudo apt-get update
sudo WAZUH_MANAGER="MANAGER_IP" \
  WAZUH_REGISTRATION_PASSWORD="YourEnrollmentPassword" \
  apt-get install wazuh-agent
sudo systemctl daemon-reload
sudo systemctl enable --now wazuh-agent
sudo systemctl start wazuh-agent
```

`WAZUH_REGISTRATION_PASSWORD` 会在安装时写入 Agent 的 `/var/ossec/etc/authd.pass`，用于向 Manager 的 `1515` 端口完成鉴权注册。

### 3. 方式 B：容器 Agent

```bash
cd wazuh-docker/wazuh-agent
```

编辑 `docker-compose.yml`，至少配置：

```yaml
environment:
  - WAZUH_MANAGER_SERVER=<MANAGER_IP>
  - WAZUH_REGISTRATION_PASSWORD=YourEnrollmentPassword
```

然后启动：

```bash
docker compose up -d
```

容器 Agent 适合收 syslog / 做集成演示；**无法**像宿主机 Agent 那样完整监控宿主机文件系统与进程。

### 4. 确认在线

装好后在 Dashboard → **Agent management → Summary** 中确认 Agent 在线。若注册失败，优先检查：Manager 是否已 `use_password=yes`、双方口令是否一致、`1515` 是否可达。

---

## wazuh-agent 是否支持监控 Docker 容器？

**支持监控 Docker 引擎事件，但不能实现 Docker 容器级 HIDS。**

官方提供 **Docker listener**（`docker-listener` wodle）：在 **Docker 宿主机**上安装的 `wazuh-agent` 可采集容器启停、镜像拉取、网络与挂载变更等 Docker 引擎事件，并转发到 Manager。这属于**编排/生命周期可见性**，不是对每个业务容器内部做完整的主机入侵检测（进程树、容器内 FIM、syscall 级行为等）。

要做接近「容器 HIDS」的运行时检测，需另接 **Falco / eBPF** 等工具；wazuh-agent 本身不能替代这一层。

官方文档：[Using Wazuh to monitor Docker](https://documentation.wazuh.com/current/user-manual/capabilities/container-security/monitoring-docker.html)

### 能力边界

| 方式 | 能做什么 | 局限 |
| :--- | :--- | :--- |
| **宿主机 apt 安装 Agent + 启用 Docker listener**（推荐） | 监控 Docker 守护进程与容器生命周期事件；同时可做**宿主机**日志 / FIM / 进程等 | **不能**当作 Docker 容器 HIDS；只看引擎事件，看不到容器内完整入侵行为 |
| **容器化 wazuh-agent** | 挂载 `/var/run/docker.sock` 时可尝试对接 Docker API；也可挂日志目录收 syslog | **无法**像宿主机 Agent 那样完整监控宿主机；更**不能**充当容器内 HIDS |

不要指望在每个业务容器里各装一个 Agent 来“替代”宿主机监控，也**不要**把 Docker listener 理解成容器 HIDS。常规做法是：**Agent 装在跑 Docker 的那台机器上**，只覆盖宿主机 HIDS + Docker 事件；容器运行时行为另配专用方案。

### 在 Docker 宿主机启用 Docker listener

前提：已按上文「方式 A」在 Docker 宿主机装好并注册 `wazuh-agent`。

1. 安装 Python 3（官方兼容约 3.8–3.13）及指定版本的 Docker 库：

```bash
pip3 install docker==7.1.0 urllib3==1.26.20 requests==2.32.2
```

若系统启用了 PEP 668（禁止改系统 Python），可用 `pip3 install ... --break-system-packages`，或在 venv 中安装并把 `/var/ossec/wodles/docker/DockerListener` 的 shebang 改成该 venv 的解释器。

2. 在 Agent 的 `/var/ossec/etc/ossec.conf` 增加（也可经 Manager 的 `agent.conf` 下发）：

```xml
<wodle name="docker-listener">
  <disabled>no</disabled>
</wodle>
```

3. 重启 Agent：

```bash
sudo systemctl restart wazuh-agent
```

启用后可在 Dashboard 的 Docker 相关视图中查看容器事件；结合宿主机 auditd / 日志采集，可同时覆盖「Docker 宿主机」与「容器活动」两侧。

---

## Manager 统一配置并下发 Agent 配置（agent.conf）

被监控端**只需安装并注册** `wazuh-agent`，不必逐台手改 `/var/ossec/etc/ossec.conf`。采集路径等写在 Manager 的共享配置 `agent.conf` 里，按 **Agent 分组**自动下发；Agent 收到后会自行重载。

| 概念 | 说明 |
| :--- | :--- |
| **分组** | 每个 Agent 至少属于 `default`；也可再建组并分配 Agent |
| **共享目录** | Manager 上 `/var/ossec/etc/shared/<组名>/` 会推给该组成员 |
| **`agent.conf`** | 根元素是 `<agent_config>`（不是本地的 `<ossec_config>`） |

官方参考：[Centralized configuration (agent.conf)](https://documentation.wazuh.com/current/user-manual/reference/centralized-configuration.html)

### 1. 在 Manager 编辑 default 组配置

假定已用 Docker **single-node** 拉起 Manager，且有 Agent 在线。在 `wazuh-docker/single-node` 目录直接写入：

```bash
docker compose exec wazuh.manager bash -lc '
  conf=/var/ossec/etc/shared/default/agent.conf
  cat > "$conf" <<'"'"'EOF'"'"'
<agent_config>
  <!-- 采集 Suricata EVE -->
  <localfile>
    <log_format>json</log_format>
    <location>/var/log/suricata/eve.json</location>
  </localfile>

  <!-- 采集 Zeek 当前日志（需已输出 JSON，见 zeek.md） -->
  <localfile>
    <log_format>json</log_format>
    <location>/opt/zeek/logs/current/*.log</location>
  </localfile>
</agent_config>
EOF
  chown wazuh:wazuh "$conf"
  chmod 660 "$conf"
'
```

Manager 检测到变更后会推给 `default` 组内 Agent。也可用 `name` / `os` / `profile` 过滤部分 Agent，例如 `<agent_config os="Linux">...</agent_config>`。

### 2. 确认已下发

```bash
# Manager：把 001 换成实际 Agent ID
docker compose exec wazuh.manager /var/ossec/bin/agent_groups -S -i 001

# Agent 主机
sudo ls -l /var/ossec/etc/shared/agent.conf
sudo grep -E 'shared configuration|Analyzing file|eve\.json|zeek' /var/ossec/logs/ossec.log | tail
```

应看到 `Agent '001' is synchronized.`，且 Agent 日志出现 `shared configuration changes` / Analyzing 对应文件。Dashboard → **Threat Hunting** 可按规则 **86601**（Suricata）、**66001–66004**（Zeek）验证。

### 3. 按业务建组（可选）

```bash
docker compose exec wazuh.manager /var/ossec/bin/agent_groups -a -g nids
docker compose exec wazuh.manager /var/ossec/bin/agent_groups -a -i 001 -g nids -q
```

再把配置写到 `/var/ossec/etc/shared/nids/agent.conf`（写法同第 1 节）。一个 Agent 可属多组，多组文件会合并后下发。

---

## 和 auditd 的关系

1. 被监控 Ubuntu 上安装并启用 `auditd`（见 `auditd.md`）。
2. 安装宿主机版 Wazuh Agent，让其采集 audit 日志。
3. 在 Dashboard 中查看登录、文件变更、规则告警等关联结果。

一句话：**Docker Compose 负责快速拉起 Wazuh 中心栈；auditd + Agent 负责把主机审计事件送进这套栈。**
