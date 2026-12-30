## shell相关

### bash shell设置自动补全

参考
https://www.pix-art.be/post/bash-history-completion

STEP 1: Create .inputrc
vim ~/.inputrc

STEP 2: Paste the following code
"\e[A": history-search-backward
"\e[B": history-search-forward
set show-all-if-ambiguous on
set completion-ignore-case on

STEP 3: Open a new window

STEP4: Testing
10 commands ago I executed this command "vim ~/.inputrc". Now I would like to repeat it but don't want to look it up in my history or type it all out again. I can now type "vi" and press Arrow Up. And it will auto complete with the last known command that started with "vi" in my case "vim ~/.inputrc".

### shell快捷键

ctr+a 快速回到行首

ctrl+e 快速回到行尾

command+t 打开新的tab

command+w 关闭当前tab

ctrl+tab tab之间切换

## 文件和目录

### 文件和目录权限rwx代表的意思

文件r：文件的内容可以被读取，cat、less、more等

文件w：内容可以被写，vi编辑

文件x：可以运行文件，./test

目录r：目录可以被浏览ls、tree，本质可以读取目录项

目录w：目录能删除、移动、创建文件，能创建目录，但可以修改有写权限的文件内容，mv、touch、mkdir，本质可以修改目录项

目录x：可以打开和进入目录，cd

## 用户和群组管理（user、group、passwd、shadow）

```shell
# 用户、密码、群组数据存储文件

存储用户数据文件/etc/passwd解析
https://www.cyberciti.biz/faq/understanding-etcpasswd-file-format/
存储密码数据文件/etc/shadow解析
https://www.cyberciti.biz/faq/understanding-etcshadow-file/
存储群组数据文件/etc/group解析
https://www.cyberciti.biz/faq/understanding-etcgroup-file/

# 查看jenkins用户所属群组列表
groups jenkins

# 查看jenkins组下所有成员
getent group jenkins

# 新增用户jenkins到docker组，-a表示追加用户，-G表示用户组列表
usermod -aG docker jenkins
或者gpasswd -a jenkins docker

# 从testG组删除用户testU
# https://blog.csdn.net/sqlquan/article/details/101001295
gpasswd -d testU testG

# 新增用户组
groupadd tomcat

# 新增用户
useradd -g tomcat tomcat -s /sbin/nologin

# 新增用户并且创建用户home目录
useradd -s /sbin/nologin -m tomcat

# 新增用户使用/bin/bash并创建用户目录
useradd -s /bin/bash -m tomcat

# 修改用户密码
passwd tomcat

# 修改用户加入权限组wheel
usermod -aG wheel tomcat

# 删除用户密码
passwd --delete userxxx

# 查看用户密码状态（LK锁定状态，NP没有设置密码，PS已设置密码）
passwd -S userxxx



# 创建用户指定shell、修改用户shell
# https://www.thegeekdiary.com/centos-rhel-how-to-change-the-login-shell-of-the-user/

# 查看系统支持shell
cat /etc/shells

# 创建用户指定shell
useradd -s /sbin/nologin userxxx

# 使用chsh修改用户shell
chsh -s /sbin/nologin userxxx

# 使用usermod修改用户shell
usermod -s /sbin/nologin userxxx

# NOTE：当修改用户shell为/sbin/nologin后用户不能通过shell登陆系统，su用户会提示“The account is currently not available”



# 锁定和解锁用户
# https://hoststud.com/resources/how-to-lock-and-unlock-user-account-on-centos-linux-server.132/

# 使用usermod -L和usermod -U锁定和解锁用户
usermod -L userxxx或者usermod -U userxxx

# 使用passwd -l和passwd -u锁定和解锁用户
passwd -l userxxx或者passwd -u userxxx

# NOTE：锁定用户后，用户登陆时会提示登陆失败


# 删除用户

# 删除用户user1并且保留用户对应的home目录
userdel user1

# 删除用户user1并且删除用户对应的home目录
userdel -r user1
```



## 配置环境变量



### `Ubuntu`和`CentOS8`配置环境变量

在 `/etc/profile.d/` 目录设置 `xxxx.sh`

```bash
[root@localhost ~]# cd /etc/profile.d/
[root@localhost profile.d]# cat go.sh
#!/bin/bash
export PATH=$PATH:/usr/local/go/bin
```



### `Ubuntu /etc/profile.d/xxx.sh`为何`SSH`远程连接时不会被加载呢？

在 Ubuntu 系统中，`/etc/profile` 和 `/etc/profile.d/` 目录下的脚本主要用于配置系统级的环境变量和启动时的初始化设置。这些文件通常在用户登录时由 shell 读取和执行。然而，对于 SSH 远程连接，具体的行为可能会因所使用的 shell 类型（如 Bash、Zsh 等）以及 SSH 配置的不同而有所差异。

以下是一些可能导致 `/etc/profile.d/xxx.sh` 在 SSH 连接时不被加载的原因：

1. Shell 类型和配置：
   - 如果你使用的是 Bash，通常 `/etc/profile` 会被读取，并进而读取 `/etc/profile.d/` 目录下的脚本。但如果 SSH 配置为使用非交互式 shell（例如通过 `ssh user@host command`），则可能不会加载这些文件。
   - 对于非 Bash shell（如 Zsh），可能需要额外的配置来确保 `/etc/profile` 或 `/etc/profile.d/` 下的脚本被加载。例如，Zsh 通常使用 `/etc/zsh/zshenv`、`/etc/zsh/zprofile` 等文件。
2. SSH 配置：
   - SSH 服务器或客户端的配置文件（如 `/etc/ssh/sshd_config` 或 `~/.ssh/config`）中的某些设置可能会影响环境变量的加载。例如，`PermitUserEnvironment` 选项控制是否允许用户通过 SSH 会话加载其 `~/.ssh/environment` 文件。
