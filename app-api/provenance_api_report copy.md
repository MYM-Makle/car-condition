# 远程车控接口来源对照表

来源优先级：**引力域官方 APK > 第三方 APK > GitHub 仓库**。路径保留在官方 APK 中命中、第三方 APK 中命中、仓库清单中出现的交集与补集。

- 主题接口总数：**103**
- 引力域官方 APK 命中：**90**
- 第三方 APK 命中：**63**
- GitHub 仓库出现：**91**
- 三方同时出现：**51**

## 标记说明

- `✓`：该来源中有接口路径或调用点证据。
- `—`：该来源本次静态资料中未命中。
- 参数优先看引力域官方 APK；第三方和仓库用于补充或校对。

## 接口来源表

| 分类 | 方法 | 路径 | 引力域官方 APK | 第三方 APK | GitHub 仓库 | 参数优先来源 |
|---|---|---|---|---|---|---|
| 用车报告与轨迹 | `GET` | `/app2/api/car-report/car-energy-trend` | ✓ | — | ✓ | 引力域 |
| 用车报告与轨迹 | `GET` | `/app2/api/car-report/car-report-day` | ✓ | — | ✓ | 引力域 |
| 用车报告与轨迹 | `GET` | `/app2/api/car-report/car-report-month` | ✓ | — | ✓ | 引力域 |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/car-report/get-status` | ✓ | — | ✓ | 引力域 |
| 用车报告与轨迹 | `GET` | `/app2/api/car-report/getCarUseReportMonth` | ✓ | — | ✓ | 引力域 |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/car-report/mileage-rank-like` | ✓ | — | ✓ | 引力域 |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/car-report/mileage-rank-list` | ✓ | — | ✓ | 引力域 |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/car-report/mileage-rank-my` | ✓ | — | ✓ | 引力域 |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/trajectory/delete` | ✓ | — | ✓ | 引力域 |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/trajectory/detail` | ✓ | — | ✓ | 引力域 |
| 用车报告与轨迹 | `GET` | `/app2/api/trajectory/drive-experience` | ✓ | — | ✓ | 引力域 |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/trajectory/enable` | ✓ | — | ✓ | 引力域 |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/trajectory/list` | ✓ | — | ✓ | 引力域 |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/trajectory/range-by-date` | ✓ | — | ✓ | 引力域 |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/trajectory/status` | ✓ | — | ✓ | 引力域 |
| 蓝牙钥匙 | `POST` | `/app2/api/bluetooth/auth_code` | ✓ | ✓ | ✓ | 引力域 |
| 蓝牙钥匙 | `GET,POST` | `/app2/api/bluetooth/check_code` | ✓ | ✓ | ✓ | 引力域 |
| 蓝牙钥匙 | `POST` | `/app2/api/rear-bluetooth/bind-bluetooth-key` | ✓ | ✓ | ✓ | 引力域 |
| 蓝牙钥匙 | `GET,POST` | `/app2/api/rear-bluetooth/get-bind-status` | — | ✓ | — | 第三方 |
| 蓝牙钥匙 | `?,POST` | `/appService/btKey/bindCar` | ✓ | — | ✓ | 引力域 |
| 蓝牙钥匙 | `?,POST` | `/appService/btKey/getCheckCode` | ✓ | — | ✓ | 引力域 |
| 蓝牙钥匙 | `?,POST` | `/appService/btKey/getSN` | ✓ | — | ✓ | 引力域 |
| 蓝牙钥匙 | `?,POST` | `/appService/btKey/syncUser` | ✓ | — | ✓ | 引力域 |
| 认证与会话 | `GET,POST` | `/api/user/login` | ✓ | ✓ | ✓ | 引力域 |
| 认证与会话 | `GET,POST` | `/app2/api/oauth2login/token/stageOne` | ✓ | — | ✓ | 引力域 |
| 认证与会话 | `GET,POST` | `/app2/api/security/key` | ✓ | ✓ | ✓ | 引力域 |
| 认证与会话 | `GET,POST` | `/app2/api/user/login/code` | ✓ | — | ✓ | 引力域 |
| 认证与会话 | `GET,POST` | `/appserver/api/sms/createMsgVerifyCode` | — | ✓ | — | 第三方 |
| 认证与会话 | `GET,POST` | `/appserver/api/sms/getImageCode` | ✓ | ✓ | ✓ | 引力域 |
| 认证与会话 | `GET,POST` | `/appserver/api/sms/sendVerifyCodeTemp` | — | ✓ | — | 第三方 |
| 认证与会话 | `POST` | `/appserver/api/sms/sendVerifyCodeWithImage` | ✓ | ✓ | ✓ | 引力域 |
| 认证与会话 | `GET,POST` | `/appserver/api/user/checkPhone` | ✓ | ✓ | ✓ | 引力域 |
| 认证与会话 | `?,POST` | `/appserver/api/user/getUserInfoByToken` | ✓ | — | ✓ | 引力域 |
| 认证与会话 | `?,GET,POST` | `/cac/api/v1/oauth2/refresh_token` | ✓ | ✓ | ✓ | 引力域 |
| 车况与位置 | `GET,POST` | `/app-apigw/vot-api-server/api/product/getProtocolTypeByCarId` | ✓ | — | ✓ | 引力域 |
| 车况与位置 | `GET,POST` | `/app-apigw/vot-connect-conf-center/api/device/appGetCarConfFunc` | ✓ | — | ✓ | 引力域 |
| 车况与位置 | `GET,POST` | `/app-apigw/vot-vrtm-car-condition/api/car/condition/latest/get` | ✓ | — | ✓ | 引力域 |
| 车况与位置 | `GET,POST` | `/app2/api/car/data` | ✓ | ✓ | ✓ | 引力域 |
| 车况与位置 | `GET,POST` | `/app2/api/car/location` | ✓ | ✓ | ✓ | 引力域 |
| 车况与位置 | `GET,POST` | `/appserver/api/cardata/getAllCarPreSettingOptions` | ✓ | ✓ | ✓ | 引力域 |
| 车况与位置 | `GET,POST` | `/appserver/api/cardata/getCarLocation` | ✓ | ✓ | ✓ | 引力域 |
| 车况与位置 | `POST` | `/appserver/api/cardata/getRankPercentByMileage` | ✓ | ✓ | ✓ | 引力域 |
| 车况与位置 | `GET,POST` | `/appserver/api/cardata/historyTrackByPagger` | — | ✓ | — | 第三方 |
| 车况与位置 | `GET,POST` | `/appserver/api/cardata/historyTrackDetail` | ✓ | ✓ | ✓ | 引力域 |
| 车况与位置 | `GET,POST` | `/appserver/api/cardata/historyTrackFromDayTableByDate` | — | ✓ | — | 第三方 |
| 车况与位置 | `POST` | `/appserver/api/cardata/setAllCarPreSettingOptions` | ✓ | — | ✓ | 引力域 |
| 车辆与权限 | `GET,POST` | `/app2/api/car/detail` | ✓ | ✓ | ✓ | 引力域 |
| 车辆与权限 | `GET,POST` | `/app2/api/car/func` | ✓ | ✓ | ✓ | 引力域 |
| 车辆与权限 | `GET,POST` | `/app2/api/car/func-pay` | — | ✓ | — | 第三方 |
| 车辆与权限 | `GET,POST` | `/app2/api/car/perms` | ✓ | ✓ | ✓ | 引力域 |
| 车辆与权限 | `GET,POST` | `/app2/api/user/cars` | ✓ | ✓ | ✓ | 引力域 |
| 车辆与权限 | `GET,POST` | `/app2/api/v2/car/authCar` | ✓ | — | ✓ | 引力域 |
| 车辆与权限 | `GET,POST` | `/app2/api/v2/car/delete-history-by-id` | ✓ | — | ✓ | 引力域 |
| 车辆与权限 | `GET,POST` | `/app2/api/v2/car/detail` | — | ✓ | — | 第三方 |
| 车辆与权限 | `GET,POST` | `/app2/api/v2/car/getSharerInfo` | ✓ | — | ✓ | 引力域 |
| 车辆与权限 | `GET,POST` | `/app2/api/v2/car/perms` | ✓ | — | ✓ | 引力域 |
| 车辆与权限 | `GET,POST` | `/app2/api/v2/car/users` | ✓ | — | ✓ | 引力域 |
| 车辆与权限 | `GET,POST` | `/app2/api/v2/car/users-history` | ✓ | — | ✓ | 引力域 |
| 车辆与权限 | `GET,POST` | `/app2/api/v3/car/auth-car` | ✓ | — | ✓ | 引力域 |
| 车辆与权限 | `GET,POST` | `/app2/api/v3/user/cars-by-brand-codes` | ✓ | — | ✓ | 引力域 |
| 车辆与权限 | `GET` | `/app2/api/v3/user/cars-by-brand-codes-paged` | — | — | ✓ | 仓库 |
| 车辆健康 | `GET,POST` | `/app2/api/device/check` | ✓ | ✓ | ✓ | 引力域 |
| 车辆健康 | `GET,POST` | `/appserver/api/carcheck/getAllCheckItem` | ✓ | ✓ | ✓ | 引力域 |
| 车辆健康 | `GET,POST` | `/appserver/api/carcheck/getCheckResult` | ✓ | — | ✓ | 引力域 |
| 车辆健康 | `GET,POST` | `/dg/app/api/check/details` | ✓ | ✓ | ✓ | 引力域 |
| 车辆健康 | `GET,POST` | `/dg/app/api/check/list` | ✓ | ✓ | ✓ | 引力域 |
| 车辆健康 | `GET,POST` | `/dg/app/api/check/pressure-health` | ✓ | ✓ | ✓ | 引力域 |
| 车辆健康 | `GET,POST` | `/dg/app/api/check/result` | ✓ | ✓ | ✓ | 引力域 |
| 远程媒体 | `GET,POST` | `/app2/api/file/clear-take-photo` | ✓ | — | ✓ | 引力域 |
| 远程媒体 | `GET,POST` | `/app2/api/file/cloud` | ✓ | ✓ | ✓ | 引力域 |
| 远程媒体 | `GET,POST` | `/app2/api/file/delete` | ✓ | ✓ | ✓ | 引力域 |
| 远程媒体 | `GET,POST` | `/app2/api/file/download` | ✓ | ✓ | ✓ | 引力域 |
| 远程媒体 | `GET,POST` | `/app2/api/file/get-upload-url` | ✓ | ✓ | ✓ | 引力域 |
| 远程媒体 | `GET,POST` | `/app2/api/file/info` | ✓ | ✓ | ✓ | 引力域 |
| 远程媒体 | `GET,POST` | `/app2/api/file/number` | — | ✓ | — | 第三方 |
| 远程媒体 | `GET,POST` | `/app2/api/file/register` | ✓ | ✓ | ✓ | 引力域 |
| 远程媒体 | `GET,POST` | `/appserver/api/file/deleteByUserIdAndCarId` | ✓ | ✓ | ✓ | 引力域 |
| 远程媒体 | `GET,POST` | `/appserver/api/file/getMediaFilesByTaskId` | ✓ | ✓ | ✓ | 引力域 |
| 远程媒体 | `GET,POST` | `/appserver/api/file/getMediaFilesByUserIdAndCarId` | ✓ | ✓ | ✓ | 引力域 |
| 远程媒体 | `GET,POST` | `/appserver/api/file/removeFileByRecordIds` | ✓ | ✓ | ✓ | 引力域 |
| 远程控制与回执 | `POST` | `/api/car/control` | ✓ | ✓ | ✓ | 引力域 |
| 远程控制与回执 | `POST` | `/api/car/controlAuth` | ✓ | ✓ | ✓ | 引力域 |
| 远程控制与回执 | `POST` | `/api/car/getControlInfo` | ✓ | ✓ | ✓ | 引力域 |
| 远程控制与回执 | `POST` | `/api/car/getControlInfoByTaskId` | ✓ | ✓ | ✓ | 引力域 |
| 远程控制与回执 | `POST` | `/api/car/getControlStatus` | ✓ | ✓ | ✓ | 引力域 |
| 远程控制与回执 | `POST` | `/api/car/getRemainWakeupTimes` | ✓ | ✓ | ✓ | 引力域 |
| 远程控制与回执 | `POST` | `/api/car/wakeupTu` | ✓ | ✓ | ✓ | 引力域 |
| 远程控制与回执 | `GET,POST` | `/app2/api/control/air-tasks` | — | ✓ | — | 第三方 |
| 远程控制与回执 | `POST` | `/app2/api/control/auth` | ✓ | ✓ | ✓ | 引力域 |
| 远程控制与回执 | `GET,POST` | `/app2/api/control/battery-heating-tasks` | — | ✓ | — | 第三方 |
| 远程控制与回执 | `POST` | `/app2/api/control/change-pin` | ✓ | ✓ | ✓ | 引力域 |
| 远程控制与回执 | `GET,POST` | `/app2/api/control/charge-tasks` | — | ✓ | — | 第三方 |
| 远程控制与回执 | `GET,POST` | `/app2/api/control/check-pin` | ✓ | ✓ | ✓ | 引力域 |
| 远程控制与回执 | `GET,POST` | `/app2/api/control/createPinVerifyCode` | ✓ | ✓ | ✓ | 引力域 |
| 远程控制与回执 | `POST` | `/app2/api/control/execute` | ✓ | ✓ | ✓ | 引力域 |
| 远程控制与回执 | `GET,POST` | `/app2/api/control/reset-pin` | ✓ | ✓ | ✓ | 引力域 |
| 远程控制与回执 | `GET,POST` | `/app2/api/control/set-pin` | ✓ | ✓ | ✓ | 引力域 |
| 远程控制与回执 | `GET,POST` | `/app2/api/control/ultraVioletStatus` | — | ✓ | — | 第三方 |
| 远程控制与回执 | `GET,POST` | `/app2/api/v2/control/preset` | ✓ | ✓ | ✓ | 引力域 |
| 远程控制与回执 | `GET,POST` | `/app2/api/v2/control/wifi-setting` | ✓ | ✓ | ✓ | 引力域 |
| 远程控制与回执 | `GET,POST` | `/app2/api/v3/control/change-pin` | ✓ | — | ✓ | 引力域 |
| 远程控制与回执 | `GET,POST` | `/app2/api/v5/control/get-pin-expiration` | ✓ | — | ✓ | 引力域 |
| 远程控制与回执 | `GET,POST` | `/app2/api/v5/control/set-pin-expiration` | ✓ | — | ✓ | 引力域 |

