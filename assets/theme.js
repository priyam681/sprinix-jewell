const shopRoot = () => window.Shopify?.routes?.root || '/';

document.addEventListener('DOMContentLoaded', () => {
  const accountToggle = document.querySelector('[data-account-toggle]');
  const accountPopover = document.querySelector('[data-account-popover]');
  const accountClose = document.querySelector('[data-account-close]');

  if (accountToggle && accountPopover) {
    const closeAccountPopover = () => {
      accountPopover.hidden = true;
      accountToggle.setAttribute('aria-expanded', 'false');
    };

    accountToggle.addEventListener('click', () => {
      const willOpen = accountPopover.hidden;
      accountPopover.hidden = !willOpen;
      accountToggle.setAttribute('aria-expanded', String(willOpen));
      if (willOpen) {
        const emailInput = accountPopover.querySelector('input[type="email"]');
        if (emailInput) window.setTimeout(() => emailInput.focus(), 0);
      }
    });

    accountClose?.addEventListener('click', closeAccountPopover);

    document.addEventListener('click', (event) => {
      if (!accountPopover.hidden && !event.target.closest('.account-popover-wrap')) {
        closeAccountPopover();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !accountPopover.hidden) {
        closeAccountPopover();
        accountToggle.focus();
      }
    });
  }

  const menuButton = document.querySelector('[data-menu-toggle]');
  const mobileNavigation = document.querySelector('[data-mobile-navigation]');

  if (!menuButton || !mobileNavigation) return;

  const menuOverlay = document.querySelector('[data-menu-overlay]');

  const setMenu = (open) => {
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    mobileNavigation.classList.toggle('is-open', open);
    if (menuOverlay) menuOverlay.classList.toggle('is-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };

  menuButton.addEventListener('click', () => {
    setMenu(menuButton.getAttribute('aria-expanded') !== 'true');
  });

  if (menuOverlay) menuOverlay.addEventListener('click', () => setMenu(false));
  const menuClose = mobileNavigation.querySelector('[data-menu-close]');
  if (menuClose) menuClose.addEventListener('click', () => setMenu(false));
  mobileNavigation.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
});

/* ---------- Scroll-reveal animations (all pages) ---------- */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    document.documentElement.classList.add('no-anim');
    return;
  }

  // [selector, animation, stagger children?]
  const targets = [
    ['.section-header, .catalog__header, .page-section__header, .featured-collection__header', 'fade-up'],
    ['.catalog__grid > li, .featured-collection__grid > li, .showcase__grid > li', 'fade-up', true],
    ['.trust-badges__list > li, .testimonials__list > li', 'fade-up', true],
    ['.brand-story__media', 'fade-right'],
    ['.brand-story__content > *', 'fade-up', true],
    ['.newsletter__inner > *', 'fade-up', true],
    ['.contact-hero > *', 'fade-up', true],
    ['.contact-cards > li', 'fade-up', true],
    ['.contact__side', 'fade-right'],
    ['.contact__form', 'fade-left'],
    ['.product__media', 'fade-right'],
    ['.product__info > *', 'fade-up', true],
    ['.cart__item, .cart__summary, .cart__empty', 'fade-up', true],
    ['.rte, .article__image, .not-found > *', 'fade-up', true],
    ['.site-footer__top > *', 'fade-up', true],
  ];

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  const tag = (root = document) => {
    targets.forEach(([selector, animation, stagger]) => {
      root.querySelectorAll(selector).forEach((el, i) => {
        if (el.hasAttribute('data-reveal')) return;
        // Content already on screen shows at once, so it is not held back from painting.
        if (el.getBoundingClientRect().top < window.innerHeight) return;
        el.setAttribute('data-reveal', animation);
        if (stagger) el.style.setProperty('--reveal-delay', `${Math.min(i, 8) * 90}ms`);
        io.observe(el);
      });
    });
  };

  tag();
  // Re-run in Shopify theme editor when sections are added/reloaded
  document.addEventListener('shopify:section:load', (e) => tag(e.target));
})();

/* ---------- Product gallery thumbnails ---------- */
document.addEventListener('click', (e) => {
  const thumb = e.target.closest('.product__thumb');
  if (!thumb) return;
  const main = document.getElementById('ProductMainImage');
  if (!main) return;
  document.querySelectorAll('.product__thumb').forEach((t) => t.classList.toggle('is-active', t === thumb));
  main.classList.add('is-swapping');
  const next = new Image();
  const apply = () => {
    main.removeAttribute('srcset');
    main.removeAttribute('sizes');
    main.src = thumb.dataset.full;
    main.classList.remove('is-swapping');
  };
  next.onload = apply;
  next.onerror = apply;
  next.src = thumb.dataset.full;
});

