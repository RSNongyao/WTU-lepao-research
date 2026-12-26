#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Orientation: page table, chunk identification, request-site census."""
import json
import os
import re
import sys
from collections import Counter, defaultdict

SRC = r"D:\path\to\wxapkg_out\<wxapkg-id>\src"

cfg = json.load(open(os.path.join(SRC, "app-config.json"), encoding="utf-8"))
print("=== app-config keys ===")
print(sorted(cfg.keys()))
pages = cfg.get("pages", [])
print(f"\npages: {len(pages)}")
for p in pages:
    print("   ", p)

print("\n=== subPackages ===")
for s in cfg.get("subPackages", []):
    print(f"  root={s.get('root'):16} pages={len(s.get('pages', []))}")
    for p in s.get("pages", []):
        print("      ", p)

for k in ("entryPagePath", "globalStyle", "tabBar", "window", "networkTimeout"):
    if k in cfg:
        v = cfg[k]
        s = json.dumps(v, ensure_ascii=False)
        print(f"\n{k}: {s[:400]}")
