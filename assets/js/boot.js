/* boot.js - early lang/dir + enhancements opt-in (CSP-friendly, external) */
(function(){
  try{
    var de = document.documentElement;

    // Enable enhancements layer globally (CSS opt-in)
    de.setAttribute('data-enh','v2');

    // Language from URL (?lang=en) else keep existing
    var params = new URLSearchParams(location.search);
    var lang = (params.get('lang') || '').toLowerCase();
    var isEN = (lang === 'en');

    // Default: fa
    de.lang = isEN ? 'en' : 'fa';
    de.dir  = isEN ? 'ltr' : 'rtl';
    de.classList.toggle('lang-en', isEN);
    de.classList.toggle('lang-fa', !isEN);
  }catch(e){}
})();
