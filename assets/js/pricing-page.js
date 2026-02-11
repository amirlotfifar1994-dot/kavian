// Pricing page logic split from app.min.js (v62)
(function(){
// ---- Price estimator (tools/pricing) ----
  function clamp(n, min, max){ return Math.max(min, Math.min(max, n)); }

  function formatToman(n){
    try{
      return new Intl.NumberFormat('fa-IR').format(Math.round(n)) + ' تومان';
    }catch(e){
      return String(Math.round(n)) + ' تومان';
    }
  }

  function estimateSurfaceMM2(shape, dims){
    // returns mm^2 approximate external surface area
    if(shape === 'cyl'){
      var D = Math.max(1, Number(dims.D||0));
      var H = Math.max(1, Number(dims.H||0));
      var r = D/2;
      return (Math.PI*D*H) + (2*Math.PI*r*r);
    }
    // box
    var L = Math.max(1, Number(dims.L||0));
    var W = Math.max(1, Number(dims.W||0));
    var H2 = Math.max(1, Number(dims.H||0));
    return 2*(L*W + L*H2 + W*H2);
  }

  function initPriceEstimator(){
    // Supports both legacy ids (priceForm/shape/...) and new ids (pc_*)
    var shape = document.getElementById('pc_shape') || document.getElementById('shape');
    var L_in  = document.getElementById('pc_len')  || document.getElementById('L');
    var W_in  = document.getElementById('pc_w')    || document.getElementById('W');
    var H_in  = document.getElementById('pc_h')    || document.getElementById('H');
    var D_in  = document.getElementById('pc_d')    || document.getElementById('D');
    var matEl = document.getElementById('pc_mat')  || document.getElementById('material');
    var finEl = document.getElementById('pc_finish') || document.getElementById('finish');
    var colEl = document.getElementById('pc_color')  || document.getElementById('color');
    var qtyEl = document.getElementById('pc_qty') || document.getElementById('qty');
    var cxEl  = document.getElementById('pc_cx')  || document.getElementById('HC');
    var packEl= document.getElementById('pc_pack');
    var jigEl = document.getElementById('pc_jig');
    var setupEl = document.getElementById('pc_setup');
    var sharedEl = document.getElementById('pc_shared');
    var utilEl = document.getElementById('pc_util');
    var utilWrap = document.getElementById('pc_util_wrap');
    var utilValEl = document.getElementById('pc_util_val');
    var outCap = document.getElementById('pc_cap');
    var outRuns= document.getElementById('pc_runs');

    var rateEl= document.getElementById('pc_rate'); // only new UI
    var btn   = document.getElementById('pc_calc');
    var outArea = document.getElementById('pc_area');
    var outScore= document.getElementById('pc_score');
    var outPrice= document.getElementById('pc_price');
    var outBreak= document.getElementById('pc_breakdown');

    if(!shape || !L_in || !W_in || !H_in || !D_in || !matEl || !finEl || !colEl || !qtyEl) return;

    function num(v){ v = Number(v||0); return isFinite(v) ? v : 0; }
    function clampMin(v, min){ v = num(v); return (v>0 ? Math.max(v,min) : 0); }

    // mm^2 -> m^2
    function area_m2(shapeVal, L, W, H, D){
      // Inputs in mm
      shapeVal = String(shapeVal || 'plate');
      // Avoid negative
      L = Math.max(0, L); W = Math.max(0, W); H = Math.max(0, H); D = Math.max(0, D);

      if(shapeVal === 'box'){
        // Surface of rectangular solid: 2(LW+LH+WH)
        if(L===0 || W===0 || H===0) return 0;
        return (2*(L*W + L*H + W*H)) / 1e6;
      }
      if(shapeVal === 'cyl'){
        // Cylinder: lateral + two ends
        if(L===0 || D===0) return 0;
        var r = D/2;
        return (Math.PI*D*L + 2*Math.PI*r*r) / 1e6;
      }
      // plate: approximate as two faces + edges using H as thickness (if provided)
      if(L===0 || W===0) return 0;
      var a = 2*(L*W);
      if(H>0){
        a += 2*H*(L+W);
      }
      return a / 1e6;
    }

    // Coefficients (tunable)
    var materialK = { steel: 1.05, iron: 1.00, al: 1.08, abs: 1.45, pp: 1.60 };
    var finishK   = { gloss: 1.00, matte: 1.06 };
    var colorK    = { silver: 1.00, gold: 1.18, rosegold: 1.22, smoke: 1.12, rainbow: 1.30 };
    var complexK  = { simple: 1.00, medium: 1.10, complex: 1.22 };

    function qtyK(q){
      q = Math.max(1, Math.floor(num(q)));
      if(q >= 1000) return 0.66;
      if(q >= 500)  return 0.72;
      if(q >= 200)  return 0.80;
      if(q >= 100)  return 0.88;
      if(q >= 50)   return 0.95;
      if(q >= 10)   return 1.00;
      return 1.18; // single/very small batch overhead
    }

    function fmt(n, digits){
      try{
        return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: digits||2 }).format(n);
      }catch(e){
        return String(Math.round(n*100)/100);
      }
    }
    function fmtEn(n, digits){
      try{
        return new Intl.NumberFormat('en-US', { maximumFractionDigits: digits||2 }).format(n);
      }catch(e){
        return String(Math.round(n*100)/100);
      }
    }

    function currentLang(){
      try{
        return (document.documentElement.getAttribute('lang') || localStorage.getItem('kavico:lang') || localStorage.getItem('lang') || 'fa').startsWith('en') ? 'en' : 'fa';
      }catch(e){ return 'fa'; }
    }

    function render(){
      // Shared-run UI
      try{
        if(sharedEl && utilWrap){
          utilWrap.style.display = sharedEl.checked ? 'block' : 'none';
        }
        if(utilEl && utilValEl){
          utilValEl.textContent = String(Math.round(num(utilEl.value||100))) + '%';
        }
      }catch(e){}
      var L = clampMin(L_in.value, 0);
      var W = clampMin(W_in.value, 0);
      var H = clampMin(H_in.value, 0);
      var D = clampMin(D_in.value, 0);

      var a = area_m2(shape.value, L, W, H, D);
      var mat = (matEl.value || 'iron');
      var fin = (finEl.value || 'gloss');
      var col = (colEl.value || 'silver');
      var cx  = (cxEl && cxEl.value) ? cxEl.value : 'simple';
      var q   = qtyK(qtyEl.value);

      var mk = materialK[mat] || 1.0;
      var fk = finishK[fin] || 1.0;
      var ck = colorK[col] || 1.0;
      var xk = complexK[cx] || 1.0;

      // Score: baseIndexPerM2 * TOTAL area * multipliers * qty factor * runs factor
      var baseIndexPerM2 = 100; // index scale
      var qtyN = Math.max(1, Math.floor(num(qtyEl.value||1)));

      // Device chamber: 100x100x170 cm => in mm
      var CHX = 1700, CHY = 700, CHZ = 700;
      var spacing = 10; // mm clearance between parts

      function partDimsMM(){
        // Use bounding-box dims in mm for rough packing
        var dx = L, dy = W, dz = H;
        if(String(shape.value||'') === 'cyl'){
          var d = Math.max(D, 0);
          dx = d; dy = d; dz = Math.max(H, 0);
        }
        // plate: thickness = H
        return [Math.max(dx,1), Math.max(dy,1), Math.max(dz,1)];
      }

      function estimatePiecesPerRun(){
        var user = packEl ? Math.floor(num(packEl.value||0)) : 0;
        var hasJig = jigEl ? !!jigEl.checked : false;
        // Jig (fixture) increases capacity but not linearly; clamp to avoid unrealistic values
        var jigMult = hasJig ? 1.30 : 1.00;

        // If user provides capacity per run, respect it (and apply jig multiplier gently)
        if(user && user > 0){
          return Math.max(1, Math.floor(user * jigMult));
        }

        var dims = partDimsMM();
        var dx = (dims[0] + spacing);
        var dy = (dims[1] + spacing);
        var dz = (dims[2] + spacing);

        // Base grid counts
        var nx = Math.max(1, Math.floor(CHX / dx));
        var ny = Math.max(1, Math.floor(CHY / dy));
        var layers = Math.max(1, Math.floor(CHZ / dz));

        // In PVD chambers parts are typically hung on racks; density varies a lot with part size.
  // We intentionally use a conservative, size-aware efficiency to avoid extreme overestimation.
  var footprint = dx * dy;

  // Efficiency bands (tuned for chamber 170x70x70 cm):
  // very small parts can be many but are limited by hangers/wires; large parts approach geometric packing.
  var efficiency;
  if(footprint <= 2500){           // <= ~50x50 mm
    efficiency = 0.010;
  }else if(footprint <= 10000){    // <= ~100x100 mm
    efficiency = 0.030;
  }else if(footprint <= 40000){    // <= ~200x200 mm
    efficiency = 0.080;
  }else if(footprint <= 160000){   // <= ~400x400 mm
    efficiency = 0.180;
  }else{
    efficiency = 0.750;
  }

  // Estimate 3D grid then scale by efficiency.
  // Also try permutations of part orientation to take the best (real operators rotate parts).
  var rawBest = 1;
  var perms = [
    [dx,dy,dz],[dx,dz,dy],[dy,dx,dz],[dy,dz,dx],[dz,dx,dy],[dz,dy,dx]
  ];
  for(var i=0;i<perms.length;i++){
    var px=perms[i][0], py=perms[i][1], pz=perms[i][2];
    var nx2 = Math.max(1, Math.floor(CHX / px));
    var ny2 = Math.max(1, Math.floor(CHY / py));
    var nz2 = Math.max(1, Math.floor(CHZ / pz));
    rawBest = Math.max(rawBest, nx2 * ny2 * nz2);
  }

  var est = Math.max(1, Math.floor(rawBest * efficiency * jigMult));

  // Safety clamps (tiny parts can explode in naive math; operators still have limits)
  var capMax = (footprint <= 2500) ? 2000 : 50000;
  est = clamp(est, 1, capMax);
  return est;
}

      var pcsPerRun = estimatePiecesPerRun();
      var runs = Math.max(1, Math.ceil(qtyN / pcsPerRun));

      // Show capacity + runs
      if(outCap){
        var langCap = currentLang();
        outCap.textContent = (langCap==='en') ? String(pcsPerRun) : String(pcsPerRun);
      }
      if(outRuns){
        var langRun = currentLang();
        outRuns.textContent = (langRun==='en') ? String(runs) : String(runs);
      }

      // Runs factor: more runs => more setup time => higher cost
      var runFactor = 1 + Math.min(0.60, Math.max(0, runs - 1) * 0.06);

      // Setup + handling (independent of rate)
      var setupPerRun = setupEl ? Math.max(0, num(setupEl.value||0)) : 0;
      var setupTotal = runs * setupPerRun;

      var qtyNumReal = Math.max(1, Math.floor(num(qtyEl.value||1)));
      // Minimal handling overhead for tiny batches (packing, masking, QA)
      var handling = (qtyNumReal < 10) ? Math.max(0.06 * (a * (rateEl ? num(rateEl.value) : 0) * qtyNumReal), 0) : 0;

      // Total surface area for the order
      var totalArea = a * qtyN;

      var score = (totalArea * baseIndexPerM2) * mk * fk * ck * xk * q * runFactor;

      // Minimum charge (index)
      var minScore = 80;
      if(score > 0 && score < minScore) score = minScore;

      // area output
      if(outArea){
        var lang = currentLang();
        var aText = (lang==='en') ? (fmtEn(a,3) + " m²") : (fmt(a,3) + " m²");
        outArea.textContent = a>0 ? aText : "—";
      }
      if(outScore){
        var lang2 = currentLang();
        outScore.textContent = score>0 ? ((lang2==='en') ? fmtEn(score,2) : fmt(score,2)) : "—";
      }

      // Price estimate if base rate provided (in currency per m²). We treat it as "per m²" baseline.
      if(outPrice){
        var rate = rateEl ? num(rateEl.value) : 0;
        if(rate>0 && a>0){
          // Convert index back to multiplier around 1 for base materials:
          var norm = score / (a * baseIndexPerM2);
          // Estimated price: area * rate * norm
          var est = a * rate * norm;
          // Setup cost: user can specify a fixed setup cost per run (pc_setup). For very small batches, add a minimal handling overhead.
          var total = est + setupTotal + handling;

          // Enforce minimum revenue per run (shop rule). If the run is shared with other parts, apply the share percentage.
var colorKey = String(colEl.value||'').toLowerCase();
var minPerRun = MIN_RUN_TOMAN[colorKey] || 0;
var share = 1.0;
if(sharedEl && sharedEl.checked){
  var util = utilEl ? num(utilEl.value||100) : 100;
  share = clamp(util/100, 0.10, 1.00);
}
var minTotal = (minPerRun>0) ? (minPerRun * runs * share) : 0;
if(minTotal>0 && total < minTotal){
  total = minTotal;
}

          // Show a confidence range.
// If user provided capacity per run and setup, range is tighter; otherwise wider.
          var userCap = packEl ? Math.floor(num(packEl.value||0)) : 0;
          var userSetup = setupEl ? num(setupEl.value||0) : 0;
          var spread = (userCap>0 && userSetup>0) ? 0.08 : 0.12;
          var lo = total * (1 - spread);
          var hi = total * (1 + spread);
          if(typeof minTotal !== 'undefined' && minTotal>0){
            lo = Math.max(lo, minTotal);
            hi = Math.max(hi, minTotal);
          }

          var lang3 = currentLang();
          var unit = (lang3==='en') ? " Toman" : " تومان";
          outPrice.textContent = (lang3==='en')
            ? ("Estimated: " + fmtEn(lo,0) + " – " + fmtEn(hi,0) + unit)
            : ("حدود: " + fmt(lo,0) + " تا " + fmt(hi,0) + unit);
          // Sync to mobile sticky bar (if present)
          var mobilePriceEl = document.getElementById('pc_mobile_price');
          if(mobilePriceEl){
            mobilePriceEl.textContent = outPrice.textContent || '—';
          }
        }else{
          outPrice.textContent = "";
          var mobilePriceEl2 = document.getElementById('pc_mobile_price');
          if(mobilePriceEl2){ mobilePriceEl2.textContent = '—'; }
        }
      }

      // Breakdown
      if(outBreak){
        var lang4 = currentLang();
        function row(labelFa, labelEn, val){
          var lab = (lang4==='en') ? labelEn : labelFa;
          var v = (lang4==='en') ? fmtEn(val,2) : fmt(val,2);
          return '<div class="bd-row"><div class="bd-l">'+escapeHtml(lab)+'</div><div class="bd-v">'+escapeHtml(v)+'</div></div>';
        }
        var html = '';
        // Core multipliers
        html += row('ضریب جنس','Material coeff.', mk);
        html += row('ضریب فینیش','Finish coeff.', fk);
        html += row('ضریب رنگ','Color coeff.', ck);
        html += row('پیچیدگی','Complexity', xk);
        html += row('ضریب تیراژ','Quantity factor', q);

        // Process / capacity
        html += row('ظرفیت هر ران','Pieces per run', pcsPerRun);
        html += row('تعداد ران','Runs', runs);
        html += row('ضریب ران','Runs factor', runFactor);

        // Cost add-ons
        html += row('ستاپ هر ران (تومان)','Setup per run (Toman)', setupPerRun);
        html += row('ستاپ کل (تومان)','Total setup (Toman)', setupTotal);
        html += row('هزینه هندلینگ (تومان)','Handling (Toman)', handling);
        if(typeof minPerRun !== 'undefined'){
          html += row('حداقل درآمد هر ران (تومان)','Min revenue per run (Toman)', minPerRun);
          html += row('سهم سفارش از ران','Order share of run', share);
          html += row('حداقل کل اعمال‌شده (تومان)','Applied minimum total (Toman)', minTotal);
        }

        // Area
        html += row('مساحت کل سفارش (m²)','Total area (m²)', totalArea);

        outBreak.innerHTML = html;
      }
    }

    function escapeHtml(s){
      return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    }

    // Bind
    var inputs=[shape,L_in,W_in,H_in,D_in,matEl,finEl,colEl,qtyEl];
    if(sharedEl) inputs.push(sharedEl);
    if(utilEl) inputs.push(utilEl);
    if(cxEl) inputs.push(cxEl);
    if(rateEl) inputs.push(rateEl);

    inputs.forEach(function(el){
      if(!el) return;
      el.addEventListener('input', render);
      el.addEventListener('change', render);
    });
    if(btn){
      btn.addEventListener('click', function(e){
        e.preventDefault();
        render();
      });
    }

    // initial render
    render();
  }


  

