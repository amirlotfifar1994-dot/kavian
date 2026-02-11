## v22 (2026-02-03)
- Fix: unify all asset version params to `v=239` (HTML/CSS/JS) to avoid cache mixing.
- Fix: `assets/js/app.min.js` loader now loads modules with `v=239`.
- Fix: shop data fetch updated to `shop-products.v121.json?v=239`.
- Fix: removed all inline `onclick` attributes (CSP-safe), including offline page retry.
- Fix: removed `-moz-osx-font-smoothing` and `text-size-adjust` declarations to reduce cross-browser console noise.
- Note: service worker cache name is `kavico-v239`.

## v13 (2026-02-02)
- Refactor: split `assets/js/app.min.js` into a tiny loader (~2KB) + 4 modules:
  - `assets/js/app.core.js` (root helpers, nav link normalization, bg lazy, zoom fix, header hide, SEO canonical/og:url, shop nav injection)
  - `assets/js/app.state.js` (theme/lang + i18n state + cross-tab sync + theme-variant image sync)
  - `assets/js/app.ui.js` (slider-track drag/RTL nav + ceramic autoscroll + image lazy + desktop dropdown + portfolio/FAQ tools)
  - `assets/js/app.sw.js` (service worker registration + cache reset)
- Cleanup: removed duplicate "reset caches" logic from the old monolith (now only in app.sw.js).
- Cache: bump asset cache-buster to v=228 and Service Worker cache to kavico-v228.
- Version: updated `VERSION` file to 228.

## v12 (2026-02-02)
- Fix: unify internal cache-busters. Updated leftover `?v=222` references (SW registration + shop product JSON) to `?v=227`.
- Cache: bump asset cache-buster to v=227 and Service Worker cache to kavico-v227.
- Version: updated `VERSION` file to 227 to match deployed assets.

## v11 (2026-02-02)
- Fonts: switched Vazirmatn loading from Google Fonts to jsDelivr (variable + static fallbacks) for better reachability and fewer blocked requests.
- CSP: updated style-src/font-src allowlist accordingly (removed fonts.gstatic.com, added cdn.jsdelivr.net).
- Cache: bump asset cache-buster to v=226 and Service Worker cache to kavico-v227.

## v224
- Mobile nav: replace nav-mobile-fix v2–v5 with single-state nav-mobile-fix.v6 (legacy listener neutralization).
- Mobile nav: align menu breakpoint to 900px (CSS override) to match overlay behavior.
- Devtools: add CSS audit notes + optional design-tokens_v3 draft.

## v208
- Mobile nav dropdown fix for touch (details/summary) + prevent clipping inside mobile panel.
- Shop hero carousel light theme corrections (content overlay, thumbnails).
- Shop toolbar input surfaces unified across themes.
- Product ultra-small responsive tweaks.
- Version bump & cache bust: v=208, SW kavico-v208.
## 1.8.15
## 1.8.16
### Added
Added missing translation keys for three blog article titles used as `data-i18n-alt` attributes. This resolves translation errors and ensures the logo’s alt text translates correctly when switching languages.

### Changed
Unified blog article header logo attributes: the logo’s alt text now uses the `t163` translation key (brand name) rather than a hard‑coded article title. This normalizes branding and improves accessibility.

### Version
Bumped project version to 1.8.16.
- Fix: Prevent duplicate init / timers / listeners in Latest Articles carousel on re-render (e.g., language change).
- Fix: Align shop-products JSON cache-busting query with site version (v=196).
- Cleanup: Remove stray app.features.js.bak from production bundle.
- Cache: bump to v=196 and SW cache kavico-v196.

## 1.8.14
- Cleanup: Removed redundant/legacy pre-render block for "Latest Articles" in app.features.js to prevent double render and duplicate init.
- Cache: bump to v=195 and SW cache kavico-v195.

## 1.8.13
- Fix (critical): Service Worker caching no longer ignores query strings for JS/CSS/JSON, so cache-busting via ?v=… works reliably.
- Cache: bump to v=194 and SW cache kavico-v194.
- Note: If a user still sees old issues, open the site once with ?reset (or ?clearcache) to unregister SW + clear caches, then reload.

