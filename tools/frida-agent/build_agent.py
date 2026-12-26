#!/usr/bin/env python3
"""Build the Frida agent with a chosen capture mode.

Usage:
  python build_agent.py --mode observe|spoof [--out FILE]
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["observe", "spoof", "diag"], default="observe")
    ap.add_argument("--out", default=None)
    args = ap.parse_args()

    payload = (HERE / "payload.js").read_text(encoding="utf-8")
    if "__WTU_MODE__" not in payload:
        raise SystemExit("payload mode marker missing")
    payload = payload.replace("__WTU_MODE__", args.mode)
    template = (HERE / "agent_template.js").read_text(encoding="utf-8")
    if "__PAYLOAD_JSON__" not in template:
        raise SystemExit("agent payload marker missing")
    source = template.replace("__PAYLOAD_JSON__", json.dumps(payload, ensure_ascii=False))
    out = Path(args.out) if args.out else HERE.parent / "dist" / f"wtu_capture_hook_{args.mode}.js"
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = HERE / f"_generated_{args.mode}.js"
    tmp.write_text(source, encoding="utf-8")
    print(tmp)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