/* ---------- Header shadow + sticky behavior on scroll ---------- */
(() => {
  let lastY = window.scrollY;
  window.addEventListener('scroll', () => {
    const header = document.querySelector('.site-header');
    if (!header) return;
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 10);

    if (header.dataset.headerBehavior === 'sticky_scroll_up') {
      const wrapper = header.closest('.shopify-section');
      const menuOpen = header.querySelector('[aria-expanded="true"]');
      const hide = y > lastY && y > header.offsetHeight && !menuOpen;
      if (wrapper && Math.abs(y - lastY) > 4) wrapper.classList.toggle('is-header-hidden', hide);
    }
    lastY = y;
  }, { passive: true });
})();

/* ---------- Hero parallax ---------- */
(() => {
  const hero = document.querySelector('.luxury-hero');
  if (!hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const bg = hero.querySelector('.luxury-hero__image');
  const content = hero.querySelector('.luxury-hero__content');
  let ticking = false;

  const update = () => {
    ticking = false;
    const rect = hero.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) return;
    const offset = Math.max(-rect.top, 0);
    bg.style.transform = `translate3d(0, ${offset * 0.35}px, 0)`;
    content.style.transform = `translate3d(0, ${offset * 0.15}px, 0)`;
    content.style.opacity = String(Math.max(1 - offset / (hero.offsetHeight * 0.8), 0));
  };

  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  window.addEventListener('resize', update);
  update();
})();

/* ---------- Image slider ---------- */
(() => {
  const initSlider = (slider) => {
    if (slider.dataset.initialized === 'true') return;

    const slides = [...slider.querySelectorAll('[data-slider-slide]')];
    const dots = [...slider.querySelectorAll('[data-slider-dot]')];
    const previous = slider.querySelector('[data-slider-previous]');
    const next = slider.querySelector('[data-slider-next]');
    if (slides.length < 2) {
      slides[0]?.classList.add('is-active');
      slides[0]?.setAttribute('aria-hidden', 'false');
      return;
    }

    let current = 0;
    let timer;

    const show = (index) => {
      current = (index + slides.length) % slides.length;
      slides.forEach((slide, slideIndex) => {
        const active = slideIndex === current;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', String(!active));
        slide.inert = !active;
      });
      dots.forEach((dot, dotIndex) => {
        const active = dotIndex === current;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', String(active));
      });
    };

    const stop = () => {
      if (timer) window.clearInterval(timer);
      timer = undefined;
    };

    const start = () => {
      stop();
      if (slider.dataset.autoplay !== 'true' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      timer = window.setInterval(() => show(current + 1), Number(slider.dataset.autoplaySpeed) || 6000);
    };

    previous?.addEventListener('click', () => { show(current - 1); start(); });
    next?.addEventListener('click', () => { show(current + 1); start(); });
    dots.forEach((dot) => dot.addEventListener('click', () => { show(Number(dot.dataset.sliderDot)); start(); }));

    slider.addEventListener('mouseenter', stop);
    slider.addEventListener('mouseleave', start);
    slider.addEventListener('focusin', stop);
    slider.addEventListener('focusout', start);

    slider.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') show(current - 1);
      if (event.key === 'ArrowRight') show(current + 1);
    });

    // Theme editor: show the slide that holds the selected block.
    slider.addEventListener('shopify:block:select', (event) => {
      const index = slides.findIndex((slide) => slide.contains(event.target));
      if (index < 0) return;
      stop();
      show(index);
    });
    slider.addEventListener('shopify:block:deselect', start);

    slider.dataset.initialized = 'true';
    show(0);
    start();
  };

  document.querySelectorAll('[data-image-slider]').forEach(initSlider);
  document.addEventListener('shopify:section:load', (event) => {
    event.target.querySelectorAll('[data-image-slider]').forEach(initSlider);
  });
})();

/* =========================================================
   AJAX add to cart + fly-to-cart animation + Quick view
   ========================================================= */
