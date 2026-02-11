/* product-page-inline.js - extracted from inline for CSP compatibility */
(function(){
  try{
    (function(){
  const main = document.getElementById('productMain');
  const addBtn = document.getElementById('addToCartBtn');
  const thumbs = document.querySelectorAll('#thumbRow .thumb');
  const varBtns = document.querySelectorAll('#variantRow .variant-btn');
  let variantLabel = '';
  thumbs.forEach(t=>t.addEventListener('click', ()=>{ const src=t.getAttribute('data-src'); if(src) main.src=src; }));
  function setVariant(btn){
    varBtns.forEach(b=>b.setAttribute('aria-pressed','false'));
    btn.setAttribute('aria-pressed','true');
    const v = btn.getAttribute('data-variant') || '';
    variantLabel = v;
    const match = Array.from(thumbs).find(t => (t.getAttribute('data-src')||'').includes('/pvd/'+v));
    if(match) main.src = match.getAttribute('data-src');
  }
  varBtns.forEach(btn=>btn.addEventListener('click', ()=>setVariant(btn)));
  if(addBtn && window.KavicoShop){
    addBtn.addEventListener('click', ()=>{
      const name = addBtn.dataset.name;
      const slug = addBtn.dataset.slug;
      const img = main.currentSrc || main.src;
      const map = { gold:'طلایی (Gold)', rosegold:'رزگلد (Rose Gold)', silver:'نقره‌ای (Silver)', smoke:'دودی (Smoke)' };
      const variantText = variantLabel ? (map[variantLabel] || variantLabel) : '';
      window.KavicoShop.addToCart({ slug, name, variant: variantText, img, qty: 1 });
    });
  }
})();
  }catch(e){}
})();