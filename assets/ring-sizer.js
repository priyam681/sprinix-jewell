/* Ring size finder: calibrate the screen with a bank card, then match a ring's inside diameter. */
if (!customElements.get('ring-sizer')) {
  customElements.define('ring-sizer', class extends HTMLElement {
    connectedCallback() {
      this.calibrate = this.querySelector('[data-calibrate]');
      this.diameter = this.querySelector('[data-diameter]');
      // Never let the card outline grow wider than its box (or past any real screen density).
      const room = this.querySelector('[data-card]').parentElement.clientWidth - 24;
      // Desktop and tablet screens stay under 5.5 px per mm; phones can need up to 6.5.
      const cap = window.matchMedia('(min-width: 700px)').matches ? 5.5 : 6.5;
      if (room > 0) this.calibrate.max = Math.min(cap, room / 53.98).toFixed(2);
      // Reserve space for the largest card, so the page does not jump while adjusting.
      const height = `${Math.ceil(85.6 * Number(this.calibrate.max)) + 40}px`;
      this.querySelectorAll('.sizer__stage').forEach((stage) => { stage.style.height = height; });
      try {
        const saved = localStorage.getItem('sprinix_px_per_mm_v2');
        if (saved) this.calibrate.value = saved;
      } catch (e) { /* storage blocked */ }
      this.oninput = (e) => {
        if (e.target === this.calibrate) {
          try { localStorage.setItem('sprinix_px_per_mm_v2', this.calibrate.value); } catch (err) { /* storage blocked */ }
        }
        this.render();
      };
      this.onclick = (e) => {
        const button = e.target.closest('[data-nudge]');
        if (!button) return;
        const range = button.parentElement.querySelector('input');
        if (button.dataset.nudge === '1') range.stepUp(); else range.stepDown();
        range.dispatchEvent(new Event('input', { bubbles: true }));
      };
      this.render();
    }

    render() {
      const scale = Number(this.calibrate.value);
      const mm = Number(this.diameter.value);
      // ISO ID-1 bank card: 53.98 x 85.6 mm, shown upright so it fits narrow phones.
      this.size('[data-card]', 53.98 * scale, 85.6 * scale);
      this.size('[data-circle]', mm * scale, mm * scale);

      const around = Math.PI * mm;
      const us = Math.round(((mm - 11.63) / 0.8128) * 2) / 2;
      const ukStep = Math.max(0, Math.round((around - 37.8) / 1.25));
      const out = {
        in: Math.max(1, Math.round(around - 40)),
        us,
        uk: ukStep < 26 ? String.fromCharCode(65 + ukStep) : 'Z+',
        eu: Math.round(around),
        mm: `${mm.toFixed(1)} mm`
      };
      Object.entries(out).forEach(([key, value]) => { this.querySelector(`[data-out="${key}"]`).textContent = value; });
    }

    size(selector, width, height) {
      const el = this.querySelector(selector);
      el.style.width = `${width}px`;
      el.style.height = `${height}px`;
    }
  });
}
