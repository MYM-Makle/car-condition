# 引力域 / 逸动云控：只读接口证据对照

更新：2026-12-30。结论：**补全了部分接口的版本证据和候选方法，但不能补全所有接口的正式契约。** 本轮仅比较 APK 归档内可读资源与第三方接口目录，未安装或运行样本、未登录、未向车辆或账号 API 发请求。

## 1. 样本与来源

| 样本 | 包名 / 版本 | 文件大小 | 可见资源 |
| --- | --- | ---: | --- |
| [用户提供的 APKPure 安装包](<C:/Users/Administrator/Downloads/引力域_3.0.1_APKPure.apk>) | `com.changan.uni` / `3.0.1`（301） | 340,961,665 B | 824 个 Web 文件；其中可见 28 个命名业务微应用目录 |
| [应用宝分发安装包](<C:/Users/Administrator/Documents/ChatGPT/New project/downloads/com.changan.uni_3.3.0.apk>) | `com.changan.uni` / `3.3.0`（321） | 198,572,231 B | 190 个 Web 文件；有 `module_upgrade.json`，但未发现与 3.0.1 对应的明文业务微应用目录 |
| [用户提供的逸动云控](<D:/Users/Administrator/AppData/xwechat_files/wxid_7hltdpqv7nb622_9fb6/msg/file/2026-12/逸动云控v1.0-202260602.apk>) | `cn.eado.tool` / `1.0`（1，沿用早先清单结果） | 10,416,182 B | 本轮仅比对其可读 Web 资源、主 DEX 及 arm64 原生库中的可见路径 |

Web 文件统计仅含 `assets/` 下的 `.js`、`.mjs`、`.html`；不等于应用启动后可见的模块总数。3.3.0 本地资源少，不表示服务端接口被移除。