(() => {
  const body = document.body;
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cartIcon = () => document.querySelector('[data-cart-icon]');

  const updateCartCount = (count) => {
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = count;
      el.hidden = count < 1;
    });
    document.querySelectorAll('.cart-drawer__count').forEach((el) => { el.textContent = `(${count})`; });
    const icon = cartIcon();
    if (icon) icon.setAttribute('aria-label', `Shopping bag (${count})`);
  };

  const bumpCart = () => {
    const icon = cartIcon();
    if (!icon) return;
    icon.classList.remove('is-bumped');
    void icon.offsetWidth;
    icon.classList.add('is-bumped');
    window.setTimeout(() => icon.classList.remove('is-bumped'), 700);
  };

  const flyToCart = (sourceImg) => {
    const icon = cartIcon();
    if (!icon || !sourceImg || reduceMotion() || body.dataset.flyAnimation !== 'true') return Promise.resolve();
    const from = sourceImg.getBoundingClientRect();
    const to = icon.getBoundingClientRect();
    if (!from.width) return Promise.resolve();

    const size = Math.min(from.width, from.height, 160);
    const clone = document.createElement('img');
    clone.className = 'fly-to-cart';
    clone.src = sourceImg.currentSrc || sourceImg.src;
    clone.alt = '';
    clone.style.width = `${size}px`;
    clone.style.height = `${size}px`;
    clone.style.left = `${from.left + from.width / 2 - size / 2}px`;
    clone.style.top = `${from.top + from.height / 2 - size / 2}px`;
    document.body.appendChild(clone);

    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const anim = clone.animate([
      { transform: 'translate(0, 0) scale(1)', opacity: 1, borderRadius: '8%' },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 70}px) scale(.55)`, opacity: .95, borderRadius: '50%', offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(.08)`, opacity: .2, borderRadius: '50%' }
    ], { duration: 850, easing: 'cubic-bezier(.5, 0, .2, 1)', fill: 'forwards' });

    return anim.finished.catch(() => {}).then(() => clone.remove());
  };

  const findSourceImage = (form) => {
    // Shop the look rows use their own thumbnail; "Add the look" flies the first one.
    const look = form.closest('.look__item') || form.closest('shop-the-look');
    if (look) return look.querySelector('.look__thumb img');
    const card = form.closest('.catalog-card');
    if (card) return card.querySelector('.catalog-card__media img');
    const scope = form.closest('.quick-view__content, .product');
    return scope?.querySelector('[data-quick-view-image], #ProductMainImage, .product__main-image img');
  };

  /* ---- Cart drawer ---- */
  const drawerEnabled = () => body.dataset.cartDrawerEnabled === 'true' && document.querySelector('[data-cart-drawer]');
  const getDrawer = () => document.querySelector('[data-cart-drawer]');

  // Remember the control used before the drawer opened, so closing can return focus to it.
  let drawerReturnFocus;
  document.addEventListener('focusin', (e) => {
    if (!e.target.closest('[data-cart-drawer]')) drawerReturnFocus = e.target;
  });

  const openDrawer = () => {
    const drawer = getDrawer();
    if (!drawer) return;
    drawer.hidden = false;
    body.classList.add('cart-drawer-open');
    document.documentElement.classList.add('cart-drawer-open');
    requestAnimationFrame(() => drawer.classList.add('is-open'));
    drawer.querySelector('.cart-drawer__panel')?.focus();
  };

  // Block background scroll (touch + wheel) unless it happens inside the drawer panel.
  const blockBgScroll = (e) => {
    if (!body.classList.contains('cart-drawer-open')) return;
    if (e.target.closest('.cart-drawer__panel') || e.target.closest('.remove-confirm')) {
      if (!e.target.closest('.remove-confirm')) return;
    }
    e.preventDefault();
  };
  document.addEventListener('touchmove', blockBgScroll, { passive: false });
  document.addEventListener('wheel', blockBgScroll, { passive: false });

  const closeDrawer = () => {
    const drawer = getDrawer();
    if (!drawer || drawer.hidden) return;
    drawer.classList.remove('is-open');
    body.classList.remove('cart-drawer-open');
    document.documentElement.classList.remove('cart-drawer-open');
    window.setTimeout(() => { drawer.hidden = true; }, 400);
    if (drawerReturnFocus?.isConnected) drawerReturnFocus.focus();
  };

  const refreshCartPage = async () => {
    const current = document.querySelector('[data-cart-page-section]');
    if (!current) return;
    const res = await fetch(`${window.location.pathname}?section_id=${current.dataset.cartPageSection}`);
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    const fresh = doc.querySelector('[data-cart-page-section]');
    if (fresh) current.replaceWith(fresh);
  };

  const refreshDrawer = async () => {
    refreshCartPage();
    const drawer = getDrawer();
    if (!drawer) return;
    const wasOpen = drawer.classList.contains('is-open');
    const res = await fetch(`${window.location.pathname}?section_id=cart-drawer`);
    const html = new DOMParser().parseFromString(await res.text(), 'text/html');
    const fresh = html.querySelector('[data-cart-drawer]');
    if (!fresh) return;
    drawer.innerHTML = fresh.innerHTML;
    if (wasOpen) { drawer.hidden = false; drawer.classList.add('is-open'); }
  };

  const confirmRemove = (name) => new Promise((resolve) => {
    const modal = document.createElement('div');
    modal.className = 'remove-confirm';
    modal.innerHTML = `
      <div class="remove-confirm__overlay"></div>
      <div class="remove-confirm__box" role="alertdialog" aria-modal="true" aria-labelledby="remove-confirm-title" tabindex="-1">
        <h3 class="remove-confirm__title" id="remove-confirm-title">Remove this item?</h3>
        <p class="remove-confirm__text"></p>
        <div class="remove-confirm__actions">
          <button type="button" class="remove-confirm__btn remove-confirm__btn--ghost" data-answer="no">Keep it</button>
          <button type="button" class="remove-confirm__btn" data-answer="yes">Yes, remove</button>
        </div>
      </div>`;
    modal.querySelector('.remove-confirm__text').textContent = `Do you want to remove ${name} from your bag?`;
    document.body.appendChild(modal);
    document.documentElement.classList.add('remove-confirm-open');
    document.body.classList.add('remove-confirm-open');
    modal.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    modal.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
    requestAnimationFrame(() => modal.classList.add('is-open'));
    modal.querySelector('.remove-confirm__box').focus();
    const done = (val) => {
      document.removeEventListener('keydown', onKey, true);
      modal.classList.remove('is-open');
      document.documentElement.classList.remove('remove-confirm-open');
      document.body.classList.remove('remove-confirm-open');
      window.setTimeout(() => modal.remove(), 200);
      resolve(val);
    };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } };
    document.addEventListener('keydown', onKey, true);
    modal.addEventListener('click', (e) => {
      const ans = e.target.closest('[data-answer]')?.dataset.answer;
      if (ans) done(ans === 'yes');
      else if (e.target.classList.contains('remove-confirm__overlay')) done(false);
    });
  });

  document.addEventListener('click', async (event) => {
    const drawer = getDrawer();
    if (event.target.closest('[data-drawer-close]')) { closeDrawer(); return; }

    const icon = event.target.closest('[data-cart-icon]');
    if (icon && drawerEnabled()) {
      event.preventDefault();
      openDrawer();
      return;
    }

    const qtyBtn = event.target.closest('[data-qty-change]');
    if (qtyBtn && drawer?.contains(qtyBtn)) {
      const line = qtyBtn.closest('[data-line]')?.dataset.line || qtyBtn.dataset.line;
      // Ask only when this is the last item, i.e. removing it would empty the bag.
      if (Number(qtyBtn.dataset.qtyChange) <= 0 && drawer.querySelectorAll('.cart-drawer__item').length === 1) {
        const name = qtyBtn.closest('li')?.querySelector('.cart-drawer__name')?.textContent.trim() || 'this item';
        if (!(await confirmRemove(name))) return;
      }
      drawer.classList.add('is-busy');
      try {
        const res = await fetch(`${shopRoot()}cart/change.js`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ line: Number(line), quantity: Number(qtyBtn.dataset.qtyChange) })
        });
        const cart = await res.json();
        updateCartCount(cart.item_count);
        await refreshDrawer();
      } finally {
        getDrawer()?.classList.remove('is-busy');
      }
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeDrawer();
  });

  /* ---- AJAX add to cart ---- */
  document.addEventListener('submit', async (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    if (!form.getAttribute('action') || !/\/cart\/add/.test(form.getAttribute('action'))) return;
    // AJAX add is controlled by its own setting; quick view always adds via AJAX.
    if (!body.classList.contains('has-ajax-cart') && !form.closest('.quick-view, .catalog-card')) return;
    event.preventDefault();

    const button = form.querySelector('[type="submit"]');
    const errorBox = form.querySelector('[data-cart-error]');
    const label = button?.dataset.addLabel || button?.textContent.trim();
    if (errorBox) errorBox.hidden = true;
    button?.classList.add('is-loading');

    try {
      const response = await fetch(body.dataset.cartAddUrl || `${shopRoot()}cart/add.js`, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form)
      });
      const data = await response.json();
      if (!response.ok || data.status) throw new Error(data.description || data.message || 'Could not add to bag.');

      const cart = await (await fetch(`${shopRoot()}cart.js`, { headers: { Accept: 'application/json' } })).json();
      const source = findSourceImage(form);
      await flyToCart(source);
      updateCartCount(cart.item_count);
      bumpCart();

      if (button) {
        button.classList.remove('is-loading');
        button.classList.add('is-added');
        const iconOnly = button.hasAttribute('data-icon-only');
        if (!iconOnly) button.textContent = 'Added ✓';
        window.setTimeout(() => {
          button.classList.remove('is-added');
          if (!iconOnly) button.textContent = label;
        }, 1800);
      }
      // Quick view and cart drawer are separate: close quick view first, then open the drawer.
      if (typeof closeModal === 'function') closeModal();
      if (drawerEnabled()) {
        try { await refreshDrawer(); } catch (e) { /* drawer still opens below */ }
        if (body.dataset.openAfterAdd !== 'false') {
          window.setTimeout(openDrawer, 400);
        }
      }
      document.dispatchEvent(new CustomEvent('cart:added', { detail: { cart } }));
    } catch (error) {
      button?.classList.remove('is-loading');
      if (errorBox) { errorBox.textContent = error.message; errorBox.hidden = false; }
    }
  });

  /* ---- Quick view ---- */
  let modal;
  let lastFocus;
  const cache = new Map();

  const buildModal = () => {
    modal = document.createElement('div');
    modal.className = 'quick-view';
    modal.hidden = true;
    modal.innerHTML = `
      <div class="quick-view__overlay" data-quick-close></div>
      <div class="quick-view__dialog" role="dialog" aria-modal="true" aria-label="Quick view" tabindex="-1">
        <button type="button" class="quick-view__close" data-quick-close aria-label="Close">&times;</button>
        <div class="quick-view__body"></div>
      </div>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target.closest('[data-quick-close]')) closeModal(); });
  };

  const closeModal = () => {
    if (!modal || modal.hidden) return;
    modal.classList.remove('is-open');
    body.classList.remove('quick-view-open');
    window.setTimeout(() => { modal.hidden = true; lastFocus?.focus?.(); }, 350);
  };

  const wireContent = (root) => {
    const image = root.querySelector('[data-quick-view-image]');
    const priceEl = root.querySelector('[data-quick-price]');
    const select = root.querySelector('[data-quick-variant]');
    const addButton = root.querySelector('.product__add');

    root.querySelectorAll('[data-quick-thumb]').forEach((thumb) => {
      thumb.addEventListener('click', () => {
        if (!image) return;
        image.src = thumb.dataset.quickThumb;
        image.removeAttribute('srcset');
        root.querySelectorAll('[data-quick-thumb]').forEach((t) => t.classList.toggle('is-active', t === thumb));
      });
    });

    select?.addEventListener('change', () => {
      const opt = select.selectedOptions[0];
      if (!opt) return;
      if (priceEl) priceEl.innerHTML = opt.dataset.price + (opt.dataset.compare ? `<s>${opt.dataset.compare}</s>` : '');
      if (opt.dataset.image && image) { image.src = opt.dataset.image; image.removeAttribute('srcset'); }
      if (addButton) addButton.disabled = opt.dataset.available !== 'true';
    });
  };

  const openQuickView = async (url, trigger) => {
    if (!modal) buildModal();
    lastFocus = trigger;
    const bodyEl = modal.querySelector('.quick-view__body');
    bodyEl.innerHTML = '<p class="quick-view__loading">Loading…</p>';
    modal.hidden = false;
    body.classList.add('quick-view-open');
    requestAnimationFrame(() => modal.classList.add('is-open'));
    modal.querySelector('.quick-view__dialog').focus();

    const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const money = (cents) => {
      try { return new Intl.NumberFormat(document.documentElement.lang || undefined, { style: 'currency', currency: window.Shopify?.currency?.active || 'USD' }).format(cents / 100); }
      catch (e) { return (cents / 100).toFixed(2); }
    };
    const renderFromJson = (p) => {
      const v = p.variants.find((x) => x.available) || p.variants[0];
      const imgs = (p.images || []).slice(0, 6);
      const options = p.variants.length > 1
        ? `<label for="qv-variant" class="product__label">Select option</label><select id="qv-variant" name="id" class="product__select" data-quick-variant>${p.variants.map((x) => `<option value="${x.id}" data-price="${esc(money(x.price))}" data-compare="${x.compare_at_price > x.price ? esc(money(x.compare_at_price)) : ''}" data-available="${x.available}" ${x.id === v.id ? 'selected' : ''} ${x.available ? '' : 'disabled'}>${esc(x.title)}</option>`).join('')}</select>`
        : `<input type="hidden" name="id" value="${v.id}">`;
      return `<div class="quick-view__content" data-quick-view-content>
        <div class="quick-view__media">${imgs[0] ? `<img src="${esc(imgs[0])}" alt="${esc(p.title)}" data-quick-view-image>` : ''}
          ${imgs.length > 1 ? `<ul class="quick-view__thumbs">${imgs.map((src, i) => `<li><button type="button" class="quick-view__thumb${i ? '' : ' is-active'}" data-quick-thumb="${esc(src)}"><img src="${esc(src)}" alt="" loading="lazy"></button></li>`).join('')}</ul>` : ''}</div>
        <div class="quick-view__info">
          <h2 class="product__title">${esc(p.title)}</h2>
          <p class="product__price" data-quick-price>${money(v.price)}${v.compare_at_price > v.price ? `<s>${money(v.compare_at_price)}</s>` : ''}</p>
          <form method="post" action="${shopRoot()}cart/add" class="product__form">${options}
            <label for="qv-qty" class="product__label">Quantity</label>
            <div class="qty-stepper" data-qty>
              <button type="button" class="qty-stepper__btn" data-qty-minus aria-label="Decrease quantity"><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M1 6h10" stroke="currentColor" stroke-width="1.2" fill="none"/></svg></button>
              <input id="qv-qty" class="qty-stepper__input" type="number" name="quantity" value="1" min="1" max="99" inputmode="numeric">
              <button type="button" class="qty-stepper__btn" data-qty-plus aria-label="Increase quantity"><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M1 6h10M6 1v10" stroke="currentColor" stroke-width="1.2" fill="none"/></svg></button>
            </div>
            <button type="submit" class="luxury-button product__add" data-add-label="Add to cart" ${v.available ? '' : 'disabled'}>${v.available ? 'Add to cart' : 'Sold out'}</button>
            <p class="quick-view__error" data-cart-error hidden></p></form>
          <a href="${esc(p.url || url)}" class="quick-view__link">View full details</a>
        </div></div>`;
    };

    try {
      let html = cache.get(url);
      if (!html) {
        try {
          const sep = url.includes('?') ? '&' : '?';
          const res = await fetch(`${url}${sep}section_id=quick-view`, { credentials: 'same-origin' });
          if (!res.ok) throw new Error(`Section request failed (${res.status})`);
          html = await res.text();
          if (!html.includes('data-quick-view-content')) throw new Error('Quick view section returned no content');
        } catch (sectionError) {
          console.warn('[quick view] section render failed, falling back to product JSON:', sectionError);
          const path = url.split('?')[0].replace(/\/$/, '');
          const res = await fetch(`${path}.js`, { credentials: 'same-origin' });
          if (!res.ok) throw new Error(`Product JSON request failed (${res.status})`);
          html = renderFromJson(await res.json());
        }
        cache.set(url, html);
      }
      bodyEl.innerHTML = html;
      wireContent(bodyEl);
    } catch (e) {
      console.error('[quick view]', e);
      bodyEl.innerHTML = `<p class="quick-view__loading">Unable to load product. <a href="${url}">View product page</a><br><small>${String(e && e.message || e).replace(/[<>&]/g, '')} | ${url.replace(/[<>&"]/g, '')}</small></p>`;
    }
  };

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('button[data-quick-view][data-product-url]');
    if (!trigger || !trigger.dataset.productUrl) return;
    event.preventDefault();
    openQuickView(trigger.dataset.productUrl, trigger);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeModal();
  });
})();

