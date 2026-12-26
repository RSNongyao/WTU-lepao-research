#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Robust wxapkg index parser.

Some packs insert a 0x01 marker byte inside the entry name block ("/\\x01static/...")
to desync naive parsers. We don't trust the declared name length blindly: files are
stored contiguously in the body, so off[i] == off[i-1] + size[i-1] is used as the
ground truth to pick the correct name width at every entry.
"""
import os
import struct


def parse_index(data):
    if data[:1] != b"\xbe":
        raise ValueError("not a wxapkg")
    info1, index_len, body_len = struct.unpack(">III", data[1:13])
    count = struct.unpack(">I", data[14:18])[0]
    fsize = len(data)
    pos = 18
    prev_end = None
    entries = []
    fixes = []

    for i in range(count):
        if pos + 4 > fsize:
            raise ValueError(f"index overran at entry {i}")
        nl = struct.unpack(">I", data[pos:pos + 4])[0]
        if not (0 < nl <= 512):
            raise ValueError(f"bad name length {nl} at entry {i} pos {pos}")

        chosen = None
        for k in (0, 1, 2):
            end = pos + 4 + nl + k
            if end + 8 > fsize:
                continue
            nb = data[pos + 4:end]
            off, size = struct.unpack(">II", data[end:end + 8])
            if off + size > fsize + 64:
                continue
            if i == 0:
                ok = off >= 18
            else:
                ok = (off == prev_end)
            if not ok:
                continue
            chosen = (nb, off, size, end, k)
            break

        if chosen is None:
            # last resort: trust k=0
            end = pos + 4 + nl
            nb = data[pos + 4:end]
            off, size = struct.unpack(">II", data[end:end + 8])
            chosen = (nb, off, size, end, -1)
            fixes.append((i, "fallback"))

        nb, off, size, end, k = chosen
        if k > 0:
            fixes.append((i, f"name block +{k} byte(s) [marker]"))

        name = nb.decode("utf-8", "replace")
        if len(name) > 1 and name[0] == "/" and ord(name[1]) < 0x20:
            # strip the injected control byte right after the leading slash
            name = "/" + name[2:]
            fixes.append((i, f"stripped control byte 0x{nb[1]:02x}"))

        entries.append((name, off, size))
        prev_end = off + size
        pos = end + 8

    return entries, (info1, index_len, body_len, count), pos, fixes


def extract(data, entries, outdir):
    outdir = os.path.abspath(outdir)
    written = 0
    bad = []
    for name, off, size in entries:
        rel = name.replace("\\", "/").lstrip("/")
        target = os.path.normpath(os.path.join(outdir, rel))
        if not (target == outdir or target.startswith(outdir + os.sep)):
            bad.append(("escape", name))
            continue
        if off + size > len(data):
            bad.append(("oob", name))
            continue
        os.makedirs(os.path.dirname(target), exist_ok=True)
        with open(target, "wb") as f:
            f.write(data[off:off + size])
        written += 1
    return written, bad
