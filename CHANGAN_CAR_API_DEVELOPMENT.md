# 长安 / 逸动云控接口与客户端开发文档

> 文档版本：2026-12-28  
> 目标：为 `cn.eado.tool`（逸动云控）及同一长安车联网后端体系的独立客户端、Web 面板和服务层提供开发参考。  
> 资料来源：公开仓库 `lifengfeng05-code/changan-car-control`、本地客户端行为分析、已完成的只读连通性测试。  
> 说明：公开仓库是第三方客户端实现参考，不是长安官方 SDK；同一路由在不同车型、微应用版本和 `vcs-app-id` 下可能有方法差异。

---

## 1. 已确认的能力范围

### 1.1 已在本地样本中发现

`逸动云控 v1.0` 的包名是 `cn.eado.tool`，主业务覆盖：

- 手机号短信登录、access token、refresh token
- 车辆列表和车辆绑定关系
- 车辆车况和状态字段
- 车辆位置与轨迹
- 行程/里程
- 车辆诊断和车检
- 流量/数字余额
- 全景照片和媒体文件
- 远程车控
- 桌面小组件、后台更新和开机广播
- 腾讯地图 Web JS、高德导航 URI

### 1.2 公开仓库补全的能力

公开仓库列出 399 个接口和 34 个微应用，补充了：

- 车控任务和回执轮询
- PIN 设置、修改、重置和有效期
- 蓝牙钥匙
- OTA 和 T-Box 升级
- 轨迹、报告、保养、商城、积分/流量
- 场景编排和脚本
- 实名认证、活体、分享车辆
- 哨兵模式、远程拍照、云车机
- 维修、违章、消息、客服和内容协议

---

## 2. 后端环境

### 2.1 已知环境

| 环境 | Base URL | 用途 |
| --- | --- | --- |
| 正式 | `https://m.iov.changan.com.cn` | 车主生产环境 |
| 预生产 | `https://pre-m.iov.changan.com.cn` | 预生产验证 |
| 测试 | `https://test-m.iov.changan.com.cn` | 测试环境 |
| 腾讯云 | `https://cloud.incallapi.changan.com.cn` | 腾讯车联相关能力，当前 DNS 未稳定解析 |
| OSTSP | `https://ostsp.changan.com.cn` | `/driverCenter/` 和 `/openService/` 前缀使用 |
| 开发 | `http://tspdemo.changan.com.cn` | 公开客户端资料记录的开发环境 |

当前已实测正式域名可以访问，且登录路由能够返回业务 JSON。正式主机 DNS 当前解析到 `118.25.165.182`。

### 2.2 路由选择

```text
默认：            https://m.iov.changan.com.cn
/driverCenter/*：  https://ostsp.changan.com.cn
/openService/*：  https://ostsp.changan.com.cn
其他路径：        使用默认 Base URL
```

### 2.3 应用身份头

公开实现记录的请求头：

```http
vcs-app-id: uni
```

其他历史值包括：

```text
inCall
kaicheng
qiyuan
mazda
```

逸动云控和公开仓库的全量客户端优先使用：

```text
uni
```

---

## 3. 登录与会话

## 3.1 推荐的手机号验证码登录流程

当前已经通过本地测试验证：

```text
1. POST /app2/api/user/login/code?mobile=手机号
2. 用户收到短信验证码
3. POST /app2/api/oauth2login/token/stageOne?mobile=手机号&vercode=验证码
4. 响应返回 access_token、refresh_token、expires_in、openid
```

### 3.1.1 发送验证码

```http
POST https://m.iov.changan.com.cn/app2/api/user/login/code?mobile=PHONE
Content-Type: application/json
vcs-app-id: uni

{}
```

关键点：

- 正常登录不需要图形验证码。
- 图形验证码通道 `/appserver/api/sms/sendVerifyCodeWithImage` 主要用于换绑手机号等风控场景。
- 同一手机号有服务端限频，客户端应保存倒计时并处理频率错误。

### 3.1.2 提交验证码

```http
POST https://m.iov.changan.com.cn/app2/api/oauth2login/token/stageOne?mobile=PHONE&vercode=SMS_CODE
Content-Type: application/json
vcs-app-id: uni

{}
```

成功响应形态：

```json
{
  "code": 0,
  "success": true,
  "data": {
    "access_token": "ACCESS_TOKEN",
    "refresh_token": "REFRESH_TOKEN",
    "expires_in": 3600,
    "openid": "OPEN_ID",
    "message": "成功",
    "result_code": "0",
    "status_code": "0"
  }
}
```

### 3.1.3 密码登录

密码登录仍然存在，但需要先获取 RSA 公钥并按原客户端方式加密：

```http
GET /app2/api/security/key?mobile=PHONE
POST /app2/api/oauth2login/token/stageOne
```

公开接口目录记录的字段：

```text
enKeyId
mobile
password
phone
refreshToken
```

`/app2/api/security/key` 返回 Base64 DER 格式 RSA 公钥。当前已实测该接口可返回 `code: 0` 和公钥数据。不要把明文密码直接放进请求。

### 3.1.4 Token 存储

推荐：

- 浏览器：只放内存，必要时使用受保护的后端会话；不要写 localStorage。
- Web 后端：加密存储 refresh token，access token 短期缓存。
- Android：使用 Keystore/EncryptedSharedPreferences。
- 日志：对 `access_token`、`refresh_token`、手机号、VIN、carId 全部脱敏。

本次对话中曾出现完整 token；这些 token 应视为已暴露并重新登录轮换。

### 3.1.5 Token 公共参数

公开实现记录的自动注入参数：

```text
token
 deviceId
isNev
```

常见请求形态：

```text
?token=ACCESS_TOKEN&deviceId=DEVICE_ID&isNev=0
```

不同微应用还有差异：

- carAPA 常把 token 放 query 参数。
- carList 可能使用 `X-VCS-User-Token`。
- 部分请求同时携带 `vcs-app-id`。

建议请求层统一支持三种注入位置：

```http
vcs-app-id: uni
X-VCS-User-Token: ACCESS_TOKEN
```

以及 query：

```text
token=ACCESS_TOKEN&deviceId=DEVICE_ID&isNev=0
```

---

## 4. 推荐客户端架构

```text
Web / Android / Desktop UI
          |
          v
  Vehicle API service layer
          |
  Auth / Token refresh / Retry
          |
  Changan gateway adapters
          |
  m.iov.changan.com.cn
```

### 4.1 模块划分

```text
AuthService
VehicleListService
VehicleConditionService
VehicleLocationService
TripService
DiagnosisService
MediaService
ReportService
MaintenanceService
BalanceService
RemoteControlService
BluetoothKeyService
OtaService
```

### 4.2 后端优先

不建议浏览器直接持有长期 refresh token。推荐：

```text
浏览器
  -> 你的后端
  -> 长安 API
```

后端负责：

- token 刷新
- 请求重试
- 车主账号和车辆绑定
- carId/VIN 映射
- 日志脱敏
- 只读/控制权限隔离
- 控制操作审计

---

## 5. 公共 HTTP 约定

### 5.1 URL 参数优先

公开客户端资料显示：很多 POST 接口的业务参数实际在 URL query 中，body 可能是空 JSON 或空 body。

因此请求封装要支持：

```text
POST /path?a=1&b=2
{}
```

不要只把参数放 JSON body。

### 5.2 数组序列化

公开实现记录使用重复参数：

```text
a=1&a=2&a=3
```

### 5.3 超时与重试

建议默认：

```text
连接超时：15 秒
读取超时：15 秒
写入超时：10 秒
```

只对幂等只读接口自动重试。车控接口不能无条件重放，避免重复下发。

### 5.4 常见错误

| code / 状态 | 含义 | 客户端处理 |
| --- | --- | --- |
| `0` | 成功 | 解析 data |
| `2` / `46000` | token 过期 | 刷新 token 后重放原请求 |
| `1005` | 单点登录被踢 | 清会话并重新登录 |
| `1314` | 强提示业务错误 | 展示 msg |
| `40005` | 方法或路由不匹配 | 检查 GET/POST 和版本 |
| HTTP 500 | 参数/版本/网关不兼容 | 记录 trace/error_id，不重放控制请求 |

### 5.5 版本差异示例

当前账号的车辆列表测试显示：

```text
POST /app2/api/user/cars -> 40005 方法不支持
GET  /app2/api/v3/user/cars-by-brand-codes -> 可返回车辆列表
```

公开接口目录仍保留旧接口，因此实际开发必须按车型和账号实测方法。

---

## 6. 车辆列表与车主信息

### 6.1 推荐车辆列表

```http
GET /app2/api/v3/user/cars-by-brand-codes
```

参数：

```text
brandCodes=CHANGAN,CaNewEnergy,CHANGAN_EV
```

成功结果中通常包含：

```text
carId
vin
seriesName
carName
confName
plateNumber / licensePlate
```

### 6.2 分页车辆列表

```http
GET /app2/api/v3/user/cars-by-brand-codes-paged
```

参数：

```text
brandCodes
```

### 6.3 车辆详情和权限

```text
GET  /app2/api/car/detail
GET  /app2/api/car/perms
GET  /app2/api/car/users
GET  /app2/api/v2/car/perms
GET  /app2/api/v2/car/users
GET  /app2/api/v2/car/getSharerInfo
GET  /app2/api/v3/car/share/limit
POST /app2/api/v3/car/auth-car
```

### 6.4 只读接入示例

```ts
const base = 'https://m.iov.changan.com.cn'
const common = {
  token,
  deviceId,
  isNev: '0',
}

const url = new URL('/app2/api/v3/user/cars-by-brand-codes', base)
url.searchParams.set('brandCodes', 'CHANGAN,CaNewEnergy,CHANGAN_EV')
for (const [k, v] of Object.entries(common)) url.searchParams.set(k, v)

const res = await fetch(url, {
  headers: {
    'vcs-app-id': 'uni',
    'X-VCS-User-Token': token,
  },
})
const json = await res.json()
```

---

## 7. 车辆车况

### 7.1 主接口

公开目录：

```text
GET /app2/api/car/data
```

参数：

```text
carId
keys
query
type
```

协议文档以：

```text
keys=*
```

请求全量车况。

但当前逸动账号实测 GET 返回 `40005 方法不支持`，因此开发层应实现方法回退：

```text
1. 先按车型配置尝试 GET /app2/api/car/data
2. 若返回 40005，再尝试 POST /app2/api/car/data
3. 若仍失败，尝试 POST /appserver/api/index/getCarData
4. 记录 trace_id 和车型，不要猜字段
```

### 7.2 常见字段

| 字段 | 含义 |
| --- | --- |
| `lockStatus` | 车门锁状态 |
| `doorStatus` | 车门状态 |
| `windowStatus` | 车窗状态 |
| `dormerStatus` | 天窗状态 |
| `trunkStatus` | 后备箱状态 |
| `engineStatus` | 发动机状态 |
| `acStatus` | 空调状态 |
| `temperature` | 车内温度 |
| `batteryPercent` | 动力电池 SOC |
| `evMiles` / `fuelMiles` | 续航里程 |
| `chargeStatus` | 充电状态 |
| `tirePressure` | 四轮胎压数组 |
| `totalMileage` | 总里程 |
| `updateTime` | 车况更新时间 |

