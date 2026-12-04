# GeoFS 飞行扩展

[English](readme.md) · [参与贡献](contributing.zh-cn.md) · [路线图](docs/roadmap.md) · [更新日志](changelog.md) · [安全政策](security.md) · [MIT 许可证](license)

![版本](https://img.shields.io/badge/Version-v0.5.0-blue?style=flat-square)

这款 Manifest V3 扩展为 GeoFS 3.9 和 4.0 提供 AP++、自动油门、驾驶舱仪表、检查单、燃油管理、雷达、推回和着陆记录。不同飞机可用的控制项有所区别。实际飞行的验证进度见 [V4 测试记录](docs/live-v4-status.md)。

## 安装与更新

1. 从[发行页面](https://github.com/AMFI-Disable/GeoFS_Extension/releases)获取并解压扩展，或从源码构建。
2. 在 Chromium 浏览器的扩展管理页面打开开发者模式，选择“加载已解压的扩展程序”，选中包含 `manifest.json` 的目录。
3. 固定扩展图标，打开或刷新 [GeoFS 3.9](https://www.geo-fs.com/geofs.php) 或 [GeoFS 4.0](https://beta.geo-fs.com/geofs.php)。更新扩展后，先在扩展管理页重新加载，再刷新模拟器。如需使用 Tampermonkey，可使用统一跨版本[用户脚本](userscripts/readme.md)（扩展启用时会自动让位或委托，避免冲突）。

## 驾驶舱与飞行记录

- **浮动 HUD 与极简模式** 的 INFO 显示遥测、METAR 和交通小地图。CHECKS 包含起飞前、巡航前、着陆前及挡轮四个检查阶段。FUEL 调整燃油与载重，LAND 显示着陆评分。按 `Shift + H` 可在完整 HUD、极简顶部状态条和隐藏模式间切换。
- **自动驾驶栏** 提供 A/THR、AP++ 与 OP ENG。AP++ 涵盖航路跟踪、等待航线、垂直导航、进近和旋翼机悬停。FPV 显示飞行轨迹。
- **工具栏、侧边栏与性能模式** 可切换 5 大域模块、选择**性能模式**（`Balanced` / `Max FPS`）、**机型分类自动预设**、Schema v2 配置导入导出，并在 `OP / Diag` 查看 GeoFS 兼容性探针与模块帧预算分析。
- **环境与地面操作** 包括灯光、地景图源、风场、故障模拟与应急检查、机位查找、地面推回及绕机检查。设置页面可调整机型参数、重新绑定快捷键，并将浏览器本地的着陆日志导出为 JSON 或 CSV。

## 默认快捷键

| 功能 | 按键 |
| --- | --- |
| 自动油门、增强引擎、HUD、极简 HUD、飞行轨迹 | Alt+A、Alt+O、Alt+H、Shift+H、Alt+F |
| 检查单、着陆灯、自由移动、绕机检查 | Alt+C、Alt+L、Alt+Y、Alt+W |
| 快捷键列表、复位视角 | ?、双击鼠标中键 |

macOS 使用 Option 代替 Alt。HUD 尺寸异常时可在弹窗中调整 **Screen Calibrator**。

## 构建与验证

```sh
npm ci
npm run check:policy
npm run typecheck
npm test
npm run build
npm run test:e2e
```

加载生成的 `dist/` 目录，并按照[实飞验证指南](docs/live-verification-guide.md)核实模拟器的真实响应。运行 `npm run package` 可以在 `release/` 中生成本地发行包。[星标历史](https://www.star-history.com/?repos=AMFI-Disable%2FGeoFS_Extension&type=date)
