/* KAVICO - Product Media Slider (ProSlider) v1
   - Builds a ProSlider from existing #thumbRow data-src items
   - Keeps existing #productMain (hidden) in sync for cart/variant logic
   - Hides thumbnail row visually (still exists for legacy logic)
*/

(function(){
  try{
    function uniq(arr){
      var out = [];
      var seen = new Set();
      arr.forEach(function(x){
        if(!x) return;
        var k = String(x);
        if(seen.has(k)) return;
        seen.add(k);
        out.push(k);
      });
      return out;
    }

    function safeText(s){
      return String(s || '').replace(/[&<>"']/g, function(c){
        return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]);
      });
    }

    function init(){
      if(!window.ProSlider) return;
      var root = document;
      var media = root.querySelector('.page-product .product-media');
      var thumbRow = root.getElementById('thumbRow');
      var mainImg = root.getElementById('productMain');
      if(!media || !thumbRow || !mainImg) return;

      // Gather sources from existing thumbs
      var thumbs = Array.from(thumbRow.querySelectorAll('.thumb[data-src]'));
      var srcs = uniq(thumbs.map(function(t){ return t.getAttribute('data-src'); }));
      if(srcs.length < 2) return; // no need slider

      // Prevent double init
      if(media.querySelector('.pro-slider')) return;

      // Title for alt
      var h1 = root.querySelector('.page-product h1');
      var title = h1 ? h1.textContent.trim() : (mainImg.getAttribute('alt') || '');
      title = title || 'Product';

      // Build slider element
      var slider = document.createElement('div');
      slider.className = 'pro-slider is-loading';
      slider.setAttribute('data-built', '1');
      slider.setAttribute('aria-label', 'گالری تصاویر');

      var viewport = document.createElement('div');
      viewport.className = 'pro-slider__viewport';
      var track = document.createElement('div');
      track.className = 'pro-slider__track';

      srcs.forEach(function(src){
        var slide = document.createElement('div');
        slide.className = 'pro-slider__slide';
        // Lazy by default; first image eager for LCP
        var img = document.createElement('img');
        img.className = 'pro-slider__image';
        img.setAttribute('src', src);
        img.setAttribute('alt', title);
        img.setAttribute('decoding', 'async');
        img.setAttribute('loading', (src === srcs[0]) ? 'eager' : 'lazy');
        if(src === srcs[0]) img.setAttribute('fetchpriority','high');
        slide.appendChild(img);
        track.appendChild(slide);
      });

      viewport.appendChild(track);
      slider.appendChild(viewport);

      // Insert slider at top of media
      media.insertBefore(slider, media.firstChild);
      media.setAttribute('data-has-slider','1');
      thumbRow.setAttribute('data-hidden','1');

      // Init ProSlider
      var ps = new window.ProSlider(slider, {
        style: 'stacked',
        autoplay: false,
        duration: 7000,
        pauseOnHover: true,
        keyboard: true,
        touch: true,
        loop: true,
        lazyLoad: true,
        onSlideChange: function(current){
          try{
            var active = slider.querySelector('.pro-slider__slide.is-active .pro-slider__image');
            if(active && active.getAttribute('src')){
              mainImg.src = active.getAttribute('src');
            }
          }catch(e){}
        }
      });

      // Sync first image to main for cart logic
      try{ mainImg.src = srcs[0]; }catch(e){}

      // Variant buttons (if present) -> jump to matching slide
      function bindVariantJump(){
        var row = root.getElementById('variantRow');
        if(!row) return;
        row.querySelectorAll('.variant-btn').forEach(function(btn){
          btn.addEventListener('click', function(){
            try{
              var v = btn.getAttribute('data-variant') || '';
              if(!v) return;
              var idx = srcs.findIndex(function(s){ return s.indexOf('/pvd/' + v) !== -1; });
              if(idx >= 0){
                ps.goToSlide(idx);
              }
            }catch(e){}
          });
        });
      }
      bindVariantJump();

    }

    if(document.readyState === 'loading'){
      document.addEventListener('DOMContentLoaded', init, {once:true});
    }else{
      init();
    }
  }catch(_e){}
})();
