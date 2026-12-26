#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import re
import struct
import sys
import zipfile

APK = sys.argv[1]
z = zipfile.ZipFile(APK)
d = z.read("classes.dex")

file_size = struct.unpack_from("<I", d, 0x20)[0]
header_size = struct.unpack_from("<I", d, 0x24)[0]
str_size = struct.unpack_from("<I", d, 0x38)[0]
str_off = struct.unpack_from("<I", d, 0x3C)[0]
type_size = struct.unpack_from("<I", d, 0x40)[0]
print(f"dex: file_size={file_size:,} header={header_size} strings={str_size:,} types={type_size:,}")

print("\n=== plaintext probes ===")
probes = [
    b"Ljava/lang/String;", b"Landroid/content/Context;",
    b"Landroid/location/LocationManager;", b"Landroid/hardware/SensorManager;",
    b"Landroid/hardware/SensorEvent;", b"com/lerist/fakelocation",
    b"XposedBridge", b"de/robv/android/xposed", b"sensorservice",
]
for p in probes:
    print(f"  {p.decode():40} {'FOUND' if p in d else 'absent'}")

print("\n=== sample strings from string pool (first 25) ===")
for i in range(min(str_size, 25)):
    off = struct.unpack_from("<I", d, str_off + i * 4)[0]
    # skip uleb128 length
    j = off
    while d[j] & 0x80:
        j += 1
    j += 1
    end = d.index(b"\x00", j)
    print("  ", d[j:end].decode("utf-8", "replace")[:90])

so = z.read("assets/libStepSensor64.so")
print(f"\n=== libStepSensor64.so: {len(so):,} bytes ===")
strs = re.findall(rb"[\x20-\x7e]{5,}", so)
print("--- JNI exports ---")
for s in strs:
    if s.startswith(b"Java_"):
        print("  ", s.decode("ascii", "ignore")[:130])

print("\n--- sensor/hook related ---")
KEY = [b"Sensor", b"sensor", b"step", b"Step", b"gyro", b"Gyro", b"accel", b"Accel",
       b"hook", b"Hook", b"NATIVE", b"native", b"event", b"Event", b"queue", b"Queue",
       b"dispatch", b"register", b"listener", b"Listener", b"TIME", b"walk", b"run"]
seen = []
for s in strs:
    if any(k in s for k in KEY):
        t = s.decode("ascii", "ignore")
        if t not in seen:
            seen.append(t)
for t in seen[:120]:
    print("  ", t[:120])
print(f"  ... {len(seen)} matches")