3. 环境变量加载顺序：
   - 在登录过程中，环境变量的加载顺序可能因不同的 shell 和系统配置而异。例如，Bash 会按照 `/etc/profile` -> `/etc/bash.bashrc` -> `~/.bash_profile`、`~/.bash_login` 或 `~/.profile` 的顺序加载配置文件。如果某个文件中有 `exit` 命令，则后续文件将不会被加载。
4. 使用非登录 Shell：
   - 如果 SSH 连接配置为使用非登录 Shell（例如通过 SSH 隧道或某些特定命令），则可能不会执行 `/etc/profile` 和 `/etc/profile.d/` 下的脚本。非登录 Shell 通常只读取 `~/.bashrc` 或其他对应的 shell 配置文件。

为了解决这个问题，你可以：

- 确保你使用的是登录 Shell，并且 SSH 配置允许加载用户的环境。
- 检查你的 shell 配置文件（如 `.bashrc`、`.bash_profile` 等），看看是否有代码阻止了 `/etc/profile` 的加载。
- 如果使用非 Bash shell，检查该 shell 的配置文件和文档，了解如何正确加载环境变量。
- 使用 `ssh -v user@host` 命令增加 SSH 连接的详细输出，查看是否有关于环境变量加载的更多信息。

通过这些步骤，你应该能够诊断和解决 SSH 连接时环境变量不被加载的问题。



## rc.local配置



### centOS6 rc.local配置

> centOS6安装完系统后 rc.local 服务默认已经启动不需要手动配置，centOS6开机自启动配置文件 /etc/rc.local



### centOS7、8 rc.local配置

> centOS7、centOS8 开机自启动配置文件/etc/rc.d/rc.local，centOS7、centOS8 /etc/rc.local符号链接到/etc/rc.d/rc.local文件，所以centOS7、centOS8只需要编辑文件/etc/rc.d/rc.local即可
> 参考dcli配置启用rc.local服务，启用服务后配置 /etc/rc.d/rc.local 文件配置开机自启动服务

```shell
# centos7 rc.local服务配置和查看
# https://www.cnblogs.com/architectforest/p/12467474.html

# 设置/etc/rc.d/rc.local文件拥有可执行权限，这样rc.local服务才能正常启用
chmod +x /etc/rc.d/rc.local

# 编辑/usr/lib/systemd/system/rc-local.service添加如下
[Install]
WantedBy=multi-user.target

# centOS7、centOS8 开机自启动会出现Network Unreachable错误
# https://askubuntu.com/questions/882123/rc-local-only-executing-after-connecting-to-ethernet

# 修改/usr/systemd/system/rc-local.service
After=network.target修改为After=network-online.target

systemctl daemon-reload
systemctl restart rc-local.service

# 查看所有的开启启动项目里面有没有这个rc-local这个服务被加载和现在状态
systemctl list-units --type=service
# 查看rc-local.service服务状态
systemctl status rc-local.service
# 启用rc-local.service服务
systemctl enable rc-local.service

# 开机自启动调试日志，将以下配置添加到/etc/rc.local，centOS7、centOS8将配置添加到/etc/rc.d/rc.local
exec 2> /tmp/rc.local.log  # send stderr from rc.local to a log file
exec 1>&2                      # send stdout to the same log file
set -x                         # tell sh to display commands before execution

# 实例：开机自动启动redis集群服务
sudo -i sh -c "cd /usr/redis1 && /usr/local/bin/redis-server redis.conf"
sudo -i sh -c "cd /usr/redis2 && /usr/local/bin/redis-server redis.conf"
sudo -i sh -c "cd /usr/redis3 && /usr/local/bin/redis-server redis.conf"

# 此命令只能用于tomcat用户shell为/bin/bash
sudo -i su tomcat -c '/data/tomcat-hm-cronb/bin/startup.sh'

# 当tomcat用户shell为/sbin/nologin时使用此命令
sudo -u tomcat sh /usr/tomcat-hm/bin/startup.sh
```



### ubuntu rc.local配置

```shell
# https://helloworld.pixnet.net/blog/post/47874794-%E5%95%9F%E7%94%A8-ubuntu-20.04--etc-rc.local

# 1. 在檔案的最末端加入以下三行，存檔離開
sudo vi /lib/systemd/system/rc-local.service
[Install] 
WantedBy=multi-user.target
Alias=rc-local.service

# 2. 建立 rc.local
sudo vi /etc/rc.local
#!/bin/sh -e

echo `date` >> /tmp/reboot.log

exit 0

# 3. 加入可執行權限
sudo chmod u+x /etc/rc.local

# 4. 設定開機啟動，並手動啟用測試
sudo systemctl enable rc-local
sudo systemctl start rc-local

# 5. 檢視是否已啟用
sudo systemctl status rc-local

# 6. 重開機
sudo reboot

# /lib/systemd/system/与/etc/systemd/system/的区别
https://www.jianshu.com/p/32c7100b1b0c

systemd的使用大幅提高了系统服务的运行效率, 而unit的文件位置一般主要有三个目录：/etc/systemd/system、/run/systemd/system、/lib/systemd/system，这三个目录的配置文件优先级依次从高到低，如果同一选项三个地方都配置了，优先级高的会覆盖优先级低的。
```



## ntp服务

> 开源NTP服务器：cn.pool.ntp.org（当前vsphere使用此服务）
>
> 国内NTP服务器
> https://www.cnblogs.com/jarsing/articles/17503565.html



### CentOS8 启用自动对齐北京时间

> CentOS8 默认使用 `chronyd` 对时。`ntpd` / `ntpdate` 已不再推荐。要对齐北京时间，需要同时做两件事：把时区设为 `Asia/Shanghai`，并启用 NTP 自动同步。

