/* Shop the look: link numbered image dots to their product rows. */
if (!customElements.get('shop-the-look')) {
  customElements.define('shop-the-look', class extends HTMLElement {
    connectedCallback() {
      if (this.bound) return;
      this.bound = true;
      this.addEventListener('click', (e) => {
        const dot = e.target.closest('[data-look-dot]');
        if (dot) this.select(dot.dataset.lookDot, true);
      });
      // Theme editor: highlight the dot being edited.
      this.addEventListener('shopify:block:select', (e) => {
        const item = e.target.closest('[data-look-item]');
        if (item) this.select(item.dataset.lookItem, false);
      });
    }

    select(id, scroll) {
      this.querySelectorAll('[data-look-dot]').forEach((d) => d.setAttribute('aria-pressed', String(d.dataset.lookDot === id)));
      this.querySelectorAll('[data-look-item]').forEach((item) => {
        const on = item.dataset.lookItem === id;
        item.classList.toggle('is-active', on);
        if (on && scroll) item.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
  });
}
