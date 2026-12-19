## 主流游戏开发引擎

本文简要介绍目前业界常用的游戏开发引擎及其特点，便于选型与入门。

---

### Unity

- **定位**：跨平台通用引擎，2D / 3D 均可，独立游戏与商业项目都大量使用
- **语言**：C#
- **特点**：资源与生态成熟、学习资料多、Asset Store 丰富；适合手游、PC、主机及 XR
- **官网**：[https://unity.com](https://unity.com)

---

### Unreal Engine（虚幻引擎）

- **定位**：偏重视觉效果与大型 3D 项目，3A 与影视虚拟制作常用
- **语言**：C++、蓝图（Blueprint）可视化脚本
- **特点**：渲染与物理能力强、开源（源码可获取）；学习曲线相对陡峭
- **官网**：[https://www.unrealengine.com](https://www.unrealengine.com)

---

### Godot

- **定位**：开源、轻量、适合独立开发与中小型项目
- **语言**：GDScript、C#、C++ 等
- **特点**：完全免费开源、体积小、2D 支持出色；生态相对 Unity / UE 仍在成长
- **官网**：[https://godotengine.org](https://godotengine.org)
- **详细说明与安装**：[godot.md](godot.md)

---

### Cocos（Cocos Creator）

- **定位**：偏 2D / 轻量 3D，国内手游与小游戏场景常见
- **语言**：TypeScript / JavaScript
- **特点**：对微信小游戏等国内平台适配好；适合休闲、卡牌、轻度玩法
- **官网**：[https://www.cocos.com](https://www.cocos.com)

---

### CryEngine

- **定位**：高画质 3D 引擎，以第一人称射击等写实场景闻名
- **语言**：C++、C#（部分版本）
- **特点**：画面与物理表现突出；社区与文档体量小于 Unity / UE
- **官网**：[https://www.cryengine.com](https://www.cryengine.com)

---

### 其他常见选择

| 引擎 / 框架 | 简要说明 |
| --- | --- |
| **GameMaker** | 偏 2D，脚本友好，适合独立与原型 |
| **Construct** | 可视化 / 事件驱动，几乎不用写代码即可做 2D 游戏 |
| **Phaser** | 基于 HTML5 / Web 的 2D 游戏框架 |
| **Defold** | 轻量 2D，适合手游与跨平台 |
| **RPG Maker** | 面向 RPG 的专用工具，快速出原型 |
| **自研引擎** | 大厂或特殊需求项目常基于自研或深度定制 |

---

### 哪些引擎可用于 Steam 开发与上架

Steam **不限制使用哪种引擎**，只要能打出 Windows（以及可选的 macOS / Linux）可执行包，并完成 [Steamworks](https://partner.steamgames.com/) 接入与审核，就可以上架。上文提到的引擎大致情况如下：

| 引擎 / 框架 | 能否用于 Steam | 说明 |
| --- | --- | --- |
| **Unity** | 很适合 | Steam 上最常见之一；官方/社区有完善的 Steamworks 插件（成就、云存档、联机等） |
| **Unreal Engine** | 很适合 | 大量 3A / 独立作在 Steam 发行；引擎内置或官方插件可对接 Steamworks |
| **Godot** | 可以 | 独立游戏上架 Steam 越来越多；通过社区插件对接 Steamworks |
| **CryEngine** | 可以 | 本身有多款 Steam 成作；支持桌面端打包与平台 SDK |
| **Cocos** | 可以，但不常见 | 能导出桌面端再上架，但生态更偏手游 / 小游戏，Steam 案例相对少 |
| **GameMaker** | 可以 | 大量独立 2D 游戏通过它上架 Steam |
| **Construct** | 可以 | 支持导出桌面端并发布到 Steam |
| **Defold** | 可以 | 支持桌面导出与 Steamworks 相关集成 |
| **RPG Maker** | 可以 | Steam 上有大量 RPG Maker 作品 |
| **Phaser** | 一般不直接用 | 偏 Web / HTML5；若要上 Steam 通常需再用 Electron 等封装成桌面应用 |
| **自研引擎** | 可以 | 只要能出桌面包并接 Steamworks，与引擎品牌无关 |

补充要点：

1. **上架门槛在平台侧，不在引擎侧**：需注册 Steamworks 合作伙伴、缴纳 Steam Direct 费用，并提交构建与商店信息审核。
2. **Steamworks**：成就、好友、云存档、创意工坊、联机等能力，需按引擎接入对应 SDK / 插件；纯“能跑起来”的 exe 也可以先上架，再逐步加这些功能。
3. **实践上最稳妥**：想做 PC 并向 Steam 发行，优先 **Unity、Unreal、Godot、GameMaker** 等桌面与 Steam 资料都更成熟的方案。

---

### 如何简单选型

1. **手游 / 跨平台 / 学习成本优先** → 优先考虑 Unity 或 Cocos
2. **高品质 3D / 主机 / 影视级画面** → 优先考虑 Unreal Engine
3. **开源、免费、独立开发** → 优先考虑 Godot
4. **Web / 小游戏** → Cocos、Phaser 或各平台专用方案
5. **极简 2D / 无编程背景** → GameMaker、Construct、RPG Maker 等

实际选型还需结合团队技术栈、目标平台、授权费用与项目周期综合判断。

---

## 主流、开源的 JavaScript 游戏引擎

主流、开源的 JavaScript / TypeScript 网页游戏方案，大致分成两类：**完整引擎 / 框架**（自带循环、输入、音频、场景）和 **渲染库**（只负责把画面画出来，游戏逻辑要自己补）。下面这些是目前最常用、许可也最清晰的。

---

### 2D：做游戏时最常被选中

| 名称 | 类型 | 许可 | 特点 |
| --- | --- | --- | --- |
| **[Phaser](https://phaser.io/)** | 完整 2D 框架 | MIT | 目前最主流的 2D 网页游戏框架。场景、资源加载、Arcade / Matter 物理、补间、粒子、瓦片地图、相机和输入都打包在一起。当前是 Phaser 4。 |
| **[PixiJS](https://pixijs.com/)** | 2D 渲染引擎 | MIT | 画精灵非常快，WebGL / WebGPU 都有。它不是完整游戏引擎：物理、音频、关卡流程要自己写或另找库。很多 2D 游戏框架底层也用它。 |
| **[KAPLAY](https://kaplayjs.com/)**（原 Kaboom.js） | 轻量 2D 框架 | MIT | API 很短，适合原型、Game Jam、教学。 |
| **[melonJS](https://melonjs.org/)** | 2D 引擎 | MIT | 自带物理，和 [Tiled](https://www.mapeditor.org/) 地图编辑器配合好。 |
| **[Excalibur](https://excaliburjs.com/)** | TypeScript 优先的 2D 引擎 | BSD-2-Clause | 场景、角色、碰撞、加载器比较完整，仍处在 0.x，API 可能还会变。 |
| **[LittleJS](https://github.com/KilledByAPixel/LittleJS)** | 极小 2D 引擎 | MIT | 几乎无依赖，适合要把包体压得很小的游戏。 |

如果只打算用 JavaScript 做 **2D 浏览器游戏**，一般先看 **Phaser**；如果你更想自己搭结构、只要高性能绘制，再看 **PixiJS**。

---

### 3D：Web 上最常见的几套

| 名称 | 类型 | 许可 | 特点 |
| --- | --- | --- | --- |
| **[Three.js](https://threejs.org/)** | 3D 渲染库 | MIT | 网页 3D 事实上的标准，GitHub 星标也最高。场景图、材质、glTF 加载、后期处理都有，但物理、输入映射、音频、游戏状态通常要自己补，或再接 Rapier 等物理引擎。 |
| **[Babylon.js](https://www.babylonjs.com/)** | 完整 3D 引擎 | Apache-2.0 | 微软维护。自带物理接入、GUI、音频、WebXR、Playground 和 Inspector，WebGPU 支持也较完整。比 Three.js 更开箱即用，运行时也更大。 |
| **[PlayCanvas](https://playcanvas.com/)** | 完整 3D 引擎 + 浏览器编辑器 | MIT | 引擎和编辑器都开源。编辑器跑在浏览器里，适合团队协作。引擎本身可单独用；云端编辑器的**私有项目**需要付费方案。 |

做网页 3D 时，常见分法是：**要最大生态和灵活度选 Three.js；要完整引擎能力选 Babylon.js；要可视化编辑器选 PlayCanvas。**

---

### 带编辑器、能导出到 Web 的完整引擎

这类不完全是“纯 JavaScript 引擎”，但脚本语言就是 JS / TS，开源程度也常被一起问到：

- **[Cocos Creator](https://www.cocos.com/)**：TypeScript，2D / 3D 都能做，国内微信、抖音等小游戏导出很成熟。Creator 3.x 长期是“编辑器免费、运行时开源”；后续 **COCOS 4** 从 2026 年起按 MIT 完全开源，目前仍偏新。
- **[GDevelop](https://gdevelop.io/)**：引擎 MIT，偏可视化事件，也可以写 JavaScript。

Godot、Unity、Defold 也能导出 HTML5，但主开发语言不是 JavaScript，所以通常不算进“JavaScript 游戏引擎”。

---

### 如何选型

1. **2D 网页游戏、希望少自己造轮子** → Phaser
2. **2D，要极致绘制控制或做非典型互动内容** → PixiJS
3. **3D 展示、可交互场景、愿意自己组系统** → Three.js
4. **3D 游戏，希望物理、UI、XR 都现成** → Babylon.js
5. **要浏览器里的 3D 编辑器、多人协作** → PlayCanvas
6. **国内小游戏、带编辑器的 2D / 轻量 3D** → Cocos Creator
7. **教学、原型、尽量小的 API** → KAPLAY 或 LittleJS

补充：这些方案输出的是网页包，若要上 Steam，通常还要用 Electron 一类工具再包成桌面应用；Phaser、PixiJS 的**官方可视化编辑器**有的是付费产品，开源的是引擎 / 框架本身。
