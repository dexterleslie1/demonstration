## Zeek 是什么？

**Zeek**（原名 **Bro**）是开源的**网络流量分析 / NSM** 框架。它旁路观察流量，深度解析协议，持续写出结构化日志（连接、DNS、HTTP、SSL/TLS 等），供威胁狩猎与调查溯源使用。

相对 **Suricata / Snort**（偏规则告警），Zeek 更偏**把流量变成可检索的协议台账**。

官网：https://zeek.org/  
安装文档：https://docs.zeek.org/en/current/install.html  
二进制包说明：https://github.com/zeek/zeek/wiki/Binary-Packages

---

## 在 Ubuntu 上安装 Zeek（官方二进制包）

Ubuntu 默认源里的 Zeek 往往较旧或不完整。演示/实验环境推荐用 Zeek 项目通过 **openSUSE Build Service (OBS)** 提供的官方二进制包，安装前缀为 `/opt/zeek`。

### 1. 环境要求

*   系统：Ubuntu **22.04** 或 **24.04**（下文以这两版为例；其他版本把仓库路径里的 `xUbuntu_XX.XX` 换成对应代号）
*   权限：需要 `sudo`
*   抓真实网卡流量时：建议有权限使用网卡（见「常用命令用法」→「抓包权限」）

先确认版本：

```bash
. /etc/os-release
echo "$VERSION_ID"
```

### 2. 添加 OBS 仓库与密钥

**Ubuntu 24.04：**

```bash
echo 'deb https://download.opensuse.org/repositories/security:/zeek/xUbuntu_24.04/ /' \
  | sudo tee /etc/apt/sources.list.d/security:zeek.list

curl -fsSL https://download.opensuse.org/repositories/security:zeek/xUbuntu_24.04/Release.key \
  | gpg --dearmor \
  | sudo tee /etc/apt/trusted.gpg.d/security_zeek.gpg > /dev/null
```

**Ubuntu 22.04：**

```bash
echo 'deb https://download.opensuse.org/repositories/security:/zeek/xUbuntu_22.04/ /' \
  | sudo tee /etc/apt/sources.list.d/security:zeek.list

curl -fsSL https://download.opensuse.org/repositories/security:zeek/xUbuntu_22.04/Release.key \
  | gpg --dearmor \
  | sudo tee /etc/apt/trusted.gpg.d/security_zeek.gpg > /dev/null
```

### 3. 安装软件包

更新索引后安装。包名怎么选：

| 包名 | 含义 | 适用 |
| :--- | :--- | :--- |
| **`zeek-8.0`** | 当前 **LTS** 线（8.0.x），版本更稳 | 实验/长期演示优先推荐 |
| **`zeek`** | 最新特性版（会随新发布升级） | 想跟最新功能 |
| **`zeek-nightly`** | 每日构建，装到 `/opt/zeek-nightly` | 一般演示不必用 |

推荐 LTS：

```bash
sudo apt update
sudo apt install -y zeek-8.0
```

若要最新特性版：

```bash
sudo apt update
sudo apt install -y zeek
```

安装完成后，主程序在 `/opt/zeek/bin/`（nightly 则在 `/opt/zeek-nightly/bin/`）。系统会创建 `zeek` 用户组；加入该组的用户可编辑配置并查看日志。

### 4. 配置 PATH

`/opt/zeek/bin` **不会**自动进 `$PATH`，需要手动加上：

```bash
echo 'export PATH=/opt/zeek/bin:$PATH' >> ~/.bashrc
source ~/.bashrc
```

验证：

```bash
which zeek
zeek --version
```

应能看到类似 `zeek version 8.0.x`（或你安装的对应版本）。

也可不改 PATH，直接用全路径：

```bash
/opt/zeek/bin/zeek --version
```

### 5. 配置 JSON 日志并适配 Wazuh（推荐）

默认日志是 **TSV**（带 `#fields` 头）。对接 Wazuh 时需要三件事：

1. 输出 **JSON**（方便 Agent `localfile` 采集）  
2. 补上 **`bro_engine`** 字段（Wazuh 内置规则 `0635-owlh-zeek_rules.xml` / **66001–66004** 依赖它；取值 `SSH` / `SSL` / `DNS` / `CONN`）  
3. 在 **wazuh-agent** 上配置 `localfile`，采集 `/opt/zeek/logs/current/*.log`

Agent 安装与注册见 `wazuh.md`；下文假定本机已装好宿主机版 Agent。

#### 5.1 创建 enrichment 脚本

