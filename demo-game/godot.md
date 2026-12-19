## Godot 是什么？

Godot 是一款**开源、免费**的游戏引擎，用来开发 2D 与 3D 游戏，以及交互式应用。它自带编辑器、场景系统、脚本语言（GDScript，也可用 C# 等），以及渲染、物理、音频、UI、动画等一整套能力，把「从零拼出游戏」所需的基础设施都打包好了。

官网：https://godotengine.org/

## 解决什么问题？

自己从零写游戏，通常要自己搞定窗口、渲染管线、输入、资源加载、物理碰撞、音频播放、跨平台打包等，成本高、容易踩坑。Godot 把这些通用能力做成现成工具，让你把精力放在玩法与内容上。

具体来说，它主要解决：

1. **引擎基建**：不用从 OpenGL/Vulkan、物理引擎、音频库等底层从头搭起。
2. **场景与节点**：用树状节点组合场景（角色、UI、关卡），结构清晰，便于复用与迭代。
3. **脚本驱动逻辑**：用 GDScript（语法接近 Python）快速写玩法、UI、状态机等业务逻辑。
4. **2D / 3D 一体**：同一套工作流可做平台跳跃、策略棋类、3D 场景等不同类型项目。
5. **跨平台导出**：一次开发，可导出到 Windows、macOS、Linux、Web、移动端等。
6. **零授权成本**：MIT 协议，个人与商用都可免费使用，无版税、无订阅门槛。

一句话：Godot 解决的是「如何用较低门槛，稳定、完整地做出可运行、可发布的游戏」这个问题。

## Godot 能够跨平台的原理

核心思路是：**游戏逻辑与资源只写一份，平台差异收进引擎层；导出时把「该平台的引擎运行时」和「你的项目包」组装成可安装/可运行的成品。**

### 1. 抽象层：同一套 API，底下换实现

开发时你写的是场景（`.tscn`）、脚本（GDScript / C#）、资源，以及引擎统一接口（窗口、输入、音频、文件系统、渲染等）。这些接口在引擎内部对应抽象，例如：

- **`OS`**：线程、路径、环境、进程等系统能力
- **`DisplayServer`**：窗口、分辨率、鼠标/触摸/手柄事件
- **渲染后端**：Vulkan / D3D12 / Metal / OpenGL / WebGL 等，按平台选用

每个目标平台在源码里有独立的 **platform port**（如 `platform/windows`、`platform/linuxbsd`、`platform/android`、`platform/ios`、`platform/web`、`platform/macos`），负责把上述抽象接到本机的 Win32、Cocoa、X11/Wayland、Android SDK、UIKit、浏览器 API 上。  
因此同一份象棋逻辑，在桌面用鼠标、在手机用触摸、在 TV 用遥控器事件，都落到同一套输入/场景树里，而不是为每个 OS 重写玩法。

### 2. 导出模板：预编译好的「空壳引擎」

跨平台打包不靠「把编辑器本身拷过去」，而是使用与编辑器**同版本**的 **Export Templates（导出模板）**：

1. 官方（或你自己）事先为各平台编译好 **不带编辑器、只负责运行游戏** 的引擎二进制。
2. 导出时把项目资源打成 **PCK**（或等价资源包），再与对应平台的模板合并/旁路加载。
3. 再按平台规则做包装：图标、权限清单、签名、安装包格式等。

可以记成：

```
你的项目（场景 + 脚本 + 资源）
        │
        ▼  导出器打包
     资源包（PCK 等）
        │
        ▼  嵌入 / 配对
  该平台的导出模板（引擎运行时）
        │
        ▼  平台专用打包
   .exe / .app / AppImage / APK·AAB / IPA / HTML+WASM …
```

### 3. 各目标平台大致怎么落地