/* Header search overlay with predictive results */
(() => {
  const overlay = document.querySelector('[data-search-overlay]');
  if (!overlay) return;
  const input = overlay.querySelector('[data-search-input]');
  const results = overlay.querySelector('[data-search-results]');
  const hint = overlay.querySelector('[data-search-hint]');
  const root = (window.Shopify && Shopify.routes && Shopify.routes.root) || '/';
  let timer, ctrl;

  const open = () => {
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add('is-open'));
    document.body.classList.add('search-open');
    setTimeout(() => input.focus(), 50);
  };
  const close = () => {
    overlay.classList.remove('is-open');
    document.body.classList.remove('search-open');
    setTimeout(() => { overlay.hidden = true; }, 250);
  };

  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-search-open]');
    if (o) { e.preventDefault(); open(); return; }
    if (e.target.closest('[data-search-close]')) close();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !overlay.hidden) close(); });

  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  input.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 2) { results.innerHTML = ''; if (hint) hint.hidden = false; return; }
    timer = setTimeout(async () => {
      if (ctrl) ctrl.abort();
      ctrl = new AbortController();
      try {
        const r = await fetch(`${root}search/suggest.json?q=${encodeURIComponent(q)}&resources[type]=product&resources[limit]=6`, { signal: ctrl.signal });
        const data = await r.json();
        const items = (data.resources && data.resources.results && data.resources.results.products) || [];
        if (hint) hint.hidden = true;
        results.innerHTML = items.length
          ? `<ul class="search-overlay__grid">${items.map((p) => `<li><a href="${esc(p.url)}"><span class="search-overlay__thumb">${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : ''}</span><span class="search-overlay__name">${esc(p.title)}</span><span class="search-overlay__price">${esc(p.price || '')}</span></a></li>`).join('')}</ul><a class="search-overlay__all" href="${root}search?q=${encodeURIComponent(q)}&type=product">View all results &rarr;</a>`
          : `<p class="search-overlay__empty">No results for “${esc(q)}”.</p>`;
      } catch (err) { /* aborted or failed */ }
    }, 250);
  });
})();

