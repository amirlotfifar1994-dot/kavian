/* Kavico Product Page Enhance v122 (specs + finishes + related) */
(async function(){
  /*
    v123 hotfix (kept filename for backward compatibility):
    - Make language detection dynamic (supports in-place lang toggle)
    - Re-render specs/related/variant labels on language change
  */

  function getLang(){
    try{
      const l = (document.documentElement.getAttribute('lang') || 'fa').toLowerCase();
      return l.startsWith('en') ? 'en' : 'fa';
    }catch(e){
      return 'fa';
    }
  }
  function isEN(){ return getLang() === 'en'; }
  function t(fa, en){ return isEN() ? en : fa; }
  const $ = (sel,root=document)=>root.querySelector(sel);
  const $$ = (sel,root=document)=>Array.from(root.querySelectorAll(sel));

  const SITE_ROOT = (function(){
    try{
      const dr = document.documentElement.getAttribute('data-root') || './';
      return new URL(dr, location.href).toString();
    }catch(e){
      // Fallback: infer project root from current path (supports /kv20/ subfolder on localhost)
try{
  var p = String(location.pathname || '/');
  var sections = ['shop','blog','services','about','contact','compare','guides','guide','hub','portfolio','process','quality','tehran','karaj','tools','offline','faq'];
  for (var i=0;i<sections.length;i++){
    var seg = '/' + sections[i] + '/';
    var idx = p.indexOf(seg);
    if (idx >= 0){
      return (location.origin || 'https://kavico.ir') + p.slice(0, idx+1);
    }
  }
  // If no known section matched, assume first path segment is the project folder (e.g. /kv20/)
  var parts = p.split('/').filter(Boolean);
  if (parts.length >= 1){
    return (location.origin || 'https://kavico.ir') + '/' + parts[0] + '/';
  }
}catch(_e2){}
return (location.origin || 'https://kavico.ir') + '/';

    }
  })();
  const ORIGIN = location.origin || 'https://kavico.ir';
  const DATA_URL = new URL('assets/js/data/shop-products.v121.json?v=254', SITE_ROOT).toString();

  function FINISH_LABEL(k){
    const key = String(k||'').toLowerCase();
    if(key==='gold') return t('طلایی (Gold)','Gold');
    if(key==='rosegold') return t('رزگلد (Rose Gold)','Rose Gold');
    if(key==='silver') return t('نقره‌ای (Silver)','Silver');
    if(key==='smoke') return t('دودی (Smoke)','Smoke');
    return key;
  }
  function SHAPE_LABEL(k){
    const key = String(k||'').toLowerCase();
    if(key==='square') return t('مربع','Square');
    if(key==='triangle') return t('مثلث','Triangle');
    if(key==='round') return t('دایره','Round');
    if(key==='round_tap') return t('دایره شیردار','Round (Tap hole)');
    if(key==='boat') return t('قایق','Boat');
    if(key==='other') return t('سایر','Other');
    return key;
  }
  function INSTALL_LABEL(k){
    const key = String(k||'').toLowerCase();
    if(key==='wall_hung') return t('والهنگ','Wall-hung');
    if(key==='floor') return t('زمینی','Floor-standing');
    if(key==='countertop') return t('روکار','Countertop');
    return '—';
  }
  function CAT_LABEL(c){
    const key = String(c||'').toLowerCase();
    if(isEN()) return key==='toilet'?'Toilets':(key==='accessory'?'Accessories':'Basins');
    return key==='toilet'?'توالت فرنگی':(key==='accessory'?'اکسسوری':'روشویی');
  }

  function getSlug(){
    const parts = location.pathname.split('/').filter(Boolean);
    const i = parts.indexOf('product');
    if(i>=0 && parts[i+1]) return parts[i+1];
    // fallback: last folder
    return parts[parts.length-1] || '';
  }
  function getName(it){ return (isEN() && it.name_en ? it.name_en : it.name_fa) || ''; }
  function getDesc(it){ return (isEN() && it.description_en ? it.description_en : it.description_fa) || ''; }

  async function loadData(){
    var url = DATA_URL;
    try{
      if (window.KavicoUtils && window.KavicoUtils.fetchJSON){
        return await window.KavicoUtils.fetchJSON(url, {timeout: 7000, cache:'no-store'});
      }
      const r = await fetch(url, {cache:'no-store'});
      if(!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    }catch(err){
      
      try{
        if (window.KavicoUtils && window.KavicoUtils.toast){
          var msg = (err && String(err.message||err)==='TIMEOUT')
            ? t('بارگذاری داده‌ها طولانی شد. لطفاً دوباره تلاش کنید.','Loading timed out. Please try again.')
            : t('بارگذاری اطلاعات محصول ناموفق بود.','Failed to load product data.');
          window.KavicoUtils.toast(msg);
        }
      }catch(_e){}
      throw err;
    }
  }

  function renderSpecs(it){
    const wrap = $('#productSpecs');
    if(!wrap) return;
    const tax = it.taxonomy || {};
    const attr = it.attributes || {};
    const rows = [];

    const push = (k, v)=>{
      if(v===undefined || v===null || v==='' ) return;
      var esc = (window.KavicoUtils && window.KavicoUtils.escapeHTML) ? window.KavicoUtils.escapeHTML : function(x){ return String(x==null?'':x).replace(/[&<>"'`]/g,function(ch){return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;','`':'&#96;'})[ch]||ch;}); };
      rows.push(`<div class="spec-row"><b class="spec-k">${esc(k)}</b><div class="spec-v">${esc(v)}</div></div>`);
    };

    push(t('دسته','Category'), CAT_LABEL(tax.category||it.category||'basin'));
    if(tax.collection) push(t('کالکشن','Collection'), tax.collection);
    if(attr.shape) push(t('شکل','Shape'), SHAPE_LABEL(attr.shape) || attr.shape);
    if(attr.installation && attr.installation!=='unknown') push(t('نصب','Installation'), INSTALL_LABEL(attr.installation) || attr.installation);
    push(t('شیردار','Tap hole'), attr.has_tap_hole ? (isEN()?'Yes':'بله') : (isEN()?'No':'خیر'));
    const fins = (it.finishes || attr.finishes || []).map(f=>FINISH_LABEL(f)).join(isEN()? ', ' : '، ');
    if(fins) push(t('رنگ‌های PVD','PVD finishes'), fins);

    wrap.innerHTML = rows.length ? `<div class="spec-grid">${rows.join('')}</div>` : '';
  }

  
  function EXTRA_VARIANT_LABEL(key){
    const k = String(key||'').toLowerCase();
    if(k==='black_mat') return t('مشکی مات (Matte Black)','Matte Black');
    if(k==='white_mat') return t('سفید مات (Matte White)','Matte White');
    if(k==='black_emb') return t('مشکی برجسته (Embossed Black)','Embossed Black');
    if(k==='white_emb') return t('سفید برجسته (Embossed White)','Embossed White');
    return k;
  }

  function variantLabel(key){
    const k = String(key||'').toLowerCase();
    if(['gold','rosegold','silver','smoke'].includes(k)) return FINISH_LABEL(k);
    if(['black_mat','white_mat','black_emb','white_emb'].includes(k)) return EXTRA_VARIANT_LABEL(k);
    return k;
  }

  function detectVariantKeyFromSrc(src){
    if(!src) return '';
    const s = String(src);
    // PVD: .../pvd/gold/...
    const pvd = s.match(/\/pvd\/([a-z0-9_-]+)\//i);
    if(pvd && pvd[1]) return pvd[1].toLowerCase();

    // Matte / embossed: .../matte-embossed/black-emb.webp
    const mat = s.match(/\/matte-embossed\/([^\/]+)\.(webp|png|jpg|jpeg)$/i);
    if(mat && mat[1]){
      const base = mat[1].toLowerCase();
      if(base.includes('black') && base.includes('emb')) return 'black_emb';
      if(base.includes('white') && base.includes('emb')) return 'white_emb';
      if(base.includes('black') && base.includes('mat')) return 'black_mat';
      if(base.includes('white') && base.includes('mat')) return 'white_mat';
      return base.replace(/[^a-z0-9_\-]+/g,'_');
    }

    return '';
  }

  function ensureVariantRow(){
    let row = $('#variantRow');
    if(row) return row;

    // Insert near chips (preferred) or before thumbs
    const chips = $('.chip-row');
    row = document.createElement('div');
    row.id = 'variantRow';
    row.className = 'variant-row';
    row.style.display = 'flex';
    row.style.flexWrap = 'wrap';
    row.style.gap = '.5rem';
    row.style.marginTop = '.75rem';
    if(chips && chips.parentNode){
      chips.insertAdjacentElement('afterend', row);
    }else{
      const thumbs = $('#thumbRow');
      if(thumbs && thumbs.parentNode) thumbs.insertAdjacentElement('beforebegin', row);
      else document.body.appendChild(row);
    }
    return row;
  }

  function renderVariantPicker(it){
    const main = $('#productMain');
    const thumbs = $$('#thumbRow .thumb');
    const thumbSources = thumbs.map(t=>t.getAttribute('data-src')||'').filter(Boolean);

    // Collect variant keys: prefer explicit finishes first, then detect from thumbs
    const keys = [];
    (it.finishes || []).forEach(v=>{
      const k = String(v||'').toLowerCase();
      if(k && !keys.includes(k)) keys.push(k);
    });
    thumbSources.forEach(src=>{
      const k = detectVariantKeyFromSrc(src);
      if(k && !keys.includes(k)) keys.push(k);
    });

    if(!keys.length) return;

    const row = ensureVariantRow();

    // If already rendered/bound, only update labels (supports in-place lang toggle)
    if(row.dataset && row.dataset.kavicoBound==='1'){
      try{
        $$('#variantRow .variant-btn').forEach((b)=>{
          const k = (b.getAttribute('data-variant')||'').toLowerCase();
          b.textContent = variantLabel(k);
        });
        // refresh global selection label
        if(window.KavicoProductVariant && window.KavicoProductVariant.key){
          window.KavicoProductVariant.label = variantLabel(window.KavicoProductVariant.key);
        }
      }catch(e){}
      return;
    }

    row.innerHTML = keys.map((k, i)=>{
      const label = variantLabel(k);
      return `<button type="button" class="variant-btn" data-variant="${k}" aria-pressed="${i===0?'true':'false'}">${label}</button>`;
    }).join('');

    let selected = keys[0];

    function syncToVariant(k){
      selected = k;
      $$('#variantRow .variant-btn').forEach(b=>{
        const on = (b.getAttribute('data-variant')||'')===k;
        b.setAttribute('aria-pressed', String(on));
        b.classList.toggle('is-active', on);
      });

      // switch main image to first matching thumb
      const matchSrc = thumbSources.find(src=>{
        if(['gold','rosegold','silver','smoke'].includes(k)) return src.includes('/pvd/' + k + '/');
        if(k==='black_emb') return /matte-embossed\/black-emb\./.test(src);
        if(k==='white_emb') return /matte-embossed\/white-emb\./.test(src);
        if(k==='black_mat') return /matte-embossed\/black-mat\./.test(src);
        if(k==='white_mat') return /matte-embossed\/white-mat\./.test(src);
        return false;
      });

      if(matchSrc && main) main.src = matchSrc;

      window.KavicoProductVariant = { key: k, label: variantLabel(k) };
    }

    row.addEventListener('click', (e)=>{
      const btn = e.target.closest('.variant-btn');
      if(!btn) return;
      syncToVariant((btn.getAttribute('data-variant')||'').toLowerCase());
    });

    row.dataset.kavicoBound = '1';

    // init
    syncToVariant(selected);
  }

  function bindAddToCart(it){
    const btn = document.getElementById('addToCartBtn');
    if(!btn) return;
    // remove other listeners by cloning
    const clone = btn.cloneNode(true);
    btn.parentNode.replaceChild(clone, btn);

    clone.addEventListener('click', ()=>{
      const sel = window.KavicoProductVariant || null;
      const variant = sel ? (sel.label || '') : '';
      const img = (document.getElementById('productMain') && document.getElementById('productMain').getAttribute('src')) || '';

      if(window.KavicoShop && window.KavicoShop.addToCart){
        window.KavicoShop.addToCart({
          slug: it.slug,
          name: getName(it),
          variant: variant,
          img: img,
          qty: 1
        });
        try{
          if(window.KavicoUtils && window.KavicoUtils.toast){
            window.KavicoUtils.toast(t('به استعلام اضافه شد','Added to quote'));
          }
        }catch(e){}
      }else{
        try{
          if(window.KavicoUtils && window.KavicoUtils.toast){
            window.KavicoUtils.toast(t('سبد در این صفحه فعال نیست.','Cart is not available on this page.'));
          }
        }catch(e){}
      }
    });
  }

  function initThumbClicks(){
    const row = $('#thumbRow');
    const main = $('#productMain');
    if(!row || !main) return;

    const thumbs = $$('.thumb', row);
    const sources = thumbs.map(t=>t.getAttribute('data-src')).filter(Boolean);
    let idx = 0;

    function setIndex(i){
      if(!sources.length) return;
      idx = (i + sources.length) % sources.length;
      main.src = sources[idx];
      thumbs.forEach(t=>t.classList.remove('is-active'));
      if(thumbs[idx]) thumbs[idx].classList.add('is-active');
    }

    // mark first active
    if(thumbs[0]) thumbs[0].classList.add('is-active');

    row.addEventListener('click', (e)=>{
      const el = e.target.closest('.thumb');
      if(!el) return;
      const src = el.getAttribute('data-src');
      const i = sources.indexOf(src);
      if(i>=0) setIndex(i);
    });

    // swipe on main image (mobile)
    let x0 = null;
    main.addEventListener('touchstart', (e)=>{
      const t = e.changedTouches && e.changedTouches[0];
      if(!t) return;
      x0 = t.clientX;
    }, {passive:true});

    main.addEventListener('touchend', (e)=>{
      const t = e.changedTouches && e.changedTouches[0];
      if(!t || x0===null) return;
      const dx = t.clientX - x0;
      x0 = null;
      if(Math.abs(dx) < 45) return;
      if(dx < 0) setIndex(idx+1);
      else setIndex(idx-1);
    }, {passive:true});

    // Lightbox
    function ensureLightbox(){
      if(document.getElementById('pLightbox')) return;
      const el = document.createElement('div');
      el.id = 'pLightbox';
      el.className = 'plb';
      el.innerHTML = `
        <div class="plb-backdrop" data-plb-close="1"></div>
        <div class="plb-dialog" role="dialog" aria-modal="true">
          <button class="plb-close" type="button" data-plb-close="1" aria-label="${t('بستن','Close')}">×</button>
          <button class="plb-nav plb-prev" type="button" data-plb-prev="1" aria-label="${t('قبلی','Previous')}">‹</button>
          <img id="plbImg" alt="">
          <button class="plb-nav plb-next" type="button" data-plb-next="1" aria-label="${t('بعدی','Next')}">›</button>
        </div>`;
      document.body.appendChild(el);

      // zoom state
      let zoom = 1;
      const zMin = 1, zMax = 3;
      const imgEl = document.getElementById('plbImg');
      function applyZoom(originX, originY){
        imgEl.style.transformOrigin = (originX||50)+'% '+(originY||50)+'%';
        imgEl.style.transform = `scale(${zoom})`;
      }
      function resetZoom(){ zoom = 1; applyZoom(50,50); }

      // wheel zoom
      el.addEventListener('wheel', (ev)=>{
        if(!el.classList.contains('is-open')) return;
        ev.preventDefault();
        const rect = imgEl.getBoundingClientRect();
        const ox = ((ev.clientX-rect.left)/rect.width)*100;
        const oy = ((ev.clientY-rect.top)/rect.height)*100;
        const delta = ev.deltaY > 0 ? -0.2 : 0.2;
        zoom = Math.min(zMax, Math.max(zMin, zoom + delta));
        applyZoom(ox, oy);
      }, {passive:false});

      // double click / tap zoom
      let lastTap = 0;
      imgEl.addEventListener('click', (ev)=>{
        const now = Date.now();
        const dt = now - lastTap;
        lastTap = now;
        if(dt < 320){
          const rect = imgEl.getBoundingClientRect();
          const ox = ((ev.clientX-rect.left)/rect.width)*100;
          const oy = ((ev.clientY-rect.top)/rect.height)*100;
          zoom = (zoom===1) ? 2.4 : 1;
          applyZoom(ox, oy);
        }
      });

      el.__resetZoom = resetZoom;

      const close = ()=>{ el.classList.remove('is-open'); resetZoom(); };
      el.addEventListener('click', (e)=>{
        const t = e.target;
        if(!t) return;
        if(t.getAttribute('data-plb-close')) close();
        if(t.getAttribute('data-plb-prev')) { setIndex(idx-1); document.getElementById('plbImg').src = sources[idx]; }
        if(t.getAttribute('data-plb-next')) { setIndex(idx+1); document.getElementById('plbImg').src = sources[idx]; }
      });
      document.addEventListener('keydown', (e)=>{ if(e.key==='Escape') close(); });
    }

    main.addEventListener('click', ()=>{
      if(!sources.length) return;
      ensureLightbox();
      const lb = document.getElementById('pLightbox');
      const img = document.getElementById('plbImg');
      img.src = sources[idx] || main.src;
      img.alt = main.alt || '';
      if(lb.__resetZoom) lb.__resetZoom();
      lb.classList.add('is-open');
    });

    // expose for sticky bar navigation if needed
    main.__kavicoSetIndex = setIndex;
  }



  function initStickyBuyBar(it){
    const btn = $('#addToCart');
    if(!btn) return;

    const bar = document.createElement('div');
    bar.id = 'stickyBuyBar';
    bar.className = 'sticky-buy';
    bar.innerHTML = `
      <div class="sticky-buy__inner">
        <div class="sticky-buy__info">
          <div class="sticky-buy__title">${getName(it)}</div>
          <div class="sticky-buy__meta">${(it.finishes && it.finishes.length)?(isEN()? (it.finishes.length+' options') : (it.finishes.length+' گزینه')):''}</div>
        </div>
        <button class="btn sticky-buy__btn" type="button">${t('افزودن به استعلام','Add to quote')}</button>
      </div>
    `;
    document.body.appendChild(bar);

    const act = bar.querySelector('.sticky-buy__btn');
    act.addEventListener('click', ()=>btn.click());

    function refresh(){
      const mobile = window.matchMedia('(max-width: 860px)').matches;
      bar.hidden = !mobile;
    }
    refresh();
    window.addEventListener('resize', refresh);
  }

function renderRelated(list, it){
    const wrap = $('#relatedGrid');
    if(!wrap) return;
    const cat = (it.category || (it.taxonomy && it.taxonomy.category) || '');
    const rel = list.filter(x=>x.slug!==it.slug && (x.category||'')===cat).slice(0,4);
    if(!rel.length){
      wrap.innerHTML = '';
      return;
    }
    const title = t('محصولات مشابه','Related items');
    wrap.innerHTML = `
      <h2 class="section-title">${title}</h2>
      <div class="related-grid">
        ${rel.map(x=>{
          const img = (x.images && x.images[0]) ? x.images[0].replace(/^images\/product\//, SITE_ROOT + 'assets/images/shop/') : SITE_ROOT + 'assets/images/og-image.webp';
          const name = getName(x);
          const desc = getDesc(x);
          return `
            <a class="card related-card" href="../${x.slug}/">
              <div class="related-media"><img loading="lazy" decoding="async" width="1200" height="630" src="${img}" alt="${name}"></div>
              <div class="card-body">
                <div class="chip-row"><span class="chip">${CAT_LABEL(x.category||cat)}</span></div>
                <div class="related-title">${name}</div>
                <div class="related-desc">${desc}</div>
              </div>
            </a>`;
        }).join('')}
      </div>
    `;
  }

  // Run only on product pages
  if(!/\/shop\/product\//.test(location.pathname)) return;

  // Keep dynamic sections consistent on in-place language toggles
  function updateLightboxLabels(){
    try{
      const lb = document.getElementById('pLightbox');
      if(!lb) return;
      const close = lb.querySelector('.plb-close');
      const prev = lb.querySelector('.plb-prev');
      const next = lb.querySelector('.plb-next');
      if(close) close.setAttribute('aria-label', t('بستن','Close'));
      if(prev) prev.setAttribute('aria-label', t('قبلی','Previous'));
      if(next) next.setAttribute('aria-label', t('بعدی','Next'));
    }catch(e){}
  }

  function updateStickyBuyBar(it){
    try{
      const bar = document.getElementById('stickyBuyBar');
      if(!bar) return;
      const title = bar.querySelector('.sticky-buy__title');
      const meta = bar.querySelector('.sticky-buy__meta');
      const btn = bar.querySelector('.sticky-buy__btn');
      if(title) title.textContent = getName(it);
      if(meta) meta.textContent = (it.finishes && it.finishes.length) ? (isEN()? (it.finishes.length+' options') : (it.finishes.length+' گزینه')) : '';
      if(btn) btn.textContent = t('افزودن به استعلام','Add to quote');
    }catch(e){}
  }

  let __list = null;
  let __it = null;

  function rerenderDynamic(){
    if(!__it || !__list) return;
    try{ renderSpecs(__it); }catch(e){}
    try{ renderVariantPicker(__it); }catch(e){}
    try{ renderRelated(__list, __it); }catch(e){}
    try{ updateStickyBuyBar(__it); }catch(e){}
    try{ updateLightboxLabels(); }catch(e){}
  }

  window.addEventListener('kavico:langchange', function(){ rerenderDynamic(); });
  window.addEventListener('kavico:i18n-applied', function(){ rerenderDynamic(); });

  try{
    const slug = getSlug();
    const list = await loadData();
    const it = list.find(x=>x.slug===slug);
    if(!it) return;

    __list = list;
    __it = it;

    // Upgrade hero text if placeholders are weak
    const h1 = $('main h1');
    if(h1) h1.textContent = getName(it);
    const lead = $('main .lead');
    if(lead) lead.textContent = getDesc(it);

    renderSpecs(it);
    renderVariantPicker(it);
    bindAddToCart(it);
    initThumbClicks();
    initStickyBuyBar(it);
    renderRelated(list, it);
  }catch(e){}
})();
