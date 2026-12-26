#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Locate Vue method bodies in minified source via brace matching, print reflowed."""
import re
import sys

sys.path.insert(0, "D:/path/to/wxapkg_out/tools")
from reflow import reflow


def find_end(src, start):
    """start points at 'function(' - return index just past the matching body brace."""
    i = src.index("(", start)
    depth = 0
    n = len(src)
    while i < n:
        c = src[i]
        if c in "\"'`":
            q = c
            i += 1
            while i < n:
                if src[i] == "\\":
                    i += 2
                    continue
                if src[i] == q:
                    i += 1
                    break
                i += 1
            continue
        if c == "(":
            depth += 1
        elif c == ")":
            depth -= 1
            if depth == 0:
                # body starts after ')'
                while i < n and src[i] in " \n\t":
                    i += 1
                if src[i] != "{":
                    return i + 1
                break
        i += 1
    depth = 0
    while i < n:
        c = src[i]
        if c in "\"'`":
            q = c
            i += 1
            while i < n:
                if src[i] == "\\":
                    i += 2
                    continue
                if src[i] == q:
                    i += 1
                    break
                i += 1
            continue
        if c == "{":
            depth += 1
        elif c == "}":
            depth -= 1
            if depth == 0:
                return i + 1
        i += 1
    return n


def methods(src):
    out = []
    for m in re.finditer(r'key:"([A-Za-z_$][A-Za-z0-9_$]*)",value:', src):
        seg = src[m.end():m.end() + 40]
        if "function" not in seg:
            continue
        fpos = src.index("function", m.end())
        end = find_end(src, fpos)
        out.append((m.group(1), m.end(), end))
    return out


def main():
    path = sys.argv[1]
    src = open(path, encoding="utf-8", errors="replace").read()
    ms = methods(src)
    if len(sys.argv) == 2:
        print(f"methods: {len(ms)}")
        for name, a, b in ms:
            print(f"  {name:34} {b-a:>6} chars")
        return
    want = sys.argv[2]
    for name, a, b in ms:
        if name != want:
            continue
        print(f"===== {name} =====")
        print(reflow(src[a:b]))
        print()


if __name__ == "__main__":
    main()
