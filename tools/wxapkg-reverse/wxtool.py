#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
wxtool.py - WeChat mini-program package (wxapkg) decrypt + unpack, no third-party deps.

  python wxtool.py selftest
  python wxtool.py decrypt <appid> <in.wxapkg> <out.wxapkg>
  python wxtool.py unpack  <in.wxapkg> <outdir>
"""
import os
import struct
import sys

# ----------------------------------------------------------------------------
# Minimal AES (decrypt-only) in pure Python. Validated by `selftest`.
# ----------------------------------------------------------------------------

def _gmul(a, b):
    p = 0
    for _ in range(8):
        if b & 1:
            p ^= a
        hi = a & 0x80
        a = (a << 1) & 0xFF
        if hi:
            a ^= 0x1B
        b >>= 1
    return p


def _build_sboxes():
    sbox = [0] * 256
    p = q = 1
    while True:
        p = (p ^ (p << 1) ^ (0x1B if p & 0x80 else 0)) & 0xFF
        q ^= q << 1
        q ^= q << 2
        q ^= q << 4
        q &= 0xFF
        if q & 0x80:
            q ^= 0x09
        rot = lambda x, n: ((x << n) | (x >> (8 - n))) & 0xFF
        sbox[p] = (q ^ rot(q, 1) ^ rot(q, 2) ^ rot(q, 3) ^ rot(q, 4) ^ 0x63) & 0xFF
        if p == 1:
            break
    sbox[0] = 0x63
    inv = [0] * 256
    for i, v in enumerate(sbox):
        inv[v] = i
    return sbox, inv


SBOX, INV_SBOX = _build_sboxes()
RCON = [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1B, 0x36]


def _expand_key(key):
    nk = len(key) // 4
    nr = nk + 6
    w = [list(key[i * 4:i * 4 + 4]) for i in range(nk)]
    for i in range(nk, 4 * (nr + 1)):
        t = list(w[i - 1])
        if i % nk == 0:
            t = t[1:] + t[:1]
            t = [SBOX[b] for b in t]
            t[0] ^= RCON[i // nk - 1]
        elif nk > 6 and i % nk == 4:
            t = [SBOX[b] for b in t]
        w.append([w[i - nk][j] ^ t[j] for j in range(4)])
    return w, nr


def _inv_shift_rows(s):
    # s[col][row]; row r rotated right by r
    return [[s[(c - r) % 4][r] for r in range(4)] for c in range(4)]


def _inv_mix_columns(s):
    out = []
    for c in s:
        a0, a1, a2, a3 = c
        out.append([
            _gmul(a0, 14) ^ _gmul(a1, 11) ^ _gmul(a2, 13) ^ _gmul(a3, 9),
            _gmul(a0, 9) ^ _gmul(a1, 14) ^ _gmul(a2, 11) ^ _gmul(a3, 13),
            _gmul(a0, 13) ^ _gmul(a1, 9) ^ _gmul(a2, 14) ^ _gmul(a3, 11),
            _gmul(a0, 11) ^ _gmul(a1, 13) ^ _gmul(a2, 9) ^ _gmul(a3, 14),
        ])
    return out


def _decrypt_block(block, w, nr):
    s = [list(block[c * 4:c * 4 + 4]) for c in range(4)]
    s = [[s[c][r] ^ w[nr * 4 + c][r] for r in range(4)] for c in range(4)]
    for rnd in range(nr - 1, 0, -1):
        s = _inv_shift_rows(s)
        s = [[INV_SBOX[b] for b in col] for col in s]
        s = [[s[c][r] ^ w[rnd * 4 + c][r] for r in range(4)] for c in range(4)]
        s = _inv_mix_columns(s)
    s = _inv_shift_rows(s)
    s = [[INV_SBOX[b] for b in col] for col in s]
    s = [[s[c][r] ^ w[c][r] for r in range(4)] for c in range(4)]
    return bytes(b for col in s for b in col)


def aes_cbc_decrypt(key, iv, data):
    w, nr = _expand_key(key)
    out = bytearray()
    prev = iv
    for i in range(0, len(data) - len(data) % 16, 16):
        blk = data[i:i + 16]
        dec = _decrypt_block(blk, w, nr)
        out += bytes(a ^ b for a, b in zip(dec, prev))
        prev = blk
    return bytes(out)


def selftest():
    # FIPS-197 C.3 (AES-256)
    key = bytes(range(32))
    pt = bytes.fromhex("00112233445566778899aabbccddeeff")
    ct = bytes.fromhex("8ea2b7ca516745bfeafc49904b496089")
    got = aes_cbc_decrypt(key, b"\x00" * 16, ct)
    assert got == pt, f"AES-256 selftest FAILED: {got.hex()}"
    # FIPS-197 C.1 (AES-128)
    key = bytes(range(16))
    ct = bytes.fromhex("69c4e0d86a7b0430d8cdb78070b4c55a")
    got = aes_cbc_decrypt(key, b"\x00" * 16, ct)
    assert got == pt, f"AES-128 selftest FAILED: {got.hex()}"
    print("AES selftest OK (AES-128 + AES-256 match FIPS-197)")


# ----------------------------------------------------------------------------
# V1MMWX wrapper (PC WeChat only)
# ----------------------------------------------------------------------------

def _pbkdf2_sha1(password, salt, iterations, dklen):
    import hashlib
    return hashlib.pbkdf2_hmac("sha1", password, salt, iterations, dklen)


def _looks_like_wxapkg(d):
    """Cheap strict structural check: header sane + entries walk contiguously."""
    try:
        if len(d) < 20 or d[:1] != b"\xbe":
            return False
        _i1, _il, _bl = struct.unpack(">III", d[1:13])
        count = struct.unpack(">I", d[14:18])[0]
        if not (0 < count <= 200000):
            return False
        pos, prev = 18, None
        for _ in range(count):
            nl = struct.unpack(">I", d[pos:pos + 4])[0]
            if not (0 < nl <= 1024):
                return False
            end = pos + 4 + nl
            if d[pos + 4:pos + 4 + 1] != b"/":
                return False
            off, size = struct.unpack(">II", d[end:end + 8])
            if off < 18 or off + size > len(d) + 1:
                return False
            if prev is not None and off != prev:
                return False
            prev = off + size
            pos = end + 8
        return abs(prev - len(d)) <= 8
    except Exception:
        return False


def decrypt_v1mmwx(data, appid):
    """Return plain wxapkg bytes, or raise ValueError.

    V1MMWX layout: 'V1MMWX' + AES-256-CBC(first 1024 B) + XOR(rest, key = appid[-2]).
    The 1024-byte AES block carries ONE pad byte at offset 1023 that is not part of
    the real package; keeping it shifts the whole body by 1 and corrupts the index.
    """
    if data[:6] != b"V1MMWX":
        return data  # already plain
    body = data[6:]
    iv = b"the iv: 16 bytes"
    xor = ord(appid[-2]) if len(appid) > 1 else 0x66
    tail = bytes(b ^ xor for b in body[1024:])
    for klen in (32, 16):
        key = _pbkdf2_sha1(appid.encode(), b"saltiest", 1000, klen)
        head = aes_cbc_decrypt(key, iv, body[:1024])
        if head[:1] != b"\xbe":
            continue
        for cand in (head[:1023] + tail, head + tail):   # drop pad first, then fallback
            if _looks_like_wxapkg(cand):
                return cand
        return head[:1023] + tail
    raise ValueError("decrypt failed: wrong AppID, or unsupported variant")


# ----------------------------------------------------------------------------
# wxapkg container
# ----------------------------------------------------------------------------

def unpack_wxapkg(data, outdir):
    if data[:1] != b"\xbe":
        raise ValueError("not a wxapkg (first byte != 0xBE)")
    if len(data) < 18:
        raise ValueError("truncated header")
    _info1, index_len, body_len = struct.unpack(">III", data[1:13])
    file_count = struct.unpack(">I", data[14:18])[0]
    if file_count > 200000:
        raise ValueError(f"insane file count {file_count}")

    entries = []
    pos = 18
    for _ in range(file_count):
        if pos + 4 > len(data):
            raise ValueError("truncated index")
        name_len = struct.unpack(">I", data[pos:pos + 4])[0]
        pos += 4
        name = data[pos:pos + name_len].decode("utf-8", "replace")
        pos += name_len
        off, size = struct.unpack(">II", data[pos:pos + 8])
        pos += 8
        entries.append((name, off, size))

    written = 0
    skipped = []
    for name, off, size in entries:
        if off + size > len(data) or size > len(data):
            # some builds store offsets relative to the body
            alt = 18 + index_len + off
            if alt + size <= len(data):
                off = alt
            else:
                skipped.append(name)
                continue
        rel = name.replace("\\", "/").lstrip("/")
        # never escape outdir
        target = os.path.normpath(os.path.join(outdir, rel))
        if not target.startswith(os.path.normpath(outdir) + os.sep) and target != os.path.normpath(outdir):
            skipped.append(name)
            continue
        os.makedirs(os.path.dirname(target) or outdir, exist_ok=True)
        with open(target, "wb") as f:
            f.write(data[off:off + size])
        written += 1
    return written, file_count, skipped


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    cmd = argv[1]
    if cmd == "selftest":
        selftest()
        return 0
    if cmd == "decrypt":
        appid, src, dst = argv[2], argv[3], argv[4]
        raw = open(src, "rb").read()
        out = decrypt_v1mmwx(raw, appid)
        open(dst, "wb").write(out)
        print(f"{os.path.basename(src)}: {len(raw):,} -> {len(out):,} bytes, "
              f"magic={out[:1].hex().upper()}")
        return 0
    if cmd == "unpack":
        src, outdir = argv[2], argv[3]
        raw = open(src, "rb").read()
        n, total, skipped = unpack_wxapkg(raw, outdir)
        print(f"{os.path.basename(src)}: {n}/{total} files -> {outdir}")
        if skipped:
            print(f"  skipped {len(skipped)}: {skipped[:5]}")
        return 0
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv))