| 目标 | 原理要点 | 常见产物 |
| --- | --- | --- |
| **Windows** | 模板为 Windows 可执行文件；资源写入/旁路 PCK；可选架构 x86_64 / arm64 等 | `.exe`（+ `.pck`）或安装包 |
| **macOS** | 做成 `.app` 目录结构（可执行文件 + 资源）；常需签名/公证才能分发 | `.app` / `.dmg` / `.zip` |
| **Ubuntu（Linux）** | Linux 导出模板 + PCK；依赖系统图形栈（X11/Wayland）与库 | 可执行文件、AppImage 等 |
| **Android** | 模板或 Gradle 工程生成 APK/AAB；Manifest、权限、ABI（arm64 等）由导出预设配置；触摸与生命周期走 Android 端口 | `.apk` / `.aab` |
| **Android TV** | **仍是 Android 导出**，不是另一套引擎；打开 `package/show_in_android_tv` 等，写入 `LEANBACK_LAUNCHER`、声明可不依赖触摸屏，以便出现在 TV 启动器；玩法上还需适配遥控器/横屏 | 与 Android 相同格式的安装包 |
| **iPhone（iOS）** | iOS 导出模板 + Xcode 工程/签名流程；走 UIKit 与 Metal/兼容渲染；需 Apple 开发者账号与真机/模拟器工具链 | Xcode 工程 → `.ipa` |
| **Web** | 引擎编译为 **WebAssembly**，图形走 **WebGL**；导出 HTML 壳 + `.wasm` + 资源，在浏览器里跑同一套场景树 | 静态站点（HTML / JS / WASM / PCK） |

要点：

1. **玩法层一次开发**：节点、脚本、资源跨平台复用；用 `OS.has_feature("android")` 等做少量平台分支即可。  
2. **差异在端口与模板**：窗口系统、输入设备、包格式、商店规范（如 TV Banner、iOS 签名）由平台端口和导出预设处理。  
3. **Android TV ≠ 新平台**：它是 Android 的 TV 形态；引擎能力与手机 Android 同源，差异主要在 Manifest 分类与交互设计。  
4. **Web 的特殊性**：没有「安装包」，而是把引擎变成 WASM 在浏览器沙箱中运行，受浏览器线程/存储/音频策略约束，但项目结构仍与桌面版同源。

一句话：Godot 跨平台靠「统一游戏 API + 每平台一层薄适配（platform port）+ 预编译导出模板与资源包组装」；你导出到 Windows / macOS / Ubuntu / Android（含 TV）/ iOS / Web，换的是运行时与包装格式，不是重写游戏。

## `.tscn` 是什么？

`.tscn`（Text Scene）是 Godot 的**场景文件**：用纯文本保存一棵节点树，以及节点上的属性、挂载的脚本、引用的资源等。编辑器里搭好的场景会存成 `.tscn`；运行时再加载成实际的节点实例。

本仓库里例如 `demo-godot-getting-started/main.tscn`、`demo-godot-xiangqi/scenes/main.tscn`，都是入口场景：根节点挂脚本，子节点描述 UI / 游戏结构。

与 `.scn`（二进制场景）相比，`.tscn` 可读、可 diff、适合 Git 协作，是日常开发的默认选择。

## `.tscn` 解决什么？

游戏里「画面结构 + 节点配置」如果全靠代码 `new` 出来，改布局、调参数、复用关卡都会很痛苦。`.tscn` 把这部分抽成可编辑、可复用的资源：

1. **可视化搭建**：在编辑器里拖节点、调属性，不用手写整棵树。
2. **结构与逻辑分离**：场景管「有什么节点、怎么摆」；脚本（如 `.gd`）管「怎么动、怎么交互」。
3. **复用与实例化**：同一场景可多次实例化（多个敌人、多块 UI），改一份模板处处生效。
4. **版本友好**：文本格式便于对比、合并冲突，适合团队协作。

一句话：`.tscn` 解决的是「如何把游戏里的节点结构存成可编辑、可复用、可版本管理的场景资源」。

## `.tscn` 和 `.gd` 的关系

