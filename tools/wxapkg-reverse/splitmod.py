#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Split a compiled app-service bundle into per-module files by define("name",...)."""
import os
import re
import sys

def split(path, outdir):
    data = open(path, encoding="utf-8", errors="replace").read()
    # define("a/b.js", function(...){...}) at top level
    marks = [(m.start(), m.group(1)) for m in re.finditer(r'define\("([^"]+)"', data)]
    os.makedirs(outdir, exist_ok=True)
    print(f"{os.path.basename(path)}: {len(marks)} modules, {len(data):,} chars")
    for i, (pos, name) in enumerate(marks):
        end = marks[i + 1][0] if i + 1 < len(marks) else len(data)
        body = data[pos:end]
        safe = name.replace("/", "__").replace(".", "_")
        if not safe.endswith("_js"):
            safe += ".js"
        with open(os.path.join(outdir, f"{i:03d}_{safe}"), "w", encoding="utf-8") as f:
            f.write(body)
        print(f"  {i:3} {name:52} {len(body):>8,}")

if __name__ == "__main__":
    split(sys.argv[1], sys.argv[2])