逸动 APK 静态字符串还出现：

```text
driverWindow
passengerWindow
leftRearWindow
rightRearWindow
driverDoor
leftRearDoor
passengerDoor
rightRearDoor
sunroof
trunk
hood
lowBeam
positionLight
batteryVoltage
vehicleTemperature
environmentalTemp
totalOdometer
remainedOilMile
ignitionTime
lfTyrePressure
rfTyrePressure
lrTyrePressure
rrTyrePressure
```

### 7.3 MQTT 通道差异

当 `carProtocol` 为 `mqtt` 时，车况可能嵌套在：

```text
data.serviceConditionList[]
```

筛选：

```text
serviceCode === 'car_condition'
```

再从：

```text
serviceDetailList[].realTimeCarCondition
```

按 `attrCode` 建索引。

---

## 8. 位置、地图和轨迹

### 8.1 位置接口

```text
GET  /app2/api/car/location
POST /appserver/api/cardata/getCarLocation
```

常见参数：

```text
carId
mapType
loading
toast
```

### 8.2 轨迹接口

```text
GET  /app2/api/trajectory/list
GET  /app2/api/trajectory/detail
GET  /app2/api/trajectory/range-by-date
GET  /app2/api/trajectory/drive-experience
GET  /app2/api/trajectory/enable
GET  /app2/api/trajectory/delete
POST /app2/api/trajectory/status
POST /appserver/api/cardata/historyTrackDetail
POST /appserver/api/cardata/getRankPercentByMileage
```

### 8.3 地图

APK 中发现：

```text
TENCENT_MAP_JS_BASE_URL
TENCENT_REVERSE_GEOCODE_URL
TENCENT_MAP_WEB_SERVICE_KEY
TENCENT_MAP_WEB_SERVICE_SK
qq.maps.Map
qq.maps.LatLng
qq.maps.Marker
androidamap://navi
```

当前 APK 日志报告腾讯逆地址解析 key 已停用，因此地图展示应允许替换为新的服务 key 或自有地图代理。

---

## 9. 诊断和车检

```text
POST /dg/app/api/check/list
POST /dg/app/api/check/details
POST /dg/app/api/check/result
GET  /dg/app/api/check/pressure-health
POST /appserver/api/carcheck/getAllCheckItem
POST /appserver/api/carcheck/getCheckResult
```

典型参数：

```text
carId
checkId
loading
```

应用自有类：

```text
VehicleDiagnosisService
VehicleDiagnosisActivity
VehicleDiagnosisHistoryActivity
VehicleDiagnosisDetailActivity
```

---

## 10. 行程、日报和里程

```text
GET /app2/api/trajectory/list
GET /app2/api/trajectory/detail
GET /app2/api/trajectory/range-by-date
GET /app2/api/trajectory/drive-experience
GET /app2/api/car-report/car-energy-trend
GET /app2/api/car-report/car-report-day
GET /app2/api/car-report/car-report-month
GET /app2/api/car-report/get-status
GET /app2/api/car-report/getCarUseReportMonth
GET /app2/api/car-report/mileage-rank-like
GET /app2/api/car-report/mileage-rank-list
GET /app2/api/car-report/mileage-rank-my
POST /appserver/api/carDriveInfoCount/geCarDriveInfoByUser
```

---

## 11. 流量、积分和商城

### 11.1 流量/数字余额

```text
GET /app2/api/mall/digital/balance
GET /app2/api/mall/digital/balance/app
POST /app-apigw/shop/api/v1/app/rights/carrier-data/balance-list
```

常见参数：

```text
carId
vin
```

### 11.2 只读商城

```text
GET  /app2/api/mall/digital/goods
GET  /app2/api/mall/digital/goods/detail
GET  /app2/api/mall/digital/orders
GET  /app2/api/mall/digital/orders/detail
GET  /app2/api/shop/list
GET  /app2/api/shop/query-goods-list
GET  /app2/api/shop/query-goods-detail
GET  /app2/api/shop/order-detail
GET  /app2/api/shop/order-search
GET  /app2/api/shop/redeem-code/detail
GET  /app2/api/shop/rights/app-skin-rights-list
```

商城下单、取消、兑换和支付接口会产生外部副作用，必须单独授权和二次确认。

---

## 12. 媒体、全景和远程拍照

```text
POST /appserver/api/file/getMediaFilesByTaskId
POST /appserver/api/file/getMediaFilesByUserIdAndCarId
GET  /app2/api/file/cloud
GET  /app2/api/file/info
GET  /app2/api/file/download
GET  /app2/api/file/clear-take-photo
POST /appserver/api/file/removeFileByRecordIds
POST /appserver/api/file/deleteByUserIdAndCarId
```

应用自有类：

```text
PanoramaMediaService
PanoramaRecordStore
PanoramaGalleryActivity
```

---

## 13. 远程车控

## 13.1 云端车控链路

```text
1. 取得车控 PIN / 验证码状态
2. POST /app2/api/control/execute
3. 响应返回 taskId
4. POST /api/car/getControlInfoByTaskId
5. 每 900 ms 轮询，最多约 12 次
6. 成功后刷新车况
```

公开协议图：

```text
POST /app2/api/control/execute
        -> taskId
POST /api/car/getControlInfoByTaskId
        -> status / finish / msg
```

状态机：

```text
SUCCESS + finish=true -> 成功
FAILED                -> 失败
PENDING               -> 继续轮询
超时                  -> TIMEOUT
```

### 13.2 车控指令

| 指令 | 语义 |
| --- | --- |
| `LockDoor` | 闭锁 |
| `UnLockDoor` | 解锁 |
| `OpenEngine` | 远程启动 |
| `CloseEngine` | 熄火 |
| `OpenWindow` | 开窗 |
| `CloseWindow` | 关窗 |
| `WindowSlit` | 车窗留缝 |
| `OpenDormer` | 天窗起翘 |
| `CloseDormer` | 关天窗 |
| `SkyWindowLiftUp` | 天窗起翘（新车型） |
| `OpenTrunk` | 开后备箱 |
| `CloseTrunk` | 关后备箱 |
| `SeatHeating` | 座椅加热，带 position/value |
| `SteeringWheelHeating` | 方向盘加热，靠 value 区分开关/档位 |
| `OpenFragrance` | 香氛开 |
| `CloseFragrance` | 香氛关 |
| `openUltraVioletLight` | 智能杀菌开 |
| `closeUltraVioletLight` | 智能杀菌关 |
| `unlockChargingGun` | 慢充枪解锁 |
| `musicLightShow` | 灯光秀 |

### 13.3 PIN 相关

```text
POST /app2/api/control/check-pin
POST /app2/api/control/set-pin
POST /app2/api/control/change-pin
POST /app2/api/control/reset-pin
POST /app2/api/control/createPinVerifyCode
POST /app2/api/v5/control/get-pin-expiration
GET  /app2/api/v5/control/set-pin-expiration
POST /appserver/api/car/checkPin
POST /appserver/api/car/findPin
POST /appserver/api/car/isCorrectPin
POST /appserver/api/car/setPin
```

### 13.4 车控协议选择

判定接口：

```text
POST /app-apigw/vot-api-server/api/product/getProtocolTypeByCarId
```

返回 `protocolType` 后选择：

```text
TLV / MQTT
```

同一 cmd 短时间重复下发可能被服务端丢弃或幂等，客户端必须防重复点击。

### 13.5 蓝牙钥匙

蓝牙钥匙不是纯 Web 能力，依赖原生插件和安全芯片：

```text
securityInit(userId, token, carId)
queryAllKeys(userId, token, carId)
downloadOwnerKey(userId, token, carId)
connectBleNew(keyId)
sendBleCommand(cmd, keyId)
getBluetoothState()
getNetworkAndCount()
disConnectBle()
```

分享/回收：

```text
digitalKeyShare
digitalKeyReturn
digitalKeyConfiscated
digitalKeyDelete
digitalKeyAcceptDownload
digitalKeySelectShareKeysRecord
```

蓝牙钥匙密钥材料位于 TEE/安全芯片链路，不能只靠 H5 复刻。

---

## 14. OTA、T-Box 和设备

```text
POST /api/device/getOtaUpgradeProcess
POST /api/device/getTboxUpdatePackage
POST /api/device/getUpdatePackage
POST /api/device/tboxUpdatePackageDownload
POST /api/device/tboxUpdatePackageInstall
POST /api/device/updatePackageInstall
GET  /app2/api/device/check
POST /app2/api/device/upload
POST /appserver/api/device/getDeviceInfoByVin
POST /appserver/api/device/getDeviceListByCarId
POST /appserver/api/device/getDeviceListByCarIdWithHu
GET  /appserver/api/device/getEnCodeTerminalWifiSetting
POST /appserver/api/device/getTerminalWifiSetting
POST /appserver/api/device/unbind
POST /ota/api/clients/apk/info
POST /ota/api/clients/apk/versionFeature
POST /ota/api/clients/apps/download
POST /ota/api/clients/apps/modules
POST /ota/api/clients/apps/validate
POST /ota/api/clients/modules/download
```

OTA 安装和 T-Box 更新属于高风险设备操作，应只做状态查询，不要把安装接口接到普通 Web 面板。

---

## 15. 维修、保养、违章和消息

### 保养

```text
GET  /app-apigw/fmto/api/v3.1/maintain/app/carConfig
GET  /app-apigw/fmto/api/v3.1/maintain/check
GET  /app-apigw/fmto/api/v3.1/maintain/item
GET  /app-apigw/fmto/api/v3.1/maintain/manual
GET  /app-apigw/fmto/api/v3.1/maintain/records/create
POST /app-apigw/fmto/api/v3.1/maintain/records/update
GET  /mt/uc/api/maintenance/history
GET  /mt/uc/api/maintenance/next
GET  /mt/uc/api/maintenance/selectInitItem
POST /mt/uc/api/maintenance/delete
```

### 违章

```text
POST /appserver/api/violation/getCarWarn
POST /appserver/api/violation/getCarWarnByAuth
POST /appserver/api/violation/getCityList
```

### 消息

```text
GET  /appserver/api/information/getAllLatestInfo
POST /appserver/api/information/getUnReadInfoNumber
POST /appserver/api/information/pageReceiverInfo
POST /appserver/api/information/updateInformationStatus
GET  /appserver/api/information/updateReadStatusByTime
POST /appserver/api/information/deleteInfoByTime
POST /appserver/api/information/deleteInfoByTrackIds
```

---

## 16. 实名、分享和权限