二者是 **「结构」与「行为」** 的搭配，不是二选一：

| | `.tscn`（场景） | `.gd`（GDScript 脚本） |
| --- | --- | --- |
| 角色 | 描述有哪些节点、父子关系、属性与资源引用 | 描述节点如何响应、每帧做什么、玩法规则 |
| 类比 | HTML / 布局蓝图 | JavaScript / 业务逻辑 |
| 绑定方式 | 在某个节点上写 `script = ExtResource(...)` 指向 `.gd` | 文件开头常写 `extends 某节点类型`，与挂载的节点类型一致 |

典型流程：

1. 在 `.tscn` 里搭好节点树（例如根节点 `Control`）。
2. 新建 `.gd`，写 `extends Control`，实现 `_ready()`、`_process()` 等。
3. 把脚本挂到对应节点上；场景加载时，该节点会带上脚本逻辑一起运行。

本仓库示例：`demo-godot-getting-started/main.tscn` 的根节点通过 `script = ExtResource(...)` 挂载 `main.gd`；象棋项目里 `scenes/main.tscn` 挂载 `scripts/game.gd`。

注意：

- 一个节点通常挂 **一个** 脚本；一个 `.gd` 可被多个场景/节点复用。
- 脚本里用 `$子节点路径` 或 `@onready` 访问 `.tscn` 里声明的子节点。
- 也可以不挂脚本（纯展示节点），或用代码动态创建节点而不建 `.tscn`，但日常开发以「场景 + 脚本」为主。

一句话：`.tscn` 定义场景长什么样、有哪些节点；`.gd` 挂在节点上，定义这些节点怎么动、怎么交互。

## `.tscn` 和 Scene 的关系

在 Godot 里，**Scene（场景）是概念，`.tscn` 是落盘格式**：

| 说法 | 含义 |
| --- | --- |
| **Scene** | 一棵以根节点为起点的节点树，可整体保存、加载、实例化；编辑器里打开的「场景」、项目主场景，指的都是这个概念 |
| **`.tscn`** | 把某个 Scene 用文本写到磁盘上的文件（另有二进制 `.scn`，日常多用 `.tscn`） |
| **PackedScene** | 运行时加载 `.tscn` 后得到的资源类型；调用 `instantiate()` 才会生成真正的节点树 |
| **SceneTree** | 游戏运行时整棵活跃节点树（当前在跑的场景实例都挂在这里），和「某一个 `.tscn` 文件」不是一回事 |

关系可以记成：

```
Scene（概念）  ──保存──►  .tscn（文件）
      ▲                      │
      │                      │ load / preload
      │                      ▼
  节点树实例  ◄──instantiate──  PackedScene（资源）
```

要点：

1. **一对一落盘**：一个 `.tscn` 通常对应一个 Scene 模板（一份蓝图）。
2. **一份模板，多个实例**：同一 `.tscn` 可 `instantiate()` 多次（多个敌人、多块面板），改 `.tscn` 等于改模板。
3. **主场景**：`Project Settings → Application → Run → Main Scene` 指定启动时加载哪个 `.tscn`。
4. **场景可嵌套**：一个 Scene 里可以实例化另一个 Scene（子场景），各自仍是独立的 `.tscn`。

一句话：Scene 是「可复用的节点树」这个设计；`.tscn` 是把这份设计存成文件的方式。

## 新建场景时的 Root Node：2D / 3D / User Interface / Other Node

在编辑器里 **Scene → New Scene** 时，会让你选根节点（Root Node）类型。这不是四种文件格式，而是**帮你快速选定场景根节点该用哪一类节点**——整棵树从根开始，后续子节点通常跟着同一坐标系 / 布局体系。

