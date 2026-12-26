# 工具链说明

本目录是研究过程中实际使用的工具源码。为减小仓库体积并避免分发可能被误用的二进制，不含编译后的 Frida agent、`frida-inject`、测试 APK、签名密钥或原始证据。

## 1. 架构

```text
Windows / 宿主机
 ├─ build_agent.py          将 payload.js 按模式生成给 frida-compile 的输入
 ├─ frida-compile → agent_observe.js / agent_spoof.js
 └─ ADB（USB / 局域网 / Tailscale）──► Android 手机 root 控制器
                                             │
                                             ├─ frida-inject -p <appbrand pid> -s agent_*.js
                                             │      └─ Java Hook V8 执行入口，前置注入 payload.js
                                             │
                                             ├─ payload.js 在业务 V8 内观察 JSON.stringify / JSON.parse
                                             │      └─ wx.setStorageSync('__wtuCaptureEvidenceV3', ndjson)
                                             │
                                             └─ controller.sh 镜像 WeChat AppBrandMMKVStorage → APK files/evidence.log
                                                        │
宿主机 extract_evidence.py ◄── adb exec-out cat evidence.log ───┘
       │
       ├─ decode MMKV 中所有 String# 快照，选主证据
       ├─ evidence.ndjson + summary.json
       └─ sanitize_evidence.py → evidence.sanitized.ndjson（发布用）
```

## 2. `frida-agent/`

| 文件 | 说明 |
|---|---|
| `payload.js` | 运行在小程序业务 V8 的取证代码。由 `build_agent.py` 替换 `__WTU_MODE__` 为 `observe` 或 `spoof` |
| `agent_template.js` | Frida Java 层外挂，负责在 V8 脚本入口插入 payload、心跳与统计 |
| `build_agent.py` | 生成 `_generated_observe.js` / `_generated_spoof.js`，供 `frida-compile` 打包 |

### 模式

- `observe`：只读拦截。记录原始请求字段（凭据占位）、服务端原始响应、配置响应、终审与记录详情；不修改业务结果。
- `spoof`：仅用于负向验证“本地响应篡改能否骗过云端”。将本地 `getCaptureStatus` 的 `miss_num/miss_site_num` 改为 0，为 `data` 补当前时间事件；证据中另记 `PATCHED` 与 `appended`。不写服务端。

### 证据种类

| `kind` | 来源 | 用途 |
|---|---|---|
| `HOOK_INSTALLED` / `HOOK_STORAGE_PROBE` | payload 自身 | 确认进入小程序主 V8、wx 与存储就绪 |
| `RUN_CONFIG_RESPONSE` | `beforeRunV260` 等解密响应 | 抓拍、时段、间隔、配额、人像链配置 |
| `GET_CAPTURE_STATUS_REQUEST` | 业务 `JSON.stringify` | `start_time/end_time/distance/game_id/point_ids/ids` 等 |
| `GET_CAPTURE_STATUS_RESPONSE_ORIGINAL` | 业务 `JSON.parse` | 服务端原始聚合响应与事件列表 |
| `GET_CAPTURE_STATUS_RESPONSE_PATCHED` | 仅 spoof | 本地改写后对象，用于证明客户端与云端分歧 |
| `GET_CAPTURE_STATUS_DECISION` | observe/spoof | 记录 `observe_only`、`skip_no_fresh_request` 等 |
| `STOP_RUN_REQUEST` | `JSON.stringify` | `stopRunV278` 业务载荷，`token/sign/card_id/student_num` 占位 |
| `STOP_RUN_RESPONSE` | `JSON.parse` | `stopRun` 终审：状态、原因、log_num/time/distance |
| `RECORD_RESPONSE` | `JSON.parse` | 记录列表或详情：`capture_num/capture_log/record_status/...` |

### 设计要点

1. **注入点**：Hook `com.eclipsesource.mmv8.V8` 的脚本执行重载，在脚本文本前插入 payload；保留 `"use strict"` 指令序言。
2. **大日志强制刷新**：心跳含约 5 KB padding，保证 frida-inject 重定向到普通文件时也主动 flush。
3. **不要同步调用 `V8.k`**：早期在 Hook 回调内读 V8 全局状态会导致死锁/白屏；现已移除，仅通过业务 JSON 入口取证。
4. **延迟初始化**：payload 安装时 `wx` 常尚未注入；持久化在第一次 `wx.setStorageSync` 可用时执行。
5. **跨运行时继承（V6）**：同一场跑步若重开页面导致新 app-service runtime，新实例在首次落盘前继承上个未完成（尚无 `STOP_RUN_RESPONSE`）的缓冲区；已完成的上一场不继承。V6 已通过离线 Node VM 单测，但仓库中的三组实跑证据来自现场使用的 V5；V6 作为后续鲁棒性改进保留在源码中。
6. **脱敏**：出站 `token/sign/card_id/student_num` 在写入 payload 证据前替换为 `<redacted>`；完整账号/设备脱敏由发布工具完成。

### 构建示例（Windows PowerShell）

依赖：Node.js（建议 22+）、`frida-compile`、`frida-java-bridge`、Python 3.10+、已 root 的 Android 测试机以及与之版本匹配的 `frida-inject`（本机实际用 17.32.3 arm64）。

```powershell
# 在准备好 node_modules 的目录中
python tools\frida-agent\build_agent.py --mode observe --out dist\raw_observe.js
node node_modules\frida-compile\dist\cli.js -o dist\agent_observe.js dist\raw_observe.js
```

`frida-compile` 需要能解析 `frida-java-bridge`；这些依赖不随仓库分发。`payload.js` 也可在 Node `vm` 中用桩 `wx` 做离线单测（验证 observe 不改对象、spoof 字段变化、存储写入、V6 继承）。

