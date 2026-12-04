## Falco 是什么？

**Falco** 是由 Sysdig 发起、现为 **CNCF 毕业项目**的开源 **运行时安全（Runtime Security）** 工具。它部署在 Linux **宿主机**上（Kubernetes 里通常每节点一个 DaemonSet），通过 **eBPF**（默认 modern eBPF probe）或内核模块观测系统调用，用规则引擎匹配异常行为并实时告警。

可以把它理解成基础设施上的「行为摄像头」：不改业务镜像、也不往每个容器里塞 Agent，却能看见**该节点上所有容器与宿主机进程**在内核侧发生了什么，并带上容器名、镜像、K8s Pod/Namespace 等上下文。

官网：https://falco.org/  
文档：https://falco.org/docs/  
为何需要：https://falco.org/about/why-falco/

---

### 1. 定位

| 项目 | 内容 |
| :--- | :--- |
| **名称** | Falco |
| **类型** | 云原生运行时威胁检测 / 容器与主机行为 IDS |
| **观测面** | 主要是 Linux **syscall**（也可经插件扩展其他数据源） |
| **部署方式** | 每台 Linux 节点装一份（有宿主机权限时）；不需要装进每个业务容器 |
| **输出** | stdout、文件、syslog、程序、HTTP 等告警，可再送 SIEM |

---

### 2. 解决什么问题？

传统 **HIDS（如 wazuh-agent）** 很擅长宿主机日志、FIM、进程与合规；对 Docker 最多做到 **引擎事件 / 容器日志采集**，**做不到**「容器内完整 HIDS」——看不到容器里异常起 shell、提权、改敏感路径、意外外联等 **syscall 级行为**。

Falco 补的正是这一层 **Runtime**：

| 痛点 | Falco 如何对上 |
| :--- | :--- |
| 容器生命周期短、不宜每镜像塞 Agent | 宿主机装一次，共享内核即可看见所有容器 |
| 镜像扫描只覆盖“构建时”，跑起来仍可能被攻破 | 关注**运行中**的异常行为，即时告警 |
| 容器逃逸、特权滥用、命名空间篡改 | 规则可检测特权容器、`setns`、敏感挂载等 |
| 落地后执行异常命令（反弹 shell、挖矿、横向） | 检测意外 `exec`、shell/ssh 二进制、异常网络连接等 |
| 告警要进现有 SOC / SIEM | 可写 JSON 文件或转发，由 **Wazuh** 等集中采集与关联 |

一句话：**Falco 解决「容器与云原生负载在运行时的行为可见性与威胁检测」问题**；它不是防火墙，也不替代镜像扫描或宿主机 HIDS。

---

### 3. 默认规则大致盯什么

官方默认规则集常见关注点包括（可按环境裁剪）：

*   特权容器、命名空间变更（如 `setns`）
*   对 `/etc`、`/usr/bin`、`/usr/sbin` 等敏感目录的读写
*   符号链接、属主/权限变更
*   意外网络连接或 socket 变更
*   异常进程拉起（`execve`）、执行 shell / SSH 相关二进制
*   篡改 `coreutils`、登录相关或口令工具等关键可执行文件

规则用 YAML 描述，可自定义「什么算坏行为」。

---

### 4. 和相关方案的关系

| 方案 | 关系 |
| :--- | :--- |
| **wazuh-agent / 传统 HIDS** | 宿主机 FIM、日志、合规；Docker listener 只看引擎事件。**不能**替代 Falco 的容器运行时检测；常与 Falco **互补**，告警汇总进 Wazuh |
| **auditd** | 偏合规审计与「谁做了什么」的落盘证据；Falco 偏**实时规则告警**与容器元数据 enrichment |
| **Suricata / Zeek（NIDS）** | 看网络流量；Falco 看主机/容器内 syscall 行为。加密流量或纯本地操作更依赖 Falco/HIDS |
| **镜像扫描（Trivy 等）** | 构建/部署前找 CVE 与不良配置；Falco 管「跑起来之后」 |
| **商业容器安全平台** | 常内置类似运行时能力；Falco 是开源里最常用的专用 Runtime 检测之一 |

结合本仓库 `wazuh.md` 的结论：要对 Docker 做接近 HIDS 的监控，实践上常用 **宿主机 Wazuh（主机侧）+ Falco（容器运行时）**。

---

### 5. 一句话总结