```text
POST /app2/api/realname/bind
POST /app2/api/v2/real-name-auth/bind
GET  /app2/api/v2/real-name-auth/check-car
POST /app2/api/v2/real-name-auth/check-ticket
GET  /app2/api/v2/real-name-auth/get-live-result
POST /app2/api/v2/real-name-auth/get-live-type?token=
GET  /app2/api/v2/real-name-auth/get-supplement-cert-info
GET  /app2/api/v2/real-name-auth/get-supplement-list
GET  /app2/api/v2/real-name-auth/get-supplement-status
GET  /app2/api/v2/real-name-auth/get-text
POST /app2/api/v2/real-name-auth/supplement-real-name
POST /app2/api/v2/real-name-auth/unbind-second-car
GET  /app2/api/v3/real-name-auth/getProtocol
GET  /app2/api/v3/real-name-auth/getRealNameRecord
GET  /app2/api/v3/real-name-auth/vinCheck
POST /appserver/api/share/createShare
POST /app2/api/car/share/checkPhone
GET  /app2/api/car/share/func
GET  /app2/api/v2/car/share/func
POST /app2/api/v3/car/share/func
```

---

## 17. 场景、脚本和智能行程

### 智能行程

```text
GET  /app2/api/smart-trip/
POST /app2/api/smart-trip/delete/
POST /app2/api/smart-trip/enable-status/
POST /app2/api/smart-trip/execute/
GET  /app2/api/smart-trip/execute/status
GET  /app2/api/smart-trip/get-history
GET  /app2/api/smart-trip/list
GET  /app-apigw/orchestrate/api/smart-trip/vehicle/v1.0/list
```

### 场景脚本

```text
POST /app2/api/v2/script/add
POST /app2/api/v2/script/addOrUpdate
POST /app2/api/v2/script/addorupdate
POST /app2/api/v2/script/batchDel
GET  /app2/api/v2/script/capacity
GET  /app2/api/v2/script/cmd/tree
POST /app2/api/v2/script/copyFromSys
POST /app2/api/v2/script/del
POST /app2/api/v2/script/edit
POST /app2/api/v2/script/enable
GET  /app2/api/v2/script/event/tree
POST /app2/api/v2/script/get-describe-model
POST /app2/api/v2/script/myList
POST /app2/api/v2/script/mylist
POST /app2/api/v2/script/order
POST /app2/api/v2/script/orderby
POST /app2/api/v2/script/params
GET  /app2/api/v2/script/properties/dynamic/tree
POST /app2/api/v2/script/setAuto
GET  /app2/api/v2/script/specialList
GET  /app2/api/v2/script/sysList
POST /app2/api/v2/script/update-description
POST /app2/api/v2/script/updateCheck
POST /app2/api/v2/script/updateDescription
POST /app2/api/v2/script/updateResp
```

脚本/场景接口可能间接触发车辆动作，开发时要把它们分为只读、编辑、执行三类权限。

---

## 18. Java / Native / Web 组件

### 18.1 APK 自有类

```text
com.Yu.cn.service.LoginService
com.Yu.cn.service.CloudSessionService
com.Yu.cn.service.CloudApiConfig
com.Yu.cn.service.CloudRequestExecutor
com.Yu.cn.service.HttpHelper
com.Yu.cn.service.VehicleInfoService
com.Yu.cn.service.VehicleLocationService
com.Yu.cn.service.RemoteControlService
com.Yu.cn.service.ControlHistoryService
com.Yu.cn.service.TripService
com.Yu.cn.service.VehicleDiagnosisService
com.Yu.cn.service.FlowBalanceService
com.Yu.cn.service.PanoramaMediaService
com.Yu.cn.service.NativeSecurityBridge
```

### 18.2 Native JNI

`libcloud_secure.so` 导出的方法包括：

```text
nativeBuildAccessTokenKey
nativeBuildAirControlPayload
nativeBuildCarDataUrl
nativeBuildCarsUrl
nativeBuildControlActionHistoryUrl
nativeBuildControlExecuteForm
nativeBuildDigitalBalanceUrl
nativeBuildEncryptedPayload
nativeBuildLastPhoneKey
nativeBuildMediaFilesByTaskForm
nativeBuildMediaFilesByUserCarForm
nativeBuildPinKey
nativeBuildPinVerifyCodeForm
nativeBuildRefreshTokenKey
nativeBuildRefreshTokenUrl
nativeBuildSecurityKeyUrl
nativeBuildSendCodeForm
nativeBuildStageOneForm
nativeCheckSignature
nativeDecryptValue
nativeEncryptValue
nativeGetCachedSignatureHash
nativeGetConfigValue
nativeIsCloudVerified
nativeIsCloudVerifiedState
nativeIsEnvironmentSafe
nativeIsUserVerifiedState
nativeSetCachedSignatureHash
nativeSetCloudVerified
nativeSetUserVerified
nativeVerifyTokenDeleteAll
nativeVerifyTokenExists
nativeVerifyTokenLoad
nativeVerifyTokenSave
```

### 18.3 第三方库

```text
AndroidX AppCompat / Fragment / Lifecycle / RecyclerView
Room / SQLite
WorkManager
Security Crypto
Kotlin Coroutines / Flow
OkHttp 4.9.0
Google Tink / protobuf
Android WebView / Chromium
Vue / Axios
Three.js
GSAP
Hammer.js
腾讯地图 Web JS
高德导航 URI
```

### 18.4 环境检测

native 库字符串发现：

```text
libfrida
re.frida.server
frida-agent
XposedBridge
gameguardian
/proc/net/tcp6
PTRACE_TRACEME
```

以及运行环境检查提示。独立客户端不需要复用这部分；在做网络观测时，应把这些检查视为客户端内部行为差异。

---

## 19. 最小服务层实现建议

### 19.1 数据模型

```ts
type Session = {
  accessToken: string
  refreshToken: string
  expiresAt: number
  openid?: string
}

type Vehicle = {
  carId: string
  vin?: string
  carName?: string
  seriesName?: string
  confName?: string
  licensePlate?: string
}

type ApiEnvelope<T> = {
  code: number | string
  success: boolean
  msg?: string
  data?: T
}
```

### 19.2 请求层

```ts
async function call<T>(path: string, options: {
  method?: 'GET' | 'POST'
  query?: Record<string, string | number | undefined>
  body?: unknown
  session?: Session
} = {}): Promise<ApiEnvelope<T>> {
  const url = new URL(`https://m.iov.changan.com.cn${path}`)
  const query = {
    deviceId: DEVICE_ID,
    isNev: '0',
    ...(options.session ? { token: options.session.accessToken } : {}),
    ...(options.query ?? {}),
  }
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) url.searchParams.set(key, String(value))
  }

  const response = await fetch(url, {
    method: options.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'vcs-app-id': 'uni',
      ...(options.session
        ? { 'X-VCS-User-Token': options.session.accessToken }
        : {}),
    },
    body: options.method === 'POST'
      ? JSON.stringify(options.body ?? {})
      : undefined,
  })
  return response.json()
}
```

### 19.3 登录方法

```ts
async function loginBySms(mobile: string, vercode: string) {
  return call('/app2/api/oauth2login/token/stageOne', {
    method: 'POST',
    query: { mobile, vercode },
  })
}
```

### 19.4 车辆列表方法

```ts
async function getVehicles(session: Session) {
  return call<Vehicle[]>('/app2/api/v3/user/cars-by-brand-codes', {
    method: 'GET',
    query: { brandCodes: 'CHANGAN,CaNewEnergy,CHANGAN_EV' },
    session,
  })
}
```

### 19.5 车况方法

```ts
async function getVehicleCondition(session: Session, carId: string) {
  return call('/app2/api/car/data', {
    method: 'GET',
    query: { carId, keys: '*' },
    session,
  })
}
```

对逸动账号应保留方法回退：

```text
GET /app2/api/car/data
POST /app2/api/car/data
POST /appserver/api/index/getCarData
```

每次只在服务端明确返回 `40005 方法不支持` 时切换，不要对未知错误自动重放。

---

## 20. 开发优先级

### 阶段 A：只读基础

```text
登录
车辆列表
车况
位置
行程
诊断
流量余额
```

### 阶段 B：只读扩展

```text
媒体
报告
保养
消息
违章
车辆分享关系
```

### 阶段 C：高级原生

```text
OTA 状态
场景脚本
蓝牙钥匙状态
```

### 阶段 D：车控

```text
PIN 校验
车控执行
taskId 轮询
车况刷新
操作审计
```

### 阶段 E：蓝牙钥匙

```text
原生 BLE
安全芯片
钥匙证书链
近车控制
```

---

## 21. 不确定项与兼容策略

### 已确认

- 正式主机：`https://m.iov.changan.com.cn`
- 手机验证码发送路由：`POST /app2/api/user/login/code?mobile=`
- 手机验证码登录路由：`POST /app2/api/oauth2login/token/stageOne?mobile=&vercode=`
- 登录可返回 access/refresh token
- v3 车辆列表 GET 可返回车辆信息
- `vcs-app-id: uni` 是公开实现默认值
- `token/deviceId/isNev` 是公共参数

### 需要按车型实测

- `/app2/api/car/data` 的 GET/POST 方法
- 车辆车况字段是否为旧字段还是 MQTT `attrCode`
- 逸动账号是否支持全部车控指令
- PIN 是否强制验证码
- 车控协议是 TLV 还是 MQTT
- `carId` 和 VIN 的绑定关系
- `deviceId` 的生成和持久化策略
- `X-VCS-User-Token` 是否必须与 query token 同时存在

### 不应直接假设

- 公开仓库的 399 条接口不是官方承诺的开放 API。
- 同一路径在不同 `vcs-app-id` 和车型上可能方法不同。
- 车控接口可见不代表当前车辆已授权使用该功能。
- 蓝牙钥匙不能由 Web API 直接替代。

---

## 22. 原始资料和完整接口附录

公开仓库：

