/* Jewellery premium features: recently viewed, zoom/lightbox, size guide modal,
   sticky add-to-bag, share, back-to-top. */
/* Prices rebuilt in the browser follow the store's money format, like the Liquid `money` filter. */
const themeMoney = (cents) => {
  const format = window.themeMoneyFormat || '{{amount}}';
  return format.replace(/\{\{\s*(\w+)\s*\}\}/, (all, style) => {
    const decimals = style.includes('no_decimals') ? 0 : 2;
    const [whole, fraction] = (cents / 100).toFixed(decimals).split('.');
    const thousands = style.includes('space') ? ' ' : style.includes('apostrophe') ? "'" : style.includes('with_comma') ? '.' : ',';
    const point = style.includes('with_comma') ? ',' : '.';
    return whole.replace(/\B(?=(\d{3})+(?!\d))/g, thousands) + (fraction ? point + fraction : '');
  }).replace(/<[^>]*>/g, '');
};

(() => {
  const body = document.body;
  const store = {
    get: (k) => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
  };
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const root = () => window.Shopify?.routes?.root || '/';

  const cardHtml = (p) => `<li class="catalog-card"><div class="catalog-card__media"><a href="${esc(p.url)}">${p.featured_image ? `<img src="${esc(p.featured_image)}" alt="${esc(p.title)}" loading="lazy">` : ''}</a></div>
    <a href="${esc(p.url)}" class="catalog-card__info"><h3>${esc(p.title)}</h3><p>${themeMoney(p.price)}</p></a></li>`;

  /* ---------- Recently viewed ---------- */
  const RV = 'sprinix_recent';
  const initRecent = async () => {
    const sec = document.querySelector('[data-recent]');
    if (!sec) return;
    const current = sec.dataset.current;
    const max = Number(sec.dataset.max) || 4;
    let list = store.get(RV).filter((h) => h !== current);
    store.set(RV, [current, ...list].slice(0, 12));
    list = list.slice(0, max);
    if (!list.length) return;
    const items = await Promise.all(list.map((h) => fetch(`${root()}products/${encodeURIComponent(h)}.js`).then((r) => (r.ok ? r.json() : null)).catch(() => null)));
    const good = items.filter(Boolean);
    if (!good.length) return;
    sec.querySelector('[data-recent-grid]').innerHTML = good.map(cardHtml).join('');
    sec.hidden = false;
  };

  /* ---------- Modals (size guide) ---------- */
  document.addEventListener('click', (e) => {
    const open = e.target.closest('[data-modal-open]');
    if (open) {
      const m = document.getElementById(open.dataset.modalOpen);
      if (m) { m.hidden = false; body.classList.add('quick-view-open'); requestAnimationFrame(() => m.classList.add('is-open')); m.querySelector('.modal__dialog')?.focus(); }
      return;
    }
    if (e.target.closest('[data-modal-close]')) closeModals();
  });
  const closeModals = () => {
    document.querySelectorAll('[data-modal]:not([hidden])').forEach((m) => {
      m.classList.remove('is-open');
      window.setTimeout(() => { m.hidden = true; }, 250);
    });
    body.classList.remove('quick-view-open');
  };

  /* ---------- Image zoom + lightbox ---------- */
  const lightbox = () => document.querySelector('[data-lightbox]');
  const closeLightbox = () => { const l = lightbox(); if (l) { l.hidden = true; body.classList.remove('quick-view-open'); } };

  document.addEventListener('mousemove', (e) => {
    const z = e.target.closest('[data-zoom]');
    if (!z || !window.matchMedia('(hover: hover)').matches) return;
    const img = z.querySelector('img#ProductMainImage');
    if (!img) return;
    const r = z.getBoundingClientRect();
    img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-lightbox-close]') || e.target === lightbox()) { closeLightbox(); return; }
    const open = e.target.closest('[data-lightbox-open], [data-zoom] img');
    if (open) {
      const img = document.getElementById('ProductMainImage');
      const l = lightbox();
      if (!img || !l) return;
      l.querySelector('[data-lightbox-img]').src = img.currentSrc || img.src;
      l.hidden = false;
      body.classList.add('quick-view-open');
    }
  });

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeLightbox(); closeModals(); } });

  /* ---------- Share ---------- */
  document.addEventListener('click', async (e) => {
    const wa = e.target.closest('[data-whatsapp]');
    if (wa) { wa.href = 'https://wa.me/?text=' + encodeURIComponent(`${wa.dataset.title} ${location.href}`); return; }
    const btn = e.target.closest('[data-share]');
    if (!btn) return;
    const data = { title: btn.dataset.title, url: location.href };
    if (navigator.share) { try { await navigator.share(data); } catch (err) { /* cancelled */ } return; }
    try { await navigator.clipboard.writeText(location.href); const l = btn.querySelector('span') || btn; const t = l.textContent; l.textContent = 'Link copied ✓'; setTimeout(() => { l.textContent = t; }, 1800); } catch (err) { /* ignore */ }
  });

  /* ---------- Sticky add-to-bag ---------- */
  const initSticky = () => {
    document.querySelectorAll('[data-sticky-atc]').forEach((bar) => {
      const root = bar.closest('.shopify-section') || document;
      const form = root.querySelector('[data-product-form]');
      const mainBtn = form?.querySelector('.product__add');
      if (!mainBtn || !('IntersectionObserver' in window)) return;
      bar.hidden = false;
      new IntersectionObserver(([entry]) => {
        const gone = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        bar.classList.toggle('is-visible', gone);
      }).observe(mainBtn);
      bar.querySelector('[data-sticky-atc-btn]')?.addEventListener('click', () => form.requestSubmit());
    });
  };

  /* ---------- Back to top ---------- */
  const initTop = () => {
    const btn = document.querySelector('[data-back-to-top]');
    if (!btn) return;
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    window.addEventListener('scroll', () => { btn.hidden = window.scrollY < 600; }, { passive: true });
  };

  document.addEventListener('DOMContentLoaded', () => {
    initRecent(); initSticky(); initTop();
  });
  document.addEventListener('shopify:section:load', initSticky);
})();

