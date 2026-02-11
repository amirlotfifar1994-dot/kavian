/* Kavico Shop Schema v121 (CollectionPage ItemList + Product Breadcrumbs + i18n sync) */
(function(){
  const lang = (document.documentElement.getAttribute('lang') || 'fa').toLowerCase();
  const isEN = lang.startsWith('en');


  // Site root (supports subfolder deployments like /kv20/)
  const SITE_ROOT = (function(){
    try {
      const dr = document.documentElement.getAttribute('data-root') || './';
      return new URL(dr, location.href).toString();
    } catch(e){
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
  const DATA_URL = new URL('assets/js/data/shop-products.v121.json?v=254', SITE_ROOT).toString();
  const shopUrl = new URL('shop/', SITE_ROOT).toString();
  const productUrl = (slug)=> new URL('shop/product/' + slug + '/', SITE_ROOT).toString();

  function ensureJsonLd(id){
    let el = document.getElementById(id);
    if(!el){
      el = document.createElement('script');
      el.type = 'application/ld+json';
      el.id = id;
      document.head.appendChild(el);
    }
    return el;
  }
  function setJsonLd(id, obj){
    const el = ensureJsonLd(id);
    el.textContent = JSON.stringify(obj, null, 2);
  }

  function abs(path){
    if(/^https?:\/\//.test(path)) return path;
    if(path.startsWith('/')) return origin + path;
    const base = location.href.replace(/[#?].*$/,'');
    return new URL(path, base).toString();
  }

  // Public helper used by shop-render
  window.KavicoShopSchema = {
    updateShopItemList: function(items, opts){
      const list = {
        "@context":"https://schema.org",
        "@type":["WebPage","CollectionPage"],
        "name": isEN ? "Kavian Shop" : "فروشگاه کاویان",
        "url": shopUrl,
        "inLanguage": isEN ? "en" : "fa-IR",
        "mainEntity": {
          "@type":"ItemList",
          "itemListOrder":"https://schema.org/ItemListOrderAscending",
          "numberOfItems": items.length,
          "itemListElement": items.map((it, idx)=>({
            "@type":"ListItem",
            "position": idx+1,
            "url": productUrl(it.slug),
            "item": {
              "@type":"Product",
              "name": (isEN && it.name_en) ? it.name_en : it.name_fa,
              "url": productUrl(it.slug),
              "brand": {"@type":"Brand","name": isEN ? "Kavian" : "کاویان"},
              "category": it.category || "",
              "image": (it.images && it.images[0]) ? new URL(it.images[0].replace(/^images\/product\//,'assets/images/shop/'), SITE_ROOT).toString() : new URL('assets/images/og-image.webp', SITE_ROOT).toString()
            }
          }))
        }
      };
      setJsonLd('kavico-shop-itemlist-v121', list);
    }
  };

  // Product pages: add BreadcrumbList and enrich Product JSON-LD (if exists)
  function onProductPage(){
    return /\/shop\/product\//.test(location.pathname);
  }
  function onShopRoot(){
    return /\/shop\/?$/.test(location.pathname);
  }

  // If product page, ensure breadcrumb schema exists
  if(onProductPage()){
    const h1 = document.querySelector('main h1');
    const name = h1 ? h1.textContent.trim() : (isEN ? "Product" : "محصول");
    const url = (location.origin || 'https://kavico.ir') + location.pathname.replace(/index\.html$/,'');
    const crumb = {
      "@context":"https://schema.org",
      "@type":"BreadcrumbList",
      "itemListElement":[
        {"@type":"ListItem","position":1,"name": isEN ? "Home" : "خانه","item": SITE_ROOT},
        {"@type":"ListItem","position":2,"name": isEN ? "Shop" : "فروشگاه","item": shopUrl},
        {"@type":"ListItem","position":3,"name": name,"item": url}
      ]
    };
    setJsonLd('kavico-shop-breadcrumb-v121', crumb);
    // Enrich Product with taxonomy/attributes (from dataset)
    try{
      const slug = (location.pathname.split('/').filter(Boolean).pop()) || '';
      fetch(DATA_URL, {cache:'no-store'})
        .then(r=>r.json())
        .then(list=>{
          const it = list.find(x=>x.slug===slug);
          if(!it) return;
          const props = [];
          if(it.taxonomy){
            if(it.taxonomy.collection) props.push({"@type":"PropertyValue","name":"Collection","value": it.taxonomy.collection});
            if(it.taxonomy.installation && it.taxonomy.installation!=='unknown') props.push({"@type":"PropertyValue","name":"Installation","value": it.taxonomy.installation});
            if(it.taxonomy.subcategory) props.push({"@type":"PropertyValue","name":"Subcategory","value": it.taxonomy.subcategory});
          }
          if(it.attributes){
            if(it.attributes.shape) props.push({"@type":"PropertyValue","name":"Shape","value": it.attributes.shape});
            props.push({"@type":"PropertyValue","name":"Tap hole","value": it.attributes.has_tap_hole ? "yes":"no"});
          }
          const scripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
          for(const sc of scripts){
            try{
              const obj = JSON.parse(sc.textContent || "{}");
              if(obj && obj["@type"]==="Product"){
                obj.inLanguage = isEN ? "en" : "fa-IR";
                obj.brand = {"@type":"Brand","name": isEN ? "Kavian" : "کاویان"};
                obj.additionalProperty = (obj.additionalProperty||[]).concat(props);
                obj.mainEntityOfPage = {"@type":"WebPage","@id": url};
                sc.textContent = JSON.stringify(obj, null, 2);
              }
            }catch(e){}
          }
        });
    }catch(e){}

}

// Shop root: initial placeholder ItemList if not yet generated
  if(onShopRoot()){
    // minimal shell; shop-render will replace with filtered list
    setJsonLd('kavico-shop-itemlist-v121', {
      "@context":"https://schema.org",
      "@type":["WebPage","CollectionPage"],
      "name": isEN ? "Kavian Shop" : "فروشگاه کاویان",
      "url": (location.origin || 'https://kavico.ir') + "/shop/",
      "inLanguage": isEN ? "en" : "fa-IR"
    });
  }
})();
