#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Find a substring across src, print per-file counts and short contexts."""
import os
import sys

SRC = r"D:\path\to\wxapkg_out\<wxapkg-id>\src"
needle = sys.argv[1]
w = int(sys.argv[2]) if len(sys.argv) > 2 else 300

for dp, _dn, fns in os.walk(SRC):
    for f in fns:
        if not f.endswith((".js", ".html")):
            continue
        p = os.path.join(dp, f)
        d = open(p, encoding="utf-8", errors="replace").read()
        c = d.count(needle)
        if not c:
            continue
        print(f"\n### {os.path.relpath(p, SRC)}  x{c}")
        start = 0
        for _ in range(min(c, 2)):
            i = d.find(needle, start)
            if i < 0:
                break
            a, b = max(0, i - w // 2), min(len(d), i + len(needle) + w // 2)
            print("   " + d[a:b].replace("\n", " "))
            start = i + 1
