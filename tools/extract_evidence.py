#!/usr/bin/env python3
"""Extract WTU capture evidence from WeChat's mirrored AppBrand MMKV file.

The phone-side controller mirrors WeChat's plaintext AppBrandMMKVStorage file
to the test APK's files/evidence.log. This tool decodes the
`__wtuCaptureEvidenceV3` value (UTF-8 NDJSON) into readable evidence.ndjson and
writes a compact, token-redacted summary for each run.

Usage:
  python extract_evidence.py --input AppBrandMMKVStorage.bin [--out-dir DIR]
  python extract_evidence.py --adb <SERIAL> [--out-dir DIR]
"""
from __future__ import annotations

import argparse
import collections
import datetime as dt
import json
import os
import re
import shutil
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEFAULT_OUT = HERE.parent / "dist" / "extracted"
KEY = b"__wtuCaptureEvidenceV3"
MARKER = b"String#"
MIRRORS = [
    "/data/user/0/com.wtu.capturetest/files/evidence.log",
    "/data/user/0/com.tencent.mm/files/mmkv/AppBrandMMKVStorage1239916426",
]


def decode_candidates(data: bytes) -> list[dict]:
    """Decode every complete evidence snapshot retained in an MMKV dump.

    MMKV may keep several historical values. Each candidate records its text,
    parsed events, newest event timestamp and byte length.
    """
    candidates: list[dict] = []
    pos = 0
    while True:
        k = data.find(KEY, pos)
        if k < 0:
            break
        pos = k + len(KEY)
        mpos = data.find(MARKER, pos, min(len(data), pos + 40))
        if mpos < 0:
            continue
        p = mpos + len(MARKER)
        while p < len(data) and 48 <= data[p] <= 57:
            p += 1
        if p >= len(data) or data[p] != 0x23:  # '#'
            continue
        p += 1
        lines: list[str] = []
        objs: list[dict] = []
        while p < len(data) and data[p] == 0x7B:  # '{'
            nl = data.find(b"\n", p)
            if nl < 0:
                break
            try:
                line = data[p:nl].decode("utf-8")
                obj = json.loads(line)
            except (UnicodeDecodeError, json.JSONDecodeError):
                break
            if not line.startswith('{"ts":') or not isinstance(obj, dict):
                break
            lines.append(line)
            objs.append(obj)
            p = nl + 1
        if objs:
            candidates.append({
                "text": "\n".join(lines) + "\n",
                "objs": objs,
                "last_ts": max(int(o.get("ts", 0)) for o in objs),
                "first_ts": min(int(o.get("ts", 0)) for o in objs),
            })
    return candidates


def choose_primary(candidates: list[dict]) -> dict:
    """Prefer the richest snapshot from the latest active runtime.

    A second warm runtime can append a tiny newer HOOK_INSTALLED-only snapshot
    at the end of MMKV. The real run is the newest snapshot within 20 minutes
    of the overall newest timestamp that contains the most events.
    """
    newest = max(c["last_ts"] for c in candidates)
    recent = [c for c in candidates if c["last_ts"] >= newest - 20 * 60 * 1000]
    return max(recent, key=lambda c: len(c["objs"]))