## 1.8.12
- Fix: Quick coatings compare features table rendering (tableWrap bug).
- Fix: Shop hero carousel pro script syntax (class closure) and ensured it initializes.
- Fix: Latest articles carousel robustness; retry until articles-data is available; re-render on language change.
## 1.8.11
- Fix: coatings compare dynamic texts update on language change (kavico:langchange).
- Fix: service related articles load articles dataset on service pages.
- Cache: bump to v=193 and SW cache kavico-v193.

## 1.8.8 — 2026-01-30
- افزودن اسلایدر حرفه‌ای فروشگاه (shop-hero-carousel-pro) و جایگزینی اسلایدر قبلی
- رفع Memory Leak در event listenerها و بهبود i18n/ARIA برای اسلایدر جدید
- بروزرسانی cache-busting به v=189 و Service Worker به kavico-v189



## 1.8.7 (2026-01-30)
- رفع کامل بخش «مقالات اخیر»: تبدیل به اسلایدر واقعی + نمایش ۶ مقاله + کنترل‌های Prev/Next/Dots + Swipe + Autoplay.
- تکمیل دو‌زبانه برای بخش‌های «شروع سریع» و «مقایسه سریع پوشش‌ها» (متن‌ها + aria/alt).
- بازطراحی حرفه‌ای اسلایدر فروشگاه: دکمه‌های ناوبری، نقاط، نوار پیشرفت، کیبورد و Swipe.
- بهینه‌سازی اندازه و جایگذاری اسلایدر Before/After در ویندوز برای هم‌تراز شدن با گرید متن.
- بروزرسانی نسخه فایل‌ها به v=189 و Service Worker به kavico-v188.
## 1.8.6 (2026-01-30)
- بهبود انیمیشن‌های «شروع سریع» و «مقایسه سریع پوشش‌ها» (Animation + Reveal + Hover)
- رفع تداخل هیرو با منو در ویندوز با همگام‌سازی ارتفاع هدر (Header height sync)
## 1.8.4
- Fix CSP to allow Google Fonts (fonts.googleapis.com) and correct inline script hash.
- Remove hero CTA “درخواست مشاوره و قیمت” from home hero.
- Bump cache-bust to v=185 and Service Worker cache to kavico-v184.

# Changelog

## 1.8.2 (2026-01-30)
- JS core utilities: debounce, normalize, toast, fetchJSON timeout.
- Improved error handling for PDF print and product data fetch.
- Reduced potential event-listener leaks in hero media carousel.
- Accessibility improvements for shop hero carousel dots (ARIA + keyboard).
- Stabilized theme init body sync.

## [1.8.0] - 2026-01-30
### Added
- Global theme upgrade layer: `assets/css/enhancements.v2.css` (design tokens + utilities) enabled site-wide via `data-enh="v2"`.
- JSON-LD (Schema.org) for Shop index, Cart, Checkout, and Offline pages (CSP-hash safe).

### Changed
- Unified all cache-bust asset references across all HTML pages to `?v=212`.
- Service Worker cache version bumped to `kavico-v180` and precache list updated.

### Fixed
- Shop: `og:url` and `twitter:url` now match each page canonical URL (was incorrectly set to site root).
- Offline: now loads `fonts-online.css` for consistent typography.
- CSP: updated per-page script hashes after JSON-LD injection (95/95 pages pass).

### Removed
- Removed deprecated `assets/css/enhancements.v1.css` (replaced by v2).

## [1.7.2] - 2026-01-30
### Added
- Home: A/B "Quick Coatings Compare" section with difference highlighting (CSP-safe, external JS).
- Home: new styles for compare section (home-scoped).

### Changed
- Unified cache-bust version query across all HTML asset references to `?v=212`.
- Service Worker cache version bumped to `kavico-v172` and precache list updated for new assets.
- Home typography and layout refinement via `home-modern.v2.css` (home-scoped).

### Fixed
- Shop + Offline: added Open Graph/Twitter meta tags for better social sharing.
- Shop + Offline: added skip-link and ensured `main#main` for accessibility.
- Offline: added CSP + security meta headers and aligned head meta (canonical/description).

### Removed
- Removed legacy, unreferenced shop JS versions and deprecated `home-modern.v1.css`.

## [1.6.1] - 2026-01-30
### Added
- Opt-in enhancement utilities (`enhancements.v1.css`) enabled on Home and Shop for controlled rollout.