```sh
# 查看当前时间和同步状态
timedatectl

# 设置上海时区（北京时间，UTC+8）
sudo timedatectl set-timezone Asia/Shanghai

# 如未安装 chrony
sudo dnf install -y chrony

# 启用并启动 chronyd（开机自启，后台持续对时）
sudo systemctl enable --now chronyd

# 打开 NTP 自动同步
sudo timedatectl set-ntp true
```

如需改用国内 NTP 服务器，编辑 `/etc/chrony.conf`，把默认的 `pool` / `server` 行换成例如：

```
server ntp.aliyun.com iburst
server ntp.ntsc.ac.cn iburst
server cn.pool.ntp.org iburst
server time1.cloud.tencent.com iburst
```

然后重启服务：

```sh
sudo systemctl restart chronyd
```

验证：

```sh
timedatectl
# Time zone: Asia/Shanghai (CST, +0800)
# System clock synchronized: yes
# NTP service: active

chronyc sources -v
chronyc tracking
date
```



## 查看 linux 系统版本

### 查看 centOS 版本

参考 https://www.casbay.com/guide/kb/linux-os-centos-version

查看指定文件检查 centOS 版本

```sh
cat /etc/centos-release
cat /etc/system-release
cat /etc/os-release
cat /etc/redhat-release
```

使用 lsb_release 查看 centOS 版本

```sh
yum install redhat-lsb
lsb_release -d
```

使用 hostnamectl 命令查看  centOS 版本

```sh
hostnamectl
```

### CentOS8、CentOS Stream 8、CentOS Stream 9 内核版本

查看当前内核版本：

```sh
uname -r
```

| 发行版 | 内核主线（系列） | 版本号示例 | 说明 |
| --- | --- | --- | --- |
| CentOS Linux 8 | **4.18** | `4.18.0-348.el8.x86_64` | 与 RHEL 8 同系列；已 EOL（2021 年底停止维护） |
| CentOS Stream 8 | **4.18** | `4.18.0-xxx.el8.x86_64` | 同为 4.18 系列；是 RHEL 8 的上游滚动预览，比稳定版更“靠前” |
| CentOS Stream 9 | **5.14** | `5.14.0-xxx.el9.x86_64` | 与 RHEL 9 同系列；`-` 后面的修订号会随更新持续上涨 |

补充：

- 对外说“内核版本”时，通常关注 **主线号**（`4.18` / `5.14`）；完整字符串里 `4.18.0-348` 这类 **修订号会随安全补丁/更新包变化**，不同镜像、不同时间装出来可能不一样。
- RHEL/CentOS 的内核虽基于较旧的主线号，但会 **回移（backport）大量新特性与修复**，所以不能简单当成“社区原版 4.18 / 5.14”。
- CentOS Linux 8 停更后，同代延续方向一般是 **CentOS Stream 8**，或改用 Rocky / Alma 等 RHEL 兼容发行版。

## 内核参数

### 文件描述符限制

#### 单个进程最大文件描述符限制

在 Linux 系统中，`/etc/security/limits.conf` 配置文件用于设置用户或进程的资源限制。您提到的配置：

```
* soft nofile 65535
* hard nofile 65535
```

具体含义和作用如下：

**1. `nofile` 限制的作用**

- 定义：nofile 用于限制单个进程能够打开的最大文件描述符（File Descriptor）数量。
  - 文件描述符是操作系统管理打开文件、网络连接、套接字等资源的一种方式。
  - 每个进程默认打开的文件描述符数量有限（通常默认值为 `1024`），高并发场景（如 Web 服务器、数据库）容易遇到 `Too many open files` 错误。
- 提高并发能力：
  - 增加 `nofile` 值允许进程打开更多文件/网络连接，提升系统处理高并发请求的能力。
  - 例如：Nginx 处理大量客户端连接时，需要足够的文件描述符支持。

**2. `soft` 和 `hard` 的区别**

- 软限制（`soft`）：

  - 用户或进程可以**临时超过**软限制（需不超过硬限制），系统会发出警告。
  - 例如：设置 `soft nofile 1024`，进程打开 1200 个文件描述符时，系统会警告但允许操作。

- 硬限制（`hard`）：

  - **严格上限**，用户或进程**不能超过**硬限制，否则直接报错。
  - 例如：设置 `hard nofile 2048`，进程尝试打开第 2049 个文件描述符时，系统会拒绝并报错。

- 配置示例：

  ```conf
  * soft nofile 65535   # 所有用户的软限制为 65535
  * hard nofile 65535   # 所有用户的硬限制为 65535
  ```

  - 此配置将所有用户的软限制和硬限制统一设为 `65535`，表示任何用户或进程的打开文件数均不能超过此值。

**3. 实际应用场景**

- 高并发服务器：
  - Web 服务器（如 Nginx、Apache）、数据库（如 MySQL、Redis）需要处理大量并发连接，需提高 `nofile` 限制。
  - 例如：设置 `nofile` 为 `65535` 或更高（根据系统资源调整）。
- 大数据处理：
  - 需要同时打开多个文件（如日志文件分析、批量数据处理）时，需增加 `nofile` 避免资源耗尽。

**4. 注意事项**

- 系统级限制：
  - `/etc/security/limits.conf` 仅控制**用户级**限制，系统全局限制由 `/proc/sys/fs/file-max` 定义。
  - 需确保 `hard nofile` ≤ `file-max`，否则可能导致登录异常。
- 生效方式：
  - 修改配置后，需**重新登录用户**或**重启服务**使配置生效。
  - 临时调整可使用 `ulimit -n 65535`（仅对当前会话有效）。

**总结**

