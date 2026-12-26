# 步道乐跑抓拍校验机制研究：客户端 Hook、原始报文与现场对照实验

> 研究日期：2026-12-26  
> 环境：Android 16 / arm64 测试手机、微信小程序“某高校智慧体育平台”跑步分包、Frida 17.32.3 本地注入  
> 范围：仅对本人账号、本人设备、本人自愿参与的跑步测试进行分析；未对学校或第三方服务器进行注入、爆破或未授权访问。报告已移除账号标识、token、签名、学号、定位精确坐标、设备真实编号等敏感数据。

## 1. 摘要

本项目从最初提供的微信小程序包出发，先静态还原跑步页的抓拍同步与提交逻辑，再通过本地 Hook 持续观察解密后的业务 JSON，最后用五类实跑对照验证了客户端状态与服务端校验的边界。

结论可以概括为四句话：

1. **抓拍合格与否由服务端决定。** 小程序接收的 `miss_num`、`miss_site_num`、`capture_num`、`data[]` 是服务端聚合结果，不是本地自行计算的计数。
2. **改本地 `getCaptureStatus` 响应只能改变手机上的显示。** 实跑中把 `miss_num` 从 2 改成 0 后，本地显示达标并可正常提交，但服务端仍按真实抓拍库终审拒绝。
3. **操场摄像头事件是抓拍计数的权威来源。** Fake Location 可以完成里程、步频、打卡点与轨迹，但没有真实摄像头事件时 `capture_num` 始终为 0；到场后 4 次真实抓拍被逐条计数并最终写入成绩详情。
4. **计时暂停/恢复 bug 影响的是 `used_time` 与配速核算，不影响抓拍事件入库。** 在本地计时尚未累计的时间段内产生的真实抓拍仍被服务端接受；暂停期间走了约 1 km，最终 `distance` 保留、`used_time` 只计恢复后的 358 秒，导致平均配速被算成异常快的 20.21 km/h 而被终审拒绝。

此外，对原始小程序运行包与 115 个解包源文件的静态扫描没有发现任何可由客户端调用的“抓拍事件上报/注入”接口。摄像头识别平台、设备凭据与事件写入接口都不在客户端可见范围内。因此本报告不包含任何云端注入尝试。

---

## 2. 研究对象与证据等级

### 2.1 原始材料

- 初始微信小程序包解出的三个主包：`login.wxapkg`、`main.wxapkg`、`run.wxapkg`。
- 跑步子包还原代码：`runing.readable.js`、`capture_sync.readable.txt`、`handleClickIcon.txt`、`uploadToOSS.readable.txt`、`startrun.readable.txt`、`timer_hooks.readable.txt`。
- 本地测试 Hook：Frida Java 层拦截 `com.eclipsesource.mmv8.V8` 的脚本执行入口，在微信业务脚本执行前注入一段仅修改 `JSON.stringify` / `JSON.parse` 的观察代码。
- 证据持久化：业务 JS 在取证后调用 `wx.setStorageSync('__wtuCaptureEvidenceV3', ndjson)`；微信将该值明文写入 `AppBrandMMKVStorage<id>`。宿主机工具从 MMKV 二进制中解码出 NDJSON，再生成摘要。
- 公开对照资料：官方 App 4.3.3 脱壳反编译、多个第三方开源实现及公开 issue（见第 10 节）。

### 2.2 本报告的证据等级

| 等级 | 含义 |
|---|---|
| A：直接原始证据 | 本次实跑从服务端响应或提交载荷中直接观察到，保留原始 JSON |
| B：由配置与行为交叉验证 | 如 `miss_num` 每抓一次减 1，同时与下发的规则字段一致 |
| C：公开资料旁证 | 其他学校、官方 App 反编译或其他开源项目报告，不等于当前学校后端实现 |
| D：未验证假设 | 边界值、异步复审细节、摄像头厂商内部去重等 |

---

## 3. 初始小程序包揭示了什么

### 3.1 抓拍同步逻辑

跑步页在满足条件时调用：

```js
getCaptureStatus({
  game_id,
  point_ids,
  start_time,
  end_time,
  distance,
  ids
})
```

