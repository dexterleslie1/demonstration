## Suricata 是什么？

**Suricata** 是高性能开源 **NIDS / NIPS** 引擎（兼部分 NSM 能力）。它旁路或串接在链路上，深度解析流量、匹配规则库，发现扫描、漏洞利用、恶意通信等，并输出告警与协议日志。

相对 **Zeek**（偏协议台账与狩猎），Suricata 更偏**规则告警与实时检测**；相对经典 **Snort**，更强调多线程与现代协议解析。

官网：https://suricata.io/  
安装文档：https://docs.suricata.io/en/latest/install/ubuntu.html  
快速入门：https://docs.suricata.io/en/latest/quickstart.html

概念说明见仓库内 `网络安全.md` 的「Suricata是什么呢？」一节。

---

## 在 Ubuntu 24.04 上安装 Suricata（官方 PPA）

Ubuntu 默认源里的 Suricata 往往较旧。演示/实验环境推荐用 **OISF** 维护的 **`ppa:oisf/suricata-stable`**，始终提供最新稳定版（24.04 Noble 已支持）。

### 1. 环境要求

*   系统：Ubuntu **24.04**（下文以此为准；22.04 步骤相同）
*   权限：需要 `sudo`
*   抓真实网卡流量时：需有权限使用网卡（systemd 服务默认以 root 跑即可）

先确认版本：

```bash
. /etc/os-release
echo "$VERSION_ID"
```

应看到 `24.04`。

### 2. 添加 OISF 稳定版 PPA

```bash
sudo apt install -y software-properties-common
sudo add-apt-repository -y ppa:oisf/suricata-stable
sudo apt update
```

| PPA | 含义 | 适用 |
| :--- | :--- | :--- |
| **`ppa:oisf/suricata-stable`** | 最新稳定版（当前为 8.x 线） | 实验/演示优先推荐 |
| **`ppa:oisf/suricata-7.0`** | 7.0.x 维护线 | 需要钉死 7.x 时 |
| **`ppa:oisf/suricata-beta`** | 预发布 / RC | 一般演示不必用 |

### 3. 安装软件包

```bash
sudo apt install -y suricata jq
```

*   **`suricata`**：引擎本体，并带 `suricata-update`、`suricatactl`
*   **`jq`**：方便查看 EVE JSON 日志（官方 Quickstart 推荐一并安装）

需要调试构建时可另装：

```bash
sudo apt install -y suricata-dbg
```

验证版本与编译选项：

```bash
suricata --build-info | head -20
sudo systemctl status suricata --no-pager
```

配置文件默认在 `/etc/suricata/suricata.yaml`，日志在 `/var/log/suricata/`。

### 4. 配置监听网卡与 HOME_NET

先看网卡名与本机网段：

```bash
ip -br addr
```

记下要监控的接口（如 `ens33`、`enp0s3`、`eth0`）。

编辑主配置：

```bash
sudo nano /etc/suricata/suricata.yaml
```

重点改两处：

**（1）`HOME_NET`** —— 受保护网段。默认已含 RFC1918（`10.0.0.0/8`、`172.16.0.0/12`、`192.168.0.0/16`）。演示机若在这些网段内通常可不动；若只想盯本机/指定子网，可改成例如：

```yaml
vars:
  address-groups:
    HOME_NET: "[192.168.1.0/24]"
    EXTERNAL_NET: "!$HOME_NET"
```

**（2）`af-packet` 接口名** —— 必须改成你的真实网卡：

```yaml
af-packet:
  - interface: ens33
    cluster-id: 99
    cluster-type: cluster_flow
    defrag: yes
    use-mmap: yes
    tpacket-v3: yes
```

把 `ens33` 换成 `ip -br link` 看到的名字。

> **注意**：Debian/Ubuntu 包还有 `/etc/default/suricata`（含 `IFACE`、`LISTENMODE`）。当 `LISTENMODE=af-packet`（默认 IDS）时，**实际监听口以 `suricata.yaml` 的 `af-packet` 为准**，`IFACE` 会被忽略。两边都改容易踩坑，演示优先只改 yaml。

