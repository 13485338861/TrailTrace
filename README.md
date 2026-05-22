# MockTrace 模拟定位

MockTrace 是一个基于 React、TypeScript、Leaflet 和 Capacitor Android 的模拟定位工具。它用于在安卓设备上选择目标位置，并通过 Android 的 mock location 能力修改本机当前定位。

## 功能

- 搜索目标地点，并将结果设置为模拟定位坐标
- 支持直接输入经纬度坐标
- 支持点击地图选择目标位置
- 显示当前定位与目标定位点
- 开启模拟定位
- 关闭模拟定位
- 显示模拟定位运行状态
- 支持切换地图源
- Android 原生 MockLocation 插件接入

## 使用说明

在安卓手机或模拟器中使用前，需要先在系统开发者选项中允许模拟位置，并选择 MockTrace 作为模拟位置信息应用。

开启模拟定位后，应用会持续向 Android 系统写入选中的经纬度。关闭后会移除测试定位提供者并停止写入。

## 技术栈

- React 19
- TypeScript
- Vite
- Capacitor
- React Leaflet / Leaflet
- Android 原生 LocationManager Mock Provider
- Jest / ts-jest
- ESLint

## 开发命令

安装依赖：

```bash
npm ci
```

运行 Web 开发服务：

```bash
npm run dev
```

运行单元测试：

```bash
npm test
```

类型检查与生产构建：

```bash
npm run build
```

代码检查：

```bash
npm run lint
```

同步 Android 工程：

```bash
npx cap sync android
```

构建 Android Debug 安装包：

```bash
cd android
./gradlew assembleDebug
```

Windows PowerShell 下可使用：

```powershell
cd android
.\gradlew.bat assembleDebug
```

## Android 安装包

Debug APK 输出位置：

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

## 当前验证状态

- `npm run lint` 通过
- `npx tsc -b --pretty false` 通过
- `npm test -- --runInBand` 通过
- `npm run build` 通过
- `npx cap sync android` 通过
- `android/gradlew.bat assembleDebug` 通过
- 已在 Android 模拟器中安装并验证开启模拟定位

## 注意事项

- Android 模拟定位必须依赖系统开发者选项授权。
- 当前版本的模拟定位由应用进程持续写入，适合前台或应用仍存活时使用。
- 地点搜索使用公开地理编码服务，网络不可用或服务限流时可以改用经纬度输入。