返回数据在客户端主要用于：

- 读取 `miss_num`、`miss_site_num`、`capture_num`；
- 展示“还需抓拍 N 次”之类的提示；
- 对 `capture_type == 2` 的点位事件，用 `event_time` 与服务端规则 `capture_config.capture_interval` 做时间匹配，决定是否回填本地点位时间；
- `checkMissNum()` 中根据 `miss_num` 等状态弹出“长时间没有抓拍记录，此次跑步记录无效”的本地警告。

关键点：客户端只**消费**服务端返回的状态。它没有根据本地 GPS 或本地计时自行增加 `capture_num`。

### 3.2 客户端没有抓拍事件写入接口

对原始运行包与解包源做关键词扫描：

- 运行时业务侧实际调用到的跑步相关接口包括：`beforeRunV260`、`getTimestampV278`、`getCaptureStatus`、`getVenaPointInfo`、`app_log`，以及 OSS/普通 API 上传；
- 客户端没有 `uploadCapture`、`captureFile`、`captureCallback`、`device_index_code` 等抓拍事件写入或设备回调代码；
- `chooseImage({ sourceType: ["camera"] })` 只用于用户主动选择/拍摄一张记录图片，然后经 `uploadFile` 上传到 OSS，返回的路径用于 `record_img` 一类字段，不会增加 `capture_num`；
- 代码中出现的 `device_index_code`、`event_time`、`site_name`、`capture_log` 都只作为历史记录详情或抓拍状态响应的**读取字段**出现；
- 未发现摄像头厂商域名、设备管理 API、回调签名密钥或 WebSocket 事件入口。可识别的业务域名主体仍是乐跑 API 与 OSS。

这决定了客户端层的攻击面：可以改本地解释结果，但没有发现可以“从手机向云端塞一条抓拍”的公开入口。

### 3.3 `getCaptureStatus` 的本地处理

`capture_sync.readable.txt` 与 `handleClickIcon.txt` 中可以看到：

```js
// 对 capture_type2/capture_type3 的点位事件
d = moment(event_time, "YYYY-MM-DD HH:mm:ss")
p = d.diff(localClockTime, "second")
matched = Math.abs(p) <= capture_config.capture_interval
并且 event_time 必须晚于 startTime
```

这段逻辑是**把服务端已有事件对齐到本地打卡点时间**。如果服务端没有返回事件，`data` 为空，客户端不会凭空生成一条抓拍。

---

## 4. 本次实际下发的学校规则

重新进入小程序时，观察 Hook 捕获了两条包含 `capture_config` 的配置响应。其中 `beforeRunV260` 返回的关键规则字段：

```json
{
  "capture_type": "1",
  "capture_interval": "0",
  "is_capture_zone": 1,
  "is_register_face": 1,
  "is_check_face": 0,
  "is_face": "0",
  "run_face_verify_config": {},
  "run_check": "",
  "capture_config": {
    "daytime_start": "08:00",
    "daytime_end": "18:00",
    "same_point_interval": "90",
    "different_point_interval": "15",
    "capture_type": "1",
    "capture_interval": "0",
    "config": [
      {
        "min_distance": "0",
        "max_distance": "0",
        "day_capture_site_num": "2",
        "day_capture_num": "4",
        "night_capture_site_num": "2",
        "night_capture_num": "2"
      }
    ]
  }
}
```

解释：

| 字段 | 观察到的含义 |
|---|---|
| `daytime_start=08:00`, `daytime_end=18:00` | 白天窗口 08:00–18:00，其余时间为夜间配额 |
| `day_capture_num=4` | 白天至少 4 次有效抓拍 |
| `day_capture_site_num=2` | 白天至少覆盖 2 个不同抓拍点 |
| `night_capture_num=2` | 夜间至少 2 次有效抓拍 |
| `night_capture_site_num=2` | 夜间也要求覆盖 2 个抓拍点 |
| `same_point_interval=90` | 同一抓拍点重复计数的间隔为 90 秒 |
| `different_point_interval=15` | 不同抓拍点之间的最小计数间隔为 15 秒 |
| `is_capture_zone=1` | 当前跑区启用了站点动态抓拍 |
| `is_register_face=1`, `is_face=0`, `is_check_face=0` | 已注册人脸，但本场不要求小程序主动自拍核验 |
| `capture_type=1` | 服务端状态查询型抓拍策略 |
| 外层 `capture_interval=0` | 与嵌套的 90/15 秒间隔不是同一个概念；外层值用于客户端事件时间回填策略，嵌套值才是抓拍冷却/间隔配置 |