/* ---------- Variant swatches, mega menu ---------- */
(() => {
  /* Variant swatches */
  const initVariants = () => document.querySelectorAll('[data-product-form]').forEach(initVariantForm);
  const initVariantForm = (form) => {
    if (form.__variantsReady) return;
    const root = form.closest('.shopify-section') || document;
    const json = form.querySelector('[data-variants-json]');
    if (!json) return;
    form.__variantsReady = true;
    let variants;
    try { variants = JSON.parse(json.textContent); } catch (e) { return; }
    const idInput = form.querySelector('[data-variant-id]');
    const addBtn = form.querySelector('.product__add');
    const stickyBtn = root.querySelector('[data-sticky-atc-btn]');
    const priceEl = root.querySelector('[data-product-price]');
    const stickyPrice = root.querySelector('.sticky-atc__text span');
    const mainImg = root.querySelector('#ProductMainImage');
    const groups = [...form.querySelectorAll('[data-option-index]')];

    const selected = () => groups.map((g) => g.querySelector('input:checked')?.value);
    const match = (vals) => variants.find((v) => v.options.every((o, i) => o === vals[i]));

    const thumbs = [...root.querySelectorAll('.product__thumb')];
    const norm = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    const setMain = (src, thumb) => {
      if (!mainImg || !src) return;
      thumbs.forEach((t) => t.classList.toggle('is-active', t === thumb));
      if (mainImg.currentSrc === src || mainImg.getAttribute('src') === src) return;
      mainImg.classList.add('is-swapping');
      const next = new Image();
      const done = () => { mainImg.removeAttribute('srcset'); mainImg.src = src; mainImg.classList.remove('is-swapping'); };
      next.onload = done; next.onerror = done; next.src = src;
    };
    const showVariantImage = (v, vals) => {
      let thumb = null;
      const fid = v.featured_image && v.featured_image.id;
      if (fid) thumb = thumbs.find((t) => String(t.dataset.imageId) === String(fid));
      if (!thumb) { // fallback: image alt text mentions a selected option (e.g. "Rose Gold")
        const keys = vals.map(norm).filter(Boolean);
        thumb = thumbs.find((t) => { const a = norm(t.dataset.alt); return a && keys.some((k) => a.includes(k)); });
      }
      if (thumb) setMain(thumb.dataset.full, thumb);
      else if (v.featured_image && v.featured_image.src) setMain(v.featured_image.src, null);
    };
    let firstRun = true;
    // The block setting decides whether a badge is used; remember it before the price is rebuilt.
    const saveBadge = priceEl?.dataset.saveLabel || '';

    const refresh = () => {
      const vals = selected();
      groups.forEach((g, gi) => {
        g.querySelector('[data-option-label]').textContent = vals[gi] || '';
        g.querySelectorAll('input').forEach((input) => {
          const test = vals.slice(); test[gi] = input.value;
          const v = match(test);
          input.closest('.option').classList.toggle('is-unavailable', !v || !v.available);
        });
      });
      const v = match(vals);
      const label = addBtn?.dataset.addLabel || 'Add to bag';
      if (!v) { if (addBtn) { addBtn.disabled = true; addBtn.textContent = 'Unavailable'; } return; }
      idInput.value = v.id;
      if (addBtn) { addBtn.disabled = !v.available; addBtn.textContent = v.available ? label : 'Sold out'; }
      if (stickyBtn) { stickyBtn.disabled = !v.available; stickyBtn.textContent = v.available ? label : 'Sold out'; }
      const priceHtml = themeMoney(v.price) + (v.compare_at_price > v.price ? `<s>${themeMoney(v.compare_at_price)}</s>` : '')
        + (saveBadge && v.compare_at_price > v.price ? `<span class="product__save">${saveBadge.replace(/[<>&]/g, '')} ${Math.floor((v.compare_at_price - v.price) * 100 / v.compare_at_price)}%</span>` : '');
      if (priceEl) priceEl.innerHTML = priceHtml;
      if (stickyPrice) stickyPrice.textContent = themeMoney(v.price);
      const unitEl = root.querySelector('[data-unit-price]');
      if (unitEl) {
        const m = v.unit_price_measurement;
        unitEl.hidden = !m;
        if (m) unitEl.textContent = `${themeMoney(v.unit_price)} / ${m.reference_value === 1 ? '' : m.reference_value}${m.reference_unit}`;
      }
      if (!firstRun) showVariantImage(v, vals);
      firstRun = false;
      const url = new URL(location.href); url.searchParams.set('variant', v.id);
      history.replaceState(null, '', url);
      document.dispatchEvent(new CustomEvent('variant:change', { detail: { variant: v, root } }));
    };
    form.addEventListener('change', (e) => { if (e.target.closest('[data-option-index]')) refresh(); });
    refresh();
  };

  /* Mega menu: hover intent, click/touch toggle, keyboard + aria */
  const initMega = () => {
    const all = document.querySelectorAll('[data-mega]');
    const closeAll = (except) => all.forEach((x) => { if (x !== except) x.__set && x.__set(false); });
    all.forEach((m) => {
      if (m.__ready) return; m.__ready = true;
      const trigger = m.querySelector('.mega__trigger');
      let timer;
      const set = (open) => { clearTimeout(timer); m.classList.toggle('is-open', open); trigger.setAttribute('aria-expanded', String(open)); };
      m.__set = set;
      const later = (open, ms) => { clearTimeout(timer); timer = setTimeout(() => { if (open) closeAll(m); set(open); }, ms); };
      m.addEventListener('mouseenter', (e) => { if (e.pointerType !== 'touch') later(true, 80); });
      m.addEventListener('mouseleave', () => later(false, 180));
      m.addEventListener('focusin', () => { closeAll(m); set(true); });
      m.addEventListener('focusout', (e) => { if (!m.contains(e.relatedTarget)) set(false); });
      m.addEventListener('keydown', (e) => { if (e.key === 'Escape') { set(false); trigger.focus(); } });
      // touch devices: first tap opens the panel, second tap follows the link
      trigger.addEventListener('click', (e) => {
        if (window.matchMedia('(hover: none)').matches && !m.classList.contains('is-open')) { e.preventDefault(); closeAll(m); set(true); }
      });
    });
    if (!document.__megaOutside) {
      document.__megaOutside = true;
      document.addEventListener('click', (e) => { if (!e.target.closest('[data-mega]')) document.querySelectorAll('[data-mega].is-open').forEach((x) => x.__set && x.__set(false)); });
    }
  };

  document.addEventListener('DOMContentLoaded', () => { initVariants(); initMega(); });
  document.addEventListener('shopify:section:load', () => { initMega(); initVariants(); });
})();