## 3. `apk-controller/`

| 文件 | 说明 |
|---|---|
| `src/com/wtu/capturetest/MainActivity.java` | 原生控制界面与 root 启动命令 |
| `assets/controller.sh` | 设备侧 root 守护脚本，注入 appbrand 进程、镜像 MMKV |
| `AndroidManifest.xml` | 测试应用声明 |

### MainActivity

- 两个启动模式：观察 / 强制返回达标；
- 使用 `/system/bin/su -c` 绝对路径启动 root 控制器（在测试机上相对 `su` 由于路径隐藏会 ENOENT）；
- 准备 payload 目录、清空本次 session/evidence 占位；
- 每秒解析宿主 `session.log` 与解码后的证据摘要：心跳、V8 回调/注入计数、抓拍请求/原始响应/改写数、最近 `miss_num/site_miss_num/capture_num`、终审 `record_status/reason/log_num` 等；
- 证据为 MMKV 二进制：Java 内实现 MMKV `String#` 解码，从最近快照还原 NDJSON；仅显示本次启动 `startedAt` 之后的事件；
- 日志只在内容变化时 `setText`，更新前后保持 `ScrollView.scrollY`，避免刷新跳回顶部影响截图；
- 停止按钮 touch `stop` 文件并清理子进程，尝试恢复 SELinux enforcing。

### controller.sh

- 轮询 `ps -A -o PID,NAME` 中 `com.tencent.mm:appbrand*`，每个 PID 启动一个 `frida-inject`；
- 子进程快速失败/进程被 cgroup freezer 冻结时 `backoff_<pid>` 退避 3 秒，避免日志风暴；
- 仅在证据镜像文件发生变化时写入 APK 私有 `files/evidence.log`；
- root 从测试 APK 启动时处于该应用的隔离挂载命名空间，直接访问 `/data/user/0/com.tencent.mm` 不可见；通过 `/proc/1/root/data/user/0/com.tencent.mm/files/mmkv/AppBrandMMKVStorage<id>` 读取微信目录，再写回本应用目录。这是本项目排障耗时最多的关键点之一。

### 权限与边界

工具仅读取微信自有存储中由本 payload 写入的 `__wtuCaptureEvidenceV3` 键；不修改微信 APK/DEX/原始小程序包，不读取聊天记录、支付信息或其他应用数据。测试 APK 需要 root 仅用于进程注入/MMKV 镜像。公开仓库不含 keystore 和已签名 APK。

## 4. `extract_evidence.py`

用法：

```powershell
# 直接从手机拉取（USB 序列号、局域网 IP:5555 或 Tailscale IP:5555 均可）
python tools\extract_evidence.py --adb <SERIAL> --adb-bin $env:ADB

# 或分析已有 MMKV 镜像
python tools\extract_evidence.py --input AppBrandMMKVStorage.bin
```

输出：

- `evidence.ndjson`：主快照，一行一个事件；
- `summary.json`：各 kind 计数、抓拍时间线、去重后的原始状态、终审摘要；
- 若 MMKV 中保留多个历史/并行 runtime 快照，额外写 `evidence-candidateN.ndjson`。

MMKV 字符串记录形如：

```text
key bytes → varint header → "String#<chars>#" → UTF-8 NDJSON lines
```

工具扫描所有 key，逐行 `JSON.parse` 找到完整边界。主证据选择规则：在距全局最新时间戳 20 分钟内的候选中选事件数最多者，避免选中另一个 warm runtime 只写了 `HOOK_INSTALLED` 的 2–3 条小快照。

## 5. `sanitize_evidence.py`

公开前将原始 NDJSON 转为 `evidence.sanitized.ndjson`。字段与输出规则见 [../docs/SANITIZATION.md](../docs/SANITIZATION.md)。递归处理嵌套对象、数组与 `raw/raw_after/log_data` 中的 JSON 字符串。

## 6. `wxapkg-reverse/`

早期逆向 WXAPKG 的实验脚本：列模块、数方法、找关键字、生成可读片段等。它们假定已解包目录与占位路径，仅作过程记录，不保证开箱即用。所有本地用户名、临时 wxapkg ID、开发机真实路径、设备序号示例均已替换为 `<...>` 或 `D:\path\to\...`。

## 7. 失败与修复记录（工程参考）

1. **只搜 `wtu_capture_evidence.log` 文件**：payload 写小程序文件系统未产生可搜索文件，镜像长期为 0；真正持久化在 `wx.setStorageSync` 对应的 MMKV。
2. **早期 append 写文件 + 延迟诊断弹窗**：证明 payload 确实在小程序 V8 执行；安装瞬间 `wx` 未注入，延时后可用；因此改为实际落盘时惰性获取。
3. **V4/V5 证据已有但未取回**：一个旧快照仍在 MMKV；更新提取器支持多快照并选主后恢复完整 55 条旧证据。
4. **APK root 命名空间**：应用进程内 root 看不到其它 app 的 `/data/user/0`；用 `/proc/1/root` 跨命名空间读。
5. **V5 新证据没出现在预期镜像**：同场实验中另一个 warm runtime 新增了只有 2–3 条启动事件的小快照；提取器按“最新时间窗内事件最多”纠正选择。
6. **飞行模式/校园网切换后远程 ADB 掉线**：局域网 `IP:5555` 可达时优先直连（约 12 ms），Tailscale DERP 中继延迟更高且大文件拉取易超时；重要证据始终保存在手机本地 MMKV，不依赖实时网络。
7. **日志“空文件”假象**：微信真正持久化的位置是 `AppBrandMMKVStorage<id>`，并非 `wx.env.USER_DATA_PATH` 下普通文件；后续用 `/proc/1/root` 跨命名空间镜像后可稳定取回。