注意：配置由服务端在开跑时下发，可能随学校、学期、时段、跑区变化，不是应用写死的全局规则。

---

## 5. 观察工具与证据可靠性

### 5.1 Frida Java 层注入

微信小程序运行在 `appbrand` 进程内的 V8。测试工具 Hook `com.eclipsesource.mmv8.V8` 的脚本执行入口，在业务脚本执行前加入取证前缀。取证代码只做两件事：

- **观察模式**：在 `JSON.stringify` 发出业务请求前留存脱敏字段，在 `JSON.parse` 拿到解密后的响应时记录摘要和原始文本；不修改业务返回值。
- **测试模式（仅验证客户端边界）**：在 `JSON.parse` 后改写抓拍状态对象的 `miss_num/miss_site_num/data`，再返回给业务代码。

第一版把证据写到 `wx.env.USER_DATA_PATH` 下的文件，并尝试由 root 控制器搜索该文件，结果始终找不到；后续发现真正可靠的是 `wx.setStorageSync`。

### 5.2 证据为什么出现在 MMKV

取证数组以 NDJSON 形式存在 `wx.setStorageSync('__wtuCaptureEvidenceV3', ...)`。在微信 `files/mmkv/AppBrandMMKVStorage<id>` 的二进制中可以直接找到键名和 UTF-8 值，其编码形如：

```text
__wtuCaptureEvidenceV3 <varint> String#<length># {"ts":...}\n{"ts":...}\n...
```

宿主工具从后向前扫描所有同名键，解码每个完整候选快照，优先选择“最新活跃 runtime 中事件最多”的一份，避免小程序多 runtime/热重启时选到只有 `HOOK_INSTALLED` 的小快照。

这个发现解释了之前“Hook 明明改成功了、日志却是空文件”的矛盾：不是没写，而是写进了微信内嵌存储引擎的 mmap 文件，不是普通小文件。

### 5.3 取证所在层与加密边界

取证点在业务明文 JSON 层：请求已经由业务对象序列化、尚未被传输层加密；响应已经由小程序解密后再交给业务 `JSON.parse`。因此记录的是业务语义字段，不记录 token 的真实值、签名或加密密钥。公开版报告不含这些敏感值。

---

## 6. 实验一：只改本地响应，能否骗过终审

### 6.1 方法

夜间时段（07:48 开始）实际到场跑约 2.00 km。测试模式在每次 `getCaptureStatus` 的本地解析结果中：

- 设置 `miss_num=0`、`miss_site_num=0`；
- 给 `data` 补入当前时间的事件，使小程序认为点位抓拍达标；
- 不修改 `capture_num`（原始就是 0）；
- 其他业务对象原样返回给客户端。

### 6.2 原始响应

从最终保存在 MMKV 的旧快照中恢复了 17 轮查询。服务端原始响应每次都一样：

```json
{
  "capture_num": 0,
  "site_num": 0,
  "is_tool": 0,
  "miss_num": 2,
  "miss_site_num": 2,
  "data": []
}
```

当时是 08:00 前的夜间时段，剩余配额是 `miss_num=2`；而 10:47 白天场的初始 `miss_num=4`。这直接证明配额按开跑时段动态计算。

### 6.3 本地结果与服务端终审

- 小程序本地：剩余次数被改成 0，页面认为达标，可以正常结束并提交 `stopRunV278`；
- 服务端终审原始响应关键字段：

```json
{
  "record_status": 0,
  "record_failed_reason": "抓拍数量不符合要求，未达到合格标准",
  "log_num": 3,
  "distance": 2,
  "time": 964,
  "points": 0
}
```

