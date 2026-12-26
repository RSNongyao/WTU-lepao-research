#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Inspect the hook payload: lpms.json, module assets, StepSensor native strings, dex sanity."""
import re
import struct
import sys
import zipfile

APK = sys.argv[1]
z = zipfile.ZipFile(APK)
names = z.namelist()

print("=== lpms.json ===")
try:
    print(z.read("lpms.json").decode("utf-8", "replace")[:1500])
except KeyError:
    print("(absent)")

print("\n=== module-ish assets ===")
for n in names:
    low = n.lower()
    if any(k in low for k in ("xposed", "module", "init", "scope", "hook", "config", "step")):
        if n.startswith("assets/") or "/" not in n:
            print(f"  {z.getinfo(n).file_size:>9,}  {n}")

print("\n=== dex header ===")
d = z.read("classes.dex")
print("magic:", d[:8])
if d[:4] == b"dex\n":
    file_size, header_size, endian, _, _, _, _, _, _, string_ids_size, string_ids_off = struct.unpack("<III", d[32:44]) + struct.unpack("<II", d[56:64])
    print(f"  file_size={file_size:,} string_ids={string_ids_size:,}")
# quick plaintext sanity
for probe in (b"Ljava/lang/String;", b"Landroid/content/Context;", b"Landroid/location/LocationManager;",
              b"Landroid/hardware/SensorManager;", b"com/lerist/fakelocation"):
    print(f"  {probe.decode():42} {'FOUND' if probe in d else 'absent'}")

print("\n=== printable strings in libStepSensor64.so (filtered) ===")
so = z.read("assets/libStepSensor64.so")
strs = re.findall(rb"[\x20-\x7e]{5,}", so)
KEY = [b"Sensor", b"sensor", b"step", b"Step", b"gyro", b"accel", b"hook", b"Hook", b"jni",
       b"Java_", b"register", b"event", b"queue", b"dispatch", b"native"]
seen = set()
for s in strs:
    if any(k in s for k in KEY):
        t = s.decode("ascii", "ignore")
        if t not in seen:
            seen.add(t)
            print("  ", t[:110])
print(f"  (total strings {len(strs)}, filtered {len(seen)})")

print("\n=== exported JNI symbols in libStepSensor64.so ===")
for s in strs:
    if s.startswith(b"Java_"):
        print("  ", s.decode("ascii", "ignore")[:120])
