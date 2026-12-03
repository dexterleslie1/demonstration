## auditd是什么呢？

**auditd** 是 Linux 审计框架中的**用户态审计守护进程**（Audit Daemon），全称可理解为 **Audit Daemon**（审计守护进程）。它负责接收内核审计子系统产生的事件，写入本地审计日志，并配合规则配置、日志轮转与检索工具，形成主机侧的安全审计能力。

可以把它理解成 Linux 系统里的“操作黑匣子”：按规则记录谁在什么时候对哪些文件/系统调用做了什么，便于事后追查与合规取证。它常作为 **HIDS / SIEM** 的重要数据源（例如被 Wazuh、OSSEC 等采集分析）。

---

### 1. 定位

| 项目 | 内容 |
| :--- | :--- |
| **名称** | auditd |
| **含义** | Audit Daemon（审计守护进程） |
| **所属** | Linux Auditing System（Linux 审计系统）的用户态组件 |
| **主要作用** | 采集、落盘、管理主机安全审计事件 |
| **常见搭配** | `auditctl`（规则）、`ausearch` / `aureport`（查询报告）、`augenrules`（规则生成） |

---

### 2. 主要能记什么
*   **文件访问与变更**：谁读/写/执行了敏感文件（如 `/etc/passwd`、密钥、Web 目录）。
*   **系统调用行为**：execve、open、mount、ptrace 等关键调用（按规则过滤）。
*   **权限与身份相关事件**：提权、用户登录、账号变更等（视规则与系统事件而定）。
*   **合规审计证据**：为等保、CIS、内部审计提供可追溯记录。

---

### 3. 为何不适宜用于主机网络通讯监控与记录

auditd 的设计目标是**主机侧安全审计**（谁对哪些文件/系统调用做了什么），不是网络流量采集或会话还原。若用它盯主机网络通讯，会踩到这些硬限制：

| 限制 | 说明 |
| :--- | :--- |
| **看不到报文内容** | 即便对 `connect` / `accept` / `sendto` / `recvfrom` 等套接字相关系统调用加规则，日志里主要是调用元数据（进程、uid、地址族等），**不是**完整五元组会话、载荷或应用层协议内容。 |
| **高频调用成本过高** | 网络收发属于极高频路径；对 `send`/`recv` 类调用全面审计会产生海量事件，拖慢业务并迅速撑爆 `/var/log/audit/`，实务上几乎不可持续。 |
| **无法做流量分析** | 不能还原 TCP 流、解析 HTTP/DNS、做横向移动流量画像或 IDS 式检测；这些属于包捕获 / NIDS / 流探针的职责。 |
| **覆盖面不完整** | 内核转发、容器网桥、NAT、加密隧道内的真实对端与载荷，auditd 都给不出等价于抓包或 NetFlow 的视角。 |

因此：**登录来源 IP、某进程发起了连接**这类“身份/行为线索”可以偶尔用 audit 规则辅助；**主机网络通讯的监控与记录**应改用 `tcpdump` / Wireshark、Zeek、Suricata、防火墙连接日志、NetFlow/sFlow，或 eBPF 网络观测等专用方案。

---

### 4. 和相关概念的区别

| 概念 | 关系 |
| :--- | :--- |
| **syslog / journald** | 通用系统日志；auditd 更专注安全审计事件与细粒度规则 |
| **AIDE** | 偏文件完整性基线比对；auditd 偏“谁做了什么”的过程记录 |
| **HIDS（如 OSSEC/Wazuh）** | 常采集并分析 auditd 日志，做告警与关联 |
| **EDR** | 能力更广（行为检测与响应）；auditd 是 Linux 原生审计底座之一 |

---

### 5. 一句话总结
**auditd = Linux 的 Audit Daemon（审计守护进程）**，用于按规则记录主机安全相关操作，是系统安全与运营审计中非常基础的组件。

---

## 如何审计用户登录与退出

登录/退出相关事件**多数由 PAM + 内核审计子系统自动产生**，不依赖你手写复杂的文件监控规则。只要 `auditd` 在跑，SSH、本地控制台、`su`/`sudo` 等身份相关动作通常就会留下 `USER_*` 类记录。

### 1. 常见事件类型

| 类型 | 含义 |
| :--- | :--- |
| `USER_AUTH` | 认证尝试（成功或失败都可能出现） |
| `USER_LOGIN` | 用户登录结果（含失败登录） |
| `USER_START` | 用户会话开始 |
| `USER_END` | 用户会话结束 |
| `USER_LOGOUT` | 用户退出 |
| `CRED_ACQ` / `CRED_DISP` | 凭证获取 / 释放（常见于登录会话生命周期） |
| `USER_ACCT` | 账号检查（如账号是否允许登录） |

这些记录一般落在 `/var/log/audit/audit.log`。

### 2. 安装与确认服务

Ubuntu 默认不装 `auditd`，先安装并确认在跑：

```bash
sudo apt update
sudo apt install auditd audispd-plugins
sudo systemctl enable --now auditd
sudo systemctl status auditd
```

### 3. 查询登录 / 退出

按事件类型查登录相关：

```bash
sudo ausearch -m USER_LOGIN
sudo ausearch -m USER_LOGOUT
sudo ausearch -m USER_START,USER_END
```

按用户、时间过滤：

```bash
sudo ausearch -m USER_LOGIN -ua alice
sudo ausearch -m USER_LOGIN,USER_LOGOUT -ts today
sudo ausearch -m USER_LOGIN -ts 2026-11-09 08:00:00 -te 2026-11-09 18:00:00
```

用报表快速看登录概况：

```bash
sudo aureport -l
sudo aureport -l --failed          # 失败登录
sudo aureport -l --success         # 成功登录
sudo aureport -au                  # 认证相关汇总
```

### 4. 可选：补充规则（加强会话相关审计）

基础登录事件通常已有；若还要盯会话账号文件或身份切换，可加规则后重载：

```bash
# /etc/audit/rules.d/login.rules 示例
-w /var/log/lastlog -p wa -k logins
-w /var/run/utmp -p wa -k session
-w /var/log/wtmp -p wa -k logins
-w /var/log/btmp -p wa -k logins
-w /etc/passwd -p wa -k identity
-w /etc/shadow -p wa -k identity
-w /etc/security/opasswd -p wa -k identity
```

加载规则：

```bash
sudo augenrules --load
# 或
sudo auditctl -R /etc/audit/audit.rules
```

按 key 检索补充规则产生的事件：

```bash
sudo ausearch -k logins
sudo ausearch -k session
```

### 5. 阅读要点

一条登录相关记录里重点看：

*   `acct=` / `uid=` / `auid=`：账号与审计用户 ID（`auid` 常用于追踪最初登录身份）
*   `addr=` / `hostname=`：来源 IP / 主机（SSH 场景很有用）
*   `terminal=` / `exe=`：终端与程序（如 `/usr/sbin/sshd`）
*   `res=success` / `res=failed`：成功还是失败

**注意**：`ausearch` / `aureport` 看的是 audit 日志；`/var/log/auth.log` 是 PAM/sshd 的常规认证日志，两者互补，不要混为一谈。
