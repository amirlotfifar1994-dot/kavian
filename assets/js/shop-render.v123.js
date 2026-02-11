/* Kavico Shop Renderer v123 (taxonomy multi-filters + URL state + i18n) */
(async function(){
  const lang = (document.documentElement.getAttribute('lang') || 'fa').toLowerCase();
  const isEN = lang.startsWith('en');
  const $ = (sel,root=document)=>root.querySelector(sel);
  const $$ = (sel,root=document)=>Array.from(root.querySelectorAll(sel));

  // Resolve root for subfolder deployments (e.g., /kv20/)
  const DATA_ROOT = (document.documentElement.getAttribute('data-root') || './');
  const SITE_ROOT = new URL(DATA_ROOT, location.href).toString();
  const ASSETS_ROOT = SITE_ROOT + 'assets/';


  function updateCartBadge(){
    const n = (window.KavicoShop && window.KavicoShop.cartCount) ? window.KavicoShop.cartCount() : 0;
    $$('.shop-cart-badge').forEach(b => { b.textContent = String(n); b.hidden = n<=0; });
  }
  document.addEventListener('kavico:cart-updated', updateCartBadge);
  window.addEventListener('storage', updateCartBadge);
  updateCartBadge();

  // Quick View modal (v135)
  function ensureQuickViewModal(){
    if(document.getElementById('qvModal')) return;
    const m = document.createElement('div');
    m.id = 'qvModal';
    m.className = 'qv-modal';
    m.innerHTML = `
      <div class="qv-backdrop" data-qv-close="1"></div>
      <div class="qv-dialog" role="dialog" aria-modal="true" aria-label="${isEN?'Quick view':'نمای سریع'}">
        <button class="qv-close" type="button" data-qv-close="1" aria-label="${isEN?'Close':'بستن'}">×</button>
        <div class="qv-grid">
          <div class="qv-media"><img id="qvImg" alt=""></div>
          <div class="qv-body">
            <div class="qv-kicker" id="qvKicker"></div>
            <h3 class="qv-title" id="qvTitle"></h3>
            <div class="qv-meta" id="qvMeta"></div>
            <div class="qv-finishes" id="qvFinishes"></div>
            <p class="qv-desc" id="qvDesc"></p>
            <div class="qv-actions">
              <a class="btn" id="qvOpen" href="#">${isEN?'Open product':'صفحه محصول'}</a>
              <button class="btn btn-ghost" id="qvAdd" type="button">${isEN?'Add to quote basket':'افزودن به سبد استعلام'}</button>
            </div>
          </div>
        </div>
      </div>`;
    document.body.appendChild(m);

    const close = ()=>m.classList.remove('is-open');
    m.addEventListener('click', (e)=>{ if(e.target && e.target.getAttribute('data-qv-close')) close(); });
    document.addEventListener('keydown', (e)=>{ if(e.key==='Escape') close(); });
  }

  function finishLabel(f){
    const mapFa = {gold:'طلایی',rosegold:'رزگلد',silver:'نقره‌ای',smoke:'دودی',black:'مشکی',white:'سفید',blue:'آبی',red:'قرمز'};
    const mapEn = {gold:'Gold',rosegold:'Rose Gold',silver:'Silver',smoke:'Smoke',black:'Black',white:'White',blue:'Blue',red:'Red'};
    return (isEN ? (mapEn[f]||f) : (mapFa[f]||f));
  }

  function openQuickView(it){
    ensureQuickViewModal();
    const m = document.getElementById('qvModal');
    const img = document.getElementById('qvImg');
    const title = document.getElementById('qvTitle');
    const desc = document.getElementById('qvDesc');
    const kicker = document.getElementById('qvKicker');
    const meta = document.getElementById('qvMeta');
    const open = document.getElementById('qvOpen');
    const add = document.getElementById('qvAdd');

    const main = (it.images && it.images.length) ? it.images[0].replace(/^images\/product\//, ASSETS_ROOT + 'images/shop/') : ASSETS_ROOT + 'images/og-image.webp';
    img.src = main;
    img.alt = getName(it);
    title.textContent = getName(it);
    desc.textContent = getDesc(it);
    kicker.textContent = (it.taxonomy && it.taxonomy.collection) ? String(it.taxonomy.collection) : (it.collection||'');
    meta.textContent = (it.finishes && it.finishes.length) ? (isEN ? (it.finishes.length+' finishes') : (it.finishes.length+' رنگ')) : '';

    const finWrap = document.getElementById('qvFinishes');
    if(finWrap){
      finWrap.innerHTML = '';
      if(it.finishes && it.finishes.length){
        const active = it.finishes[0];
        it.finishes.forEach((f, i)=>{
          const b = document.createElement('button');
          b.type='button';
          b.className = 'qv-finish' + (i===0?' is-active':'');
          b.dataset.finish = f;
          b.textContent = finishLabel(f);
          b.addEventListener('click', ()=>{
            finWrap.querySelectorAll('.qv-finish').forEach(x=>x.classList.remove('is-active'));
            b.classList.add('is-active');
            const wanted1 = `/pvd/${f}.`;
            const wanted2 = `/${f}.`;
            const found = (it.images||[]).find(u=>u.includes(wanted1) || u.includes(wanted2));
            const src = found ? found.replace(/^images\/product\//, ASSETS_ROOT + 'images/shop/') : main;
            img.src = src;
            meta.textContent = finishLabel(f);
          });
          finWrap.appendChild(b);
        });
        // set initial finish image if available
        const f0 = active;
        const found0 = (it.images||[]).find(u=>u.includes(`/pvd/${f0}.`) || u.includes(`/${f0}.`));
        if(found0){ img.src = found0.replace(/^images\/product\//, ASSETS_ROOT + 'images/shop/'); meta.textContent = finishLabel(f0); }
      }
    }

    open.href = `product/${it.slug}/`;

    add.onclick = ()=>{
      const fin = (document.querySelector('#qvFinishes .qv-finish.is-active')||{}).dataset ? (document.querySelector('#qvFinishes .qv-finish.is-active').dataset.finish) : '';

      if(!window.KavicoShop) return;
      const nm = fin ? (getName(it) + (isEN? ` - ${finishLabel(fin)}` : ` - ${finishLabel(fin)}`)) : getName(it);
      window.KavicoShop.addToCart({ slug: it.slug, name: getName(it), variant: fin ? finishLabel(fin) : '', img: img.src || main, qty: 1 });
      updateCartBadge();
      m.classList.remove('is-open');
    };

    m.classList.add('is-open');
  }

  const FINISH_LABEL = {
    gold: isEN ? 'Gold' : 'طلایی (Gold)',
    rosegold: isEN ? 'Rose Gold' : 'رزگلد (Rose Gold)',
    silver: isEN ? 'Silver' : 'نقره‌ای (Silver)',
    smoke: isEN ? 'Smoke' : 'دودی (Smoke)'
  };
  const SHAPE_LABEL = {
    square: isEN ? 'Square' : 'مربع',
    triangle: isEN ? 'Triangle' : 'مثلث',
    round: isEN ? 'Round' : 'دایره',
    round_tap: isEN ? 'Round (Tap hole)' : 'دایره شیردار',
    boat: isEN ? 'Boat' : 'قایق',
    other: isEN ? 'Other' : 'سایر'
  };
  const INSTALL_LABEL = {
    wall_hung: isEN ? 'Wall-hung' : 'والهنگ',
    floor: isEN ? 'Floor-standing' : 'زمینی',
    countertop: isEN ? 'Countertop' : 'روکار',
    unknown: isEN ? '—' : '—'
  };
  const CAT_LABEL = (c)=>{
    if(isEN) return c==='toilet'?'Toilets':(c==='accessory'?'Accessories':'Basins');
    return c==='toilet'?'توالت فرنگی':(c==='accessory'?'اکسسوری':'روشویی');
  };

  function getName(it){ return (isEN && it.name_en ? it.name_en : it.name_fa) || ''; }
  function getDesc(it){ return (isEN && it.description_en ? it.description_en : it.description_fa) || ''; }

  function parseParams(){
    const sp = new URLSearchParams(location.search);
    const toArr = (v)=> (v ? v.split(',').map(s=>s.trim()).filter(Boolean) : []);
    return {
      q: sp.get('q') || '',
      cat: sp.get('cat') || 'all',
      shape: sp.get('shape') || 'all',
      col: sp.get('col') || 'all',
      inst: sp.get('inst') || 'all',
      tap: sp.get('tap') === '1',
      sort: sp.get('sort') || 'featured',
      finish: toArr(sp.get('finish')),
      tags: toArr(sp.get('tags'))
    };
  }

  function writeParams(state){
    const sp = new URLSearchParams();
    if(state.q) sp.set('q', state.q);
    if(state.cat && state.cat!=='all') sp.set('cat', state.cat);
    if(state.shape && state.shape!=='all') sp.set('shape', state.shape);
    if(state.col && state.col!=='all') sp.set('col', state.col);
    if(state.inst && state.inst!=='all') sp.set('inst', state.inst);
    if(state.tap) sp.set('tap','1');
    if(state.sort && state.sort!=='featured') sp.set('sort', state.sort);
    if(state.finish && state.finish.length) sp.set('finish', state.finish.join(','));
    if(state.tags && state.tags.length) sp.set('tags', state.tags.join(','));
    const qs = sp.toString();
    const url = location.pathname + (qs ? ('?'+qs) : '');
    history.replaceState(null,'',url);
  }

  function pill(label, active, attrs){
    const a = Object.entries(attrs||{}).map(([k,v])=>` ${k}="${String(v).replace(/"/g,'&quot;')}"`).join('');
    return `<button type="button" class="variant-btn shop-pill" aria-pressed="${active? 'true':'false'}"${a}>${label}</button>`;
  }

  // ===== Listing page =====
  const grid = $('#shopGrid');
  if(grid){
    const res = await fetch(ASSETS_ROOT + 'js/data/shop-products.v121.json?v=254', {cache:'no-store'});
    const items = await res.json();

    const state = parseParams();

    const search = $('#shopSearch');
    const catSel = $('#shopCategory');
    const shapeSel = $('#shopShape');
    const colSel = $('#shopCollection');
    const instSel = $('#shopInstallation');
    const sortSel = $('#shopSort');
    const tapChk = $('#shopTapHole');
    const clearBtn = $('#shopClear');
    const countEl = $('#shopCount');
    const finishWrap = $('#shopFinish');
    const tagsWrap = $('#shopTags');

    if(search){
      search.placeholder = isEN ? 'Search…' : 'جستجو...';
      search.value = state.q;
    }

    // Populate selects
    if(catSel){
      const cats = ['all','basin','toilet','accessory'];
      catSel.innerHTML = cats.map(c=>{
        const txt = c==='all' ? (isEN?'All categories':'همه دسته‌ها') : CAT_LABEL(c);
        return `<option value="${c}">${txt}</option>`;
      }).join('');
      catSel.value = state.cat;
    }
    if(shapeSel){
      const shapes = ['all','square','triangle','round','round_tap','boat','other'];
      shapeSel.innerHTML = shapes.map(s=>{
        const txt = s==='all' ? (isEN?'All shapes':'همه شکل‌ها') : (SHAPE_LABEL[s]||s);
        return `<option value="${s}">${txt}</option>`;
      }).join('');
      shapeSel.value = state.shape;
    }
    if(colSel){
      const cols = ['all'].concat(Array.from(new Set(items.map(x=>x.taxonomy && x.taxonomy.collection).filter(Boolean))).sort());
      colSel.innerHTML = cols.map(c=>{
        const txt = c==='all' ? (isEN?'Any collection':'همه کالکشن‌ها') : c;
        return `<option value="${c}">${txt}</option>`;
      }).join('');
      colSel.value = state.col;
    }
    if(instSel){
      const inst = ['all'].concat(Array.from(new Set(items.map(x=>x.taxonomy && x.taxonomy.installation).filter(v=>v && v!=='unknown'))).sort());
      instSel.innerHTML = inst.map(v=>{
        const txt = v==='all' ? (isEN?'Any installation':'همه مدل نصب') : (INSTALL_LABEL[v]||v);
        return `<option value="${v}">${txt}</option>`;
      }).join('');
      instSel.value = state.inst;
    }
    if(sortSel){
      const opts = [
        ['featured', isEN?'Featured':'پیشنهادی'],
        ['new', isEN?'Newest':'جدیدترین'],
        ['name', isEN?'Name':'نام']
      ];
      sortSel.innerHTML = opts.map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
      sortSel.value = state.sort;
    }
    if(tapChk) tapChk.checked = !!state.tap;

    // Finish multi pills
    if(finishWrap){
      const finishes = ['gold','rosegold','silver','smoke'];
      finishWrap.innerHTML = finishes.map(f=>pill(FINISH_LABEL[f]||f, state.finish.includes(f), {'data-finish':f})).join('');
      finishWrap.addEventListener('click', (e)=>{
        const btn = e.target.closest('.shop-pill');
        if(!btn) return;
        const f = (btn.getAttribute('data-finish')||'').toLowerCase();
        const idx = state.finish.indexOf(f);
        if(idx>=0) state.finish.splice(idx,1); else state.finish.push(f);
        btn.setAttribute('aria-pressed', idx<0 ? 'true':'false');
        apply();
      });
    }

    // Tags multi pills (use localized tag labels from dataset)
    if(tagsWrap){
      const unique = Array.from(new Set(items.flatMap(x=> (isEN ? (x.tags_en||[]) : (x.tags_fa||[])) ))).filter(Boolean);
      // prioritize a compact useful set (category/shape/installation/tap/PVD)
      unique.sort((a,b)=>a.localeCompare(b, isEN?'en':'fa'));
      tagsWrap.innerHTML = unique.map(t=>pill(t, state.tags.includes(t), {'data-tag':t})).join('');
      tagsWrap.addEventListener('click', (e)=>{
        const btn = e.target.closest('.shop-pill');
        if(!btn) return;
        const t = btn.getAttribute('data-tag') || '';
        const idx = state.tags.indexOf(t);
        if(idx>=0) state.tags.splice(idx,1); else state.tags.push(t);
        btn.setAttribute('aria-pressed', idx<0 ? 'true':'false');
        apply();
      });
    }

    function card(it){
      const main = (it.images && it.images.length) ? it.images[0].replace(/^images\/product\//, ASSETS_ROOT + 'images/shop/') : ASSETS_ROOT + 'images/og-image.webp';
      const name = getName(it);
      const desc = getDesc(it);
      const chip = CAT_LABEL(it.category||'basin');
      const viewTxt = isEN ? 'View' : 'مشاهده';
      const addTxt = isEN ? 'Add to quote basket' : 'افزودن به سبد استعلام';
      const shape = (it.attributes && it.attributes.shape) || it.shape || 'other';
      const inst = (it.taxonomy && it.taxonomy.installation) || (it.attributes && it.attributes.installation) || 'unknown';
      const col = (it.taxonomy && it.taxonomy.collection) || '';
      const hasTap = !!(it.attributes ? it.attributes.has_tap_hole : it.has_tap_hole);

      const badgesArr = [];
      const colTag = String((it.taxonomy && it.taxonomy.collection) || it.collection || '').toLowerCase();
      if(colTag.includes('lux')) badgesArr.push(isEN ? 'Luxury' : 'لوکس');
      if(it.finishes && it.finishes.length >= 6) badgesArr.push(isEN ? 'Many finishes' : 'تنوع رنگ');
      const badges = badgesArr.slice(0,2).map(b=>`<span class=\"badge\">${b}</span>`).join('');

      return `
      <article class="card shop-card" data-cat="${it.category||''}">
        <a class="shop-card-media" href="product/${it.slug}/">
          <div class="shop-badges">${badges}</div>
          <img loading="lazy" decoding="async" width="1200" height="630" src="${main}" alt="${name}">
        </a>
        <div class="card-body shop-card-body">
          <div class="chip-row">
            <span class="chip">${chip}</span>
            <span class="chip">${SHAPE_LABEL[shape]||shape}</span>
            ${inst && inst!=='unknown' ? `<span class="chip">${INSTALL_LABEL[inst]||inst}</span>`:''}
            ${col ? `<span class="chip">${col}</span>`:''}
            ${hasTap ? `<span class="chip">${isEN?'Tap hole':'شیردار'}</span>`:''}
          </div>
          <div class="shop-card-kicker">${(col?col:(it.category||""))}</div>
          <h3 class="card-title"><a href="product/${it.slug}/">${name}</a></h3>
          <div class="shop-card-meta">${(it.finishes && it.finishes.length)?(isEN? (it.finishes.length+" finishes") : (it.finishes.length+" رنگ")):""}</div>
          <p class="card-text">${desc}</p>
          <div class="btn-row shop-card-actions">
            <button type="button" class="btn btn-ghost shop-qv" data-qv="${it.slug}">${isEN? "Quick view":"نمای سریع"}</button>
            <a class="btn" href="product/${it.slug}/">${viewTxt}</a>
            <button type="button" class="btn btn-ghost shop-add" data-slug="${it.slug}" data-name="${name}" data-img="${main}">${addTxt}</button>
          </div>
        </div>
      </article>`;
    }

    function apply(){
      state.q = search ? (search.value||'').trim() : '';
      state.cat = catSel ? catSel.value : 'all';
      state.shape = shapeSel ? shapeSel.value : 'all';
      state.col = colSel ? colSel.value : 'all';
      state.inst = instSel ? instSel.value : 'all';
      state.tap = !!(tapChk && tapChk.checked);
      state.sort = sortSel ? sortSel.value : 'featured';

      const term = state.q.toLowerCase();
      let arr = items.slice();

      arr = arr.filter(it=>{
        const cat = it.category||'';
        const shape = (it.attributes && it.attributes.shape) || it.shape || 'other';
        const inst = (it.taxonomy && it.taxonomy.installation) || (it.attributes && it.attributes.installation) || 'unknown';
        const col = (it.taxonomy && it.taxonomy.collection) || '';
        const hasTap = !!(it.attributes ? it.attributes.has_tap_hole : it.has_tap_hole);
        const finishes = (it.finishes || (it.attributes && it.attributes.finishes) || []);
        const tags = isEN ? (it.tags_en||[]) : (it.tags_fa||[]);

        if(state.cat!=='all' && cat!==state.cat) return false;
        if(state.shape!=='all' && shape!==state.shape) return false;
        if(state.col!=='all' && col!==state.col) return false;
        if(state.inst!=='all' && inst!==state.inst) return false;
        if(state.tap && !hasTap) return false;

        if(state.finish.length){
          // require intersection
          const ok = state.finish.some(f=>finishes.includes(f));
          if(!ok) return false;
        }
        if(state.tags.length){
          const ok = state.tags.every(t=>tags.includes(t));
          if(!ok) return false;
        }

        if(!term) return true;
        const n=getName(it).toLowerCase();
        const d=getDesc(it).toLowerCase();
        return n.includes(term) || d.includes(term) || (it.slug||'').toLowerCase().includes(term);
      });

      if(state.sort==='name'){
        arr.sort((a,b)=>getName(a).localeCompare(getName(b), isEN?'en':'fa'));
      }else if(state.sort==='new'){
        arr.sort((a,b)=>String(b.slug).localeCompare(String(a.slug)));
      }

      grid.innerHTML = arr.map(card).join('');
      $$('.shop-add', grid).forEach(btn=>{
        btn.addEventListener('click', ()=>{
          if(!window.KavicoShop) return;
          window.KavicoShop.addToCart({
            slug: btn.dataset.slug,
            name: btn.dataset.name,
            img: btn.dataset.img,
            qty: 1
          });
          updateCartBadge();
        });
      });

      $$('.shop-qv', grid).forEach(btn=>{
        btn.addEventListener('click', ()=>{
          const it = items.find(x=>x.slug===btn.dataset.qv);
          if(it) openQuickView(it);
        });
      });

      const empty = $('#shopEmpty');
      if(empty) empty.hidden = arr.length>0;
      if(countEl) countEl.textContent = String(arr.length);

      if(window.KavicoShopSchema && window.KavicoShopSchema.updateShopItemList){
        window.KavicoShopSchema.updateShopItemList(arr, { isEN });
      }

      writeParams(state);
    }

    function clearFilters(){
      state.q='';
      state.cat='all';
      state.shape='all';
      state.col='all';
      state.inst='all';
      state.tap=false;
      state.sort='featured';
      state.finish=[];
      state.tags=[];

      if(search) search.value='';
      if(catSel) catSel.value='all';
      if(shapeSel) shapeSel.value='all';
      if(colSel) colSel.value='all';
      if(instSel) instSel.value='all';
      if(tapChk) tapChk.checked=false;
      if(sortSel) sortSel.value='featured';

      $$('.shop-pill[aria-pressed="true"]', finishWrap||document).forEach(b=>b.setAttribute('aria-pressed','false'));
      $$('.shop-pill[aria-pressed="true"]', tagsWrap||document).forEach(b=>b.setAttribute('aria-pressed','false'));

      apply();
    }

    if(search) search.addEventListener('input', apply);
    [catSel,shapeSel,colSel,instSel,sortSel].forEach(el=>{ if(el) el.addEventListener('change', apply); });
    if(tapChk) tapChk.addEventListener('change', apply);
    if(clearBtn) clearBtn.addEventListener('click', clearFilters);

    apply();
  }

  // ===== Cart page =====
  const cartEl = $('#cartItems');
  if(cartEl && window.KavicoShop){
    function renderCart(){
      const items = window.KavicoShop.loadCart();
      const isEmpty = items.length===0;
      cartEl.innerHTML = isEmpty ? '' : items.map(it=>`
        <div class="card cart-item">
          <div class="cart-media">
            <img loading="lazy" decoding="async" width="320" height="240" src="${it.img}" alt="${it.name}">
          </div>
          <div class="cart-body">
            <div class="cart-title">${it.name}${it.variant?` <span class="muted">(${it.variant})</span>`:''}</div>
            <div class="cart-actions">
              <label class="muted">${isEN?'Qty':'تعداد'}</label>
              <input class="input cart-qty" type="number" min="1" max="99" value="${it.qty}" data-key="${it.key}">
              <button type="button" class="btn btn-ghost cart-remove" data-key="${it.key}">${isEN?'Remove':'حذف'}</button>
            </div>
          </div>
        </div>
      `).join('');

      $$('.cart-remove', cartEl).forEach(b=>b.addEventListener('click', ()=>{ window.KavicoShop.removeItem(b.dataset.key); renderCart(); updateCartBadge(); }));
      $$('.cart-qty', cartEl).forEach(inp=>inp.addEventListener('change', ()=>{ window.KavicoShop.setQty(inp.dataset.key, inp.value); renderCart(); updateCartBadge(); }));

      const emptyEl = $('#cartEmpty');
      const summaryEl = $('#cartSummaryText');
      if(emptyEl) emptyEl.hidden = !isEmpty;
      if(summaryEl) summaryEl.textContent = window.KavicoShop.cartText() || '';
    }
    renderCart();
    document.addEventListener('kavico:cart-updated', renderCart);
  }

  // ===== Checkout page =====
  const waBtn = $('#checkoutWhatsApp');
  const mailBtn = $('#checkoutMailto');
  const slipMeta = $('#orderSlipMeta');
  const slipWrap = $('#orderSlipPreview');
  const slipPrint = $('#orderSlipPrint');

  if((waBtn || mailBtn || slipWrap) && window.KavicoShop){
    const form = $('#checkoutForm');

    const SLIP_ID_KEY = 'kavico_order_slip_id';
    const SLIP_TS_KEY = 'kavico_order_slip_ts';
    const now = Date.now();
    let slipId = '';
    try{
      slipId = sessionStorage.getItem(SLIP_ID_KEY) || '';
      if(!slipId){
        slipId = 'KV-' + now.toString(36).toUpperCase();
        sessionStorage.setItem(SLIP_ID_KEY, slipId);
        sessionStorage.setItem(SLIP_TS_KEY, String(now));
      }
    }catch(e){
      slipId = 'KV-' + now.toString(36).toUpperCase();
    }

    function formatDate(ts){
      try{
        const d = new Date(ts);
        return d.toLocaleString(isEN ? 'en-GB' : 'fa-IR', { year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
      }catch(e){
        return '';
      }
    }

    function esc(s){
      if(window.KavicoUtils && window.KavicoUtils.escapeHTML) return window.KavicoUtils.escapeHTML(String(s||''));
      return String(s||'').replace(/[&<>"'`]/g,function(ch){return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;','`':'&#96;'})[ch]||ch;});
    }

    function buildSlipHTML(customer){
      const items = window.KavicoShop.loadCart();
      const rows = items.map(it=>`
        <tr>
          <td>${esc(it.name)}${it.variant?` <span class="muted">(${esc(it.variant)})</span>`:''}</td>
          <td style="text-align:center">${esc(it.qty)}</td>
        </tr>`).join('');
      const empty = !items.length;

      return `
        <div class="order-slip-box">
          <div class="order-slip-top">
            <div><b>${isEN?'Order slip':'حواله درخواست'}</b> <span class="muted">(${esc(slipId)})</span></div>
            <div class="muted">${esc(formatDate(Number(customer.ts||now)))}</div>
          </div>

          <div class="order-slip-grid">
            <div><span class="muted">${isEN?'Name':'نام'}:</span> ${esc(customer.name||'')}</div>
            <div><span class="muted">${isEN?'Phone':'تلفن'}:</span> ${esc(customer.phone||'')}</div>
            <div><span class="muted">${isEN?'Email':'ایمیل'}:</span> ${esc(customer.email||'')}</div>
            <div><span class="muted">${isEN?'City':'شهر'}:</span> ${esc(customer.city||'')}</div>
          </div>

          <div class="order-slip-items">
            <table class="order-slip-table">
              <thead>
                <tr>
                  <th>${isEN?'Item':'کالا'}</th>
                  <th style="text-align:center">${isEN?'Qty':'تعداد'}</th>
                </tr>
              </thead>
              <tbody>
                ${empty ? `<tr><td colspan="2" class="muted" style="text-align:center">${isEN?'Cart is empty':'سبد خالی است'}</td></tr>` : rows}
              </tbody>
            </table>
          </div>

          ${customer.note ? `<div class="order-slip-note"><span class="muted">${isEN?'Notes':'توضیحات'}:</span> ${esc(customer.note)}</div>` : ``}
        </div>`;
    }

    function buildMessage(customer){
      const lines = [];
      lines.push(isEN?'Quote request (Kavian)':'درخواست استعلام (کاویان)');
      lines.push((isEN?'Order ID: ':'کد حواله: ') + slipId);
      const dt = formatDate(Number(customer.ts||now));
      if(dt) lines.push((isEN?'Date: ':'تاریخ: ') + dt);
      if(customer.name) lines.push((isEN?'Name: ':'نام: ') + customer.name);
      if(customer.phone) lines.push((isEN?'Phone: ':'تلفن: ') + customer.phone);
      if(customer.email) lines.push((isEN?'Email: ':'ایمیل: ') + customer.email);
      if(customer.city) lines.push((isEN?'City: ':'شهر: ') + customer.city);
      lines.push('---');
      lines.push(window.KavicoShop.cartText() || (isEN?'Cart is empty':'سبد خالی است'));
      if(customer.note){ lines.push('---'); lines.push((isEN?'Notes: ':'توضیحات: ') + customer.note); }
      return lines.join('\n');
    }

    function getCustomer(){
      const fd = form ? new FormData(form) : null;
      const customer = {
        name: fd ? (fd.get('name')||'') : '',
        phone: fd ? (fd.get('phone')||'') : '',
        email: fd ? (fd.get('email')||'') : '',
        city: fd ? (fd.get('city')||'') : '',
        note: fd ? (fd.get('note')||'') : '',
        ts: (function(){
          try{
            const v = sessionStorage.getItem(SLIP_TS_KEY);
            return v ? Number(v) : now;
          }catch(e){ return now; }
        })()
      };
      return customer;
    }

    function updateLinksAndSlip(){
      const customer = getCustomer();
      const msg = buildMessage(customer);
      const enc = encodeURIComponent(msg);

      if(waBtn){
        const wa = waBtn.getAttribute('data-wa') || '';
        waBtn.href = wa ? `https://wa.me/${wa}?text=${enc}` : `https://wa.me/?text=${enc}`;
      }
      if(mailBtn){
        const to = mailBtn.getAttribute('data-to') || '';
        mailBtn.href = `mailto:${to}?subject=${encodeURIComponent(isEN?'Quote request (Kavian)':'درخواست استعلام (کاویان)')}&body=${enc}`;
      }

      if(slipMeta){
        slipMeta.textContent = (isEN?'Order ID: ':'کد حواله: ') + slipId + (customer.ts ? (' • ' + formatDate(Number(customer.ts))) : '');
      }
      if(slipWrap){
        slipWrap.innerHTML = buildSlipHTML(customer);
      }
    }

    function printSlip(){
      const customer = getCustomer();
      const html = `
<!doctype html>
<html dir="${document.documentElement.getAttribute('dir')||'rtl'}" lang="${document.documentElement.getAttribute('lang')||'fa'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${isEN?'Order slip':'حواله درخواست'} ${slipId}</title>
  <style>
    body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial; padding:24px; color:#111;}
    .muted{opacity:.72}
    .box{border:1px solid rgba(0,0,0,.15); border-radius:14px; padding:18px;}
    .top{display:flex; justify-content:space-between; gap:12px; align-items:flex-start; margin-bottom:14px;}
    table{width:100%; border-collapse:collapse; margin-top:10px;}
    th,td{border:1px solid rgba(0,0,0,.12); padding:10px; font-size:14px;}
    th{background:rgba(0,0,0,.04); text-align:start;}
    .grid{display:grid; grid-template-columns:1fr 1fr; gap:8px 12px; margin-top:8px;}
    @media print{ body{padding:0} .box{border:none} }
  </style>
</head>
<body>
  <div class="box">
    <div class="top">
      <div><b>${isEN?'Order slip':'حواله درخواست'}</b> <span class="muted">(${slipId})</span></div>
      <div class="muted">${formatDate(Number(customer.ts||now))}</div>
    </div>
    <div class="grid">
      <div><span class="muted">${isEN?'Name':'نام'}:</span> ${esc(customer.name||'')}</div>
      <div><span class="muted">${isEN?'Phone':'تلفن'}:</span> ${esc(customer.phone||'')}</div>
      <div><span class="muted">${isEN?'Email':'ایمیل'}:</span> ${esc(customer.email||'')}</div>
      <div><span class="muted">${isEN?'City':'شهر'}:</span> ${esc(customer.city||'')}</div>
    </div>
    ${buildSlipHTML(customer).replace('order-slip-box','').replace('order-slip-top','').replace('order-slip-grid','').replace('order-slip-items','').replace('order-slip-note','')}
  </div>
  <script>window.print();<\/script>
</body>
</html>`;
      const w = window.open('', '_blank', 'noopener,noreferrer');
      if(!w) return;
      w.document.open();
      w.document.write(html);
      w.document.close();
    }

    if(form) form.addEventListener('input', updateLinksAndSlip);
    document.addEventListener('kavico:cart-updated', updateLinksAndSlip);
    if(slipPrint) slipPrint.addEventListener('click', printSlip);

    updateLinksAndSlip();
  }

})();