**Falco = 基于 eBPF/内核观测的云原生运行时安全检测**：在宿主机上看 syscall，用规则发现容器与主机上的异常行为并告警，专门补上传统 HIDS 对「容器内部运行时」覆盖不足的问题。

---

## Ubuntu 24.04 安装 Falco

**支持。** Ubuntu 24.04 可用官方 `.deb` 包安装；内核约 6.8，满足 Modern eBPF（通常 ≥5.8 且带 BTF）。官方入门文档也以 24.04 作为实验环境：https://falco.org/docs/getting-started/falco-linux-quickstart/

> 说明：国内环境访问 `download.falco.org`（CloudFront）以及 `curl` 直链 GitHub Release 常失败，推荐浏览器打开 Releases 页手动下载 `.deb`，再本地 `apt install`。

### 1. 安装步骤（本地 deb）

1. 打开 https://github.com/falcosecurity/falco/releases ，下载与架构匹配的包（示例：`falco-0.45.2-x86_64.deb`），放到当前目录。
2. 安装依赖与 Falco：

```bash
# dialog 用于安装时交互选驱动
sudo apt-get install -y dialog

# 本地安装（文件名按实际下载版本/架构修改）
sudo apt install ./falco-0.45.2-x86_64.deb
```

交互提示时建议选择：

*   **Driver**：`Modern eBPF`（24.04 推荐；一般不必装 `linux-headers` / 编译内核模块）
*   **falcoctl 自动更新规则**：按需选 Yes / No

### 2. 验证服务

```bash
sudo systemctl status falco-modern-bpf.service
```

可选：确认内核已暴露 BTF（Modern eBPF 依赖）：

```bash
uname -r
ls /sys/kernel/btf/vmlinux
```

### 3. 冒烟测试

另开终端持续看告警 JSON：

```bash
sudo tail -f /var/log/falco_events.json
```

触发默认规则（读敏感文件，常对应 `Read sensitive file untrusted`）：

```bash
docker run --rm busybox cat /etc/shadow
```

`falco_events.json` 中出现对应告警即表示运行时检测正常。

### 4. 非交互安装

可跳过 dialog，例如：

```bash
sudo FALCO_FRONTEND=noninteractive FALCO_DRIVER_CHOICE=modern_ebpf apt install ./falco-0.45.2-x86_64.deb
```

包安装说明见：https://falco.org/docs/setup/packages/

---

## Falco和Wazuh集成

流程：**Falco 写 JSON 文件 → wazuh-agent `localfile` 采集 → Manager 用自定义 decoder + rules 出告警**。

本环境与 Zeek 相同：仅靠 JSON 动态字段（如 `output_fields.wazuh_integration`）**无法命中规则**，需在 Manager 上用 `json` 父解码器 + regex 抽出字段后再写规则。

### 1. Manager 自定义解码器

将下列内容放到 single-node 宿主机：`config/wazuh_cluster/decoders/falco_decoders.xml`（与 `zeek_decoders` 同类：挂到 Manager `etc/decoders`）。

```xml
<!--
  Falco JSON 字段映射（挂载到 Manager etc/decoders）。
  与 zeek_decoders 相同：在 json 父解码器上用 regex 抽字段。
  本环境里仅靠 JSON 动态字段（如 output_fields.wazuh_integration）无法命中规则。
-->

<decoder name="falco_decoder">
  <parent>json</parent>
  <regex type="pcre2">"wazuh_integration"\s*:\s*"([^"]+)"</regex>
  <order>falco_integration</order>
</decoder>

<decoder name="falco_decoder">
  <parent>json</parent>
  <regex type="pcre2">"priority"\s*:\s*"([^"]+)"</regex>
  <order>falco_priority</order>
</decoder>

<decoder name="falco_decoder">
  <parent>json</parent>
  <regex type="pcre2">"rule"\s*:\s*"([^"]+)"</regex>
  <order>falco_rule</order>
</decoder>

<decoder name="falco_decoder">
  <parent>json</parent>
  <regex type="pcre2">"output"\s*:\s*"([^"]+)"</regex>
  <order>falco_output</order>
</decoder>
```

抽出字段：`falco_integration` / `falco_priority` / `falco_rule` / `falco_output`。

### 2. Manager 自定义规则

放到：`config/wazuh_cluster/rules/falco_rules.xml`。自定义 rule id 使用 **110100–110199**。

