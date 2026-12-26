#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Shared wxapkg index parser + extractor (no module-level side effects)."""
import os
import struct

BIN_SIG = {".png": b"\x89PNG", ".jpg": b"\xff\xd8\xff", ".jpeg": b"\xff\xd8\xff",
           ".gif": b"GIF8", ".woff": b"wOFF", ".woff2": b"wOF2", ".bmp": b"BM"}
TEXT_EXT = (".js", ".json", ".wxss", ".wxml", ".html", ".css", ".txt")


def _try_entry(data, pos, prev, fsize, strict):
    if pos + 4 > fsize:
        return None
    nl = struct.unpack(">I", data[pos:pos + 4])[0]
    if not (0 < nl <= 1024):
        return None
    for k in (0, 1, 2):
        end = pos + 4 + nl + k
        if end + 8 > fsize:
            continue
        block = data[pos + 4:end]
        if not block.startswith(b"/"):
            continue
        off, size = struct.unpack(">II", data[end:end + 8])
        if off < 18 or off + size > fsize + 64:
            continue
        if strict and prev is not None and off != prev:
            continue
        name = bytes(b for b in block if b >= 0x20).decode("utf-8", "replace")
        return name, off, size, end + 8, k
    return None


def parse(data):
    info1, index_len, body_len = struct.unpack(">III", data[1:13])
    count = struct.unpack(">I", data[14:18])[0]
    fsize, pos, prev = len(data), 18, None
    out, notes = [], []
    for i in range(count):
        hit, delta = None, 0
        for strict in (True, False):
            for d in range(9):
                cand = _try_entry(data, pos + d, prev, fsize, strict)
                if cand:
                    hit, delta = cand, d
                    break
            if hit:
                break
        if not hit:
            raise ValueError(f"unsolvable entry {i} at pos {pos}")
        name, off, size, npos, k = hit
        if k:
            notes.append((i, name, f"name padded +{k}B"))
        if delta:
            notes.append((i, f"resync +{delta}B before entry"))
        out.append((name, off, size))
        prev = off + size
        pos = npos
    return out, (info1, index_len, body_len, count), pos, notes


def guess_shift(data, entries):
    votes = {0: 0, 1: 0}
    for name, off, size in entries:
        ext = os.path.splitext(name.lower())[1]
        sig = BIN_SIG.get(ext)
        if sig:
            for s in (0, 1, 2):
                if data[off + s:off + s + len(sig)] == sig:
                    votes[s] = votes.get(s, 0) + 1
                    break
        elif ext == ".json":
            for s in (0, 1, 2):
                if data[off + s:off + s + 1] in (b"{", b"["):
                    votes[s] = votes.get(s, 0) + 1
                    break
    return (max(votes, key=votes.get) if any(votes.values()) else 0), votes


def safe_rel(name, outdir):
    rel = "".join(c for c in name.replace("\\", "/").lstrip("/")
                  if c == "/" or (ord(c) >= 0x20 and c not in ':*?"<>|'))
    target = os.path.normpath(os.path.join(outdir, rel))
    if not (target == os.path.abspath(outdir) or target.startswith(os.path.abspath(outdir) + os.sep)):
        return None
    return target


def extract(data, outdir, shift=0):
    entries, hdr, idx_end, notes = parse(data)
    shift = guess_shift(data, entries)[0] if shift is None else shift
    ok = skip = 0
    for name, off, size in entries:
        if size < shift:
            skip += 1
            continue
        target = safe_rel(name, outdir)
        if not target:
            skip += 1
            continue
        os.makedirs(os.path.dirname(target) or outdir, exist_ok=True)
        with open(target, "wb") as f:
            f.write(data[off + shift:off + size])
        ok += 1
    return ok, len(entries), notes, shift