您的配置将所有用户的文件描述符限制统一设为 `65535`，适用于需要高并发文件/网络连接处理的场景。若系统资源充足（如内存、文件句柄数），此配置能显著提升系统性能；若资源紧张，需根据实际需求调整数值，避免过度分配导致系统不稳定。



#### 系统级最大文件描述符限制

`/proc/sys/fs/file-max` 是 Linux 系统中一个关键的内核参数，用于控制**系统级文件句柄数（File Handle）的最大限制**。文件句柄是操作系统管理打开文件、网络连接等资源的关键数据结构，每个打开的文件或网络连接都会消耗一个文件句柄。

**1. `/proc/sys/fs/file-max` 的作用**

- 定义系统级限制：
  - 该参数决定了整个系统（所有进程）可以打开的文件句柄总数。
  - 例如：若 `file-max` 设置为 `1000000`，则系统中所有进程打开的文件、网络连接等总数不能超过此值。
- 避免资源耗尽：
  - 当系统达到文件句柄数限制时，新的文件或网络连接请求会被拒绝，导致应用程序报错（如 `Too many open files`）。
  - 合理设置 `file-max` 可防止因资源耗尽导致的服务中断。

**2. 是否需要设置 `/proc/sys/fs/file-max`？**

- 默认值的适用性：

  - Linux 系统会根据内存大小自动计算默认值（通常为内存大小的 10%）。例如：

    ```bash
    # 计算默认值（内存大小以 KB 为单位，取 10%）
    grep -r MemTotal /proc/meminfo | awk '{printf("%d", $2/10)}'
    ```

  - 对于一般负载的服务器（如小型 Web 应用、开发环境），默认值通常足够。

- 需要调整的场景：

  - **高并发服务**：如 Web 服务器（Nginx、Apache）、数据库（MySQL、Redis）需处理大量并发连接。
  - **大数据处理**：需要同时打开大量文件（如日志分析、批量数据加载）。
  - **资源耗尽报错**：系统日志频繁出现 `Too many open files` 错误。

**3. 如何设置 `/proc/sys/fs/file-max`？**

**临时设置（重启失效）**

```bash
# 查看当前值
cat /proc/sys/fs/file-max
 
# 设置新值（例如 1000000）
echo 1000000 > /proc/sys/fs/file-max
 
# 验证
cat /proc/sys/fs/file-max
```

**永久设置（重启生效）**

1. **修改配置文件**：

   ```bash
   # 编辑 /etc/sysctl.conf
   echo "fs.file-max = 1000000" >> /etc/sysctl.conf
   ```

2. **应用配置**：

   ```bash
   # 加载配置并生效
   sysctl -p
   ```

**4. 注意事项**

- 用户级限制：

  - `/proc/sys/fs/file-max` 是系统级限制，需配合用户级限制（如 `/etc/security/limits.conf` 中的 `nofile`）使用。
  - 用户级限制需 ≤ 系统级限制，否则无效。

- 硬件资源：

  - 文件句柄数增加会消耗更多内存，需根据系统内存和硬件资源合理设置，避免过度分配。

- 监控与调优：

  - 监控已用文件句柄数：

    ```bash
    cat /proc/sys/fs/file-nr
    # 输出格式：已分配数  空闲数  系统最大值
    ```

  - 结合压力测试（如高并发请求）验证配置是否满足需求。

**总结**

- **默认值足够**：普通服务器无需调整 `file-max`。
- **需调整时**：针对高并发、大数据场景，结合监控和测试逐步调优。
- **操作规范**：优先通过 `/etc/sysctl.conf` 永久生效，避免临时修改导致配置丢失。



#### 设置

CentOS 修改 nofile 配置：

```bash
sudo grep -q "^\* soft nofile" /etc/security/limits.conf && sudo sed -i '/^\* soft nofile/c \* soft nofile 65535' /etc/security/limits.conf || sudo sed -i '/^# End of file/i \* soft nofile 65535' /etc/security/limits.conf
sudo grep -q "^\* hard nofile" /etc/security/limits.conf && sudo sed -i '/^\* hard nofile/c \* hard nofile 65535' /etc/security/limits.conf || sudo sed -i '/^# End of file/i \* hard nofile 65535' /etc/security/limits.conf
```

Ubuntu修改nofile配置（因为Ubuntu不识别`*`通配符）：

```sh
sudo grep -q "^${USER} soft nofile" /etc/security/limits.conf && sudo sed -i "/^${USER} soft nofile/c ${USER} soft nofile 65535" /etc/security/limits.conf || sudo sed -i "/^# End of file/i ${USER} soft nofile 65535" /etc/security/limits.conf
sudo grep -q "^${USER} hard nofile" /etc/security/limits.conf && sudo sed -i "/^${USER} hard nofile/c ${USER} hard nofile 65535" /etc/security/limits.conf || sudo sed -i "/^# End of file/i ${USER} hard nofile 65535" /etc/security/limits.conf
```

`Ubuntu` 需要如下修改，否则用户登录后上面的 `nofile` 配置不生效：

- 配置 `systemd` 的 `nofile rdp` 登录才能够生效，编辑 `/etc/systemd/system.conf` 修改以下内容：

  ```properties
  DefaultLimitNOFILE=65535
  ```

- 为用户配置 `systemd` 的 `nofile rdp` 登录才能够生效，编辑 `/etc/systemd/user.conf` 修改以下内容：

  ```properties
  DefaultLimitNOFILE=65535
  ```

修改 file-max 配置：

```bash
sudo grep -q "^fs.file-max=" /etc/sysctl.conf && sudo sed -i '/^fs.file-max=/c fs.file-max=10000000' /etc/sysctl.conf || sudo sed -i '$a\fs.file-max=10000000' /etc/sysctl.conf
```

重启系统后，查看配置是否生效

