#!/usr/bin/env python3
"""
Check local href/src references inside HTML files.
- Ignores external URLs (http(s), //, mailto, tel, data, #)
- Validates that referenced files exist (or directory links resolve to index.html)
"""
from __future__ import annotations
import os, re
from urllib.parse import urlparse

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

HTML_ATTR = re.compile(r'\b(?:href|src)=["\']([^"\']+)["\']', re.IGNORECASE)

def is_external(u: str) -> bool:
    u = (u or "").strip()
    if not u: return True
    if u.startswith("#"): return True
    if u.startswith("mailto:") or u.startswith("tel:") or u.startswith("javascript:"): return True
    if u.startswith("data:"): return True
    if re.match(r'^(https?:)?//', u, re.IGNORECASE): return True
    return False

def resolve_target(html_path: str, href: str) -> str:
    p = urlparse(href)
    path = p.path
    base = os.path.dirname(html_path)
    # treat absolute as site-root relative (shouldn't happen now, but keep safe)
    if path.startswith("/"):
        path = path.lstrip("/")
        base = ROOT
    return os.path.normpath(os.path.join(base, path))

def exists_target(path: str) -> bool:
    if os.path.isdir(path):
        return os.path.exists(os.path.join(path, "index.html"))
    ext = os.path.splitext(path)[1]
    if not ext and os.path.isdir(path):
        return os.path.exists(os.path.join(path, "index.html"))
    return os.path.exists(path)

def main() -> int:
    broken = []
    for dp, _, fnames in os.walk(ROOT):
        for fn in fnames:
            if not fn.lower().endswith(".html"): 
                continue
            fp = os.path.join(dp, fn)
            with open(fp, "r", encoding="utf-8") as f:
                html = f.read()
            for u in HTML_ATTR.findall(html):
                if is_external(u):
                    continue
                t = resolve_target(fp, u)
                if not exists_target(t):
                    broken.append((os.path.relpath(fp, ROOT), u, os.path.relpath(t, ROOT)))
    if broken:
        print("BROKEN LINKS:", len(broken))
        for page, u, tgt in broken[:200]:
            print("-", page, "->", u, "(resolved:", tgt, ")")
        return 1
    print("OK: no broken local href/src references found.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
