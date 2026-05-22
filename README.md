# TrailTrace / 轻迹

TrailTrace 是一款极简户外轨迹记录工具，专注于 GPS 轨迹采集、地图展示、基础运动统计和 GPX 文件导入导出。项目使用 React、TypeScript、Vite 和 Capacitor 构建，可作为 Web 应用运行，也包含 Android 工程用于移动端打包。

## 功能特性

- GPS 实时定位与轨迹记录
- 开始、暂停、继续、停止记录流程
- 地图轨迹线和当前位置展示
- 距离、时长、速度、海拔等基础数据统计
- GPX 文件导入、解析和地图展示
- GPX 文件导出
- 最近轨迹本地保存
- 多地图源切换
- IndexedDB 瓦片缓存
- 当前地图区域离线瓦片预下载
- Capacitor Android 工程支持

## 技术栈

- React 19
- TypeScript
- Vite
- Capacitor
- React Leaflet / Leaflet
- Capacitor Geolocation
- Capacitor Filesystem
- IndexedDB / idb
- Jest / ts-jest
- ESLint

## 快速开始

安装依赖：

```bash
npm ci
```

启动开发服务器：

```bash
npm run dev
```

运行测试：

```bash
npm test
```

类型检查和生产构建：

```bash
npm run build
```

代码检查：

```bash
npm run lint
```

## Android

项目已经包含 Capacitor Android 工程，目录位于 `android/`。

常见流程：

```bash
npm run build
npx cap sync android
npx cap open android
```

GPS、文件写入和 WebView 行为需要在真机或 Android 模拟器中验证，浏览器环境只能覆盖部分 Web 功能。

## 目录结构

```text
.
├── android/                 # Capacitor Android 原生工程
├── public/                  # 静态资源
├── scripts/                 # 构建或工程辅助脚本
├── src/
│   ├── App.tsx              # 主应用界面和交互逻辑
│   ├── CachedTileLayer.tsx  # Leaflet 瓦片层和离线缓存接入
│   ├── gpx.ts               # GPX 解析、生成和文件读写辅助
│   ├── tileCache.ts         # IndexedDB 瓦片缓存
│   ├── types.ts             # 轨迹和记录状态类型
│   └── utils.ts             # 距离、速度、海拔、格式化、坐标转换等工具
├── tests/                   # 单元测试
├── SPEC.md                  # 产品规格和设计说明
├── package.json             # npm 脚本和依赖声明
└── vite.config.ts           # Vite 配置
```

## 核心模块

### 轨迹记录

`src/App.tsx` 负责调用 Capacitor Geolocation 获取定位权限并监听位置变化。记录时会根据采样条件追加轨迹点，并实时更新地图、统计数据和当前位置。

当前采样策略：

- 首个定位点立即记录
- 距离上一个记录点超过 5 米，或时间间隔超过 5 秒时记录新点

### 统计计算

`src/utils.ts` 提供 Haversine 距离计算、速度计算、爬升累计和显示格式化函数。轨迹距离单位为 km，时长单位为 ms，速度单位为 km/h。

### GPX

`src/gpx.ts` 提供：

- `parseGPX`：解析 `trkpt` 或 `wpt`
- `toGPX`：将当前轨迹导出为 GPX XML
- `downloadFile`：浏览器下载文件
- `readFileText`：读取本地上传文件

### 地图缓存

`src/CachedTileLayer.tsx` 自定义 Leaflet TileLayer，优先读取 IndexedDB 中的瓦片缓存。`src/tileCache.ts` 负责保存、读取、统计、清理和批量预下载瓦片。

## npm 脚本

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动 Vite 开发服务器 |
| `npm test` | 运行 Jest 单元测试 |
| `npm run build` | 执行 TypeScript 构建并打包生产资源 |
| `npm run lint` | 执行 ESLint 检查 |
| `npm run preview` | 预览生产构建结果 |

## 当前状态

已验证：

- 单元测试通过
- TypeScript 类型检查通过

待处理：

- Windows 环境下 `npm run build` 可能遇到 Vite/Rolldown 绝对路径相关构建错误
- `npm run lint` 当前仍有若干规则问题需要修复
- `npm audit` 存在依赖安全告警，其中部分来自未使用的 `gpxparser` 依赖链
- 部分源码注释和测试描述存在历史编码乱码，应逐步清理
- UI 当前使用 emoji/文本符号，尚未按规格接入 Lucide 图标

## 开发建议

- 优先修复构建和 lint，让项目进入可持续迭代状态
- 移除未使用依赖，尤其是引入高风险依赖链的包
- 将地图源配置从组件文件中拆出，降低 Fast Refresh 和职责耦合问题
- 为 GPS 记录流程补充集成测试或手动验收清单
- 在 Android 真机上重点验证后台定位、文件写入、权限弹窗和离线瓦片行为