## 每个来源的证据路径

### `/app2/api/car-report/car-energy-trend`
- **引力域官方 APK**：方法 `GET`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReport/assets/index-legacy-BxtPRW83.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReportV2/assets/tools-legacy-EKmGwGC-.js`
- **GitHub 仓库**：方法 `GET`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/car-report/car-report-day`
- **引力域官方 APK**：方法 `GET`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReport/assets/index-legacy-BxtPRW83.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReportV2/assets/tools-legacy-EKmGwGC-.js`
- **GitHub 仓库**：方法 `GET`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/car-report/car-report-month`
- **引力域官方 APK**：方法 `GET`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReport/assets/index-legacy-BxtPRW83.js`
- **GitHub 仓库**：方法 `GET`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/car-report/get-status`
- **引力域官方 APK**：方法 `GET,POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReport/assets/index-legacy-BxtPRW83.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReportV2/assets/tools-legacy-EKmGwGC-.js`
- **GitHub 仓库**：方法 `GET`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/car-report/getCarUseReportMonth`
- **引力域官方 APK**：方法 `GET`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReportV2/assets/tools-legacy-EKmGwGC-.js`
- **GitHub 仓库**：方法 `GET`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/car-report/mileage-rank-like`
- **引力域官方 APK**：方法 `GET,POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReportV2/assets/tools-legacy-EKmGwGC-.js`
- **GitHub 仓库**：方法 `GET`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/car-report/mileage-rank-list`
- **引力域官方 APK**：方法 `GET,POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReportV2/assets/tools-legacy-EKmGwGC-.js`
- **GitHub 仓库**：方法 `GET`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/car-report/mileage-rank-my`
- **引力域官方 APK**：方法 `GET,POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReportV2/assets/tools-legacy-EKmGwGC-.js`
- **GitHub 仓库**：方法 `GET`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/trajectory/delete`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, coordType, enable, endDate, endTime, id, protocolCode, sourceName, startDate, startTime`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-fa9667cd.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-legacy-8250f88c.js`
- **GitHub 仓库**：方法 `GET`；参数 `carId, endDate, id, protocolCode, sourceName, startDate`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/trajectory/detail`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, coordType, enKeyId, enable, endDate, endTime, id, mobile, password, phone, protocolCode, refreshToken, sourceName, startDate, startTime`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-fa9667cd.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-legacy-8250f88c.js`
- **GitHub 仓库**：方法 `GET`；参数 `carId, coordType, endTime, id, startTime`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/trajectory/drive-experience`
- **引力域官方 APK**：方法 `GET`；参数 `await, carId, yield`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-fa9667cd.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-legacy-8250f88c.js`
- **GitHub 仓库**：方法 `GET`；参数 `carId`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/trajectory/enable`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, coordType, enKeyId, enable, endDate, endTime, id, mobile, password, phone, protocolCode, refreshToken, sourceName, startDate, startTime`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-fa9667cd.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-legacy-8250f88c.js`
- **GitHub 仓库**：方法 `GET`；参数 `carId, coordType, id`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/trajectory/list`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, coordType, enKeyId, enable, endDate, endTime, id, password, phone, protocolCode, refreshToken, sourceName, startDate, startTime`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-fa9667cd.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-legacy-8250f88c.js`
- **GitHub 仓库**：方法 `GET`；参数 `carId, coordType, endDate, endTime, id, startDate, startTime`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/trajectory/range-by-date`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, coordType, enKeyId, enable, endDate, endTime, id, password, phone, protocolCode, refreshToken, sourceName, startDate, startTime`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-fa9667cd.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-legacy-8250f88c.js`
- **GitHub 仓库**：方法 `GET`；参数 `carId, endDate, endTime, id, startDate, startTime`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/trajectory/status`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, coordType, enKeyId, enable, endDate, endTime, id, mobile, password, phone, protocolCode, refreshToken, sourceName, startDate, startTime`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-fa9667cd.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-legacy-8250f88c.js`
- **GitHub 仓库**：方法 `POST`；参数 `carId, enKeyId, password, phone, refreshToken`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/bluetooth/auth_code`
- **引力域官方 APK**：方法 `POST`；参数 `carId, token`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `POST`；参数 `carId, token`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/bluetooth/check_code`
- **引力域官方 APK**：方法 `POST`；参数 `carId, token`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `carId, loginName, token`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/rear-bluetooth/bind-bluetooth-key`
- **引力域官方 APK**：方法 `POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `POST`；参数 `—`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/rear-bluetooth/get-bind-status`
- **第三方 APK**：方法 `GET,POST`；参数 `carId, noNeedLoading, noNeedToast, pubCode, token, vcs-app-id`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/main.js`
### `/appService/btKey/bindCar`
- **引力域官方 APK**：方法 `?`；参数 `—`；证据 `yinli_3.0.1_official!assets/DevApp/static/js/app.20dbd9b1.js; yinli_3.0.1_official!assets/DevApp/static/js/app.29a5a50f.js; yinli_3.0.1_official!assets/DevApp/static/js/app.c047965a.js; yinli_3.0.1_official!assets/DevApp/static/js/app.eabe3415.js`
- **GitHub 仓库**：方法 `?,POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/appService/btKey/getCheckCode`
- **引力域官方 APK**：方法 `?`；参数 `—`；证据 `yinli_3.0.1_official!assets/DevApp/static/js/app.20dbd9b1.js; yinli_3.0.1_official!assets/DevApp/static/js/app.29a5a50f.js; yinli_3.0.1_official!assets/DevApp/static/js/app.c047965a.js; yinli_3.0.1_official!assets/DevApp/static/js/app.eabe3415.js`
- **GitHub 仓库**：方法 `?,POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/appService/btKey/getSN`
- **引力域官方 APK**：方法 `?`；参数 `—`；证据 `yinli_3.0.1_official!assets/DevApp/static/js/app.20dbd9b1.js; yinli_3.0.1_official!assets/DevApp/static/js/app.29a5a50f.js; yinli_3.0.1_official!assets/DevApp/static/js/app.c047965a.js; yinli_3.0.1_official!assets/DevApp/static/js/app.eabe3415.js`
- **GitHub 仓库**：方法 `?,POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/appService/btKey/syncUser`
- **引力域官方 APK**：方法 `?`；参数 `—`；证据 `yinli_3.0.1_official!assets/DevApp/static/js/app.20dbd9b1.js; yinli_3.0.1_official!assets/DevApp/static/js/app.29a5a50f.js; yinli_3.0.1_official!assets/DevApp/static/js/app.c047965a.js; yinli_3.0.1_official!assets/DevApp/static/js/app.eabe3415.js`
- **GitHub 仓库**：方法 `?,POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/api/user/login`
- **引力域官方 APK**：方法 `GET,POST`；参数 `J_, Q_, brandCode, brandCodes, carId, checkCode, clonedRuleSet-10, coordType, enKeyId, enable, endDate, endTime, id, lang, lb, mobile, password, phone, refreshToken, ruleSet, startDate, startTime, type, unpluginName`；证据 `yinli_3.0.1_official!assets/dist/js/31.e11c27be546a49ca61ee.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js`
- **第三方 APK**：方法 `POST`；参数 `authCode, checkCode, mobile, password, phone, refreshToken`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/articleCollect.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/articleSearch.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/commentPage.js`
- **GitHub 仓库**：方法 `POST`；参数 `checkCode, mobile, password, phone, refreshToken`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/oauth2login/token/stageOne`
- **引力域官方 APK**：方法 `GET,POST`；参数 `J_, Q_, brandCode, brandCodes, carId, coordType, enKeyId, enable, endDate, endTime, id, lb, mobile, password, phone, protocolCode, refreshToken, sourceName, startDate, startTime, type`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScenePro/assets/index-02c436ef.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScenePro/assets/index-056e61c4.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScenePro/assets/index-58a690c3.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScenePro/assets/index-a091b5e4.js`
- **GitHub 仓库**：方法 `POST`；参数 `enKeyId, mobile, password, phone, refreshToken`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/security/key`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, pin, usage`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `carId`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `GET,POST`；参数 `carId, pin`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/user/login/code`
- **引力域官方 APK**：方法 `GET,POST`；参数 `J_, Q_, brandCode, brandCodes, carId, coordType, enKeyId, enable, endDate, endTime, id, lb, mobile, password, phone, refreshToken, startDate, startTime, type`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScenePro/assets/index-02c436ef.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScenePro/assets/index-056e61c4.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScenePro/assets/index-58a690c3.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScenePro/assets/index-a091b5e4.js`
- **GitHub 仓库**：方法 `POST`；参数 `mobile`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/appserver/api/sms/createMsgVerifyCode`
- **第三方 APK**：方法 `GET,POST`；参数 `authType, carId, effectiveTime, expirationTime, goodsId, limit, limitCounts, page, pin, point, productId, sharePhone, token, vin`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/main.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js`
### `/appserver/api/sms/getImageCode`
- **引力域官方 APK**：方法 `GET,POST`；参数 `loginName`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `authCode, authcode, carId, goodsId, imgPath, loginName, mobile, orderId, password, token, username`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/main.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/carInfo.js`
- **GitHub 仓库**：方法 `POST`；参数 `ErrorAutoProjectile`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/appserver/api/sms/sendVerifyCodeTemp`
- **第三方 APK**：方法 `GET,POST`；参数 `authType, carId, effectiveTime, expirationTime, goodsId, limit, limitCounts, page, pin, point, productId, sharePhone, token, vin`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/main.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js`
### `/appserver/api/sms/sendVerifyCodeWithImage`
- **引力域官方 APK**：方法 `POST`；参数 `appCode, checkNum, imageCode, imageId, mobile, newPhoneNum, password, token, usage`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `POST`；参数 `authCode, authcode, checkNum, imageCode, imageId, imgPath, mobile, newPhoneNum, password, qrcodeId, token, usage, username`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `ErrorAutoProjectile, imageCode, imageId, mobile, usage`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/appserver/api/user/checkPhone`
- **引力域官方 APK**：方法 `POST`；参数 `authCode, mobile`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `authCode, authcode, imgPath, loginName, mobile, password, username`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/main.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `loading, mobile, toast`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/appserver/api/user/getUserInfoByToken`
- **引力域官方 APK**：方法 `?`；参数 `carId, isNev, orderNo, token`；证据 `yinli_3.0.1_official!assets/DevApp/static/js/app.20dbd9b1.js; yinli_3.0.1_official!assets/DevApp/static/js/app.29a5a50f.js; yinli_3.0.1_official!assets/DevApp/static/js/app.c047965a.js; yinli_3.0.1_official!assets/DevApp/static/js/app.eabe3415.js`
- **GitHub 仓库**：方法 `?,POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/cac/api/v1/oauth2/refresh_token`
- **引力域官方 APK**：方法 `?,GET,POST`；参数 `client_id, refresh_token, window`；证据 `yinli_3.0.1_official!assets/DevApp/static/js/app.20dbd9b1.js; yinli_3.0.1_official!assets/DevApp/static/js/app.29a5a50f.js; yinli_3.0.1_official!assets/DevApp/static/js/app.c047965a.js; yinli_3.0.1_official!assets/DevApp/static/js/app.eabe3415.js`
- **第三方 APK**：方法 `GET,POST`；参数 `client_id, refresh_token`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `?,GET,POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app-apigw/vot-api-server/api/product/getProtocolTypeByCarId`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, keys, protocolType, query, type`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app-apigw/vot-connect-conf-center/api/device/appGetCarConfFunc`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, id, keys, pin, query, type`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `carId, keys`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app-apigw/vot-vrtm-car-condition/api/car/condition/latest/get`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, keys, protocolType, query, type`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.oneButtonStartCreate/assets/js/main.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.sentinelMode/assets/index-legacy-Wd1wOAmD.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.sentinelModeV2/assets/index-legacy-BPOZoxHS.js`
- **GitHub 仓库**：方法 `GET`；参数 `carId, keys, query, type`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/car/data`
- **引力域官方 APK**：方法 `GET,POST`；参数 `authCode, carId, keys, lang, mobile, password, protocolType, query, type`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `access_token, authCode, carId, checkNum, city, faceCallback, fingerCallback, mobile, newPassword, newPhoneNum, password, phone, pin, pinCallback, timestamp, tuid, type`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `GET,POST`；参数 `carId, keys, query, type`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/car/location`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, mapType`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `actionType, carId, mapType`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `GET`；参数 `ErrorAutoProjectile, carId, loading, mapType, toast`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/appserver/api/cardata/getAllCarPreSettingOptions`
- **引力域官方 APK**：方法 `POST`；参数 `carId, token`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `carId, loginName, token`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `carId`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/appserver/api/cardata/getCarLocation`
- **引力域官方 APK**：方法 `GET,POST`；参数 `actionType, carId, getCarId, mapType`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `actionType, carId, deviceType, mapType, vin`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `ErrorAutoProjectile, carId, loading, mapType, toast`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/appserver/api/cardata/getRankPercentByMileage`
- **引力域官方 APK**：方法 `POST`；参数 `authcode, carId, carid, cityid, histroyDate, mileage, routerPermittion`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `POST`；参数 `authcode, carId, carid, cityid, enginenumber, framenumber, histroyDate, mileage, platenum, routerPermittion`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `ErrorAutoProjectile, histroyDate, mileage`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/appserver/api/cardata/historyTrackByPagger`
- **第三方 APK**：方法 `GET,POST`；参数 `carId, endDate, pageIndex, pageSize, startDate, window`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
### `/appserver/api/cardata/historyTrackDetail`
- **引力域官方 APK**：方法 `GET,POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `carId, checkId, endDate, id, pageIndex, pageSize, startDate`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/appserver/api/cardata/historyTrackFromDayTableByDate`
- **第三方 APK**：方法 `GET,POST`；参数 `carId, endDate, id, pageIndex, pageSize, startDate`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/main.js`
### `/appserver/api/cardata/setAllCarPreSettingOptions`
- **引力域官方 APK**：方法 `POST`；参数 `token`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/car/detail`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `carId, deviceType, taskId, tuid, vin`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `GET`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/car/func`
- **引力域官方 APK**：方法 `GET`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `—`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `GET`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/car/func-pay`
- **第三方 APK**：方法 `GET,POST`；参数 `actionType, carId, checkId, infoTrackIds, limit, page`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/main.js`
### `/app2/api/car/perms`
- **引力域官方 APK**：方法 `GET,POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `—`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `GET`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/user/cars`
- **引力域官方 APK**：方法 `GET,POST`；参数 `brandCodes, type`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `actionType, carId`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/v2/car/authCar`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, getTlvControl, protocolType, sharePermId, sharedPermId`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js`
- **GitHub 仓库**：方法 `GET,POST`；参数 `carId`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/v2/car/delete-history-by-id`
- **引力域官方 APK**：方法 `GET,POST`；参数 `all, carId, getTlvControl, sharePermId, sharedPermId, type`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js`
- **GitHub 仓库**：方法 `GET`；参数 `carId, sharePermId`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/v2/car/detail`
- **第三方 APK**：方法 `GET,POST`；参数 `carId, clearTimeout, setTimeout`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
### `/app2/api/v2/car/getSharerInfo`
- **引力域官方 APK**：方法 `GET,POST`；参数 `all, carId, getTlvControl, sharePermId, sharedPermId`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js`
- **GitHub 仓库**：方法 `GET,POST`；参数 `carId, sharedPermId`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/v2/car/perms`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, getTlvControl, sharePermId, sharedPermId`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js`
- **GitHub 仓库**：方法 `GET`；参数 `carId, sharedPermId`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/v2/car/users`
- **引力域官方 APK**：方法 `GET,POST`；参数 `all, brandCode, carId, pubCode, sharePermId, sharedPermId, type`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js`
- **GitHub 仓库**：方法 `GET`；参数 `carId, type`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/v2/car/users-history`
- **引力域官方 APK**：方法 `GET,POST`；参数 `all, carId, getTlvControl, pubCode, sharePermId, sharedPermId, type`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js`
- **GitHub 仓库**：方法 `POST`；参数 `all, carId, sharePermId, sharedPermId`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/v3/car/auth-car`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, getTlvControl, protocolType, sharedPermId`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js`
- **GitHub 仓库**：方法 `POST`；参数 `carId`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/v3/user/cars-by-brand-codes`
- **引力域官方 APK**：方法 `GET,POST`；参数 `J_, Q_, all, brandCode, brandCodes, carId, enKeyId, hm, lb, mobile, ob, password, phone, pubCode, qv, qy, rM, refreshToken, sharedPermId, type, window`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js`
- **GitHub 仓库**：方法 `GET,POST`；参数 `ErrorAutoProjectile, brandCode, brandCodes, enKeyId, loading, password, phone, refreshToken, toast`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/v3/user/cars-by-brand-codes-paged`
- **GitHub 仓库**：方法 `GET`；参数 `brandCodes`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/device/check`
- **引力域官方 APK**：方法 `GET,POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `client_id, refresh_token`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `GET`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/appserver/api/carcheck/getAllCheckItem`
- **引力域官方 APK**：方法 `POST`；参数 `carId, newPassword, password`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `authCode, carId, newPassword, password, phone`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `ErrorAutoProjectile, carId, loading`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/appserver/api/carcheck/getCheckResult`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `carId, loading`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/dg/app/api/check/details`
- **引力域官方 APK**：方法 `POST`；参数 `carId, checkId`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cartestNew/assets/index-legacy-DHx5VXod.js`
- **第三方 APK**：方法 `GET,POST`；参数 `actionType, carId, checkId, id, limit, page`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/main.js`
- **GitHub 仓库**：方法 `POST`；参数 `carId, checkId`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/dg/app/api/check/list`
- **引力域官方 APK**：方法 `POST`；参数 `carId, checkId`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cartestNew/assets/index-legacy-DHx5VXod.js`
- **第三方 APK**：方法 `GET,POST`；参数 `actionType, carId, checkId, id`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/main.js`
- **GitHub 仓库**：方法 `POST`；参数 `carId, checkId`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/dg/app/api/check/pressure-health`
- **引力域官方 APK**：方法 `GET,POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `name`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `GET`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/dg/app/api/check/result`
- **引力域官方 APK**：方法 `GET,POST`；参数 `brandCodes, carId`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `access_token, carId, city, newPassword, password, timestamp`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `carId, loading`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/file/clear-take-photo`
- **引力域官方 APK**：方法 `GET,POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.remotePhoto/assets/index-legacy--FlHoTc0.js`
- **GitHub 仓库**：方法 `GET`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/file/cloud`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cloudCar/assets/index-legacy-CHqVptCA.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.remotePhoto/assets/index-legacy--FlHoTc0.js`
- **第三方 APK**：方法 `GET,POST`；参数 `—`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `GET,POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/file/delete`
- **引力域官方 APK**：方法 `GET,POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cloudCar/assets/index-legacy-CHqVptCA.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.remotePhoto/assets/index-legacy--FlHoTc0.js`
- **第三方 APK**：方法 `GET,POST`；参数 `thi`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `GET,POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/file/download`
- **引力域官方 APK**：方法 `GET,POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cloudCar/assets/index-legacy-CHqVptCA.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `this`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `GET,POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/file/get-upload-url`
- **引力域官方 APK**：方法 `GET,POST`；参数 `istoken, token`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/carInfo~liveAuth.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/signature.js`
- **第三方 APK**：方法 `GET,POST`；参数 `this, token`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/carInfo.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/carList.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/carIndex.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/carInfo.js`
- **GitHub 仓库**：方法 `GET`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/file/info`
- **引力域官方 APK**：方法 `GET,POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cloudCar/assets/index-legacy-CHqVptCA.js`
- **第三方 APK**：方法 `GET,POST`；参数 `—`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `GET`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/file/number`
- **第三方 APK**：方法 `GET,POST`；参数 `this`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
### `/app2/api/file/register`
- **引力域官方 APK**：方法 `GET,POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cloudCar/assets/index-legacy-CHqVptCA.js`
- **第三方 APK**：方法 `GET,POST`；参数 `this`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/appserver/api/file/deleteByUserIdAndCarId`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.remotePhoto/assets/index-legacy--FlHoTc0.js`
- **第三方 APK**：方法 `GET,POST`；参数 `—`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/appserver/api/file/getMediaFilesByTaskId`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `access_token, activityId, carId, city, timestamp`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/appserver/api/file/getMediaFilesByUserIdAndCarId`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `access_token, activityId, carId, city, timestamp`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/appserver/api/file/removeFileByRecordIds`
- **引力域官方 APK**：方法 `GET,POST`；参数 `access_token, carId, city, timestamp`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `access_token, city, timestamp`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/api/car/control`
- **引力域官方 APK**：方法 `POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `POST`；参数 `authCode, carId, checkNum, mobile, newPassword, newPhoneNum, password, phone, pin, tuid, type`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/articleCollect.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/articleSearch.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/commentPage.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/discoveryDetail.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/api/car/controlAuth`
- **引力域官方 APK**：方法 `POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `POST`；参数 `carId`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/carInfo.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/carList.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/api/car/getControlInfo`
- **引力域官方 APK**：方法 `POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `POST`；参数 `authCode, carId, checkNum, mobile, newPassword, newPhoneNum, password, phone, pin, tuid, type`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/articleCollect.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/articleSearch.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/commentPage.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/api/car/getControlInfoByTaskId`
- **引力域官方 APK**：方法 `POST`；参数 `checkNum, newPhoneNum, password`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `POST`；参数 `authCode, carId, checkNum, mobile, newPassword, newPhoneNum, password, phone, pin, tuid, type`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/articleCollect.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/articleSearch.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/commentPage.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/api/car/getControlStatus`
- **引力域官方 APK**：方法 `POST`；参数 `authCode, mobile, password`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `POST`；参数 `authCode, carId, checkNum, mobile, newPhoneNum, password, phone, tuid`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/articleCollect.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/articleSearch.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/commentPage.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/discoveryDetail.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/api/car/getRemainWakeupTimes`
- **引力域官方 APK**：方法 `POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `POST`；参数 `client_id, client_secret, grant_type`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/api/car/wakeupTu`
- **引力域官方 APK**：方法 `POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `POST`；参数 `—`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/control/air-tasks`
- **第三方 APK**：方法 `GET,POST`；参数 `—`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
### `/app2/api/control/auth`
- **引力域官方 APK**：方法 `POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `POST`；参数 `—`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/control/battery-heating-tasks`
- **第三方 APK**：方法 `GET,POST`；参数 `faceCallback, fingerCallback, pinCallback`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
### `/app2/api/control/change-pin`
- **引力域官方 APK**：方法 `POST`；参数 `authCode, carId, newPassword, newPin, password, pin`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `POST`；参数 `Symbol, authCode, carId, newPassword, newPin, password, pin, type`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `authCode, carId, newPin, pin`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/control/charge-tasks`
- **第三方 APK**：方法 `GET,POST`；参数 `faceCallback, fingerCallback, pinCallback`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
### `/app2/api/control/check-pin`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, pin, usage`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `name, tid`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `carId, pin, usage`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/control/createPinVerifyCode`
- **引力域官方 APK**：方法 `GET,POST`；参数 `name`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `name, tid`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/control/execute`
- **引力域官方 APK**：方法 `POST`；参数 `—`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `POST`；参数 `authCode, carId, checkNum, mobile, newPhoneNum, password, phone, tuid`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/control/reset-pin`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, mobile, pin, usage`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `name, tid`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/control/set-pin`
- **引力域官方 APK**：方法 `GET,POST`；参数 `authCode, carId, mobile, newPassword, newPin, password, pin, type, usage`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js`
- **第三方 APK**：方法 `POST`；参数 `authCode, carId, newPassword, newPin, password, phone, pin, tuid, type`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `authCode, carId, pin, usage`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/control/ultraVioletStatus`
- **第三方 APK**：方法 `GET,POST`；参数 `—`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
### `/app2/api/v2/control/preset`
- **引力域官方 APK**：方法 `POST`；参数 `loginName, token`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `carId, loginName, mobile, token`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/v2/control/wifi-setting`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, insuranceCompany, insurancePhone`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScene/assets/js/app.js; yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js`
- **第三方 APK**：方法 `GET,POST`；参数 `authCode, carId, cerCode, cerType, insuranceCompany, insurancePhone, maintenanceId, pageIndex, pageSize, status, userPhone`；证据 `third_party_base/origin.apk!assets/app.zip!cn.com.incall.discovery/discovery_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.myinfo/myinfo_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.uenjoy/uenjoy_static/js/app.js; third_party_base/origin.apk!assets/app.zip!cn.com.incall.zhixing/zhixing_static/js/app.js`
- **GitHub 仓库**：方法 `GET`；参数 `carId, toast`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/v3/control/change-pin`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, mobile, pin, usage`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js`
- **GitHub 仓库**：方法 `POST`；参数 `usage`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/v5/control/get-pin-expiration`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, cmdType, mobile, usage, userToken, vin`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js`
- **GitHub 仓库**：方法 `POST`；参数 `—`；证据 `GitHub api_catalog.json / api_inventory.json`
### `/app2/api/v5/control/set-pin-expiration`
- **引力域官方 APK**：方法 `GET,POST`；参数 `carId, cmdType, mobile, usage, userToken, vin`；证据 `yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js`
- **GitHub 仓库**：方法 `GET`；参数 `carId`；证据 `GitHub api_catalog.json / api_inventory.json`