```bash
sudo vim /opt/zeek/share/zeek/site/owlh.zeek
```

内容：

```zeek
##! Enrich Zeek logs with bro_engine for Wazuh built-in rules
##! (0635-owlh-zeek_rules.xml: 66001-66004)

redef record DNS::Info += {
    bro_engine: string &default="DNS" &log;
};

redef record Conn::Info += {
    bro_engine: string &default="CONN" &log;
};

redef record SSL::Info += {
    bro_engine: string &default="SSL" &log;
};

redef record SSH::Info += {
    bro_engine: string &default="SSH" &log;
};

redef record Weird::Info += {
    bro_engine: string &default="WEIRD" &log;
};

redef record HTTP::Info += {
    bro_engine: string &default="HTTP" &log;
};
```

#### 5.2 在 `local.zeek` 加载

```bash
sudo vim /opt/zeek/share/zeek/site/local.zeek
```

在文件末尾加上：

```zeek
@load policy/tuning/json-logs.zeek
@load owlh.zeek
```

#### 5.3 配置监听网卡（`node.cfg`）

先查看本机网卡名称：

```bash
ip -br link
```

再编辑 Zeek 节点配置，把 `interface=` 改成实际要监听的网卡名（例如 `eth0`、`ens33`）：

```bash
sudo vim /opt/zeek/etc/node.cfg
```

典型片段：

```ini
[worker-1]
type=worker
host=localhost
interface=eth0
```

#### 5.4 生效与核对

```bash
sudo /opt/zeek/bin/zeekctl deploy
head -3 /opt/zeek/logs/current/conn.log
```

应看到以 `{` 开头的 JSON，且含 `"bro_engine":"CONN"`（不是 `#fields`）。

> 说明：只认 **deploy 之后新写出的文件**；旧行不会自动变成 JSON / 不会补上 `bro_engine`。若只用前台 `zeek -r` / `zeek -i`（不经 `zeekctl`），可临时：`zeek -C -r /path/to/sample.pcap policy/tuning/json-logs owlh`（需能加载到 `owlh.zeek`）。

#### ~~5.5 配置 wazuh-agent 采集 Zeek 日志~~

> **已划掉，无需在 Agent 上手工改配置。** Wazuh Manager 可统一编写并下发 `agent.conf`，本步只需安装 `wazuh-agent` 即可；采集 Zeek 日志的 `<localfile>` 等配置由 Manager 侧集中管理。

~~编辑 Agent 配置：~~

```bash
sudo vim /var/ossec/etc/ossec.conf
```

~~在 `<ossec_config>` 内追加（可与已有 `<localfile>` 并列）：~~

```xml
<localfile>
  <log_format>json</log_format>
  <location>/opt/zeek/logs/current/*.log</location>
</localfile>
```

*   ~~**`log_format`**：必须是 `json`（与上文 JSON 输出一致；勿用 `syslog`）~~  
*   ~~**`location`**：`zeekctl` 当前日志目录；通配符会覆盖 `conn.log`、`dns.log`、`ssl.log`、`ssh.log` 等~~  
*   ~~演示可只采部分文件，例如：`<location>/opt/zeek/logs/current/dns.log</location>`~~

~~重启 Agent 使配置生效：~~

```bash
sudo systemctl restart wazuh-agent
sudo systemctl status wazuh-agent --no-pager
```

~~确认 Agent 能读到日志（宿主机）：~~

```bash
sudo grep -E 'zeek|localfile' /var/ossec/logs/ossec.log | tail
ls -l /opt/zeek/logs/current/*.log
```

~~有流量后，在 Manager 侧可看到命中内置规则的告警（规则 **66004** CONN、**66003** DNS、**66002** SSL、**66001** SSH）：~~

```bash
# 若 Manager 在 Docker single-node：
docker compose exec wazuh.manager grep -E '6600[1-4]|bro_engine' /var/ossec/logs/alerts/alerts.json | tail
```

~~Dashboard → **Threat Hunting** 也可按 rule id / `bro_engine` 过滤。~~

> ~~注意：`CONN` 量很大，演示可以，生产易告警爆炸；生产可先只采 `dns.log` / `ssl.log` / `ssh.log`，或提高规则级别阈值。Agent 用户需能读 `/opt/zeek/logs/current/`（通常 root 跑 Agent 即可）。~~

### 6. 配置 systemd 开机自启

长期运行用 **systemd** 管启停，不要一直占着前台 `zeek -i`。需先完成 `node.cfg` 网卡配置，并至少成功执行过一次 `zeekctl deploy`。

创建服务单元：

