# 脱敏方法与发布前审计

本仓库面向公开 GitHub 发布。所有证据样本由 `tools/sanitize_evidence.py` 从本机原始 NDJSON 自动生成；原始账号日志、MMKV 二进制、APK 会话日志不在仓库。

## 1. 发布边界

**不发布：**

- 微信账号 `uid`、学号、姓名、昵称、`card_id`、`token`、请求 `sign`、nonce；
- 真实 `record_id` 和用户历史成绩标识（以稳定假名代替）；
- 设备 UUID、型号、系统版本、`device_index_code` 原始哈希；
- 精确经纬度及含位置的轨迹；
- 机构/学校名称、校区、`pass_tit`、`run_zone_name` 等；
- OSS `AccessKeyId`、签名、临时安全令牌、签名下载 URL；
- 生成/提交的轨迹与记录文件路径、`record_file` 等；
- 测试机 ADB 序列号、Tailscale/Campus IP、用户名、WeChat 用户目录哈希、开发者机真实路径；
- APK、keystore、`frida-inject`、MMKV mmap 原文件、带凭据的原始回包。

**保留：**

- 日期时间（秒级）与毫秒时间戳；
- `point_id`（`6/8/9` 等业务编号）；
- 场地泛化名称（田径场北/南/西）用于解释点位；
- `capture_num/site_num/miss_num/miss_site_num/is_tool`；
- `record_status/error_type/record_failed_reason/log_num/distance/used_time/time`；
- `data[].event_time/type/site_name/point_id` 与假名设备；
- `capture_log` 的事件时间/点位/假名设备；
- 抓拍规则配置、步数合计、打卡点到达时间（坐标已去除）；
- 业务请求的字段结构与去敏后的值。

## 2. 字段映射

| 原始信息 | 公开样本表示 |
|---|---|
| `token/sign/card_id/student_num` | `<redacted-token>` 等显式占位 |
| `uid` | `<redacted-account>` |
| `school_id/school_name/term_id/class_id/course_id/pass_tit/run_zone_name/complain_reason` | `<redacted-institution...>` 等 |
| `mobileDeviceId/mobileModel/mobileOsVersion` | `<redacted-device-uuid>` 等 |
| `nonce` | `<redacted-nonce>` |
| `latitude/longitude/longtitude/lat/lon/lng/accuracy` | `<redacted-coordinate>` |
| `device_index_code` | `dev-` + 带私有随机密钥的 HMAC-SHA256 前 10 hex；同设备跨事件/跨样本一致 |
| `id/record_id/run_id/log_id` | `rec-` + 同密钥 HMAC-SHA256 前 10 hex；同记录可关联 |
| `file/record_file/record_img/file_img/face_img/record_str` | 空值保留空串；非空→`<redacted-artifact-path>` |
| `realClocksIds/clock_id` | `<redacted-clock-ids>` |
| `accessKeyId/secretKey/securityToken/signature` 等键 | `<redacted-cloud-credential>` |
| 含 `OSSAccessKeyId=/Signature=/x-oss-security-token=` 的字符串 | `<redacted-signed-url-or-cloud-credential>` |
| 任意中文机构名 `…大学/学院（校区）` | 正则替换 `<redacted-institution>` |
| `LTAI...` 类云访问密钥形态 | `<redacted-cloud-key-id>`（正则 `LTAI[A-Za-z0-9]{8,}`） |

工具对以下嵌套结构递归清洗：

- 事件顶层 `fields/summary`；
- `raw`、`raw_after`：先解析为 JSON，再清洗并压缩为 JSON 字符串；
- `fields.log_data`、`step_info`、`run_check_res`：解析后清洗，再序列化为字符串；
- 历史记录列表 `list[]` 中每一条记录及其 `point_list[]`；
- 记录详情 `capture_log[]`、`zfb_face_verify_log[]` 等。

## 3. 假名安全性

- `dev-` / `rec-` 假名输入是原始设备标识/记录号，使用 `SANITIZE_KEY` 作为私有随机密钥做 HMAC-SHA256 后截断10 hex。生成公开样本所用的密钥只存在研究者本机，不随仓库发布；数字记录号无法靠公开哈希暴力枚举还原，原始值也不写入样本。
- 对研究最重要的是“同一设备多次计数”关系：同一真实设备在不同样本/事件里保持同一 `dev-...`，因此仍可验证同点重复命中。
- `rec-` 假名同理，便于跨 `STOP_RUN_RESPONSE`、详情与列表跟踪同一成绩，不泄漏真实记录号。

## 4. 源码/工具脱敏

- `decompiled/miniprogram/*.readable.*` 是还原出的程序逻辑，仅含通用 API 字段和代码，不含运行期用户数据/凭据；`uploadToOSS.readable.txt` 中 `OSSAccessKeyId` 等只是变量名，没有值。
- `tools/frida-agent`、`apk-controller`、`extract_evidence.py` 只含通用协议字段、测试机路径和代码；公开副本中的 ADB serial 示例替换为 `<SERIAL>`，ADB 可执行路径默认从 `$ADB`/`PATH` 查找。
- `tools/wxapkg-reverse` 早期脚本中的开发者目录、Windows 用户名、WeChat 用户哈希目录、临时 wxapkg ID 已替换为 `<user>/<wxapkg-id>/D:\path\to\...` 占位符。

## 5. 已执行审计

生成了三份样本后，做了两轮自动检索：

1. 关键词：真实账号号、真实昵称、真实记录号、完整设备哈希、真实学校名/校区、云 AccessKey 前缀、`OSSAccessKeyId=`、`Signature=`、签名 URL 查询串、精确坐标数值等；
2. 通用模式：
   - `"uid": <数字>` 计数应为 0；
   - `"latitude/longitude/longtitude": <数字>` 计数应为 0；
   - `LTAI[A-Za-z0-9]{8,}` 应为 0；
   - `OSSAccessKeyId=` 应为 0；
   - 中文 `…大学` 模式应为 0。

第一轮发现两处遗漏：`raw` 中 `run_zone_name` 还带学校名；`raw` 里记录文件签名 URL 含 `OSSAccessKeyId`/`LTAI...`。随后增强 `sanitize_evidence.py` 对任意嵌套字符串做机构名和签名 URL 清洗，从原始输入重新生成全部样本；第二轮审计全部为 0。最终样本也人工抽查了 `RUN_CONFIG_RESPONSE`、记录列表、有效记录详情、两条 `STOP_RUN_RESPONSE` 和最终有4条抓拍的详情。

## 6. 发布前最后建议

- 不要把本机原始证据目录（如本工作区的 `field_run_2026-12-26/`、`dist/extracted/`、`field_run_*`）直接拖进 GitHub 网页上传；只上传本文件夹 `lepao-capture-research/` 的内容。
- `tools/wxapkg-reverse` 只是脱敏后的历史脚本，不保证完整复现；如担心版权/噪声可在发布时省略。
- `decompiled/` 是第三方小程序局部还原代码，发布前自行确认版权与研究用途合规。
- 根目录 `LICENSE` 为 MIT + NO CLAUDE License (MITNC-1.0)；`decompiled/` 的第三方反编译摘录不纳入该许可，仍归原权利人。
- 如未来补充证据，先运行 `tools/sanitize_evidence.py` 和同样审计，再 `git add`。
