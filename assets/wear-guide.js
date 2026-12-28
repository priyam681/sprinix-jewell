/* Tabs for the Shop by placement section. */
if (!customElements.get('wear-guide')) {
  customElements.define('wear-guide', class extends HTMLElement {
    connectedCallback() {
      this.tabs = Array.from(this.querySelectorAll('[role="tab"]'));
      this.onclick = (event) => {
        const tab = event.target.closest('[role="tab"]');
        if (tab) this.select(tab);
      };
      this.onkeydown = (event) => {
        const index = this.tabs.indexOf(event.target);
        const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
        if (index < 0 || !step) return;
        event.preventDefault();
        const next = this.tabs[(index + step + this.tabs.length) % this.tabs.length];
        next.focus();
        this.select(next);
      };
      // Show the placement being edited in the theme editor.
      this.addEventListener('shopify:block:select', (event) => this.select(event.target));
    }

    select(selected) {
      this.tabs.forEach((tab) => {
        const on = tab === selected;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
        this.querySelector(`#${tab.getAttribute('aria-controls')}`).hidden = !on;
      });
    }
  });
}