```bash
# 查看 nofile 和 file-max
ulimit -n && cat /proc/sys/fs/file-max
```



### `fs.aio-max-nr`

**fs.aio-max-nr** 是 Linux 系统中的一个内核参数，用于限制系统上可以同时进行的异步 I/O 操作的最大数目。**fs.aio-max-nr** 决定了系统级别所有进程可以同时拥有的异步 I/O 请求数量。当系统中的异步 I/O 请求数达到该参数设定的最大值时，新的异步 I/O 请求将无法被创建，可能会导致应用程序报错或性能下降。

```sh
# 切换到 root 用户
sudo -i

echo "fs.aio-max-nr = 1224634" >> /etc/sysctl.conf

# 加载新的 sysctl.conf 配置
sysctl -p
```



###  `inotify`监视限制

临时设置（重启后会失效）

```sh
sudo sysctl fs.inotify.max_user_watches=524288
```



永久设置：

- 在文件 `/etc/sysctl.conf` 末尾添加以下行：

  ```ini
  fs.inotify.max_user_watches=524288
  ```

- 应用更改

  ```sh
  sudo sysctl -p
  ```

- 检查当前值

  ```sh
  cat /proc/sys/fs/inotify/max_user_watches
  ```

  

## `SSH` 服务



### 在一段时间内没有活动会自动断开

