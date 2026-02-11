# Codex (Kavico Site)

## Quick start (local)
```bash
python -m http.server 8080
```
Open:
- http://localhost:8080/

> If you're running under XAMPP in a subfolder (e.g. http://localhost/kavico/),
> this project uses per-page `data-root` + relative internal links, so navigation,
> i18n, and service worker paths still work.

## QA checks
```bash
python devtools/check_local_links.py
python devtools/check_csp_hashes.py
```

## Release
- Update `VERSION` (SemVer) and `CHANGELOG.md`
- Ensure `releases/` keeps at most 3 previous zips
