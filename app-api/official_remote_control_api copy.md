# 引力域官方 APK：远程车控接口筛选表

本表以 `引力域_3.0.1_APKPure.apk` 的 `assets/zhixing`、`DevApp`、`dist` 和 Cordova 插件调用点为主源；第三方 APK 与 GitHub 资料只用于交叉核对，不覆盖官方 APK 主题。

- 官方 APK 静态候选：**396**
- 保留的远程车控相关接口：**90**
- 过滤掉的无关业务候选：**306**
- 捕获到的 Cordova bridge：**87**

## 保留范围

认证与会话、车辆与权限、车况与位置、远程控制与任务回执、蓝牙钥匙、车辆健康、用车报告与轨迹、远程媒体。

## 公共约定

- 正式网关：`https://m.iov.changan.com.cn`
- Header：`vcs-app-id: uni`、`X-VCS-User-Token: TOKEN`
- 公共参数：`token`、`deviceId`、`isNev`
- `/driverCenter/`、`/openService/`：`https://ostsp.changan.com.cn`
- 参数来自官方 APK 静态调用点；bundle 上下文可能带入少量 UI 控制字段，`raw_params` 保留原始提示，`params` 为清洗后的列表。

## 接口表

| 分类 | 方法 | 路径 | 清洗后参数 | 官方 APK 证据 |
|---|---|---|---|---|
| 用车报告与轨迹 | `GET` | `/app2/api/car-report/car-energy-trend` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReport/assets/index-legacy-BxtPRW83.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReportV2/assets/tools-legacy-EKmGwGC-.js |
| 用车报告与轨迹 | `GET` | `/app2/api/car-report/car-report-day` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReport/assets/index-legacy-BxtPRW83.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReportV2/assets/tools-legacy-EKmGwGC-.js |
| 用车报告与轨迹 | `GET` | `/app2/api/car-report/car-report-month` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReport/assets/index-legacy-BxtPRW83.js |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/car-report/get-status` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReport/assets/index-legacy-BxtPRW83.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReportV2/assets/tools-legacy-EKmGwGC-.js |
| 用车报告与轨迹 | `GET` | `/app2/api/car-report/getCarUseReportMonth` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReportV2/assets/tools-legacy-EKmGwGC-.js |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/car-report/mileage-rank-like` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReportV2/assets/tools-legacy-EKmGwGC-.js |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/car-report/mileage-rank-list` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReportV2/assets/tools-legacy-EKmGwGC-.js |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/car-report/mileage-rank-my` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carReportV2/assets/tools-legacy-EKmGwGC-.js |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/trajectory/delete` | `carId, coordType, enable, endDate, endTime, id, protocolCode, sourceName, startDate, startTime` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-fa9667cd.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-legacy-8250f88c.js |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/trajectory/detail` | `carId, coordType, enKeyId, enable, endDate, endTime, id, mobile, password, phone, protocolCode, refreshToken, sourceName, startDate, startTime` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-fa9667cd.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-legacy-8250f88c.js |
| 用车报告与轨迹 | `GET` | `/app2/api/trajectory/drive-experience` | `await, carId, yield` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-fa9667cd.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-legacy-8250f88c.js |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/trajectory/enable` | `carId, coordType, enKeyId, enable, endDate, endTime, id, mobile, password, phone, protocolCode, refreshToken, sourceName, startDate, startTime` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-fa9667cd.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-legacy-8250f88c.js |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/trajectory/list` | `carId, coordType, enKeyId, enable, endDate, endTime, id, password, phone, protocolCode, refreshToken, sourceName, startDate, startTime` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-fa9667cd.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-legacy-8250f88c.js |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/trajectory/range-by-date` | `carId, coordType, enKeyId, enable, endDate, endTime, id, password, phone, protocolCode, refreshToken, sourceName, startDate, startTime` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-fa9667cd.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-legacy-8250f88c.js |
| 用车报告与轨迹 | `GET,POST` | `/app2/api/trajectory/status` | `carId, coordType, enKeyId, enable, endDate, endTime, id, mobile, password, phone, protocolCode, refreshToken, sourceName, startDate, startTime` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-fa9667cd.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.drivingTrack/assets/index-legacy-8250f88c.js |
| 蓝牙钥匙 | `POST` | `/app2/api/bluetooth/auth_code` | `carId, token` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 蓝牙钥匙 | `POST` | `/app2/api/bluetooth/check_code` | `carId, token` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 蓝牙钥匙 | `POST` | `/app2/api/rear-bluetooth/bind-bluetooth-key` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.keDaKey/assets/js/app.js |
| 蓝牙钥匙 | `?` | `/appService/btKey/bindCar` | `—` | yinli_3.0.1_official!assets/DevApp/static/js/app.20dbd9b1.js；yinli_3.0.1_official!assets/DevApp/static/js/app.29a5a50f.js |
| 蓝牙钥匙 | `?` | `/appService/btKey/getCheckCode` | `—` | yinli_3.0.1_official!assets/DevApp/static/js/app.20dbd9b1.js；yinli_3.0.1_official!assets/DevApp/static/js/app.29a5a50f.js |
| 蓝牙钥匙 | `?` | `/appService/btKey/getSN` | `—` | yinli_3.0.1_official!assets/DevApp/static/js/app.20dbd9b1.js；yinli_3.0.1_official!assets/DevApp/static/js/app.29a5a50f.js |
| 蓝牙钥匙 | `?` | `/appService/btKey/syncUser` | `—` | yinli_3.0.1_official!assets/DevApp/static/js/app.20dbd9b1.js；yinli_3.0.1_official!assets/DevApp/static/js/app.29a5a50f.js |
| 认证与会话 | `GET,POST` | `/api/user/login` | `J_, Q_, brandCode, brandCodes, carId, checkCode, clonedRuleSet-10, coordType, enKeyId, enable, endDate, endTime, id, lang, lb, mobile, password, phone, refreshToken, ruleSet, startDate, startTime, type, unpluginName` | yinli_3.0.1_official!assets/dist/js/31.e11c27be546a49ca61ee.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js |
| 认证与会话 | `GET,POST` | `/app2/api/oauth2login/token/stageOne` | `J_, Q_, brandCode, brandCodes, carId, coordType, enKeyId, enable, endDate, endTime, id, lb, mobile, password, phone, protocolCode, refreshToken, sourceName, startDate, startTime, type` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScenePro/assets/index-02c436ef.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScenePro/assets/index-056e61c4.js |
| 认证与会话 | `GET,POST` | `/app2/api/security/key` | `carId, pin, usage` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 认证与会话 | `GET,POST` | `/app2/api/user/login/code` | `J_, Q_, brandCode, brandCodes, carId, coordType, enKeyId, enable, endDate, endTime, id, lb, mobile, password, phone, refreshToken, startDate, startTime, type` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScenePro/assets/index-02c436ef.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cubeScenePro/assets/index-056e61c4.js |
| 认证与会话 | `GET,POST` | `/appserver/api/sms/getImageCode` | `loginName` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 认证与会话 | `POST` | `/appserver/api/sms/sendVerifyCodeWithImage` | `appCode, checkNum, imageCode, imageId, mobile, newPhoneNum, password, token, usage` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 认证与会话 | `POST` | `/appserver/api/user/checkPhone` | `authCode, mobile` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 认证与会话 | `?` | `/appserver/api/user/getUserInfoByToken` | `carId, isNev, orderNo, token` | yinli_3.0.1_official!assets/DevApp/static/js/app.20dbd9b1.js；yinli_3.0.1_official!assets/DevApp/static/js/app.29a5a50f.js |
| 认证与会话 | `?,GET,POST` | `/cac/api/v1/oauth2/refresh_token` | `client_id, refresh_token, window` | yinli_3.0.1_official!assets/DevApp/static/js/app.20dbd9b1.js；yinli_3.0.1_official!assets/DevApp/static/js/app.29a5a50f.js |
| 车况与位置 | `GET,POST` | `/app-apigw/vot-api-server/api/product/getProtocolTypeByCarId` | `carId, keys, protocolType, query, type` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车况与位置 | `GET,POST` | `/app-apigw/vot-connect-conf-center/api/device/appGetCarConfFunc` | `carId, id, keys, pin, query, type` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车况与位置 | `GET,POST` | `/app-apigw/vot-vrtm-car-condition/api/car/condition/latest/get` | `carId, keys, protocolType, query, type` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.oneButtonStartCreate/assets/js/main.js |
| 车况与位置 | `GET,POST` | `/app2/api/car/data` | `authCode, carId, keys, lang, mobile, password, protocolType, query, type` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车况与位置 | `GET,POST` | `/app2/api/car/location` | `carId, mapType` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车况与位置 | `POST` | `/appserver/api/cardata/getAllCarPreSettingOptions` | `carId, token` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车况与位置 | `GET,POST` | `/appserver/api/cardata/getCarLocation` | `actionType, carId, getCarId, mapType` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车况与位置 | `POST` | `/appserver/api/cardata/getRankPercentByMileage` | `authcode, carId, carid, cityid, histroyDate, mileage, routerPermittion` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车况与位置 | `GET,POST` | `/appserver/api/cardata/historyTrackDetail` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车况与位置 | `POST` | `/appserver/api/cardata/setAllCarPreSettingOptions` | `token` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车辆与权限 | `GET,POST` | `/app2/api/car/detail` | `carId` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车辆与权限 | `GET` | `/app2/api/car/func` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车辆与权限 | `GET,POST` | `/app2/api/car/perms` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车辆与权限 | `GET,POST` | `/app2/api/user/cars` | `brandCodes, type` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车辆与权限 | `GET,POST` | `/app2/api/v2/car/authCar` | `carId, getTlvControl, protocolType, sharePermId, sharedPermId` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车辆与权限 | `GET,POST` | `/app2/api/v2/car/delete-history-by-id` | `all, carId, getTlvControl, sharePermId, sharedPermId, type` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js |
| 车辆与权限 | `GET,POST` | `/app2/api/v2/car/getSharerInfo` | `all, carId, getTlvControl, sharePermId, sharedPermId` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车辆与权限 | `GET,POST` | `/app2/api/v2/car/perms` | `carId, getTlvControl, sharePermId, sharedPermId` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车辆与权限 | `GET,POST` | `/app2/api/v2/car/users` | `all, brandCode, carId, pubCode, sharePermId, sharedPermId, type` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车辆与权限 | `GET,POST` | `/app2/api/v2/car/users-history` | `all, carId, getTlvControl, pubCode, sharePermId, sharedPermId, type` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js |
| 车辆与权限 | `GET,POST` | `/app2/api/v3/car/auth-car` | `carId, getTlvControl, protocolType, sharedPermId` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js |
| 车辆与权限 | `GET,POST` | `/app2/api/v3/user/cars-by-brand-codes` | `J_, Q_, all, brandCode, brandCodes, carId, enKeyId, hm, lb, mobile, ob, password, phone, pubCode, qv, qy, rM, refreshToken, sharedPermId, type, window` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车辆健康 | `GET,POST` | `/app2/api/device/check` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车辆健康 | `POST` | `/appserver/api/carcheck/getAllCheckItem` | `carId, newPassword, password` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车辆健康 | `GET,POST` | `/appserver/api/carcheck/getCheckResult` | `carId` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车辆健康 | `POST` | `/dg/app/api/check/details` | `carId, checkId` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cartestNew/assets/index-legacy-DHx5VXod.js |
| 车辆健康 | `POST` | `/dg/app/api/check/list` | `carId, checkId` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cartestNew/assets/index-legacy-DHx5VXod.js |
| 车辆健康 | `GET,POST` | `/dg/app/api/check/pressure-health` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 车辆健康 | `GET,POST` | `/dg/app/api/check/result` | `brandCodes, carId` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程媒体 | `GET,POST` | `/app2/api/file/clear-take-photo` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.remotePhoto/assets/index-legacy--FlHoTc0.js |
| 远程媒体 | `GET,POST` | `/app2/api/file/cloud` | `carId` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cloudCar/assets/index-legacy-CHqVptCA.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.remotePhoto/assets/index-legacy--FlHoTc0.js |
| 远程媒体 | `GET,POST` | `/app2/api/file/delete` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cloudCar/assets/index-legacy-CHqVptCA.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.remotePhoto/assets/index-legacy--FlHoTc0.js |
| 远程媒体 | `GET,POST` | `/app2/api/file/download` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程媒体 | `GET,POST` | `/app2/api/file/get-upload-url` | `istoken, token` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/carInfo~liveAuth.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/signature.js |
| 远程媒体 | `GET,POST` | `/app2/api/file/info` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cloudCar/assets/index-legacy-CHqVptCA.js |
| 远程媒体 | `GET,POST` | `/app2/api/file/register` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.cloudCar/assets/index-legacy-CHqVptCA.js |
| 远程媒体 | `GET,POST` | `/appserver/api/file/deleteByUserIdAndCarId` | `carId` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.remotePhoto/assets/index-legacy--FlHoTc0.js |
| 远程媒体 | `GET,POST` | `/appserver/api/file/getMediaFilesByTaskId` | `carId` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程媒体 | `GET,POST` | `/appserver/api/file/getMediaFilesByUserIdAndCarId` | `carId` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程媒体 | `GET,POST` | `/appserver/api/file/removeFileByRecordIds` | `access_token, carId, city, timestamp` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程控制与回执 | `POST` | `/api/car/control` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程控制与回执 | `POST` | `/api/car/controlAuth` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程控制与回执 | `POST` | `/api/car/getControlInfo` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程控制与回执 | `POST` | `/api/car/getControlInfoByTaskId` | `checkNum, newPhoneNum, password` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程控制与回执 | `POST` | `/api/car/getControlStatus` | `authCode, mobile, password` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程控制与回执 | `POST` | `/api/car/getRemainWakeupTimes` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程控制与回执 | `POST` | `/api/car/wakeupTu` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程控制与回执 | `POST` | `/app2/api/control/auth` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程控制与回执 | `POST` | `/app2/api/control/change-pin` | `authCode, carId, newPassword, newPin, password, pin` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程控制与回执 | `GET,POST` | `/app2/api/control/check-pin` | `carId, pin, usage` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程控制与回执 | `GET,POST` | `/app2/api/control/createPinVerifyCode` | `name` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程控制与回执 | `POST` | `/app2/api/control/execute` | `—` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程控制与回执 | `GET,POST` | `/app2/api/control/reset-pin` | `carId, mobile, pin, usage` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程控制与回执 | `GET,POST` | `/app2/api/control/set-pin` | `authCode, carId, mobile, newPassword, newPin, password, pin, type, usage` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程控制与回执 | `POST` | `/app2/api/v2/control/preset` | `loginName, token` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程控制与回执 | `GET,POST` | `/app2/api/v2/control/wifi-setting` | `carId, insuranceCompany, insurancePhone` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.authentication/assets/js/app.js；yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carAPA/assets/js/app.js |
| 远程控制与回执 | `GET,POST` | `/app2/api/v3/control/change-pin` | `carId, mobile, pin, usage` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js |
| 远程控制与回执 | `GET,POST` | `/app2/api/v5/control/get-pin-expiration` | `carId, cmdType, mobile, usage, userToken, vin` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js |
| 远程控制与回执 | `GET,POST` | `/app2/api/v5/control/set-pin-expiration` | `carId, cmdType, mobile, usage, userToken, vin` | yinli_3.0.1_official!assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js |

## 分类计数

- `远程控制与回执`：19
- `用车报告与轨迹`：15
- `车辆与权限`：12
- `远程媒体`：11
- `车况与位置`：10
- `认证与会话`：9
- `蓝牙钥匙`：7
- `车辆健康`：7

## 推荐最小接口集

```text
/app2/api/user/login/code
/app2/api/oauth2login/token/stageOne
/cac/api/v1/oauth2/refresh_token
/app2/api/security/key
/app2/api/v3/user/cars-by-brand-codes
/app2/api/car/detail
/app2/api/car/perms
/app2/api/car/data
/app2/api/car/location
/app2/api/control/check-pin
/app2/api/control/createPinVerifyCode
/app2/api/control/auth
/app2/api/control/execute
/api/car/getControlInfoByTaskId
/appserver/api/carcheck/getAllCheckItem
/appserver/api/carcheck/getCheckResult
/app2/api/car-report/car-report-day
/app2/api/car-report/car-report-month
/app2/api/car-report/car-energy-trend
/app2/api/trajectory/list
/app2/api/trajectory/detail
/appserver/api/file/getMediaFilesByTaskId
```

## 蓝牙原生桥

- `AccountManagerPlugin`：applyTheme, bindAccount, ca_payInAliPay, ca_payInWechat, forgetPassword, getToken, login, loginOut, refreshToken, register, setPinCode, updatePwd
- `BlueKeyH5`：apaLogFromH5, connectBleFromH5, getBluetoothStateFromH5, parkingCommandFromH5, reqControlCarFromH5
- `BlueKeyPlugin`：activeKey, appBlueErrLog, appHaveBlueKey, checkBackLocationPermission, clearInvalidKey, connectBle, converterAuthority, deleteInValidKey, disconnectBle, doCheck, downLoadVirtualKey, forbidLockScreen, getBleConnectState, getBlueSetting, getBluetoothState, getCanInit, getControlWindowMethod, getFeatureId, getGDSdkStatus, getNetworkAndCount, getOwnerKeys, getOwnerShare, getShareToOwner, getShareToOwnerByRefresh, haveDownVirtualKey, haveWaitForU2f, initGDSdk, isActivating, parkingCommand, releaseBlueResource, reqControlCar, reqOwnerVirtualKey, resetSDKStatus, returnVirtualKey, revokeSignedKey, saveFeatureId, selectContact, sendTokenInfo, setBlueOpenNoSenseSetting, setBlueSetting, shareKey, startU2f
- `BlueKeyPlugin2`：connectBleNew, digitalKeyAcceptDownload, digitalKeyConfiscated, digitalKeyDelete, digitalKeyReturn, digitalKeySelectShareKeysRecord, digitalKeyShare, disconnectBle, downloadOwnerKey, getBlueSetting, getBluetoothState, getNetworkAndCount, queryAllKeys, securityInit, sendBleCommand, setBlueSetting
- `ChanganFramePlugin`：callJsMethod, closeDialogLoading, getBaseUrl, getCarConfig, getCarPageConfig, getDataFromNative, getFrameTabHeight, getSpecialData, moduleLoadFinished, notifyDataChange, notifyVuexDataChange, registerListener, saveDataToNative, saveSpecialData, showDialogLoading, switchToTargetTab, unegisterListener
- `InterfacePlugin`：addDevice, callnative, carControl, carCreate, catchCrashInfo, checkAuthCode, cleanOsFaceList, confirmFindPin, decryptContent, deleteRecord, encryptContent, findCarAnimation, findPassword, getCarControlInfo, getControlInfoByTaskId, getControlStatus, getFeedbackLogZip, getOsFaceUserList, getUserLocation, goWxBind, goWxLogin, goWxSms, isNetworkAvailable, isThirdInstalled, judgeMicrophone, login, loginFan, logout, refreshToken, regist, remoteMonitorCarAction, remoteMoveCarAction, scanBarCode, sendAuthCode, sendCmd, sendUserInfo, serviceStation, setBaseUrl, setPin, showAuthCodeInput, showPinInput, showUpgradeDialog, startRecord, stopRecord, switchEnvironment, tellPhone, unbind, unbindCar, updateFlag, updatePassword, updatePhone, validatePassword
- `Keyboard`：close, disableScroll, hideKeyboardAccessoryBar, init, show, styleDark
- `OSBleKeyPlugin`：deleteShareKey, getShareToMe, getShareToOther, givebackKey, shareKey
- `UNIInterfacePlugin`：carControlEvent, getSmartPageInfo, getSmartVehicleConfig, launchPage, launchUEnjoy, makeRequest, refreshToken, switchCarNotify, tailwindEars, unbindCarNotify
- `cn.com.changan.cordova.plugin.accountmanager.AccountManagerPlugin`：已注册
- `cn.com.changan.cordova.plugin.bluetoothkey.BlueKeyH5`：已注册
- `cn.com.changan.cordova.plugin.bluetoothkey.OSBleKeyPlugin`：已注册
- `cn.com.changan.cordova.plugin.frame.ChanganFramePlugin`：已注册
- `cn.com.changan.cordova.plugin.privatekey.BlueKeyPlugin2`：已注册
- `cn.com.changan.cvim.plugin.InterfacePlugin`：已注册
- `com.changan.mobile.bluetoothkey.BlueKeyPlugin`：已注册
- `com.ionic.keyboard.keyboard`：已注册

## 官方空调补充

引力域官方 APK 里有远程空调能力。它不在 `control_config.json` 的 20 个直接 cmd 列表中，而是通过“一键启动/备车计划”的 `smart-trip` 链路实现。

```text
/app2/api/smart-trip/{tripId}                 GET
/app2/api/smart-trip/create                   POST
/app2/api/smart-trip/update/{tripId}          POST
/app2/api/smart-trip/list                     GET
/app2/api/smart-trip/delete/{tripId}          POST
/app2/api/smart-trip/enable-status/{tripId}   POST
/app2/api/smart-trip/execute/{tripId}         POST
/app2/api/smart-trip/execute/status           GET
/app2/api/smart-trip/get-history              GET
/app-apigw/orchestrate/api/smart-trip/vehicle/v1.0/create       POST
/app-apigw/orchestrate/api/smart-trip/vehicle/v1.0//update/{id} POST
```

官方源码中的空调项：

```json
{
  "type": "airConditioner",
  "params": {
    "cmd": "OpenAir",
    "temperature": 26,
    "airModel": "1",
    "windPower": "1"
  }
}
```

提交前转换为：

```json
{
  "airConditioning": {
    "acControl": 1,
    "airTemperature": 260,
    "airWind": 1
  }
}
```

其中 `airTemperature = temperature * 10`，`airWind = Number(windPower)`。官方包同时包含 `#airBtn`、`#purificationBtn`、`#airGradeBtn`、`#bookAirBtn` 和 `assets/air_tasks.json`。

完整字段和 TLV/MQTT 分支见 `official_air_conditioning_reference.md`。

## 已过滤的业务族

商城、mall/shop、支付、社区/圈子、wiki、帖子/评论、积分/抽奖、保险、经销商、维保交易、实名材料、OCR、OTA、普通场景脚本、非空调智能出行、消息中心等。
