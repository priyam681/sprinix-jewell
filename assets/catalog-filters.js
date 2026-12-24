(function () {
  var sort = document.querySelector('[data-sort-form]');
  if (sort) sort.querySelector('select').addEventListener('change', function () { sort.submit(); });

  var drawer = document.querySelector('[data-filter-drawer]');
  if (!drawer) return;
  // escape any transformed/animated ancestor so the fixed drawer stacks above the header
  document.body.appendChild(drawer);
  var opener = document.querySelector('[data-filter-open]');
  function toggle(open) {
    drawer.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    if (opener) opener.setAttribute('aria-expanded', open);
    if (open) drawer.querySelector('button, input, summary').focus(); else if (opener) opener.focus();
  }
  if (opener) opener.addEventListener('click', function () { toggle(true); });
  drawer.querySelectorAll('[data-filter-close]').forEach(function (el) { el.addEventListener('click', function () { toggle(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !drawer.hidden) toggle(false); });
  /* ---- dual price slider <-> number inputs ---- */
  var sym = function (w) { var t = w.querySelector('[data-range-lo]').textContent; return t.replace(/[0-9.,\s]/g, ''); };
  function paintRange(w) {
    var a = w.querySelector('[data-range-min]'), b = w.querySelector('[data-range-max]'), max = +w.dataset.max || 1;
    var lo = Math.min(+a.value, +b.value), hi = Math.max(+a.value, +b.value);
    w.style.setProperty('--lo', (lo / max * 100) + '%');
    w.style.setProperty('--hi', (hi / max * 100) + '%');
    var c = sym(w);
    w.querySelector('[data-range-lo]').textContent = c + lo;
    w.querySelector('[data-range-hi]').textContent = c + hi;
  }
  function initRanges() { drawer.querySelectorAll('[data-range]').forEach(paintRange); }
  window.SprinixFilterUI = initRanges;
  initRanges();
  drawer.addEventListener('input', function (e) {
    var t = e.target, group = t.closest('details');
    if (t.matches('[data-range-min], [data-range-max]')) {
      var w = t.closest('[data-range]'), a = w.querySelector('[data-range-min]'), b = w.querySelector('[data-range-max]');
      if (+a.value > +b.value) { if (t === a) a.value = b.value; else b.value = a.value; }
      paintRange(w);
      var max = +w.dataset.max, nmin = group.querySelector('[data-price-min]'), nmax = group.querySelector('[data-price-max]');
      nmin.value = +a.value <= 0 ? '' : a.value;
      nmax.value = +b.value >= max ? '' : b.value;
      nmin.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (t.matches('[data-price-min], [data-price-max]')) {
      var w2 = group.querySelector('[data-range]'), mx = +w2.dataset.max;
      var lo = group.querySelector('[data-price-min]').value, hi = group.querySelector('[data-price-max]').value;
      w2.querySelector('[data-range-min]').value = lo === '' ? 0 : Math.min(+lo, mx);
      w2.querySelector('[data-range-max]').value = hi === '' ? mx : Math.min(+hi, mx);
      paintRange(w2);
    } else if (t.matches('[data-filter-search]')) {
      var q = t.value.trim().toLowerCase(), shown = 0;
      group.querySelectorAll('.filter-list li').forEach(function (li) {
        var hit = !q || li.dataset.label.indexOf(q) > -1; li.hidden = !hit; if (hit) shown++;
      });
      var em = group.querySelector('[data-filter-empty]'); if (em) em.hidden = shown > 0;
    }
  });
  /* ---- expand / collapse all ---- */
  drawer.addEventListener('click', function (e) {
    var b = e.target.closest('[data-filter-toggle-all]');
    if (!b) return;
    var groups = drawer.querySelectorAll('details.filter-group');
    var open = b.dataset.state === 'closed';
    groups.forEach(function (d) { d.open = open; });
    b.dataset.state = open ? 'open' : 'closed';
    b.textContent = open ? 'Collapse all' : 'Expand all';
  });
  // drop empty price inputs so URLs stay clean
  drawer.querySelector('form').addEventListener('submit', function () {
    drawer.querySelectorAll('input[type=number]').forEach(function (i) { if (i.value === '') i.disabled = true; });
  });
})();
