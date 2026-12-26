#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""copy -> decrypt -> robust unpack -> merge -> integrity check"""
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wxtool
import wxindex

SRC = r"C:\path\to\wechat\applet\packages\<wxapkg-id>\17"
APPID = "<wxapkg-id>"
OUT = r"D:\path\to\wxapkg_out\<wxapkg-id>"

ENC = os.path.join(OUT, "plain", "enc")
DEC = os.path.join(OUT, "plain")
UNP = os.path.join(OUT, "unpacked")
MER = os.path.join(OUT, "src")
for d in (ENC, DEC, UNP, MER):
    os.makedirs(d, exist_ok=True)

MAGIC = {
    ".png": b"\x89PNG", ".jpg": b"\xff\xd8\xff", ".jpeg": b"\xff\xd8\xff",
    ".gif": b"GIF8", ".svg": b"<", ".woff": b"wOFF", ".woff2": b"wOF2",
    ".ttf": b"\x00\x01\x00\x00", ".bmp": b"BM", ".webp": b"RIFF",
}

pkgs = sorted(f for f in os.listdir(SRC) if f.endswith(".wxapkg"))
summary = []
for name in pkgs:
    enc_dst = os.path.join(ENC, name)
    if not os.path.exists(enc_dst):
        shutil.copy2(os.path.join(SRC, name), enc_dst)
    raw = open(enc_dst, "rb").read()
    plain = wxtool.decrypt_v1mmwx(raw, APPID)
    open(os.path.join(DEC, name), "wb").write(plain)

    entries, hdr, idx_end, fixes = wxindex.parse_index(plain)
    stem = name.replace(".wxapkg", "").strip("_") or "main"
    outdir = os.path.join(UNP, stem)
    written, bad = wxindex.extract(plain, entries, outdir)

    # content sanity check: does the payload match the extension?
    suspect = []
    for n, off, size in entries:
        ext = os.path.splitext(n.lower())[1]
        if ext in MAGIC and size >= 4:
            if not plain[off:off + 4].startswith(MAGIC[ext][:4]):
                suspect.append(n)
        if ext in (".js", ".json", ".wxss", ".wxml") and size > 0:
            head = plain[off:off + 20]
            if head.count(b"\x00") > 3:
                suspect.append(n)

    print(f"{name:24} {len(raw):>9,}B -> {len(plain):>9,}B  files={written}/{hdr[3]}  "
          f"idx_end={idx_end}  fixes={len(fixes)}  suspect={len(suspect)}")
    if suspect:
        print("   suspect:", suspect[:6])
    summary.append((stem, outdir, written))

collisions = []
order = ["__APP__"] + [p.replace(".wxapkg", "").strip("_") for p in pkgs if p != "__APP__.wxapkg"]
for stem in order:
    root = os.path.join(UNP, stem)
    if not os.path.isdir(root):
        continue
    for dirpath, _dn, filenames in os.walk(root):
        for fn in filenames:
            s = os.path.join(dirpath, fn)
            rel = os.path.relpath(s, root)
            d = os.path.join(MER, rel)
            if os.path.exists(d):
                collisions.append(rel)
                continue
            os.makedirs(os.path.dirname(d), exist_ok=True)
            shutil.copy2(s, d)

total = sum(len(f) for _, _, f in os.walk(MER))
size = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(MER) for f in fs)
print(f"\nmerged: {total} files, {size:,} bytes -> {MER}")
print(f"collisions: {len(collisions)}")
