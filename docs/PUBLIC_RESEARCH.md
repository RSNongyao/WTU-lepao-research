# 公开资料对照

本文件总结与本项目相关的公开逆向/实测资料。它们用于交叉验证思路，不代表官方源码，也不能替代本仓库对当前学校后端的原始响应与实跑结果。

## 1. 官方 App 侧

### BAB2007/budalepao-run-helper

<https://github.com/BAB2007/budalepao-run-helper>

第三方助手，对官方 Android App（4.3.3 等）的跑步协议还原较多。其核心价值是注释中保留了大量官方类/方法映射及真机字段观察：

- 官方 `getCaptureStatus` 读取 `miss_num`、`miss_site_num`、`capture_num`、`capture_info` 类事件数据，用于 UI 告警/确认，不自行生成服务端事件；
- 最终 `stopRunV278` 不携带抓拍次数，而携带轨迹文件、`log_data`、步数、`run_check_res`、`run_face_verify_id` 等；
- [Issue #2](https://github.com/BAB2007/budalepao-run-helper/issues/2)（2026-12，武汉科技大学相关报告）：打卡全过但抓拍 0 次，`record_status=0`、原因“抓拍数量不符合要求，未达到合格标准”。与本项目实验一/二一致。

局限：该仓库是复刻实现；部分抓拍类型行为是作者注释/推断，不同版本有差异。

### guiheng123/budaolepao

<https://github.com/guiheng123/budaolepao>

公开官方 4.3.3(233) 脱壳重打包 APK。静态反编译能看到：

- `school_run` 包中 `getCaptureStatus` 相关方法及回调只处理服务端返回状态；
- 官方 `stopRunV278` 的字段集合不含 `capture_num/miss_num/miss_site_num`；
- 官方另有 `Run2/faceVerify` 主动自拍链，但它是不同核验体系。

本项目没有把该 APK 或官方反编译正文直接放入仓库；只引用公开静态结论。

## 2. 非抓拍学校样本

### GDYSUO/ctbu-lepao-suo

<https://github.com/GDYSUO/ctbu-lepao-suo>

第三方小程序协议控制台/研究记录，含一份公开成功报文。其规则上下文为：

```text
is_capture_zone = 0
capture_type = "1"
capture_config = {}
capture_num = -1
capture_log = []
record_status = 1
record_failed_reason = "自动确认有效"
```

启示：`capture_num=-1` 可能代表未启用抓拍/不适用，不能拿来解释本项目启用抓拍学校的 `0`。此外该仓库公开样本曾含敏感字段，提醒发布证据前必须严格脱敏。

## 3. 第三方客户端的边界

- [guiheng123/norunforme](https://github.com/guiheng123/norunforme)：Web 控制台+本地 Node 进程，实际仍转发到真实乐跑上游，不含官方验证引擎，不是 mock 服务端。
- [ErEiSS-start/norunforme](https://github.com/ErEiSS-start/norunforme)：分叉版本，同样不是云端仿真。
- [2422725977/lepao-4.3.1-static-api-map](https://github.com/2422725977/lepao-4.3.1-static-api-map)：官方 APK 的静态字符串/API 地图，证明存在哪些路径名，但没有服务端行为。
- [Azy001/yuda-run-helper](https://github.com/Azy001/yuda-run-helper)：可见官方 `faceVerify` 链：照片 OSS→`Run2/faceVerify`，响应即使失败也可能带 id，只有状态通过才算成功。它与本项目无感站点抓拍不是同一计数口径。
- [nanqiang666/wust-lepao](https://github.com/nanqiang666/wust-lepao)：有抓拍/人脸专题与探针；其自述开启动态抓拍的学校也出现抓拍不足失败。部分探针名是猜词，不能当实际端点。
- 若干闭源助手发布说明声称“无感抓拍只能查询统计，无法客户端影响”，缺少可核验源码/原始报文，仅作假设来源。

## 4. 实验对公开认知的增量

1. 首次把**同一账号、同一校园规则**下的完整请求/响应链与最终 `capture_log` 对照起来；
2. 直接从云端响应测出各计数变量语义及同点重复计数；
3. 证明计时暂停发生在抓拍之前时，暂停期间真实事件仍计入；
4. 证明 `used_time` 截短 + `distance` 保留会使终审以“配速过快”拒绝，即使抓拍已经达标；
5. 对原始 WXAPKG 的静态检查确认客户端没有抓拍写入接口，为“云端注入没有低成本入口”提供证据。