### 5. 更新规则（ET Open）

规则未装齐时告警很少。用自带的 `suricata-update` 拉取 Emerging Threats Open：

```bash
sudo suricata-update
```

规则默认装到 `/var/lib/suricata/rules/`（配置里 `default-rule-path` 已指向此处）。

之后可定期更新：

```bash
sudo suricata-update
sudo systemctl restart suricata
```

### 6. 启动与核对

```bash
sudo systemctl enable --now suricata
sudo systemctl restart suricata
sudo systemctl status suricata --no-pager
sudo tail -n 30 /var/log/suricata/suricata.log
```

日志末尾应类似：

```text
... all N packet processing threads, ... management threads initialized, engine started.
```

看抓包统计（约每 8 秒刷新）：

```bash
sudo tail -f /var/log/suricata/stats.log
```

### 7. 冒烟测试（触发一条告警）

ET Open 里有一条专门用于自测的规则（sid **2100498**）。另开终端盯 `fast.log`，再访问测试页：

```bash
sudo tail -f /var/log/suricata/fast.log
```

另一个终端：

```bash
curl http://testmynids.org/uid/index.html
```

`fast.log` 中应出现类似：

```text
[1:2100498:7] GPL ATTACK_RESPONSE id check returned root ...
```

用 EVE JSON 看更详细字段（需已装 `jq`）：

```bash
sudo tail -f /var/log/suricata/eve.json | jq 'select(.event_type=="alert")'
```

### 8. 离线读 PCAP（可选）

不必先有镜像口时，可用 `-r` 分析抓包文件：

```bash
mkdir -p ~/suricata-demo && cd ~/suricata-demo
sudo suricata -c /etc/suricata/suricata.yaml -r /path/to/sample.pcap -l .
ls -la
```

*   `-r`：读 PCAP  
*   `-l .`：日志写到当前目录（避免与服务版 `/var/log/suricata` 混在一起）  
*   前台跑完即退出；成功时会出现 `eve.json`、`fast.log` 等

### 9. 适配 Wazuh（推荐）

Suricata 默认写 **EVE JSON**（`/var/log/suricata/eve.json`）。Wazuh 内置 Suricata 解码与规则（如 **86601**：`Suricata: Alert - ...`），Agent 用 `localfile` 采集即可。

Agent 安装与注册见 `wazuh.md`；下文假定本机已装好宿主机版 Agent。

编辑 Agent 配置：

```bash
sudo nano /var/ossec/etc/ossec.conf
```

在 `<ossec_config>` 内追加：

```xml
<localfile>
  <log_format>json</log_format>
  <location>/var/log/suricata/eve.json</location>
</localfile>
```

*   **`log_format`**：必须是 `json`  
*   **`location`**：与 Suricata EVE 路径一致  

重启 Agent：

```bash
sudo systemctl restart wazuh-agent
sudo systemctl status wazuh-agent --no-pager
```

确认在采集：

```bash
sudo grep -E 'eve\.json|Analyzing file' /var/ossec/logs/ossec.log | tail
```

有告警后，在 Manager / Dashboard 可按 `rule.groups:suricata` 或规则 **86601** 过滤。演示可用上文 `curl http://testmynids.org/uid/index.html` 触发。

> 说明：`eve.json` 里还有 `dns` / `http` / `tls` / `stats` 等事件；Wazuh 默认主要对 **`event_type=="alert"`** 升成可见告警，其它类型多为信息级。

### 10. 卸载

```bash
sudo systemctl disable --now suricata
sudo apt remove --purge -y suricata
sudo add-apt-repository -y --remove ppa:oisf/suricata-stable
sudo apt update
```

配置与日志若仍残留，可按需删除（确认不再需要后再删）：

```bash
# sudo rm -rf /etc/suricata /var/log/suricata /var/lib/suricata
```

---

## 常用命令用法

### 服务管理

```bash
sudo systemctl start|stop|restart|status suricata
sudo journalctl -u suricata -f
```

### 规则管理