| 选项 | 实际创建的根节点 | 是什么 | 解决什么 |
| --- | --- | --- | --- |
| **2D Scene** | `Node2D` | 2D 世界空间的根：用 x/y、旋转、缩放；子节点多为精灵、碰撞体、相机等 2D 节点 | 做平台跳跃、俯视角、棋盘棋子等平面游戏内容，不用先纠结根节点选型 |
| **3D Scene** | `Node3D`（旧称 Spatial） | 3D 世界空间的根：用三维变换；子节点多为 Mesh、灯光、3D 相机等 | 做三维关卡、模型、空间玩法，一把进入 3D 工作流 |
| **User Interface** | `Control` | UI 布局空间的根：用锚点、边距、容器排版，随窗口缩放适配 | 做菜单、HUD、对话框、设置页等界面，而不是世界坐标里的物体 |
| **Other Node** | 你自选任意类型 | 不预设上述三类，打开节点选择器（如 `Node`、`Timer`、自定义脚本类等） | 根节点既不是纯 2D/3D 世界也不是整屏 UI 时用，例如纯逻辑管理器、音频总线挂点等 |

选型直觉：

1. **关卡 / 角色在平面上动** → 2D Scene  
2. **关卡 / 角色在三维空间** → 3D Scene  
3. **按钮、标签、面板** → User Interface  
4. **以上都不贴切** → Other Node  

本仓库示例：入门与象棋主场景根节点都是 `Control`（User Interface 路线），因为入口以界面与交互为主；若单独做一个「棋盘世界」子场景，也可以用 2D Scene（`Node2D`）再嵌进 UI。

注意：根节点类型决定**默认工作空间与常用子节点习惯**，并不是「这个场景永远不能混用」。例如 3D 场景里仍可挂 `CanvasLayer` + `Control` 做 HUD；UI 场景里也可以再实例化一个 2D/3D 子场景。只是根选错会别扭（布局/坐标对不上），所以新建时先选对一类。

一句话：这四个选项是在问「这个场景的根要以 2D 世界、3D 世界、UI 布局，还是别的节点类型为起点」，用来快速对齐坐标系与用途。

## 在 Windows 上安装 Godot 开发环境

访问 https://godotengine.org/，下载最新版本的 `Godot_v4.8-stable_win64.exe.zip`。解压后双击 `Godot_v4.8-stable_win64.exe` 即可运行，无需安装。

## 在 Ubuntu 20.04 上安装 Godot 开发环境

Ubuntu 20.04 可通过 Snap 安装 Godot 4，用于游戏开发（编辑器、调试、导出均支持）：

```bash
sudo snap install godot-4
```

安装完成后，在应用菜单中搜索 Godot，或在终端执行 `godot-4` 启动。

验证：启动编辑器 → **Project → New Project** 建一个空项目 → 能打开 2D/3D 场景并运行（F5）即说明开发环境可用。导出到其他平台时，在 **Editor → Manage Export Templates** 中下载对应版本的导出模板即可。

## 把 `demo-godot-xiangqi` 打包为 APK

目标：在本机 Godot 编辑器中，把中国象棋演示导出成可安装到 Android 手机/模拟器的 `.apk`（调试包即可；上架 Play 通常再改出 AAB + 正式签名）。

项目现状：`demo-godot-xiangqi/project.godot` 面向 Godot **4.8**、渲染为 **GL Compatibility**，主场景为 `res://scenes/main.tscn`。导出模板版本必须与编辑器一致。

### 前提

1. 已安装与项目匹配的 Godot 4.8（或你实际打开该项目所用的同主版本编辑器）。
2. 本机可写磁盘；首次导出会下载导出模板，体积较大。
3. （可选）手机开启「开发者选项 → USB 调试」，或准备 Android 模拟器，便于用 `adb install` 验证。

### 步骤一：打开项目并确认能运行

1. 启动 Godot → **Import** / 打开目录 `demo-godot-xiangqi`。
2. 按 **F5**（或 **Project → Run Project**）确认桌面端能正常开局，避免把运行时错误一起打进包。

### 步骤二：下载导出模板

