/* KALCODE — lead capture. Posts to the n8n webhook; if that is unreachable, hands the
   lead to WhatsApp with the details pre-filled so nothing is lost. Fires GA4 events. */
(function () {
  'use strict';
  var form = document.getElementById('lead'); if (!form) return;
  var endpoint = form.getAttribute('data-endpoint') || '';
  var err = form.querySelector('.lead__err'), done = form.querySelector('.lead__done');
  var WA = '971523043799';

  function track(name, params) {
    try { window.dataLayer = window.dataLayer || []; window.dataLayer.push(Object.assign({ event: name }, params || {})); } catch (e) {}
    try { if (window.gtag) window.gtag('event', name, params || {}); } catch (e) {}
  }
  // clicks on WhatsApp / email count as leads too
  document.querySelectorAll('[data-track]').forEach(function (a) {
    a.addEventListener('click', function () { track('generate_lead', { method: a.getAttribute('data-track'), currency: 'AED', value: 1 }); });
  });

  function utm() {
    var q = {}, m; try {
      var p = new URLSearchParams(location.search);
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid'].forEach(function (k) { if (p.get(k)) q[k] = p.get(k); });
    } catch (e) {}
    return q;
  }
  function data() {
    var fd = new FormData(form), o = {};
    fd.forEach(function (v, k) { if (k === 'need') { (o.need = o.need || []).push(v); } else o[k] = String(v).trim(); });
    o.need = (o.need || []).join(', ');
    o.page = location.href; o.referrer = document.referrer; o.submitted_at = new Date().toISOString();
    o.user_agent = navigator.userAgent; Object.assign(o, utm());
    return o;
  }
  function waText(o) {
    var t = 'Hi KALCODE, I\'d like a quote.\n' +
      'Name: ' + o.name + (o.company ? ' (' + o.company + ')' : '') + '\n' +
      'Email: ' + o.email + (o.phone ? '\nPhone: ' + o.phone : '') +
      (o.need ? '\nNeed: ' + o.need : '') + (o.budget ? '\nBudget: ' + o.budget : '') + (o.timeline ? '\nWhen: ' + o.timeline : '') +
      (o.message ? '\n\n' + o.message : '');
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t);
  }
  function valid() {
    var ok = true;
    ['name', 'email'].forEach(function (n) {
      var el = form.elements[n], bad = !el.value.trim() || (n === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value));
      el.closest('.f').classList.toggle('is-bad', bad); if (bad && ok) { ok = false; el.focus(); }
    });
    return ok;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault(); err.hidden = true;
    if (form.elements.website && form.elements.website.value) return; // honeypot
    if (!valid()) { err.textContent = 'Please add your name and a valid email so we can reply.'; err.hidden = false; return; }
    var o = data(); form.classList.add('is-sending');
    var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, 9000);
    var p = endpoint ? fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o), signal: ctl.signal })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); }) : Promise.reject(new Error('no endpoint'));
    p.then(function () {
      clearTimeout(timer); form.classList.remove('is-sending'); form.classList.add('is-done'); done.hidden = false;
      track('generate_lead', { method: 'form', currency: 'AED', value: 1, need: o.need, budget: o.budget });
      try { localStorage.setItem('kalcode_lead', '1'); } catch (x) {}
    }).catch(function () {
      // webhook not reachable: hand the same lead to WhatsApp, pre-filled
      clearTimeout(timer); form.classList.remove('is-sending');
      track('generate_lead', { method: 'form_whatsapp_fallback', currency: 'AED', value: 1 });
      var w = window.open(waText(o), '_blank', 'noopener');
      form.classList.add('is-done'); done.hidden = false;
      if (!w) { err.textContent = 'We could not send this automatically. Please WhatsApp us on +971 52 304 3799 or email reach@kalcode.com.'; err.hidden = false; }
    });
  });

  // floating mobile button hides while the user scrolls down, like the bar
  var fab = document.querySelector('.fab'), lastY = window.scrollY;
  if (fab) { fab.classList.add('is-hidden'); window.addEventListener('scroll', function () {
    var y = window.scrollY; fab.classList.toggle('is-hidden', y < 420 || (y > lastY + 6 && y > 300)); lastY = y;
  }, { passive: true }); }
})();