/* ---------- Quantity stepper ---------- */
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-qty-minus], [data-qty-plus]');
  if (!btn) return;
  const input = btn.closest('[data-qty]').querySelector('input');
  const min = +input.min || 1, max = +input.max || 99;
  const v = (parseInt(input.value, 10) || min) + (btn.hasAttribute('data-qty-plus') ? 1 : -1);
  input.value = Math.min(max, Math.max(min, v));
  input.dispatchEvent(new Event('change', { bubbles: true }));
});

/* ---------- PDP gallery: arrows, counter, swipe, keyboard, lightbox nav ---------- */
(() => {
  const init = () => {
    const wrap = document.querySelector('.product__main-image');
    const thumbs = [...document.querySelectorAll('.product__thumb')];
    if (!wrap || thumbs.length < 2 || wrap.dataset.galleryReady) return;
    wrap.dataset.galleryReady = '1';
    const lb = document.querySelector('[data-lightbox]');
    const lbImg = lb && lb.querySelector('[data-lightbox-img]');
    const arrow = (dir) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${dir < 0 ? 'm15 5-7 7 7 7' : 'm9 5 7 7-7 7'}"/></svg>`;
    const mk = (cls, dir) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls + ' ' + cls + (dir < 0 ? '--prev' : '--next'); b.dataset.galleryNav = dir; b.setAttribute('aria-label', dir < 0 ? 'Previous image' : 'Next image'); b.innerHTML = arrow(dir); return b; };
    wrap.append(mk('gallery-nav', -1), mk('gallery-nav', 1));
    const counter = document.createElement('span'); counter.className = 'gallery-counter'; counter.setAttribute('aria-live', 'polite'); wrap.append(counter);
    if (lb) lb.append(mk('lightbox__nav', -1), mk('lightbox__nav', 1));

    // thumbnail strip scroll arrows
    const strip = document.querySelector('.product__thumbs');
    if (strip && !strip.parentElement.querySelector('.thumbs-nav')) {
      let box = strip.parentElement;
      if (!box.classList.contains('product__thumbs-wrap')) { box = document.createElement('div'); box.className = 'product__thumbs-wrap'; strip.parentNode.insertBefore(box, strip); box.append(strip); }
      const sb = mk('thumbs-nav', -1), sn = mk('thumbs-nav', 1);
      sb.removeAttribute('data-gallery-nav'); sn.removeAttribute('data-gallery-nav');
      sb.setAttribute('aria-label', 'Scroll thumbnails left'); sn.setAttribute('aria-label', 'Scroll thumbnails right');
      box.append(sb, sn);
      const vert = () => getComputedStyle(strip).flexDirection === 'column';
      const upd = () => { const v = vert(); const content = v ? strip.scrollHeight : strip.scrollWidth; const full = v ? box.clientHeight : box.clientWidth; const had = box.classList.contains('has-scroll'); const need = content > (had ? full - 80 : full) + 1; box.classList.toggle('has-scroll', need); if (!need) { sb.hidden = sn.hidden = true; return; } const max = v ? strip.scrollHeight - strip.clientHeight : strip.scrollWidth - strip.clientWidth; const pos = v ? strip.scrollTop : strip.scrollLeft; sb.hidden = false; sb.disabled = pos < 4; sn.hidden = false; sn.disabled = max < 4 || pos > max - 4; };
      const step = (d) => { const v = vert(); strip.scrollBy({ [v ? 'top' : 'left']: d * (v ? strip.clientHeight : strip.clientWidth) * 0.7, behavior: 'smooth' }); };
      sb.addEventListener('click', () => step(-1));
      sn.addEventListener('click', () => step(1));
      strip.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd(); setTimeout(upd, 400);
    }

    const index = () => Math.max(0, thumbs.findIndex((t) => t.classList.contains('is-active')));
    const sync = () => {
      const i = index();
      counter.textContent = `${i + 1} / ${thumbs.length}`;
      thumbs[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      if (lb && !lb.hidden && lbImg) lbImg.src = thumbs[i].dataset.full;
    };
    const go = (dir) => {
      thumbs[(index() + dir + thumbs.length) % thumbs.length].click();
      setTimeout(sync, 350);
    };
    document.addEventListener('click', (e) => {
      const n = e.target.closest('[data-gallery-nav]');
      if (n) { e.stopPropagation(); go(+n.dataset.galleryNav); return; }
      if (e.target.closest('.product__thumb')) setTimeout(sync, 350);
    }, true);
    document.addEventListener('keydown', (e) => {
      const lbOpen = lb && !lb.hidden;
      if (!lbOpen && /input|textarea|select/i.test(document.activeElement.tagName)) return;
      if (!lbOpen && !wrap.matches(':hover') && !wrap.contains(document.activeElement)) return;
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    });
    // swipe (main image + lightbox)
    const swipe = (el) => {
      let x0 = null;
      el.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
      el.addEventListener('touchend', (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); });
    };
    swipe(wrap); if (lb) swipe(lb);
    // open lightbox on the active image
    document.addEventListener('click', (e) => { if (e.target.closest('[data-lightbox-open], [data-zoom] img')) setTimeout(sync, 0); });
    sync();
  };
  document.addEventListener('DOMContentLoaded', init);
  document.addEventListener('shopify:section:load', init);
})();

