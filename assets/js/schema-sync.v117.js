/*!
 * Kavico Schema Sync (v117)
 * - Keeps JSON-LD inLanguage + key textual fields aligned with current UI language (FA/EN)
 * - Ensures FAQPage matches visible FAQ content
 */
(() => {
  const html = document.documentElement;

  const normalize = (l) => {
    l = (l || '').toLowerCase();
    if (l.startsWith('en')) return 'en';
    return 'fa';
  };

  const bcp47 = (l) => (l === 'en' ? 'en' : 'fa-IR');

  const getMeta = (name) => {
    const el = document.querySelector(`meta[name="${name}"]`);
    return el ? (el.getAttribute('content') || '') : '';
  };

  const textOf = (sel) => {
    const el = document.querySelector(sel);
    return el ? (el.textContent || '').trim() : '';
  };

  const buildFaqEntitiesFromDom = () => {
    const wrap = document.querySelector('#inline-faq .faq-hero-items[data-faq-source="1"]')
              || document.querySelector('.faq-hero-items[data-faq-source="1"]');
    if (!wrap) return null;

    const items = Array.from(wrap.querySelectorAll('.faq-item'));
    const out = [];
    items.forEach((it) => {
      const q = (it.querySelector('.faq-q span')?.textContent || '').trim();
      const a = (it.querySelector('.faq-a span')?.textContent || '').trim();
      if (!q || !a) return;
      out.push({
        "@type": "Question",
        "name": q,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": a
        }
      });
    });
    return out.length ? out : null;
  };

  const updateNode = (node, lang) => {
    if (!node || typeof node !== 'object') return;

    // Update language fields
    if (node.inLanguage) node.inLanguage = bcp47(lang);
    if (node.availableLanguage) node.availableLanguage = [bcp47(lang), (lang === 'en' ? 'fa-IR' : 'en')];

    const type = node['@type'];

    // Update page-level text fields from the DOM to match current language
    if (type === 'WebPage' || type === 'AboutPage' || type === 'ContactPage' || type === 'CollectionPage') {
      node.name = document.title || node.name;
      node.description = getMeta('description') || node.description;
      node.inLanguage = bcp47(lang);
    }

    if (type === 'BlogPosting' || type === 'Article' || type === 'HowTo') {
      const h1 = textOf('main h1') || textOf('h1');
      if (h1) node.headline = h1;
      const desc = getMeta('description');
      if (desc) node.description = desc;
      node.inLanguage = bcp47(lang);
    }

    if (type === 'Service' || type === 'WebApplication') {
      const h1 = textOf('main h1') || textOf('h1');
      if (h1) node.name = h1;
      const desc = getMeta('description');
      if (desc) node.description = desc;
      node.inLanguage = bcp47(lang);
    }

    if (type === 'FAQPage') {
      const faqs = buildFaqEntitiesFromDom();
      if (faqs) node.mainEntity = faqs;
      node.inLanguage = bcp47(lang);
    }

    // Recurse
    Object.keys(node).forEach((k) => {
      const v = node[k];
      if (Array.isArray(v)) v.forEach((x) => updateNode(x, lang));
      else if (v && typeof v === 'object') updateNode(v, lang);
    });
  };

  const updateSchemas = () => {
    try {
      const lang = normalize(html.getAttribute('lang') || 'fa');
      const scripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
      scripts.forEach((sc) => {
        const raw = sc.textContent?.trim();
        if (!raw) return;
        let data;
        try { data = JSON.parse(raw); } catch(_e) { return; }

        updateNode(data, lang);

        // Ensure FAQPage in @graph also updated
        sc.textContent = JSON.stringify(data, null, 0);
      });
    } catch(_e) {}
  };

  // Hook applyI18n (when language toggles)
  try {
    const prev = window.applyI18n;
    if (typeof prev === 'function') {
      window.applyI18n = function() {
        const r = prev.apply(this, arguments);
        setTimeout(updateSchemas, 80);
        return r;
      };
    }
  } catch(_e) {}

  // Observe html lang changes as a fallback
  try {
    const mo = new MutationObserver(() => setTimeout(updateSchemas, 50));
    mo.observe(html, { attributes: true, attributeFilter: ['lang', 'dir'] });
  } catch(_e) {}

  // Initial
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(updateSchemas, 50), { once: true });
  } else {
    setTimeout(updateSchemas, 50);
  }
})();