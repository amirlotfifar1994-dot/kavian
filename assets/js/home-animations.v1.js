/* home-animations.v1.js - Quick Start + Coatings Compare micro-animations */
(function(){
  'use strict';
  var body = document.body;
  if(!body || body.getAttribute('data-page') !== 'home') return;

  var reduce = false;
  try{ reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}

  var targets = [];
  try{
    targets = targets
      .concat([].slice.call(document.querySelectorAll('#start .start-card')))
      .concat([].slice.call(document.querySelectorAll('#coatingsCompare .compareCard')))
      .concat([].slice.call(document.querySelectorAll('#coatingsCompare .compareTableWrap')));
  }catch(e){}

  if(!targets.length) return;

  // mark + stagger delays
  targets.forEach(function(el, i){
    el.classList.add('reveal-item');
    var d = Math.min(i, 8) * 70; // ms
    el.style.setProperty('--reveal-delay', d + 'ms');
  });

  if(reduce || !('IntersectionObserver' in window)){
    targets.forEach(function(el){ el.classList.add('is-visible'); });
    return;
  }

  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(ent){
      if(ent.isIntersecting){
        ent.target.classList.add('is-visible');
        io.unobserve(ent.target);
      }
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -10% 0px' });

  targets.forEach(function(el){ io.observe(el); });
})();