/* ---------- PDP full-screen viewer: zoom/pan, thumbnail strip, counter, browser fullscreen ---------- */
(() => {
  const init = () => {
    const lb = document.querySelector('[data-lightbox]');
    if (!lb || lb.dataset.viewerReady) return;
    lb.dataset.viewerReady = '1';
    const img = lb.querySelector('[data-lightbox-img]');
    const thumbs = [...document.querySelectorAll('.product__thumb')];

    const bar = document.createElement('div');
    bar.className = 'lightbox__bar';
    bar.innerHTML = '<span class="lightbox__count" aria-live="polite"></span>' +
      '<button type="button" class="lightbox__tool" data-lb-zoom aria-label="Toggle zoom"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/></svg></button>' +
      '<button type="button" class="lightbox__tool" data-lb-fs aria-label="Toggle full screen"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>';
    lb.append(bar);

    let strip = null;
    if (thumbs.length > 1) {
      strip = document.createElement('div');
      strip.className = 'lightbox__strip';
      thumbs.forEach((t, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'lightbox__thumb'; b.dataset.lbIndex = i; b.setAttribute('aria-label', 'Show image ' + (i + 1));
        const im = t.querySelector('img'); if (im) b.innerHTML = '<img src="' + (im.currentSrc || im.src) + '" alt="">';
        strip.append(b);
      });
      lb.append(strip);
    }

    const count = bar.querySelector('.lightbox__count');
    const cur = () => Math.max(0, thumbs.findIndex((t) => t.classList.contains('is-active')));
    const resetZoom = () => { lb.classList.remove('is-zoomed'); img.style.transform = ''; img.style.transformOrigin = ''; };
    const refresh = () => {
      resetZoom();
      const i = cur();
      count.textContent = thumbs.length > 1 ? (i + 1) + ' / ' + thumbs.length : '';
      strip && [...strip.children].forEach((b, k) => b.classList.toggle('is-active', k === i));
    };
    const toggleZoom = (e) => {
      const on = !lb.classList.contains('is-zoomed');
      lb.classList.toggle('is-zoomed', on);
      if (on) { img.style.transform = 'scale(2.2)'; pan(e); } else { img.style.transform = ''; }
    };
    const pan = (e) => {
      if (!lb.classList.contains('is-zoomed') || !e || e.clientX === undefined) return;
      const r = img.getBoundingClientRect();
      img.style.transformOrigin = (((e.clientX - r.left) / r.width) * 100) + '% ' + (((e.clientY - r.top) / r.height) * 100) + '%';
    };
    img.addEventListener('click', (e) => { e.stopPropagation(); toggleZoom(e); });
    img.addEventListener('mousemove', pan);
    lb.addEventListener('wheel', (e) => { if (!lb.hidden && e.ctrlKey === false && Math.abs(e.deltaY) > 4) { if ((e.deltaY < 0) !== lb.classList.contains('is-zoomed')) toggleZoom(e); } }, { passive: true });

    lb.addEventListener('click', (e) => {
      if (e.target.closest('[data-lb-zoom]')) { e.stopPropagation(); toggleZoom(); return; }
      if (e.target.closest('[data-lb-fs]')) {
        e.stopPropagation();
        if (document.fullscreenElement) document.exitFullscreen(); else lb.requestFullscreen && lb.requestFullscreen().catch(() => {});
        return;
      }
      const t = e.target.closest('[data-lb-index]');
      if (t) { e.stopPropagation(); thumbs[+t.dataset.lbIndex].click(); setTimeout(() => { img.src = thumbs[+t.dataset.lbIndex].dataset.full; refresh(); }, 360); }
    });

    // keep in sync when opened / navigated / closed
    new MutationObserver(() => { if (!lb.hidden) setTimeout(refresh, 380); else { resetZoom(); document.fullscreenElement && document.exitFullscreen(); } }).observe(lb, { attributes: true, attributeFilter: ['hidden'] });
    new MutationObserver(refresh).observe(img, { attributes: true, attributeFilter: ['src'] });
    thumbs.forEach((t) => new MutationObserver(() => { if (!lb.hidden) refresh(); }).observe(t, { attributes: true, attributeFilter: ['class'] }));
    document.addEventListener('keydown', (e) => { if (!lb.hidden && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) resetZoom(); });
  };
  document.addEventListener('DOMContentLoaded', init);
  document.addEventListener('shopify:section:load', init);
})();

