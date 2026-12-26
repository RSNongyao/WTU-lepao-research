# 反编译出的可读源码摘录

这里保存的不是完整小程序工程，而是我们为分析抓拍/计时/提交而从最初 WXAPKG 包还原出的跑步子包关键可读片段。原始包来自研究者本人设备的本地分析，不包含运行期 token、账号数据或网络响应。

## 文件地图

| 文件 | 原始模块/用途 | 研究关注点 |
|---|---|---|
| `miniprogram/runing.readable.js` | 跑步页 `pages/run/runing` 格式化版本 | 运行状态、计时、抓拍类型、位置同步、暂停/继续、`getCaptureStatus` 调用、抓拍结果处理、停止/上传流程 |
| `miniprogram/capture_sync.readable.txt` | 从运行页抽出的抓拍同步函数 | `checkMissNum()`、`updateDeviceOff()`、`updatePointsState()`、`capture_config.capture_interval` 匹配、离线 `getVenaPointInfo` 同步 |
| `miniprogram/handleClickIcon.txt` | 抓拍图标/手动同步等点击处理 | `getCaptureStatus` 请求参数、`getVenaPointInfo`、`chooseImage({sourceType:["camera"]})` 上传记录图片、`setRecordImg` |
| `miniprogram/startrun.readable.txt` | 起跑流程片段 | `beforeRunV260`、`getTimestampV278`、计时与开始的接口顺序 |
| `miniprogram/timer_hooks.readable.txt` | 时间/计时相关处理片段 | 本地时间推进、`getTimestampV278` 的使用 |
| `miniprogram/uploadToOSS.readable.txt` | 轨迹/记录文件 OSS 上传片段 | `uploadFile`、OSS 表单字段与上传结果处理 |

## 源码层面能确认的事实

1. 抓拍状态查询 `getCaptureStatus` 的入参为 `game_id, point_ids, start_time, end_time, distance, ids`。
2. 返回值只用于：
   - 更新本地 `capture_config/capture_type` 等规则上下文；
   - `capture_type2/3` 时以 `capture_config.capture_interval` 验证 `event_time` 与点位时钟差；
   - 判断 `miss_num` 等是否触发“还需要抓拍 N 次 / 长时间没有抓拍记录…”的本地提示；
   - 决定是否将某点位/时钟标为已抓拍。
3. 客户端业务方法没有生成或向云端提交 `capture_log/device_index_code` 的调用。
4. `chooseImage({sourceType:["camera"]})` 的用途是选照片、`uploadFile` 到 OSS、取返回路径并 `setRecordImg`，它不参与无感站点抓拍计数。
5. `capture_config.capture_interval` 的原始客户端用法是“返回事件时间与本地点位时间差是否在容差内”。本项目服务端把真正冷却/间隔参数放在 `capture_config.same_point_interval/different_point_interval`，实验观测证实 90/15 秒，这不是客户端静态代码计算出来的。
6. 计时器/暂停是本地业务状态机；服务端抓拍计数与我们观察到的 `used_time` 截短是两套链，详见 REPORT.md 实验三。

## 注意

- 这些文件是局部还原/格式化结果，不是原始工程源码，变量名保留混淆后的短名，可能夹带研究过程中生成的派生文本；
- 版权归原小程序权利人；经项目维护者确认保留在本研究仓库中，仅作为安全/协议研究证据引用，**不纳入根目录 MITNC 许可**，也不声明为原创代码；
- 本目录不含原始压缩包，也不含完整小程序全部模块；为避免传播无关代码，仅保留六个与抓拍/计时/提交相关的可读片段；
- 原始分析脚本见 `tools/wxapkg-reverse/`，仅作历史记录，路径已替换为占位符。
