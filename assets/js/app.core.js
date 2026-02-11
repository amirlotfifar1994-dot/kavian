/* --------------------------------------------------------------------------
   Normalize top-level nav links using kavicoJoin() so they work from any depth.
   Fixes "shop not found from some pages" caused by mismatched relative hrefs.
   -------------------------------------------------------------------------- */
(function(){
  try{
    function shouldSkip(h){ return !h || /^(https?:)?\/\//i.test(h) || h.startsWith('mailto:') || h.startsWith('tel:') || h.startsWith('#'); }
    const rules = [
      { re: /(^|\/|\.\.\/)+shop\/?$/i, to: 'shop/' },
      { re: /(^|\/|\.\.\/)+services\/?$/i, to: 'services/' },
      { re: /(^|\/|\.\.\/)+resources\/?$/i, to: 'resources/' },
      { re: /(^|\/|\.\.\/)+about\/?$/i, to: 'about/' },
      { re: /(^|\/|\.\.\/)+contact\/?$/i, to: 'contact/' }
    ];
    document.addEventListener('DOMContentLoaded', function(){
      try{
        var links = document.querySelectorAll('header a[href], nav a[href]');
        links.forEach(function(a){
          var h = a.getAttribute('href') || '';
          if(shouldSkip(h)) return;
          for(var i=0;i<rules.length;i++){
            if(rules[i].re.test(h)){
              a.setAttribute('href', kavicoJoin(rules[i].to));
              break;
            }
          }
        });
      }catch(e){}
    });
  }catch(e){}
})();


// --- Knowledge hub data moved to assets/js/articles-data.js (v62) ---


function initHomeArticlesToggle(){
  try{
    const details = document.querySelector('details.home-articles-toggle');
    if (!details) return;
    const mq = window.matchMedia('(min-width: 900px)');
    const apply = () => {
      details.open = mq.matches; // desktop: open, mobile: closed
    };
    apply();
    if (mq.addEventListener) mq.addEventListener('change', apply);
    else mq.addListener(apply);
  }catch(_e){}
}

function setActiveNavLink(){
  try{
    const nav = document.getElementById('nav');
    if(!nav) return;
    const norm = (p) => {
      if(!p) return '';
      // remove query/hash and normalize trailing slash
      p = p.split('?')[0].split('#')[0];
      // convert /foo/index.html -> /foo/
      p = p.replace(/index\.html$/i,'');
      // ensure leading slash
      if(p[0] !== '/') p = '/' + p;
      // collapse multiple slashes
      p = p.replace(/\/+/g,'/');
      // remove trailing slash except root
      if(p.length > 1 && p.endsWith('/')) p = p.slice(0,-1);
      return p;
    };
    const current = norm(window.location.pathname);
    // clear previous state
    nav.querySelectorAll('a[aria-current="page"], a.is-active').forEach(a=>{
      a.removeAttribute('aria-current');
      a.classList.remove('is-active');
    });

    const links = Array.from(nav.querySelectorAll('a[href]'));
    let best = null;
    let bestLen = -1;

    links.forEach(a=>{
      const href = a.getAttribute('href') || '';
      if(!href || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('#')) return;
      let url;
      try{ url = new URL(href, window.location.href); }catch(_e){ return; }
      const p = norm(url.pathname);
      if(!p) return;
      if(current === p){
        if(p.length > bestLen){ best=a; bestLen=p.length; }
      }
    });

    // fallback: match by prefix for section index pages (e.g., /blog/anything -> /blog)
    if(!best){
      links.forEach(a=>{
        const href = a.getAttribute('href') || '';
        if(!href || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('#')) return;
        let url;
        try{ url = new URL(href, window.location.href); }catch(_e){ return; }
        const p = norm(url.pathname);
        if(!p || p === '/') return;
        if(current.startsWith(p) && p.length > bestLen){ best=a; bestLen=p.length; }
      });
    }

    if(best){
      best.classList.add('is-active');
      best.setAttribute('aria-current','page');
    }
  }catch(_e){}
}

document.addEventListener('DOMContentLoaded', initHomeArticlesToggle);
document.addEventListener('DOMContentLoaded', setActiveNavLink);


// --- Lazy-load background images for elements with [data-bg]
(() => {
  const targets = document.querySelectorAll('[data-bg]');
  if (!targets.length) return;

  const loadBg = (el) => {
    const url = el.getAttribute('data-bg');
    if (!url) return;
    el.style.setProperty('--bg-url', `url("${url}")`);
    el.classList.add('bg-loaded', 'bg-zoom');
    // background now rendered via ::before so we can animate zoom
    };

  // If IntersectionObserver unsupported, just load all.
  if (!('IntersectionObserver' in window)) {
    targets.forEach(loadBg);
    return;
  }

  const obs = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      loadBg(entry.target);
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '200px 0px', threshold: 0.01 });

  targets.forEach(el => obs.observe(el));
})();