/* Gift card recipient fields (delegated, so it also works inside quick view) */
document.addEventListener('change', (event) => {
  if (!event.target.matches('[data-recipient-toggle]')) return;
  const box = event.target.closest('[data-recipient]');
  const fields = box.querySelector('[data-recipient-fields]');
  const on = event.target.checked;
  fields.disabled = !on;
  fields.hidden = !on;
  if (on) {
    const day = (offset) => new Date(Date.now() + offset * 864e5 - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    const date = fields.querySelector('[data-recipient-date]');
    date.min = day(0);
    date.max = day(90);
    fields.querySelector('[data-recipient-offset]').value = new Date().getTimezoneOffset();
  }
  // Accelerated checkout buttons do not send recipient details.
  const dynamic = box.closest('form')?.querySelector('.shopify-payment-button');
  if (dynamic) dynamic.hidden = on;
});

/* Cart page quantity (delegated, so it still works after the section is refreshed) */
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-cart-page-section] .cart__step');
  if (!button) return;
  const input = button.parentNode.querySelector('.cart__qty');
  input.value = Math.max(0, (parseInt(input.value, 10) || 0) + parseInt(button.dataset.step, 10));
  input.dispatchEvent(new Event('change', { bubbles: true }));
});
document.addEventListener('change', (event) => {
  if (event.target.matches('[data-cart-page-section] .cart__qty')) event.target.form.submit();
});