## 官方空调补充

官方引力域 APK 里检出空调能力配置和备车计划链路，空调不是第三方独有的 `control/air-tasks`。

| 能力 | 引力域官方 APK | 第三方 APK | GitHub 仓库 |
|---|---|---|---|
| 空调能力配置 `#airBtn/#purificationBtn/#airGradeBtn/#bookAirBtn` | ✓ | — | — |
| `OpenAir` + `temperature/airModel/windPower` | ✓ | — | — |
| `/app2/api/smart-trip/create`、`update/{tripId}`、`execute/{tripId}` | ✓ | 交叉包有同族计划调用 | ✓ |
| `/app2/api/smart-trip/execute/status` | ✓ | 交叉包有同族计划调用 | ✓ |
| `/app-apigw/orchestrate/api/smart-trip/vehicle/v1.0/create` | ✓ | — | — |
| `airConditioning={acControl, airTemperature, airWind}` | ✓ | — | — |
| `/app2/api/control/air-tasks` | — | ✓ | — |
| `/app2/api/control/battery-heating-tasks` | — | ✓ | — |

官方空调 payload 的源码转换：

```text
cmd=OpenAir
temperature=26
airModel=1
windPower=1

→ airConditioning:
  acControl=1
  airTemperature=temperature*10
  airWind=Number(windPower)
```

完整空调补充见 `official_air_conditioning_reference.md`。
