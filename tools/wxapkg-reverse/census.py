#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Keyword census + endpoint-literal inventory (static only, no network)."""
import os
import re
import sys
from collections import Counter

SRC = r"D:\path\to\wxapkg_out\<wxapkg-id>\src"

KW = {
    "定位": [r"getLocation", r"startLocationUpdate", r"onLocationChange", r"stopLocationUpdate",
             r"chooseLocation", r"getFuzzyLocation"],
    "传感器": [r"startAccelerometer", r"onAccelerometerChange", r"startDeviceMotion",
               r"onDeviceMotionChange", r"startGyroscope"],
    "反作弊词": [r"作弊", r"违规", r"异常", r"风控", r"模拟", r"虚拟", r"配速", r"轨迹",
                 r"漂移", r"代跑", r"刷", r"拦截", r"校验"],
    "签名": [r"\bsign\b", r"signature", r"md5", r"sha1", r"sha256", r"hmac", r"\baes\b",
             r"sm2", r"sm4", r"rsa", r"encrypt", r"decrypt"],
    "设备": [r"getSystemInfo", r"getDeviceId", r"getSystemInfoSync", r"\bbrand\b", r"\bmodel\b",
             r"fingerprint", r"uuid", r"imei", r"androidId"],
    "网络": [r"uni\.request", r"wx\.request", r"uploadFile", r"downloadFile", r"WebSocket"],
    "存储": [r"setStorage", r"getStorage", r"removeStorage"],
    "地图": [r"createMapContext", r"Polyline", r"includePoints", r"amap", r"腾讯地图"],
}
COMPILED = {k: [re.compile(p) for p in v] for k, v in KW.items()}

files = []
for dp, _dn, fns in os.walk(SRC):
    for f in fns:
        if f.endswith((".js", ".html")):
            files.append(os.path.join(dp, f))

rows = []
for p in files:
    txt = open(p, encoding="utf-8", errors="replace").read()
    counts = {k: sum(len(rx.findall(txt)) for rx in v) for k, v in COMPILED.items()}
    rows.append((os.path.relpath(p, SRC), len(txt), counts))

print("=== files ranked by anti-cheat signal (sensor + location + 反作弊词) ===")
ranked = sorted(rows, key=lambda r: -(r[2]["传感器"] * 3 + r[2]["定位"] * 2 + r[2]["反作弊词"]))
for rel, size, c in ranked[:14]:
    print(f"  {rel:28} {size:>8}B  " + " ".join(f"{k}={c[k]}" for k in KW))

print("\n=== totals ===")
tot = Counter()
for _rel, _s, c in rows:
    tot.update(c)
for k in KW:
    print(f"  {k:8} {tot[k]}")

# ---- endpoint inventory
EP = re.compile(rb"""["'](/[A-Za-z0-9_\-]+(?:/[A-Za-z0-9_\-\.{}:]+)+)["']""")
eps = Counter()
for p in files:
    data = open(p, "rb").read()
    for m in EP.finditer(data):
        eps[m.group(1).decode("ascii", "ignore")] += 1
print(f"\n=== path-like literals: {len(eps)} distinct ===")
for e, n in eps.most_common(60):
    print(f"  {n:3}  {e}")
