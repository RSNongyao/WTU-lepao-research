#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Rebuild the project tree from correctly-decrypted packages, then verify against
the earlier shift-repaired extraction, and print a structural summary."""
import hashlib
import os
import re
import shutil
import sys
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import wxtool
import wxparse

APPID = "<wxapkg-id>"
BASE = r"D:\path\to\wxapkg_out"
ENC = os.path.join(BASE, APPID, "plain", "enc")
NORM = os.path.join(BASE, APPID, "plain", "normalized")
SRC = os.path.join(BASE, APPID, "src")        # earlier extraction (shift-hack)
SRC2 = os.path.join(BASE, APPID, "src_clean")  # this run
for d in (NORM, SRC2):
    if os.path.isdir(d):
        shutil.rmtree(d)
    os.makedirs(d)

ENC_NAMES = {"__APP__.wxapkg": "main", "_pages_login_.wxapkg": "login", "_pages_run_.wxapkg": "run"}

tree = {}
for fn, tag in ENC_NAMES.items():
    raw = open(os.path.join(ENC, fn), "rb").read()
    plain = wxtool.decrypt_v1mmwx(raw, APPID)
    open(os.path.join(NORM, fn), "wb").write(plain)
    entries, hdr, idx_end, notes = wxparse.parse(plain)
    shift, votes = wxparse.guess_shift(plain, entries)
    ok, total, notes2, used = wxparse.extract(plain, SRC2, shift=0)
    print(f"{tag:5} {fn:22} plain={len(plain):>9,} entries={total:3} idx_end={idx_end:5} "
          f"shift_detected={shift}{votes} notes={len(notes)} extracted={ok}")
    if notes:
        print("      notes:", notes[:4])
    tree[tag] = (entries, hdr)

# ---- verify against the earlier extraction
def digest(root):
    out = {}
    for dp, _dn, fns in os.walk(root):
        for f in fns:
            p = os.path.join(dp, f)
            out[os.path.relpath(p, root).replace("\\", "/")] = hashlib.sha256(open(p, "rb").read()).hexdigest()
    return out

a, b = digest(SRC), digest(SRC2)
only_a = sorted(set(a) - set(b))
only_b = sorted(set(b) - set(a))
diff = sorted(k for k in set(a) & set(b) if a[k] != b[k])
print(f"\nold tree: {len(a)} files | clean tree: {len(b)} files")
print(f"only in old: {len(only_a)} {only_a[:5]}")
print(f"only in clean: {len(only_b)} {only_b[:5]}")
print(f"content differs: {len(diff)} {diff[:5]}")

# ---- structural summary
files = sorted(b)
by_dir = Counter(os.path.dirname(f).split("/")[0] if "/" in f else "(root)" for f in files)
print("\n--- top-level layout ---")
for d, n in by_dir.most_common(12):
    print(f"  {d:28} {n:4} files")
print("\n--- root files ---")
for f in files:
    if "/" not in f:
        print(f"  {f:34} {os.path.getsize(os.path.join(SRC2, f)):>9,} B")

# pages from app-config.json
import json
cfg_path = os.path.join(SRC2, "app-config.json")
if os.path.exists(cfg_path):
    cfg = json.load(open(cfg_path, encoding="utf-8"))
    pages = cfg.get("pages", [])
    subs = cfg.get("subPackages") or cfg.get("subpackages") or []
    print(f"\n--- app-config ---")
    print(f"  pages: {len(pages)}   subPackages: {len(subs)}")
    print("  roots:", [s.get("root") for s in subs])
    print("  first pages:", pages[:8])
    w = cfg.get("window") or {}
    print("  window:", {k: w.get(k) for k in ("navigationBarTitleText", "navigationBarBackgroundColor")})

# hosts
host_re = re.compile(rb"https?://([A-Za-z0-9._\-]+)")
hosts = Counter()
for f in files:
    if f.lower().endswith((".js", ".html", ".json", ".wxml")):
        try:
            data = open(os.path.join(SRC2, f), "rb").read()
        except OSError:
            continue
        for m in host_re.finditer(data):
            hosts[m.group(1).decode("ascii", "ignore").lower()] += 1
print("\n--- hosts referenced (top 15) ---")
for h, n in hosts.most_common(15):
    print(f"  {h:46} {n:5}")
