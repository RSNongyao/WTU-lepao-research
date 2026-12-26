# 步道乐跑抓拍机制研究

> 微信小程序逆向 · Frida 动态取证 · 原始报文对照实验 · 云端校验边界

本仓库记录了对某高校“智慧体育平台”微信小程序跑步模块的授权自测研究：从最初提供的 WXAPKG 包出发，还原抓拍同步、计时与提交逻辑；用本地 Frida Hook 和微信 MMKV 取证，在本人账号上完成多组对照实跑，确认步道乐跑服务端的抓拍计数与成绩复核机制。

**完整长文报告：[REPORT.md](REPORT.md)**（建议先读本页概览，再按需查阅报告与源码。）

> 所有测试仅用于本机协议研究。本仓库不包含真实账号凭据、token、签名、学号、姓名、完整设备标识、精确坐标或可复现的云端注入工具；没有对学校后端、摄像头平台进行主动注入或未授权访问。

---

## 1. 核心结论

| 问题 | 实测结论 |
|---|---|
| 抓拍合格由谁决定？ | **服务端**。小程序的 `miss_num/miss_site_num/capture_num/data[]` 都是服务端聚合状态 |
| 改本地 `getCaptureStatus` 响应有效吗？ | 只改变本机显示和流程；服务端终审仍按真实抓拍库拒绝 |
| Fake Location 能替代抓拍吗？ | 不能。位置、轨迹、步数、打卡点都可以模拟，但 `capture_num` 仍为 0 |
| 打卡和抓拍是一回事吗？ | 不是。`log_data/log_num` 与 `capture_log/capture_num` 是两套独立门槛 |
| 抓一次手机计数为什么减一？ | 服务端接受一个真实事件后，`capture_num+1`、`miss_num−1`；命中新点位还会使 `site_num+1`、`miss_site_num−1` |
| 同一摄像头能重复计数吗？ | 能，但受同点间隔约束。本项目学校配置 `same_point_interval=90` 秒；实测同一点两次有效事件间隔 164、358 秒均计数 |
| 计时暂停期间的抓拍算吗？ | **算**。本次在本地计时片段开始前产生的 4 次真实抓拍被服务端逐次接受，最终写入记录详情 |
| 为什么暂停计时后被判无效？ | 本次抓拍已达到 4 次且覆盖 2 个点位；失败原因是 `used_time=358`、`distance=2.01` 被算成 20.21 km/h，终审返回“跑步速度过快，高于标准配速” |

一句话：**客户端 `miss_num` 只是服务端抓拍账本的投影；真实摄像头事件与终审规则在云端。**

---

## 2. 仓库结构

```text
lepao-capture-research/
├─ README.md                       本文件：研究总览与导航
├─ REPORT.md                       完整实验报告（方法、原始字段、对照实验、结论）
├─ LICENSE                         MIT + NO CLAUDE License (MITNC-1.0)
├─ decompiled/
│  ├─ README.md                    反编译源码说明与文件地图
│  └─ miniprogram/                 我们还原出的跑步页可读源码摘录
├─ tools/
│  ├─ README.md                    工具链架构、构建与运行说明
│  ├─ frida-agent/                 Frida V8 注入代理、取证 payload、构建脚本
│  ├─ apk-controller/              Android 控制器源码、脚本、Manifest
│  ├─ extract_evidence.py          从镜像 MMKV 解码证据 NDJSON 并汇总
│  ├─ sanitize_evidence.py         发布前脱敏工具
│  └─ wxapkg-reverse/              基础解包/定位脚本（实验性，路径已去本地化）
├─ evidence/
│  ├─ README.md                    字段模型、证据级别、样本索引
│  └─ samples/
│     ├─ 01_spoof_local_only/      只改本地响应的完整脱敏证据
│     ├─ 02_fake_location_observe/ Fake Location 正常模拟的观察证据
│     └─ 03_paused_timer_capture/  暂停计时前后 145 次状态查询与 4 次真实抓拍
└─ docs/
   ├─ PUBLIC_RESEARCH.md           公开协议/官方 App 反编译对照
   └─ SANITIZATION.md               脱敏字段、假名规则、排除项与审计结果
```

---

## 3. 从原始 WXAPKG 看到了什么

