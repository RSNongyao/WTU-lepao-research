#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Extract the lptiyu / 步道乐跑 API surface and the request-layer plumbing."""
import os
import re
from collections import Counter, defaultdict

SRC = r"D:\path\to\wxapkg_out\<wxapkg-id>\src"

files = []
for dp, _dn, fns in os.walk(SRC):
    for f in fns:
        if f.endswith((".js", ".html")):
            files.append(os.path.join(dp, f))

# api.php style routes
api_re = re.compile(rb"""(/v\d+/api\.php/[A-Za-z0-9_/\-]+)""")
# generic backend paths
gen_re = re.compile(rb"""["'](/[A-Za-z][A-Za-z0-9_]*(?:/[A-Za-z0-9_\-\.]+){1,4})["']""")

api = Counter()
gen = Counter()
where = defaultdict(set)
for p in files:
    data = open(p, "rb").read()
    rel = os.path.relpath(p, SRC)
    for m in api_re.finditer(data):
        s = m.group(1).decode("ascii", "ignore")
        api[s] += 1
        where[s].add(rel)
    for m in gen_re.finditer(data):
        s = m.group(1).decode("ascii", "ignore")
        if s.startswith(("/v3", "/v2", "/v1", "/api", "/app", "/bdlp")):
            gen[s] += 1

print(f"=== api.php routes: {len(api)} distinct ===")
mod = Counter()
for s, n in api.most_common():
    parts = s.split("/")
    module = parts[4] if len(parts) > 4 else "?"
    mod[module] += 1
    print(f"  {n:3}  {s}")

print(f"\n=== modules ===")
for m, n in mod.most_common():
    print(f"  {m:22} {n} endpoints")

print(f"\n=== other backend paths ({len(gen)}) ===")
for s, n in gen.most_common(40):
    print(f"  {n:3}  {s}")

print("\n=== which files hold the api.php routes ===")
for s in list(api)[:6]:
    print(f"  {s} -> {sorted(where[s])[:3]}")
