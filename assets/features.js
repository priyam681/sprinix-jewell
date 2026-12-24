/* Jewellery premium features: wishlist, recently viewed, zoom/lightbox, size guide modal,
   gift note, sticky add-to-bag, share, back-to-top. */
(() => {
  const body = document.body;
  const store = {
    get: (k) => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
  };
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (cents) => {
    try { return new Intl.NumberFormat(document.documentElement.lang || undefined, { style: 'currency', currency: window.Shopify?.currency?.active || 'USD' }).format(cents / 100); }
    catch (e) { return (cents / 100).toFixed(2); }
  };

  /* ---------- Wishlist ---------- */
  const WL = 'sprinix_wishlist';
  const syncWishlist = (root = document) => {
    const list = store.get(WL);
    root.querySelectorAll('[data-wishlist-toggle]').forEach((btn) => {
      const on = list.includes(btn.dataset.handle);
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
  };

  const renderWishlistPage = async () => {
    const grid = document.querySelector('[data-wishlist-grid]');
    if (!grid) return;
    const empty = document.querySelector('[data-wishlist-empty]');
    const list = store.get(WL);
    empty.hidden = list.length > 0;
    const items = await Promise.all(list.map((h) => fetch(`/products/${encodeURIComponent(h)}.js`).then((r) => (r.ok ? r.json() : null)).catch(() => null)));
    grid.innerHTML = items.filter(Boolean).map((p) => cardHtml(p)).join('');
    syncWishlist(grid);
  };

  const cardHtml = (p) => `<li class="catalog-card"><div class="catalog-card__media"><a href="${esc(p.url)}">${p.featured_image ? `<img src="${esc(p.featured_image)}" alt="${esc(p.title)}" loading="lazy">` : ''}</a>
    <div class="catalog-card__actions"><button type="button" class="wishlist-btn wishlist-btn--card" data-wishlist-toggle data-handle="${esc(p.handle)}" aria-pressed="false" aria-label="Toggle wishlist"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.4C1.6 8 3.4 4.8 6.6 4.8c2 0 3.5 1.1 4.2 2.4h2.4c.7-1.3 2.2-2.4 4.2-2.4 3.2 0 5 3.2 3.9 6.3-1.8 4.8-9.3 9.4-9.3 9.4Z"/></svg></button></div></div>
    <a href="${esc(p.url)}" class="catalog-card__info"><h3>${esc(p.title)}</h3><p>${money(p.price)}</p></a></li>`;

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-wishlist-toggle]');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    let list = store.get(WL);
    const h = btn.dataset.handle;
    list = list.includes(h) ? list.filter((x) => x !== h) : [...list, h];
    store.set(WL, list);
    syncWishlist();
    if (btn.closest('[data-wishlist-grid]')) renderWishlistPage();
  });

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
    const items = await Promise.all(list.map((h) => fetch(`/products/${encodeURIComponent(h)}.js`).then((r) => (r.ok ? r.json() : null)).catch(() => null)));
    const good = items.filter(Boolean);
    if (!good.length) return;
    sec.querySelector('[data-recent-grid]').innerHTML = good.map(cardHtml).join('');
    sec.hidden = false;
    syncWishlist(sec);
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

  /* ---------- Gift note toggle ---------- */
  document.addEventListener('change', (e) => {
    if (e.target.matches('input[name="properties[Gift wrap]"]')) {
      const note = e.target.closest('form')?.querySelector('[data-gift-note]');
      if (note) note.hidden = !e.target.checked;
    }
  });

  /* ---------- Ask an expert (WhatsApp enquiry) ---------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-enquiry]');
    if (!a) return;
    const text = `${a.dataset.message || 'Hi, I would like to know more about'} ${a.dataset.title}\n${location.href}`;
    a.href = `https://wa.me/${a.dataset.phone}?text=${encodeURIComponent(text)}`;
  });

  /* ---------- Back in stock alert ---------- */
  document.addEventListener('variant:change', (e) => {
    const { variant, root } = e.detail;
    root.querySelectorAll('[data-stock-alert]').forEach((box) => {
      box.hidden = variant.available;
      box.dataset.variant = variant.title || '';
      box.dataset.variantId = variant.id;
    });
  });
  document.addEventListener('submit', (e) => {
    const box = e.target.closest('[data-stock-alert]');
    if (!box) return;
    const d = box.dataset;
    const variant = d.variant && d.variant !== 'Default Title' ? ` - ${d.variant}` : '';
    box.querySelector('[data-stock-alert-body]').value = `Back in stock request\nProduct: ${d.product}${variant}\nVariant ID: ${d.variantId}\nLink: ${d.url}?variant=${d.variantId}`;
  });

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
    syncWishlist(); renderWishlistPage(); initRecent(); initSticky(); initTop();
  });
})();