最初材料是 `login.wxapkg / main.wxapkg / run.wxapkg` 三块。跑步子包经解包、格式化后，我们保留了与抓拍直接相关的可读源码摘录：

- [`runing.readable.js`](decompiled/miniprogram/runing.readable.js)：跑步页核心状态机。包括抓拍策略分支、后台轮询、暂停/继续、位置与点位同步、`getCaptureStatus` 调用；
- [`capture_sync.readable.txt`](decompiled/miniprogram/capture_sync.readable.txt)：`checkMissNum()`、`updatePointsState()`、抓拍间隔判断与点位回填；
- [`handleClickIcon.txt`](decompiled/miniprogram/handleClickIcon.txt)：真实抓拍查询触发、`chooseImage({sourceType:["camera"]})` 上传记录图片的流程；
- [`startrun.readable.txt`](decompiled/miniprogram/startrun.readable.txt)：开始跑步与 `beforeRunV260` / `getTimestampV278`；
- [`timer_hooks.readable.txt`](decompiled/miniprogram/timer_hooks.readable.txt)：时间戳、计时相关逻辑；
- [`uploadToOSS.readable.txt`](decompiled/miniprogram/uploadToOSS.readable.txt)：轨迹/记录文件上传到 OSS。

### 源码层确认的关键事实

1. 业务请求 `getCaptureStatus` 参数包含 `game_id, point_ids, start_time, end_time, distance, ids`。
2. 客户端将返回的 `capture_num / site_num / miss_num / miss_site_num / data[]` 用于本地展示与状态判断。
3. 对 `capture_type=2/3` 一类模式，客户端会把服务端返回的 `event_time` 与本地点位时间比较；这只是**消费服务端事件**，不是生成抓拍事件。
4. 抓拍轮询与本地“长时间未抓拍则弹窗结束”的逻辑只是辅助流程；最终是否有效仍由服务端决定。
5. `chooseImage({sourceType:["camera"]})` 是给记录图片/凭证选择图片并上传 OSS，与设备抓拍事件 `capture_log` 无关。
6. **静态扫描整个原始运行子包未发现抓拍事件上报接口、摄像头厂商 SDK、设备回调 URL、Webhook 或相关凭据。** 对 115 个解包源文件检索 `uploadCapture/captureFile/captureCallback/device_index_code/same_point_interval` 等词均未发现写入链。

---

## 4. 测试工具链

完整说明见 [tools/README.md](tools/README.md)。核心分三层：

```text
① Frida outer agent（Java 层）
   Hook com.eclipsesource.mmv8.V8 的业务脚本执行方法
   在脚本文本前插入取证 payload
              │
              ▼
② 业务 JS payload（微信小程序 V8 内）
   JSON.stringify：留存将要发送的业务字段（敏感字段占位脱敏）
   JSON.parse：留存解密后的服务端原始响应；测试模式可选改写本地对象
   通过 wx.setStorageSync 持久化 NDJSON
              │
              ▼
③ 证据传输与解码
   微信 AppBrandMMKVStorage<id> 中保留明文键 __wtuCaptureEvidenceV3
   控制器镜像 MMKV 文件；extract_evidence.py 从多个快照中选主证据并解析
   sanitize_evidence.py 将真实标识替换为稳定假名后发布
```

### 4.1 Frida Agent

文件：[`tools/frida-agent/`](tools/frida-agent/)

- `agent_template.js`：Frida Java 层 Hook，拦截 V8 单脚本和批量请求入口，在脚本前注入取证 payload；5 秒心跳用于确认 Agent 存活并强制刷新日志缓冲。
- `payload.js`：运行在小程序业务 V8 内的取证/测试逻辑；
  - 观察模式（`observe`）：绝不修改返回值；
  - 测试模式（`spoof`）：仅把本地 `getCaptureStatus` 的 `miss_num/miss_site_num` 清零并补本地事件，用来证明客户端修改无法骗过云端；
  - 支持识别 `getCaptureStatus` 请求、抓拍原始/改写后响应、`beforeRunV260` 配置响应、`stopRunV278/stopFreeRunV220` 请求与服务端终审、记录详情响应；
  - 通过 `wx.setStorageSync` 保存到微信 MMKV；程序升级到 V6 后支持同一场未结束跑步跨运行时继承未完成证据。
