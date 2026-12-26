# 脱敏证据样本

本目录只包含由 `tools/sanitize_evidence.py` 生成的公开样本。原始证据 NDJSON、手机/微信 MMKV 镜像、APK session 日志不在仓库。

## 1. 样本索引

| 目录 | 原始事件数 | 说明 |
|---|---:|---|
| `samples/01_spoof_local_only/` | 55 | 07:48–08:05 夜间场。测试 Hook 只在本地 `JSON.parse` 后把 `miss_num/miss_site_num` 清零并补本地事件；完整保留 17 轮 `REQUEST / ORIGINAL / PATCHED`，以及 `stopRunV278` 请求、终审响应、记录详情 |
| `samples/02_fake_location_observe/` | 32 | 10:43 安装后捕获的配置、记录列表与详情；10:47–10:56 白天 Fake Location 正常计时的 8 轮 `REQUEST / ORIGINAL / DECISION(observe_only)`；终审与详情 |
| `samples/03_paused_timer_capture/` | 447 | 与 02 同一份 V5 运行缓冲继续累积。包含 02 的全部事件，加上 11:20–11:41 暂停计时实验的 137 轮状态查询、4 次真实抓拍导致的 `capture_num 0→1→2→3→4`、两次 stop（上一场 Fake Location + 本次暂停计时实验）及详情 |

> 03 与 02 有重叠：V5 状态在 02 后未结束，03 是同一 runtime 的后续快照。若需要独立计数，03 中 `RUN_CONFIG_RESPONSE seq=3` 之后到第二次 `STOP_RUN_RESPONSE` 为暂停计时实验；其中前 8 轮抓拍查询属于 02 的 10:47 场。

每个目录仅含 `evidence.sanitized.ndjson`。每行是一个事件对象，可直接 `jq`/Python 解析。时间字段 `time` 为测试手机本地时间（UTC+8），`ts` 为毫秒时间戳。

## 2. 事件种类

| `kind` | 说明 |
|---|---|
| `HOOK_INSTALLED` | payload 进入 V8；`mode=observe/spoof`、`version`、`hasWx` 等 |
| `RUN_CONFIG_RESPONSE` | 含下发布规则的解密业务对象；`summary` 抽取抓拍、人脸、`run_check` 等字段，`raw` 为脱敏后的完整 JSON 字符串 |
| `GET_CAPTURE_STATUS_REQUEST` | 抓拍状态查询出站业务对象：`fields` 含 `game_id/point_ids/start_time/end_time/distance/ids` 等 |
| `GET_CAPTURE_STATUS_RESPONSE_ORIGINAL` | 服务端原始返回：`summary` + `raw` |
| `GET_CAPTURE_STATUS_RESPONSE_PATCHED` | 仅 spoof 模式：`appended`、`summary_after`、`raw_after` |
| `GET_CAPTURE_STATUS_DECISION` | 观察模式 `observe_only`；spoof 模式 `skip_no_fresh_request` 等 |
| `STOP_RUN_REQUEST` | `fields`：`game_id/start_time/end_time/distance/used_time/step_info/step_num/log_data/record_file/...`；敏感鉴权字段已占位 |
| `STOP_RUN_RESPONSE` | 提交后的即时终审：`summary` + `raw`（`record_status/record_failed_reason/log_num/time` 等） |
| `RECORD_RESPONSE` | 记录列表或详情：`summary` + `raw`；列表顶层有 `total_num/list[]`，详情有 `capture_num/capture_log/record_status/...` |

注意：payload 的 `raw` 字段是**JSON 字符串**，读取时通常需要二次 `json.loads(event["raw"])`。`fields.log_data`、`step_info` 同样是字符串内嵌 JSON。脱敏工具递归解析这些字符串后又压缩序列化，所以仍是合法 JSON 字符串。

## 3. 关键观察点

### 01：本地改写与云端真实状态分离

- 每轮 `GET_CAPTURE_STATUS_RESPONSE_ORIGINAL.raw`：

```json
{"capture_num":0,"site_num":0,"is_tool":0,"miss_num":2,"miss_site_num":2,"data":[]}
```

- 每轮 `GET_CAPTURE_STATUS_RESPONSE_PATCHED.summary_after`：

```json
{"miss_num":0,"miss_site_num":0,"capture_num":0,"server_event_count":3,"server_event_points":["6","9","8"]}
```

