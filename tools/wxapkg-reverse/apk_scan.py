#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Static triage of an APK: packaging, hooking framework, sensor/location APIs."""
import os
import re
import sys
import zipfile
from collections import Counter, defaultdict

APK = sys.argv[1]
z = zipfile.ZipFile(APK)
names = z.namelist()

print(f"=== archive: {len(names)} entries ===")
ext = Counter(os.path.splitext(n)[1].lower() for n in names)
for e, c in ext.most_common(18):
    print(f"  {e or '(none)':12} {c}")

print("\n=== top-level ===")
top = Counter(n.split("/")[0] for n in names)
for t, c in top.most_common(12):
    print(f"  {t:28} {c}")

print("\n=== native libs ===")
for n in sorted(x for x in names if x.endswith(".so")):
    print(f"  {z.getinfo(n).file_size:>10,}  {n}")

print("\n=== dex ===")
for n in sorted(x for x in names if x.endswith(".dex")):
    print(f"  {z.getinfo(n).file_size:>10,}  {n}")

print("\n=== assets (top 40) ===")
assets = [n for n in names if n.startswith("assets/")]
for n in assets[:40]:
    print(f"  {z.getinfo(n).file_size:>10,}  {n}")
print(f"  ... total {len(assets)}")

# ---- keyword scan across dex + so + assets text
KW = {
    "xposed": [b"de/robv/android/xposed", b"XposedBridge", b"xposed_init", b"LSPosed", b"lsposed"],
    "hook-fw": [b"Dobby", b"ShadowHook", b"inlineHook", b"PLTHook", b"whale", b"pine", b"epic",
                b"SandHook", b"frida", b"VirtualApp", b"virtualapp"],
    "sensor-api": [b"SensorManager", b"SensorEvent", b"registerListener", b"TYPE_ACCELEROMETER",
                   b"TYPE_GYROSCOPE", b"TYPE_STEP_COUNTER", b"TYPE_STEP_DETECTOR",
                   b"TYPE_LINEAR_ACCELERATION", b"unregisterListener"],
    "sensor-native": [b"sensorservice", b"SensorService", b"sensor_event", b"ASensorEventQueue",
                      b"SensorDevice", b"hardware/sensors.h"],
    "location-api": [b"setTestProviderLocation", b"addTestProvider", b"isFromMockProvider",
                     b"FLAG_MOCK", b"LocationManager", b"GnssStatus", b"FusedLocation"],
    "wechat": [b"com.tencent.mm", b"com/tencent/mm"],
}

def scan_blob(data):
    return {k: [p.decode() for p in pats if p in data] for k, pats in KW.items()}

print("\n=== keyword hits per artifact ===")
summary = defaultdict(list)
for n in names:
    if not (n.endswith(".dex") or n.endswith(".so") or n.endswith(".bin")):
        continue
    try:
        data = z.read(n)
    except Exception:
        continue
    hits = scan_blob(data)
    hits = {k: v for k, v in hits.items() if v}
    if hits:
        summary[n] = hits
        print(f"  {n:44} " + "  ".join(f"{k}:{len(v)}" for k, v in hits.items()))

print("\n=== detail (dex only) ===")
for n, hits in summary.items():
    if not n.endswith(".dex"):
        continue
    print(f"  {n}:")
    for k, v in hits.items():
        print(f"     {k:14} {sorted(set(v))[:8]}")
