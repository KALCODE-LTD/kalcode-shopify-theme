/* kalcode.com — motion & behaviour. Everything stands still for people who asked for less motion. */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---- motion logo: types <KALCODE/> keystroke by keystroke, holds, backspaces to </> ---- */
  function motionLogo(el) {
    var word = (el.dataset.word || 'KALCODE').toUpperCase();
    var open = el.querySelector('[data-open]'), mid = el.querySelector('[data-mid]'), close = el.querySelector('[data-close]');
    if (!open || !mid || !close) return;
    if (reduce) { open.textContent = '<'; mid.textContent = ''; close.textContent = '/>'; el.classList.add('is-busy'); return; }
    var T = { key: 110, jitter: 70, holdFull: 2600, holdShort: 1700, del: 70 };
    function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function k() { return T.key + Math.random() * T.jitter; }
    async function loop() {
      for (;;) {
        el.classList.add('is-busy');
        open.textContent = ''; mid.textContent = ''; close.textContent = '';
        await wait(400);
        open.textContent = '<'; await wait(k());
        for (var i = 0; i < word.length; i++) { mid.textContent = word.slice(0, i + 1); await wait(k()); }
        close.textContent = '/'; await wait(k());
        close.textContent = '/>';
        el.classList.remove('is-busy'); await wait(T.holdFull);
        el.classList.add('is-busy');
        for (var j = word.length; j > 0; j--) { mid.textContent = word.slice(0, j - 1); await wait(T.del); }
        el.classList.remove('is-busy'); await wait(T.holdShort);
      }
    }
    loop();
  }
  $$('[data-mlogo]').forEach(motionLogo);

  /* ---- word masks + rises ---- */
  $$('[data-words]').forEach(function (el) {
    var delay = parseFloat(el.dataset.words) || 0, step = 0.045, i = 0;
    var nodes = Array.prototype.slice.call(el.childNodes);
    el.innerHTML = '';
    nodes.forEach(function (n) {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(' ')); return; }
          var m = document.createElement('span'); m.className = 'mask';
          var s = document.createElement('span'); s.textContent = part; s.style.setProperty('--d', (delay + i++ * step) + 's');
          m.appendChild(s); el.appendChild(m);
        });
      } else { el.appendChild(n); }
    });
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
  $$('[data-words], [data-in]').forEach(function (el) { io.observe(el); });

  /* ---- scroll-driven: read line, panel grounds, header ---- */
  var hdr = $('.hdr'), fab = $('.fab'), lastY = 0, from = 0;
  var panels = $$('.panel');
  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop;
    var max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    document.documentElement.style.setProperty('--read', (y / max).toFixed(4));
    hdr.classList.toggle('is-solid', y > 24);
    if (y < 300) { from = y; hdr.classList.remove('is-hidden'); if (fab) fab.classList.remove('is-away'); }
    else if (Math.abs(y - from) > 12) { var down = y > from; hdr.classList.toggle('is-hidden', down); if (fab) fab.classList.toggle('is-away', down); from = y; }
    if (!reduce) panels.forEach(function (p) {
      var r = p.getBoundingClientRect();
      var t = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * 0.55)));
      p.style.setProperty('--open', (0.86 + 0.14 * t).toFixed(4));
    });
    // current nav item
    var cur = null;
    $$('[data-nav-target]').forEach(function (s) { if (s.getBoundingClientRect().top <= innerHeight * 0.4) cur = s.id; });
    $$('.nav a').forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('href') === '#' + cur ? 'true' : 'false'); });
    lastY = y;
  }
  var tick = false;
  addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(function () { onScroll(); tick = false; }); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---- marquees ---- */
  $$('[data-marquee]').forEach(function (row) {
    var items = row.textContent.split('|').map(function (s) { return s.trim(); }).filter(Boolean);
    var html = items.map(function (t) { return '<span>' + t.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>'; }).join('');
    row.innerHTML = html + html;
  });

  /* ---- work strip: drag to scroll + arrows ---- */
  $$('.strip').forEach(function (strip) {
    var down = false, sx = 0, sl = 0, moved = 0;
    strip.addEventListener('pointerdown', function (e) { down = true; moved = 0; sx = e.clientX; sl = strip.scrollLeft; strip.setPointerCapture(e.pointerId); });
    strip.addEventListener('pointermove', function (e) { if (!down) return; var dx = e.clientX - sx; if (Math.abs(dx) > 4) { moved = 1; strip.classList.add('is-drag'); } strip.scrollLeft = sl - dx; });
    function up() { down = false; setTimeout(function () { strip.classList.remove('is-drag'); }, 0); }
    strip.addEventListener('pointerup', up); strip.addEventListener('pointercancel', up); strip.addEventListener('pointerleave', up);
    var wrap = strip.parentElement;
    $$('[data-strip-prev]', wrap).forEach(function (b) { b.addEventListener('click', function () { strip.scrollBy({ left: -strip.clientWidth * 0.8, behavior: 'smooth' }); }); });
    $$('[data-strip-next]', wrap).forEach(function (b) { b.addEventListener('click', function () { strip.scrollBy({ left: strip.clientWidth * 0.8, behavior: 'smooth' }); }); });
  });

  /* ---- chat panel ---- */
  function openChat() { document.body.classList.add('chat-open'); var i = $('.kai__input'); setTimeout(function () { i && i.focus(); }, 500); }
  function closeChat() { document.body.classList.remove('chat-open'); }
  $$('[data-chat-open]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); openChat(); }); });
  $$('[data-chat-close]').forEach(function (b) { b.addEventListener('click', closeChat); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') closeChat(); });

  /* ---- smooth anchor offset for the fixed header ---- */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href').slice(1); var t = id && document.getElementById(id); if (!t) return;
      e.preventDefault();
      var top = t.getBoundingClientRect().top + window.scrollY - 72 + 1;
      window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
      history.replaceState(null, '', '#' + id);
    });
  });

  var y = $('[data-year]'); if (y) y.textContent = new Date().getFullYear();
})();
