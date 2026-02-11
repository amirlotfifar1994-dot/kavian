#!/usr/bin/env python3
"""
Verify CSP inline-script hashes match actual inline scripts per HTML page.
- Finds <meta http-equiv="Content-Security-Policy" ...>
- Extracts script-src hashes
- Hashes each inline <script>...</script> (no src) and checks it's present
"""
from __future__ import annotations
import os, re, hashlib, base64

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

CSP_META = re.compile(r'<meta[^>]+http-equiv=["\']Content-Security-Policy["\'][^>]*>', re.IGNORECASE)
CONTENT = re.compile(r'content=(["\'])(.*?)\1', re.IGNORECASE | re.DOTALL)
INLINE_SCRIPTS = re.compile(r'<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)</script>', re.IGNORECASE)

def sha256_b64(s: str) -> str:
    return base64.b64encode(hashlib.sha256(s.encode("utf-8")).digest()).decode("ascii")

def main() -> int:
    mismatches = []
    checked = 0

    for dp, _, fnames in os.walk(ROOT):
        for fn in fnames:
            if not fn.lower().endswith(".html"):
                continue
            fp = os.path.join(dp, fn)
            with open(fp, "r", encoding="utf-8") as f:
                html = f.read()

            m = CSP_META.search(html)
            if not m:
                continue
            cm = CONTENT.search(m.group(0))
            if not cm:
                continue
            csp = cm.group(2)
            checked += 1

            # parse hashes from script-src
            ss = re.search(r"script-src\s+([^;]+)", csp)
            if not ss:
                continue
            tokens = ss.group(1).split()
            allowed_hashes = set([t.strip() for t in tokens if t.strip().startswith("'sha256-")])

            scripts = [s for s in INLINE_SCRIPTS.findall(html) if s.strip() != ""]
            for s in scripts:
                h = "'sha256-" + sha256_b64(s) + "'"
                if h not in allowed_hashes:
                    mismatches.append((os.path.relpath(fp, ROOT), h))

    if mismatches:
        print("CSP HASH MISMATCHES:", len(mismatches))
        for page, h in mismatches[:200]:
            print("-", page, "missing", h)
        return 1
    print(f"OK: CSP hashes match inline scripts on {checked} pages.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
