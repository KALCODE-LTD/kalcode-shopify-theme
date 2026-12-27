/* <kalcode-assistant> — chat UI. Talks to the Cloudflare Worker in /worker when data-endpoint is set;
   without an endpoint it runs in "concierge" mode: acknowledges the enquiry and routes to WhatsApp / email. */
(function () {
  if (customElements.get('kalcode-assistant')) return;

  var WA = 'https://wa.me/971523043799';
  var MAIL = 'reach@kalcode.com';

  class KalcodeAssistant extends HTMLElement {
    connectedCallback() {
      this.endpoint = (this.dataset.endpoint || '').trim();
      this.name = this.dataset.name || 'KALCODE';
      this.history = [];
      this.form = this.querySelector('[ref="form"]');
      this.input = this.querySelector('[ref="input"]');
      this.thread = this.querySelector('[ref="thread"]');
      if (!this.form || !this.input || !this.thread) return;
      this.form.addEventListener('submit', (e) => { e.preventDefault(); this.ask(this.input.value); });
      this.querySelectorAll('.kai__chip').forEach((b) =>
        b.addEventListener('click', () => { this.input.value = b.dataset.q; this.ask(b.dataset.q); })
      );
      if (this.dataset.welcome && !this.thread.children.length) {
        this.bubble('bot', `<span class="kai__who">${this.esc(this.name)}</span>${this.esc(this.dataset.welcome)}`);
      }
    }

    esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

    bubble(role, html) {
      const el = document.createElement('div');
      el.className = 'kai__msg kai__msg--' + role;
      el.innerHTML = html;
      this.thread.hidden = false;
      this.thread.appendChild(el);
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return el;
    }

    renderAnswer(data) {
      const text = this.esc(data.answer).replace(/\n/g, '<br>');
      return `<span class="kai__who">${this.esc(this.name)}</span>${text}`;
    }

    /* Concierge mode: no backend yet. Give a useful, honest reply and a one-tap handoff. */
    conciergeReply(q) {
      const topic = q.toLowerCase();
      let lead = 'Thanks — that\'s exactly the kind of work we do.';
      if (/erp|odoo|inventory|accounting/.test(topic)) lead = 'ERP is our core: Odoo-based systems for service and trading companies, typically 3–6 months end to end.';
      else if (/app|mobile|android|ios|flutter/.test(topic)) lead = 'We build cross-platform apps with Flutter/React Native and publish to both stores — an MVP usually takes 8–14 weeks.';
      else if (/ai|agent|automat|chatbot|rag/.test(topic)) lead = 'We build AI agents and back-office automation with human-in-the-loop controls, on Claude, OpenAI or Gemini.';
      else if (/crm|sales|lead/.test(topic)) lead = 'CRM with pipeline automation, WhatsApp/email capture and SLA support desks is a frequent build for us — 6–10 weeks is typical.';
      else if (/shop|store|e-?commerce|website/.test(topic)) lead = 'We build Shopify / Shopify Plus storefronts and custom websites with ERP-synced inventory.';
      else if (/quote|price|cost|budget/.test(topic)) lead = 'Every project starts with a short discovery so you get a fixed, phased quote before any build begins.';
      const waText = encodeURIComponent('Hi KALCODE, I\'m interested in: ' + q);
      return `<span class="kai__who">${this.esc(this.name)}</span>${this.esc(lead)}<br><br>` +
        `To scope it properly, our team will need a few details (what you want built, rough timeline, and how to reach you). Fastest route:<br>` +
        `<a href="${WA}?text=${waText}" target="_blank" rel="noopener">→ Continue on WhatsApp</a><br>` +
        `<a href="mailto:${MAIL}?subject=${encodeURIComponent('Project enquiry')}&body=${waText}">→ Email ${MAIL}</a><br><br>` +
        `We reply within one working day.`;
    }

    async ask(q) {
      q = (q || '').trim();
      if (!q) return;
      this.bubble('user', this.esc(q));
      this.input.value = '';

      if (!this.endpoint) {
        const pending = this.bubble('bot', `<span class="kai__who">${this.esc(this.name)}</span><span class="kai__dots"><i></i><i></i><i></i></span>`);
        setTimeout(() => { pending.innerHTML = this.conciergeReply(q); pending.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 500);
        return;
      }

      this.input.disabled = true;
      const pending = this.bubble('bot', `<span class="kai__who">${this.esc(this.name)}</span><span class="kai__dots"><i></i><i></i><i></i></span>`);
      try {
        const res = await fetch(this.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: q, history: this.history.slice(-8) }),
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        pending.innerHTML = this.renderAnswer(data);
        this.history.push({ role: 'user', content: q }, { role: 'assistant', content: data.answer || '' });
      } catch (err) {
        pending.innerHTML = this.conciergeReply(q);
      } finally {
        this.input.disabled = false;
        this.input.focus();
      }
    }
  }
  customElements.define('kalcode-assistant', KalcodeAssistant);
})();
