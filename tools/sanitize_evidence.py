#!/usr/bin/env python3
"""Sanitize raw Frida/MMKV evidence NDJSON before publishing.

Input is the local evidence.ndjson recovered from the test device. Output uses
stable pseudonyms so repeated device/record references can still be correlated
inside the published samples. No network or account credentials are retained.

Usage:
  python sanitize_evidence.py INPUT.ndjson OUTPUT.ndjson
"""
from __future__ import annotations

import argparse
import hashlib
import hmac
import json
import os
import re
from pathlib import Path

SECRET_VALUES = {
    "token": "<redacted-token>",
    "sign": "<redacted-signature>",
    "card_id": "<redacted-card-id>",
    "student_num": "<redacted-student-number>",
    "uid": "<redacted-account>",
    "mobileDeviceId": "<redacted-device-uuid>",
    "mobileModel": "<redacted-device-model>",
    "mobileOsVersion": "<redacted-os-version>",
    "nonce": "<redacted-nonce>",
    "school_id": "<redacted-institution-id>",
    "school_name": "<redacted-institution>",
    "term_id": "<redacted-term-id>",
    "class_id": "<redacted-class-id>",
    "course_id": "<redacted-course-id>",
    "pass_tit": "<redacted-institution>",
    "pass_intro": "<redacted-institution-text>",
    "pass_tips": "<redacted-institution-text>",
    "complain_reason": "<redacted-free-text>",
    "run_zone_name": "<redacted-institution-zone>",
}
COORDINATE_KEYS = {"latitude", "longitude", "longtitude", "lat", "lon", "lng", "accuracy"}
ARTIFACT_KEYS = {"file", "record_file", "record_img", "file_img", "face_img", "record_str"}
RECORD_ID_KEYS = {"id", "record_id", "run_id", "log_id"}
# These values are intentionally machine-readable JSON strings inside an event.
JSON_STRING_KEYS = {"log_data", "step_info", "run_check_res", "raw", "raw_after"}


def alias(prefix: str, value) -> str:
    # The published samples were generated with a private random SANITIZE_KEY
    # that is not committed. Without that key, low-entropy numeric record IDs
    # cannot be recovered by brute-forcing a public hash.
    key = os.environ.get("SANITIZE_KEY", "local-research-default-key").encode("utf-8")
    raw = (prefix + ":" + str(value)).encode("utf-8")
    return prefix + "-" + hmac.new(key, raw, hashlib.sha256).hexdigest()[:10]


def clean_json_string(text: str):
    try:
        parsed = json.loads(text)
    except Exception:
        return "<unparseable-json-redacted>"
    return json.dumps(clean(parsed), ensure_ascii=False, separators=(",", ":"))


def clean_scalar(key: str, value):
    if not isinstance(value, str) or not value:
        return value
    low_key = key.lower()
    # Cloud temporary credentials or signed URL parameters, regardless of the
    # surrounding field name.
    low = value.lower()
    if any(x in low for x in ("ossaccesskeyid=", "signature=", "x-oss-security-token=", "accesskeyid=", "security-token=")):
        return "<redacted-signed-url-or-cloud-credential>"
    if any(x in low_key for x in ("accesskey", "secretkey", "securitytoken", "security_token", "x-oss-security-token")):
        return "<redacted-cloud-credential>"
    value = re.sub(r"LTAI[A-Za-z0-9]{8,}", "<redacted-cloud-key-id>", value)
    # Institution names in campus-specific rule/tips fields.
    value = re.sub(r"[\u4e00-\u9fa5]{2,20}(?:大学|学院)(?:[（(][\u4e00-\u9fa5]{1,16}[）)])?", "<redacted-institution>", value)
    return value


def clean(value):
    if isinstance(value, list):
        return [clean(v) for v in value]
    if not isinstance(value, dict):
        return value
    out = {}
    for key, val in value.items():
        if key in SECRET_VALUES:
            out[key] = SECRET_VALUES[key]
        elif key in COORDINATE_KEYS:
            out[key] = "<redacted-coordinate>"
        elif key == "device_index_code":
            out[key] = alias("dev", val)
        elif key in RECORD_ID_KEYS and val not in (None, ""):
            out[key] = alias("rec", val)
        elif key in ARTIFACT_KEYS:
            out[key] = "" if val in ("", None) else "<redacted-artifact-path>"
        elif key in JSON_STRING_KEYS and isinstance(val, str):
            out[key] = clean_json_string(val)
        elif key in ("realClocksIds", "clock_id"):
            out[key] = "<redacted-clock-ids>"
        else:
            cleaned = clean(val)
            out[key] = clean_scalar(key, cleaned) if isinstance(cleaned, str) else cleaned
    return out


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("input", type=Path)
    ap.add_argument("output", type=Path)
    args = ap.parse_args()
    lines = []
    for line in args.input.read_text(encoding="utf-8").splitlines():
        if line.strip():
            obj = json.loads(line)
            lines.append(json.dumps(clean(obj), ensure_ascii=False, separators=(",", ":")))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"sanitized {len(lines)} events -> {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
