# Three.js 游戏大厅

基于 Three.js 的合集演示。打开后进入游戏大厅，可分别进入飞机射击、小狗迷宫和中国象棋，并在对局中返回大厅。

本项目使用 Vanilla JavaScript + Vite。Three.js 通过 npm 安装，开发与打包都走本地依赖。

## 运行

需要 Node.js 20.19+ 或 22.12+。在本目录安装依赖并启动开发服务器：

```powershell
npm install
npm run dev
```

然后打开 [http://127.0.0.1:5500/](http://127.0.0.1:5500/)。

`npm run dev` 会把开发代码降到 Chrome 66，Android TV 模拟器可以直接用来调试。当前模拟器的 WebView 是 Chrome 66，并且只能稳定使用 WebGL1，因此依赖固定为 Three.js r162。发布前仍建议用生产构建确认：

```powershell
npm run build
npm run preview
```

然后同样打开 [http://127.0.0.1:5500/](http://127.0.0.1:5500/)。`npm run build` 会把静态产物写到 `dist/`。

## 操作

- 大厅：点击「进入游戏」进入对应玩法；按返回键会先确认是否退出应用
- 飞机射击：方向键或 `WASD` 移动，战机自动射击
- 小狗迷宫：方向键或 `WASD` 走路，找齐骨头后回到小窝
- 中国象棋：方向键移动光标，确认键选子走子；也可左键点选。拖拽旋转，滚轮缩放
- 对局中点击「返回大厅」、按 `Esc` 或遥控器返回键回到大厅

## 文件

| 文件 | 说明 |
| --- | --- |
| `index.html` | 大厅与三款游戏的页面结构 |
| `css/style.css` | 大厅与游戏界面样式 |
| `js/main.js` | 大厅循环、进入游戏与返回大厅 |
| `js/legacy-polyfill.js` | 旧 WebView 缺少的 `WeakRef` / `FinalizationRegistry` |
| `js/chrome66-polyfill.js` | 开发服务器给旧 WebView 补的 `globalThis` / `Promise.allSettled` |
| `js/create-renderer.js` | 创建 WebGL1 渲染器；现代浏览器按屏幕像素比提高分辨率，Chrome 66 用较高质量 JPEG 把画面转到图片显示 |
| `js/lobby-scene.js` | 大厅三维场景 |
| `js/flight-shooter/` | 飞机射击对局、场景与启动逻辑 |
| `js/maze/` | 小狗迷宫关卡、场景与启动逻辑 |
| `js/xiangqi/` | 中国象棋规则、电脑、场景与启动逻辑 |
| `package.json` | 依赖与脚本 |
| `vite.config.js` | Vite 开发服务器与构建配置 |