```bash
sudo vim /etc/systemd/system/zeek.service
```

内容（结构对齐 Wazuh agent 的 unit，命令换成 `zeekctl`）：

```ini
[Unit]
Description=Zeek Network Security Monitor
Wants=network-online.target
After=network.target network-online.target

[Service]
Type=forking
TimeoutSec=45

ExecStart=/usr/bin/env /opt/zeek/bin/zeekctl start
ExecStop=/usr/bin/env /opt/zeek/bin/zeekctl stop
ExecReload=/usr/bin/env /opt/zeek/bin/zeekctl deploy

KillMode=process

[Install]
WantedBy=multi-user.target
```

加载并设为开机自启、立即启动：

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now zeek
sudo systemctl status zeek --no-pager
```

日常启停 / 重载配置：

```bash
sudo systemctl start zeek
sudo systemctl stop zeek
sudo systemctl reload zeek    # 等价于 zeekctl deploy
sudo systemctl restart zeek
```

关闭开机自启（不删 unit 文件）：

```bash
sudo systemctl disable zeek
```

### 7. 卸载

```bash
sudo apt remove --purge -y zeek-8.0
# 若当时装的是特性版：sudo apt remove --purge -y zeek
sudo rm -f /etc/apt/sources.list.d/security:zeek.list
sudo apt update
```

`/opt/zeek` 若仍有残留配置/日志，可按需手动删除（确认不再需要后再删）。

---

## 常用命令用法

下面只讲最常用的运行参数。未配置 `PATH` 时，把 `zeek` 换成 `/opt/zeek/bin/zeek`。日志默认写在**当前工作目录**（`zeekctl` 长期运行则见「日志目录与常见文件」）。

### 冒烟测试（离线 PCAP，不必先有镜像口）

用任意 `.pcap` 跑一遍，确认能出日志：

```bash
mkdir -p ~/zeek-demo && cd ~/zeek-demo
zeek -C -r /path/to/sample.pcap
ls -la
```

*   `-r`：读 PCAP 文件（离线分析）
*   `-C`：忽略校验和错误（很多镜像/虚拟网卡抓包会用到）

成功时当前目录会出现 `conn.log`、`dns.log`、`http.log` 等（视流量内容而定）。查看连接日志示例：

```bash
head conn.log
# 若已装 zeek-cut：
# zeek-cut id.orig_h id.resp_h service < conn.log | head
```

### `-r`：读 PCAP（离线分析）

从抓包文件分析，**不监听网卡**，适合冒烟测试与事后溯源：

```bash
cd ~/zeek-demo
zeek -r /path/to/sample.pcap
```

*   `-r <file>`：指定要读的 `.pcap` / `.pcapng`
*   分析结束后进程退出，同目录生成 `conn.log`、`dns.log` 等（视流量内容而定）

### `-C`：忽略校验和错误

很多镜像口、虚拟网卡、重放流量的校验和是错的。不加 `-C` 时，Zeek 可能大量丢弃这类包，日志很少或为空：

```bash
zeek -C -r /path/to/sample.pcap
```

*   `-C`：不校验 IP/TCP/UDP 校验和，照常解析
*   可与 `-r`、`-i` 组合；演示/虚拟机环境几乎总是建议加上

### `-i`：监听网卡（在线分析）

先看网卡名：

```bash
ip -br link
```

对接口 `eth0`（请改成你的网卡名，例如 `ens33`、`enp0s3`）前台跑一小会儿：

```bash
cd ~/zeek-demo
sudo /opt/zeek/bin/zeek -i eth0 -C
```

`Ctrl+C` 结束。同目录会落下实时分析产生的日志。

*   `-i <iface>`：在该网卡上抓包并分析
*   通常需要 root，或已按下文「抓包权限」配置 `setcap` / 加入 `zeek` 组
*   与 `-C` 一起用很常见：`zeek -i eth0 -C`

生产/长期运行更常用 **ZeekControl**（`zeekctl`）管理节点与接口，配置在 `/opt/zeek/etc/node.cfg`（见安装步骤 5.3）。单机演示可先用上面的 `zeek -i` / `zeek -r`。日志位置见「日志目录与常见文件」。

### 抓包权限（可选）

反复 `sudo` 不方便时，可把当前用户加入 `zeek` 组，并为 `zeek` 授予抓包能力（按环境谨慎操作）：

```bash
sudo usermod -aG zeek "$USER"
# 重新登录后组生效