```bash
sudo suricata-update              # 拉取/更新规则
sudo suricata-update list-sources # 查看可用规则源
suricata -T -c /etc/suricata/suricata.yaml   # 测试配置是否合法
```

### 运行参数（前台/一次性）

| 参数 | 含义 | 典型场景 |
| :--- | :--- | :--- |
| **`-c <yaml>`** | 指定配置文件 | 几乎总是带上 `/etc/suricata/suricata.yaml` |
| **`-i <iface>`** | 监听网卡（自动选较合适的抓包方式） | 短时前台演示 |
| **`--af-packet[=iface]`** | 用 AF_PACKET 抓包 | 与 yaml 中 IDS 模式一致 |
| **`-r <pcap>`** | 读抓包文件 | 离线分析、冒烟测试 |
| **`-l <dir>`** | 日志输出目录 | 前台/离线时避免写乱系统日志目录 |
| **`-T`** | 只测试配置后退出 | 改完 yaml 先校验 |

示例：

```bash
# 前台听网卡一会儿（Ctrl+C 结束）
sudo suricata -c /etc/suricata/suricata.yaml -i ens33 -l /tmp/suricata-run

# 测配置
sudo suricata -T -c /etc/suricata/suricata.yaml
```

长期运行优先用 **systemd 服务**，不要长期占着前台进程。

---

## 日志目录与常见文件

服务模式下日志在：

```bash
ls -lh /var/log/suricata/
```

| 文件 | 作用 |
| :--- | :--- |
| **`eve.json`** | **主输出**（JSON Lines）：告警、流、DNS、HTTP、TLS、文件、统计等，对接 Wazuh/SIEM 优先用它 |
| **`fast.log`** | 传统单行告警摘要，人眼快速扫告警方便 |
| **`stats.log`** | 引擎统计（包速率、解码、丢包等），看健康度 |
| **`suricata.log`** | 引擎自身运行日志（启动、加载规则、报错） |

快速查看示例：

```bash
sudo tail -f /var/log/suricata/eve.json | jq 'select(.event_type=="alert")'
sudo tail -f /var/log/suricata/fast.log
sudo grep -E 'Error|Warning|engine started' /var/log/suricata/suricata.log | tail
```

---

## 常见问题

| 现象 | 处理 |
| :--- | :--- |
| `apt` 装不到较新版本 | 确认已加 `ppa:oisf/suricata-stable` 并 `apt update`；不要只用发行版默认源 |
| 服务起来但几乎无告警 | 先跑 `sudo suricata-update`；再做第 7 步自测；确认 `HOME_NET` / 网卡有流量 |
| 听错网卡 / 无包 | 检查 `suricata.yaml` 的 `af-packet.interface`；`LISTENMODE=af-packet` 时忽略 `/etc/default/suricata` 的 `IFACE` |
| `stats.log` 显示 drop 很高 | 机器/网卡跟不上流量，或接口不对；演示环境先确认接口名与是否有镜像流量 |
| Wazuh 看不到 Suricata | 确认 Agent `localfile` 指向 `/var/log/suricata/eve.json` 且 `log_format` 为 `json`；`ossec.log` 里应有 Analyzing file；Dashboard 过滤 `suricata` / 86601 |
| 改完 yaml 起不来 | `sudo suricata -T -c /etc/suricata/suricata.yaml` 查语法；再看 `suricata.log` |

---

## 小结

在 Ubuntu 24.04 上装 Suricata 的推荐路径：

1. 添加 `ppa:oisf/suricata-stable`  
2. `apt install suricata jq`  
3. 在 `/etc/suricata/suricata.yaml` 改对 `af-packet` 网卡（及按需改 `HOME_NET`）  
4. `sudo suricata-update` 拉取规则后 `systemctl restart suricata`  
5. 用 `curl http://testmynids.org/uid/index.html` 与 `fast.log` / `eve.json` 做冒烟测试  
6. （对接 Wazuh 时）Agent 用 `localfile`（`json`）采集 `/var/log/suricata/eve.json`

与 Zeek 的分工：Suricata 负责**规则告警**，Zeek 负责**协议台账**；两者可同机或分机部署，再由 Wazuh 统一汇聚。