/* Product card image carousel */
(function () {
  function update(c) {
    var t = c.querySelector('[data-card-track]');
    var w = t.clientWidth || 1;
    var i = Math.round(t.scrollLeft / w);
    var n = t.children.length;
    var p = c.querySelector('[data-card-prev]'), x = c.querySelector('[data-card-next]');
    c.querySelectorAll('.catalog-card__dot').forEach(function (d, k) { d.classList.toggle('is-active', k === i); });
    if (p) p.disabled = i <= 0;
    if (x) x.disabled = i >= n - 1;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-card-prev], [data-card-next]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var c = b.closest('[data-card-carousel]');
    var t = c.querySelector('[data-card-track]');
    var w = t.clientWidth, n = t.children.length, i = Math.round(t.scrollLeft / w);
    i += b.hasAttribute('data-card-next') ? 1 : -1;
    if (i >= n || i < 0) return;
    t.scrollTo({ left: i * w, behavior: 'smooth' });
  });
  document.addEventListener('scroll', function (e) {
    if (e.target.matches && e.target.matches('[data-card-track]')) update(e.target.closest('[data-card-carousel]'));
  }, true);
  function flipTo(c, left) {
    var t = c.querySelector('[data-card-track]');
    if (t.children.length < 2) return;
    t.scrollTo({ left: left, behavior: 'smooth' });
  }
  if (window.matchMedia('(hover: hover)').matches) {
    document.addEventListener('mouseover', function (e) {
      var c = e.target.closest && e.target.closest('[data-card-carousel]');
      if (!c || c.contains(e.relatedTarget)) return;
      flipTo(c, c.querySelector('[data-card-track]').clientWidth);
    });
    document.addEventListener('mouseout', function (e) {
      var c = e.target.closest && e.target.closest('[data-card-carousel]');
      if (!c || c.contains(e.relatedTarget)) return;
      flipTo(c, 0);
    });
  }
  function init() { document.querySelectorAll('[data-card-carousel]').forEach(update); }
  if (document.readyState !== 'loading') init(); else document.addEventListener('DOMContentLoaded', init);
})();