/* ---------- Wishlist count, compare, variant swatches, mega menu ---------- */
(() => {
  const store = {
    get: (k) => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (cents) => {
    try { return new Intl.NumberFormat(document.documentElement.lang || undefined, { style: 'currency', currency: window.Shopify?.currency?.active || 'USD' }).format(cents / 100); }
    catch (e) { return (cents / 100).toFixed(2); }
  };

  /* Wishlist header count */
  const WL = 'sprinix_wishlist';
  const updateWishCount = () => {
    const n = store.get(WL).length;
    document.querySelectorAll('[data-wishlist-count]').forEach((el) => { el.textContent = n; el.hidden = n < 1; });
  };
  document.addEventListener('click', (e) => { if (e.target.closest('[data-wishlist-toggle]')) setTimeout(updateWishCount, 0); });
  window.addEventListener('storage', updateWishCount);

  /* Compare (max 3) */
  const CP = 'sprinix_compare';
  const MAX = 3;
  const syncCompare = (root = document) => {
    const list = store.get(CP);
    root.querySelectorAll('[data-compare-toggle]').forEach((b) => {
      const on = list.includes(b.dataset.handle);
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    const bar = document.querySelector('[data-compare-bar]');
    if (bar) {
      const n = list.length;
      const countEl = bar.querySelector('[data-compare-count]');
      const prev = countEl.textContent;
      const label = `${n} of ${MAX} selected`;
      countEl.textContent = label;
      if (prev && prev !== label) { countEl.classList.remove('is-bump'); void countEl.offsetWidth; countEl.classList.add('is-bump'); }
      bar.querySelector('[data-compare-hint]').textContent = n < 2 ? 'Add one more to compare' : n === MAX ? 'Maximum reached' : 'Ready to compare';
      bar.querySelectorAll('.compare-bar__dots i').forEach((d, i) => d.classList.toggle('is-on', i < n));
      bar.querySelector('[data-compare-go]').classList.toggle('is-disabled', n < 2);
      bar.classList.toggle('is-visible', n > 0);
      bar.setAttribute('aria-hidden', String(n < 1));
    }
  };
  const compareLimit = () => {
    const bar = document.querySelector('[data-compare-bar]');
    if (!bar) return;
    bar.classList.remove('is-shake'); void bar.offsetWidth; bar.classList.add('is-shake');
    const hint = bar.querySelector('[data-compare-hint]');
    hint.textContent = `You can compare up to ${MAX} pieces`;
  };
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-compare-toggle]');
    if (btn) {
      e.preventDefault(); e.stopPropagation();
      let list = store.get(CP);
      const h = btn.dataset.handle;
      if (list.includes(h)) list = list.filter((x) => x !== h);
      else if (list.length >= MAX) { compareLimit(); return; }
      else list = [...list, h];
      store.set(CP, list); syncCompare();
      if (btn.closest('[data-compare-table]')) renderCompare();
      return;
    }
    const go = e.target.closest('[data-compare-go].is-disabled');
    if (go) { e.preventDefault(); compareLimit(); const h = document.querySelector('[data-compare-hint]'); if (h) h.textContent = 'Select at least 2 pieces'; return; }
    if (e.target.closest('[data-compare-clear]')) { store.set(CP, []); syncCompare(); renderCompare(); }
  });

  const renderCompare = async () => {
    const wrap = document.querySelector('[data-compare-table]');
    if (!wrap) return;
    const empty = document.querySelector('[data-compare-empty]');
    const list = store.get(CP);
    empty.hidden = list.length > 0;
    if (!list.length) { wrap.innerHTML = ''; return; }
    const items = (await Promise.all(list.map((h) => fetch(`/products/${encodeURIComponent(h)}.js`).then((r) => (r.ok ? r.json() : null)).catch(() => null)))).filter(Boolean);
    const text = (html) => { const d = document.createElement('div'); d.innerHTML = html || ''; const t = d.textContent.trim(); return t.length > 180 ? `${t.slice(0, 180)}…` : t; };
    const row = (label, fn) => `<tr><th scope="row">${label}</th>${items.map((p) => `<td>${fn(p)}</td>`).join('')}</tr>`;
    wrap.innerHTML = `<table class="compare-table"><tbody>
      ${row('', (p) => `${p.featured_image ? `<a href="${esc(p.url)}"><img src="${esc(p.featured_image)}" alt="${esc(p.title)}" loading="lazy"></a>` : ''}<a href="${esc(p.url)}" class="compare-table__title">${esc(p.title)}</a><button type="button" class="product__link-btn" data-compare-toggle data-handle="${esc(p.handle)}">Remove</button>`)}
      ${row('Price', (p) => money(p.price))}
      ${row('Collection', (p) => esc(p.type || '—'))}
      ${row('Brand', (p) => esc(p.vendor || '—'))}
      ${row('Options', (p) => p.options.filter((o) => o.name !== 'Title').map((o) => `${esc(o.name)}: ${esc((o.values || []).join(', '))}`).join('<br>') || '—')}
      ${row('Availability', (p) => (p.available ? 'In stock' : 'Sold out'))}
      ${row('Details', (p) => esc(text(p.description)) || '—')}
      ${row('', (p) => `<a class="luxury-button" href="${esc(p.url)}">View</a>`)}
    </tbody></table>`;
  };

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
      const priceHtml = money(v.price) + (v.compare_at_price > v.price ? `<s>${money(v.compare_at_price)}</s>` : '');
      if (priceEl) priceEl.innerHTML = priceHtml;
      if (stickyPrice) stickyPrice.textContent = money(v.price);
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

  window.SprinixSync = (root = document) => { syncWishlist(root); syncCompare(root); };
  document.addEventListener('DOMContentLoaded', () => { updateWishCount(); syncCompare(); renderCompare(); initVariants(); initMega(); });
  document.addEventListener('shopify:section:load', () => { initMega(); syncCompare(); initVariants(); initSticky(); });
})();

/* Product card image carousel */
(function () {
  function update(c) {
    var t = c.querySelector('[data-card-track]');
    var w = t.clientWidth || 1;
    var i = Math.round(t.scrollLeft / w);
    var n = t.children.length;
    var p = c.querySelector('[data-card-prev]'), x = c.querySelector('[data-card-next]');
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
    t.style.scrollSnapType = 'none';
    t.scrollLeft = left;
    t.style.scrollSnapType = '';
    c.classList.remove('is-flipping'); void c.offsetWidth; c.classList.add('is-flipping');
    update(c);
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
