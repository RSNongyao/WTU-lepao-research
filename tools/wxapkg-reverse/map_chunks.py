#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Map compiled chunks to page routes, and give a first-pass census of network calls."""
import json
import os
import re
import sys
from collections import Counter, defaultdict

SRC = r"D:\path\to\wxapkg_out\<wxapkg-id>\src"
cfg = json.load(open(os.path.join(SRC, "app-config.json"), encoding="utf-8"))
pages = cfg.get("pages", [])

files = []
for dp, _dn, fns in os.walk(SRC):
    for f in fns:
        if f.endswith(".js"):
            files.append(os.path.join(dp, f))

print(f"js files: {len(files)}")

# which route does each chunk mention?
print("\n=== chunk -> routes mentioned ===")
for p in sorted(files):
    rel = os.path.relpath(p, SRC)
    if not re.match(r"chunk_\d+\.appservice\.js$", rel):
        continue
    txt = open(p, encoding="utf-8", errors="replace").read()
    hits = [pg for pg in pages if pg in txt]
    # also catch "pages_run/runing" style without full path
    print(f"{rel:26} {len(txt):>7}B  routes={len(hits)}  {hits[:4]}")