sudo setcap cap_net_raw,cap_net_admin=eip /opt/zeek/bin/zeek
```

之后一般可不加 `sudo` 监听网卡（仍取决于发行版与安全策略）。虚拟机/实验室改完能力后若异常，可去掉：

```bash
sudo setcap -r /opt/zeek/bin/zeek
```

### 参数对照

| 参数 | 含义 | 典型场景 |
| :--- | :--- | :--- |
| **`-r <pcap>`** | 读抓包文件 | 离线分析、冒烟测试 |
| **`-C`** | 忽略校验和错误 | 镜像/虚拟网卡/重放流量 |
| **`-i <iface>`** | 监听网卡 | 实时分析、短时演示 |

`-r` 与 `-i` **二选一**（一次运行要么读文件，要么听网卡）；`-C` 可与二者搭配。

---

## 日志目录与常见文件

用 `zeekctl` 长期跑时，**当前正在写的日志**在：

```bash
ls -lh /opt/zeek/logs/current
```

历史轮转日志在 `/opt/zeek/logs/YYYY-MM-DD/`。前台 `zeek -i` / `zeek -r` 则日志写在**当前工作目录**，不一定是这里。

### 常见文件含义

| 文件 | 作用 |
| :--- | :--- |
| **`conn.log`** | **连接台账**（最常用）。每条 TCP/UDP/ICMP 会话一行：源/目的 IP 端口、协议、服务、字节数、状态、时长等 |
| **`dns.log`** | **DNS 查询/应答**：查询名、类型、应答、应答码、解析到的地址等 |
| **`notice.log`** | **Notice 告警/提示**：策略脚本判定出的异常或值得关注的事件（如敏感活动、策略命中） |
| **`capture_loss.log`** | **抓包丢包统计**：接口是否跟得上流量；丢包高说明机器/网卡/镜像压力过大 |
| **`stats.log`** | **Zeek 进程运行统计**：处理速率、内存、队列等，用于健康度与性能排查 |
| **`telemetry.log`** | **遥测/指标**：更细的内部性能与计数器（排障、容量评估时用，日常狩猎较少直接读） |
| **`stdout.log`** | Zeek/zeekctl 进程的**标准输出**（启动信息等） |
| **`stderr.log`** | Zeek/zeekctl 进程的**标准错误**（报错、警告；起不来或异常时先看这里） |

流量内容不同，还可能出现 `http.log`、`ssl.log`、`files.log`、`weird.log` 等；没有对应协议流量时就不会生成。

### 快速查看示例

未开 JSON 时，字段名以文件头 `#fields` 行为准；若已按上文「配置 JSON 日志并适配 Wazuh」加载 `json-logs.zeek`，则每行是一条 JSON：

```bash
cd /opt/zeek/logs/current
head -1 conn.log
# TSV 时可用：
# zeek-cut id.orig_h id.resp_h service duration < conn.log | head
# zeek-cut query qtype_name answers < dns.log | head
```

---

## 常见问题

| 现象 | 处理 |
| :--- | :--- |
| `zeek: command not found` | 未配置 PATH，执行 `source ~/.bashrc` 或使用 `/opt/zeek/bin/zeek` |
| `apt update` 报密钥/仓库错误 | 按第 2 步重新导入对应 Ubuntu 版本的 `Release.key`；确认 `sources.list.d` 里版本号与系统一致 |
| 监听网卡报权限不足 | 用 `sudo`，或按「常用命令用法」→「抓包权限」配置 capabilities / 组 |
| 几乎没有日志 | 接口无流量、镜像未送到该口，或只读了空/无关 PCAP；先用 `zeek -r` 验证安装本身 |
| 日志仍是 `#fields` 不是 JSON | 确认 `local.zeek` 已 `@load policy/tuning/json-logs.zeek`，并已 `zeekctl deploy`；只看新写出的文件 |

---

## 小结

在 Ubuntu 上装 Zeek 的推荐路径：

1. 添加 OBS 的 `security:zeek` 仓库与密钥  
2. `apt install zeek-8.0`（LTS）或 `zeek`（最新特性版）  
3. 把 `/opt/zeek/bin` 加入 `PATH`  
4. （对接 Wazuh 时）加载 `json-logs.zeek` + `owlh.zeek`，`zeekctl deploy` 后确认 JSON 含 `bro_engine`；再在 Agent `ossec.conf` 用 `localfile`（`json`）采集 `/opt/zeek/logs/current/*.log`  
5. 用 `zeek --version` 与 `zeek -r <pcap>` 做冒烟测试  

更完整的概念说明见仓库内 `网络安全.md` 的「Zeek是什么呢？」一节。
