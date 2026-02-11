// === v64: Page features chunk (loaded only where needed) ===
// --- Homepage: latest articles carousel ---
(function(){
  // Fallback: ensure kavicoJoin exists even if core bundle failed to load
  window.kavicoJoin = window.kavicoJoin || function(p){
    try{
      const dr = document.documentElement.getAttribute('data-root') || './';
      const root = new URL(dr, location.href).toString();
      return new URL(String(p||''), root).toString();
    }catch(e){
      return String(p||'');
    }
  };
  var kavicoJoin = window.kavicoJoin;


  // ---- Price estimator moved to assets/js/pricing-page.js (v62) ----
// ---- Removed in v62: Knowledge hub filters (handled by hub-page.js) ----
// --- Homepage: render latest articles (carousel) ---
(function(){
  function normalizePath(p){
    if (!p) return '#';
    return String(p).replace(/index\.html$/i,'');
  }

  // Only run on pages that have the track
  var trackEl = document.getElementById('latestArticlesGrid');
  if (!trackEl) return;

  function currentLang(){
    var lang = (document.documentElement.getAttribute('lang') || 'fa').toLowerCase();
    return (lang.indexOf('en') === 0) ? 'en' : 'fa';
  }

  function pickText(item, kind, lang){
    try{
      if (!item) return '';
      if (kind === 'title') return (lang === 'en' ? (item.titleEn || '') : (item.titleFa || ''));
      if (kind === 'lead')  return (lang === 'en' ? (item.leadEn  || '') : (item.leadFa  || ''));
      return '';
    }catch(_e){ return ''; }
  }

  function buildDots(dotsEl, count){
    if (!dotsEl) return [];
    dotsEl.innerHTML = '';
    var btns = [];
    for (var i=0;i<count;i++){
      var b = document.createElement('button');
      b.className = 'articlesDot' + (i===0 ? ' is-active' : '');
      b.type = 'button';
      b.setAttribute('data-slide', String(i));
      b.setAttribute('role','tab');
      b.setAttribute('aria-current', i===0 ? 'true' : 'false');
      b.setAttribute('tabindex', i===0 ? '0' : '-1');
      // a11y label is updated after i18n runs; keep a safe default
      b.setAttribute('aria-label', (currentLang()==='en' ? ('Slide ' + (i+1)) : ('اسلاید ' + (i+1))));
      dotsEl.appendChild(b);
      btns.push(b);
    }
    return btns;
  }

  function initCarousel(){
    var wrap = document.querySelector('.articlesCarousel[data-carousel="latestArticles"]');
    if (!wrap) return;

    // If this carousel is re-initialized (e.g., on language change), clean up old timers/listeners first
    try{
      if (wrap.__latestArticlesCleanup) wrap.__latestArticlesCleanup();
    }catch(_e){}
    wrap.__latestArticlesCleanup = null;


    var prev = wrap.querySelector('.articlesNav.prev');
    var next = wrap.querySelector('.articlesNav.next');
    var dotsEl = document.getElementById('latestArticlesDots');

    var slides = Array.prototype.slice.call(trackEl.children);
    var count = slides.length;
    if (!count) return;

    var idx = 0;               // page index
    var pages = 1;
    var perView = 1;
	    var stepPx = 0;

    var timer = null;
    var autoplayMs = 6500;
    var prefersReduced = false;

    try{
      prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }catch(_e){}

    function getPerView(){
      try{
        if (window.matchMedia && window.matchMedia('(min-width: 1020px)').matches) return 3;
        if (window.matchMedia && window.matchMedia('(min-width: 680px)').matches) return 2;
      }catch(_e){}
      return 1;
    }

    function recalc(){
      perView = getPerView();
      pages = Math.max(1, Math.ceil(count / perView));
    }

    function markActive(){
      slides.forEach(function(s,k){
        var start = idx * perView;
        var end = start + perView - 1;
        s.classList.toggle('is-active', (k >= start && k <= end));
      });
    }

    function rebuildDots(){
      recalc();
      var dots = buildDots(dotsEl, pages);
      // overwrite labels for "page" semantics
      dots.forEach(function(d,k){
        try{
          var l = (document.documentElement.getAttribute('lang')||'fa').toLowerCase();
          var isEn = l.indexOf('en')===0;
          d.setAttribute('aria-label', isEn ? ('Page ' + (k+1) + ' of ' + pages) : ('صفحه ' + (k+1) + ' از ' + pages));
        }catch(_e){}
      });
      return dots;
    }

    var dots = rebuildDots();

	    function measureStep(){
	      try{
	        if (!slides || !slides.length) return 0;
	        var first = slides[0];
	        var cs = window.getComputedStyle ? window.getComputedStyle(trackEl) : null;
	        var gap = 0;
	        if (cs){
	          gap = parseFloat(cs.gap || cs.columnGap || cs.rowGap || '0') || 0;
	        }
	        var w = (first.getBoundingClientRect && first.getBoundingClientRect().width) || first.offsetWidth || 0;
	        stepPx = (w + gap) || 0;
	      }catch(_e){ stepPx = 0; }
	      return stepPx;
	    }

	    function setActive(i){
	      recalc();
	      idx = Math.max(0, Math.min(pages - 1, i));
	      measureStep();

	      // Track shift direction must respect document direction.
	      // In RTL, advancing pages should move the track to the right (positive translate),
	      // while in LTR it should move left (negative translate).
	      var dir = (document.documentElement.getAttribute('dir') || 'rtl').toLowerCase();
	      var sign = (dir === 'rtl') ? 1 : -1;
	      // Move by full "pages" (perView cards). Using px avoids drift with gap/padding.
	      if (stepPx > 0){
	        var offset = idx * perView * stepPx * sign;
	        trackEl.style.transform = 'translate3d(' + offset + 'px,0,0)';
	      }else{
	        var x = sign * (idx * 100);
	        trackEl.style.transform = 'translateX(' + x + '%)';
	      }

      markActive();

      dots.forEach(function(d,k){
        var active = (k === idx);
        d.classList.toggle('is-active', active);
        d.setAttribute('aria-current', active ? 'true' : 'false');
        d.setAttribute('tabindex', active ? '0' : '-1');
      });
    }

    function go(delta){ setActive(idx + delta); }

    function stop(){
      if (timer){ clearInterval(timer); timer=null; }
    }
    function start(){
      if (prefersReduced) return;
      stop();
      timer = setInterval(function(){ go(1); }, autoplayMs);
    }

    // controls (named handlers so we can safely remove them on re-init)
    function onPrevClick(){ stop(); go(-1); start(); }
    function onNextClick(){ stop(); go(1); start(); }

    // In RTL, some browsers can retarget click when a parent uses pointer capture.
    // Stop swipe handlers from ever seeing pointerdown from the controls.
    function onControlPointerDown(e){
      try{ if (e && e.stopPropagation) e.stopPropagation(); }catch(_e){}
    }

    if (prev) prev.addEventListener('click', onPrevClick);
    if (next) next.addEventListener('click', onNextClick);
    if (prev) prev.addEventListener('pointerdown', onControlPointerDown);
    if (next) next.addEventListener('pointerdown', onControlPointerDown);

    function onDotsClick(e){
      var t = e.target && e.target.closest ? e.target.closest('button[data-slide]') : null;
      if (!t) return;
      var n = parseInt(t.getAttribute('data-slide') || '0', 10);
      stop(); setActive(n); start();
    }
    if (dotsEl){
      dotsEl.addEventListener('click', onDotsClick);
      dotsEl.addEventListener('pointerdown', onControlPointerDown);
    }

    // Keyboard on wrapper
    function onKeydown(e){
      var k = e.key;
      if (k !== 'ArrowLeft' && k !== 'ArrowRight' && k !== 'Home' && k !== 'End') return;
      e.preventDefault();

      var dir = (document.documentElement.getAttribute('dir') || 'rtl').toLowerCase();
      var leftIsPrev = (dir === 'rtl') ? false : true; // rtl reverses semantics

      if (k === 'Home') { stop(); setActive(0); start(); return; }
      if (k === 'End')  { stop(); setActive(pages-1); start(); return; }

      if (k === 'ArrowLeft')  { stop(); go(leftIsPrev ? -1 : 1); start(); }
      if (k === 'ArrowRight') { stop(); go(leftIsPrev ? 1 : -1); start(); }
    }
    wrap.addEventListener('keydown', onKeydown);

    // Swipe / drag
    var down = false, startX = 0, lastX = 0;
    var pointerId = null;

    function isControlTarget(e){
      try{
        var t = e && e.target;
        if (!t) return false;
        if (t.closest) return !!t.closest('.articlesNav, .articlesDots, .articlesDot');
      }catch(_e){}
      return false;
    }

    function onDown(e){
      // Clicking nav/dots should never be hijacked by the swipe handler.
      // On some browsers (and more often in RTL), pointer capture can cause
      // button clicks to be retargeted to the wrapper, making the buttons feel
      // "dead". We simply skip swipe handling for control targets.
      if (isControlTarget(e)) return;
      try{
        pointerId = e.pointerId;
        wrap.setPointerCapture(pointerId);
      }catch(_e){}
      down = true;
      startX = e.clientX || 0;
      lastX = startX;
      stop();
    }
    function onMove(e){
      if (!down) return;
      lastX = e.clientX || lastX;
    }
    function onUp(){
      if (!down) return;
      down = false;
      var dx = (lastX - startX);
	      if (Math.abs(dx) > 42){
	        // Keep physical gesture consistent in both directions:
	        // swipe right => previous, swipe left => next.
	        go(dx > 0 ? -1 : 1);
	      }
      start();
      try{
        if (pointerId != null) wrap.releasePointerCapture(pointerId);
      }catch(_e){}
      pointerId = null;
    }

    wrap.addEventListener('pointerdown', onDown, { passive: true });
    wrap.addEventListener('pointermove', onMove, { passive: true });
    wrap.addEventListener('pointerup', onUp, { passive: true });
    wrap.addEventListener('pointercancel', onUp, { passive: true });

    // Pause on hover/focus
    wrap.addEventListener('mouseenter', stop);
    wrap.addEventListener('mouseleave', start);
    wrap.addEventListener('focusin', stop);
    wrap.addEventListener('focusout', start);

    // Update dots/pages on resize (named handler so we can remove it on re-init)
    var rAF = 0;
    function onResize(){
      cancelAnimationFrame(rAF);
      rAF = requestAnimationFrame(function(){
        var oldPages = pages;
        dots = rebuildDots();
        if (idx >= pages) idx = pages - 1;
        // keep active page clamped
        setActive(idx);
      });
    }
    window.addEventListener('resize', onResize, { passive: true });

    // Cleanup hook (used when carousel re-renders)
    wrap.__latestArticlesCleanup = function(){
      try{ stop(); }catch(_e){}
      try{ cancelAnimationFrame(rAF); }catch(_e){}
      try{ if (prev) prev.removeEventListener('click', onPrevClick); }catch(_e){}
      try{ if (next) next.removeEventListener('click', onNextClick); }catch(_e){}
      try{ if (prev) prev.removeEventListener('pointerdown', onControlPointerDown); }catch(_e){}
      try{ if (next) next.removeEventListener('pointerdown', onControlPointerDown); }catch(_e){}
      try{ if (dotsEl) dotsEl.removeEventListener('click', onDotsClick); }catch(_e){}
      try{ if (dotsEl) dotsEl.removeEventListener('pointerdown', onControlPointerDown); }catch(_e){}
      try{ wrap.removeEventListener('keydown', onKeydown); }catch(_e){}

      try{ wrap.removeEventListener('pointerdown', onDown); }catch(_e){}
      try{ wrap.removeEventListener('pointermove', onMove); }catch(_e){}
      try{ wrap.removeEventListener('pointerup', onUp); }catch(_e){}
      try{ wrap.removeEventListener('pointercancel', onUp); }catch(_e){}

      try{ wrap.removeEventListener('mouseenter', stop); }catch(_e){}
      try{ wrap.removeEventListener('mouseleave', start); }catch(_e){}
      try{ wrap.removeEventListener('focusin', stop); }catch(_e){}
      try{ wrap.removeEventListener('focusout', start); }catch(_e){}

      try{ window.removeEventListener('resize', onResize); }catch(_e){}
      wrap.__latestArticlesCleanup = null;
    };

    // Hide controls if not needed
    recalc();
    if (pages <= 1){
      if (prev) prev.setAttribute('hidden','');
      if (next) next.setAttribute('hidden','');
      if (dotsEl) dotsEl.setAttribute('hidden','');
    }

    setActive(0);
    start();
  }

  function renderLatestArticles(){
    // If articles data hasn't loaded yet, retry briefly (order differs across pages)
    if (!Array.isArray(window.KAVIAN_ARTICLES) || !window.KAVIAN_ARTICLES.length){
      // In FA (RTL) the i18n payload can be heavier, and on slower devices deferred
      // scripts might not hydrate instantly. Be a little more patient before giving up.
      renderLatestArticles.__tries = (renderLatestArticles.__tries||0) + 1;
      if (renderLatestArticles.__tries <= 80){
        setTimeout(renderLatestArticles, 120);
      } else {
        try{ var emptyEl = document.getElementById('latestArticlesEmpty'); if (emptyEl) emptyEl.hidden = false; }catch(e){}
      }
      return;
    }
    var list = window.KAVIAN_ARTICLES;
    var emptyEl = document.getElementById('latestArticlesEmpty');

    if (!Array.isArray(list) || !list.length){
      if (emptyEl) emptyEl.hidden = false;
      return;
    }
    if (emptyEl) emptyEl.hidden = true;

    var lang = currentLang();

    var items = list.slice().sort(function(a,b){
      var da = (a && a.date) ? String(a.date) : '';
      var db = (b && b.date) ? String(b.date) : '';
      return db.localeCompare(da);
    }).slice(0,6); // more slides => feels like a real slider

    trackEl.innerHTML = '';
    trackEl.classList.add('articlesTrack--js');

    items.forEach(function(item){
      var href = normalizePath(item.path);

      var slide = document.createElement('article');
      slide.className = 'article-card article-slide';
      slide.setAttribute('role','listitem');

      var link = document.createElement('a');
      link.href = href;
      link.className = 'article-link';

      var media = document.createElement('div');
      media.className = 'article-media';

      var picture = document.createElement('picture');
      if (item.imgWebp){
        var srcW = document.createElement('source');
        srcW.type = 'image/webp';
        srcW.srcset = item.imgWebp;
        picture.appendChild(srcW);
      }
      var img = document.createElement('img');
      img.loading = 'lazy';
      img.decoding = 'async';
      img.setAttribute('fetchpriority','low');
      img.alt = pickText(item,'title',lang) || (lang==='en' ? 'Article' : 'مقاله');
      img.src = item.imgJpg || item.imgWebp || '';
      picture.appendChild(img);
      media.appendChild(picture);

      var body = document.createElement('div');
      body.className = 'article-body';

      var h3 = document.createElement('h3');
      h3.className = 'article-title';
      var tSpan = document.createElement('span');
      if (item.titleKey) tSpan.setAttribute('data-i18n', item.titleKey);
      tSpan.textContent = pickText(item,'title',lang);
      h3.appendChild(tSpan);

      var p = document.createElement('p');
      p.className = 'article-lead';
      var lSpan = document.createElement('span');
      if (item.leadKey) lSpan.setAttribute('data-i18n', item.leadKey);
      lSpan.textContent = pickText(item,'lead',lang);
      p.appendChild(lSpan);

      var meta = document.createElement('div');
      meta.className = 'article-meta';
      var more = document.createElement('span');
      more.className = 'article-more';
      more.textContent = (lang==='en' ? 'Read' : 'مطالعه');
      meta.appendChild(more);
      var arrow = document.createElement('span');
      arrow.textContent = '↗';
      arrow.setAttribute('aria-hidden','true');
      meta.appendChild(arrow);

      body.appendChild(h3);
      body.appendChild(p);
      body.appendChild(meta);

      link.appendChild(media);
      link.appendChild(body);
      slide.appendChild(link);

      trackEl.appendChild(slide);
    });

    // translate injected nodes
    try{ if (typeof window.applyI18n === 'function') window.applyI18n(); }catch(e){}
    initCarousel();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderLatestArticles, { once: true });
  } else {
    renderLatestArticles();
  }

  // Extra safety: if something delayed article hydration, try once more after full load.
  try{
    window.addEventListener('load', function(){
      try{
        if (trackEl && (!trackEl.children || trackEl.children.length === 0)){
          renderLatestArticles.__tries = 0;
          renderLatestArticles();
        }
      }catch(_e){}
    }, { once: true });
  }catch(_e){}

  // Re-render on language toggle so titles/descriptions update
  try{ window.addEventListener('kavico:langchange', function(){ try{ renderLatestArticles.__tries = 0; renderLatestArticles(); }catch(e){} }); }catch(e){}
})();

/* Article TOC: build from headings + smooth scroll + i18n sync */
(function(){
  function normText(t){
    return (t || '').replace(/\s+/g, ' ').trim();
  }

  function isEn(){
    try{
      return (document.documentElement.getAttribute('lang') || 'fa').toLowerCase().indexOf('en') === 0;
    }catch(_e){ return false; }
  }

  function ensureTOCShell(articleBody){
    var toc = document.querySelector('.article-toc[data-toc="article"]');
    if (toc) return toc;
    if (!articleBody) return null;

    // Progressive enhancement: inject a minimal TOC container.
    toc = document.createElement('details');
    toc.className = 'article-toc';
    toc.setAttribute('data-toc','article');

    try{
      // Open by default on desktop (better UX), closed on mobile.
      toc.open = !!(window.matchMedia && window.matchMedia('(min-width: 900px)').matches);
    }catch(_e){}

    var summary = document.createElement('summary');
    summary.className = 'toc-summary';
    summary.textContent = isEn() ? 'Table of contents' : 'فهرست مطالب';
    toc.appendChild(summary);

    var ol = document.createElement('ol');
    ol.className = 'toc-list';
    ol.setAttribute('data-toc-list','');
    toc.appendChild(ol);

    // Insert as the first thing in the article body.
    articleBody.insertBefore(toc, articleBody.firstChild);
    return toc;
  }

  function buildArticleTOC(){
    var scope = document.querySelector('.article-body');
    if(!scope) return;

    var headings = Array.prototype.slice.call(scope.querySelectorAll('h2, h3'))
      .filter(function(h){ return h && (h.id || normText(h.textContent)) && !h.closest('.article-toc'); });

    // If headings are too few, hide any existing TOC and bail.
    if (headings.length < 2){
      var old = document.querySelector('.article-toc[data-toc="article"]');
      if (old) old.hidden = true;
      return;
    }

    var toc = ensureTOCShell(scope);
    if(!toc) return;
    toc.hidden = false;

    // Keep summary text in sync with language toggles.
    try{
      var s = toc.querySelector('summary');
      if (s) s.textContent = isEn() ? 'Table of contents' : 'فهرست مطالب';
    }catch(_e){}

    var list = toc.querySelector('[data-toc-list]') || toc.querySelector('.toc-list');
    if(!list) return;

    // Assign stable ids if missing
    var seq = 1;
    headings.forEach(function(h){
      if(!h.id){
        h.id = 'section-' + (seq++);
      }
    });

    // Rebuild list (so it matches current language)
    list.innerHTML = '';
    var count = 0;

    headings.forEach(function(h){
      var text = normText(h.textContent);
      if(!text) return;

      var li = document.createElement('li');
      var a  = document.createElement('a');
      a.setAttribute('href', '#' + h.id);
      a.textContent = text;
      li.appendChild(a);
      list.appendChild(li);
      count++;
    });

    // Hide TOC if it would be silly (0/1 item)
    toc.hidden = (count < 2);
  }

  function updateReadTime(){
    var article = document.querySelector('.article');
    if (!article) return;
    var body = article.querySelector('.article-body');
    var meta = article.querySelector('.article-header .article-meta');
    if (!body || !meta) return;

    var txt = normText(body.textContent || '');
    if (!txt) return;

    // Rough estimate: 190 wpm works decently for both fa/en.
    var words = txt.split(/\s+/).filter(Boolean).length;
    var minutes = Math.max(1, Math.ceil(words / 190));

    var el = meta.querySelector('[data-readtime]');
    if (!el){
      el = document.createElement('span');
      el.className = 'meta-item meta-readtime';
      el.setAttribute('data-readtime','');
      meta.appendChild(el);
    }
    el.textContent = isEn() ? ('Reading time: ' + minutes + ' min') : ('زمان مطالعه: ' + minutes + ' دقیقه');
  }

  function smoothScrollToHash(hash){
    if(!hash || hash.length < 2) return;
    var id = '';
    try{ id = decodeURIComponent(hash.slice(1)); }catch(e){ id = hash.slice(1); }
    if(!id) return;

    var el = document.getElementById(id);
    if(!el) return;

    var header = document.querySelector('header.header, .header, header');
    var offset = header ? (Math.ceil(header.getBoundingClientRect().height) + 12) : 0;

    try{
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if(offset){
        window.setTimeout(function(){ window.scrollBy(0, -offset); }, 0);
      }
    }catch(e){
      location.hash = '#' + id;
    }
  }

  function wireTOCClicks(){
    document.addEventListener('click', function(e){
      var a = e.target && e.target.closest ? e.target.closest('.article-toc a[href^="#"]') : null;
      if(!a) return;

      var href = a.getAttribute('href') || '';
      if(href.charAt(0) !== '#') return;

      e.preventDefault();

      // Update URL without a hard jump
      try{
        if(history && history.pushState){
          history.pushState(null, '', href);
        }else{
          location.hash = href;
        }
      }catch(_e){}

      smoothScrollToHash(href);
    }, { passive: false });
  }

  function init(){
    buildArticleTOC();
    updateReadTime();
    wireTOCClicks();

    // If page opened with a hash, respect it (with header offset)
    if(location && location.hash){
      window.setTimeout(function(){ smoothScrollToHash(location.hash); }, 60);
    }
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', init);
  }else{
    init();
  }

  // Rebuild on language updates so TOC text follows headings
  window.addEventListener('kavico:langchange', function(){ window.setTimeout(function(){ buildArticleTOC(); updateReadTime(); }, 80); });
  window.addEventListener('kavico:i18n-applied', function(){ window.setTimeout(function(){ buildArticleTOC(); updateReadTime(); }, 0); });
})();



// --- v48: Related cards: add CTA button + keep it translated ---
(function(){
  // v63: feature gating - only run where post cards exist
  if (!document.querySelector('.posts-grid .post-card')) return;
  function ensurePostCardButtons(){
    try{
      var cards = document.querySelectorAll('.posts-grid .post-card');
      if (!cards || !cards.length) return;
      cards.forEach(function(card){
        if (!card || card.querySelector('.post-card-btn')) return;
        var inner = card.querySelector('.post-card-inner') || card;
        var footer = document.createElement('div');
        footer.className = 'post-card-footer';
        var btn = document.createElement('span');
        btn.className = 'post-card-btn';
        btn.setAttribute('data-i18n', 't_read_article');
        btn.textContent = 'مطالعه مقاله';
        footer.appendChild(btn);
        inner.appendChild(footer);
      });
    }catch(e){}
  }

  if (document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', ensurePostCardButtons);
  } else {
    ensurePostCardButtons();
  }

  // If language changes, text inside the CTA should translate too
  try{ window.addEventListener('kavico:i18n-applied', ensurePostCardButtons); }catch(e){}
})();





// --- v58: Service pages – auto render related articles (cluster linking) ---
(function(){
  // v63: feature gating - only run on pages that include service related grid
  if (!document.getElementById('serviceRelatedGrid')) return;
  function normalizePath(p){
    if (!p) return '#';
    return String(p).replace(/index\.html$/i,'');
  }

  function deriveTagsFromPath(p){
    var s = String(p||'').toLowerCase();
    var tags = [];
    function add(t){ if (tags.indexOf(t)===-1) tags.push(t); }

    if (s.indexOf('pvd') !== -1) add('pvd');
    if (s.indexOf('abs') !== -1 || s.indexOf('pp') !== -1 || s.indexOf('plastic') !== -1) add('materials');
    if (s.indexOf('glass') !== -1 || s.indexOf('crystal') !== -1) add('materials');
    if (s.indexOf('surface') !== -1 || s.indexOf('prep') !== -1) add('surface');
    if (s.indexOf('care') !== -1 || s.indexOf('clean') !== -1 || s.indexOf('fingerprint') !== -1 || s.indexOf('durability') !== -1) add('care');
    if (s.indexOf('nickel') !== -1 || s.indexOf('chrome') !== -1 || s.indexOf('plating') !== -1) add('plating');
    if (s.indexOf('polish') !== -1 || s.indexOf('polishing') !== -1) add('polishing');

    if (!tags.length) add('other');
    return tags;
  }

  function buildCard(a){
    var card = document.createElement('a');
    card.className = 'card card-link post-card';
    card.href = kavicoJoin(normalizePath(a.path || a.href || a.url || ''));

    var media = document.createElement('div');
    media.className = 'card-media zoom-wrap';

    var pic = document.createElement('picture');
    if (a.imgWebp){
      var srcW = document.createElement('source');
      srcW.type = 'image/webp';
      srcW.srcset = kavicoJoin(a.imgWebp);
      pic.appendChild(srcW);
    }
    var img = document.createElement('img');
    img.loading = 'lazy';
    img.decoding = 'async';
    img.setAttribute('fetchpriority','low');
    img.setAttribute('data-i18n-alt','alt_brand');
    img.alt = '';
    img.width = 1200;
    img.height = 675;
    img.src = kavicoJoin(a.imgJpg || a.imgWebp || '');
    pic.appendChild(img);
    media.appendChild(pic);

    var body = document.createElement('div');
    body.className = 'card-body';

    var h3 = document.createElement('h3');
    var tSpan = document.createElement('span');
    if (a.titleKey) tSpan.setAttribute('data-i18n', a.titleKey);
    h3.appendChild(tSpan);

    var p = document.createElement('p');
    var lSpan = document.createElement('span');
    if (a.leadKey) lSpan.setAttribute('data-i18n', a.leadKey);
    p.appendChild(lSpan);

    var meta = document.createElement('div');
    meta.className = 'mini-meta';
    var d = document.createElement('span');
    if (a.date) d.setAttribute('data-iso-date', a.date);
    meta.appendChild(d);

    body.appendChild(h3);
    body.appendChild(p);
    body.appendChild(meta);

    card.appendChild(media);
    card.appendChild(body);
    return card;
  }

  function renderServiceRelated(){
    var grid = document.getElementById('serviceRelatedGrid');
    if (!grid) return;

    var tag = (grid.getAttribute('data-related-tag') || 'pvd').toLowerCase();
    var list = window.KAVIAN_ARTICLES;
    if (!Array.isArray(list) || !list.length) return;

    var currentPath = (location.pathname || '').replace(/\/index\.html$/i,'');
    var items = list.slice().sort(function(a,b){
      var da = (a && a.date) ? String(a.date) : '';
      var db = (b && b.date) ? String(b.date) : '';
      return db.localeCompare(da);
    });

    var filtered = items.filter(function(a){
      var p = String(a.path || '');
      var href = normalizePath(p);
      if (href && currentPath && href.indexOf(currentPath) !== -1) return false;
      var tags = deriveTagsFromPath(p);
      if (tag === 'plating') return tags.indexOf('plating') !== -1;
      if (tag === 'polishing') return tags.indexOf('polishing') !== -1;
      if (tag === 'pvd') return tags.indexOf('pvd') !== -1;
      return tags.indexOf(tag) !== -1;
    });

    // Fallback if we don't have enough content yet for this cluster
    if (filtered.length < 3) {
      filtered = items.filter(function(a){
        var p = String(a.path || '');
        var href = normalizePath(p);
        if (href && currentPath && href.indexOf(currentPath) !== -1) return false;
        return true;
      });
    }

    grid.innerHTML = '';
    filtered.slice(0,6).forEach(function(a){
      grid.appendChild(buildCard(a));
    });

    try{ if (typeof window.applyI18n === 'function') window.applyI18n(); }catch(e){}
    if (typeof window.formatISODate === 'function'){
      try{
        var lang = (document.documentElement.getAttribute('lang') || 'fa').toLowerCase().startsWith('en') ? 'en' : 'fa';
        grid.querySelectorAll('[data-iso-date]').forEach(function(el){
          el.textContent = window.formatISODate(el.getAttribute('data-iso-date'), lang);
        });
      }catch(_e){}
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderServiceRelated);
  else renderServiceRelated();
})();



// --- v65: Upgrade blog/related grids to a pro slider (based on blog-slider.html) ---
function enhanceBlogSliders(root){
  try{
    var scope = root || document;
    var grids = Array.prototype.slice.call(scope.querySelectorAll('.posts-grid, .related-posts-grid'));
    if (!grids.length) return;

    grids.forEach(function(grid){
      try{
        if (!grid || grid.__kavSliderReady) return;
        if (grid.closest && grid.closest('.kavBlogSlider')) return;

        // Don't convert the main blog listing into a slider.
        // Users want to scan a grid, not play "find the next button" for 20+ posts.
        if (grid.id === 'postsGrid' || grid.getAttribute('data-no-slider') === 'true') return;

        var cards = Array.prototype.slice.call(grid.children).filter(function(n){ return n && n.nodeType === 1; });
        if (cards.length <= 3) return; // keep grid when small

        // Build slider shell (progressive enhancement)
        var wrap = document.createElement('div');
        wrap.className = 'kavBlogSlider';
        wrap.setAttribute('data-slider','blog');

        var viewport = document.createElement('div');
        viewport.className = 'kavBlogViewport';

        var controls = document.createElement('div');
        controls.className = 'kavBlogControls';

        var prev = document.createElement('button');
        prev.type = 'button';
        prev.className = 'kavBlogNav prev';
        prev.setAttribute('aria-label', (document.documentElement.lang||'fa').toLowerCase().startsWith('en') ? 'Previous' : 'قبلی');
        prev.innerHTML = '<span aria-hidden="true">‹</span>';

        var next = document.createElement('button');
        next.type = 'button';
        next.className = 'kavBlogNav next';
        next.setAttribute('aria-label', (document.documentElement.lang||'fa').toLowerCase().startsWith('en') ? 'Next' : 'بعدی');
        next.innerHTML = '<span aria-hidden="true">›</span>';

        var dots = document.createElement('div');
        dots.className = 'kavBlogDots';

        controls.appendChild(prev);
        controls.appendChild(next);

        // Replace grid with wrap
        var parent = grid.parentNode;
        parent.insertBefore(wrap, grid);
        viewport.appendChild(grid);
        wrap.appendChild(viewport);
        wrap.appendChild(controls);
        wrap.appendChild(dots);

        // Turn the grid into a track
        grid.classList.add('kavBlogTrack');
        grid.__kavSliderReady = true;

        // Slider runtime
        (function initKavBlogSlider(){
          var idx = 0;
          var perView = 1;
          var pages = 1;
          var stepPx = 0;
          var down = false, startX = 0, lastX = 0;

          function getPerView(){
            try{
              if (window.matchMedia && window.matchMedia('(min-width: 1020px)').matches) return 3;
              if (window.matchMedia && window.matchMedia('(min-width: 680px)').matches) return 2;
            }catch(_e){}
            return 1;
          }

          function recalc(){
            perView = getPerView();
            cards = Array.prototype.slice.call(grid.children).filter(function(n){ return n && n.nodeType === 1; });
            pages = Math.max(1, Math.ceil(cards.length / perView));
          }

          function measureStep(){
            try{
              if (!cards || !cards.length) return 0;
              var first = cards[0];
              var cs = window.getComputedStyle ? window.getComputedStyle(grid) : null;
              var gap = cs ? (parseFloat(cs.gap || cs.columnGap || cs.rowGap || '0') || 0) : 0;
              var w = (first.getBoundingClientRect && first.getBoundingClientRect().width) || first.offsetWidth || 0;
              stepPx = (w + gap) || 0;
            }catch(_e){ stepPx = 0; }
            return stepPx;
          }

          function buildDots(){
            dots.innerHTML = '';
            for (var i=0;i<pages;i++){
              var b = document.createElement('button');
              b.type = 'button';
              b.className = 'kavBlogDot' + (i===0 ? ' is-active' : '');
              b.setAttribute('data-slide', String(i));
              b.setAttribute('aria-current', i===0 ? 'true' : 'false');
              b.setAttribute('aria-label', (document.documentElement.lang||'fa').toLowerCase().startsWith('en') ? ('Page ' + (i+1)) : ('صفحه ' + (i+1)));
              dots.appendChild(b);
            }
          }

          function setActive(i){
            recalc();
            idx = Math.max(0, Math.min(pages - 1, i));
            measureStep();

            // Same rationale as homepage carousel: respect document direction.
            var dir = (document.documentElement.getAttribute('dir') || 'rtl').toLowerCase();
            var sign = (dir === 'rtl') ? 1 : -1;
            if (stepPx > 0){
              var offset = idx * perView * stepPx * sign;
              grid.style.transform = 'translate3d(' + offset + 'px,0,0)';
            }else{
              grid.style.transform = 'translateX(' + (sign * (idx * 100)) + '%)';
            }

            var btns = Array.prototype.slice.call(dots.querySelectorAll('button[data-slide]'));
            btns.forEach(function(d,k){
              var active = (k === idx);
              d.classList.toggle('is-active', active);
              d.setAttribute('aria-current', active ? 'true' : 'false');
            });

            try{ prev.disabled = (idx <= 0); next.disabled = (idx >= pages - 1); }catch(_e){}
          }

          function go(delta){ setActive(idx + delta); }

          function onPrev(){ go(-1); }
          function onNext(){ go(1); }
          function onDotsClick(e){
            var t = e.target && e.target.closest ? e.target.closest('button[data-slide]') : null;
            if (!t) return;
            var n = parseInt(t.getAttribute('data-slide') || '0', 10);
            setActive(n);
          }

          function isControlTarget(e){
            try{
              var t = e && e.target;
              if (!t) return false;
              if (t.closest) return !!t.closest('.kavBlogNav, .kavBlogDots, .kavBlogDot');
            }catch(_e){}
            return false;
          }

          function onDown(e){
            // Clicking controls shouldn't start a swipe gesture (esp. in RTL)
            if (isControlTarget(e)) return;
            down = true; startX = e.clientX || 0; lastX = startX;
          }
          function onMove(e){ if (!down) return; lastX = e.clientX || lastX; }
          function onUp(){
            if (!down) return;
            down = false;
            var dx = (lastX - startX);
            if (Math.abs(dx) > 42){ go(dx > 0 ? -1 : 1); }
          }

          var rAF = 0;
          function onResize(){
            cancelAnimationFrame(rAF);
            rAF = requestAnimationFrame(function(){
              recalc();
              buildDots();
              if (idx >= pages) idx = pages - 1;
              setActive(idx);
            });
          }

          prev.addEventListener('click', onPrev);
          next.addEventListener('click', onNext);
          dots.addEventListener('click', onDotsClick);
          wrap.addEventListener('pointerdown', onDown, {passive:true});
          wrap.addEventListener('pointermove', onMove, {passive:true});
          wrap.addEventListener('pointerup', onUp, {passive:true});
          wrap.addEventListener('pointercancel', onUp, {passive:true});
          window.addEventListener('resize', onResize, {passive:true});

          recalc();
          buildDots();
          setActive(0);

          // When only one page, hide controls
          if (pages <= 1){
            try{ controls.style.display = 'none'; dots.style.display = 'none'; }catch(_e){}
          }
        })();

      }catch(_e){}
    });
  }catch(_e){}
}

document.addEventListener('DOMContentLoaded', function(){
  // let other renderers populate first
  setTimeout(function(){ enhanceBlogSliders(document); }, 60);
});

// --- v66: Blog listing controls (search / filter / sort) ---
(function(){
  var grid = document.getElementById('postsGrid');
  if (!grid) return;
  // keep blog listing as a grid
  try{ grid.setAttribute('data-no-slider','true'); }catch(_e){}

  function isEn(){
    try{ return (document.documentElement.getAttribute('lang')||'fa').toLowerCase().indexOf('en')===0; }catch(_e){ return false; }
  }

  function qs(){
    try{ return new URLSearchParams(location.search||''); }catch(_e){ return { get:function(){return null;} }; }
  }

  function slug(s){
    s = String(s||'');
    s = s.replace(/[#?].*$/,'');
    s = s.replace(/\/index\.html$/i,'');
    // last non-empty segment
    var parts = s.split('/').filter(Boolean);
    return (parts[parts.length-1]||'').toLowerCase();
  }

  function tagsFromHref(href){
    var s = String(href||'').toLowerCase();
    var out = [];
    function add(t){ if (out.indexOf(t)===-1) out.push(t); }
    if (s.indexOf('pvd') !== -1) add('pvd');
    if (/(nickel|chrome|plating|zamak)/.test(s)) add('plating');
    if (/(polish|polishing|mirror|satin)/.test(s)) add('polishing');
    if (/(anodiz|ecoat|electrostatic|thermal|spray|phoretic|other-coating)/.test(s)) add('methods');
    if (!out.length) add('other');
    return out;
  }

  function labelTag(t){
    var en = isEn();
    if (t==='all') return en ? 'All' : 'همه';
    if (t==='pvd') return 'PVD';
    if (t==='plating') return en ? 'Plating' : 'آبکاری';
    if (t==='polishing') return en ? 'Polishing' : 'پرداخت';
    if (t==='methods') return en ? 'Other methods' : 'روش‌ها';
    return en ? 'Other' : 'سایر';
  }

  function labelSort(v){
    var en = isEn();
    if (v==='new') return en ? 'Newest' : 'جدیدترین';
    if (v==='old') return en ? 'Oldest' : 'قدیمی‌ترین';
    if (v==='az')  return en ? 'Title (A→Z)' : 'عنوان (الف)';
    if (v==='za')  return en ? 'Title (Z→A)' : 'عنوان (ی)';
    return en ? 'Sort' : 'مرتب‌سازی';
  }

  function pickText(card){
    try{ return (card.textContent || '').replace(/\s+/g,' ').trim(); }catch(_e){ return ''; }
  }

  function byTitle(a,b){
    var ta = pickText(a.querySelector('h3')||a);
    var tb = pickText(b.querySelector('h3')||b);
    return ta.localeCompare(tb);
  }

  var state = {
    q: '',
    tag: 'all',
    sort: 'new'
  };

  function buildControls(){
    if (document.querySelector('.blog-controls[data-blog-controls]')) return;

    var wrap = document.createElement('div');
    wrap.className = 'blog-controls';
    wrap.setAttribute('data-blog-controls','');

    var row = document.createElement('div');
    row.className = 'blog-controls-row';

    var search = document.createElement('input');
    search.type = 'search';
    search.className = 'blog-search';
    search.setAttribute('autocomplete','off');
    search.setAttribute('inputmode','search');
    search.placeholder = isEn() ? 'Search articles…' : 'جستجو در مقالات…';

    var sort = document.createElement('select');
    sort.className = 'blog-sort';
    [['new'],['old'],['az'],['za']].forEach(function(o){
      var opt = document.createElement('option');
      opt.value = o[0];
      opt.textContent = labelSort(o[0]);
      sort.appendChild(opt);
    });

    var count = document.createElement('div');
    count.className = 'blog-count';
    count.setAttribute('data-blog-count','');

    row.appendChild(search);
    row.appendChild(sort);
    row.appendChild(count);

    var filters = document.createElement('div');
    filters.className = 'blog-filters';
    filters.setAttribute('role','tablist');

    ['all','pvd','plating','polishing','methods'].forEach(function(t){
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tag-chip blog-chip' + (t==='all' ? ' is-active' : '');
      b.setAttribute('data-tag', t);
      b.setAttribute('role','tab');
      b.setAttribute('aria-selected', t==='all' ? 'true' : 'false');
      b.textContent = labelTag(t);
      filters.appendChild(b);
    });

    wrap.appendChild(row);
    wrap.appendChild(filters);

    // Insert above the grid
    var parent = grid.parentNode;
    parent.insertBefore(wrap, grid);

    // wiring
    search.addEventListener('input', function(){ state.q = (search.value||'').trim(); applyAll(); syncUrl(); });
    sort.addEventListener('change', function(){ state.sort = sort.value || 'new'; applyAll(); syncUrl(); });
    filters.addEventListener('click', function(e){
      var btn = e.target && e.target.closest ? e.target.closest('button[data-tag]') : null;
      if (!btn) return;
      state.tag = btn.getAttribute('data-tag') || 'all';
      Array.prototype.slice.call(filters.querySelectorAll('button[data-tag]')).forEach(function(x){
        var on = (x.getAttribute('data-tag') === state.tag);
        x.classList.toggle('is-active', on);
        x.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      applyAll();
      syncUrl();
    });
  }

  function attachMeta(){
    var items = Array.isArray(window.KAVIAN_ARTICLES) ? window.KAVIAN_ARTICLES : [];
    if (!items.length) return;
    var map = {};
    items.forEach(function(a){ map[slug(a.path)] = a; });

    Array.prototype.slice.call(grid.querySelectorAll(':scope > a')).forEach(function(card){
      var s = slug(card.getAttribute('href')||'');
      var meta = map[s];
      if (meta && meta.date) card.dataset.date = meta.date;
      var tags = tagsFromHref(card.getAttribute('href')||'');
      card.dataset.tags = tags.join(',');

      // Optional mini-meta (date + primary tag) for faster scanning.
      try{
        var body = card.querySelector('.card-body');
        if (!body) return;
        var anchor = body.querySelector('.link-more') || body.lastElementChild;
        var mm = body.querySelector('.mini-meta');
        if (!mm){
          mm = document.createElement('div');
          mm.className = 'mini-meta';
          body.insertBefore(mm, anchor);
        }
        if (meta && meta.date && !mm.querySelector('[data-iso-date]')){
          var d = document.createElement('span');
          d.className = 'mini-date';
          d.setAttribute('data-iso-date', meta.date);
          try{ if (typeof window.formatISODate === 'function') d.textContent = window.formatISODate(meta.date, isEn() ? 'en' : 'fa'); }catch(_e){}
          mm.appendChild(d);
        }
        var primary = tags[0] || 'other';
        if (!mm.querySelector('.mini-tag')){
          var t = document.createElement('span');
          t.className = 'mini-tag';
          t.textContent = labelTag(primary);
          mm.appendChild(t);
        }else{
          // refresh label in case language changed
          mm.querySelector('.mini-tag').textContent = labelTag(primary);
        }
      }catch(_e){}
    });
  }

  function setCount(n, total){
    var el = document.querySelector('[data-blog-count]');
    if (!el) return;
    if (isEn()) el.textContent = n + ' / ' + total + ' articles';
    else el.textContent = n + ' از ' + total + ' مقاله';
  }

  function applyFilters(){
    var cards = Array.prototype.slice.call(grid.querySelectorAll(':scope > a'));
    var total = cards.length;
    var q = (state.q||'').toLowerCase();
    var tag = state.tag || 'all';
    var shown = 0;

    cards.forEach(function(card){
      var ok = true;
      if (tag !== 'all'){
        var t = String(card.dataset.tags||'');
        ok = t.split(',').indexOf(tag) !== -1;
      }
      if (ok && q){
        var txt = pickText(card).toLowerCase();
        ok = txt.indexOf(q) !== -1;
      }
      card.hidden = !ok;
      if (ok) shown++;
    });

    setCount(shown, total);
    return { shown: shown, total: total };
  }

  function applySort(){
    var cards = Array.prototype.slice.call(grid.querySelectorAll(':scope > a'));
    var visible = cards.filter(function(c){ return !c.hidden; });
    var mode = state.sort || 'new';

    function dateVal(c){
      var d = c.dataset.date || '';
      return String(d);
    }

    if (mode === 'new'){
      visible.sort(function(a,b){ return dateVal(b).localeCompare(dateVal(a)); });
    } else if (mode === 'old'){
      visible.sort(function(a,b){ return dateVal(a).localeCompare(dateVal(b)); });
    } else if (mode === 'az'){
      visible.sort(byTitle);
    } else if (mode === 'za'){
      visible.sort(function(a,b){ return byTitle(b,a); });
    }

    // Re-append in desired order, keep hidden cards at end in original order.
    visible.forEach(function(c){ grid.appendChild(c); });
  }

  function applyAll(){
    var res = applyFilters();
    if (res.shown > 1) applySort();
  }

  function syncUrl(){
    try{
      if (!history || !history.replaceState) return;
      var p = qs();
      if (state.q) p.set('q', state.q); else p.delete('q');
      if (state.tag && state.tag !== 'all') p.set('tag', state.tag); else p.delete('tag');
      if (state.sort && state.sort !== 'new') p.set('sort', state.sort); else p.delete('sort');
      var u = location.pathname + (p.toString() ? ('?' + p.toString()) : '') + (location.hash||'');
      history.replaceState(null, '', u);
    }catch(_e){}
  }

  function readFromUrl(){
    var p = qs();
    var q = p.get('q') || '';
    var tag = p.get('tag') || 'all';
    var sort = p.get('sort') || 'new';
    state.q = q;
    state.tag = tag;
    state.sort = sort;

    // apply to controls (if already built)
    var inp = document.querySelector('.blog-controls input.blog-search');
    if (inp) inp.value = q;
    var sel = document.querySelector('.blog-controls select.blog-sort');
    if (sel) sel.value = sort;
    var chips = document.querySelectorAll('.blog-controls .blog-chip[data-tag]');
    if (chips && chips.length){
      chips.forEach(function(c){
        var on = (c.getAttribute('data-tag') === tag);
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-selected', on ? 'true' : 'false');
      });
    }
  }

  function refreshLabels(){
    var wrap = document.querySelector('.blog-controls[data-blog-controls]');
    if (!wrap) return;
    var inp = wrap.querySelector('input.blog-search');
    var sel = wrap.querySelector('select.blog-sort');
    if (inp) inp.placeholder = isEn() ? 'Search articles…' : 'جستجو در مقالات…';
    if (sel){
      Array.prototype.slice.call(sel.options).forEach(function(o){ o.textContent = labelSort(o.value); });
    }
    Array.prototype.slice.call(wrap.querySelectorAll('button[data-tag]')).forEach(function(b){
      b.textContent = labelTag(b.getAttribute('data-tag'));
    });

    // dates
    try{
      if (typeof window.formatISODate === 'function'){
        var l = isEn() ? 'en' : 'fa';
        Array.prototype.slice.call(document.querySelectorAll('[data-iso-date]')).forEach(function(el){
          el.textContent = window.formatISODate(el.getAttribute('data-iso-date'), l);
        });
      }
    }catch(_e){}
  }

  function init(){
    buildControls();

    // Articles data might load after this chunk.
    var tries = 0;
    (function waitMeta(){
      tries++;
      if (Array.isArray(window.KAVIAN_ARTICLES) && window.KAVIAN_ARTICLES.length){
        attachMeta();
        readFromUrl();
        applyAll();
        return;
      }
      if (tries < 20) return setTimeout(waitMeta, 80);
      // still usable without metadata
      readFromUrl();
      applyAll();
    })();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // keep controls sane across language changes
  try{ window.addEventListener('kavico:langchange', function(){ setTimeout(function(){ refreshLabels(); applyAll(); }, 60); }); }catch(_e){}
  try{ window.addEventListener('kavico:i18n-applied', function(){ setTimeout(function(){ applyAll(); }, 0); }); }catch(_e){}
})();

// --- v54: Guides pages related posts (cluster support) ---
function renderGuideRelated(){
  const grids = Array.from(document.querySelectorAll('.related-posts-grid[data-related-for]'));
  if (!grids.length) return;
  const items = Array.isArray(window.KAVIAN_ARTICLES) ? window.KAVIAN_ARTICLES : [];
  if (!items.length) return;
  const root = (window.__KAVICO_ROOT || document.documentElement.getAttribute('data-root') || './');

  // Fallback text: keep related cards readable even if i18n JSON cannot be fetched (e.g., file:// preview)
  const lang = (document.documentElement.getAttribute('lang') || 'fa').toLowerCase().startsWith('en') ? 'en' : 'fa';
  const pickText = (a, kind)=>{
    if (!a) return '';
    if (kind === 'title') return (lang === 'en' ? (a.titleEn || '') : (a.titleFa || ''));
    if (kind === 'lead')  return (lang === 'en' ? (a.leadEn  || '') : (a.leadFa  || ''));
    return '';
  };

  function pickFn(slug){
    const s = String(slug||'').toLowerCase();
    if (s === 'pvd-coating') return (a)=>/\bpvd\b|pvd-/i.test(a.path);
    if (s === 'nickel-chrome-plating') return (a)=>/(nickel|chrome|plating)/i.test(a.path);
    if (s === 'polishing') return (a)=>/(polish|polishing)/i.test(a.path);
    return ()=>false;
  }

  function cardHTML(a){
    const href = root + a.path;
    const imgWebp = root + (a.imgWebp || '');
    const imgJpg = root + (a.imgJpg || '');
    return `
<a class="post-card" href="${href}">
  <div class="post-card-media">
    <picture>
      ${imgWebp ? `<source type="image/webp" srcset="${imgWebp}">` : ``}
      <img loading="lazy" decoding="async" src="${imgJpg || imgWebp}" alt="${pickText(a,'title') || (lang==='en'?'Article':'مقاله')}" />
    </picture>
  </div>
  <div class="post-card-content">
    <h3 class="post-title" data-i18n="${a.titleKey}">${pickText(a,'title')}</h3>
    <p class="post-excerpt" data-i18n="${a.leadKey}">${pickText(a,'lead')}</p>
    <span class="post-cta" data-i18n="t_read_more">مطالعه</span>
  </div>
</a>`;
  }

  grids.forEach((grid)=>{
    const slug = grid.getAttribute('data-related-for');
    const pick = pickFn(slug);
    const picks = items.filter(pick).slice(0, 6);
    if (!picks.length) return;
    grid.innerHTML = picks.map(cardHTML).join('');
    try{ if (typeof window.applyI18n === 'function') window.applyI18n(); }catch(e){}
    try{ if (typeof ensurePostCardButtons === 'function') ensurePostCardButtons(); }catch(e){}
	    try{ enhanceBlogSliders(grid.parentElement || document); }catch(e){}
  });
}
document.addEventListener('DOMContentLoaded', renderGuideRelated);

})();