- 随后的记录详情：

```json
{
  "record_status": "0",
  "record_failed_reason": "抓拍数量不符合要求，未达到合格标准",
  "log_num": "3",
  "capture_num": 0,
  "capture_log": [],
  "zfb_face_verify_num": -1
}
```

- 再次刷新历史记录列表时，这条记录以及后来的 Fake Location 无效记录均显示为 `record_status="53"`、`error_type="53"`、`capture_num=0`、`run_score=0`，不计入累计有效次数与有效公里。

### 6.4 结论（A）

本地伪造 `miss_num=0` 可以影响客户端行为，但服务端终审不读取客户端本地的通过状态；即使 `log_num=3`、里程、配速、打卡点都合格，抓拍仍按服务端记录判 0。`stopRunV278` 的请求字段里也没有 `capture_num/miss_num`，客户端无从自报。

---

## 7. 实验二：Fake Location 能否替代真实抓拍

### 7.1 第一次正常模拟（未暂停计时）

位置模拟完成 2.01 km，记录如下（来自其后记录列表原始响应）：

```text
record_status = "53"
error_type    = "53"
capture_num   = 0
distance      = "2.01"
used_time     = "634"
run_score     = "0"
```

累计记录数 +1，但有效次数不变。说明仅伪造路径和打卡不会增加抓拍。

### 7.2 第二次正常模拟（全程观察模式，完整抓到报文）

观察模式不修改任何业务对象。开跑 `10:47:15`，结束 `10:56:16`，共捕获 8 轮查询。8 次服务端原始响应全部为：

```json
{
  "capture_num": 0,
  "site_num": 0,
  "is_tool": 0,
  "miss_num": 4,
  "miss_site_num": 2,
  "data": []
}
```

提交载荷：

```json
{
  "distance": 2.02,
  "start_time": 1798253235,
  "end_time": 1798253776,
  "used_time": 489,
  "is_running_area_valid": 1,
  "step_num": 598,
  "record_img": "",
  "file_img": ""
}
```

`log_data` 中 3 个点全部到达；步频数组合计正好等于 `step_num=598`。服务端终审仍然只给出：

```json
{
  "record_status": 0,
  "record_failed_reason": "抓拍数量不符合要求，未达到合格标准",
  "log_num": 3,
  "distance": 2.02,
  "time": 489
}
```

### 7.3 结论（A）

Fake Location 能通过轨迹、里程、步数、打卡点这些输入面，但无法生成服务端承认的抓拍事件。抓拍是独立的硬门槛，不是有里程/有步数就能推导出来的。

---

## 8. 实验三：计时暂停后到场抓拍——完整成功链

### 8.1 设计

利用小程序公开的计时状态 bug：让本地 `used_time` 暂停累计，但保持小程序进程运行；期间实际走到操场摄像头下完成抓拍，然后继续到一定里程并恢复计时。目的不是骗取最终有效成绩，而是判断：

- 暂停期间的抓拍是否会被服务端计数？
- `used_time` 与抓拍入库是否绑定？
- 抓拍达标后，若只失败于配速，服务端返回什么？

### 8.2 运行与抓拍时间线

最终提交值：

```text
start_time = 11:20:11
end_time   = 11:41:20
used_time  = 358 秒（5 分 58 秒）
distance   = 2.01 km
step_num   = 433
is_running_area_valid = 1
```

墙钟跨度 `end_time - start_time = 1269 秒（21 分 09 秒）`，但只上报 `used_time=358`。由 `end_time - used_time` 倒推，计入的计时片段大约从 **11:35:22** 开始。

本次共抓到 137 次观察模式 `getCaptureStatus`。服务端返回状态随真实抓拍的变化如下：

