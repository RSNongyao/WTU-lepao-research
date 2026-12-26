#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Diagnose the two anti-unpack patches: name-noise bytes and per-file junk prefix."""
import os
import struct
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

PKG = sys.argv[1] if len(sys.argv) > 1 else r"D:\path\to\wxapkg_out\<wxapkg-id>\plain\__APP__.wxapkg"
d = open(PKG, "rb").read()
info1, index_len, body_len = struct.unpack(">III", d[1:13])
count = struct.unpack(">I", d[14:18])[0]
fsize = len(d)
print(f"header info1={info1} index_len={index_len} body_len={body_len} count={count} size={fsize}")

SIG = {b"\x89PNG", b"\xff\xd8\xff", b"GIF8", b"wOFF", b"wOF2", b"BM", b"RIFF"}
TEXT_EXT = {".js", ".json", ".wxss", ".wxml", ".html", ".css", ".txt", ".html"}

pos = 18
prev_end = None
noise_names = []
prefix_stats = {"text_at_0": 0, "text_at_1": 0, "neither": 0}
samples = []

for i in range(count):
    nl = struct.unpack(">I", d[pos:pos + 4])[0]
    # resolve name width by offset continuity
    chosen = None
    for k in (0, 1, 2):
        end = pos + 4 + nl + k
        if end + 8 > fsize:
            continue
        off, size = struct.unpack(">II", d[end:end + 8])
        if off + size > fsize + 64 or off < 18:
            continue
        if prev_end is None or off == prev_end:
            chosen = (end, off, size, k)
            break
    if chosen is None:
        for k in (0, 1, 2):
            end = pos + 4 + nl + k
            if end + 8 > fsize:
                continue
            off, size = struct.unpack(">II", d[end:end + 8])
            if off + size <= fsize + 64 and off >= 18:
                chosen = (end, off, size, k)
                break
    end, off, size, k = chosen
    nb = d[pos + 4:pos + 4 + nl + k]
    if any(b < 0x20 for b in nb):
        noise_names.append((i, nb, k, nl))

    # where does the real payload start?
    a, b = d[off:off + 4], d[off + 1:off + 5]
    ext = os.path.splitext(nb.decode("utf-8", "replace").lower())[1]
    def textish(x):
        return all(c in b"\t\r\n" or 32 <= c < 127 for c in x)
    if ext in TEXT_EXT or ext == "":
        if textish(a): prefix_stats["text_at_0"] += 1
        elif textish(b): prefix_stats["text_at_1"] += 1
        else: prefix_stats["neither"] += 1
    if len(samples) < 6:
        samples.append((i, off, a.hex(" "), b.hex(" ")))

    prev_end = off + size
    pos = end + 8

print("index end =", pos)
print("payload probe (first 4 bytes at off / at off+1):")
for s in samples:
    print("  ", s)
print("text-like payloads:", prefix_stats)

print(f"\nnames containing control bytes: {len(noise_names)}")
from collections import Counter
posc = Counter()
for i, nb, k, nl in noise_names:
    for j, b in enumerate(nb):
        if b < 0x20:
            posc[(j, len(nb))] += 1
print("  (index_in_name, name_block_len) -> count:", posc.most_common(10))
for i, nb, k, nl in noise_names[:8]:
    shown = "".join(chr(b) if 32 <= b < 127 else f"<{b:02x}>" for b in nb)
    print(f"   #{i} k={k} nl={nl} -> {shown}")
