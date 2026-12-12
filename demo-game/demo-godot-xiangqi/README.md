# 中国象棋（Godot）

基于 Godot 4 的中国象棋演示：玩家执红，电脑执黑；支持走子提示、将军判定、悔棋与重新开始。

运行要求：安装 [Godot 4](https://godotengine.org/)（项目配置面向 4.7 / GL Compatibility）。用编辑器打开本目录后按 `F5`，或指定主场景 `scenes/main.tscn` 运行。

---

## 目录结构

```
demo-godot-xiangqi/
├── project.godot          # Godot 项目配置
├── icon.svg               # 应用图标
├── icon.svg.import        # 图标导入元数据（编辑器生成）
├── scenes/
│   └── main.tscn          # 主场景（UI + 挂载 game.gd）
├── scripts/
│   ├── game.gd            # 界面绘制、输入与对局流程
│   ├── xiangqi_board.gd   # 棋盘规则与局面数据
│   └── xiangqi_ai.gd      # 黑方 AI（极小极大搜索）
├── .editorconfig          # 编辑器缩进等约定
├── .gitattributes         # Git 文本/行尾处理
└── .gitignore             # 忽略 .godot/ 等本地缓存
```

说明：`.godot/` 为编辑器本地缓存与导入产物，不纳入版本说明；`*.gd.uid` 为脚本 UID 缓存，由 Godot 自动维护。

---

## 文件作用

| 路径 | 作用 |
| --- | --- |
| `project.godot` | 项目名、主场景、窗口尺寸（680×820）、渲染后端等引擎配置 |
| `icon.svg` / `icon.svg.import` | 窗口与项目图标及其导入设置 |
| `scenes/main.tscn` | 根节点 `Game`（Control）挂载 `game.gd`；子节点含标题、状态文案、「重新开始」「悔棋」按钮与操作提示 |
| `scripts/game.gd` | 绘制棋盘与棋子、处理鼠标点选、驱动红方走子与黑方 AI、悔棋/重开、状态栏更新 |
| `scripts/xiangqi_board.gd` | 类 `XiangqiBoard`：棋子编码、开局布置、合法走法、走子/悔棋、将军与胜负判定、局面评估 |
| `scripts/xiangqi_ai.gd` | 类 `XiangqiAI`：深度有限的 minimax + alpha-beta，为黑方选一步棋 |
| `.editorconfig` / `.gitattributes` / `.gitignore` | 协作与仓库卫生相关配置 |

---

## 代码职责关系

1. **`main.tscn`**：只负责场景树与 UI 控件布局。
2. **`game.gd`**：表现层与交互层；持有 `XiangqiBoard`、`XiangqiAI` 实例，把点击转成走子，并在黑方回合调用 AI。
3. **`xiangqi_board.gd`**：纯规则与数据，不依赖场景节点。
4. **`xiangqi_ai.gd`**：只读/临时改写棋盘做搜索，通过 `make_move` / `undo_move` 回溯。

玩家始终执红；黑方在 `game.gd` 的 `_ai_move()` 中由 `XiangqiAI.choose_move()` 自动落子。