| 首次观察到该状态 | `capture_num` | `site_num` | `miss_num` | `miss_site_num` | `data` 新增事件 |
|---|---:|---:|---:|---:|---|
| 11:20:11 | 0 | 0 | 4 | 2 | 无 |
| 11:21:30 | 1 | 1 | 3 | 1 | 田径场北 `point_id=6`，`event_time=11:21:14` |
| 11:24:34 | 2 | 2 | 2 | 0 | 田径场南 `point_id=8`，`event_time=11:24:22` |
| 11:27:23 | 3 | 2 | 1 | 0 | 田径场北 `point_id=6`，`event_time=11:27:12` |
| 11:30:03 | 4 | 2 | 0 | 0 | 田径场北 `point_id=6`，`event_time=11:29:56` |
| 11:30:03–11:41:14 | 4 | 2 | 0 | 0 | 满额后保持不变 |

服务端下发的抓拍事件字段类型：

```json
{
  "type": "0",
  "device_index_code": "<硬件/设备标识，公开版省略>",
  "event_time": "2026-12-26 11:21:14",
  "point_id": "6",
  "site_name": "田径场北"
}
```

### 8.3 各计数变量的精确行为

- `capture_num`：服务端接受的真实抓拍总次数，4 次成功事件依次累加 `0→1→2→3→4`；
- `site_num`：已命中的不同点位数。北→南后变为 2；之后重复命中北不再增加；
- `miss_num`：还差的抓拍总配额。白天初始 4，每次有效事件后 `4→3→2→1→0`；
- `miss_site_num`：还缺的点位覆盖数。初始 2；首次命中北后变 1；首次命中南后变 0。

一帧满额时的原始 `data`（已脱敏）：

```json
[
  {"type":"0","point_id":"6","site_name":"田径场北","event_time":"2026-12-26 11:21:14"},
  {"type":"0","point_id":"8","site_name":"田径场南","event_time":"2026-12-26 11:24:22"},
  {"type":"0","point_id":"6","site_name":"田径场北","event_time":"2026-12-26 11:27:12"},
  {"type":"0","point_id":"6","site_name":"田径场北","event_time":"2026-12-26 11:29:56"}
]
```

注：服务端返回的真实响应里还包含 `device_index_code`；本表为可读性省略。

### 8.4 同一点位重复计数与间隔

四次有效事件中，有三次来自田径场北、同一设备标识：

| 次数 | 事件时间 | 与上一次同点事件间隔 | 是否计数 |
|---|---:|---:|---|
| 1 | 11:21:14 | — | 是 |
| 2 | 11:27:12 | 358 秒 | 是 |
| 3 | 11:29:56 | 164 秒 | 是 |

两次间隔都大于下发的 `same_point_interval=90` 秒。田径场南仅一次；不同点之间已有样本间隔也大于 `different_point_interval=15` 秒。

这解释了一个常见体感：一直站在同一摄像头下只计一次；离开或绕行一段时间再回来可以再次计数。它更像服务端按点位的事件去重/计时间隔，而不是摄像头永远只能拍一次。

尚未验证的边界（D）：同点 89、90、91 秒，不同点 14、15、16 秒是否严格按 `>= interval` 判定；是否需要离开摄像头视野或重新建立人脸轨迹；设备侧是否还有独立去重。

### 8.5 暂停期间抓拍是否有效

最终计入的计时起点约 11:35:22。四次抓拍事件时间分别在 11:21–11:29，全部早于该起点。但服务端：

- 在实时 `getCaptureStatus` 中逐次接受了这四次事件；
- `miss_num` 最终降为 0；
- 终审后的记录详情中 `capture_num=4`，`capture_log` 保存了全部四条事件。

因此可以确定（A）：

> **本地 `used_time` 暂停期间的真实摄像头抓拍仍会被服务端计数。抓拍有效性绑定的是服务端侧本次跑步会话与实际事件时间，而不是客户端累计的计时器。**

另外，整个暂停阶段 `getCaptureStatus` 请求的 `start_time` 始终保持 11:20:11，`end_time` 随墙钟前进；暂停只影响本地累计并最终上报的 `used_time`，没有把服务端抓拍会话的起点改成恢复计时的时刻。

### 8.6 最终为什么仍被判无效

`stopRunV278` 原始终审响应：

```json
{
  "record_status": 0,
  "record_failed_reason": "跑步速度过快，高于标准配速",
  "log_num": 3,
  "distance": 2.01,
  "time": 358,
  "points": 0
}
```