1. 菜单 **Editor → Manage Export Templates…**（有的版本写作 **Install Export Templates**）。
2. 下载并安装 **Current Version**（与当前编辑器版本一致）。
3. 完成后关闭管理器。模板里包含 Android 用的 debug/release 运行时。

### 步骤三：配置 Android / Java SDK

**Godot 4.8 推荐（自动）：**

1. 菜单 **Project → Setup Android Build…**（或在添加 Android 导出预设后，按界面提示的链接）。
2. 按向导下载并安装 Java SDK、Android SDK 到编辑器指定目录。

**手动（自动失败或不想用向导时）：**

1. 安装 **OpenJDK 17**（更高 JDK 多数可用，官方建议 17）。
2. 安装 **Android SDK**（含 `platform-tools`，目录下应能看到 `platform-tools/adb`）。Linux 上勿用发行版仓库里过旧的 SDK。
3. **Editor → Editor Settings → Export → Android**：
   - **Java SDK Path**：JDK 安装根目录
   - **Android SDK Path**：SDK 根目录（含 `platform-tools`）
4. 配置好 Java 路径后，编辑器一般会自动生成 **Debug Keystore**；也可在同一设置页指定调试签名路径。

未配好 SDK/JDK 时，导出对话框会报错或无法一键部署，先回到本步查路径。

### 步骤四：添加 Android 导出预设

1. **Project → Export…** → **Add… → Android**。
2. 建议至少核对：
   - **Package → Unique Name**：如 `com.example.xiangqi`（须合法包名；真机上若已装同名但不同签名的包，需先卸载）。
   - **Package → Name**：显示名，可用「中国象棋」。
   - **Graphics / 渲染**：与项目一致，使用 **GL Compatibility** 相关选项即可（本项目 `project.godot` 已设 `gl_compatibility`）。
   - **Architectures**：真机一般勾选 **arm64-v8a**；模拟器按 ABI 勾选。
3. **Export Format** 选 **APK**（本地安装调试最方便；上架 Play 再改用 **AAB** + Gradle/`Use Custom Build`）。
4. 仅调试：Keystore 可留空，走编辑器全局 Debug Keystore。正式发布再填 Release 签名（勿把含密码的 `export_presets.cfg` 提交到公开仓库）。

（可选）需要 Gradle 自定义或打 AAB 时：先 **Project → Install Android Build Template…**，再勾选 **Use Custom Build**。纯调试 APK 通常不必。

### 步骤五：导出 APK

1. 在 **Export** 窗口选中刚建的 Android 预设。
2. 点 **Export Project…**，保存为例如 `xiangqi-debug.apk`。
3. 调试包勾选 **Export With Debug**；发布再关调试并换正式签名。
4. 等待完成；成功则得到 `.apk` 文件。

### 步骤六：安装到设备

用 USB 连接已开调试的手机，或启动模拟器后：

```bash
adb install -r /path/to/xiangqi-debug.apk
```

或在 Export 窗口配置好设备后使用编辑器的 **Remote Debug / One-click Deploy**（需 SDK 的 `adb` 可用）。

安装后在应用列表打开「中国象棋」验证点选、走子、悔棋等。

### 常见问题

| 现象 | 处理 |
| --- | --- |
| 提示缺少 Export Templates | 回到步骤二，装与编辑器**完全同版本**的模板 |
| Java / Android SDK 路径无效 | 步骤三重设；确认 SDK 下有 `platform-tools/adb` |
| `Could not install to device` | 卸载设备上同包名、不同签名的旧包后再装 |
| 包能装但画不出来 / 闪退 | 确认移动端渲染为 GL Compatibility；看 `adb logcat` |
| 触控可点、布局偏竖 | 本演示窗口约 680×820，手机一般可用；Android TV 还需遥控器与横屏适配（见上文跨平台说明） |

一句话：打开 `demo-godot-xiangqi` → 装同版本导出模板 → 配好 JDK/Android SDK → 添加 Android 预设并选 APK → **Export Project** → `adb install` 验证。
