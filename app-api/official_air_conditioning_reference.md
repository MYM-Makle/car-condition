# 引力域官方 APK：远程空调接口补充

结论：**有远程空调能力**，但它不在 `control_config.json` 的 20 个直接云端 cmd 列表里，而是放在官方“一键启动 / 备车计划 / smart-trip”链路中。

官方证据：

- `assets/zhixing/car_function_config.xml` 包含 `#airBtn`、`#purificationBtn`、`#airGradeBtn`、`#bookAirBtn`、`#airControlS401`。
- `assets/zhixing/micro.cn.com.uni.oneButtonStart/assets/carFuncConfig-legacy-Cph3PpkA.js` 定义：

```js
{
  type: "airConditioner",
  funType: "air",
  name: "空调",
  params: {
    cmd: "OpenAir",
    temperature: 26,
    airModel: "1",
    windPower: "1"
  }
}
```

- `assets/air_tasks.json` 是本地默认任务种子，不是服务端接口；内容包含 `timeHour`、`taskId`、`weeks`、`airTemperature`、`active`。

---

## 1. TLV/旧车控通道：smart-trip

### 查询备车计划详情

```http
GET /app2/api/smart-trip/{tripId}
```

参数：

```text
carId=<CAR_ID>
loading=true
```

### 创建备车计划

```http
POST /app2/api/smart-trip/create
```

源码调用：`data=<计划对象>`，常见字段：

```text
title
carId
userId
aheadSecond
enable
cardModel
executeTime
executeDate
freqType
items
```

### 更新备车计划

```http
POST /app2/api/smart-trip/update/{tripId}
```

请求体沿用创建计划对象。

### 计划列表

```http
GET /app2/api/smart-trip/list
```

参数：

```text
carId=<CAR_ID>
loading=true|false
```

### 删除计划

```http
POST /app2/api/smart-trip/delete/{tripId}
```

请求体：

```json
{
  "carId": "<CAR_ID>"
}
```

### 开关计划

```http
POST /app2/api/smart-trip/enable-status/{tripId}
```

请求体核心字段：

```json
{
  "enable": 1
}
```

### 执行计划

```http
POST /app2/api/smart-trip/execute/{tripId}
```

请求体：

```json
{
  "carId": "<CAR_ID>"
}
```

### 查询执行状态

```http
GET /app2/api/smart-trip/execute/status
```

参数：

```text
taskId=<TASK_ID>
```

### 历史计划

```http
GET /app2/api/smart-trip/get-history
```

参数：

```text
carId=<CAR_ID>
```

---

## 2. 官方源码里的空调 payload

计划中的 `items` 包含空调项：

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

官方代码在提交前转换成：

```json
{
  "airConditioning": {
    "acControl": 1,
    "airTemperature": 260,
    "airWind": 1
  }
}
```

转换关系：

```text
acControl = 1
airTemperature = temperature * 10
airWind = Number(windPower)
```

`airTemperature` 在官方源码中按设定温度乘 10 后提交；`airModel` 用于官方 UI 的模式/档位选择，最终服务字段主要体现为 `acControl`、`airTemperature`、`airWind`。

---

## 3. MQTT/新车型通道：orchestrate

官方源码中的 MQTT 分支使用：

### 创建

```http
POST /app-apigw/orchestrate/api/smart-trip/vehicle/v1.0/create
```

Header：

```http
X-VCS-User-Token: <TOKEN>
```

请求体核心字段：

```json
{
  "carId": "<CAR_ID>",
  "aheadSecond": 300,
  "enable": 1,
  "cardModel": 2,
  "executeTime": "HH:mm",
  "executeDate": [1, 2, 3, 4, 5],
  "freqType": 2,
  "items": [
    {
      "type": "airConditioner",
      "params": {
        "cmd": "OpenAir",
        "temperature": 26,
        "airModel": "1",
        "windPower": "1"
      }
    }
  ],
  "title": "备车计划",
  "userId": "<USER_ID>"
}
```

### 更新

```http
POST /app-apigw/orchestrate/api/smart-trip/vehicle/v1.0//update/{tripId}
```

源码中的路径保留了双斜杠：`v1.0//update/`，实际请求时建议先按官方运行时抓包确认服务端是否自动归一化。

### 列表

```http
GET /app-apigw/orchestrate/api/smart-trip/vehicle/v1.0/list
```

参数：

```text
carId=<CAR_ID>
```

### 删除

```http
POST /app-apigw/orchestrate/api/smart-trip/vehicle/v1.0/delete/{tripId}
```

### 车型配置

```http
POST /app-apigw/vot-connect-conf-center/api/device/appGetCarConfFunc
```

请求体：

```json
{
  "carId": "<CAR_ID>"
}
```

---

## 4. MQTT 执行时的原生桥

官方 `oneButtonStart` 代码在 MQTT 分支会通过：

```text
navigator.packaging.sendCmd
```

发送：

```json
{
  "id": 10008,
  "cmd": "carPrepare",
  "params": {
    "oprationType": 4,
    "executeType": 2,
    "taskId": "<TRIP_ID>",
    "taskName": "备车计划",
    "status": "1",
    "airConditioning": {
      "acControl": 1,
      "airTemperature": 260,
      "airWind": 1
    }
  }
}
```

这说明新车型的空调执行链路是：

```text
H5 计划对象
  → orchestrate API 保存计划
  → navigator.packaging.sendCmd
  → 原生车控 / MQTT / T-BOX
```

---

## 5. 与第三方 APK 的差异

第三方 APK 静态扫描里出现过：

```text
/app2/api/control/air-tasks
/app2/api/control/battery-heating-tasks
/app2/api/control/charge-tasks
/app2/api/control/ultraVioletStatus
```

这些路径在引力域官方 H5 的主调用点中未形成同样的直接 API 证据，因此来源表里标为“第三方补充”，不作为官方主链路。

官方主链路应优先按：

```text
/app2/api/smart-trip/*
/app-apigw/orchestrate/api/smart-trip/vehicle/v1.0/*
/app-apigw/vot-connect-conf-center/api/device/appGetCarConfFunc
navigator.packaging.sendCmd
```

---

## 6. 官方空调接口结论

```text
有远程空调能力

官方形式不是简单的 /app2/api/control/air-tasks

核心是 smart-trip / 备车计划

TLV/旧车型：/app2/api/smart-trip/*
MQTT/新车型：/app-apigw/orchestrate/api/smart-trip/vehicle/v1.0/*
执行 payload：airConditioning
```