- `STOP_RUN_RESPONSE.summary`：`record_status=0`、`capture_num` 不存在、原因为抓拍数量不足；
- 紧随 `RECORD_RESPONSE.summary`：`record_status="0"`、`capture_num=0`、`capture_log=[]`。

### 02：Fake Location 正常观察

- 8 次 `ORIGINAL.raw` 均为：

```json
{"capture_num":0,"site_num":0,"is_tool":0,"miss_num":4,"miss_site_num":2,"data":[]}
```

- 每次 `DECISION.action` 都是 `observe_only`；
- 终审 `record_failed_reason` 为“抓拍数量不符合要求，未达到合格标准”，`log_num=3,distance=2.02,time=489`。

### 03：暂停计时后真实抓拍的逐次状态

在 03 中筛选 `GET_CAPTURE_STATUS_RESPONSE_ORIGINAL`，取 `raw` 二次解析的 `summary`：

| 手机本地时间 | `capture_num` | `site_num` | `miss_num` | `miss_site_num` | `data` 长度 |
|---|---:|---:|---:|---:|---:|
| 11:20:11 起 | 0 | 0 | 4 | 2 | 0 |
| 11:21:30 起 | 1 | 1 | 3 | 1 | 1 |
| 11:24:34 起 | 2 | 2 | 2 | 0 | 2 |
| 11:27:23 起 | 3 | 2 | 1 | 0 | 3 |
| 11:30:03 起 | 4 | 2 | 0 | 0 | 4 |
| 至 11:41:14 | 4 | 2 | 0 | 0 | 4 |

抓拍事件时间（`data[].event_time`，并非观察到该状态的轮询时间）：

```text
11:21:14  point_id 6  田径场北  dev-6a7c7b0edc
11:24:22  point_id 8  田径场南  dev-01e2b30842
11:27:12  point_id 6  田径场北  dev-6a7c7b0edc
11:29:56  point_id 6  田径场北  dev-6a7c7b0edc
```

同点间隔：第一次→第二次 358 秒，第二次→第三次 164 秒。最终 `STOP_RUN_RESPONSE`：

```json
{"record_id":"rec-redacted-alias","record_status":0,"record_failed_reason":"跑步速度过快，高于标准配速","log_num":3,"distance":2.01,"time":358}
```

实际文件中的记录别名是 `rec-` 加十个十六进制字符，此处仅作示意。最终 `RECORD_RESPONSE` 中：

- `record_status="0"`，原因同上；
- `capture_num=4`；
- `capture_log` 4 条，其 `event_time/point_id/site_name/device alias` 与实时 `data[]` 一致；
- `log_num="3"`，`distance="2.01"`，`time="358"`，`zfb_face_verify_num=-1`。

03 中前一场 Fake Location 的 `STOP_RUN_RESPONSE`（seq3）与本次暂停计时实验的 `STOP_RUN_RESPONSE`（seq5）可通过 `record_id` 别名、`distance/time/reason` 区分。

## 4. 脱敏与可关联性

- 所有设备编号替换为 `dev-<HMAC前缀10>`，同一真实设备在三份样本中保持同一假名，可分析“同一点位重复命中同一设备”；
- 记录 `id/record_id` 替换为 `rec-<hash10>`，同一记录在实时终审、记录详情、列表中的引用仍可关联；
- `uid`、token、sign、card_id、student_num、mobile*、学校标识、坐标、签名 URL、云凭据、记录文件对象键均替换为占位符；
- 仍保留：日期时间、点位数字 ID、田径场方位名（北/南/西）、抓拍计数状态、错误原因、距离、用时、步数、请求字段结构、规则配置。

详细审计见 [../docs/SANITIZATION.md](../docs/SANITIZATION.md)。

## 5. 使用建议

```python
import json
for line in open("evidence.sanitized.ndjson", encoding="utf-8"):
    e = json.loads(line)
    if e["kind"] == "GET_CAPTURE_STATUS_RESPONSE_ORIGINAL":
        raw = json.loads(e["raw"])
        print(e["time"], raw["capture_num"], raw["miss_num"], len(raw["data"]))
```

样本只用于离线分析，不是可直接重放的线上请求：凭据字段已替换为占位符，学校标识、设备 UUID、坐标、签名 URL 等均已移除。
