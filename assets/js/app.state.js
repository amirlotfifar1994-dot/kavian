;// --- i18n + global state (FA/EN) ---
// Works even on file:// (no fetch). Uses localStorage as the single source of truth
// and listens for `storage` events to sync across tabs/windows.
(() => {
  const STORAGE_THEME = "kavico:theme";
  const STORAGE_LANG  = "kavico:lang";
  const html = document.documentElement;
  const body = document.body;

  // --- ISO date formatting (used by blog cards and meta) ---
  // Keeping it here avoids a separate dependency and prevents crashes when
  // `[data-iso-date]` elements exist.
  function formatISODate(iso, lang){
    try{
      if (!iso) return '';
      var s = String(iso).trim();
      // Normalize YYYY-MM-DD into a stable UTC date.
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) s = s + 'T00:00:00Z';
      var d = new Date(s);
      if (isNaN(d.getTime())) return String(iso);
      var l = (lang || (html.getAttribute('lang')||'fa')).toLowerCase();
      if (l.indexOf('en') === 0){
        return d.toLocaleDateString('en-US', { year:'numeric', month:'short', day:'numeric' });
      }
      // Persian calendar if available, otherwise fall back to fa-IR.
      try{
        return d.toLocaleDateString('fa-IR-u-ca-persian', { year:'numeric', month:'long', day:'numeric' });
      }catch(_e){
        return d.toLocaleDateString('fa-IR', { year:'numeric', month:'long', day:'numeric' });
      }
    }catch(e){
      return String(iso || '');
    }
  }
  try{ window.formatISODate = formatISODate; }catch(_e){}

  // --- conditional CSS loading (keep pages lean) ---
  function kavicoRoot() {
    try {
      var htmlEl = document.documentElement;
      var r = (window.__KAVICO_ROOT) || (htmlEl && htmlEl.getAttribute('data-root')) || '';
      if (!r) {
        // Best-effort root inference from script URL: */assets/js/*.js -> */
        var src = '';
        try { src = (document.currentScript && document.currentScript.src) || ''; } catch(e) {}
        if (!src) {
          try {
            var s =
              document.querySelector('script[src*="app.min.js"]') ||
              document.querySelector('script[src*="init-theme.js"]') ||
              document.querySelector('script[src*="/assets/js/"]') ||
              document.querySelector('script[src*="assets/js/"]');
            src = s ? s.src : '';
          } catch(e) {}
        }
        if (src) {
          try {
            var u = new URL(src, window.location.href);
            var p = u.pathname || '';
            var idx = p.indexOf('/assets/');
            if (idx !== -1) {
              r = p.slice(0, idx + 1); // keep trailing slash
            }
          } catch(e) {}
        }
        // Fallback: try to climb up based on known depth (works if scripts are relative)
        if (!r) {
          try {
            // If we're under /services/... assume project root is two levels up at most
            var path = window.location.pathname || '/';
            if (/\/services\//.test(path)) r = path.split('/services/')[0] + '/';
          } catch(e) {}
        }
        if (r) {
          window.__KAVICO_ROOT = r;
          try { if (htmlEl) htmlEl.setAttribute('data-root', r); } catch(e) {}
        }
      }
      if (r && !/\/$/.test(r)) r += '/';
      return r;
    } catch(e) { return ''; }
  }
  function ensureStylesheet(key, href) {
    try {
      var sel = 'link[data-kavico="' + key + '"]';
      var el = document.querySelector(sel);
      if (el) { el.setAttribute('href', href); return; }
      el = document.createElement('link');
      el.rel = 'stylesheet';
      el.setAttribute('data-kavico', key);
      el.href = href;
      document.head.appendChild(el);
    } catch(e) {}
  }
  function removeStylesheet(key) {
    try {
      var el = document.querySelector('link[data-kavico="' + key + '"]');
      if (el) el.remove();
    } catch(e) {}
  }
  function applyThemeAssets(theme) {
    var r = kavicoRoot();
    if (theme === 'nebula') {
      ensureStylesheet('kavico-theme-nebula', r + 'assets/css/themes/theme-nebula.css?v=255');
      ensureStylesheet('kavico-theme-nebula-bridge', r + 'assets/css/themes/theme-nebula-bridge.v1.css?v=255');
    } else {
      removeStylesheet('kavico-theme-nebula');
      removeStylesheet('kavico-theme-nebula-bridge');
    }
  }
  function applyDirAssets(dir) {
    var r = kavicoRoot();
    if (dir === 'rtl') {
      ensureStylesheet('kavico-rtl', r + 'assets/css/core/rtl.v1.css?v=255');
    } else {
      removeStylesheet('kavico-rtl');
    }
  }


  // Embedded dictionaries (generated from assets/i18n/*.json)
  const DICTS = (window.KAVICO_DICTS && typeof window.KAVICO_DICTS === 'object') ? window.KAVICO_DICTS : { fa: {}, en: {} };
  
// Convert Persian/Arabic-Indic digits to Latin digits (for EN UI)
function digitsToLatin(str) {
  if (typeof str !== 'string') return str;
  const map = {
    '۰':'0','۱':'1','۲':'2','۳':'3','۴':'4','۵':'5','۶':'6','۷':'7','۸':'8','۹':'9',
    '٠':'0','١':'1','٢':'2','٣':'3','٤':'4','٥':'5','٦':'6','٧':'7','٨':'8','٩':'9'
  };
  return str.replace(/[۰-۹٠-٩]/g, ch => map[ch] ?? ch);
}

// Walk all text nodes and convert digits (safe because we only touch digits)
function convertAllDigitsToLatin(rootEl) {
  try {
    const root = rootEl || document.body;
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node || !node.nodeValue) return NodeFilter.FILTER_REJECT;
        // skip script/style-ish contexts
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_ACCEPT;
        const tag = (p.tagName || '').toLowerCase();
        if (tag === 'script' || tag === 'style' || tag === 'noscript') return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let n;
    while ((n = walker.nextNode())) {
      const v = n.nodeValue;
      const nv = digitsToLatin(v);
      if (nv !== v) n.nodeValue = nv;
    }
  } catch(e) {}
}
  // ------------------------------------------------------------
  // v53: Page identity + page-hero activation (enables per-page CSS)
  // ------------------------------------------------------------
  function applyPageIdentity(){
    try{
      if (!body) return;

      // Enable the premium UI layer (CSS keys off this class)
      body.classList.add('ui-polish');

      // Remove previous page-* markers (SPA safety)
      Array.from(body.classList).forEach(function(c){
        if (c && c.indexOf('page-') === 0) body.classList.remove(c);
      });

      var p = (window.location && window.location.pathname) ? String(window.location.pathname) : '';
      var candidates = ['about','services','blog','portfolio','process','quality','guide','faq','contact','compare','hub','tools','tehran','karaj'];
      var page = 'home';
      for (var i=0;i<candidates.length;i++){
        var name = candidates[i];
        var re = new RegExp('/' + name + '(/|$)', 'i');
        if (re.test(p)) { page = name; break; }
      }
      body.classList.add('page-' + page);

      // Inner pages: promote the first section inside <main> to .page-hero
      if (page !== 'home'){
        var main = document.querySelector('main');
        if (main){
          var firstSection = main.querySelector('section');
          if (firstSection && !firstSection.classList.contains('hero') && !firstSection.classList.contains('page-hero')){
            firstSection.classList.add('page-hero');
          }
        }
      }
    }catch(_e){}
  }

  function normalizeTheme(v) {
    return (v === 'light' || v === 'nebula') ? v : 'dark';
  }

  function updateThemeToggleV3(t){
    try{
      if (!themeToggle) return;
      // icon handling: dark/light use existing SVGs; nebula uses CSS ::before
      themeToggle.setAttribute('data-theme', t);
      themeToggle.setAttribute('aria-pressed', String(t !== 'dark'));
      var next = (t === 'dark') ? 'light' : (t === 'light') ? 'nebula' : 'dark';
      themeToggle.setAttribute('aria-label', next === 'light' ? 'تغییر به تم روشن' : next === 'nebula' ? 'تغییر به تم نبولا' : 'تغییر به تم تیره');
      themeToggle.title = (t === 'dark') ? 'تم: تیره' : (t === 'light') ? 'تم: روشن' : 'تم: نبولا';
    }catch(e){}
  }

  function addNebulaParticles(){
    try{
      if (document.querySelector('.nebula-particles')) return;
      var c = document.createElement('div');
      c.className = 'nebula-particles';
      c.setAttribute('aria-hidden','true');
      for (var i=0;i<5;i++){
        var p=document.createElement('div');
        p.className='nebula-particle';
        c.appendChild(p);
      }
      document.body.appendChild(c);
    }catch(e){}
  }
  function removeNebulaParticles(){
    try{
      var p=document.querySelector('.nebula-particles');
      if (p) p.remove();
    }catch(e){}
  }
  function applyTheme(theme) {
    var t = normalizeTheme(theme);
    try { html.setAttribute('data-theme', t); } catch(e) {}
    try { applyThemeAssets(t); } catch(e) {}
    try { html.style.colorScheme = (t === 'light') ? 'light' : 'dark'; } catch(e) {}
    // Persist
    try { localStorage.setItem(STORAGE_THEME, t); localStorage.setItem('theme', t); } catch(e) {}
    // Reflect in UI toggles if present
    try {
      body.classList.toggle('is-light', t === 'light');
      body.classList.toggle('is-dark', t === 'dark');
      body.classList.toggle('is-nebula', t === 'nebula');
      // legacy theme hooks used by some CSS blocks
      body.classList.toggle('light-theme', t === 'light');
      body.classList.toggle('dark-theme', t === 'dark');
      body.classList.toggle('nebula-theme', t === 'nebula');
    } catch(e) {}
    try {
      if (themeToggle) {
        themeToggle.setAttribute('aria-pressed', String(t === 'dark'));
        themeToggle.setAttribute('data-theme', t);
      }
    } catch(e) {}
    // Keep URL state consistent
    try { syncStateToUrlAndLinks(); } catch(e) {}
  }

  function normalizeLang(v) {
    return (v === 'en') ? 'en' : 'fa';
  }
  function getUrlState() {
    try {
      const url = new URL(window.location.href);
      const theme = url.searchParams.get('theme');
      const lang  = url.searchParams.get('lang');
      return {
        theme: theme ? normalizeTheme(theme) : null,
        lang:  lang ? normalizeLang(lang) : null,
      };
    } catch (e) {
      return { theme: null, lang: null };
    }
  }

  function setUrlState(theme, lang) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('theme', normalizeTheme(theme));
      url.searchParams.set('lang', normalizeLang(lang));
      // Keep hash as-is
      window.history.replaceState({}, '', url.toString());
    } catch (e) {}
  }

  function isInternalHref(href) {
    if (!href) return false;
    if (href.startsWith('#')) return false;
    if (href.startsWith('tel:') || href.startsWith('mailto:') || href.startsWith('javascript:')) return false;
    if (/^https?:\/\//i.test(href)) return false;
    return true;
  }

  
function decorateInternalLinks(theme, lang) {
    const t = normalizeTheme(theme);
    const l = normalizeLang(lang);

    document.querySelectorAll('a[href]').forEach(a => {
      const href = a.getAttribute('href');
      if (!isInternalHref(href)) return;

      const hashIndex = href.indexOf('#');
      const qIndex = href.indexOf('?');

      const hasHash = hashIndex !== -1;
      const hasQuery = qIndex !== -1 && (!hasHash || qIndex < hashIndex);

      const path = href.slice(0, hasQuery ? qIndex : (hasHash ? hashIndex : href.length));
      const query = hasQuery ? href.slice(qIndex + 1, hasHash ? hashIndex : href.length) : '';
      const hash  = hasHash ? href.slice(hashIndex) : '';

      const params = new URLSearchParams(query);
      params.set('theme', t);
      params.set('lang', l);

      a.setAttribute('href', path + '?' + params.toString() + hash);
    });
  }

  function syncStateToUrlAndLinks() {

    const t = normalizeTheme(html.getAttribute('data-theme') || 'dark');
    const l = normalizeLang(html.getAttribute('lang') || 'fa');
    setUrlState(t, l);
    decorateInternalLinks(t, l);
  }

  function updateThemeColor(t){
    try{
      var meta = document.querySelector('meta[name="theme-color"]');
      if(!meta) return;
      var color = (t === 'light') ? '#fff7e8' : '#070b14';
      meta.setAttribute('content', color);
    }catch(e){}
  }



  
  // --- Removed in v62: // --- Theme-specific media: swap -light / -dark image variants --- ---
// --- i18n dictionary sync (ensure JSON files are the source of truth) ---
  // Safety net: some pages may be opened via file:// or behind restrictive hosting
  // where JSON fetch can fail. Keep a few critical keys available in the embedded dict.
  try{
    DICTS.fa = DICTS.fa || {};
    DICTS.en = DICTS.en || {};
    if (typeof DICTS.fa.toc_title !== 'string') DICTS.fa.toc_title = 'فهرست مطالب';
    if (typeof DICTS.en.toc_title !== 'string') DICTS.en.toc_title = 'Table of contents';
  }catch(_e){}

  var DICT_CACHE = { fa: false, en: false };

  function ensureDict(lang){
    var l = normalizeLang(lang);
    if (DICT_CACHE[l]) return Promise.resolve(DICTS[l] || {});
    // Stage 8: sessionStorage cache for i18n dictionaries
    try{
      var k = "kavico:i18n:" + l;
      var cached = sessionStorage.getItem(k);
      if (cached){
        var data = JSON.parse(cached);
        if (data && typeof data === "object"){
          DICTS[l] = Object.assign({}, DICTS[l] || {}, data);
          DICT_CACHE[l] = true;
          try{ window.KAVICO_I18N = DICTS; }catch(e){}
          return Promise.resolve(DICTS[l] || {});
        }
      }
    }catch(_e){}
    // If running from file://, fetch() of local JSON will fail in most browsers.
    // Use embedded dictionaries (assets/js/i18n.embed.v1.js) if present.
    try{
      if (location && location.protocol === 'file:' && DICTS && DICTS[l] && Object.keys(DICTS[l]).length > 0){
        DICT_CACHE[l] = true;
        try{ window.KAVICO_I18N = DICTS; }catch(e){}
        return Promise.resolve(DICTS[l] || {});
      }
    }catch(_e){}

    try{
      return fetch(kavicoJoin('assets/i18n/' + l + '.json'), { cache: 'force-cache', credentials: 'same-origin' })
        .then(function(res){ if(!res || !res.ok) return null; return res.json(); })
        .then(function(data){
          if (data && typeof data === 'object'){
            DICTS[l] = Object.assign({}, DICTS[l] || {}, data);
            DICT_CACHE[l] = true;
            try{ sessionStorage.setItem("kavico:i18n:" + l, JSON.stringify(data)); }catch(_e){}
            try{ window.KAVICO_I18N = DICTS; }catch(e){}
          }
          return DICTS[l] || {};
        })
        .catch(function(){ return DICTS[l] || {}; });
    }catch(e){
      return Promise.resolve(DICTS[l] || {});
    }
  }

  function runTranslations(l){
    var dict = (DICTS && DICTS[l]) ? DICTS[l] : null;
    if (!dict) return;

    // text nodes
    document.querySelectorAll('[data-i18n]').forEach(function(el){
      var key = el.getAttribute('data-i18n');
      if (!key) return;
      if (!el.dataset.faText) el.dataset.faText = el.textContent || '';
      var val = dict[key];
      el.textContent = (typeof val === 'string') ? val : (el.dataset.faText || '');
    });

    // placeholder
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function(el){
      var key = el.getAttribute('data-i18n-placeholder');
      if (!key) return;
      if (!el.dataset.faPlaceholder) el.dataset.faPlaceholder = el.getAttribute('placeholder') || '';
      var val = dict[key];
      el.setAttribute('placeholder', (typeof val === 'string') ? val : (el.dataset.faPlaceholder || ''));
    });

    // meta content (SEO)
    document.querySelectorAll('[data-i18n-content]').forEach(function(el){
      var key = el.getAttribute('data-i18n-content');
      if (!key) return;
      if (!el.dataset.faContent) el.dataset.faContent = el.getAttribute('content') || '';
      var val = dict[key];
      el.setAttribute('content', (typeof val === 'string') ? val : (el.dataset.faContent || ''));
    });

    // aria-label
    document.querySelectorAll('[data-i18n-aria]').forEach(function(el){
      var key = el.getAttribute('data-i18n-aria');
      if (!key) return;
      if (!el.dataset.faAria) el.dataset.faAria = el.getAttribute('aria-label') || '';
      var val = dict[key];
      el.setAttribute('aria-label', (typeof val === 'string') ? val : (el.dataset.faAria || ''));
    });

    // alt attribute
    document.querySelectorAll('[data-i18n-alt]').forEach(function(el){
      var key = el.getAttribute('data-i18n-alt');
      if (!key) return;
      if (!el.dataset.faAlt) el.dataset.faAlt = el.getAttribute('alt') || '';
      var val = dict[key];
      el.setAttribute('alt', (typeof val === 'string') ? val : (el.dataset.faAlt || ''));
    });

    // title attribute
    document.querySelectorAll('[data-i18n-title]').forEach(function(el){
      var key = el.getAttribute('data-i18n-title');
      if (!key) return;
      if (!el.dataset.faTitle) el.dataset.faTitle = el.getAttribute('title') || '';
      var val = dict[key];
      el.setAttribute('title', (typeof val === 'string') ? val : (el.dataset.faTitle || ''));
    });

    // ISO dates
    document.querySelectorAll('[data-iso-date]').forEach(function(el){
      var iso = el.getAttribute('data-iso-date');
      if (!iso) return;
      el.textContent = formatISODate(iso, l);
    });

    if (l === 'en') convertAllDigitsToLatin(document.body);
  }

  
  function updateSeoLang(l){
    try{
      var canonEl = document.querySelector('link[rel="canonical"]');
      var canon = canonEl ? canonEl.getAttribute('href') : '';
      var current = (canon || window.location.href).split('#')[0];

      // remove existing lang param (if any)
      var base = current.replace(/([?&])lang=(en|fa)\b/g, '$1').replace(/[?&]$/,'');
      // collapse ?& and trailing separators
      base = base.replace(/\?&/g,'?');

      // canonical
      if (canonEl){
        var canonHref = base;
        if (l === 'en') canonHref = base + (base.indexOf('?')>-1?'&':'?') + 'lang=en';
        canonEl.setAttribute('href', canonHref);
      }

      // hreflang alternates
      var altEn = document.querySelector('link[rel="alternate"][hreflang="en"]');
      if (altEn) altEn.setAttribute('href', base + (base.indexOf('?')>-1?'&':'?') + 'lang=en');
      var altFa = document.querySelector('link[rel="alternate"][hreflang="fa"]');
      if (altFa) altFa.setAttribute('href', (function(){var r=((window.__KAVICO_ROOT)|| (document.documentElement&&document.documentElement.getAttribute('data-root'))||''); if(r && !/\/$/.test(r)) r+='/'; return r;})() + 'shop/');
      var xdef = document.querySelector('link[rel="alternate"][hreflang="x-default"]');
      if (xdef) xdef.setAttribute('href', base);
    }catch(e){}
  }


  function applyLang(lang) {
    var l = normalizeLang(lang);
    html.setAttribute('lang', l);
    html.setAttribute('dir', l === 'fa' ? 'rtl' : 'ltr');
    try { applyDirAssets(l === 'fa' ? 'rtl' : 'ltr'); } catch(e) {}
    body.classList.toggle('lang-fa', l === 'fa');
    body.classList.toggle('lang-en', l === 'en');
    updateSeoLang(l);

    // toggle button label
    try{
      var label = document.getElementById('langToggle');
      if (label) label.textContent = (l === 'fa' ? 'EN' : 'FA');
    }catch(e){}

    // apply with embedded dict first
    runTranslations(l);

    // load full JSON dict and re-apply (fixes any missing keys / stale embed)
    ensureDict(l).then(function(){
      runTranslations(l);
      try{ window.dispatchEvent(new CustomEvent('kavico:i18n-applied', { detail: { lang: l } })); }catch(e){}
    });

    try{ localStorage.setItem(STORAGE_LANG, l); }catch(e){}
    try{ window.dispatchEvent(new CustomEvent('kavico:langchange', { detail: { lang: l } })); }catch(e){}
  }

  // Expose a safe imperative hook for dynamically injected UI
  try{
    window.KAVICO_I18N = DICTS;
    window.applyI18n = function(){
      var l = normalizeLang(html.getAttribute('lang') || 'fa');
      runTranslations(l);
      ensureDict(l).then(function(){ runTranslations(l); });
    };
  }catch(e){}


  function initFromStorage() {
    // 1) URL params (works even on file:// where localStorage is NOT shared across pages)
    const u = getUrlState();

    // 2) localStorage (works on real hosting)
    let t = u.theme;
    let l = u.lang;

    if (!t || !l) {
      try {
        if (!t) t = normalizeTheme(localStorage.getItem(STORAGE_THEME) || localStorage.getItem('theme') || html.getAttribute('data-theme') || 'dark');
        if (!l) l = normalizeLang(localStorage.getItem(STORAGE_LANG) || localStorage.getItem('lang') || html.getAttribute('lang') || 'fa');
      } catch (e) {
        if (!t) t = normalizeTheme(html.getAttribute('data-theme') || 'dark');
        if (!l) l = normalizeLang(html.getAttribute('lang') || 'fa');
      }
    }

    applyTheme(t);
    applyLang(l);

    // Enable per-page styling hooks (page-* body class + page-hero)
    applyPageIdentity();

    // Keep navigation consistent
    syncStateToUrlAndLinks();
  }

  
  // ------------------------------------------------------------
  // UI helpers: theme/lang toggles (use applyTheme/applyLang)
  // ------------------------------------------------------------
  function toggleTheme(){
    try{
      const cur = normalizeTheme(html.getAttribute('data-theme') || (function(){ try{return localStorage.getItem(STORAGE_THEME)||localStorage.getItem('theme')||'';}catch(e){return '';} })() || 'dark');
      const next = (cur === 'light') ? 'dark' : (cur === 'dark') ? 'nebula' : 'light';
      applyTheme(next);
      try{ if (typeof applyThemeImages === 'function') applyThemeImages(next); }catch(e){}
      try{ window.dispatchEvent(new CustomEvent('kavico:theme-changed', { detail: { theme: next } })); }catch(e){}
    }catch(_e){}
  }
  function toggleLang(){
    try{
      const cur = normalizeLang(html.getAttribute('lang') || (function(){ try{return localStorage.getItem(STORAGE_LANG)||localStorage.getItem('lang')||'';}catch(e){return '';} })() || 'fa');
      const next = (cur === 'fa') ? 'en' : 'fa';
      applyLang(next);
      try{ window.dispatchEvent(new CustomEvent('kavico:lang-changed', { detail: { lang: next } })); }catch(e){}
    }catch(_e){}
  }

