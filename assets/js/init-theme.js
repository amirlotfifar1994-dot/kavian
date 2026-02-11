(function(){
  try{
    var html = document.documentElement;

    // Disable transitions during first paint to avoid theme flash
    html.classList.add('theme-preload');

    // ---- Root detection (supports hosting in a subfolder) ----
    function detectRoot(){
      try{
        var src = (document.currentScript && document.currentScript.src) || '';
        if (!src){
          var s = document.querySelector('script[src*="init-theme.js"]');
          src = s ? s.src : '';
        }
        if (!src) return '';
        var u = new URL(src, window.location.href);
        var p = u.pathname || '';
        var idx = p.indexOf('/assets/');
        if (idx === -1) return '';
        return p.slice(0, idx + 1); // keep trailing slash
      }catch(e){
        return '';
      }
    }

    if (!html.getAttribute('data-root')){
      var r0 = detectRoot();
      if (r0) html.setAttribute('data-root', r0);
    }
    try{ window.__KAVICO_ROOT = String(html.getAttribute('data-root') || '/').trim() || '/'; }catch(e){}

    function normalizeTheme(t){
      t = String(t || '').toLowerCase().trim();
      if (t === 'light' || t === 'nebula') return t;
      return 'dark';
    }
    function normalizeLang(l){
      l = String(l || '').toLowerCase().trim();
      return (l === 'en') ? 'en' : 'fa';
    }

    function ensureStylesheet(key, href){
      try{
        var q = 'link[data-kavico="' + key + '"]';
        var existing = document.querySelector(q);
        if (existing){
          if (existing.getAttribute('href') !== href) existing.setAttribute('href', href);
          return;
        }
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        link.setAttribute('data-kavico', key);
        (document.head || document.documentElement).appendChild(link);
      }catch(e){}
    }
    function removeStylesheet(key){
      try{
        var el = document.querySelector('link[data-kavico="' + key + '"]');
        if (el) el.remove();
      }catch(e){}
    }

    function applyTheme(theme){
      try{
        html.setAttribute('data-theme', theme);
        html.style.colorScheme = (theme === 'light') ? 'light' : 'dark';
        html.classList.toggle('dark', theme === 'dark');
        html.classList.toggle('light', theme === 'light');
        html.classList.toggle('nebula', theme === 'nebula');

        // Keep legacy body classes for existing CSS hooks
        function syncBody(){
          var b = document.body;
          if (!b) return false;
          b.classList.toggle('dark-mode', theme === 'dark');
          b.classList.toggle('light-mode', theme === 'light');
          b.classList.toggle('nebula-mode', theme === 'nebula');
          b.classList.toggle('dark-theme', theme === 'dark');
          b.classList.toggle('light-theme', theme === 'light');
          b.classList.toggle('nebula-theme', theme === 'nebula');
          return true;
        }
        if (!syncBody()){
          if (document.readyState === 'loading'){
            document.addEventListener('DOMContentLoaded', syncBody, {once:true});
          }else{
            requestAnimationFrame(syncBody);
          }
        }
      }catch(e){}
    }

    function applyLang(lang){
      try{
        html.setAttribute('lang', lang);
        html.setAttribute('dir', (lang === 'fa') ? 'rtl' : 'ltr');
      }catch(e){}
    }

    function applyThemeAssets(theme){
      try{
        var r = (window.__KAVICO_ROOT) || (html.getAttribute('data-root')) || '/';
        // Keep these in sync with HTML cache-busters
        var v = '253';
        if (theme === 'nebula'){
          ensureStylesheet('kavico-theme-nebula', r + 'assets/css/themes/theme-nebula.css?v=' + v);
          ensureStylesheet('kavico-theme-nebula-bridge', r + 'assets/css/themes/theme-nebula-bridge.v1.css?v=' + v);
        }else{
          removeStylesheet('kavico-theme-nebula');
          removeStylesheet('kavico-theme-nebula-bridge');
        }
      }catch(e){}
    }

    function applyDirAssets(){
      try{
        var r = (window.__KAVICO_ROOT) || (html.getAttribute('data-root')) || '/';
        var v = '253';
        var dir = String(html.getAttribute('dir') || 'ltr').toLowerCase();
        if (dir === 'rtl'){
          ensureStylesheet('kavico-rtl', r + 'assets/css/core/rtl.v1.css?v=' + v);
        }else{
          removeStylesheet('kavico-rtl');
        }
      }catch(e){}
    }

    // ---- Read initial state (URL param > localStorage > system/default) ----
    var url = new URL(window.location.href);

    var theme = normalizeTheme(
      url.searchParams.get('theme') ||
      localStorage.getItem('kavico:theme') ||
      localStorage.getItem('theme') ||
      ((window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark')
    );

    var lang = normalizeLang(
      url.searchParams.get('lang') ||
      localStorage.getItem('kavico:lang') ||
      localStorage.getItem('lang') ||
      'fa'
    );

    applyTheme(theme);
    applyLang(lang);
    applyThemeAssets(theme);
    applyDirAssets();

    // Expose a small helper for animated theme switches (optional)
    window.__kav_themeAnimate = function(){
      try{
        html.classList.add('theme-animating');
        window.setTimeout(function(){ html.classList.remove('theme-animating'); }, 420);
      }catch(e){}
    };

    // Lightweight reveal animations (optional)
    window.__kav_initReveal = function(){
      try{
        if (window.__kav_reveal_inited) return;
        window.__kav_reveal_inited = true;

        var selectors = [
          '[data-reveal]',
          '.card[data-reveal-auto]',
          '.service-card[data-reveal-auto]',
          '.feature-card[data-reveal-auto]',
          '.article-card[data-reveal-auto]'
        ];

        var nodes = [];
        selectors.forEach(function(sel){
          document.querySelectorAll(sel).forEach(function(el){ nodes.push(el); });
        });
        nodes = Array.from(new Set(nodes));

        nodes.forEach(function(el, idx){
          if (el.classList.contains('reveal')) return;
          el.classList.add('reveal');
          var d = idx % 4;
          if (d===1) el.classList.add('delay-1');
          if (d===2) el.classList.add('delay-2');
          if (d===3) el.classList.add('delay-3');
        });

        if (!('IntersectionObserver' in window)){
          nodes.forEach(function(el){ el.classList.add('in'); });
          return;
        }

        var io = new IntersectionObserver(function(entries){
          entries.forEach(function(ent){
            if (ent.isIntersecting){
              ent.target.classList.add('in');
              io.unobserve(ent.target);
            }
          });
        }, {threshold: 0.18, rootMargin: '0px 0px -10% 0px'});

        nodes.forEach(function(el){ io.observe(el); });
      }catch(e){}
    };

    // Remove preload on first safe frame
    function finishPreload(){
      try{ html.classList.remove('theme-preload'); }catch(e){}
    }
    if (document.readyState === 'loading'){
      document.addEventListener('DOMContentLoaded', function(){
        try{ window.__kav_initReveal && window.__kav_initReveal(); }catch(e){}
        requestAnimationFrame(finishPreload);
      }, {once:true});
    }else{
      try{ window.__kav_initReveal && window.__kav_initReveal(); }catch(e){}
      requestAnimationFrame(finishPreload);
    }

  }catch(e){}
})();
