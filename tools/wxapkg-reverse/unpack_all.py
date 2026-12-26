#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
unpack_all.py - decrypt + repair + unpack one WeChat mini-program.

Handles two anti-unpack patches found in this pack:
  A) a stray control byte (0x01) injected into a filename; declared length excludes it
  B) one junk byte prepended to every file payload; off/size include it
"""
import os
import shutil
import struct
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import wxtool  # noqa: E402

SRC = r"C:\path\to\wechat\applet\packages\<wxapkg-id>\17"
APPID = "<wxapkg-id>"
OUT = r"D:\path\to\wxapkg_out\<wxapkg-id>"
ENC, DEC = os.path.join(OUT, "plain", "enc"), os.path.join(OUT, "plain")
UNP, MER = os.path.join(OUT, "unpacked"), os.path.join(OUT, "src")
for d in (ENC, DEC, UNP, MER):
    os.makedirs(d, exist_ok=True)

TEXT_EXT = (".js", ".json", ".wxss", ".wxml", ".html", ".css", ".txt")
BIN_SIG = {".png": b"\x89PNG", ".jpg": b"\xff\xd8\xff", ".jpeg": b"\xff\xd8\xff",
           ".gif": b"GIF8", ".woff": b"wOFF", ".woff2": b"wOF2", ".bmp": b"BM"}


def _try_entry(data, pos, prev, fsize, strict):
    """Try to read one index entry starting at `pos` (+0..2 name-pad bytes)."""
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
        return name, off, size, end + 8, k, block
    return None


def parse(data):
    info1, index_len, body_len = struct.unpack(">III", data[1:13])
    count = struct.unpack(">I", data[14:18])[0]
    fsize, pos, prev = len(data), 18, None
    out, notes = [], []
    for i in range(count):
        hit, delta = None, 0
        for strict in (True, False):
            for d in range(9):                      # resync: junk may sit between entries
                cand = _try_entry(data, pos + d, prev, fsize, strict)
                if cand:
                    hit, delta = cand, d
                    break
            if hit:
                break
        if not hit:
            raise ValueError(f"unsolvable entry {i} at pos {pos}")
        name, off, size, npos, k, block = hit
        if k:
            notes.append((i, name, k))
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
    return max(votes, key=votes.get) if any(votes.values()) else 1, votes


def safe_rel(name, outdir):
    rel = name.replace("\\", "/").lstrip("/")
    rel = "".join(c for c in rel if c == "/" or (ord(c) >= 0x20 and c not in ':*?"<>|'))
    target = os.path.normpath(os.path.join(outdir, rel))
    if not (target == outdir or target.startswith(os.path.abspath(outdir) + os.sep)):
        return None
    return target


def pkg_stem(pkg):
    base = pkg[:-len(".wxapkg")] if pkg.endswith(".wxapkg") else pkg
    if base.strip("_").upper() == "APP":
        return "main"
    return base.strip("_") or "main"


report = []
pkgs = sorted(f for f in os.listdir(SRC) if f.endswith(".wxapkg"))
for pkg in pkgs:
    enc = os.path.join(ENC, pkg)
    if not os.path.exists(enc):
        shutil.copy2(os.path.join(SRC, pkg), enc)
    raw = open(enc, "rb").read()
    plain = wxtool.decrypt_v1mmwx(raw, APPID)
    open(os.path.join(DEC, pkg), "wb").write(plain)

    entries, hdr, idx_end, notes = parse(plain)
    shift, votes = guess_shift(plain, entries)
    stem = pkg_stem(pkg)
    outdir = os.path.join(UNP, stem)
    os.makedirs(outdir, exist_ok=True)

    n_ok = n_skip = 0
    for name, off, size in entries:
        if size < shift:
            n_skip += 1
            continue
        target = safe_rel(name, outdir)
        if not target:
            n_skip += 1
            continue
        os.makedirs(os.path.dirname(target) or outdir, exist_ok=True)
        with open(target, "wb") as f:
            f.write(plain[off + shift:off + size])
        n_ok += 1

    # integrity: every file must now look like what its extension claims
    bad = []
    for name, off, size in entries:
        ext = os.path.splitext(name.lower())[1]
        body = plain[off + shift:off + size]
        sig = BIN_SIG.get(ext)
        if sig and not body.startswith(sig[:4]):
            bad.append(name)
        if ext == ".json" and body[:1] not in (b"{", b"["):
            bad.append(name)
        if ext in TEXT_EXT and body[:200].count(b"\x00") > 2:
            bad.append(name)

    print(f"{pkg:24} plain={len(plain):>9,}B  files={n_ok}/{hdr[3]}  shift={shift} {votes}  "
          f"name_fixes={len(notes)}  corrupt={len(bad)}")
    for n in notes:
        if n[1].startswith("resync"):
            print(f"    index fix #{n[0]}: {n[1]}")
        else:
            print(f"    name fix #{n[0]}: {n[1]}  (padded name block, k={n[2]})")
    if bad:
        print("    corrupt:", bad[:6])
    report.append((stem, n_ok, hdr[3], len(bad)))

# merge, main first
coll = []
order = ["main"] + [pkg_stem(p) for p in pkgs if p != "__APP__.wxapkg"]
for stem in order:
    root = os.path.join(UNP, stem)
    if not os.path.isdir(root):
        continue
    for dp, _dn, fns in os.walk(root):
        for fn in fns:
            s = os.path.join(dp, fn)
            d = os.path.join(MER, os.path.relpath(s, root))
            if os.path.exists(d):
                coll.append(os.path.relpath(s, root))
                continue
            os.makedirs(os.path.dirname(d), exist_ok=True)
            shutil.copy2(s, d)

total = sum(len(f) for _, _, f in os.walk(MER))
size = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(MER) for f in fs)
print(f"\nmerged {total} files / {size:,} bytes -> {MER}")
print(f"collisions: {len(coll)}")