随后记录详情：

```text
record_status        = "0"
record_failed_reason = 跑步速度过快，高于标准配速
capture_num          = 4
capture_log          4 条，与实时 data[] 一致
log_num              = "3"
distance             = "2.01"
time                 = "358"
zfb_face_verify_num  = -1
```

用上报的 `distance/used_time` 计算：

```text
2.01 km ÷ 358 s × 3600 = 20.21 km/h
```

这相当于约 2 分 58 秒/公里。若用墙钟 1269 秒计算则约 5.70 km/h，接近正常跑步/步行。也就是说，暂停计时的约 15 分钟没有进入 `used_time`，但暂停期间的里程保留了，最终导致配速被算法算得过快。

**本次失败原因是配速，不是抓拍数量。** 服务端没有给出任何抓拍不足、点位不足或打卡不足的提示。抓拍链已经完全达标。

### 8.7 打卡与抓拍相互独立

本次 `log_data` 有三个打卡点：

| point_id | 点位 | 本地到达时间 |
|---|---|---:|
| 8 | 田径场南 | 11:20:18 |
| 6 | 田径场北 | 11:20:23 |
| 9 | 田径场西 | 11:22:24 |

抓拍日志只有点位 6 和 8，没有点位 9；但最终 `log_num=3` 正常，且失败原因只有配速。说明：

- 打卡点：按 `log_data` 的到达记录统计；
- 抓拍：按独立摄像头事件统计；
- 抓拍不要求覆盖全部打卡点，只需满足自己的次数与点位覆盖门槛；
- 走完所有打卡点也不能替代抓拍。

---

## 9. 抓拍字段模型与云端校验边界

### 9.1 观察到的状态模型

```text
操场摄像头/人脸识别系统
       │ 真实命中：type、device_index_code、point_id、site_name、event_time
       ▼
服务端抓拍事件库（按账号、时间、点位等关联）
       │
       ├─ Run2/getCaptureStatus → capture_num / site_num / miss_num / miss_site_num / data[]
       │
       └─ Run/stopRunV278 终审
              ├─ 抓拍规则：次数 + 点位覆盖 + 时间间隔 + 时间窗
              ├─ 打卡规则：log_data、log_num
              ├─ 轨迹/配速/里程/步区规则
              └─ record_status / record_failed_reason / capture_num（详情）
```

### 9.2 两种失败原因要分开看

已在原始响应中直接观察到：

| 终审原因 | 触发条件 |
|---|---|
| `抓拍数量不符合要求，未达到合格标准` | 真实抓拍或点位覆盖不足；即使 log_num 合格也拒绝 |
| `跑步速度过快，高于标准配速` | 抓拍数量已达标（详情 capture_num=4）但按上报 distance/used_time 算出的配速超限 |

这也说明终审不是一个“抓拍够不够”的单一判断，而是多条规则分别计算，命中哪条就返回对应原因。

### 9.3 有效记录长什么样

公开抓拍样本中，一条历史有效记录在详情里：

```text
record_status = "1"
record_failed_reason = "自动确认有效"
capture_num = 5
log_num = 3
capture_log = 五条带时间、点位、设备标识的摄像头事件
```

`stopRunV278` 响应里没有 `capture_num`，它只在之后的详情/历史记录实体中出现。因此提交请求成功只代表业务请求返回，是否计入有效次数要看终审 `record_status`。

### 9.4 客户端字段与云端字段

