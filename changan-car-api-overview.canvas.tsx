import {
  Card,
  CardBody,
  CardHeader,
  Callout,
  Code,
  Grid,
  H1,
  H2,
  H3,
  Link,
  Pill,
  Row,
  Stack,
  Stat,
  Table,
  Text,
  useHostTheme,
} from "cursor/canvas";

const categories = [
  ["认证 / 账户", "手机号验证码、密码、refresh、实名、分享", "高"],
  ["车辆基础", "车辆列表、详情、权限、车况、位置", "高"],
  ["行程 / 报告", "轨迹、日报、月报、里程排名", "高"],
  ["诊断 / 保养", "车检、胎压、保养记录、维修", "中"],
  ["媒体", "全景任务、远程照片、文件", "中"],
  ["车控", "车门、发动机、车窗、天窗、空调、PIN", "高风险"],
  ["设备 / OTA", "T-Box、设备列表、升级状态和安装", "高风险"],
  ["蓝牙钥匙", "BLE、车主钥匙、分享/回收、近车控制", "原生依赖"],
];

const coreEndpoints = [
  ["发送短信", "POST", "/app2/api/user/login/code", "mobile", "已在本地验证路由"],
  ["验证码登录", "POST", "/app2/api/oauth2login/token/stageOne", "mobile, vercode", "已返回 access/refresh token"],
  ["车辆列表", "GET", "/app2/api/v3/user/cars-by-brand-codes", "brandCodes", "旧 /app2/api/user/cars 可能废弃"],
  ["车辆车况", "GET*", "/app2/api/car/data", "carId, keys=*", "逸动账号可能要求 POST"],
  ["车辆位置", "GET", "/app2/api/car/location", "carId, mapType", "另有 cardata POST 版本"],
  ["诊断列表", "POST", "/dg/app/api/check/list", "carId, checkId", "只读"],
  ["媒体任务", "POST", "/appserver/api/file/getMediaFilesByTaskId", "任务参数", "只读"],
  ["车控执行", "POST", "/app2/api/control/execute", "carId, cmd, PIN 等", "返回 taskId，需轮询"],
];

const controlCommands = [
  ["LockDoor / UnLockDoor", "闭锁 / 解锁"],
  ["OpenEngine / CloseEngine", "远程启动 / 熄火"],
  ["OpenWindow / CloseWindow / WindowSlit", "车窗开关 / 留缝"],
  ["OpenDormer / CloseDormer / SkyWindowLiftUp", "天窗"],
  ["OpenTrunk / CloseTrunk", "后备箱"],
  ["SeatHeating / SteeringWheelHeating", "座椅 / 方向盘加热"],
  ["OpenFragrance / CloseFragrance", "香氛"],
  ["openUltraVioletLight / closeUltraVioletLight", "智能杀菌"],
  ["unlockChargingGun", "慢充枪解锁"],
  ["musicLightShow", "灯光秀"],
];