// ---- Pricing stepper (v100) ----
  (function initPricingStepper(){
    try{
      var stepper = document.getElementById('pricingStepper');
      if(!stepper) return;
      var steps = Array.prototype.slice.call(stepper.querySelectorAll('.step'));
      if(!steps.length) return;
      var dots = Array.prototype.slice.call(stepper.querySelectorAll('.stepper-dot'));
      var prev = document.getElementById('pricingPrev');
      var next = document.getElementById('pricingNext');
      var current = 1;

      function show(n){
        current = Math.max(1, Math.min(3, n));
        steps.forEach(function(s){
          var sn = parseInt(s.getAttribute('data-step'),10);
          if(sn === current){ s.removeAttribute('hidden'); }
          else { s.setAttribute('hidden',''); }
        });
        dots.forEach(function(d){
          var dn = parseInt(d.getAttribute('data-step'),10);
          if(dn === current){ d.classList.add('is-active'); }
          else { d.classList.remove('is-active'); }
        });
        if(prev) prev.disabled = (current === 1);
        if(next){
          next.disabled = false;
          next.setAttribute('data-mode', current === 3 ? 'calc' : 'next');
          next.querySelector('span') && (next.querySelector('span').textContent = (current === 3 ? (document.documentElement.lang==='en'?'Calculate':'محاسبه') : (document.documentElement.lang==='en'?'Next':'بعدی')));
        }
      }

      function onDot(e){
        var n = parseInt(this.getAttribute('data-step'),10);
        show(n);
      }
      dots.forEach(function(d){ d.addEventListener('click', onDot); });

      if(prev) prev.addEventListener('click', function(){ show(current-1); });
      if(next) next.addEventListener('click', function(){
        if(current < 3){ show(current+1); return; }
        // step 3: trigger calculate
        var btn = document.getElementById('pc_calc');
        if(btn) btn.click();
      });

      show(1);
    }catch(e){ /* noop */ }
  })();

})();