- `build_agent.py`：将 `payload.js` 按模式替换后与模板组合成 Frida 可编译输入。

不随仓库发布的二进制：`frida-inject`、编译后的大 JS bundle、测试签名 APK、keystore。

### 4.2 APK 控制器

文件：[`tools/apk-controller/`](tools/apk-controller/)

- `MainActivity.java`：原生 Android 控制界面。Root 启动观察/测试模式，显示 Agent 心跳、V8 回调计数、注入次数、证据通道与原始摘要；保留日志滚动位置并过滤上一场旧证据，避免自动刷新把界面拉回顶部。
- `assets/controller.sh`：root 控制器。监听 `com.tencent.mm:appbrand*` 进程，给每个进程启动一个 `frida-inject`；失败退避避免冻结时刷日志；从 `/proc/1/root/.../AppBrandMMKVStorage<id>` 镜像微信 MMKV 到 APK 私有目录。
- `AndroidManifest.xml`：应用声明与 SDK 版本。

### 4.3 证据提取与脱敏

- `tools/extract_evidence.py`：可直接 `--input` 给 MMKV 镜像，或 `--adb <serial>` 从手机拉取。它解析 MMKV 中所有同名键快照，选“最新活跃时段内事件最多”的主证据，输出 `evidence.ndjson` 与 `summary.json`。
- `tools/sanitize_evidence.py`：发布前脱敏，详见 [docs/SANITIZATION.md](docs/SANITIZATION.md)。

### 4.4 WXAPKG 逆向辅助脚本

`tools/wxapkg-reverse/` 是研究早期用于包结构统计、定位模块、重建可读文件的实验性脚本，路径已替换为占位符。它们不是一键脱壳器；仅作为研究过程记录保留。

---

## 5. 原始取证字段模型

### 5.1 `getCaptureStatus` 业务响应

原始响应示例（白天无抓拍时）：

```json
{"capture_num":0,"site_num":0,"is_tool":0,"miss_num":4,"miss_site_num":2,"data":[]}
```

真实抓拍事件出现后：

```json
{
  "capture_num": 4,
  "site_num": 2,
  "is_tool": 0,
  "miss_num": 0,
  "miss_site_num": 0,
  "data": [
    {"type":"0","point_id":"6","site_name":"田径场北","event_time":"2026-12-26 11:21:14"},
    {"type":"0","point_id":"8","site_name":"田径场南","event_time":"2026-12-26 11:24:22"},
    {"type":"0","point_id":"6","site_name":"田径场北","event_time":"2026-12-26 11:27:12"},
    {"type":"0","point_id":"6","site_name":"田径场北","event_time":"2026-12-26 11:29:56"}
  ]
}
```

实际响应还含 `device_index_code`；公开样本中用稳定假名 `dev-xxxxxxxxxx` 代替。

### 5.2 字段语义（实测）

| 字段 | 含义 | 实测变化 |
|---|---|---|
| `capture_num` | 服务端已接受的真实抓拍总次数 | 0→1→2→3→4 |
| `site_num` | 已命中的不同抓拍点位数 | 0→1→2，同点重复不增加 |
| `miss_num` | 还差的抓拍总次数 | 白天 4→3→2→1→0；夜间初始为 2 |
| `miss_site_num` | 还差的抓拍点位覆盖数 | 2→1→0，达到 2 个不同点后保持 0 |
| `data[]` | 服务端事件列表 | `type/device_index_code/event_time/point_id/site_name` |
| `capture_log` | 成绩详情中归属该记录的抓拍事件 | 有效记录保存全部 4 条；FakeLocation 记录为空 |
| `zfb_face_verify_num` | 支付宝/主动刷脸统计 | 本次 -1/空；与站点摄像头抓拍不同账本 |