function wireInteractions(){
    try{
      if (window.__kavicoWired) return;
      window.__kavicoWired = true;
    }catch(_e){}

    // Use event delegation so it works even if header/footer is injected later
    document.addEventListener('click', (e) => {
      try{
        const tBtn = e.target && e.target.closest ? e.target.closest('#themeToggle') : null;
        if (tBtn){
          e.preventDefault();
          toggleTheme();
          return;
        }
        const lBtn = e.target && e.target.closest ? e.target.closest('#langToggle') : null;
        if (lBtn){
          e.preventDefault();
          toggleLang();
          return;
        }
      }catch(_e){}
    }, {capture:true});

    // Keyboard accessibility for non-button elements (Enter/Space)
    document.addEventListener('keydown', (e) => {
      try{
        const key = e.key;
        if (key !== 'Enter' && key !== ' ') return;
        const el = document.activeElement;
        if (!el || !el.closest) return;
        if (el.closest('#themeToggle')){
          e.preventDefault();
          toggleTheme();
        } else if (el.closest('#langToggle')){
          e.preventDefault();
          toggleLang();
        }
      }catch(_e){}
    });

    // Language toggle: apply translations in-place only (do not navigate to /en pages).

    // Cross-tab/window sync: if user changes theme/lang in another tab, update this tab live.
    window.addEventListener('storage', (e) => {
      if (!e.key) return;
      if (e.key === STORAGE_THEME) {
        applyTheme(e.newValue);
      }
      if (e.key === STORAGE_LANG) {
        applyLang(e.newValue);
      }
    });
  }

  // Initialize after DOM is ready (but theme/lang are also pre-applied in <head> snippets)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      try{ initFromStorage(); }catch(_e){}
      try{ wireInteractions(); }catch(_e){}
    });
  } else {
    try{ initFromStorage(); }catch(_e){}
    try{ wireInteractions(); }catch(_e){}
  }
})();
;
