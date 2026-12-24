(function () {
  function init() {
  var box = document.querySelector('[data-load-more]');
  var grid = document.querySelector('[data-catalog-grid]');
  if (!box || !grid) return;
  var btn = box.querySelector('[data-load-btn]');
  var spinner = box.querySelector('[data-spinner]');
  var shownEl = box.querySelector('[data-shown]');
  var bar = box.querySelector('[data-bar]');
  var infinite = box.dataset.mode === 'infinite';
  var loading = false;
  var total = parseInt((box.querySelector('.catalog-more__status').textContent.match(/of\s+(\d+)/) || [])[1], 10) || 0;

  function setLoading(on) {
    loading = on;
    btn.disabled = on;
    box.classList.toggle('is-loading', on);
    spinner.hidden = !on;
  }

  function load() {
    var next = box.dataset.next;
    if (!next || loading) return;
    setLoading(true);
    fetch(next, { credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var items = doc.querySelectorAll('[data-catalog-grid] > *');
        var start = grid.children.length;
        items.forEach(function (li, i) {
          li.classList.add('catalog-reveal');
          li.style.animationDelay = (i % 8) * 60 + 'ms';
          grid.appendChild(document.importNode(li, true));
        });
        var newBox = doc.querySelector('[data-load-more]');
        var nextUrl = newBox && newBox.dataset.next;
        if (nextUrl) { box.dataset.next = nextUrl; } else { delete box.dataset.next; box.hidden = true; }
        var count = grid.children.length;
        if (shownEl) shownEl.textContent = count;
        if (bar && total) bar.style.width = Math.min(100, count / total * 100) + '%';
        history.replaceState(null, '', next);
        if (window.SprinixSync) window.SprinixSync(grid);
        var first = grid.children[start];
        if (first && !infinite) { var a = first.querySelector('a'); if (a) a.focus({ preventScroll: true }); }
        setLoading(false);
        if (infinite && box.dataset.next) observe();
      })
      .catch(function () { setLoading(false); btn.textContent = 'Try again'; btn.hidden = false; });
  }

  btn.addEventListener('click', load);

  var io;
  function observe() {
    if (!('IntersectionObserver' in window)) return;
    if (!io) io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.unobserve(box); load(); } }, { rootMargin: '400px' });
    io.observe(box);
  }
  if (infinite) {
    if ('IntersectionObserver' in window) { btn.hidden = true; observe(); }
  }
  }
  window.SprinixLoadMore = init;
  init();
})();
