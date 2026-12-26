#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Very light JS re-flow: insert newlines at statement boundaries, skipping
strings / template literals / regex literals. Not a real parser - for reading only."""
import sys

PREV_REGEX = set("(,=:[!&|?{};+-*%~^<>\n")


def reflow(src):
    out = []
    i, n = 0, len(src)
    depth = 0
    prev_sig = "\n"
    while i < n:
        c = src[i]
        if c in "\"'":
            q = c
            out.append(c)
            i += 1
            while i < n:
                ch = src[i]
                out.append(ch)
                if ch == "\\":
                    if i + 1 < n:
                        out.append(src[i + 1])
                        i += 2
                        continue
                elif ch == q:
                    i += 1
                    break
                i += 1
            prev_sig = q
            continue
        if c == "`":
            out.append(c)
            i += 1
            while i < n:
                ch = src[i]
                out.append(ch)
                if ch == "\\":
                    if i + 1 < n:
                        out.append(src[i + 1])
                        i += 2
                        continue
                elif ch == "`":
                    i += 1
                    break
                i += 1
            prev_sig = "`"
            continue
        if c == "/" and prev_sig in PREV_REGEX:
            # regex literal
            out.append(c)
            i += 1
            in_class = False
            while i < n:
                ch = src[i]
                out.append(ch)
                if ch == "\\":
                    if i + 1 < n:
                        out.append(src[i + 1])
                        i += 2
                        continue
                elif ch == "[":
                    in_class = True
                elif ch == "]":
                    in_class = False
                elif ch == "/" and not in_class:
                    i += 1
                    break
                elif ch == "\n":
                    break
                i += 1
            prev_sig = "/"
            continue
        out.append(c)
        if c in "({[":
            depth += 1
        elif c in ")}]":
            depth -= 1
        if c == ";":
            out.append("\n")
        elif c == "{":
            out.append("\n")
        elif c == "}":
            out.append("\n")
        if not c.isspace():
            prev_sig = c
        i += 1
    text = "".join(out)
    lines = [ln.rstrip() for ln in text.split("\n")]
    return "\n".join(ln for ln in lines if ln.strip())


if __name__ == "__main__":
    src = open(sys.argv[1], encoding="utf-8", errors="replace").read()
    dst = sys.argv[2]
    out = reflow(src)
    open(dst, "w", encoding="utf-8").write(out)
    print(f"{sys.argv[1].split(chr(92))[-1]}: {len(src):,} chars -> {out.count(chr(10))+1:,} lines -> {dst}")
