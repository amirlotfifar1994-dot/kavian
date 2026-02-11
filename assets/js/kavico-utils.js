/*!
 * Kavico Utils (vanilla) v1
 * Central helpers: normalize, debounce, toast, fetchJSON w/ timeout, storage guards, escapeHTML, lang.
 */
(function(){
  'use strict';
  if (window.KavicoUtils) return;

  function currentLang(){
    var l = (document.documentElement.getAttribute('lang') || 'fa').toLowerCase();
    return l.indexOf('en') === 0 ? 'en' : 'fa';
  }

  function normalize(str){
    return String(str == null ? '' : str).toLowerCase().trim();
  }

  function debounce(fn, delay){
    var t;
    delay = typeof delay === 'number' ? delay : 250;
    return function(){
      var ctx = this, args = arguments;
      clearTimeout(t);
      t = setTimeout(function(){ fn.apply(ctx, args); }, delay);
    };
  }

  function escapeHTML(s){
    // strict escaping for text -> html contexts
    var str = String(s == null ? '' : s);
    return str.replace(/[&<>"'`]/g, function(ch){
      return ({
        '&':'&amp;',
        '<':'&lt;',
        '>':'&gt;',
        '"':'&quot;',
        "'":'&#39;',
        '`':'&#96;'
      })[ch] || ch;
    });
  }

  function ensureToastEl(){
    var el = document.getElementById('kavToast');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'kavToast';
    el.className = 'kav-toast';
    el.setAttribute('role','status');
    el.setAttribute('aria-live','polite');
    el.hidden = true;
    document.body.appendChild(el);
    return el;
  }

  function toast(message, opts){
    try{
      opts = opts || {};
      var msg = String(message || '');
      var dur = typeof opts.duration === 'number' ? opts.duration : 2600;

      function apply(){
        var el = ensureToastEl();
        el.textContent = msg;
        el.hidden = false;
        el.classList.add('is-show');
        clearTimeout(toast._t);
        toast._t = setTimeout(function(){
          el.classList.remove('is-show');
          el.hidden = true;
        }, dur);
      }

      if (document.body) apply();
      else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply, {once:true});
      else requestAnimationFrame(apply);
    }catch(_e){}
  }

  async function fetchJSON(url, opts){
    opts = opts || {};
    var timeout = typeof opts.timeout === 'number' ? opts.timeout : 7000;
    var cache = opts.cache || 'no-store';

    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var id = null;
    if (ctrl){
      id = setTimeout(function(){ try{ ctrl.abort(); }catch(_e){} }, timeout);
    }

    try{
      var r = await fetch(url, {
        cache: cache,
        signal: ctrl ? ctrl.signal : undefined
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    }catch(e){
      if (e && e.name === 'AbortError') throw new Error('TIMEOUT');
      throw e;
    }finally{
      if (id) clearTimeout(id);
    }
  }

  function storageAvailable(){
    try{
      var k='__kav_test__';
      localStorage.setItem(k,'1');
      localStorage.removeItem(k);
      return true;
    }catch(_e){ return false; }
  }

  
  // OS (Operating System) detection: used for subtle layout fixes
  (function(){
    try{
      var ua = navigator.userAgent || '';
      if (/Windows\sNT/i.test(ua)) document.documentElement.classList.add('os-windows');
      if (/Macintosh|Mac\sOS\sX/i.test(ua)) document.documentElement.classList.add('os-macos');
      if (/Android/i.test(ua)) document.documentElement.classList.add('os-android');
      if (/iPhone|iPad|iPod/i.test(ua)) document.documentElement.classList.add('os-ios');
    } catch(e){}
  })();

  // Sync fixed header height into CSS variable (--header-h) for home hero offset
  function syncHeaderHeight(){
    var body = document.body;
    if (!body) return;
    // only needed where header is fixed overlay (home)
    if (!body.classList || !body.classList.contains('page-home')) return;
    var header = document.getElementById('header') || document.querySelector('.header');
    if (!header) return;

    var apply = function(){
      try{
        var h = Math.round(header.getBoundingClientRect().height || header.offsetHeight || 0);
        if (h > 40) body.style.setProperty('--header-h', h + 'px');
      } catch(e){}
    };

    apply();
    // update on resize (Debounced)
    window.addEventListener('resize', debounce(apply, 140), { passive: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncHeaderHeight, { once: true });
  } else {
    syncHeaderHeight();
  }

window.KavicoUtils = {
    currentLang: currentLang,
    normalize: normalize,
    debounce: debounce,
    escapeHTML: escapeHTML,
    toast: toast,
    fetchJSON: fetchJSON,
    storageAvailable: storageAvailable
  };
})();
