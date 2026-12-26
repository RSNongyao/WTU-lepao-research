#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""List Vue component methods (key:"name",value:function) and dump one by name."""
import re
import sys

def load(path):
    return open(path, encoding="utf-8", errors="replace").read().split("\n")

def main():
    path = sys.argv[1]
    lines = load(path)
    keys = []
    for i, l in enumerate(lines):
        for m in re.finditer(r'key:"([A-Za-z_$][A-Za-z0-9_$]*)",value:', l):
            keys.append((i, m.group(1)))
    if len(sys.argv) == 2:
        print(f"methods: {len(keys)}")
        for ln, name in keys:
            print(f"  {ln:5}  {name}")
        return
    want = sys.argv[2]
    span = int(sys.argv[3]) if len(sys.argv) > 3 else 40
    for idx, (ln, name) in enumerate(keys):
        if name != want:
            continue
        end = keys[idx + 1][0] if idx + 1 < len(keys) else min(len(lines), ln + span)
        end = min(end, ln + span)
        print(f"--- {name}  (lines {ln}..{end}) ---")
        for j in range(ln, end):
            print(f"{j:5} {lines[j]}")
        print()

if __name__ == "__main__":
    main()
