/* Shop Hero Bilingual Text Helper (v1)
   Sets text/attributes based on document language without touching i18n tables. */
(function(){
  'use strict';
  function getLang(){
    var l = (document.documentElement.getAttribute('lang') || '').toLowerCase();
    return (l.indexOf('en') === 0) ? 'en' : 'fa';
  }
  function apply(){
    var lang = getLang();
    document.querySelectorAll('[data-bilang]').forEach(function(el){
      var val = el.getAttribute(lang === 'en' ? 'data-en' : 'data-fa');
      if (val && val.trim()){
        el.textContent = val;
      }
      var aria = el.getAttribute(lang === 'en' ? 'data-en-aria' : 'data-fa-aria');
      if (aria && aria.trim()){
        el.setAttribute('aria-label', aria);
      }
    });
  }
  if (document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', apply, { once: true });
  } else {
    apply();
  }
  var lt = document.getElementById('langToggle');
  if (lt){
    lt.addEventListener('click', function(){
      setTimeout(apply, 60);
    });
  }
  window.addEventListener('storage', function(e){
    if (e && (e.key === 'kavico_lang' || e.key === 'lang' || e.key === 'kavico_language')){
      setTimeout(apply, 60);
    }
  });
})();