>[参考链接](https://developer.aliyun.com/article/1448310)

- 使用 SSH 连接到服务器。
- 打开 SSH 配置文件（通常为 /etc/ssh/sshd_config）。
- 寻找 ClientAliveInterval 和 ClientAliveCountMax 这两个选项。
- ClientAliveInterval 指定了服务器向客户端发送保持活动消息的时间间隔，单位是秒。将其设置为一个较大的值（比如 600 表示 10 分钟）。
- ClientAliveCountMax 指定了服务器在未收到客户端响应后断开连接之前发送保持活动消息的次数。将其设置为一个适当的值，以确保连接不会过于频繁地断开（比如 3）。
- 保存并关闭文件。
- 重启操作系统，使更改生效。



## `Swap`



### 物理内存未完全耗尽，`Swap` 也可能被使用

在 Linux 系统中，即使物理内存（Mem）未完全耗尽，Swap 也可能被使用，这与 Linux 内存管理的策略密切相关。结合你提供的 `htop` 输出数据，以下是具体原因分析：


#### **核心原因：Linux 内存管理的“预交换”策略**
Linux 内核的设计目标是**高效利用内存**，而非“尽可能填满物理内存”。内核会主动将**不活跃的内存页**交换到 Swap 空间（即使物理内存仍有剩余），以释放物理内存给更需要的进程（如活跃运行的程序）。这一策略由以下机制共同作用：


#### **具体原因拆解**
##### 1. **内存页的“活跃度”差异**
Linux 内核会将内存页分为“活跃”（Active）和“非活跃”（Inactive）两类：
- **活跃页**：近期被频繁访问的内存页（如正在运行的程序代码、正在处理的数据），会保留在物理内存中。
- **非活跃页**：长时间未被访问的内存页（如某些程序初始化时分配但未实际使用的大数组、缓存中过期的数据），会被内核标记为可交换。

即使物理内存未完全用尽，内核也会优先交换这些“非活跃页”到 Swap，以优化内存利用率。例如：
- 你看到的 Java 进程（如 `flash-sale-service-api.jar`）可能分配了大量堆内存（通过 `-Xmx1g`），但实际使用的物理内存（RES）可能远小于堆上限（如仅使用了 800MB），未使用的 200MB 会被内核交换到 Swap。
- 数据库（如 `mariadbd`）或缓存服务（如 `redis-rdb-bgsave`）可能预先分配了大内存，但部分内存页因未被频繁访问而被交换。


##### 2. **`swappiness` 参数的影响**
`swappiness`（范围：0-100）是 Linux 内核的一个关键参数，控制“将内存页交换到 Swap 的积极程度”：
- **值越大（接近 100）**：内核越倾向于提前交换非活跃页到 Swap（即使物理内存充足）。
- **值越小（接近 0）**：内核会尽量保留内存页在物理内存中，仅在物理内存耗尽时才使用 Swap。

你可以通过以下命令查看当前值：
```bash
cat /proc/sys/vm/swappiness
```
CentOS 8 的默认值通常为 `60`（中等积极）。如果你的系统此值较高（如 80），即使物理内存剩余较多（如你剩余约 15.6G - 10.9G = 4.7G），内核也可能主动交换部分非活跃页到 Swap。


##### 3. **虚拟内存（VIRT）与物理内存（RES）的差异**
`htop` 中每个进程的 `VIRT`（虚拟内存总量）远大于 `RES`（实际占用的物理内存），这是正常现象：
- `VIRT` 包含进程可访问的所有内存地址空间（如未分配的预留内存、映射的文件、共享库、Swap 中的页等）。
- `RES` 仅表示进程当前实际占用的物理内存。

例如，你看到的 Java 进程 `28481` 的 `VIRT=7419M`，但 `RES=1354M`，说明它仅使用了约 1.35G 物理内存，剩余的 6G 虚拟内存可能未被激活（未被访问），或已被交换到 Swap。


##### 4. **缓存（Cache）与缓冲区（Buffer）的“释放”**
Linux 会利用空闲物理内存缓存文件（`Cached`）和磁盘 I/O 缓冲区（`Buffer`），以加速后续文件访问。这部分内存是“可回收”的：
- 当应用程序需要更多物理内存时，内核会优先回收这些缓存（而非交换活跃进程的内存）。
- 但在 `htop` 中，`Mem` 行的“已用内存”通常不包含可回收的缓存（显示的是“活跃使用的内存”），因此可能显示“未用完”，但内核实际已将部分不活跃的内存页交换到 Swap。


#### **验证方法：查看详细内存指标**
通过 `/proc/meminfo` 可以获取更详细的内存使用数据，命令如下：
```bash
cat /proc/meminfo
```
重点关注以下字段：
- `MemTotal`：总物理内存（对应你的 15.6G）。
- `MemFree`：完全未被使用的物理内存。
- `MemAvailable`：可用内存（包括可回收的缓存）。
- `SwapUsed`：已使用的 Swap 空间（对应你的 4.04G）。
- `Active`：活跃内存页总量（近期被访问的页）。
- `Inactive`：非活跃内存页总量（可能被交换到 Swap 的页）。

如果 `Inactive` 较大（如超过物理内存的 20%），说明内核正在积极交换非活跃页到 Swap。


#### **总结**
即使物理内存未完全耗尽，Linux 内核也会因以下原因使用 Swap：
1. **非活跃内存页的交换**：内核优先释放长时间未访问的内存页，优化内存利用率。
2. **`swappiness` 参数配置**：默认积极的交换策略（如 `swappiness=60`）导致提前交换。
3. **虚拟内存与物理内存的差异**：进程分配的大虚拟内存中未激活部分被交换。
4. **缓存的可回收性**：缓存虽占物理内存，但内核认为其可回收，因此不视为“必需保留”。

这是 Linux 内存管理的正常行为，通常无需干预（除非 Swap 使用过高导致性能下降）。若需调整，可通过修改 `swappiness` 参数（如 `sysctl vm.swappiness=30`）降低交换积极性。



### 禁用 `Swap`

临时禁用

```sh
swapoff -a
```



永久禁用，删除 `/etc/fstab` 中 `swap` 那一行



`Ansible` 临时禁用

```yaml
- name: "临时关闭swap"
  shell: swapoff -a

```



`Ansible` 永久禁用

```yaml
- name: "永久关闭swap"
  lineinfile:
    path: /etc/fstab
    regexp: ".+swap.+"
    state: absent
```



## 基于 `ESXi` 服务器实例硬盘扩容

关闭实例扩容实例硬盘

查看详细分区信息

```sh
$ fdisk -l /dev/sda
Disk /dev/sda: 100GB       # ESXi 扩容后的总容量
Partition Table: msdos     # MBR 分区表
Number  Start   End     Size   Type      File system  Mount Point
1       1049kB  538MB   537MB  primary   vfat         /boot/efi
2       539MB   50GB    49.5GB extended               # 扩展分区（容器）
5       539MB   50GB    49.5GB logical   ext4         /data       # 待扩容的逻辑分区
```

扩展扩展分区

```sh
# 以管理员权限启动 parted（指定磁盘 /dev/sda）
sudo parted /dev/sda

# 查看当前分区信息（输入 p 确认）
(parted) p

# 调整扩展分区 2 的结束位置为磁盘末尾（100GB），例如：硬盘容量为1024GB，则填写1024GB
(parted) resizepart 2 100GB

# 输入 yes 确认调整（部分版本需要）或者
(parted) Yes

# 手动输入硬盘最大容量

# 退出 parted
(parted) quit
```

扩展逻辑分区

```sh
sudo parted /dev/sda

# 调整逻辑分区 5 的结束位置为扩展分区 2 的末尾（100GB），例如：扩展分区为1024GB，则填写1024GB
(parted) resizepart 5 100GB

# 输入 yes 确认
(parted) Yes

# 退出 parted
(parted) quit
```

扩展文件系统至分区最大容量

```sh
sudo resize2fs /dev/sda5
```

## 宝塔面板是什么呢？

>提示：不支持RBAC模型所以不使用此方案方便测试人员自己更新应用。

宝塔面板是一款以图形化管理为主、适用于 Linux 和 Windows 服务器的**Web 主机运维面板**，目标是把复杂的 Linux 服务器运维“可视化”，让不懂 Linux 命令的人也能快速完成建站、环境部署、安全配置等工作。

---

### 一、一句话理解

> **宝塔 = 服务器运维的“图形化控制中心”**

它把原本需要用命令行完成的操作（如安装 Nginx、MySQL、PHP、配置网站、改权限、开防火墙等），全部做成了**网页点击操作**。

---

### 二、宝塔面板主要做什么？

#### 1️⃣ 一键安装网站运行环境（LNMP / LAMP）

无需手动编译或写配置文件，可在面板中一键安装：

- Web 服务器：Nginx / Apache / OpenLiteSpeed
- 数据库：MySQL / MariaDB / Redis
- 脚本语言：PHP（支持多版本切换）
- 其他：FTP、phpMyAdmin 等

适合快速搭建：
- 企业官网
- 博客
- 商城
- API 服务

---

#### 2️⃣ 网站管理（建站）

图形化完成：

- 添加网站（绑定域名）
- 配置 SSL（Let's Encrypt 免费证书）
- 设置伪静态规则
- 配置 PHP 版本
- 配置网站目录、运行用户
- 设置防盗链、访问限制

---

#### 3️⃣ 服务器安全管理

提供常见安全功能：

- 防火墙（端口管理、IP 黑白名单）
- SSH 端口修改
- 防爆破（Fail2ban 类似功能）
- 文件权限管理
- 计划任务（定时备份、脚本）

---

#### 4️⃣ 文件 & 数据库管理

- 在线文件管理器（上传、编辑、解压）
- 数据库管理（phpMyAdmin 集成）
- 一键备份 / 恢复
- 定时备份到：
  - 本地
  - FTP
  - 云盘（阿里云 OSS、七牛、Google Drive 等）

---

#### 5️⃣ Docker & 容器支持（新版本）

部分版本支持：

- Docker 图形化管理
- Docker 容器创建、启停
- 镜像管理
- 与网站环境联动

---

### 三、宝塔适合哪些人？

✅ **非常适合**

- 不懂 Linux 命令的站长
- 个人站长 / 小企业
- 快速建站、测试环境
- 运维新手

⚠️ **不太适合**

- 对安全性要求极高的生产环境（如金融、政务）
- 需要完全可控、最小化服务器的场景
- 高级运维 / DevOps 工程师（习惯命令行）

---

### 四、宝塔的优缺点

#### ✅ 优点

- 上手门槛低
- 建站效率极高
- 社区活跃、教程多
- 中文支持好
- 免费版功能已经很完整

#### ❌ 缺点

- 安装组件较多，占用资源
- 默认安全配置偏弱（需手动加强）
- 面板本身成为攻击目标
- 商业化趋势增强（部分高级功能收费）

---

### 五、常见使用场景

- 搭建 WordPress 博客
- 部署企业官网
- 搭建接口服务器 / API
- 本地或云服务器测试环境
- 学生 / 个人项目快速上线

## 1Panel是什么呢？

>提示：不支持RBAC模型所以不使用此方案方便测试人员自己更新应用。

1Panel 是一款**现代化、开源的 Linux 服务器运维管理面板**，主要目标是让服务器管理变得更简单、更直观。

它的核心特点可以概括如下：

### 1. 核心定位：可视化运维
*   **解决痛点**：传统服务器管理依赖命令行（如 SSH），对不熟悉 Linux 的用户不友好。1Panel 提供了一个**Web 可视化界面**，让你通过浏览器就能完成大部分运维操作。
*   **主要功能**：管理主机状态（CPU、内存）、文件、软件（如 Nginx、MySQL、Docker）、监控、安全等。

### 2. 关键特性：深度集成 Docker
*   1Panel 最大的特色是**深度集成 Docker 容器技术**。它鼓励并简化了基于容器的应用部署。
*   你可以通过它一键安装、部署和管理常见的开源软件（如 WordPress、Nextcloud、GitLab 等），这些应用都以 Docker 容器的方式运行，隔离性好，管理方便。

### 3. 主要亮点
*   **开源免费**：代码在 GitHub 上开源，遵循 GPL-3.0 协议，可以免费使用，社区活跃。
*   **安全强化**：提供防火墙管理、防入侵、日志审计等功能，并支持一键配置 SSL 证书（HTTPS）。
*   **高效建站**：内置应用商店，可以一键部署网站环境（LNMP）或各类Web应用，极大地简化了建站流程。
*   **兼容国产**：积极适配国内软硬件环境，支持龙芯、鲲鹏等国产CPU架构，以及统信UOS、银河麒麟等国产操作系统。

### 4. 与宝塔等面板的简单对比
*   **相似点**：都是图形化运维面板，目标是降低Linux运维门槛。
*   **不同点**：1Panel 是**后起之秀**，设计更现代，默认采用**容器化（Docker）** 理念，在应用部署和隔离性上更有优势。它更贴近云原生时代的运维方式。
*   **选择建议**：如果你喜欢尝试新技术，或者特别看重Docker的便捷性和应用隔离，1Panel 是一个优秀的选择。如果你需要更成熟的生态和丰富的传统插件，宝塔等老牌面板也是不错的参考。

### 总结
简单来说，**1Panel 是一个通过现代化Web界面，利用Docker技术来高效、安全管理Linux服务器的开源工具**。它特别适合：
*   开发者和个人站长快速搭建和管理网站、应用。
*   希望摆脱纯命令行操作的学习者。
*   重视系统安全和维护效率的运维人员。

## eBPF是什么呢？

eBPF（extended Berkeley Packet Filter）是 Linux 内核中的一项技术：可以在内核里安全地运行一小段经过校验的程序，用来扩展内核能力，而**不必改内核源码、也不必加载传统内核模块**。

> 参考：[What is eBPF?](https://ebpf.io/what-is-ebpf/)

### 一、一句话理解

> **eBPF = 在内核里安全运行自定义程序的“可编程钩子”**

普通应用跑在用户态，很多网络、系统调用、安全事件只能间接看到，成本高、细节少；直接改内核或写内核模块风险又大。eBPF 在这两头之间给出第三条路：程序先经内核验证器检查（避免非法访问、死循环等），再挂到内核事件点上执行，兼顾安全与性能。

### 二、主要用来解决什么问题？

#### 1. 可观测性（Observability）

在低开销下采集细粒度指标与事件，例如进程、网络、系统调用行为，便于排查延迟、资源瓶颈，而无需给业务代码打大量埋点。

#### 2. 追踪与性能分析（Tracing & Profiling）

挂到内核 / 用户态探测点，做端到端追踪、火焰图式性能分析，定位“慢在哪、卡在哪”。

#### 3. 高性能网络（Networking）

在内核态做包过滤、转发、负载均衡等，减少用户态与内核态之间来回拷贝与切换，适合数据中心、云原生场景。

#### 4. 运行时安全（Security）

基于系统调用与网络事件做监控、策略执行与异常检测，例如容器运行时防护、入侵检测，比纯用户态工具更贴近真实行为。

### 三、和传统方式比，它解决了哪些痛点？

| 传统方式 | 痛点 | eBPF 的思路 |
| --- | --- | --- |
| 用户态工具采样 / 打点 | 看不到足够底层事件，或开销大、侵入强 | 挂在内核事件上，开销相对可控 |
| 修改内核源码 | 周期长、难维护、难升级 | 运行时加载程序扩展能力 |
| 加载内核模块（LKM） | 写错可能搞挂内核，门槛高 | 验证器 + 沙箱，限制危险行为 |

### 四、常见落地项目（了解即可）

- **Cilium**：基于 eBPF 的云原生网络与安全
- **bpftrace / BCC**：命令行式内核追踪与排查
- **Falco 等**：运行时安全检测（部分能力基于 eBPF）

### 总结

简单来说，**eBPF 让你在不改内核、不写危险内核模块的前提下，安全地给 Linux 内核“加点能力”**，主要解决可观测、性能排查、高性能网络和运行时安全这几类问题。

## syslog、rsyslog 和 journal 是什么呢？

### 一、一句话理解

*   **syslog**：一套系统日志的**标准约定**（协议 + 常见实践）。规定应用/内核如何上报日志（facility、severity），以及日志可写到本地文件或转发到远端。传统实现是 `syslogd`。
*   **rsyslog**：syslog 的一种**现代实现**（rocket-fast syslog）。兼容传统 syslog 配置与接口，同时增强过滤、路由、可靠传输和高吞吐能力。Debian / Ubuntu、RHEL / CentOS 等发行版里常见的系统日志守护进程就是它。
*   **journal**（常说 journald / systemd-journal）：systemd 自带的**本地日志收集与存储**组件，由 `systemd-journald` 负责写入，用 `journalctl` 查询。日志以结构化、带索引的二进制形式存放（常见路径 `/var/log/journal/`），而不是传统的纯文本 syslog 文件。

> 现代发行版上常见组合：本地先由 **journald** 收集；需要写 `/var/log/*.log` 或集中转发时，再由 **rsyslog**（或 syslog-ng）接手。

### 二、解决了什么问题？

#### 1. syslog 解决的问题

没有统一日志机制时，各程序自己写文件、格式不一，排查困难，也无法集中审计。syslog 提供统一入口：

*   **集中收集**：内核、SSH、cron、应用等通过同一套接口上报
*   **分级与分类**：用 severity / facility 区分重要程度与来源，便于按规则分流
*   **本地落盘或远程转发**：便于运维查看，也可把多台机器的日志汇到一台日志服务器

#### 2. rsyslog 在 syslog 之上多解决了什么？

传统 `syslogd` 功能偏基础（主要写文件、UDP 转发），高流量、复杂路由、可靠性不足。rsyslog 主要补这些缺口：

| 痛点 | rsyslog 的做法 |
| --- | --- |
| 日志量大、写不过来 | 多线程、队列缓冲，高峰时不易丢消息 |
| UDP 转发不可靠 | 支持 TCP / RELP 等更可靠的传输 |
| 只能粗粒度按 facility/severity 分流 | 可按内容过滤、改写格式，灵活路由 |
| 输出目标单一 | 可写文件、数据库，或转发到远端 / 其他系统 |
| 远端短暂不可用易丢日志 | 队列可落盘缓存，恢复后再发送 |

#### 3. journal 解决了什么问题？

相对传统纯文本 syslog 文件，journal 主要补这些本地侧短板：

| 痛点 | journal 的做法 |
| --- | --- |
| 开机早期日志容易丢（syslog 守护进程启动偏晚） | 与 systemd 集成，从更早阶段就能收日志 |
| 纯文本难按服务/进程精确过滤，检索慢 | 结构化字段 + 索引，可用 `journalctl -u nginx` 等快速筛选 |
| 元数据弱，来源易伪造 | 自动附带 unit、PID、UID、boot id 等可信元数据 |
| 服务 stdout/stderr、内核、syslog、audit 分散 | 统一进一份 journal，一处查 |
| 文本日志要靠 logrotate 手工轮转 | 可按容量/时间自动回收，减少运维琐事 |

注意：journal 强项是**本机结构化查询**；跨机器集中采集、复杂路由，仍常交给 rsyslog 等组件。

### 三、和日常运维的关系

*   **看文本日志**：`/var/log/syslog`、`/var/log/auth.log`、`/var/log/messages` 等往往由 rsyslog 按规则写出。
*   **看 journal**：`journalctl -xe`（最近错误）、`journalctl -u ssh`（某服务）、`journalctl -b`（本次启动）等，适合在 systemd 机器上排查服务启停与崩溃。

两者常同时存在：先 journald 收齐，再转发或落成传统日志文件。

### 四、Ubuntu 24.04 上的实际情况

**默认是 journal + rsyslog 一起用，并不是“不用 syslog 了”。** 要分清三层：

| 说法 | Ubuntu 24.04 |
| --- | --- |
| **syslog 协议/接口**（应用往 `/dev/log` 写、facility/severity 等） | 还在用 |
| **传统 `syslogd` 守护进程** | 默认不用 |
| **rsyslog**（syslog 的现代实现） | 默认安装并启用，写出 `/var/log/syslog`、`/var/log/auth.log` 等 |
| **journal（`systemd-journald`）** | 默认启用，本机主收集端；用 `journalctl` 查看 |

典型链路：

1. 本机日志先由 **journald** 收集（内核、服务 stdout/stderr、syslog 接口等）
2. journald 通过 `ForwardToSyslog=yes`（rsyslog 包提供的 drop-in，如 `/usr/lib/systemd/journald.conf.d/syslog.conf`）转给 **rsyslog**
3. rsyslog 再落成文本日志，或按需远程转发

日常用法：本机排障优先 `journalctl`；看经典文本文件或兼容老工具时看 `/var/log/*`。  
注意：没有抛弃 syslog 这套约定，只是用 **rsyslog 代替老的 syslogd** 来落盘/转发；`/var/log/syslog` 这个文件名本身就是 syslog 体系留下的。

### 总结

**syslog 约定“系统日志怎么报、怎么分类”；rsyslog 把约定落地为可路由、可转发的守护进程；journal 则是 systemd 下本机结构化日志库。** 合在一起解决的是：分散事件的统一收集、本机快速排障，以及按需集中转发与审计。