### Fixed
- Improved social sharing and accessibility for Shop pages (OG/Twitter + skip-link).
- Aligned CSP hashes for inline scripts where applicable.

## [1.6.0] - 2026-01-30
### Added
- Modern home page layer: hero trustbar + quick-start section + refined card styling (home-scoped).

### Changed
- Home hero typography and layout refined for a more modern, shop-friendly feel.

## [1.5.6] - 2026-01-29
### Fixed
- Improved RTL hero layout on the home page (no truncation, better wrap, cleaner tablet layout).
- Font rendering: avoided synthetic bold by mapping heavy weights to local Vazirmatn bold assets; removed external Google Fonts import.
- Rebuilt CSP inline-script hashes per-page so inline scripts and JSON-LD are not blocked.
- Shop product pages now include the main CSS bundle (style/overrides/fonts) for direct landing SEO traffic.
- Repaired broken blog image paths (blog-blog-*.jpg -> blog-*.webp).
- Checkout accessibility: linked labels to inputs (for/id) + added helpful autocomplete hints.
- External links opened in new tabs now include rel="noopener noreferrer".
- Internal linking now works correctly when the site is served from a subfolder: converted root-absolute internal href/src ("/...") to correct relative paths and completed `data-root` attributes.

## [1.5.2] - (baseline)
- Initial packaged version from provided archive.

## 1.8.1 - 2026-01-30
- Added unified design tokens (design-tokens.v2.css) and wired legacy theme variables to tokens.
- Fixed non-ASCII comment in fonts-online.css for safer toolchains.
- Reordered CSS load order so overrides apply last.
- Bumped cache-busting query to v=182 and service worker cache version.

## 1.8.3 - 2026-01-30
- Removed bundled local Vazirmatn font files and local font preloads to eliminate preload warnings.
- Added remote Vazirmatn loading via assets/css/fonts-online.css (Google Fonts import).
- Removed home hero quick-links bar ("استانداردهای کیفیت / فرآیند و تحویل / فروشگاه / مشاوره و قیمت").
- Bumped cache-busting query to v=184 and service worker cache version to kavico-v183.


## 1.8.5 - 2026-01-30
- Fixed Home “Quick Start” layout: corrected grid structure (intro + 3 cards) and improved Windows rendering.
- Improved “Quick Coatings Compare” visuals: real preview images + token-based theming for both dark/light.
- Bumped cache-busting query to v=186 and service worker cache version to kavico-v185.
- Precached compare preview images for smoother first load.
## 1.8.10
- Pro compare table styling + animations (home coatings compare)
- Fix language apply order (lang-param loaded before app.min) so home sections translate correctly
- Mobile nav dropdown fix (nav-mobile-fix.v1.js)
- Related articles fallback improved to avoid false 'no related articles'
## v9 (2026-02-01)
- Fixed robust SITE_ROOT fallback for shop/product scripts to prevent /assets/ root requests on subfolder deployments.
- Added ?reset=1 cache reset helper (clears service worker + caches) to eliminate stale JS/CSS during local testing.
- Bumped asset cache-buster to v=204 across HTML and service worker.
- Removed legacy shop-products JSON versions (kept only v121) to reduce clutter.
- Removed upgrade-insecure-requests from CSP meta to reduce third-party injection warnings.
- Minified i18n JSON files (fa/en) for smaller payload.



## v10 (2026-02-01)
- Applied behbod CSS audit improvements: added `--bg-surface-0`, expanded spacing scale, and added an opacity scale to design tokens.
- Improved font rendering defaults (font-synthesis off + smoothing).
- Refactored enhancements utilities to avoid duplicated rule bodies and added nebula theme mapping for enhancement tokens.
- Moved mobile nav overlay CSS from enhancements to overrides so it works site-wide.
- Bumped asset cache-buster to v=226.

## v232
- Removed redundant lang-param.js includes (boot.js already sets lang/dir/classes).
- Fixed articles-data.js to load with defer on service pages.
- Cache-bust version bumped to 232.

## v8 (2026-02-06)
- Bundled core CSS into assets/css/core.bundle.v1.css and updated all pages to load it.
- Removed unused nebula helper classes (.nebula-glow, .nebula-border-glow, .nebula-gradient-text, .nebula-glass-panel).
- Verified all internal links and assets references across 95 HTML pages.

