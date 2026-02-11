/* home-coatings-compare.v2.js - Kavico Home A/B Coatings Compare (bilingual) */
(function(){
  const root = document.getElementById('coatingsCompare');
  if(!root) return;

  const currentLang = () => {
    const l = (document.documentElement.getAttribute('lang') || 'fa').toLowerCase();
    return l.startsWith('en') ? 'en' : 'fa';
  };
  const t = (fa, en) => (currentLang()==='en' ? en : fa);

  
  function pill(text, color){
    const span = document.createElement('span');
    span.className = 'cmp-pill';
    if(color){ span.style.setProperty('--pill-color', color); }
    const dot = document.createElement('span');
    dot.className = 'dot';
    span.appendChild(dot);
    const t = document.createElement('span');
    t.textContent = text;
    span.appendChild(t);
    return span;
  }
const data = {
    gold: {
      key: 'gold',
      titleFa: 'طلایی (PVD)',        titleEn: 'Gold (PVD)',
      badgeFa: 'لوکس و پرفروش',
      accent: '#f7d26a',      badgeEn: 'Luxury • Best seller',
      gradient: 'linear-gradient(135deg,#8a6b17,#f7d26a 45%,#b18a2a)',
      image: 'url("../../img/blog-pvd-colors.webp")',
      bestForFa: 'شیرآلات، یراق‌آلات دکوراتیو، قطعات نمایشی',
      bestForEn: 'Faucets, decorative hardware, showcase parts',
      feelFa: 'درخشان و چشمگیر، مناسب سبک‌های لوکس',
      feelEn: 'Bright, eye‑catching, luxury vibe',
      durabilityFa: 'بالا (در صورت آماده‌سازی و اجرای درست)',
      durabilityEn: 'High (with proper prep & process)',
      careFa: 'دستمال نرم + شوینده ملایم، پرهیز از اسکاچ زبر',
      careEn: 'Soft cloth + mild cleaner; avoid abrasive pads',
      leadTimeFa: 'معمولاً کوتاه تا متوسط',
      leadTimeEn: 'Usually short to medium',
      ctaPrimary: { href: 'services/decorative-pvd/', labelFa: 'جزئیات PVD', labelEn: 'PVD details' },
      ctaSecondary:{ href: 'shop/', labelFa: 'مشاهده محصولات', labelEn: 'View products' }
    },
    smoke: {
      key: 'smoke',
      titleFa: 'دودی (PVD)',        titleEn: 'Smoke / gunmetal (PVD)',
      badgeFa: 'مدرن و خاص',
      accent: '#7d8790',        badgeEn: 'Modern • Distinct',
      gradient: 'linear-gradient(135deg,#111827,#6b7280 45%,#0b1220)',
      image: 'url("../../img/blog-compare.webp")',
      bestForFa: 'شیرآلات مدرن، فضاهای مینیمال، اکسسوری‌های تیره',
      bestForEn: 'Modern faucets, minimal spaces, dark accessories',
      feelFa: 'کنتراست بالا، ظاهر مدرن و صنعتی',
      feelEn: 'High contrast, modern/industrial look',
      durabilityFa: 'بالا (مقاوم در برابر خط و خش‌های سبک)',
      durabilityEn: 'High (resists light scratches)',
      careFa: 'تمیزکاری منظم برای جلوگیری از لکه آب',
      careEn: 'Regular wipe to prevent water spots',
      leadTimeFa: 'کوتاه تا متوسط',
      leadTimeEn: 'Short to medium',
      ctaPrimary: { href: 'services/decorative-pvd/', labelFa: 'جزئیات PVD', labelEn: 'PVD details' },
      ctaSecondary:{ href: 'tools/pricing/', labelFa: 'استعلام قیمت', labelEn: 'Get pricing' }
    },
    rosegold: {
      key: 'rosegold',
      titleFa: 'رزگلد (PVD)',       titleEn: 'Rose gold (PVD)',
      badgeFa: 'ترند و جذاب',
      accent: '#ffb4a1',       badgeEn: 'Trendy • Warm',
      gradient: 'linear-gradient(135deg,#7a2d2c,#ffb4a1 45%,#8b3a3a)',
      image: 'url("../../img/blog-luxury-pvd.webp")',
      bestForFa: 'اکسسوری حمام و آشپزخانه، دستگیره‌ها، دکور',
      bestForEn: 'Bath/kitchen accessories, handles, décor',
      feelFa: 'گرم و ترند، مناسب ترکیب با سنگ و چوب',
      feelEn: 'Warm & trendy; pairs well with stone/wood',
      durabilityFa: 'بالا (با رعایت نگهداری صحیح)',
      durabilityEn: 'High (with proper care)',
      careFa: 'پرهیز از مواد اسیدی قوی و سفیدکننده‌ها',
      careEn: 'Avoid strong acids and bleach',
      leadTimeFa: 'کوتاه تا متوسط',
      leadTimeEn: 'Short to medium',
      ctaPrimary: { href: 'services/decorative-pvd/', labelFa: 'جزئیات PVD', labelEn: 'PVD details' },
      ctaSecondary:{ href: 'shop/', labelFa: 'مشاهده محصولات', labelEn: 'View products' }
    },
    silver: {
      key: 'silver',
      titleFa: 'نقره‌ای (نیکل/کروم)', titleEn: 'Silver (Nickel/Chrome)',
      badgeFa: 'کلاسیک و اقتصادی',
      accent: '#cbd5e1',    badgeEn: 'Classic • Cost‑effective',
      gradient: 'linear-gradient(135deg,#9ca3af,#f3f4f6 45%,#6b7280)',
      image: 'url("../../img/blog-nickel-chrome.webp")',
      bestForFa: 'قطعات مصرفی، شیرآلات کلاسیک، قطعات صنعتی',
      bestForEn: 'Everyday parts, classic faucets, industrial parts',
      feelFa: 'تمیز و کلاسیک، هماهنگ با اکثر فضاها',
      feelEn: 'Clean & classic; matches most spaces',
      durabilityFa: 'خوب تا بسیار خوب (بسته به ضخامت و زیرکار)',
      durabilityEn: 'Good to very good (depends on thickness & base)',
      careFa: 'شوینده ملایم، خشک‌کردن بعد از شستشو',
      careEn: 'Mild cleaner; dry after washing',
      leadTimeFa: 'معمولاً کوتاه',
      leadTimeEn: 'Usually short',
      ctaPrimary: { href: 'services/nickel-chrome-plating/', labelFa: 'جزئیات نیکل/کروم', labelEn: 'Nickel/Chrome details' },
      ctaSecondary:{ href: 'tools/pricing/', labelFa: 'استعلام قیمت', labelEn: 'Get pricing' }
    }
  };

  const selectA = root.querySelector('#coatA');
  const selectB = root.querySelector('#coatB');
  const cardA = root.querySelector('[data-card="A"]');
  const cardB = root.querySelector('[data-card="B"]');
  const table = root.querySelector('#coatCompareTable');
  const tableWrap = table.closest('.compareTableWrap') || root.querySelector('.compareTableWrap');

  if(!selectA || !selectB || !cardA || !cardB || !table) return;

  const getText = (item, key) => item[(currentLang()==='en' ? key + 'En' : key + 'Fa')] || '';

  function fillCard(el, item){
    el.style.setProperty('--coat-gradient', item.gradient);
    el.style.setProperty('--coat-image', item.image || 'none');

    const titleEl = el.querySelector('[data-title]');
    const badgeEl = el.querySelector('[data-badge]');
    const bestEl  = el.querySelector('[data-bestfor]');
    const feelEl  = el.querySelector('[data-feel]');

    if(titleEl) titleEl.textContent = getText(item,'title');
    if(badgeEl) badgeEl.textContent = getText(item,'badge');
    if(bestEl)  bestEl.textContent  = getText(item,'bestFor');
    if(feelEl)  feelEl.textContent  = getText(item,'feel');

    const pills = el.querySelector('[data-pills]');
    if(pills){
      pills.innerHTML = '';
      const pill = (txt) => {
        const s = document.createElement('span');
        s.className = 'comparePill';
        s.textContent = txt;
        return s;
      };
      pills.appendChild(pill(t('دوام: ','Durability: ') + getText(item,'durability')));
      pills.appendChild(pill(t('نگهداری: ','Care: ') + getText(item,'care')));
      pills.appendChild(pill(t('زمان تحویل: ','Lead time: ') + getText(item,'leadTime')));
    }

    const cta1 = el.querySelector('[data-cta-primary]');
    const cta2 = el.querySelector('[data-cta-secondary]');
    if(cta1){
      cta1.setAttribute('href', item.ctaPrimary.href);
      cta1.textContent = t(item.ctaPrimary.labelFa, item.ctaPrimary.labelEn);
    }
    if(cta2){
      cta2.setAttribute('href', item.ctaSecondary.href);
      cta2.textContent = t(item.ctaSecondary.labelFa, item.ctaSecondary.labelEn);
    }

    // short preview swap animation (CSS-driven)
    try{
      el.classList.remove('is-switching');
      void el.offsetWidth;
      el.classList.add('is-switching');
      clearTimeout(el.__swT);
      el.__swT = setTimeout(function(){ el.classList.remove('is-switching'); }, 520);
    }catch(e){}
  }

  function updateTable(a,b){
    const rows = [
      [t('بهترین کاربرد','Best for'), getText(a,'bestFor'), getText(b,'bestFor')],
      [t('حس ظاهری','Look & feel'), getText(a,'feel'), getText(b,'feel')],
      [t('دوام','Durability'), getText(a,'durability'), getText(b,'durability')],
      [t('نگهداری','Care'), getText(a,'care'), getText(b,'care')],
      [t('زمان تحویل','Lead time'), getText(a,'leadTime'), getText(b,'leadTime')]
    ];
    const tbody = table.querySelector('tbody');
    if(!tbody) return;
    tbody.innerHTML = '';

    
    if (tableWrap) { tableWrap.classList.add('is-ready'); }
rows.forEach(r => {
      const tr = document.createElement('tr');
      const th = document.createElement('th'); th.textContent = r[0];
      const td1 = document.createElement('td'); td1.appendChild(pill(String(r[1]||''), a.accent));
      const td2 = document.createElement('td'); td2.appendChild(pill(String(r[2]||''), b.accent));

      if(String(r[1]).trim() !== String(r[2]).trim()){
        td1.classList.add('is-diff');
        td2.classList.add('is-diff');
      }

      tr.appendChild(th); tr.appendChild(td1); tr.appendChild(td2);
      tbody.appendChild(tr);
    });
  }

  function apply(){
    const a = data[selectA.value] || data.gold;
    const b = data[selectB.value] || data.smoke;
    fillCard(cardA, a);
    fillCard(cardB, b);
    updateTable(a,b);
  }

  selectA.addEventListener('change', apply);
  selectB.addEventListener('change', apply);

  // Re-apply on language toggle (app.min dispatches a custom event)
  window.addEventListener('kavico:langchange', apply);
  window.addEventListener('kavico:i18n-applied', apply);

  apply();
})();