// --- Fix: remove zoom state when mouse leaves
(() => {
  const zoomImages = document.querySelectorAll('.zoom-img');
  if (!zoomImages.length) return;

  // Only enable magnifier/zoom on devices that actually have hover + fine pointer
  // (prevents accidental zoom states on touch devices)
  const canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!canHover) return;

  zoomImages.forEach(img => {
    // avoid double-binding if script reruns
    if (img.dataset.zoomBound === '1') return;
    img.dataset.zoomBound = '1';

    img.addEventListener('mousemove', (e) => {
      const rect = img.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      img.classList.add('zoomed');
      img.style.setProperty('--zoom-x', x + '%');
      img.style.setProperty('--zoom-y', y + '%');
    });

    img.addEventListener('mouseleave', () => {
      img.classList.remove('zoomed');
    });
  });
})();



/* v3: header sync with hero (home only) */
(function(){
  try{
    const body = document.body;
    if(!body || !body.classList.contains('page-home')) return;
    const header = document.getElementById('header');
    const hero = document.getElementById('hero');
    if(!header || !hero) return;

    const setState = (inHero)=>{
      header.classList.toggle('is-hero', !!inHero);
      header.classList.toggle('is-solid', !inHero);
      // keep existing behavior consistent
      if (inHero) header.classList.remove('scrolled');
    };

    if (!('IntersectionObserver' in window)){
      // fallback: based on scroll position
      const onScroll = ()=> setState((window.scrollY||0) < (hero.offsetHeight - 120));
      window.addEventListener('scroll', onScroll, {passive:true});
      onScroll();
      return;
    }

    const io = new IntersectionObserver((entries)=>{
      entries.forEach(e=>{
        if (e.target !== hero) return;
        setState(e.isIntersecting && e.intersectionRatio > 0.35);
      });
    }, {threshold: [0.1, 0.35, 0.6]});

    io.observe(hero);
    // initial
    setState(true);
  }catch(e){}
})();


/* v11: header hide on scroll direction (down = hide, up = show) */
(function(){
  try{
    const header = document.getElementById('header');
    if(!header) return;

    let lastY = window.scrollY || 0;
    let ticking = false;
    const threshold = 10; // px before toggling
    const topGuard = 24;  // always show near top

    const update = ()=>{
      ticking = false;
      const y = window.scrollY || 0;

      if (y <= topGuard){
        header.classList.remove('header--hidden');
        lastY = y;
        return;
      }

      if (y > lastY + threshold){
        header.classList.add('header--hidden');
      } else if (y < lastY - threshold){
        header.classList.remove('header--hidden');
      }

      lastY = y;
    };

    window.addEventListener('scroll', ()=>{
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }, {passive:true});
  }catch(e){}
})();

function closeAllNavDetailsSafe(){
  try{
    if (window && typeof window.closeAllNavDetails === 'function') {
      window.closeAllNavDetails();
      return;
    }
  } catch(e){}
  try{
    document.querySelectorAll('#navMenu details[open]').forEach(function(d){
      try{ d.removeAttribute('open'); }catch(e){}
    });
  } catch(e){}
}

document.addEventListener('click', (e)=>{
  const navMenu = document.getElementById('navMenu');
  if(!navMenu) return;
  const a = e.target && e.target.closest ? e.target.closest('#navMenu a') : null;
  if(a){ closeAllNavDetailsSafe(); }
});

;
;/* KAVICO_SHOP_NAV_V119 (root-safe) */
document.addEventListener('DOMContentLoaded', function(){
  try{
    var navMenu = document.getElementById('navMenu');
    if(!navMenu) return;
    // if already exists by i18n key, do nothing
    if(navMenu.querySelector('[data-i18n="t_shop_nav"]')) return;

    // determine project root safely (supports /kv27/ subfolder)
    var root = (document.documentElement && document.documentElement.getAttribute('data-root')) || '';
    if(!root){
      // fallback: derive from current path by trimming known sections
      var p = (location && location.pathname) ? location.pathname : '/';
      var cut = p.replace(/\/[^\/]*$/,'/'); // directory
      // if we are inside known folders, step back to project root
      cut = cut.replace(/\/(shop|services|blog|about|contact|faq|guide|portfolio|process|quality|compare|hub|tools|offline)\/.*$/,'/');
      root = cut;
    }
    if(root && !/\/$/.test(root)) root += '/';

    // build nav item
    var a = document.createElement('a');
    a.setAttribute('href', root + 'shop/');
    a.innerHTML = '<span data-i18n="t_shop_nav">فروشگاه</span>';

    // insert after home if found
    var home = navMenu.querySelector('a[href="./"],a[href="../"],a[href="../../"],a[href="/"]') || navMenu.querySelector('a');
    if(home && home.parentNode){ home.parentNode.insertBefore(a, home.nextSibling); }
    else navMenu.appendChild(a);
  }catch(e){}
});

;/* kavicoSeoRuntime v228 */
(function(){
  try{
    const head=document.head||document.getElementsByTagName('head')[0];
    if(!head) return;
    const cleanPath = (location.pathname||'').replace(/index\.html$/,'').replace(/\/$/,'/');
    const url = (location.origin||'') + cleanPath + (location.search||'');
    let canon=head.querySelector('link[rel="canonical"]');
    if(!canon){ canon=document.createElement('link'); canon.rel='canonical'; head.appendChild(canon); }
    canon.href=(location.origin||'') + cleanPath;
    let og=head.querySelector('meta[property="og:url"]');
    if(!og){ og=document.createElement('meta'); og.setAttribute('property','og:url'); head.appendChild(og); }
    og.setAttribute('content', (location.origin||'') + cleanPath);
  }catch(e){}
})();