function App() {
  const theme = useHostTheme();
  return (
    <Stack gap={18} style={{ padding: 24, background: theme.bg.editor, color: theme.text.primary, minHeight: "100vh" }}>
      <Stack gap={8}>
        <H1>长安 / 逸动云控开发总览</H1>
        <Text tone="secondary">基于逸动客户端、本地接口实测和公开客户端实现资料整理。公开目录共 399 个接口。</Text>
        <Row gap={8} wrap>
          <Pill active>正式环境</Pill>
          <Pill>m.iov.changan.com.cn</Pill>
          <Pill>vcs-app-id: uni</Pill>
          <Pill>只读优先</Pill>
        </Row>
      </Stack>

      <Callout tone="warning" title="凭据处理">
        文档中不放真实手机号、access token、refresh token、VIN 或 PIN。之前在聊天中出现过的 token 应视为已暴露并重新登录轮换。
      </Callout>

      <Grid columns={4} gap={12}>
        <Stat value="399" label="公开接口目录" />
        <Stat value="34" label="公开报告记录的微应用" />
        <Stat value="20" label="车控指令" tone="warning" />
        <Stat value="2" label="云端 / BLE 通道" tone="info" />
      </Grid>

      <H2>开发能力地图</H2>
      <Table headers={["领域", "能力", "优先级 / 难点"]} rows={categories} striped />

      <H2>最先接入的接口</H2>
      <Table headers={["功能", "方法", "路径", "关键参数", "状态"]} rows={coreEndpoints} striped />

      <Grid columns="1fr 1fr" gap={16}>
        <Card>
          <CardHeader>认证主流程</CardHeader>
          <CardBody>
            <Stack gap={8}>
              <Text>1. <Code>POST /app2/api/user/login/code?mobile=PHONE</Code></Text>
              <Text>2. 用户收到短信验证码</Text>
              <Text>3. <Code>POST /app2/api/oauth2login/token/stageOne?mobile=PHONE&vercode=SMS_CODE</Code></Text>
              <Text>4. 响应返回 <Code>access_token</Code>、<Code>refresh_token</Code>、<Code>expires_in</Code></Text>
              <Text tone="secondary">公共请求通常注入 token、deviceId、isNev，并携带 vcs-app-id。</Text>
            </Stack>
          </CardBody>
        </Card>
        <Card>
          <CardHeader>车控状态机</CardHeader>
          <CardBody>
            <Stack gap={8}>
              <Text>1. PIN / 验证码准备</Text>
              <Text>2. <Code>POST /app2/api/control/execute</Code> 获取 taskId</Text>
              <Text>3. 轮询 <Code>POST /api/car/getControlInfoByTaskId</Code></Text>
              <Text>4. <Code>SUCCESS + finish=true</Code> 后刷新车况</Text>
              <Text tone="secondary">默认轮询 12 次，每次约 900 ms；不要无条件重放车控请求。</Text>
            </Stack>
          </CardBody>
        </Card>
      </Grid>

      <H2>车控指令</H2>
      <Table headers={["指令", "语义"]} rows={controlCommands} striped />

      <H2>关键兼容差异</H2>
      <Card>
        <CardBody>
          <Stack gap={8}>
            <Text><Code>/app2/api/user/cars</Code>：公开目录列为 POST，但当前逸动账号返回“方法不支持”；优先使用 <Code>GET /app2/api/v3/user/cars-by-brand-codes</Code>。</Text>
            <Text><Code>/app2/api/car/data</Code>：公开协议列为 GET；当前逸动账号也曾返回“方法不支持”，客户端应按车型保留 GET → POST → <Code>/appserver/api/index/getCarData</Code> 的适配回退。</Text>
            <Text><Code>token</Code> 的位置：部分微应用用 query，部分使用 <Code>X-VCS-User-Token</Code>；同时保留 <Code>vcs-app-id: uni</Code>。</Text>
            <Text>POST 业务参数经常出现在 URL query，JSON body 可能为空。</Text>
          </Stack>
        </CardBody>
      </Card>

      <H2>实现建议</H2>
      <Grid columns="1fr 1fr" gap={16}>
        <Card>
          <CardHeader>Web / 后端</CardHeader>
          <CardBody>
            <Stack gap={8}>
              <Text>浏览器 → 你的后端 → 长安 API</Text>
              <Text>后端托管 token 刷新、错误码转换、carId/VIN 映射、审计日志。</Text>
              <Text>第一版只做登录、车辆列表、车况、位置、行程、诊断、媒体。</Text>
            </Stack>
          </CardBody>
        </Card>
        <Card>
          <CardHeader>原生能力</CardHeader>
          <CardBody>
            <Stack gap={8}>
              <Text>蓝牙钥匙需要 BLE + TEE/安全芯片链路，纯 Web 无法替代。</Text>
              <Text>OTA 安装、PIN、场景执行和车控都应单独隔离权限。</Text>
              <Text>地图 key、RSA 公钥、设备 ID 和车型字段要做配置化。</Text>
            </Stack>
          </CardBody>
        </Card>
      </Grid>

      <H2>资料入口</H2>
      <Text>
        [完整 Markdown 开发文档](C:\\Users\\Administrator\\Documents\\ChatGPT\\New project\\CHANGAN_CAR_API_DEVELOPMENT.md) · [公开仓库 API.md](https://github.com/lifengfeng05-code/changan-car-control/blob/main/docs/API.md) · [公开仓库 PROTOCOL.md](https://github.com/lifengfeng05-code/changan-car-control/blob/main/docs/PROTOCOL.md)
      </Text>
    </Stack>
  );
}

export default App;
