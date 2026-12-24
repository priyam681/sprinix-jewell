(function () {
  var results = document.querySelector('[data-catalog-results]');
  function getGrid() { return document.querySelector('[data-catalog-grid]'); }
  var grid = getGrid();
  var toolbar = document.querySelector('.catalog-toolbar');
  var root = document.querySelector('.catalog');
  if (root) root.classList.add('has-ui');

  /* ---- grid density toggle (remembered per device class) ---- */
  var toggle = document.querySelector('[data-view-toggle]');
  var mq = window.matchMedia('(max-width: 989px)');
  function key() { return mq.matches ? 'plp-cols-m' : 'plp-cols-d'; }
  function fallback() { return mq.matches ? '2' : '4'; }
  function applyCols(n, animate) {
    grid = getGrid();
    if (!grid || !toggle) return;
    var set = function () {
      grid.dataset.cols = n;
      toggle.querySelectorAll('.catalog-view').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.cols === n); });
    };
    if (!animate) return set();
    grid.classList.add('is-switching');
    setTimeout(function () { set(); grid.classList.remove('is-switching'); }, 180);
  }
  function stored() {
    var v; try { v = localStorage.getItem(key()); } catch (e) {}
    var ok = mq.matches ? ['1', '2'] : ['2', '3', '4'];
    return ok.indexOf(v) > -1 ? v : fallback();
  }
  if (toggle) {
    applyCols(stored(), false);
    toggle.addEventListener('click', function (e) {
      var b = e.target.closest('.catalog-view');
      if (!b) return;
      try { localStorage.setItem(key(), b.dataset.cols); } catch (err) {}
      applyCols(b.dataset.cols, true);
    });
    (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(function () { applyCols(stored(), false); });
  }

  /* ---- sticky toolbar shadow ---- */
  if (toolbar && 'IntersectionObserver' in window) {
    var sentinel = document.createElement('div');
    sentinel.style.cssText = 'height:1px;margin-bottom:-1px;pointer-events:none';
    toolbar.parentNode.insertBefore(sentinel, toolbar);
    new IntersectionObserver(function (e) { toolbar.classList.toggle('is-stuck', !e[0].isIntersecting); }).observe(sentinel);
  }

  /* ---- image fade-in (also for items loaded later) ---- */
  function markLoaded(img) {
    if (img.complete && img.naturalWidth) img.classList.add('is-loaded');
    else img.addEventListener('load', function () { img.classList.add('is-loaded'); }, { once: true });
  }
  function watchImages(root) { root.querySelectorAll('.catalog-card__img:not(.is-loaded)').forEach(markLoaded); }
  if (results) {
    watchImages(results);
    new MutationObserver(function () { watchImages(results); }).observe(results, { childList: true, subtree: true });
    setTimeout(function () { results.querySelectorAll('.catalog-card__img').forEach(function (i) { i.classList.add('is-loaded'); }); }, 4000);
  }

  /* ---- live result count + facet counts inside filter drawer ---- */
  var drawer = document.querySelector('[data-filter-drawer]');
  var form = drawer && drawer.querySelector('form');
  if (form) {
    var timer, ctl;
    var instant = window.matchMedia('(min-width: 990px)');
    function schedule(ms) {
      clearTimeout(timer);
      timer = setTimeout(function () { if (instant.matches && window.SprinixApply) window.SprinixApply(); else refresh(); }, ms);
    }
    form.addEventListener('change', function () { schedule(250); });
    form.addEventListener('input', function (e) { if (e.target.type === 'number' || e.target.type === 'range') schedule(600); });
    window.SprinixPatchFacets = patchFacets;
    function patchFacets(doc) {
      var btn = form.querySelector('.filter-drawer__foot .luxury-button');
      var nb = doc.querySelector('.filter-drawer__foot .luxury-button');
      var nh = doc.querySelector('.filter-drawer__head h2 span');
      if (nb && btn) btn.textContent = nb.textContent;
      var h = form.querySelector('.filter-drawer__head h2 span');
      if (nh && h) h.textContent = nh.textContent;
      var fresh = {};
      doc.querySelectorAll('.filter-list input').forEach(function (i) { fresh[i.name + '=' + i.value] = i; });
      form.querySelectorAll('.filter-list input').forEach(function (i) {
        var n = fresh[i.name + '=' + i.value];
        if (!n) return;
        var label = i.closest('label'), em = label.querySelector('em');
        if (em) em.textContent = n.closest('label').querySelector('em').textContent;
        var off = n.disabled && !i.checked;
        i.disabled = off; label.classList.toggle('is-disabled', off);
      });
    }
    function refresh() {
      var qs = qsFrom(form);
      if (ctl) ctl.abort();
      ctl = window.AbortController ? new AbortController() : null;
      var btn = form.querySelector('.filter-drawer__foot .luxury-button');
      btn.classList.add('is-loading');
      fetch(location.pathname + '?' + qs, { credentials: 'same-origin', signal: ctl && ctl.signal })
        .then(function (r) { return r.text(); })
        .then(function (html) {
          patchFacets(new DOMParser().parseFromString(html, 'text/html'));
          btn.classList.remove('is-loading');
        })
        .catch(function (e) { if (!e || e.name !== 'AbortError') btn.classList.remove('is-loading'); });
    }
  }


  /* ---- in-place sort / filter updates ---- */
  var sortForm = document.querySelector('[data-sort-form]');
  var toolbarEl = document.querySelector('.catalog-toolbar');
  var navCtl, busy = false;

  function qsFrom(formEl) {
    var qs = new URLSearchParams();
    new FormData(formEl).forEach(function (v, k) { if (v !== '') qs.append(k, v); });
    return qs.toString();
  }
  function openStates(scope) {
    var m = {};
    scope.querySelectorAll('details.filter-group').forEach(function (d) { m[d.querySelector('summary span').firstChild.textContent.trim()] = d.open; });
    return m;
  }
  function swap(doc, url) {
    // results (grid / empty state / load more)
    var nr = doc.querySelector('[data-catalog-results]');
    if (nr && results) results.innerHTML = nr.innerHTML;
    // toolbar bits
    var c = doc.querySelector('.catalog-toolbar__count'), oc = document.querySelector('.catalog-toolbar__count');
    if (c && oc) oc.textContent = c.textContent;
    var fb = doc.querySelector('[data-filter-open]'), ofb = document.querySelector('[data-filter-open]');
    if (fb && ofb) ofb.innerHTML = fb.innerHTML;
    var sf = doc.querySelector('[data-sort-form]');
    if (sf && sortForm) sortForm.innerHTML = sf.innerHTML;
    // quick pills
    var np = doc.querySelector('[data-catalog-pills]'), op = document.querySelector('[data-catalog-pills]');
    if (np && op) { op.innerHTML = np.innerHTML; op.parentNode.className = np.parentNode.className; }
    // chips
    var nch = doc.querySelector('.catalog-chips'), och = document.querySelector('.catalog-chips');
    if (nch && och) och.innerHTML = nch.innerHTML;
    // drawer body / counts (keep open/closed groups as the user left them)
    if (drawer && !drawer.hidden && window.SprinixPatchFacets) {
      window.SprinixPatchFacets(doc); // drawer is open: keep the user's scroll, search text & slider as they are
      var aa = drawer.querySelector('[data-drawer-active]'), na = doc.querySelector('[data-drawer-active]');
      if (aa && na) { aa.innerHTML = na.innerHTML; aa.hidden = na.hidden; }
      var ff = drawer.querySelector('.filter-drawer__foot'), nf = doc.querySelector('.filter-drawer__foot');
      if (ff && nf) ff.innerHTML = nf.innerHTML;
    } else if (drawer) {
      var st = openStates(drawer);
      ['.filter-drawer__body', '.filter-drawer__foot', '.filter-drawer__head h2 span', '[data-drawer-active]'].forEach(function (sel) {
        var a = drawer.querySelector(sel), b = doc.querySelector(sel);
        if (a && b) { a.innerHTML = b.innerHTML; if ('hidden' in b) a.hidden = b.hidden; }
      });
      drawer.querySelectorAll('details.filter-group').forEach(function (d) {
        var k = d.querySelector('summary span').firstChild.textContent.trim();
        if (k in st) d.open = st[k];
      });
      if (window.SprinixFilterUI) window.SprinixFilterUI();
    }
    grid = getGrid();
    applyCols(stored(), false);
    if (window.SprinixLoadMore) window.SprinixLoadMore();
    if (window.SprinixSync && grid) window.SprinixSync(grid);
  }
  function go(url, push) {
    if (!results || !window.fetch) { location.href = url; return; }
    if (navCtl) navCtl.abort();
    navCtl = window.AbortController ? new AbortController() : null;
    results.classList.add('is-updating');
    fetch(url, { credentials: 'same-origin', signal: navCtl && navCtl.signal })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        if (!doc.querySelector('[data-catalog-results]')) throw new Error('shape');
        if (push) history.pushState({ plp: 1 }, '', url);
        swap(doc, url);
        results.classList.remove('is-updating');
        if (drawer && !drawer.hidden) return;
        var top = results.getBoundingClientRect().top + window.scrollY - (toolbarEl ? toolbarEl.offsetHeight : 0) - 16;
        if (window.scrollY > top) window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      })
      .catch(function (e) {
        if (e && e.name === 'AbortError') return;
        location.href = url;
      });
  }
  if (results) {
    history.replaceState({ plp: 1 }, '', location.href);
    window.addEventListener('popstate', function () { go(location.href, false); });

    // sort: capture so the legacy full-page submit never runs
    if (sortForm) {
      sortForm.addEventListener('change', function (e) {
        if (e.target.tagName !== 'SELECT') return;
        e.stopPropagation();
        go(location.pathname + '?' + qsFrom(sortForm), true);
      }, true);
      sortForm.addEventListener('submit', function (e) { e.preventDefault(); go(location.pathname + '?' + qsFrom(sortForm), true); });
    }
    // apply filters from drawer
    if (form) {
      window.SprinixApply = function () {
        var qs = qsFrom(form);
        go(location.pathname + (qs ? '?' + qs : ''), true);
      };
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var qs = qsFrom(form);
        setTimeout(function () { form.querySelectorAll('input[type=number]').forEach(function (i) { i.disabled = false; }); }, 0);
        var x = drawer.querySelector('.filter-drawer__overlay'); if (x) x.click();
        go(location.pathname + (qs ? '?' + qs : ''), true);
      });
    }
    // mobile filter button in pills row
    document.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('[data-pills-filter]')) return;
      var o = document.querySelector('[data-filter-open]'); if (o) o.click();
    });
    // chips, clear all (page + drawer)
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('.catalog-chip, .catalog-pill, .catalog-pills__clear, .catalog-chips__clear, .filter-drawer__clear, .catalog__empty a');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      if (a.classList.contains('filter-drawer__clear')) { var x = drawer.querySelector('.filter-drawer__overlay'); if (x) x.click(); }
      go(a.getAttribute('href'), true);
    });
  }

  /* ---- back to top ---- */
  var top = document.createElement('button');
  top.type = 'button'; top.className = 'catalog-top'; top.setAttribute('aria-label', 'Back to top');
  top.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>';
  document.body.appendChild(top);
  top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { top.classList.toggle('is-visible', window.scrollY > 900); ticking = false; });
  }, { passive: true });
})();
