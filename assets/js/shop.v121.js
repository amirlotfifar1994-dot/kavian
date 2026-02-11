/* Kavico Shop v118 - Quote basket (no payment) */
(function(){
  const STORAGE_KEY = 'kavico_shop_cart_v120';
  function loadCart(){
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var cart = JSON.parse(raw);
      if (!Array.isArray(cart)) {
        
        return [];
      }
      // basic validation + integrity
      return cart.filter(function(it){
        if(!it) return false;
        var qty = typeof it.qty === 'number' ? it.qty : parseInt(it.qty||1,10);
        return !!it.slug && !!it.name && qty > 0;
      }).map(function(it){
        var qty = typeof it.qty === 'number' ? it.qty : parseInt(it.qty||1,10);
        qty = Math.max(1, Math.min(99, qty || 1));
        return {
          key: String(it.key || (String(it.slug||'') + '__' + String(it.variant||''))),
          slug: String(it.slug||''),
          name: String(it.name||''),
          variant: String(it.variant||''),
          img: String(it.img||''),
          qty: qty
        };
      });
    } catch(e){
      
      try{ localStorage.removeItem(STORAGE_KEY); }catch(_e){}
      return [];
    }
  }
  function saveCart(items){
    try{
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items||[]));
    }catch(e){
      // localStorage may be blocked; fail silently but keep app usable
      
    }
  }
  function addToCart(item){
    const cart = loadCart();
    const key = `${item.slug}__${item.variant||''}`;
    const found = cart.find(x => (x.key===key));
    if(found){ found.qty = Math.min(99, (found.qty||1) + (item.qty||1)); }
    else cart.push({ key, slug:item.slug, name:item.name, variant:item.variant||'', img:item.img||'', qty:item.qty||1 });
    saveCart(cart);
    document.dispatchEvent(new CustomEvent('kavico:cart-updated'));
  }
  function removeItem(key){
    const cart = loadCart().filter(x => x.key!==key);
    saveCart(cart);
    document.dispatchEvent(new CustomEvent('kavico:cart-updated'));
  }
  function setQty(key, qty){
    qty = Math.max(1, Math.min(99, parseInt(qty||1,10)));
    const cart = loadCart();
    const it = cart.find(x => x.key===key);
    if(it){ it.qty=qty; saveCart(cart); document.dispatchEvent(new CustomEvent('kavico:cart-updated')); }
  }
  function cartCount(){
    return loadCart().reduce((s,x)=>s+(x.qty||1),0);
  }
  function cartText(){
    const cart = loadCart();
    return cart.map(x => `• ${x.name}${x.variant?` (${x.variant})`:''} × ${x.qty}`).join('\n');
  }
  // expose
  window.KavicoShop = { loadCart, saveCart, addToCart, removeItem, setQty, cartCount, cartText };
})();