| 字段 | 所在位置 | 作用 |
|---|---|---|
| `capture_type` / `capture_config` | beforeRun 响应 | 下发抓拍模式和配额/间隔规则 |
| `point_ids` | getCaptureStatus 请求 | 本场点位集合 |
| `distance` / `start_time` / `end_time` | getCaptureStatus 请求 | 提供本地里程、会话时间用于服务端关联与聚合 |
| `ids` | getCaptureStatus 请求 | capture_type3 等模式使用的本地时钟标识，观察中学期为 `""` |
| `capture_num` / `site_num` | 状态/详情响应 | 已接受抓拍次数 / 已覆盖点位数 |
| `miss_num` / `miss_site_num` | 状态响应 | 剩余抓拍次数 / 剩余点位覆盖数 |
| `data[]` | 状态响应 | 服务端已接受事件，含 `event_time/point_id/site_name/device_index_code` |
| `log_data` | stopRun 请求 | 各打卡点到达坐标与时间，与抓拍事件分开 |
| `capture_log` | 记录详情/列表 | 最终归属该记录的抓拍事件集合；有效记录可能含多条 |
| `zfb_face_verify_num` / `zfb_face_verify_log` | 记录详情 | 支付宝/其他主动刷脸核验统计；本次为 -1 或空，不是本站抓拍来源 |

### 9.5 摄像头数与设备标识

在一次有效记录的 5 条抓拍日志中，同一 `point_id` 可以出现不同 `device_index_code`。因此“设备码数量”“点位数量”“物理摄像头数量”不是简单一对一。客户端只拿得到不透明设备标识；实际硬件拓扑、摄像头是否共用厂商平台、设备如何认定同一人脸，均不在公开材料中，无法仅从记录下结论（D）。

---

## 10. 公开资料对照

以下为静态阅读的第三方公开研究，不等于官方源码或当前学校后端：