/* Testimonials carousel (infinite loop) */
(function () {
  function setup(root) {
    var track = root.querySelector('[data-t-track]');
    var noop = document.createElement('button');
    var prev = root.querySelector('[data-t-prev]') || noop;
    var next = root.querySelector('[data-t-next]') || noop;
    var dotsEl = root.querySelector('[data-t-dots]') || document.createElement('div');
    var loop = root.hasAttribute('data-loop');
    var originals = Array.prototype.slice.call(track.children);
    var N = 0, paused = false, settle;
    function items() { return track.children; }
    function perView() { return Math.max(1, Math.round(track.clientWidth / originals[0].offsetWidth)); }
    function step() {
      var it = items();
      return it[1] ? it[1].offsetLeft - it[0].offsetLeft : it[0].offsetWidth;
    }
    function jump(left) {
      track.style.scrollSnapType = 'none';
      track.scrollLeft = left;
      track.style.scrollSnapType = '';
    }
    function clearClones() {
      Array.prototype.slice.call(track.querySelectorAll('[data-clone]')).forEach(function (c) { track.removeChild(c); });
    }
    function clone(el) {
      var c = el.cloneNode(true);
      c.setAttribute('data-clone', ''); c.setAttribute('aria-hidden', 'true');
      c.removeAttribute('data-reveal'); c.removeAttribute('data-shopify-editor-block');
      c.style.removeProperty('--reveal-delay');
      return c;
    }
    function realIndex() {
      var raw = Math.round(track.scrollLeft / step()) - N;
      var n = originals.length;
      return ((raw % n) + n) % n;
    }
    function build() {
      clearClones(); N = 0;
      var scrollable = track.scrollWidth > track.clientWidth + 2;
      root.classList.toggle('is-scrollable', scrollable);
      dotsEl.innerHTML = '';
      if (!scrollable) return;
      if (loop) {
        N = Math.min(perView(), originals.length);
        for (var k = 0; k < N; k++) {
          track.appendChild(clone(originals[k]));
          track.insertBefore(clone(originals[originals.length - 1 - k]), track.firstChild);
        }
        jump(N * step());
      }
      var count = loop ? originals.length : Math.max(1, originals.length - perView() + 1);
      for (var i = 0; i < count; i++) {
        var b = document.createElement('button');
        b.type = 'button'; b.setAttribute('aria-label', 'Go to review ' + (i + 1));
        b.addEventListener('click', (function (n) { return function () { track.scrollTo({ left: (n + N) * step(), behavior: 'smooth' }); }; })(i));
        dotsEl.appendChild(b);
      }
      update();
    }
    function update() {
      var idx = loop ? realIndex() : Math.round(track.scrollLeft / step());
      var dots = dotsEl.children;
      for (var i = 0; i < dots.length; i++) dots[i].classList.toggle('is-active', i === idx);
      if (!loop) {
        prev.disabled = track.scrollLeft <= 2;
        next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
      }
    }
    // After a smooth scroll ends inside the cloned zone, silently jump to the matching real card.
    function normalize() {
      if (!loop || !N) return;
      var raw = Math.round(track.scrollLeft / step()), n = originals.length;
      if (raw >= N + n) jump((raw - n) * step());
      else if (raw < N) jump((raw + n) * step());
    }
    function onScroll() {
      update();
      clearTimeout(settle);
      settle = setTimeout(normalize, 120);
    }
    function go(dir) {
      if (!loop) {
        var atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
        if (dir > 0 && atEnd) track.scrollTo({ left: 0, behavior: 'smooth' });
        else track.scrollBy({ left: dir * step(), behavior: 'smooth' });
        return;
      }
      normalize();
      track.scrollBy({ left: dir * step(), behavior: 'smooth' });
    }
    prev.addEventListener('click', function () { go(-1); });
    next.addEventListener('click', function () { go(1); });
    track.addEventListener('scroll', onScroll, { passive: true });
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(build, 150); });
    var sec = parseInt(root.getAttribute('data-autoplay'), 10);
    if (sec && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.addEventListener('mouseenter', function () { paused = true; });
      root.addEventListener('mouseleave', function () { paused = false; });
      root.addEventListener('focusin', function () { paused = true; });
      root.addEventListener('focusout', function () { paused = false; });
      setInterval(function () {
        if (!paused && !document.hidden && root.classList.contains('is-scrollable')) go(1);
      }, sec * 1000);
    }
    build();
  }
  function init() { document.querySelectorAll('[data-testimonials]').forEach(function (r) { if (!r.dataset.ready) { r.dataset.ready = 1; setup(r); } }); }
  if (document.readyState !== 'loading') init(); else document.addEventListener('DOMContentLoaded', init);
  document.addEventListener('shopify:section:load', init);
})();
