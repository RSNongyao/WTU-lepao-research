#!/system/bin/sh
# Portable root-side launcher for field testing. It watches WeChat's appbrand
# processes and starts one frida-inject client per process.
MODE="$1"
LOGFILE="$2"
INJECT="$3"
SCRIPT="$4"
BASE="$5"
EVIDENCE_OUT="$6"
RUN="$BASE/run"
SRC_CACHE="$BASE/evidence_src.path"
TICK=0
MIRRORED_SRC=""

mkdir -p "$RUN"
chmod 755 "$BASE" "$RUN" 2>/dev/null
echo "$$" > "$BASE/controller.pid"
echo "$MODE" > "$BASE/mode"
rm -f "$BASE/stop"
rm -f "$SRC_CACHE"

cleanup() {
  for f in "$RUN"/inj_*.pid; do
    [ -f "$f" ] || continue
    p=$(cat "$f" 2>/dev/null)
    [ -n "$p" ] && kill -9 "$p" 2>/dev/null
    rm -f "$f"
  done
  rm -f "$RUN"/seen_*.mark
  rm -f "$RUN"/seen_* "$RUN"/backoff_*
  echo "[ctl] STOPPED $(date '+%H:%M:%S')" >> "$LOGFILE"
  rm -f "$BASE/controller.pid"
}

trap cleanup EXIT INT TERM
echo "[ctl] STARTED mode=$MODE $(date '+%Y-%m-%d %H:%M:%S')" >> "$LOGFILE"
echo "[ctl] INJECT_BIN=$INJECT" >> "$LOGFILE"
echo "[ctl] WAIT_FOR_APPBRAND ..." >> "$LOGFILE"

while [ ! -f "$BASE/stop" ]; do
  NOW=$(date +%s)
  ps -A -o PID,NAME > "$BASE/ps.tmp" 2>/dev/null
  while read -r pid name rest; do
    case "$name" in
      com.tencent.mm:appbrand*)
        mark="$RUN/seen_$pid"
        if [ -f "$mark" ]; then
          ip=$(cat "$mark" 2>/dev/null)
          if [ -n "$ip" ] && ! kill -0 "$ip" 2>/dev/null; then
            rm -f "$mark"
            echo "$NOW" > "$RUN/backoff_$pid"
          fi
        fi
        if [ ! -f "$mark" ]; then
          LAST_TRY=0
          [ -f "$RUN/backoff_$pid" ] && LAST_TRY=$(cat "$RUN/backoff_$pid" 2>/dev/null)
          if [ $((NOW - LAST_TRY)) -ge 3 ]; then
            echo "[ctl] INJECT pid=$pid mode=$MODE $(date '+%H:%M:%S')" >> "$LOGFILE"
            "$INJECT" -p "$pid" -s "$SCRIPT" >> "$LOGFILE" 2>&1 </dev/null &
            ipid=$!
            echo "$ipid" > "$mark"
            rm -f "$RUN"/inj_${pid}_*.pid
            echo "$ipid" > "$RUN/inj_${pid}_${ipid}.pid"
          fi
        fi
        ;;
    esac
  done < "$BASE/ps.tmp"

  # The injected app-service JS persists its evidence with wx.setStorageSync.
  # WeChat stores that synchronously in its plaintext AppBrand MMKV file, so
  # mirror that file (not a sandbox path that never exists) into our APK dir.
  # The APK decodes the value for its status display; the host extraction
  # script independently parses the same MMKV bytes into NDJSON.
  if [ -n "$EVIDENCE_OUT" ]; then
    # This controller is launched by su from the test APK and may run in the
    # app's isolated mount namespace, where another app's /data/user/0 path is
    # not mounted. PID 1 exposes the init mount namespace, so read WeChat's
    # storage through /proc/1/root while still writing into our own APK dir.
    src="/proc/1/root/data/user/0/com.tencent.mm/files/mmkv/AppBrandMMKVStorage1239916426"
    if [ ! -f "$src" ]; then
      src=$(ls -t /proc/1/root/data/user/0/com.tencent.mm/files/mmkv/AppBrandMMKVStorage* 2>/dev/null | grep -v '\.crc$' | head -n 1)
    fi
    if [ -n "$src" ] && [ -f "$src" ]; then
      echo "$src" > "$SRC_CACHE"
      if cmp -s "$src" "$EVIDENCE_OUT"; then
        :
      else
        cat "$src" > "$EVIDENCE_OUT"
        if [ "$src" != "$MIRRORED_SRC" ]; then
          echo "[ctl] MIRROR_MMKV source=$src bytes=$(wc -c < "$src" | tr -d ' ') $(date '+%H:%M:%S')" >> "$LOGFILE"
          MIRRORED_SRC="$src"
        fi
      fi
    fi
  fi
  TICK=$((TICK + 1))
  sleep 1
done
exit 0