- **[BAB2007/budalepao-run-helper](https://github.com/BAB2007/budalepao-run-helper)**：对官方 Android App 4.3.3 协议还原较完整；其 [Issue #2](https://github.com/BAB2007/budalepao-run-helper/issues/2) 报告过 3/3 打卡但抓拍 0 次被拒，原因文本与本报告一致。
- **[guiheng123/budaolepao](https://github.com/guiheng123/budaolepao)**：公开了官方 4.3.3 脱壳重打包 APK。静态反编译显示官方客户端 `getCaptureStatus` 主要用于展示剩余抓拍/结束确认；`stopRunV278` 不发送 `capture_num/miss_num/miss_site_num`，捕获计数并非客户端自报。
- **[GDYSUO/ctbu-lepao-suo](https://github.com/GDYSUO/ctbu-lepao-suo)**：公开了一个未启用动态抓拍的学校的成功报文。该样本 `is_capture_zone=0`、`capture_num=-1`、`capture_log=[]`、`record_status=1`。说明 `-1` 可能代表不适用/未启用，不能把本次学校的 0 与它混为一谈。
- **[guiheng123/norunforme](https://github.com/guiheng123/norunforme)**：第三方 Web 控制台，其 Node 进程只是转发到上游的本地 BFF，不包含官方校验实现；不能把它当服务端仿真器。
- 官方 App 4.3.3 还有独立的 `Run2/faceVerify` 自拍链（照片先传 OSS，再提交，失败也可能返回 `run_face_verify_id`）。但本次学校配置为摄像头站点抓拍，抓拍日志是 `type=0` 设备事件，记录详情 `zfb_face_verify_num=-1`，不能把自拍链与运动场无感抓拍混为一谈。

---

## 11. 负结果与未解决问题

### 11.1 负结果

| 尝试 | 结果 |
|---|---|
| 只改本地 getCaptureStatus 的 miss 值 | 本地达标，服务端仍判抓拍不足 |
| 伪造事件时间并塞入本地 data | 只能骗过客户端，终审 capture_log 为空 |
| Fake Location 完成轨迹与打卡 | capture_num 始终 0 |
| 提交合理步频/步数 | 不产生抓拍 |
| 在 log_data 写打卡点时间 | 不产生抓拍，打卡与抓拍分开 |
| 在 stopRun 请求里寻找可填的 capture 字段 | 小程序业务载荷没有这些字段 |
| 查找客户端的抓拍上报接口 | 原始包未发现；只有查询、OSS 上传和普通跑步接口 |

### 11.2 未解决问题（D）

1. 同点/异点间隔边界值和严格比较符；
2. 暂停计时后抓拍在恢复计时时是否还触发客户端回填/后续本地判断（本次服务端状态已确认，客户端内部状态未逐帧比对）；
3. 服务端是否除即时终审外，还有公开资料提到的异步二次复审；本次只观察到即时拒绝，未等待更长时间看状态是否变化；
4. 有效记录是否可能在稍后被异步改判，以及 `record_status` 不同数值（如 0、1、5、53）的完整语义；
5. 摄像头厂商如何判定身份、跟踪轨迹、去重、防照片/视频、设备时钟同步；
6. `site_num/is_tool` 在其他抓拍策略下的精确公式。

---

## 12. 为什么没有继续尝试云端注入

在决定是否继续探测之前，对原始小程序运行包与全部解包源码做了只读静态检查，结论是：

- 客户端只调用乐跑业务 API 查询抓拍状态与提交跑步记录；
- 没有抓拍事件上报接口、摄像头 SDK、设备云回调 URL、Webhook 或相应凭据；
- 抓拍结果只以服务端响应和历史记录字段出现；
- 想人为制造一条被抓拍库接受的记录，必须攻击摄像头/识别平台或其上游服务，而不是继续在微信小程序里找参数。

这一层的风险与客户端本地测试完全不同：

1. **入口未知。** 摄像头厂商、管理网段、设备认证协议、回调验签均不出现在客户端，继续“试接口”基本是盲猜外部关键系统。
2. **身份可追溯。** 测试使用实名校园账号与校园网，异常请求、注入尝试和越权访问会直接关联本人。
3. **风控与日志。** 校园业务后端通常有 WAF、接口验签、频率限制、异常轨迹与抓拍一致性风控；提交端已有明确的配速/抓拍复核，说明服务端并不信任客户端。
4. **影响性质不同。** 改本地显示只影响本机；向云端注入伪造抓拍可能干扰成绩认定、体育考核与设备安全，后果不再是个人测试范围。
5. **缺少低风险验证路径。** 没有公开协议、测试环境或授权范围可以安全试探摄像头平台，任何主动写入都不可撤销。

因此项目在这里停止：**本地分析与实跑对照到此为止，没有向摄像头平台或学校后端发起注入尝试。**

---

## 13. 复现与开源说明

如要复现，仅建议在自己账号、自己设备、授权场地进行，并将所有身份凭据、签名 URL、设备码、精确坐标保存在本地不上传。本文的可公开核心证据形态为：

```text
GET_CAPTURE_STATUS_REQUEST       脱敏后的游戏/点位/里程/起止时间字段
GET_CAPTURE_STATUS_RESPONSE      服务端原始聚合响应
GET_CAPTURE_STATUS_DECISION      观察模式仅记录 observe_only
RUN_CONFIG_RESPONSE              服务端下发抓拍/人脸/检查配置
STOP_RUN_REQUEST                 距离、时间、步数、log_data 等（凭据脱敏）
STOP_RUN_RESPONSE                record_status、原因、log_num、time
RECORD_RESPONSE                  详情 capture_num、capture_log 等
```

本报告不附带可用于绕过当前学校系统的提交脚本或摄像头伪造代码。研究目的在于解释客户端状态、服务端抓拍事件与计分规则之间的关系，并为修复“本地计时暂停导致配速/成绩异常”的问题提供可复核证据。

## 14. 时间线索引

| 时间（2026-12-26，UTC+8） | 实验 |
|---|---|
| 07:48–08:05 | 测试模式：本地伪造 `miss_num=0`，终审仍抓拍不足 |
| 10:19–10:36 | Fake Location，正常计时，仅记录无效终态 |
| 10:47–10:56 | Fake Location，全程观察 Hook，8 轮原始状态全部 0 抓拍，配速正常但被抓拍拒绝 |
| 11:20–11:41 | 计时暂停后到场抓拍：4 次真实抓拍被接受并记入详情；因上报用时被截短导致配速过快而无效 |

## 15. 一句话总结

**客户端 `miss_num` 只是服务端抓拍账本的投影；真实摄像头事件与终审规则在云端。本地篡改、虚拟定位、伪造打卡都无法代替抓拍；计时暂停 bug 可以让暂停期间的抓拍被正常计数，但会让 `used_time` 与 `distance` 的核算失真，表现为配速异常。**
