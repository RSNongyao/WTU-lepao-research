#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Print context windows around regex hits in a minified file."""
import re
import sys

def show(path, pattern, width=260, limit=12, label=""):
    data = open(path, encoding="utf-8", errors="replace").read()
    rx = re.compile(pattern)
    hits = list(rx.finditer(data))
    print(f"\n===== {label or pattern}  [{len(hits)} hits] in {path.split(chr(92))[-1]}")
    for i, m in enumerate(hits[:limit]):
        a = max(0, m.start() - width // 2)
        b = min(len(data), m.end() + width // 2)
        snippet = data[a:b].replace("\n", " ")
        print(f"  --#{i} @{m.start()}--")
        print("   " + snippet)
    if len(hits) > limit:
        print(f"  ... {len(hits)-limit} more")

if __name__ == "__main__":
    path = sys.argv[1]
    pat = sys.argv[2]
    w = int(sys.argv[3]) if len(sys.argv) > 3 else 260
    n = int(sys.argv[4]) if len(sys.argv) > 4 else 12
    show(path, pat, w, n, sys.argv[5] if len(sys.argv) > 5 else "")