- [changan-car-control](https://github.com/lifengfeng05-code/changan-car-control)
- [docs/API.md](https://github.com/lifengfeng05-code/changan-car-control/blob/main/docs/API.md)
- [docs/PROTOCOL.md](https://github.com/lifengfeng05-code/changan-car-control/blob/main/docs/PROTOCOL.md)
- [docs/REPORT.md](https://github.com/lifengfeng05-code/changan-car-control/blob/main/docs/REPORT.md)
- [docs/BRIDGE.md](https://github.com/lifengfeng05-code/changan-car-control/blob/main/docs/BRIDGE.md)
- [tools/api_inventory.json](https://github.com/lifengfeng05-code/changan-car-control/blob/main/tools/api_inventory.json)
- [tools/control_config.json](https://github.com/lifengfeng05-code/changan-car-control/blob/main/tools/control_config.json)

本工作区还保存了下载的接口目录副本：

- [docs_API.md](C:\Users\Administrator\Documents\ChatGPT\New project\reference\changan-car-control\docs_API.md)
- [docs_PROTOCOL.md](C:\Users\Administrator\Documents\ChatGPT\New project\reference\changan-car-control\docs_PROTOCOL.md)

`docs_API.md` 中保留了公开仓库的完整 399 条接口目录，包含每条接口的方法、路径、客户端方法、参数和来源微应用。建议开发时以本文件的优先级分类为主，以该附录做逐条查阅。

---

## 23. 最小验收清单

```text
[ ] 手机验证码能发送
[ ] stageOne 返回 access_token 和 refresh_token
[ ] token 不进入日志或前端持久化
[ ] v3 车辆列表返回 carId / VIN
[ ] 车况接口按车型选对 GET/POST
[ ] 位置接口返回坐标
[ ] 诊断列表和详情可读
[ ] token 过期能刷新并重放只读请求
[ ] 40005 不被当成网络故障
[ ] 车控功能默认关闭
[ ] 车控操作有二次确认和审计
[ ] 蓝牙钥匙单独使用原生安全模块
```


---

# 附录 A：公开仓库 399 条接口完整目录

# 接口目录（由公开客户端资料整理生成）

共 **399** 个接口，来自 APK 内 34 个微应用 + 主包 `dist` 的业务代码。

> 全部接口前缀为 `ENV.baseUrl`（正式环境 `https://m.iov.changan.com.cn`）。
> 公共参数（`token` / `deviceId` / `isNev`）由 `core/http.js` 自动注入，请求头携带 `vcs-app-id`。

## AI

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| POST | `/appserver/AI/getAnswer` | `api.appserverAIGetAnswer` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/AI/getHotQuestion` | `api.appserverAIGetHotQuestion` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/AI/getTucaoContentType` | `api.appserverAIGetTucaoContentType` | ErrorAutoProjectile | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |

## api

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| POST | `/api/car/control` | `api.apiCarControl` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/car/controlAuth` | `api.apiCarControlAuth` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/car/getControlInfo` | `api.apiCarGetControlInfo` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/car/getControlInfoByTaskId` | `api.apiCarGetControlInfoByTaskId` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/car/getControlStatus` | `api.apiCarGetControlStatus` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/car/getRemainWakeupTimes` | `api.apiCarGetRemainWakeupTimes` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/car/shareDigitaKey` | `api.apiCarShareDigitaKey` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/car/wakeupTu` | `api.apiCarWakeupTu` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/device/getOtaUpgradeProcess` | `api.apiDeviceGetOtaUpgradeProcess` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/device/getTboxUpdatePackage` | `api.apiDeviceGetTboxUpdatePackage` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/device/getUpdatePackage` | `api.apiDeviceGetUpdatePackage` | ErrorAutoProjectile, deviceType, loading, toast, tuid | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/device/tboxUpdatePackageDownload` | `api.apiDeviceTboxUpdatePackageDownload` | ErrorAutoProjectile, taskId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/device/tboxUpdatePackageInstall` | `api.apiDeviceTboxUpdatePackageInstall` | ErrorAutoProjectile, taskId, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/device/updatePackageInstall` | `api.apiDeviceUpdatePackageInstall` | ErrorAutoProjectile, taskId, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/user/create` | `api.apiUserCreate` | authcode, imgPath, mobile, password, username | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/user/faceIdDelete` | `api.apiUserFaceIdDelete` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/user/getFaceIdRegisterList` | `api.apiUserGetFaceIdRegisterList` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/user/getReplyStatus` | `api.apiUserGetReplyStatus` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/user/getUserTucaoAll` | `api.apiUserGetUserTucaoAll` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/user/login` | `api.apiUserLogin` | checkCode, mobile, password, phone, refreshToken | dist, micro.cn.com.uni.authentication |
| POST | `/api/user/logout` | `api.apiUserLogout` | token | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/user/mobileLogin` | `api.apiUserMobileLogin` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/user/tucao` | `api.apiUserTucao` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/user/tucaoIsExsit` | `api.apiUserTucaoIsExsit` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/api/user/tucaoReply` | `api.apiUserTucaoReply` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/api/v2/car/get-detail-by-vin` | `api.apiV2CarGetDetailByVin` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/actives/isInvolevdActivity` | `api.app2ApiActivesIsInvolevdActivity` | ErrorAutoProjectile, activityId, carId, loading, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/ad/` | `api.app2ApiAd` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/bluetooth/auth_code` | `api.app2ApiBluetoothAuthCode` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/bluetooth/check_code` | `api.app2ApiBluetoothCheckCode` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/car-report/car-energy-trend` | `api.app2ApiCarReportCarEnergyTrend` | - | micro.cn.com.uni.carReport, micro.cn.com.uni.carReportV2 |
| GET | `/app2/api/car-report/car-report-day` | `api.app2ApiCarReportCarReportDay` | - | micro.cn.com.uni.carReport, micro.cn.com.uni.carReportV2 |
| GET | `/app2/api/car-report/car-report-month` | `api.app2ApiCarReportCarReportMonth` | - | micro.cn.com.uni.carReport |
| GET | `/app2/api/car-report/get-status` | `api.app2ApiCarReportGetStatus` | - | micro.cn.com.uni.carReport, micro.cn.com.uni.carReportV2 |
| GET | `/app2/api/car-report/getCarUseReportMonth` | `api.app2ApiCarReportGetCarUseReportMonth` | - | micro.cn.com.uni.carReportV2 |
| GET | `/app2/api/car-report/mileage-rank-like` | `api.app2ApiCarReportMileageRankLike` | - | micro.cn.com.uni.carReportV2 |
| GET | `/app2/api/car-report/mileage-rank-list` | `api.app2ApiCarReportMileageRankList` | - | micro.cn.com.uni.carReportV2 |
| GET | `/app2/api/car-report/mileage-rank-my` | `api.app2ApiCarReportMileageRankMy` | - | micro.cn.com.uni.carReportV2 |
| POST | `/app2/api/car/authUser` | `api.app2ApiCarAuthUser` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/car/checkUser` | `api.app2ApiCarCheckUser` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/car/data` | `api.app2ApiCarData` | carId, keys, query, type | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/car/detail` | `api.app2ApiCarDetail` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/car/func` | `api.app2ApiCarFunc` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/car/location` | `api.app2ApiCarLocation` | ErrorAutoProjectile, carId, loading, mapType, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/car/manual` | `api.app2ApiCarManual` | ErrorAutoProjectile, loading, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/car/perms` | `api.app2ApiCarPerms` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/car/removeUser` | `api.app2ApiCarRemoveUser` | all, carId, sharedPermId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/car/revoke` | `api.app2ApiCarRevoke` | carId, sharePermId, sharedPermId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/car/share/checkPhone` | `api.app2ApiCarShareCheckPhone` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/car/share/func` | `api.app2ApiCarShareFunc` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/car/sharerInfo` | `api.app2ApiCarSharerInfo` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/car/update` | `api.app2ApiCarUpdate` | carId, insuranceCompany, insurancePhone | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/car/users` | `api.app2ApiCarUsers` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/control/auth` | `api.app2ApiControlAuth` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/control/change-pin` | `api.app2ApiControlChangePin` | authCode, carId, newPin, pin | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/control/check-pin` | `api.app2ApiControlCheckPin` | carId, pin, usage | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/control/createPinVerifyCode` | `api.app2ApiControlCreatePinVerifyCode` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/control/execute` | `api.app2ApiControlExecute` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/control/reset-pin` | `api.app2ApiControlResetPin` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/control/set-pin` | `api.app2ApiControlSetPin` | authCode, carId, pin, usage | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/device/check` | `api.app2ApiDeviceCheck` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/device/upload` | `api.app2ApiDeviceUpload` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/file/clear-take-photo` | `api.app2ApiFileClearTakePhoto` | - | micro.cn.com.uni.remotePhoto |
| GET | `/app2/api/file/cloud` | `api.app2ApiFileCloud` | - | micro.cn.com.uni.cloudCar, micro.cn.com.uni.remotePhoto |
| GET | `/app2/api/file/delete` | `api.app2ApiFileDelete` | - | micro.cn.com.uni.cloudCar, micro.cn.com.uni.remotePhoto |
| GET | `/app2/api/file/download` | `api.app2ApiFileDownload` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/file/get-upload-url` | `api.app2ApiFileGetUploadUrl` | - | micro.cn.com.uni.authentication |
| GET | `/app2/api/file/info` | `api.app2ApiFileInfo` | - | micro.cn.com.uni.cloudCar |
| POST | `/app2/api/file/register` | `api.app2ApiFileRegister` | - | micro.cn.com.uni.cloudCar |
| GET | `/app2/api/mall/agent-list` | `api.app2ApiMallAgentList` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/mall/digital/balance` | `api.app2ApiMallDigitalBalance` | carId | micro.cn.com.uni.ushare |
| GET | `/app2/api/mall/digital/balance/app` | `api.app2ApiMallDigitalBalanceApp` | ErrorAutoProjectile, carId, loading, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/mall/digital/goods` | `api.app2ApiMallDigitalGoods` | carId | micro.cn.com.uni.ushare |
| GET | `/app2/api/mall/digital/goods/detail` | `api.app2ApiMallDigitalGoodsDetail` | carId, goodsId, limit, page, vin | micro.cn.com.uni.ushare |
| GET | `/app2/api/mall/digital/orders` | `api.app2ApiMallDigitalOrders` | carId, limit, page, vin | micro.cn.com.uni.ushare |
| GET | `/app2/api/mall/digital/orders/detail` | `api.app2ApiMallDigitalOrdersDetail` | carId, orderId, point, productId, toast, vin | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/mall/getPayInfo` | `api.app2ApiMallGetPayInfo` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/mall/order-cancel` | `api.app2ApiMallOrderCancel` | carId, car_id, orderId, order_id, userId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/oauth2login/token/stageOne` | `api.app2ApiOauth2loginTokenStageOne` | enKeyId, mobile, password, phone, refreshToken | micro.cn.com.uni.cubeScenePro, micro.cn.com.uni.drivingTrack |
| POST | `/app2/api/ocr/recognizeGeneralInvoice` | `api.app2ApiOcrRecognizeGeneralInvoice` | ErrorAutoProjectile, fileName, path, toast | micro.cn.com.uni.authentication |
| GET | `/app2/api/ota/appointment-upgrade` | `api.app2ApiOtaAppointmentUpgrade` | carId | micro.cn.com.uni.remoteUpgrade, micro.cn.com.uni.remoteUpgradeV2 |
| GET | `/app2/api/ota/get-appointment-upgrade-record` | `api.app2ApiOtaGetAppointmentUpgradeRecord` | carId | micro.cn.com.uni.remoteUpgradeV2 |
| GET | `/app2/api/ota/get-order-result` | `api.app2ApiOtaGetOrderResult` | carId | micro.cn.com.uni.remoteUpgrade |
| GET | `/app2/api/ota/get-upgrade-detail` | `api.app2ApiOtaGetUpgradeDetail` | carId, mobile | micro.cn.com.uni.carList, micro.cn.com.uni.remoteUpgrade |
| GET | `/app2/api/pay/resource-list` | `api.app2ApiPayResourceList` | carId, redeemCode | micro.cn.com.uni.remoteAnswer, micro.cn.com.uni.serviceMall |
| POST | `/app2/api/protocol/query-empower-info` | `api.app2ApiProtocolQueryEmpowerInfo` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/qp/star` | `api.app2ApiQpStar` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/realname/bind` | `api.app2ApiRealnameBind` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/rear-bluetooth/bind-bluetooth-key` | `api.app2ApiRearBluetoothBindBluetoothKey` | - | micro.cn.com.uni.keDaKey |
| GET | `/app2/api/resource/detail` | `api.app2ApiResourceDetail` | - | micro.cn.com.uni.cubeScene |
| GET | `/app2/api/resource/list` | `api.app2ApiResourceList` | brandCodes, carId, pubCode | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/security/key` | `api.app2ApiSecurityKey` | carId, pin | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/shop/advertise/query-advertise-list` | `api.app2ApiShopAdvertiseQueryAdvertiseList` | advLocationCode, appCode, carId, salesChannelCode | micro.cn.com.uni.serviceMall, micro.cn.com.uni.skinShop |
| POST | `/app2/api/shop/check-rights-by-codes` | `api.app2ApiShopCheckRightsByCodes` | carId, goodsId, redeemCode, salesChannel, salesChannelCode | micro.cn.com.uni.serviceMall, micro.cn.com.uni.skinShop |
| GET | `/app2/api/shop/get-pay-message` | `api.app2ApiShopGetPayMessage` | app_code, carId, commercial_id, currentPage, cycle_pay_agreement_id, goodsId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/shop/goods-label/get-label-by-condition` | `api.app2ApiShopGoodsLabelGetLabelByCondition` | carId, labelCode, labelType | micro.cn.com.uni.serviceMall, micro.cn.com.uni.skinShop |
| GET | `/app2/api/shop/goods/goods-check-for-app-version` | `api.app2ApiShopGoodsGoodsCheckForAppVersion` | carId, goodsId, orderId, salesChannelCode | micro.cn.com.uni.serviceMall, micro.cn.com.uni.skinShop |
| GET | `/app2/api/shop/list` | `api.app2ApiShopList` | carId, car_id, channelCode, channelName, currentPage, pageSize | micro.cn.com.uni.newUshare, micro.cn.com.uni.serviceMall |
| POST | `/app2/api/shop/order-cancel` | `api.app2ApiShopOrderCancel` | carId, currentPage, goodsId, orderId, pageSize, reason | micro.cn.com.uni.newUshare, micro.cn.com.uni.serviceMall |
| GET | `/app2/api/shop/order-delete` | `api.app2ApiShopOrderDelete` | carId, orderId, reason, userId | micro.cn.com.uni.newUshare, micro.cn.com.uni.serviceMall |
| GET | `/app2/api/shop/order-detail` | `api.app2ApiShopOrderDetail` | carId, currentPage, goodsId, orderId, pageSize, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/shop/order-place` | `api.app2ApiShopOrderPlace` | carId, goodsId, orderId, salesChannelCode | micro.cn.com.uni.newUshare, micro.cn.com.uni.serviceMall |
| GET | `/app2/api/shop/order-search` | `api.app2ApiShopOrderSearch` | carId, channelCode, channelName, currentPage, pageSize | micro.cn.com.uni.newUshare, micro.cn.com.uni.serviceMall |
| GET | `/app2/api/shop/query-goods-detail` | `api.app2ApiShopQueryGoodsDetail` | carId, goodsId, orderId, reason, salesChannelCode | micro.cn.com.uni.newUshare, micro.cn.com.uni.serviceMall |
| GET | `/app2/api/shop/query-goods-list` | `api.app2ApiShopQueryGoodsList` | advLocationCode, appCode, carId, car_id, labelCode, labelType | micro.cn.com.uni.newUshare, micro.cn.com.uni.serviceMall |
| GET | `/app2/api/shop/redeem-code/detail` | `api.app2ApiShopRedeemCodeDetail` | carId, redeemCode, salesChannel, salesChannelCode | micro.cn.com.uni.serviceMall, micro.cn.com.uni.skinShop |
| GET | `/app2/api/shop/rights/app-skin-rights-list` | `api.app2ApiShopRightsAppSkinRightsList` | advLocationCode, appCode, carId, channelCode, channelName, redeemCode | micro.cn.com.uni.serviceMall, micro.cn.com.uni.skinShop |
| POST | `/app2/api/shop/skin/skin-compound` | `api.app2ApiShopSkinSkinCompound` | advLocationCode, appCode, carId | micro.cn.com.uni.serviceMall, micro.cn.com.uni.skinShop |
| GET | `/app2/api/smart-trip/` | `api.app2ApiSmartTrip` | carId, loading | micro.cn.com.uni.oneButtonStartCreate |
| POST | `/app2/api/smart-trip/delete/` | `api.app2ApiSmartTripDelete` | - | micro.cn.com.uni.oneButtonStartCreate |
| POST | `/app2/api/smart-trip/enable-status/` | `api.app2ApiSmartTripEnableStatus` | - | micro.cn.com.uni.oneButtonStartCreate |
| POST | `/app2/api/smart-trip/execute/` | `api.app2ApiSmartTripExecute` | - | micro.cn.com.uni.oneButtonStartCreate |
| GET | `/app2/api/smart-trip/execute/status` | `api.app2ApiSmartTripExecuteStatus` | carId, taskId | micro.cn.com.uni.oneButtonStart, micro.cn.com.uni.oneButtonStartCreate |
| GET | `/app2/api/smart-trip/get-history` | `api.app2ApiSmartTripGetHistory` | carId | micro.cn.com.uni.oneButtonStartCreate |
| GET | `/app2/api/smart-trip/list` | `api.app2ApiSmartTripList` | carId, loading, toast | micro.cn.com.uni.oneButtonStart, micro.cn.com.uni.oneButtonStartCreate |
| GET | `/app2/api/store-lottery/award-list` | `api.app2ApiStoreLotteryAwardList` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/store-lottery/award-record` | `api.app2ApiStoreLotteryAwardRecord` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/store-lottery/draw` | `api.app2ApiStoreLotteryDraw` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/store-lottery/event-award-record` | `api.app2ApiStoreLotteryEventAwardRecord` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/store-lottery/event-list` | `api.app2ApiStoreLotteryEventList` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/store-lottery/get-detail` | `api.app2ApiStoreLotteryGetDetail` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/store-lottery/surplus-times` | `api.app2ApiStoreLotterySurplusTimes` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/store-lottery/whether-add-times` | `api.app2ApiStoreLotteryWhetherAddTimes` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/trajectory/delete` | `api.app2ApiTrajectoryDelete` | carId, endDate, id, protocolCode, sourceName, startDate | micro.cn.com.uni.drivingTrack |
| GET | `/app2/api/trajectory/detail` | `api.app2ApiTrajectoryDetail` | carId, coordType, endTime, id, startTime | micro.cn.com.uni.drivingTrack |
| GET | `/app2/api/trajectory/drive-experience` | `api.app2ApiTrajectoryDriveExperience` | carId | micro.cn.com.uni.drivingTrack |
| GET | `/app2/api/trajectory/enable` | `api.app2ApiTrajectoryEnable` | carId, coordType, id | micro.cn.com.uni.drivingTrack |
| GET | `/app2/api/trajectory/list` | `api.app2ApiTrajectoryList` | carId, coordType, endDate, endTime, id, startDate | micro.cn.com.uni.drivingTrack |
| GET | `/app2/api/trajectory/range-by-date` | `api.app2ApiTrajectoryRangeByDate` | carId, endDate, endTime, id, startDate, startTime | micro.cn.com.uni.drivingTrack |
| POST | `/app2/api/trajectory/status` | `api.app2ApiTrajectoryStatus` | carId, enKeyId, password, phone, refreshToken | micro.cn.com.uni.drivingTrack |
| GET | `/app2/api/user-profile/get-profile` | `api.app2ApiUserProfileGetProfile` | - | micro.cn.com.uni.sentinelMode |
| POST | `/app2/api/user-profile/update-profile` | `api.app2ApiUserProfileUpdateProfile` | - | micro.cn.com.uni.sentinelMode |
| POST | `/app2/api/user/cars` | `api.app2ApiUserCars` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/user/info/by-mobile` | `api.app2ApiUserInfoByMobile` | carId, mobile | micro.cn.com.uni.carList |
| POST | `/app2/api/user/login/code` | `api.app2ApiUserLoginCode` | mobile | micro.cn.com.uni.cubeScenePro, micro.cn.com.uni.drivingTrack |
| GET | `/app2/api/v2/car/authCar` | `api.app2ApiV2CarAuthCar` | carId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/v2/car/delete-history-by-id` | `api.app2ApiV2CarDeleteHistoryById` | carId, sharePermId | micro.cn.com.uni.carList |
| GET | `/app2/api/v2/car/getSharerInfo` | `api.app2ApiV2CarGetSharerInfo` | carId, sharedPermId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/v2/car/perms` | `api.app2ApiV2CarPerms` | carId, sharedPermId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/v2/car/share/func` | `api.app2ApiV2CarShareFunc` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/v2/car/users` | `api.app2ApiV2CarUsers` | carId, type | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/v2/control/preset` | `api.app2ApiV2ControlPreset` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/v2/control/wifi-setting` | `api.app2ApiV2ControlWifiSetting` | carId, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/v2/pin/get-pin-set` | `api.app2ApiV2PinGetPinSet` | carId, mobile, usage | micro.cn.com.uni.carList |
| GET | `/app2/api/v2/pin/update-pin-set` | `api.app2ApiV2PinUpdatePinSet` | - | micro.cn.com.uni.carList |
| POST | `/app2/api/v2/real-name-auth/bind` | `api.app2ApiV2RealNameAuthBind` | loading, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/v2/real-name-auth/check-car` | `api.app2ApiV2RealNameAuthCheckCar` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/v2/real-name-auth/check-ticket` | `api.app2ApiV2RealNameAuthCheckTicket` | istoken | micro.cn.com.uni.authentication |
| GET | `/app2/api/v2/real-name-auth/get-live-result` | `api.app2ApiV2RealNameAuthGetLiveResult` | - | micro.cn.com.uni.authentication |
| POST | `/app2/api/v2/real-name-auth/get-live-type?token=` | `api.app2ApiV2RealNameAuthGetLiveTypeToken` | - | micro.cn.com.uni.authentication |
| GET | `/app2/api/v2/real-name-auth/get-supplement-cert-info` | `api.app2ApiV2RealNameAuthGetSupplementCertInfo` | - | micro.cn.com.uni.authentication |
| GET | `/app2/api/v2/real-name-auth/get-supplement-list` | `api.app2ApiV2RealNameAuthGetSupplementList` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carList |
| GET | `/app2/api/v2/real-name-auth/get-supplement-status` | `api.app2ApiV2RealNameAuthGetSupplementStatus` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/v2/real-name-auth/get-text` | `api.app2ApiV2RealNameAuthGetText` | - | micro.cn.com.uni.authentication |
| POST | `/app2/api/v2/real-name-auth/supplement-real-name` | `api.app2ApiV2RealNameAuthSupplementRealName` | loading, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/v2/real-name-auth/unbind-second-car` | `api.app2ApiV2RealNameAuthUnbindSecondCar` | - | micro.cn.com.uni.authentication |
| POST | `/app2/api/v2/script-card/updateResp` | `api.app2ApiV2ScriptCardUpdateResp` | - | micro.cn.com.uni.cubeScene |
| POST | `/app2/api/v2/script/add` | `api.app2ApiV2ScriptAdd` | carId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/v2/script/addOrUpdate` | `api.app2ApiV2ScriptAddOrUpdate` | - | micro.cn.com.uni.cubeScene |
| POST | `/app2/api/v2/script/addorupdate` | `api.app2ApiV2ScriptAddorupdate` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/v2/script/batchDel` | `api.app2ApiV2ScriptBatchDel` | carId | micro.cn.com.uni.cubeScenePro |
| GET | `/app2/api/v2/script/capacity` | `api.app2ApiV2ScriptCapacity` | carId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/v2/script/cmd/tree` | `api.app2ApiV2ScriptCmdTree` | carId | micro.cn.com.uni.cubeScene, micro.cn.com.uni.cubeScenePro |
| POST | `/app2/api/v2/script/copyFromSys` | `api.app2ApiV2ScriptCopyFromSys` | carId | micro.cn.com.uni.cubeScenePro |
| POST | `/app2/api/v2/script/del` | `api.app2ApiV2ScriptDel` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/v2/script/edit` | `api.app2ApiV2ScriptEdit` | carId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/v2/script/enable` | `api.app2ApiV2ScriptEnable` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/v2/script/event/tree` | `api.app2ApiV2ScriptEventTree` | carId | micro.cn.com.uni.cubeScene, micro.cn.com.uni.cubeScenePro |
| POST | `/app2/api/v2/script/get-describe-model` | `api.app2ApiV2ScriptGetDescribeModel` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/v2/script/myList` | `api.app2ApiV2ScriptMyList` | carId | micro.cn.com.uni.cubeScene, micro.cn.com.uni.cubeScenePro |
| POST | `/app2/api/v2/script/mylist` | `api.app2ApiV2ScriptMylist` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/v2/script/order` | `api.app2ApiV2ScriptOrder` | carId | micro.cn.com.uni.cubeScene, micro.cn.com.uni.cubeScenePro |
| POST | `/app2/api/v2/script/orderby` | `api.app2ApiV2ScriptOrderby` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/v2/script/params` | `api.app2ApiV2ScriptParams` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/v2/script/properties/dynamic/tree` | `api.app2ApiV2ScriptPropertiesDynamicTree` | carId | micro.cn.com.uni.cubeScene, micro.cn.com.uni.cubeScenePro |
| POST | `/app2/api/v2/script/setAuto` | `api.app2ApiV2ScriptSetAuto` | - | micro.cn.com.uni.cubeScenePro |
| GET | `/app2/api/v2/script/specialList` | `api.app2ApiV2ScriptSpecialList` | - | micro.cn.com.uni.cubeScenePro |
| GET | `/app2/api/v2/script/sysList` | `api.app2ApiV2ScriptSysList` | - | micro.cn.com.uni.cubeScenePro |
| POST | `/app2/api/v2/script/update-description` | `api.app2ApiV2ScriptUpdateDescription` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app2/api/v2/script/updateCheck` | `api.app2ApiV2ScriptUpdateCheck` | - | micro.cn.com.uni.cubeScene |
| POST | `/app2/api/v2/script/updateDescription` | `api.app2ApiV2ScriptUpdateDescription` | - | micro.cn.com.uni.cubeScene |
| POST | `/app2/api/v2/script/updateResp` | `api.app2ApiV2ScriptUpdateResp` | - | micro.cn.com.uni.cubeScene |
| POST | `/app2/api/v2/security-guard/add-accredit` | `api.app2ApiV2SecurityGuardAddAccredit` | - | micro.cn.com.uni.securityGuard |
| POST | `/app2/api/v2/security-guard/get-accredit` | `api.app2ApiV2SecurityGuardGetAccredit` | - | micro.cn.com.uni.securityGuard |
| POST | `/app2/api/v2/security-guard/update-accredit` | `api.app2ApiV2SecurityGuardUpdateAccredit` | - | micro.cn.com.uni.securityGuard |
| POST | `/app2/api/v2/security-guard/update-scenario` | `api.app2ApiV2SecurityGuardUpdateScenario` | - | micro.cn.com.uni.securityGuard |
| GET | `/app2/api/v2/security/key` | `api.app2ApiV2SecurityKey` | carId, pin | dist, micro.cn.com.uni.carList |
| POST | `/app2/api/v3/car/auth-car` | `api.app2ApiV3CarAuthCar` | carId | micro.cn.com.uni.carList |
| POST | `/app2/api/v3/car/share/func` | `api.app2ApiV3CarShareFunc` | carId | micro.cn.com.uni.carList |
| GET | `/app2/api/v3/car/share/limit` | `api.app2ApiV3CarShareLimit` | all, carId, sharedPermId | micro.cn.com.uni.carList |
| POST | `/app2/api/v3/control/change-pin` | `api.app2ApiV3ControlChangePin` | usage | micro.cn.com.uni.carList |
| POST | `/app2/api/v3/optimized/user/cars-search` | `api.app2ApiV3OptimizedUserCarsSearch` | brandCodes, carId, pubCode | micro.cn.com.uni.carList |
| GET | `/app2/api/v3/real-name-auth/filedown/` | `api.app2ApiV3RealNameAuthFiledown` | - | dist |
| GET | `/app2/api/v3/real-name-auth/getLiveRes` | `api.app2ApiV3RealNameAuthGetLiveRes` | - | dist |
| POST | `/app2/api/v3/real-name-auth/getLivingCheckUrl?token=` | `api.app2ApiV3RealNameAuthGetLivingCheckUrlToken` | - | dist |
| GET | `/app2/api/v3/real-name-auth/getProtocol` | `api.app2ApiV3RealNameAuthGetProtocol` | - | dist |
| GET | `/app2/api/v3/real-name-auth/getRealNameRecord` | `api.app2ApiV3RealNameAuthGetRealNameRecord` | - | dist |
| GET | `/app2/api/v3/real-name-auth/vinCheck` | `api.app2ApiV3RealNameAuthVinCheck` | - | dist |
| GET | `/app2/api/v3/real-name-auth/vinCheckSecondHand` | `api.app2ApiV3RealNameAuthVinCheckSecondHand` | - | dist |
| GET | `/app2/api/v3/user/cars-by-brand-codes` | `api.app2ApiV3UserCarsByBrandCodes` | ErrorAutoProjectile, brandCode, brandCodes, enKeyId, loading, password | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app2/api/v3/user/cars-by-brand-codes-paged` | `api.app2ApiV3UserCarsByBrandCodesPaged` | brandCodes | micro.cn.com.uni.carList |
| POST | `/app2/api/v5/control/get-pin-expiration` | `api.app2ApiV5ControlGetPinExpiration` | - | micro.cn.com.uni.carList |
| GET | `/app2/api/v5/control/set-pin-expiration` | `api.app2ApiV5ControlSetPinExpiration` | carId | micro.cn.com.uni.carList |
| POST | `/appauth/api/v2/user/sercret-login-solid` | `api.appauthApiV2UserSercretLoginSolid` | carId, enKeyId, mobile, password, phone, refreshToken | micro.cn.com.uni.cubeScenePro, micro.cn.com.uni.drivingTrack |
| POST | `/appserver/api/appLog/recordAppLogWithToken` | `api.appserverApiAppLogRecordAppLogWithToken` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/appResource/get3dCarResource` | `api.appserverApiAppResourceGet3dCarResource` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/appResource/getExchangeCodeAllowance` | `api.appserverApiAppResourceGetExchangeCodeAllowance` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/appShare/create` | `api.appserverApiAppShareCreate` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/car/addDemoCar` | `api.appserverApiCarAddDemoCar` | loading | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/car/checkPin` | `api.appserverApiCarCheckPin` | ErrorAutoProjectile, carId, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/car/findPin` | `api.appserverApiCarFindPin` | authCode, carId, cerCode, cerType | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/car/getFreeProduct` | `api.appserverApiCarGetFreeProduct` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/appserver/api/car/getOilTypeList` | `api.appserverApiCarGetOilTypeList` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/car/isCorrectPin` | `api.appserverApiCarIsCorrectPin` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/car/sendActiveSMS` | `api.appserverApiCarSendActiveSMS` | carId, loading | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/car/setPin` | `api.appserverApiCarSetPin` | authCode, carId, password, pin, type | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/carDriveInfoCount/geCarDriveInfoByUser` | `api.appserverApiCarDriveInfoCountGeCarDriveInfoByUser` | ErrorAutoProjectile, carId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/appserver/api/carDriveInfoCount/setDrivingHistroyClose` | `api.appserverApiCarDriveInfoCountSetDrivingHistroyClose` | vin | micro.cn.com.uni.carList |
| POST | `/appserver/api/carDriveInfoCount/setDrivingHistroyCloseWithPin` | `api.appserverApiCarDriveInfoCountSetDrivingHistroyCloseWithPin` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/carSeries/getCarSeriesByParentsId` | `api.appserverApiCarSeriesGetCarSeriesByParentsId` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/carSeries/getFileSource` | `api.appserverApiCarSeriesGetFileSource` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/carSeries/getRootCarSeries` | `api.appserverApiCarSeriesGetRootCarSeries` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/carcheck/getAllCheckItem` | `api.appserverApiCarcheckGetAllCheckItem` | ErrorAutoProjectile, carId, loading | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/carcheck/getCheckResult` | `api.appserverApiCarcheckGetCheckResult` | carId, loading | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/cardata/getCarLocation` | `api.appserverApiCardataGetCarLocation` | ErrorAutoProjectile, carId, loading, mapType, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/cardata/getRankPercentByMileage` | `api.appserverApiCardataGetRankPercentByMileage` | ErrorAutoProjectile, histroyDate, mileage | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/cardata/historyTrackDetail` | `api.appserverApiCardataHistoryTrackDetail` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/config/getBaseConfig` | `api.appserverApiConfigGetBaseConfig` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/appserver/api/dealer/getCities` | `api.appserverApiDealerGetCities` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/destination/create` | `api.appserverApiDestinationCreate` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/destination/weChatShared` | `api.appserverApiDestinationWeChatShared` | ErrorAutoProjectile, destId, friendId, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/device/getDeviceInfoByVin` | `api.appserverApiDeviceGetDeviceInfoByVin` | deviceType, loading, toast, vin | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/device/getDeviceListByCarId` | `api.appserverApiDeviceGetDeviceListByCarId` | ErrorAutoProjectile, carId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/device/getDeviceListByCarIdWithHu` | `api.appserverApiDeviceGetDeviceListByCarIdWithHu` | ErrorAutoProjectile, carId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/appserver/api/device/getEnCodeTerminalWifiSetting` | `api.appserverApiDeviceGetEnCodeTerminalWifiSetting` | carId, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/device/getTerminalWifiSetting` | `api.appserverApiDeviceGetTerminalWifiSetting` | carId, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/device/unbind` | `api.appserverApiDeviceUnbind` | authCode, carId, phone, tuid | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/fence/cancelFenceNew` | `api.appserverApiFenceCancelFenceNew` | ErrorAutoProjectile, carId, fenceId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/fence/getFencelist` | `api.appserverApiFenceGetFencelist` | ErrorAutoProjectile, carId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/fence/setFenceNew` | `api.appserverApiFenceSetFenceNew` | ErrorAutoProjectile, carId, fenceId, fenceName | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/file/deleteByUserIdAndCarId` | `api.appserverApiFileDeleteByUserIdAndCarId` | - | micro.cn.com.uni.remotePhoto |
| POST | `/appserver/api/file/getMediaFilesByTaskId` | `api.appserverApiFileGetMediaFilesByTaskId` | - | micro.cn.com.uni.remotePhoto |
| POST | `/appserver/api/file/getMediaFilesByUserIdAndCarId` | `api.appserverApiFileGetMediaFilesByUserIdAndCarId` | - | micro.cn.com.uni.remotePhoto |
| POST | `/appserver/api/file/removeFileByRecordIds` | `api.appserverApiFileRemoveFileByRecordIds` | - | micro.cn.com.uni.remotePhoto |
| POST | `/appserver/api/free/getTopUser` | `api.appserverApiFreeGetTopUser` | loading | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/appserver/api/huservice/deleteOrder` | `api.appserverApiHuserviceDeleteOrder` | carId, orderId, toast, userId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/appserver/api/huservice/orderDetails` | `api.appserverApiHuserviceOrderDetails` | carId, orderId, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/huservice/purchaseGoods` | `api.appserverApiHuservicePurchaseGoods` | carId, point, productId, vin | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/huservice/queryPointBalance` | `api.appserverApiHuserviceQueryPointBalance` | carId, dealer, productId, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/im/userAdd` | `api.appserverApiImUserAdd` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/index/getCarData` | `api.appserverApiIndexGetCarData` | ErrorAutoProjectile, carId, loading | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/information/deleteInfoByTime` | `api.appserverApiInformationDeleteInfoByTime` | actionType, endTime, infoTrackId, infoTypeFullPath, logId, readStatus | micro.cn.com.uni.carMessage |
| POST | `/appserver/api/information/deleteInfoByTrackIds` | `api.appserverApiInformationDeleteInfoByTrackIds` | actionType, endTime, infoTrackId, limit, page, readStatus | micro.cn.com.uni.carMessage |
| GET | `/appserver/api/information/getAllLatestInfo` | `api.appserverApiInformationGetAllLatestInfo` | actionType, endTime, infoTypeFullPath, startTime | micro.cn.com.uni.carMessage |
| POST | `/appserver/api/information/getUnReadInfoNumber` | `api.appserverApiInformationGetUnReadInfoNumber` | actionType, carId, loading | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/information/pageReceiverInfo` | `api.appserverApiInformationPageReceiverInfo` | actionType, endTime, infoTypeFullPath, limit, page, startTime | micro.cn.com.uni.carMessage |
| POST | `/appserver/api/information/updateInformationStatus` | `api.appserverApiInformationUpdateInformationStatus` | actionType, endTime, infoTrackId, infoTypeFullPath, readStatus, startTime | micro.cn.com.uni.carMessage |
| GET | `/appserver/api/information/updateReadStatusByTime` | `api.appserverApiInformationUpdateReadStatusByTime` | actionType, endTime, infoTypeFullPath, startTime | micro.cn.com.uni.carMessage |
| POST | `/appserver/api/insurance/getList` | `api.appserverApiInsuranceGetList` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/intelligence/getAnswerNew` | `api.appserverApiIntelligenceGetAnswerNew` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/intelligence/getEvaluation` | `api.appserverApiIntelligenceGetEvaluation` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/appserver/api/intelligence/getIncallData` | `api.appserverApiIntelligenceGetIncallData` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/intelligence/getNoAnswer` | `api.appserverApiIntelligenceGetNoAnswer` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/appserver/api/intelligence/xiaoanHomePageCollocation` | `api.appserverApiIntelligenceXiaoanHomePageCollocation` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/jd/activeAndBindDevice` | `api.appserverApiJdActiveAndBindDevice` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/maintenance/delete` | `api.appserverApiMaintenanceDelete` | maintenanceId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/manual/getAllManualNew` | `api.appserverApiManualGetAllManualNew` | ErrorAutoProjectile, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/manual/getMyManualNew` | `api.appserverApiManualGetMyManualNew` | ErrorAutoProjectile, loading, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/oauth/wt/getBindStaus` | `api.appserverApiOauthWtGetBindStaus` | ErrorAutoProjectile, appCode, toast, token | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/ota/clients/cancelOrderUpgrade` | `api.appserverApiOtaClientsCancelOrderUpgrade` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/ota/clients/editOrderUpgradeTime` | `api.appserverApiOtaClientsEditOrderUpgradeTime` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/ota/clients/getLatestOrderHistoryRecord` | `api.appserverApiOtaClientsGetLatestOrderHistoryRecord` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/ota/clients/getOrderUpgrade` | `api.appserverApiOtaClientsGetOrderUpgrade` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/ota/clients/getRemoteUpgradeList` | `api.appserverApiOtaClientsGetRemoteUpgradeList` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/ota/clients/getUpgradeInfo` | `api.appserverApiOtaClientsGetUpgradeInfo` | loading, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/ota/clients/immediateInstall` | `api.appserverApiOtaClientsImmediateInstall` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/ota/clients/orderUpgrade` | `api.appserverApiOtaClientsOrderUpgrade` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/rank/getRankList` | `api.appserverApiRankGetRankList` | loading | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/share/createShare` | `api.appserverApiShareCreateShare` | ErrorAutoProjectile, carId, histroyDate, routerPermittion | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/sms/getImageCode` | `api.appserverApiSmsGetImageCode` | ErrorAutoProjectile | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/sms/sendVerifyCodeWithImage` | `api.appserverApiSmsSendVerifyCodeWithImage` | ErrorAutoProjectile, imageCode, imageId, mobile, usage | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/third/getBindingStatus` | `api.appserverApiThirdGetBindingStatus` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/third/thirdAcountUnbind` | `api.appserverApiThirdThirdAcountUnbind` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/appserver/api/user/checkCar` | `api.appserverApiUserCheckCar` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/user/checkPhone` | `api.appserverApiUserCheckPhone` | loading, mobile, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/user/createStepOne` | `api.appserverApiUserCreateStepOne` | authCode, mobile | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/user/createStepTwo` | `api.appserverApiUserCreateStepTwo` | mobile, password | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/user/createStepTwoSecret` | `api.appserverApiUserCreateStepTwoSecret` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/user/deleteBindCarList` | `api.appserverApiUserDeleteBindCarList` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/user/findPassword` | `api.appserverApiUserFindPassword` | ErrorAutoProjectile, authCode, password, phone | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/user/findPasswordStepOne` | `api.appserverApiUserFindPasswordStepOne` | authCode, mobile | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/user/findPasswordStepTwo` | `api.appserverApiUserFindPasswordStepTwo` | authCode, mobile, password | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/user/findPasswordStepTwoSecret` | `api.appserverApiUserFindPasswordStepTwoSecret` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/user/getBindCarList` | `api.appserverApiUserGetBindCarList` | ErrorAutoProjectile, loading, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/user/getUserInfoByToken` | `api.appserverApiUserGetUserInfoByToken` | - | DevApp |
| POST | `/appserver/api/user/unbindCar` | `api.appserverApiUserUnbindCar` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/user/updatePasswordBytoken` | `api.appserverApiUserUpdatePasswordBytoken` | newPassword, password | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/user/updatePhone` | `api.appserverApiUserUpdatePhone` | checkNum, newPhoneNum, password, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/violation/getCarWarn` | `api.appserverApiViolationGetCarWarn` | cityid, enginenumber, framenumber, platenum | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/violation/getCarWarnByAuth` | `api.appserverApiViolationGetCarWarnByAuth` | authcode, carid, cityid | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/appserver/api/violation/getCityList` | `api.appserverApiViolationGetCityList` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `app2/api/resource/list` | `api.app2ApiResourceList` | carId, loading, pubCode, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `app2/api/v2/car/users-history` | `api.app2ApiV2CarUsersHistory` | all, carId, sharePermId, sharedPermId | micro.cn.com.uni.carList |
| POST | `appserver/api/cardata/getAllCarPreSettingOptions` | `api.appserverApiCardataGetAllCarPreSettingOptions` | carId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `appserver/api/cardata/setAllCarPreSettingOptions` | `api.appserverApiCardataSetAllCarPreSettingOptions` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `appserver/api/file/getMediaFilesByTaskId` | `api.appserverApiFileGetMediaFilesByTaskId` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `appserver/api/file/getMediaFilesByUserIdAndCarId` | `api.appserverApiFileGetMediaFilesByUserIdAndCarId` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `appserver/api/file/removeFileByRecordIds` | `api.appserverApiFileRemoveFileByRecordIds` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `appserver/api/help/list` | `api.appserverApiHelpList` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `appserver/api/intelligence/getAppLnkByCarId` | `api.appserverApiIntelligenceGetAppLnkByCarId` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `appserver/api/user/renewalToken` | `api.appserverApiUserRenewalToken` | token | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `appserver/api/weather/getWeather` | `api.appserverApiWeatherGetWeather` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |

## app

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| GET | `/app/api/1.0/server/host?loginName=` | `api.appApi10ServerHostLoginName` | ErrorAutoProjectile, loading, toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |

## appService

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| POST | `/appService/btKey/bindCar` | `api.appserviceBtKeyBindCar` | - | DevApp |
| POST | `/appService/btKey/getCheckCode` | `api.appserviceBtKeyGetCheckCode` | - | DevApp |
| POST | `/appService/btKey/getSN` | `api.appserviceBtKeyGetSN` | - | DevApp |
| POST | `/appService/btKey/syncUser` | `api.appserviceBtKeySyncUser` | - | DevApp |
| POST | `/appService/face/getAllUser` | `api.appserviceFaceGetAllUser` | - | DevApp |

## cac

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| POST | `/cac/api/v1/oauth2/refresh_token` | `api.cacApiV1Oauth2RefreshToken` | - | DevApp |
| GET | `/cac/api/v1/oauth2/refresh_token?client_id=bce34639784c4b159e7ebeda9a5d13bb&refresh_token=` | `api.cacApiV1Oauth2RefreshTokenClientIdBce34639784c4b159e7ebeda9a5d13bbRefreshToken` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |

## content-api

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| GET | `/app-apigw/content-api/api/v1/protocol/query-protocol-empower-info` | `api.appApigwContentApiApiV1ProtocolQueryProtocolEmpowerInfo` | carId, cycle_pay_agreement_id, endDate, id, protocolCode, sourceName | micro.cn.com.uni.drivingTrack, micro.cn.com.uni.newUshare |

## dg

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| POST | `/dg/app/api/check/details` | `api.dgAppApiCheckDetails` | carId, checkId | micro.cn.com.uni.cartestNew |
| POST | `/dg/app/api/check/list` | `api.dgAppApiCheckList` | carId, checkId | micro.cn.com.uni.cartestNew |
| GET | `/dg/app/api/check/pressure-health` | `api.dgAppApiCheckPressureHealth` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/dg/app/api/check/result` | `api.dgAppApiCheckResult` | carId, loading | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |

## driverCenter

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| POST | `/driverCenter/etc/app/api/getCmdResult` | `api.drivercenterEtcAppApiGetCmdResult` | - | DevApp |
| POST | `/driverCenter/etc/app/api/queryEtcShowFlag` | `api.drivercenterEtcAppApiQueryEtcShowFlag` | vin | micro.cn.com.uni.carList |
| GET | `/driverCenter/etc/app/api/queryEtcStatus` | `api.drivercenterEtcAppApiQueryEtcStatus` | cmdType, userToken, vin | micro.cn.com.uni.carList |
| POST | `/driverCenter/etc/app/api/sendMsgVersionTwo` | `api.drivercenterEtcAppApiSendMsgVersionTwo` | - | DevApp |
| POST | `/driverCenter/etc/app/api/signVersionTwo` | `api.drivercenterEtcAppApiSignVersionTwo` | - | DevApp |
| POST | `/driverCenter/etc/app/api/smsCode` | `api.drivercenterEtcAppApiSmsCode` | - | DevApp |
| POST | `/driverCenter/etc/app/api/submitOrder` | `api.drivercenterEtcAppApiSubmitOrder` | - | DevApp |
| POST | `/driverCenter/etc/credential/getCredentialInfo` | `api.drivercenterEtcCredentialGetCredentialInfo` | - | DevApp |
| POST | `/driverCenter/etc/credential/save` | `api.drivercenterEtcCredentialSave` | - | DevApp |
| POST | `/driverCenter/etc/uploadImg` | `api.drivercenterEtcUploadImg` | - | DevApp |

## fmto

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| GET | `/app-apigw/fmto/api/v3.1/maintain/app/carConfig` | `api.appApigwFmtoApiV31MaintainAppCarConfig` | appVersion, carId, vin | micro.cn.com.uni.maintainNew |
| GET | `/app-apigw/fmto/api/v3.1/maintain/check` | `api.appApigwFmtoApiV31MaintainCheck` | itemCode, vin | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app-apigw/fmto/api/v3.1/maintain/item` | `api.appApigwFmtoApiV31MaintainItem` | itemCode, vin | micro.cn.com.uni.maintainNew |
| GET | `/app-apigw/fmto/api/v3.1/maintain/manual` | `api.appApigwFmtoApiV31MaintainManual` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/app-apigw/fmto/api/v3.1/maintain/records/create` | `api.appApigwFmtoApiV31MaintainRecordsCreate` | appVersion, carId, token, vin | micro.cn.com.uni.maintainNew |
| POST | `/app-apigw/fmto/api/v3.1/maintain/records/update` | `api.appApigwFmtoApiV31MaintainRecordsUpdate` | appVersion, carId, token, vin | micro.cn.com.uni.maintainNew |

## mt

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| POST | `/mt/uc/api/maintenance/delete` | `api.mtUcApiMaintenanceDelete` | appVersion, carId, currentPage, historyId, pageSize, xGlobalId | micro.cn.com.uni.maintainNew |
| GET | `/mt/uc/api/maintenance/history` | `api.mtUcApiMaintenanceHistory` | carId, currentPage, pageSize, vin, xGlobalId | micro.cn.com.uni.maintainNew |
| GET | `/mt/uc/api/maintenance/next` | `api.mtUcApiMaintenanceNext` | appVersion, carId | micro.cn.com.uni.maintainNew |
| GET | `/mt/uc/api/maintenance/selectInitItem` | `api.mtUcApiMaintenanceSelectInitItem` | appVersion, carId, historyId | micro.cn.com.uni.maintainNew |
| GET | `/mt/uc/api/trade/date` | `api.mtUcApiTradeDate` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/mt/uc/api/trade/dealer/adviser` | `api.mtUcApiTradeDealerAdviser` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/mt/uc/api/trade/dealer/list` | `api.mtUcApiTradeDealerList` | appVersion, carId | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/mt/uc/api/trade/list` | `api.mtUcApiTradeList` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/mt/uc/api/trade/lock` | `api.mtUcApiTradeLock` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/mt/uc/api/trade/order` | `api.mtUcApiTradeOrder` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/mt/uc/api/trade/order/cancel` | `api.mtUcApiTradeOrderCancel` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/mt/uc/api/trade/order/detail` | `api.mtUcApiTradeOrderDetail` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/mt/uc/api/trade/order/list` | `api.mtUcApiTradeOrderList` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/mt/uc/api/trade/time` | `api.mtUcApiTradeTime` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |

## oauth

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| POST | `/oauth/api/tencent_aic/cancelQrCodeOauth` | `api.oauthApiTencentAicCancelQrCodeOauth` | qrcodeId | micro.cn.com.uni.tencentCar |
| POST | `/oauth/api/tencent_aic/confirmLogin` | `api.oauthApiTencentAicConfirmLogin` | ErrorAutoProjectile, appCode, qrcodeId, toast, token | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/oauth/token` | `api.oauthToken` | client_id, client_secret, grant_type | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |

## open

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| POST | `/open/api/v2/car/control/notify_nav` | `api.openApiV2CarControlNotifyNav` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |

## openService

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| POST | `/openService/oscarcontrol/car/api/V2/carControl` | `api.openserviceOscarcontrolCarApiV2CarControl` | - | micro.cn.com.uni.carList |
| GET | `/openService/oscarcontrol/car/api/V2/getTaskIdResult` | `api.openserviceOscarcontrolCarApiV2GetTaskIdResult` | - | micro.cn.com.uni.carList |
| GET | `/openService/oscarcontrol/car/api/car-condition-map/query` | `api.openserviceOscarcontrolCarApiCarConditionMapQuery` | cmdType, userToken, vin | micro.cn.com.uni.carList |

## orchestrate

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| GET | `/app-apigw/orchestrate/api/smart-trip/vehicle/v1.0/list` | `api.appApigwOrchestrateApiSmartTripVehicleV10List` | carId, loading | micro.cn.com.uni.oneButtonStart |

## ota

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| POST | `/ota/api/clients/apk/info` | `api.otaApiClientsApkInfo` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/ota/api/clients/apk/versionFeature` | `api.otaApiClientsApkVersionFeature` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/ota/api/clients/apps/download` | `api.otaApiClientsAppsDownload` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/ota/api/clients/apps/modules` | `api.otaApiClientsAppsModules` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/ota/api/clients/apps/validate` | `api.otaApiClientsAppsValidate` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/ota/api/clients/modules/download` | `api.otaApiClientsModulesDownload` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |

## pages

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| POST | `/pages/index/index` | `api.pagesIndexIndex` | - | dist |
| POST | `/pages/modules/` | `api.pagesModules` | - | dist |
| POST | `/pages/modules/certificationLog/index` | `api.pagesModulesCertificationLogIndex` | - | dist |
| POST | `/pages/modules/commonProblem/index` | `api.pagesModulesCommonProblemIndex` | - | dist |
| POST | `/pages/modules/companyCompleteInfo/index` | `api.pagesModulesCompanyCompleteInfoIndex` | - | dist |
| POST | `/pages/modules/completeInfo/index` | `api.pagesModulesCompleteInfoIndex` | - | dist |
| POST | `/pages/modules/infoAudition/index?num=` | `api.pagesModulesInfoAuditionIndexNum` | - | dist |
| POST | `/pages/modules/personCertification/index` | `api.pagesModulesPersonCertificationIndex` | - | dist |
| POST | `/pages/modules/signAgreement/index` | `api.pagesModulesSignAgreementIndex` | - | dist |
| POST | `/pages/modules/signAgreement/signCanvas/index` | `api.pagesModulesSignAgreementSignCanvasIndex` | - | dist |

## shop

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| POST | `/app-apigw/shop/api/v1/app/pay/cycle-pay/agreement-apply` | `api.appApigwShopApiV1AppPayCyclePayAgreementApply` | app_code, commercial_id | micro.cn.com.uni.newUshare, micro.cn.com.uni.serviceMall |
| GET | `/app-apigw/shop/api/v1/app/pay/cycle-pay/check-agreement-condition` | `api.appApigwShopApiV1AppPayCyclePayCheckAgreementCondition` | - | micro.cn.com.uni.newUshare, micro.cn.com.uni.serviceMall |
| GET | `/app-apigw/shop/api/v1/app/pay/cycle-pay/query-agreement-detail` | `api.appApigwShopApiV1AppPayCyclePayQueryAgreementDetail` | cycle_pay_agreement_id, user_id | micro.cn.com.uni.newUshare, micro.cn.com.uni.serviceMall |
| GET | `/app-apigw/shop/api/v1/app/pay/cycle-pay/query-agreement-list` | `api.appApigwShopApiV1AppPayCyclePayQueryAgreementList` | carId | micro.cn.com.uni.newUshare |
| POST | `/app-apigw/shop/api/v1/app/pay/cycle-pay/un-agreement-apply` | `api.appApigwShopApiV1AppPayCyclePayUnAgreementApply` | car_id, page_num, page_size, user_id | micro.cn.com.uni.newUshare |
| GET | `/app-apigw/shop/api/v1/app/pay/query-pay-method-by-commercial` | `api.appApigwShopApiV1AppPayQueryPayMethodByCommercial` | app_code, carId, commercial_id, redeemCode | micro.cn.com.uni.newUshare, micro.cn.com.uni.serviceMall |
| GET | `/app-apigw/shop/api/v1/app/redeem-code/consume` | `api.appApigwShopApiV1AppRedeemCodeConsume` | carId, redeemCode, salesChannel | micro.cn.com.uni.serviceMall, micro.cn.com.uni.skinShop |
| POST | `/app-apigw/shop/api/v1/app/rights/carrier-data/balance-list` | `api.appApigwShopApiV1AppRightsCarrierDataBalanceList` | carId, car_id | micro.cn.com.uni.newUshare, micro.cn.com.uni.serviceMall |

## vot-api-server

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| POST | `/app-apigw/vot-api-server/api/product/getProtocolTypeByCarId` | `api.appApigwVotApiServerApiProductGetProtocolTypeByCarId` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| POST | `/app-apigw/vot-api-server/api/v1/logHistory/cmdLogPage` | `api.appApigwVotApiServerApiV1LogHistoryCmdLogPage` | - | micro.cn.com.uni.controlHistory |

## vot-connect-conf-center

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| POST | `/app-apigw/vot-connect-conf-center/api/device/appGetCarConfFunc` | `api.appApigwVotConnectConfCenterApiDeviceAppGetCarConfFunc` | carId, keys | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |

## vot-vrtm-car-condition

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| GET | `/app-apigw/vot-vrtm-car-condition/api/car/condition/latest/get` | `api.appApigwVotVrtmCarConditionApiCarConditionLatestGet` | carId, keys, query, type | micro.cn.com.uni.carList, micro.cn.com.uni.oneButtonStartCreate |

## wiki

| 方法 | 路径 | 客户端方法 | 参数 | 来源微应用 |
| --- | --- | --- | --- | --- |
| GET | `/wiki/uc/api/admin/collection/list` | `api.wikiUcApiAdminCollectionList` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/wiki/uc/api/block` | `api.wikiUcApiBlock` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/wiki/uc/api/block?name=protocol` | `api.wikiUcApiBlockNameProtocol` | toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/wiki/uc/api/thread/view` | `api.wikiUcApiThreadView` | - | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
| GET | `/wiki/uc/api/thread/view?tid=` | `api.wikiUcApiThreadViewTid` | toast | micro.cn.com.uni.authentication, micro.cn.com.uni.carAPA |
