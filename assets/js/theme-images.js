/*!
 * theme-images.js
 * Provides window.applyThemeImages(theme) used by app.min.js.
 * Safe no-op if no themed assets exist.
 */
(function(){
  function normalizeTheme(t){
    t = (t || '').toString().toLowerCase();
    if (t === 'light' || t === 'dark') return t;
    return 'dark';
  }
  function swapUrl(u, isLight){
    if (!u || typeof u !== 'string') return u;
    if (isLight) {
      if (u.indexOf('-dark.') !== -1) return u.replace(/-dark\./g, '-light.');
    } else {
      if (u.indexOf('-light.') !== -1) return u.replace(/-light\./g, '-dark.');
    }
    return u;
  }

  window.applyThemeImages = window.applyThemeImages || function(theme){
    try{
      var t = normalizeTheme(theme);
      var isLight = t === 'light';

      // Explicit per-theme sources:
      document.querySelectorAll('img[data-src-light], img[data-src-dark]').forEach(function(img){
        var next = isLight ? img.getAttribute('data-src-light') : img.getAttribute('data-src-dark');
        if (next && img.getAttribute('src') !== next) img.setAttribute('src', next);
      });

      document.querySelectorAll('source[data-srcset-light], source[data-srcset-dark]').forEach(function(s){
        var next = isLight ? s.getAttribute('data-srcset-light') : s.getAttribute('data-srcset-dark');
        if (next && s.getAttribute('srcset') !== next) s.setAttribute('srcset', next);
      });

      document.querySelectorAll('[data-bg-light], [data-bg-dark]').forEach(function(el){
        var next = isLight ? el.getAttribute('data-bg-light') : el.getAttribute('data-bg-dark');
        if (next) el.style.backgroundImage = next;
      });

      // Fallback filename convention:
      document.querySelectorAll('img[src]').forEach(function(img){
        var src = img.getAttribute('src');
        var next = swapUrl(src, isLight);
        if (next !== src) img.setAttribute('src', next);
      });

      document.querySelectorAll('source[srcset]').forEach(function(s){
        var srcset = s.getAttribute('srcset');
        if (!srcset) return;
        var parts = srcset.split(',').map(function(part){
          var p = part.trim();
          if (!p) return p;
          var seg = p.split(/\s+/);
          seg[0] = swapUrl(seg[0], isLight);
          return seg.join(' ');
        });
        var next = parts.join(', ');
        if (next !== srcset) s.setAttribute('srcset', next);
      });
    }catch(e){}
  };
})();