def summarize(objs: list[dict]) -> dict:
    kinds = collections.Counter(o.get("kind", "?") for o in objs)
    out: dict = {
        "extracted_at": dt.datetime.now().isoformat(timespec="seconds"),
        "event_count": len(objs),
        "kinds": dict(kinds),
        "hook_installed": [],
        "run_config": [],
        "capture_timeline": [],
        "stop_request": [],
        "stop_response": [],
        "record_response": [],
    }
    orig_seen: collections.Counter = collections.Counter()
    patched_seen: collections.Counter = collections.Counter()
    for o in objs:
        k = o.get("kind")
        if k == "HOOK_INSTALLED":
            out["hook_installed"].append({
                kk: o.get(kk) for kk in ("time", "mode", "version", "hasWx", "transport") if kk in o
            })
        elif k == "RUN_CONFIG_RESPONSE":
            out["run_config"].append({kk: o.get(kk) for kk in ("time", "seq", "summary", "raw") if kk in o})
        elif k == "GET_CAPTURE_STATUS_REQUEST":
            f = o.get("fields", {})
            out["capture_timeline"].append({
                "time": o.get("time"), "phase": "request", "seq": o.get("seq"),
                "distance": f.get("distance"), "start_time": f.get("start_time"),
                "end_time": f.get("end_time"), "point_ids": f.get("point_ids"), "ids": f.get("ids"),
            })
        elif k == "GET_CAPTURE_STATUS_RESPONSE_ORIGINAL":
            raw = o.get("raw", "")
            try:
                parsed = json.loads(raw)
                slim = {kk: parsed.get(kk) for kk in ("capture_num", "site_num", "is_tool", "miss_num", "miss_site_num", "data") if kk in parsed}
            except Exception:
                slim = None
            orig_seen[raw] += 1
            out["capture_timeline"].append({
                "time": o.get("time"), "phase": "original", "seq": o.get("seq"),
                "summary": o.get("summary"), "raw_fields": slim,
            })
        elif k == "GET_CAPTURE_STATUS_RESPONSE_PATCHED":
            raw = o.get("raw_after", "")
            patched_seen[raw] += 1
            out["capture_timeline"].append({
                "time": o.get("time"), "phase": "patched", "seq": o.get("seq"),
                "summary_after": o.get("summary_after"),
            })
        elif k == "STOP_RUN_REQUEST":
            out["stop_request"].append({"time": o.get("time"), "fields": o.get("fields")})
        elif k == "STOP_RUN_RESPONSE":
            out["stop_response"].append({"time": o.get("time"), "summary": o.get("summary"), "raw": o.get("raw")})
        elif k == "RECORD_RESPONSE":
            out["record_response"].append({"time": o.get("time"), "summary": o.get("summary"), "raw": o.get("raw")})
    out["original_capture_responses_distinct"] = dict(orig_seen)
    out["patched_capture_responses_distinct"] = dict(patched_seen)
    return out


def main() -> int:
    ap = argparse.ArgumentParser()
    src = ap.add_mutually_exclusive_group(required=True)
    src.add_argument("--input", type=Path, help="MMKV binary already pulled from phone")
    src.add_argument("--adb", help="ADB serial; pulls the mirrored evidence.log")
    ap.add_argument("--adb-bin", default=os.environ.get("ADB") or shutil.which("adb") or "adb",
                    help="adb executable (default: $ADB, PATH, or adb)")
    ap.add_argument("--out-dir", type=Path, default=None)
    args = ap.parse_args()

    stamp = dt.datetime.now().strftime("%Y%m%d-%H%M%S")
    out_dir = args.out_dir or (DEFAULT_OUT / stamp)
    out_dir.mkdir(parents=True, exist_ok=True)

    if args.input:
        data = args.input.read_bytes()
    else:
        adb = args.adb_bin
        last_err = ""
        data = b""
        for remote in MIRRORS:
            # Tailscale may be relaying through DERP: an 8 MiB MMKV mirror can
            # take well over 30 seconds even though interactive shell is fast.
            r = subprocess.run([adb, "-s", args.adb, "exec-out", "cat", remote], capture_output=True, timeout=180)
            if r.returncode == 0 and r.stdout:
                data = r.stdout
                print(f"pulled {remote}: {len(data)} bytes")
                break
            last_err = r.stderr.decode("utf-8", "replace")
        if not data:
            raise SystemExit(f"could not pull evidence file: {last_err}")
    candidates = decode_candidates(data)
    if not candidates:
        raise SystemExit("no complete __wtuCaptureEvidenceV3 snapshot found in input")
    for idx, cand in enumerate(candidates, 1):
        extra = ""
        if idx > 1:
            extra = f"-candidate{idx}"
        elif len(candidates) > 1:
            extra = "-candidate1"
        if len(candidates) > 1:
            (out_dir / f"evidence{extra}.ndjson").write_text(cand["text"], encoding="utf-8")
    primary = choose_primary(candidates)
    text, objs = primary["text"], primary["objs"]
    (out_dir / "evidence.ndjson").write_text(text, encoding="utf-8")
    summary = summarize(objs)
    (out_dir / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"decoded {len(objs)} events -> {out_dir}")
    if len(candidates) > 1:
        print("all snapshots:", [(len(c["objs"]), c["objs"][-1].get("time")) for c in candidates])
    print("kinds:", dict(collections.Counter(o.get("kind") for o in objs)))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
