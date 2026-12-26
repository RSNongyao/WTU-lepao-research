#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Drive: copy -> decrypt -> unpack -> merge for one mini-program."""
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wxtool

SRC = r"C:\path\to\wechat\applet\packages\<wxapkg-id>\17"
APPID = "<wxapkg-id>"
OUT = r"D:\path\to\wxapkg_out\<wxapkg-id>"

ENC = os.path.join(OUT, "plain", "enc")
DEC = os.path.join(OUT, "plain")
UNP = os.path.join(OUT, "unpacked")
MER = os.path.join(OUT, "src")

for d in (ENC, DEC, UNP, MER):
    os.makedirs(d, exist_ok=True)

pkgs = sorted(f for f in os.listdir(SRC) if f.endswith(".wxapkg"))
print("packages:", pkgs)

for name in pkgs:
    src = os.path.join(SRC, name)
    enc_dst = os.path.join(ENC, name)
    if not os.path.exists(enc_dst):
        shutil.copy2(src, enc_dst)
    raw = open(enc_dst, "rb").read()
    plain = wxtool.decrypt_v1mmwx(raw, APPID)
    assert plain[:1] == b"\xbe", name
    dec_dst = os.path.join(DEC, name)
    open(dec_dst, "wb").write(plain)
    stem = name.replace(".wxapkg", "").strip("_") or "main"
    outdir = os.path.join(UNP, stem)
    n, total, skipped = wxtool.unpack_wxapkg(plain, outdir)
    print(f"  {name:26} {len(raw):>9,}B -> {len(plain):>9,}B plain, {n}/{total} files -> unpacked/{stem}")
    if skipped:
        print("    skipped:", skipped[:5])

# merge into one project tree (main first, then subpackages)
collisions = []
order = ["__APP__"] + [p.replace(".wxapkg", "").strip("_") for p in pkgs if p != "__APP__.wxapkg"]
for stem in order:
    root = os.path.join(UNP, stem)
    if not os.path.isdir(root):
        continue
    for dirpath, _dirnames, filenames in os.walk(root):
        for fn in filenames:
            s = os.path.join(dirpath, fn)
            rel = os.path.relpath(s, root)
            d = os.path.join(MER, rel)
            if os.path.exists(d):
                collisions.append(rel)
                continue
            os.makedirs(os.path.dirname(d), exist_ok=True)
            shutil.copy2(s, d)

total_files = sum(len(f) for _, _, f in os.walk(MER))
print(f"\nmerged: {total_files} files -> {MER}")
print(f"collisions (kept first): {len(collisions)} {collisions[:8]}")