```xml
<!--
  Falco 自定义规则（挂载到 Manager etc/rules）。
  依赖 falco_decoders.xml 抽出的字段：
    falco_integration / falco_priority / falco_rule / falco_output
  自定义 rule id 使用 110100–110199。
-->
<group name="falco,">

  <!-- 总入口：JSON 且 wazuh_integration=falco（level 0 仅分组） -->
  <rule id="110100" level="0">
    <decoded_as>json</decoded_as>
    <field name="falco_integration">falco</field>
    <description>Falco: run-time security logs</description>
    <options>no_full_log</options>
  </rule>

  <rule id="110101" level="4">
    <if_sid>110100</if_sid>
    <field name="falco_priority">Info</field>
    <description>Falco Info: $(falco_rule) - $(falco_output)</description>
    <options>no_full_log</options>
  </rule>

  <rule id="110102" level="6">
    <if_sid>110100</if_sid>
    <field name="falco_priority">Notice</field>
    <description>Falco Notice: $(falco_rule) - $(falco_output)</description>
    <options>no_full_log</options>
  </rule>

  <rule id="110103" level="8">
    <if_sid>110100</if_sid>
    <field name="falco_priority">Warning</field>
    <description>Falco Warning: $(falco_rule) - $(falco_output)</description>
    <options>no_full_log</options>
  </rule>

  <rule id="110104" level="10">
    <if_sid>110100</if_sid>
    <field name="falco_priority">Error</field>
    <description>Falco Error: $(falco_rule) - $(falco_output)</description>
    <options>no_full_log</options>
  </rule>

  <rule id="110105" level="12">
    <if_sid>110100</if_sid>
    <field name="falco_priority">Critical</field>
    <description>Falco Critical: $(falco_rule) - $(falco_output)</description>
    <options>no_full_log</options>
  </rule>

  <rule id="110106" level="14">
    <if_sid>110100</if_sid>
    <field name="falco_priority">Alert</field>
    <description>Falco Alert: $(falco_rule) - $(falco_output)</description>
    <options>no_full_log</options>
  </rule>

  <rule id="110107" level="16">
    <if_sid>110100</if_sid>
    <field name="falco_priority">Emergency</field>
    <description>Falco Emergency: $(falco_rule) - $(falco_output)</description>
    <options>no_full_log</options>
  </rule>

</group>
```

按 Falco `priority` 映射 Wazuh level：Info 4 → Emergency 16。

### 3. Docker Compose 挂载到 wazuh.manager

在 `single-node/docker-compose.yml` 的 `wazuh.manager` → `volumes` 增加（与 Zeek 挂载方式相同，经 `/wazuh-config-mount` 进容器）：

```yaml
- ./config/wazuh_cluster/rules/falco_rules.xml:/wazuh-config-mount/etc/rules/falco_rules.xml
- ./config/wazuh_cluster/decoders/falco_decoders.xml:/wazuh-config-mount/etc/decoders/falco_decoders.xml
```

完整 `wazuh.manager` 服务示例（含上述挂载及其他既有卷）：

```yaml
wazuh.manager:
  image: wazuh/wazuh-manager:4.14.10
  hostname: wazuh.manager
  restart: always
  ...
  volumes:
    ...
    - ./config/wazuh_cluster/rules/falco_rules.xml:/wazuh-config-mount/etc/rules/falco_rules.xml
    - ./config/wazuh_cluster/decoders/falco_decoders.xml:/wazuh-config-mount/etc/decoders/falco_decoders.xml
```

改完后重建 Manager：

```bash
docker compose up -d --force-recreate wazuh.manager
```

### 4. Agent 采集 Falco 日志

在已安装并注册的 **wazuh-agent** 上配置（也可经 Manager 的 `agent.conf` 下发，见 `wazuh.md`）。

编辑 Agent 的 `/var/ossec/etc/ossec.conf`，在 `<ossec_config>` 内增加：

```xml
<localfile>
    <log_format>json</log_format>
    <location>/var/log/falco_events.json</location>
</localfile>
```

然后重启 Agent：

```bash
sudo systemctl restart wazuh-agent
```

### 5. 冒烟验证

再执行 `docker run --rm busybox cat /etc/shadow`，Dashboard → **Threat Hunting** 按 `rule.groups` = `falco` 或规则 **110101–110107** 过滤；也可在 Manager 查：

```bash
docker compose exec wazuh.manager grep -E '11010[0-7]|falco' /var/ossec/logs/alerts/alerts.json | tail
```
