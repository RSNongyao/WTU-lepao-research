package com.wtu.capturetest;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.text.style.StyleSpan;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.RandomAccessFile;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class MainActivity extends Activity {
    private static final String BASE = "/data/local/tmp/wtu_capture_hook";
    private static final long FRIDA_INJECT_SIZE = 85578400L;
    private static final String PREFS = "capture_hook";

    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ExecutorService io = Executors.newSingleThreadExecutor();

    private TextView statusView;
    private TextView detailView;
    private TextView logView;
    private ScrollView logScroll;
    private Button observeButton;
    private Button spoofButton;
    private Button stopButton;
    private File logFile;
    private File evidenceFile;
    private volatile boolean busy = false;
    private volatile String mode = null;
    private String lastRenderedLog = "";
    private String lastRenderedDetail = "";

    private boolean haveReady = false;
    private long lastHeartbeatWall = 0;
    private int lastStringCalls = 0;
    private int lastBatchCalls = 0;
    private int lastScriptsPrefixed = 0;
    private int lastBatchPrefixed = 0;
    private boolean evidenceHookInstalled = false;
    private int evCaptureRequests = 0;
    private int evCaptureResponses = 0;
    private int evCapturePatched = 0;
    private int evStopRequests = 0;
    private int evStopResponses = 0;
    private int evRecordResponses = 0;
    private String evLastMiss = "尚未收到";
    private String evLastStop = "尚未收到";
    private String evInstalledMeta = "";
    private long evLastModified = -1L;
    private long evLastLength = -1L;
    private long evidenceSessionStart = 0L;
    private final List<String> events = new ArrayList<>();
    private String lastCtlLine = "";

    private final Runnable refreshTask = new Runnable() {
        @Override
        public void run() {
            refreshFromLog();
            ui.postDelayed(this, 1000);
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        SharedPreferences sp = getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        mode = sp.getString("mode", null);
        evidenceSessionStart = sp.getLong("startedAt", 0L);
        logFile = new File(getFilesDir(), "session.log");
        evidenceFile = new File(getFilesDir(), "evidence.log");

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(18), dp(22), dp(18), dp(16));
        root.setBackgroundColor(Color.rgb(245, 247, 250));

        TextView title = new TextView(this);
        title.setText("乐跑抓拍测试 Hook");
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 25);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setTextColor(Color.rgb(20, 35, 55));
        root.addView(title);

        TextView subtitle = new TextView(this);
        subtitle.setText("仅用于本机实地测试：观察或替换 getCaptureStatus 的本地返回值");
        subtitle.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        subtitle.setTextColor(Color.rgb(85, 98, 112));
        subtitle.setPadding(0, dp(5), 0, dp(14));
        root.addView(subtitle);

        statusView = new TextView(this);
        statusView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        statusView.setTypeface(Typeface.DEFAULT_BOLD);
        statusView.setTextColor(Color.rgb(20, 80, 150));
        statusView.setBackgroundColor(Color.rgb(232, 241, 252));
        statusView.setPadding(dp(14), dp(12), dp(14), dp(12));
        root.addView(statusView);

        detailView = new TextView(this);
        detailView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        detailView.setTextColor(Color.rgb(55, 68, 82));
        detailView.setPadding(dp(4), dp(10), dp(4), dp(10));
        detailView.setLineSpacing(0, 1.18f);
        root.addView(detailView);

        observeButton = makeButton("① 仅观察（不改抓拍数据）", Color.rgb(45, 118, 190));
        root.addView(observeButton);
        observeButton.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { startMode("observe"); }
        });

        spoofButton = makeButton("② 抓拍测试：强制返回达标", Color.rgb(0, 145, 105));
        root.addView(spoofButton);
        spoofButton.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { startMode("spoof"); }
        });

        stopButton = makeButton("停止 Hook 并恢复 SELinux", Color.rgb(185, 55, 55));
        root.addView(stopButton);
        stopButton.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { stopHook(); }
        });

        Button refreshButton = makeButton("刷新日志", Color.rgb(95, 105, 118));
        root.addView(refreshButton);
        refreshButton.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { refreshFromLog(); }
        });

        TextView logTitle = new TextView(this);
        logTitle.setText("运行日志（自动刷新）");
        logTitle.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        logTitle.setTypeface(Typeface.DEFAULT_BOLD);
        logTitle.setTextColor(Color.rgb(35, 48, 60));
        logTitle.setPadding(dp(2), dp(12), 0, dp(6));
        root.addView(logTitle);

        logScroll = new ScrollView(this);
        logScroll.setBackgroundColor(Color.rgb(24, 29, 36));
        logScroll.setPadding(dp(10), dp(8), dp(10), dp(8));
        LinearLayout.LayoutParams scrollLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, 0, 1.0f);
        root.addView(logScroll, scrollLp);

        logView = new TextView(this);
        logView.setText("等待启动...");
        logView.setTextColor(Color.rgb(214, 228, 235));
        logView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
        logView.setTypeface(Typeface.MONOSPACE);
        logView.setLineSpacing(0, 1.16f);
        logView.setTextIsSelectable(true);
        logScroll.addView(logView);

        setContentView(root);
        setButtonState(true);
        captureClipboardEvidence();
    }

    private void captureClipboardEvidence() {
        try {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm == null || !cm.hasPrimaryClip()) return;
            ClipData clip = cm.getPrimaryClip();
            if (clip == null || clip.getItemCount() == 0) return;
            CharSequence cs = clip.getItemAt(0).coerceToText(this);
            if (cs == null) return;
            String text = cs.toString();
            // Only retain our own evidence payload; never save unrelated clipboard data.
            if (text.length() < 200 ||
                (!text.contains("HOOK_INSTALLED") && !text.contains("GET_CAPTURE_STATUS_REQUEST"))) return;
            File out = new File(getFilesDir(), "clipboard_evidence.log");
            try (FileOutputStream fos = new FileOutputStream(out)) {
                fos.write(text.getBytes(StandardCharsets.UTF_8));
                fos.flush();
            }
        } catch (Throwable ignored) {
        }
    }

    private Button makeButton(String text, int color) {
        Button b = new Button(this);
        b.setText(text);
        b.setTextColor(Color.WHITE);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setAllCaps(false);
        b.setBackgroundColor(color);
        b.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, dp(50));
        lp.topMargin = dp(8);
        b.setLayoutParams(lp);
        return b;
    }

    private int dp(int v) {
        return Math.round(getResources().getDisplayMetrics().density * v);
    }

    private void setButtonState(boolean enabled) {
        observeButton.setEnabled(enabled);
        spoofButton.setEnabled(enabled);
        stopButton.setEnabled(!enabled || mode != null);
    }

    private void setStatus(final String text, final String detail, final int color) {
        ui.post(new Runnable() {
            @Override public void run() {
                statusView.setText(text);
                statusView.setTextColor(color);
                detailView.setText(detail);
            }
        });
    }

    private void startMode(final String selected) {
        if (busy) return;
        busy = true;
        setButtonState(false);
        setStatus("正在启动 " + selected + " ...", "首次启动会把内嵌测速引擎解压到应用目录并请求 Root 权限。", Color.rgb(20, 80, 150));
        io.execute(new Runnable() {
            @Override public void run() {
                try {
                    preparePayload();
                    final long startedAt = System.currentTimeMillis();
                    String modeName = selected.equals("spoof") ? "spoof" : "observe";
                    String logPath = logFile.getAbsolutePath().replace("'", "'\\''");
                    String evidencePath = evidenceFile.getAbsolutePath().replace("'", "'\\''");
                    String base = BASE;
                    String payload = new File(getFilesDir(), "payload").getAbsolutePath();
                    String cmd =
                        "BASE='" + base + "'; " +
                        "mkdir -p \"$BASE/run\"; " +
                        "cp '" + payload + "/frida-inject' \"$BASE/frida-inject\"; " +
                        "chmod 755 \"$BASE/frida-inject\"; " +
                        "cp '" + payload + "/controller.sh' \"$BASE/controller.sh\"; " +
                        "chmod 755 \"$BASE/controller.sh\"; " +
                        "cp '" + payload + "/agent_observe.js' \"$BASE/agent_observe.js\"; " +
                        "cp '" + payload + "/agent_spoof.js' \"$BASE/agent_spoof.js\"; " +
                        "chmod 644 \"$BASE/agent_observe.js\" \"$BASE/agent_spoof.js\"; " +
                        "rm -rf \"$BASE/run\"/* \"$BASE/stop\"; " +
                        ": > '" + logPath + "'; chmod 666 '" + logPath + "'; " +
                        ": > '" + evidencePath + "'; chmod 666 '" + evidencePath + "'; " +
                        "nohup sh \"$BASE/controller.sh\" '" + modeName + "' '" + logPath + "' " +
                        "\"$BASE/frida-inject\" \"$BASE/agent_" + modeName + ".js\" \"$BASE\" '" + evidencePath + "' " +
                        ">/dev/null 2>&1 </dev/null & " +
                        "sleep 1; echo -n 'controller='; cat \"$BASE/controller.pid\" 2>/dev/null; echo";
                    String out = runRoot(cmd, 25000);
                    if (out.contains("controller=") && !out.trim().endsWith("controller=")) {
                        mode = modeName;
                        haveReady = false;
                        lastHeartbeatWall = 0;
                        events.clear();
                        resetEvidenceCounters();
                        lastRenderedLog = "";
                        lastRenderedDetail = "";
                        evLastModified = -1L;
                        evLastLength = -1L;
                        evidenceSessionStart = startedAt;
                        getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                            .putString("mode", mode).putLong("startedAt", startedAt).apply();
                        setStatus(mode.equals("spoof") ? "测试模式运行中" : "观察模式运行中",
                            "请在微信中进入“校园乐跑”。若刚打开过，请退出小程序再重新进入，以便新页面加载 Hook。",
                            mode.equals("spoof") ? Color.rgb(0, 125, 85) : Color.rgb(20, 80, 150));
                    } else {
                        throw new RuntimeException("root 启动未返回 controller pid: " + out);
                    }
                } catch (Throwable t) {
                    mode = null;
                    getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove("mode").apply();
                    setStatus("启动失败", String.valueOf(t), Color.rgb(180, 35, 35));
                    toast("启动失败：" + t.getMessage());
                } finally {
                    busy = false;
                    ui.post(new Runnable() { @Override public void run() { setButtonState(true); refreshFromLog(); } });
                }
            }
        });
    }

    private void stopHook() {
        if (busy) return;
        busy = true;
        setButtonState(false);
        setStatus("正在停止...", "结束 root 侧的 frida-inject 子进程，并尝试恢复 SELinux 为 enforcing。", Color.rgb(120, 70, 20));
        io.execute(new Runnable() {
            @Override public void run() {
                try {
                    String cmd =
                        "BASE='" + BASE + "'; touch \"$BASE/stop\" 2>/dev/null; sleep 2; " +
                        "if [ -f \"$BASE/controller.pid\" ]; then kill -9 $(cat \"$BASE/controller.pid\") 2>/dev/null; fi; " +
                        "for f in \"$BASE/run\"/inj_*.pid; do [ -f \"$f\" ] && kill -9 $(cat \"$f\") 2>/dev/null; done; " +
                        "rm -rf \"$BASE/run\"/* \"$BASE/stop\" \"$BASE/controller.pid\"; " +
                        "setenforce 1 2>/dev/null; echo -n 'selinux='; getenforce 2>/dev/null; " +
                        "echo -n 'left='; ps -A -o NAME | grep -c frida-inject";
                    String out = runRoot(cmd, 12000);
                    mode = null;
                    getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove("mode").apply();
                    setStatus("已停止", out.replace("\r", "").trim(), Color.rgb(90, 95, 105));
                } catch (Throwable t) {
                    setStatus("停止命令异常", String.valueOf(t), Color.rgb(180, 35, 35));
                } finally {
                    busy = false;
                    ui.post(new Runnable() { @Override public void run() { setButtonState(true); } });
                }
            }
        });
    }

    private void preparePayload() throws Exception {
        File payload = new File(getFilesDir(), "payload");
        if (!payload.exists() && !payload.mkdirs()) throw new RuntimeException("无法创建 payload 目录");
        File bin = new File(payload, "frida-inject");
        if (!bin.exists() || bin.length() != FRIDA_INJECT_SIZE) {
            copyAsset("frida-inject", bin);
        }
        copyAsset("controller.sh", new File(payload, "controller.sh"));
        copyAsset("agent_observe.js", new File(payload, "agent_observe.js"));
        copyAsset("agent_spoof.js", new File(payload, "agent_spoof.js"));
    }

    private void copyAsset(String name, File dst) throws Exception {
        File tmp = new File(dst.getParentFile(), dst.getName() + ".tmp");
        try (InputStream in = getAssets().open(name);
             FileOutputStream out = new FileOutputStream(tmp)) {
            byte[] buf = new byte[1024 * 1024];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            out.flush();
        }
        if (dst.exists()) dst.delete();
        if (!tmp.renameTo(dst)) throw new RuntimeException("无法保存 " + name);
    }

    private String runRoot(String command, long timeoutMs) throws Exception {
        // SukiSU/KernelSU's su compatibility hook recognises the absolute path.
        // The binary is hidden from ordinary app mount namespaces, so a bare
        // "su" lookup returns ENOENT before the kernel hook can grant root.
        Process p = new ProcessBuilder("/system/bin/su", "-c", command).redirectErrorStream(true).start();
        p.getOutputStream().close();
        final ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        final InputStream in = p.getInputStream();
        Thread reader = new Thread(new Runnable() {
            @Override public void run() {
                try {
                    byte[] b = new byte[4096]; int n;
                    while ((n = in.read(b)) > 0) bytes.write(b, 0, n);
                } catch (Exception ignored) {}
            }
        });
        reader.start();
        boolean finished = p.waitFor(timeoutMs, java.util.concurrent.TimeUnit.MILLISECONDS);
        if (!finished) { p.destroy(); throw new RuntimeException("等待 root 命令超时"); }
        reader.join(1000);
        return new String(bytes.toByteArray(), StandardCharsets.UTF_8);
    }

    private void toast(final String s) {
        ui.post(new Runnable() { @Override public void run() { Toast.makeText(MainActivity.this, s, Toast.LENGTH_LONG).show(); } });
    }

    private String tailFile(File file, int maxBytes) {
        if (file == null || !file.exists()) return "";
        try (RandomAccessFile raf = new RandomAccessFile(file, "r")) {
            long len = raf.length();
            long start = Math.max(0, len - maxBytes);
            byte[] buf = new byte[(int) (len - start)];
            raf.seek(start);
            raf.readFully(buf);
            String s = new String(buf, StandardCharsets.UTF_8);
            if (start > 0) {
                int nl = s.indexOf('\n');
                if (nl >= 0) s = s.substring(nl + 1);
            }
            return s;
        } catch (Exception e) {
            return "读取日志失败: " + e;
        }
    }

    private void resetEvidenceCounters() {
        evidenceHookInstalled = false;
        evCaptureRequests = 0;
        evCaptureResponses = 0;
        evCapturePatched = 0;
        evStopRequests = 0;
        evStopResponses = 0;
        evRecordResponses = 0;
        evLastMiss = "尚未收到";
        evLastStop = "尚未收到";
        evInstalledMeta = "";
    }

    private static int intField(String s, String key) {
        Matcher m = Pattern.compile("\\\"" + key + "\\\":(\\d+)").matcher(s);
        return m.find() ? Integer.parseInt(m.group(1)) : -1;
    }

    private static long longField(String s, String key) {
        Matcher m = Pattern.compile("\\\"" + key + "\\\":(\\d+)").matcher(s);
        return m.find() ? Long.parseLong(m.group(1)) : -1L;
    }

    private static String strField(String s, String key) {
        Matcher m = Pattern.compile("\\\"" + key + "\\\":\\\"([^\\\"]*)\\\"").matcher(s);
        return m.find() ? m.group(1) : "";
    }

    private static byte[] readTailBytes(File f, int maxBytes) throws Exception {
        try (RandomAccessFile raf = new RandomAccessFile(f, "r")) {
            long len = raf.length();
            int n = (int) Math.min(len, (long) maxBytes);
            byte[] buf = new byte[n];
            raf.seek(len - n);
            raf.readFully(buf);
            return buf;
        }
    }

    private static int indexOfBytes(byte[] data, byte[] needle, int from, int to) {
        int last = Math.min(to, data.length) - needle.length;
        outer:
        for (int i = Math.max(0, from); i <= last; i++) {
            for (int j = 0; j < needle.length; j++) {
                if (data[i + j] != needle[j]) continue outer;
            }
            return i;
        }
        return -1;
    }

    /**
     * MMKV keeps a wx.setStorageSync string as: key bytes, a few varints,
     * "String#<length>#", then the UTF-8 value. Our value is NDJSON where each
     * line is a complete JSON object. Decode every occurrence and keep the
     * longest valid snapshot; no WeChat binary libraries are needed.
     */
    private static String decodeMmkvEvidence(byte[] data) {
        byte[] key = "__wtuCaptureEvidenceV3".getBytes(StandardCharsets.UTF_8);
        byte[] marker = "String#".getBytes(StandardCharsets.UTF_8);
        String best = "";
        int from = 0;
        while (from < data.length) {
            int k = indexOfBytes(data, key, from, data.length);
            if (k < 0) break;
            int q = k + key.length;
            int m = indexOfBytes(data, marker, q, Math.min(data.length, q + 40));
            if (m >= 0) {
                int p = m + marker.length;
                while (p < data.length && data[p] >= '0' && data[p] <= '9') p++;
                if (p < data.length && data[p] == '#') p++;
                StringBuilder sb = new StringBuilder();
                while (p < data.length && data[p] == '{') {
                    int nl = p;
                    while (nl < data.length && data[nl] != '\n') nl++;
                    if (nl >= data.length) break;
                    String line = new String(data, p, nl - p, StandardCharsets.UTF_8);
                    if (!line.startsWith("{\"ts\":") || !line.endsWith("}")) break;
                    sb.append(line).append('\n');
                    p = nl + 1;
                }
                if (sb.length() > best.length()) best = sb.toString();
            }
            from = k + key.length;
        }
        return best;
    }

    private void refreshEvidence() {
        long modified = evidenceFile.lastModified();
        long length = evidenceFile.length();
        if (length == 0 || (modified == evLastModified && length == evLastLength)) return;
        evLastModified = modified;
        evLastLength = length;
        String text;
        try {
            byte[] raw = readTailBytes(evidenceFile, 3000000);
            text = decodeMmkvEvidence(raw);
            if (text.isEmpty()) text = new String(raw, StandardCharsets.UTF_8);
        } catch (Exception e) {
            return;
        }
        if (text.length() == 0) return;
        resetEvidenceCounters();
        String[] raw = text.split("\\r?\\n");
        for (String line : raw) {
            if (line.length() == 0) continue;
            long lineTs = longField(line, "ts");
            if (evidenceSessionStart > 0 && lineTs > 0 && lineTs < evidenceSessionStart) continue;
            if (line.contains("\"kind\":\"HOOK_INSTALLED\"")) {
                evidenceHookInstalled = true;
                String err = strField(line, "lastError");
                evInstalledMeta = "MMKV存储回传";
            } else if (line.contains("\"kind\":\"GET_CAPTURE_STATUS_REQUEST\"")) {
                evCaptureRequests++;
            } else if (line.contains("\"kind\":\"GET_CAPTURE_STATUS_RESPONSE_ORIGINAL\"")) {
                evCaptureResponses++;
                Matcher m = Pattern.compile("\\\"summary\\\":\\{[^}]*\\}").matcher(line);
                if (m.find()) {
                    String sum = m.group();
                    int miss = intField(sum, "miss_num");
                    int site = intField(sum, "miss_site_num");
                    int cap = intField(sum, "capture_num");
                    int events = intField(sum, "server_event_count");
                    evLastMiss = "miss_num=" + miss + "  miss_site_num=" + site +
                        "  capture_num=" + (cap < 0 ? "未返回" : String.valueOf(cap)) +
                        "  服务端事件数=" + events;
                }
            } else if (line.contains("\"kind\":\"GET_CAPTURE_STATUS_RESPONSE_PATCHED\"")) {
                evCapturePatched++;
            } else if (line.contains("\"kind\":\"STOP_RUN_REQUEST\"")) {
                evStopRequests++;
            } else if (line.contains("\"kind\":\"STOP_RUN_RESPONSE\"")) {
                int sidx = line.indexOf("\"summary\":{");
                String prefix = line;
                if (sidx >= 0) {
                    int end = line.indexOf('}', sidx);
                    if (end > sidx) prefix = line.substring(sidx, end + 1);
                }
                int status = intField(prefix, "record_status");
                String reason = strField(prefix, "record_failed_reason");
                int logNum = intField(prefix, "log_num");
                int cap = intField(prefix, "capture_num");
                evStopResponses++;
                evLastStop = "record_status=" + status +
                    "  record_failed_reason=" + (reason.isEmpty() ? "(空)" : reason) +
                    "  log_num=" + logNum +
                    "  capture_num=" + (cap < 0 ? "未返回" : String.valueOf(cap));
            } else if (line.contains("\"kind\":\"RECORD_RESPONSE\"")) {
                evRecordResponses++;
            }
        }
    }

    private void refreshFromLog() {
        if (mode == null) {
            if (!busy) {
                setButtonState(true);
                statusView.setText("未运行");
                statusView.setTextColor(Color.rgb(90, 95, 105));
                detailView.setText("先决定测试模式，再在微信中重新进入小程序。开始按钮会请求一次 Root 权限。");
            }
            return;
        }
        String text = tailFile(logFile, 180000);
        refreshEvidence();
        ArrayList<String> lines = new ArrayList<>();
        String[] raw = text.split("\\r?\\n");
        long now = System.currentTimeMillis();
        for (String line : raw) {
            if (line.length() == 0) continue;
            if (line.startsWith("[ctl]")) {
                lastCtlLine = line;
                lines.add(line);
                continue;
            }
            if (!line.startsWith("{\"type\":\"send\"")) {
                if (line.contains("Exception") || line.contains("Error") || line.contains("Unable")) lines.add(line);
                continue;
            }
            if (line.contains("\"kind\":\"heartbeat\"")) {
                lastHeartbeatWall = now;
                lastStringCalls = intField(line, "stringCalls");
                lastBatchCalls = intField(line, "batchCalls");
                lastScriptsPrefixed = intField(line, "scriptsPrefixed");
                lastBatchPrefixed = intField(line, "batchRequestsPrefixed");
                continue;
            }
            if (line.contains("\"kind\":\"hooks_ready\"")) {
                haveReady = true;
                lines.add("V8 hooks installed: i, q, k, g, a, o, m0");
            } else if (line.contains("\"kind\":\"script_injected\"")) {
                lastStringCalls = Math.max(lastStringCalls, intField(line, "calls"));
                lastScriptsPrefixed = Math.max(lastScriptsPrefixed, intField(line, "prefixed"));
                lines.add("script_injected method=i calls=" + intField(line, "calls") + " prefixed=" + intField(line, "prefixed"));
            } else if (line.contains("\"kind\":\"batch_injected\"")) {
                lastBatchCalls = Math.max(lastBatchCalls, intField(line, "calls"));
                lastBatchPrefixed = Math.max(lastBatchPrefixed, intField(line, "requests"));
                lines.add("batch_injected calls=" + intField(line, "calls") + " requests=" + intField(line, "requests"));
            } else {
                lines.add(line.length() > 240 ? line.substring(0, 240) + "..." : line);
            }
        }
        boolean alive = lastHeartbeatWall > 0 && now - lastHeartbeatWall < 15000;
        String modeText = mode.equals("spoof") ? "测试模式（强制抓拍达标）" : "观察模式（不篡改）";
        if (alive) {
            statusView.setText((haveReady ? "● 已注入 · " : "● 正在连接 · ") + modeText);
            statusView.setTextColor(Color.rgb(0, 115, 78));
        } else if (lastHeartbeatWall > 0) {
            statusView.setText("● 心跳超时（可能小程序尚未打开） · " + modeText);
            statusView.setTextColor(Color.rgb(180, 105, 20));
        } else {
            statusView.setText("● 已启动，等待微信小程序进程… · " + modeText);
            statusView.setTextColor(Color.rgb(20, 80, 150));
        }
        int hbAge = lastHeartbeatWall == 0 ? -1 : (int) ((now - lastHeartbeatWall) / 1000);
        String newDetail = "Agent 心跳：" + (hbAge < 0 ? "尚未收到" : hbAge + " 秒前") +
            "\nV8 单脚本回调次数：" + lastStringCalls + "　批量回调：" + lastBatchCalls +
            "\n已注入前缀：string=" + lastScriptsPrefixed + "　batch=" + lastBatchPrefixed +
            "\n证据通道：" + (evidenceHookInstalled ? "已收到明文（" + evInstalledMeta + "）" : "等待 Hook 在小程序上下文执行") +
            "\n抓拍请求/原始响应/改写：" + evCaptureRequests + " / " + evCaptureResponses + " / " + evCapturePatched +
            "　其他记录响应：" + evRecordResponses +
            "\n最近抓拍响应：" + evLastMiss +
            "\n提交请求：" + evStopRequests + " 次　终审响应：" + evStopResponses + " 次" +
            "\n服务端终审：" + evLastStop;
        if (!newDetail.equals(lastRenderedDetail)) {
            lastRenderedDetail = newDetail;
            detailView.setText(newDetail);
        }
        if (lines.isEmpty()) lines.add("等待 frida-inject 输出...");
        int from = Math.max(0, lines.size() - 24);
        SpannableStringBuilder sb = new SpannableStringBuilder();
        for (int i = from; i < lines.size(); i++) {
            String ln = lines.get(i);
            int st = sb.length();
            sb.append(ln).append('\n');
            int color = Color.rgb(214, 228, 235);
            if (ln.contains("spoof") || ln.contains("测试模式")) color = Color.rgb(128, 235, 183);
            else if (ln.contains("STARTED") || ln.contains("INJECT")) color = Color.rgb(133, 205, 255);
            else if (ln.contains("STOPPED") || ln.contains("Error") || ln.contains("error")) color = Color.rgb(255, 170, 150);
            sb.setSpan(new ForegroundColorSpan(color), st, sb.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            if (ln.startsWith("[ctl]")) sb.setSpan(new StyleSpan(Typeface.BOLD), st, sb.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        }
        final String newLog = sb.toString();
        if (!newLog.equals(lastRenderedLog)) {
            lastRenderedLog = newLog;
            final int savedScrollY = logScroll.getScrollY();
            logView.setText(sb);
            // setText re-layouts the TextView. Restore the user's scroll
            // position after layout so evidence lines stay put while they
            // read or take screenshots. Do not auto-jump to top or bottom.
            logScroll.post(new Runnable() {
                @Override public void run() {
                    int max = Math.max(0, logView.getHeight() - logScroll.getHeight() +
                        logScroll.getPaddingTop() + logScroll.getPaddingBottom());
                    logScroll.scrollTo(0, Math.min(savedScrollY, max));
                }
            });
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        ui.removeCallbacks(refreshTask);
        ui.post(refreshTask);
    }

    @Override
    protected void onPause() {
        super.onPause();
        ui.removeCallbacks(refreshTask);
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        io.shutdownNow();
    }
}
