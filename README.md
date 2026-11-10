# MUSE PERSONAL UNIVERSE（MPU）

私人 3D 沉浸式 AI 空间：一个中央大厅 + 八个功能房间，全部用真实 3D 渲染。

## 当前阶段：Phase 1 — 3D 中央基地与空间导航

- 3D 中央大厅：全息核心 + 8 个房间传送门 + 星空粒子
- 第一人称导航：WASD / 方向键移动，拖动鼠标环视（触屏：左下虚拟摇杆移动 + 拖动环视）
- 点击传送门进入房间（带过渡动画），Esc 或按钮一键返回大厅
- 房间内部目前为「开发中」占位壳：只显示房间名称与后续计划，**不编造任何功能与数据**
- 画质三档（高 / 中 / 低），桌面默认高、手机默认中

## 技术栈

Vite 8 + React 19 + TypeScript 5.9 + Tailwind v4 + three 0.187 +
@react-three/fiber 9 + @react-three/drei 10 + zustand 5

## 开发

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # typecheck + 构建
npm run test      # 单元测试（导航 store、2D 界面）
npm run typecheck
```

## 部署

Vercel Hobby（Git 集成自动部署）：push 到 `main` 即自动构建部署。

## 目录结构

```
src/
  main.tsx            入口
  App.tsx             顶层：WebGL 检测 / 加载 / 错误状态 + 场景 + 覆盖层
  index.css           Tailwind v4 入口
  lib/
    rooms.ts          8 个房间定义（名称、颜色、计划）
    webgl.ts          WebGL 可用性检测
  store/
    nav.ts            导航状态（zustand）：当前视图、过渡、画质、移动向量
  scene/
    MainHub.tsx       中央大厅场景（Canvas、灯光、地面、全息核心、星空）
    RoomPortal.tsx    传送门（圆环 + 光盘 + 名称标签，可点击）
    HoloCore.tsx      中央全息核心
    Controls.tsx      第一人称控制器（WASD + 拖动环视 + 摇杆 + 进出动画）
  ui/
    HubHud.tsx        大厅 HUD（标题、画质切换、操作提示、虚拟摇杆）
    RoomShell.tsx     房间占位壳（开发中 + 计划 + 返回大厅）
    TransitionOverlay.tsx  进出房间过渡遮罩
```

## 许可与红线

- 只借鉴 Folia / StarWave 等项目的**设计模式**，不逐字复制其代码（AGPL-3.0 / GPL-3.0）。
- 不做假数据、假功能；未实现的房间只显示「开发中 + 计划」。
- 不调用任何付费服务；Phase 1 不需要任何 API Key。