- 3.3.0 来自[腾讯应用宝](https://sj.qq.com/appdetail/com.changan.uni)的发布链接，页面标注发布者为重庆长安汽车股份有限公司；[小米应用商店](https://app.mi.com/details?id=com.changan.uni)的版本及发布者一致。
- 两份引力域 APK 均通过 ZIP CRC 检查，APK v2 签名块内读取到相同的证书 SHA-256 指纹：`d8e4296eade7685be5a0cd0a4f0cae172b4bc160094fc71eb1bf42f06eb4d178`。这是**证书指纹比对**，不是独立的整包签名验证；不能据此把 APKPure 来源标成厂商官方渠道。
- 文件 SHA-256：3.0.1 `8aced88e0d0696363d4c68c87aa6b4a413df47288112aa333463f8484f7fcbea`；3.3.0 `eaaae1b243b423ecff22957b74b9a054c5dd5894ff32cbfe9dd64ce0f4a7c5a8`。
- 参考：[第三方仓库接口目录（固定提交）](https://github.com/lifengfeng05-code/changan-car-control/blob/46f6dfc8a3af145cc440db839b339a18fef78f76/docs/API.md)。它不是长安授权 SDK，也没有承诺覆盖某一车型或账号的全部能力。

## 2. 这次新增的有效证据

1. **车况接口有明确的 POST 客户端配置。** 3.0.1 的 `carList`、`sentinelMode`、`sentinelModeV2` 三个微应用中，`/app2/api/car/data` 与 `method: "post"` 在同一个配置对象中相邻出现。可在包内 `assets/zhixing/micro.cn.com.uni.carList/assets/index-legacy-BKfUMUSB.js` 复核。这解释了为何目录中的 `GET` 不能直接当作现行契约，也与此前逸动测试的 `GET` 被拒绝相符。仍未确认逸动账号的 `POST` 是否返回有效车况，不应把客户端里的动词证据写成现网测通。
2. **按日轨迹接口有三份静态证据。** `/appserver/api/cardata/historyTrackFromDayTableByDate` 在两份引力域的 `assets/DevApp`，也在逸动云控 DEX 中出现。在本次采用的仓库接口目录中未检到这一精确路径，已作为补充候选记录；没有确认 HTTP 方法、日期格式、时区、分页或返回字段。不能与仓库已有的 `historyTrackDetail` 合并为同一个接口。
3. **3.3.0 的四项命中均来自 DevApp。** 除按日轨迹外，还包括首页车况、诊断结果、流量余额。它们的位置只证明相关资源带有这些字符串，不能证明 3.3.0 正式车主端正在调用，更不能证明适用于当前车型。

## 3. 31 项只读候选证据矩阵

`✓`＝在扫描范围内见到精确路径字面量；`D`＝见于 DevApp 资源；`—`＝未在本轮范围内匹配到。右列是**第三方目录记录**，空白以“未列”表示；不是当前版本的生产调用说明或权限承诺。各路径按业务语义选入，是否有伴随副作用仍以正式契约为准。

| 业务 | 路径 | 引力域 3.0.1 | 引力域 3.3.0 | 逸动 1.0 | 第三方目录方法 |
| --- | --- | :---: | :---: | :---: | --- |
| 车辆列表 | `/app2/api/v3/user/cars-by-brand-codes` | ✓ | — | — | GET；历史测试曾返回车辆列表 |
| 分页车辆列表 | `/app2/api/v3/user/cars-by-brand-codes-paged` | — | — | — | GET；仅目录线索 |
| 车辆详情 | `/app2/api/car/detail` | ✓ | — | — | GET |
| 车辆车况 | `/app2/api/car/data` | ✓（POST 配置） | — | ✓ | GET；与客户端配置有差异 |
| 首页车况 | `/appserver/api/index/getCarData` | ✓ | D | — | POST |
| 最新车况 | `/app-apigw/vot-vrtm-car-condition/api/car/condition/latest/get` | ✓ | — | — | GET |
| 车辆位置 | `/app2/api/car/location` | ✓ | — | — | GET |
| 车辆位置（另一候选） | `/appserver/api/cardata/getCarLocation` | ✓ | — | ✓ | POST |
| 按日轨迹 | `/appserver/api/cardata/historyTrackFromDayTableByDate` | D | D | ✓ | 未列 |
| 行程 | `/app2/api/driving` | — | — | ✓ | 未列 |
| 轨迹列表 | `/app2/api/trajectory/list` | ✓ | — | — | GET |
| 轨迹详情 | `/app2/api/trajectory/detail` | ✓ | — | — | GET |
| 日期范围轨迹 | `/app2/api/trajectory/range-by-date` | ✓ | — | — | GET |
| 用车日报 | `/app2/api/car-report/car-report-day` | ✓ | — | — | GET |
| 用车月报 | `/app2/api/car-report/car-report-month` | ✓ | — | — | GET |
| 用车月报（另一候选） | `/app2/api/car-report/getCarUseReportMonth` | ✓ | — | — | GET |
| 能耗趋势 | `/app2/api/car-report/car-energy-trend` | ✓ | — | — | GET |
| 车检列表 | `/dg/app/api/check/list` | ✓ | — | ✓ | POST |
| 车检详情 | `/dg/app/api/check/details` | ✓ | — | ✓ | POST |
| 车检结果 | `/dg/app/api/check/result` | ✓ | — | ✓ | POST |
| 胎压健康 | `/dg/app/api/check/pressure-health` | ✓ | — | — | GET |
| 诊断结果（另一候选） | `/appserver/api/carcheck/getCheckResult` | ✓ | D | — | POST |
| 车机流量余额 | `/app2/api/mall/digital/balance/app` | ✓ | D | ✓ | GET |
| 数字余额（另一候选） | `/app2/api/mall/digital/balance` | ✓ | — | — | GET |
| 保养历史 | `/mt/uc/api/maintenance/history` | ✓ | — | — | GET |
| 下一次保养 | `/mt/uc/api/maintenance/next` | ✓ | — | — | GET |
| 保养手册 | `/app-apigw/fmto/api/v3.1/maintain/manual` | ✓ | — | — | GET |
| 车辆手册 | `/app2/api/car/manual` | ✓ | — | — | GET |
| 经销商城市 | `/appserver/api/dealer/getCities` | ✓ | — | — | GET |
| 已有媒体任务的文件 | `/appserver/api/file/getMediaFilesByTaskId` | ✓ | — | ✓ | POST |
| 已有车辆媒体列表 | `/appserver/api/file/getMediaFilesByUserIdAndCarId` | ✓ | — | ✓ | POST |
| **本轮命中** | 31 项候选 | **29** | **4** | **10** | 计数不代表全量接口 |

## 4. 还欠缺哪些材料

- **账户操作**：改密、找回密码和自动续期仍应按[开发文档 §3.2](<C:/Users/Administrator/Documents/ChatGPT/New project/CHANGAN_CAR_API_DEVELOPMENT.md#L200>)追踪。新增 APK 不等同于授权 SDK，也不能用路径或客户端名称判断验证码用途、加密规范、令牌轮换与撤销规则。
- **车辆只读**：优先确认车况的 HTTP 方法、参数传输位置、字段筛选和响应示例；按日轨迹需要单独确认车型覆盖、时区、日期格式和空数据语义。保养、诊断、流量及媒体仍需正常的用户授权与车型能力核对。
- **完整性限制**：随版本下发的资源、服务器按车型启用的功能和归档中不可直接读取的内容未覆盖。不能从静态路径数量推断全量、可用性、必填字段或接口稳定性。遇到目录和样本冲突时，以授权环境的契约与测试结果为准，不在生产中自动换方法或遍历候选路由。

复核方法：只读解析 APK 的 Manifest、签名块与 ZIP 条目；对 31 个预选的业务路径做字面量匹配，分别检查 886（3.0.1）、221（3.3.0）和 11（逸动 1.0）个候选条目。未将任意字符串或动态内容枚举成可调用接口，也未改变样本或工具权限。