### 5.3 本次下发的规则配置（原始字段）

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
    "config": [{
      "min_distance": "0", "max_distance": "0",
      "day_capture_site_num": "2", "day_capture_num": "4",
      "night_capture_site_num": "2", "night_capture_num": "2"
    }]
  }
}
```

- 白天 08:00–18:00：至少 **4 次抓拍、覆盖 2 个不同点位**；
- 夜间：至少 **2 次抓拍、覆盖 2 个不同点位**；
- 同点重复计数间隔 90 秒，不同点 15 秒；
- 学校/学期/跑区不同可能改变规则，不能当作全局常量。

---

## 6. 四组对照实验

| # | 时段 | 操作 | `capture_num` | 终审结果 | 结论 |
|---|---|---|---:|---|---|
| 1 | 07:48–08:05 夜间 | 本地测试模式把 `miss_num/miss_site_num` 改成 0，补本地事件 | 0 | `record_status=0`，“抓拍数量不符合要求” | 改本地响应只能骗客户端 |
| 2 | 10:19–10:36 白天 | Fake Location 正常计时（未逐包取证；结果为随后记录列表原始响应） | 0 | 列表 `record_status="53"`、`error_type="53"`、`run_score=0` | 模拟轨迹可生成无效记录，不计有效次数 |
| 3 | 10:47–10:56 白天 | Fake Location 正常计时，观察模式 | 0 | `record_status=0`，“抓拍数量不符合要求”，`log_num=3,distance=2.02,time=489` | 轨迹/步数/打卡不能替代抓拍 |
| 4 | 11:20–11:41 白天 | 计时暂停期间到场真实抓拍，含重复同一点 | **4** | `record_status=0`，“跑步速度过快，高于标准配速” | 暂停期间真实抓拍被接受并写入详情；配速核算被截短用时影响 |

### 6.1 计时暂停实验细节

- 最终提交：`start_time=11:20:11`，`end_time=11:41:20`，墙钟跨度 1269 s，`used_time=358 s`，`distance=2.01 km`，`step_num=433`。
- 上报计时只对应约 11:35:22 起，而全部 4 次抓拍发生在 11:21:14–11:29:56，均早于计时恢复。
- 服务端实时状态仍按 4→3→2→1→0 递减，最终 `capture_log` 保存了 4 条真实摄像头事件。
- 最终失败原因只有配速。上报值算出 `2.01 km / 358 s = 20.21 km/h`；若按墙钟 1269 s 算约 5.70 km/h。暂停的约 15 分钟未计入 `used_time`，但暂停期间里程保留了。
- 这证明本地计时暂停不影响真实抓拍在服务端的计数；该 bug 影响的是用时、配速、里程的核算一致性。

---

## 7. 证据文件说明

三组脱敏 NDJSON 样本位于 `evidence/samples/`，详见 [evidence/README.md](evidence/README.md)。

| 样本 | 事件数 | 关键内容 |
|---|---:|---|
| 01_spoof_local_only | 55 | 17 次请求/原始响应/本地改写响应、终审 response、详情 `capture_num=0` |
| 02_fake_location_observe | 32 | 8 轮完整正常观察、请求/响应/observe_only、终审“抓拍不足” |
| 03_paused_timer_capture | 447 | 145 次抓拍状态轮询（8 次为上一场正常模拟 + 137 次本次）、2 次最终提交、真实抓拍 `capture_num=4`、配速拒绝、记录详情 4 条 capture_log |

每个样本均经过 `tools/sanitize_evidence.py`：

- `uid/token/sign/card_id/student_num/mobileDeviceId/mobileModel/mobileOsVersion/nonce` → 占位符；
- `latitude/longitude/longtitude` → `<redacted-coordinate>`；
- `device_index_code` → `dev-<hash10>`，同设备在各处保持同一假名；
- `id/record_id` → `rec-<hash10>`；
- 签到机构/学校相关字段、签名 OSS URL、记录文件路径、云凭据 → 占位符；
- 保留点位编号、时间、抓拍计数、状态码、错误原因、距离、用时、请求字段名等研究所需信息。

原始证据只存在研究者本机，不在仓库。

---

## 8. 公开研究对照

详见 [docs/PUBLIC_RESEARCH.md](docs/PUBLIC_RESEARCH.md)。简要关系：

- [BAB2007/budalepao-run-helper](https://github.com/BAB2007/budalepao-run-helper)：官方 App 4.3.3 协议复刻与问题报告，Issue #2 同样呈现“打卡全过但抓拍不足”；
- [guiheng123/budaolepao](https://github.com/guiheng123/budaolepao)：公开官方 4.3.3 脱壳包，静态分析支持“抓拍计数由服务端保存，stopRun 不自报 capture_num”；
- [GDYSUO/ctbu-lepao-suo](https://github.com/GDYSUO/ctbu-lepao-suo)：非抓拍学校 `capture_num=-1` 样本，反衬本报告抓拍学校的 `capture_num=0` 语义；
- 官方 App 另有 `Run2/faceVerify` 自拍核验链，但本次学校启用的是站点无感抓拍，二者不能混同。

公开资料只作旁证，本报告结论以第 5–6 节本次原始响应与实跑为准。

---

## 9. 风险判断与停止点

在确认“云抓拍是权威账本”后，曾评估是否能不到操场伪造抓拍并做过纯静态入口分析。结论：

- 客户端没有抓拍写入接口；继续只会在未知的摄像头/识别平台或云端上盲探；
- 校园实名账号、校园网、WAF、频控、成绩复核与设备审计使主动注入具有明确归因和高风险；
- 即使能够写本地事件或伪造记录图片，也不会进入服务端 `capture_log`；没有低风险的验证入口。

因此项目在“本地协议研究 + 本人实跑对照”处停止，**没有进行摄像头/云端注入尝试**。详见 REPORT.md 第 12 节。

---

## 10. 未解问题

- 同点/异点间隔在 89/90/91 s、14/15/16 s 的严格边界；
- 摄像头物理数量、点位与设备标识的多对多关系、设备侧去重；
- 记录终态状态值 `0/1/5/53` 在即时响应、列表、详情及可能的异步复核中的完整映射；
- 本地计时暂停在客户端内部如何影响回填/警告状态（服务端计数已确认）；
- 其他学校/版本规则不同，不能将本报告配置外推为全局规则。

---

## 11. 发布前检查清单

- [x] 原始 ZIP、APK、内存转储、MMKV 原文件未放入仓库；
- [x] token、sign、学号、账号号、姓名、设备 UUID、API 密钥不在文档/工具/样本中；
- [x] 设备编号、记录号只保留不可逆稳定假名；
- [x] 精确经纬度、学校机构名称、OSS 签名 URL 已移除；
- [x] 工具中的本地用户名、开发机目录、真实设备 serial 示例已去标识化；
- [x] 原创代码、工具源码、证据样本与文档采用 **MIT + NO CLAUDE License (MITNC-1.0)**，全文见 [LICENSE](LICENSE)；
- [x] `decompiled/` 的研究用小程序还原摘录经项目维护者确认保留，但不纳入 MITNC，仍归原小程序权利人所有（详见 [decompiled/README.md](decompiled/README.md)）。

---

## 12. 许可证与第三方材料

本项目原创的文档、脱敏证据样本、Frida payload/控制器/提取脚本等，按 **MIT + NO CLAUDE License (MITNC-1.0)** 授权：

- 对非 Excluded Party：保留 MIT 风格的广泛许可，可自由使用、修改、分发、再许可及商业使用；
- 对 Anthropic, PBC 及其关联方、代表其行为的个人、由其拥有或控制的爬虫/模型/管线等 Excluded Party：不授予任何版权、专利、数据挖掘或使用许可；
- 任何再分发/衍生作品必须保留版权、许可声明与第 2 节 NO CLAUDE 限制；
- 全文及正式 SPDX 标识 `LicenseRef-MITNC-1.0` 见根目录 [LICENSE](LICENSE)，上游规范来源：<https://github.com/the-shop/mitnc/blob/v1.1/versions/MITNC-1.0/LICENSE>（冻结版 `versions/MITNC-1.0/LICENSE`）。

注意：MITNC 是针对特定主体的源代码可见许可，不是 OSI 认证的开源许可证，GitHub 可能显示为 `Other`。`decompiled/` 的第三方小程序局部还原摘录不属于上述授权范围，仍归原权利人；引用仅供研究与评论。本说明不构成法律意见。

---

## 13. 进一步阅读

- [完整研究报告 REPORT.md](REPORT.md)
- [反编译源码导读](decompiled/README.md)
- [工具链说明](tools/README.md)
- [证据样本与字段说明](evidence/README.md)
- [公开资料对照](docs/PUBLIC_RESEARCH.md)
- [脱敏方法与审计](docs/SANITIZATION.md)
