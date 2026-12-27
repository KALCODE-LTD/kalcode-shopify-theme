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
  }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  $$('[data-words], [data-in]').forEach(function (el) { io.observe(el); });

  /* ---- scroll: read line + header hide/show ---- */
  var hdr = $('.hdr'), from = 0;
  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop;
    var max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    document.documentElement.style.setProperty('--read', (y / max).toFixed(4));
    if (document.body.classList.contains('menu-open')) return;
    if (y < 200) { from = y; hdr.classList.remove('is-hidden'); }
    else if (Math.abs(y - from) > 14) { hdr.classList.toggle('is-hidden', y > from); from = y; }
  }
  var tick = false;
  addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(function () { onScroll(); tick = false; }); } }, { passive: true });
  onScroll();

  /* ---- menu overlay ---- */
  function setMenu(on) { document.body.classList.toggle('menu-open', on); if (on) hdr.classList.remove('is-hidden'); }
  $$('[data-menu-toggle]').forEach(function (b) { b.addEventListener('click', function () { setMenu(!document.body.classList.contains('menu-open')); }); });
  $$('[data-menu-close]').forEach(function (b) { b.addEventListener('click', function () { setMenu(false); }); });

  /* ---- marquees ---- */
  $$('[data-marquee]').forEach(function (row) {
    var items = row.textContent.split('|').map(function (s) { return s.trim(); }).filter(Boolean);
    var html = items.map(function (t) { return '<span>' + t.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>'; }).join('');
    row.innerHTML = html + html;
  });

  /* ---- work strip: drag to scroll + arrows ---- */
  $$('.strip').forEach(function (strip) {
    var down = false, sx = 0, sl = 0;
    strip.addEventListener('pointerdown', function (e) { down = true; sx = e.clientX; sl = strip.scrollLeft; strip.setPointerCapture(e.pointerId); });
    strip.addEventListener('pointermove', function (e) { if (!down) return; var dx = e.clientX - sx; if (Math.abs(dx) > 4) strip.classList.add('is-drag'); strip.scrollLeft = sl - dx; });
    function up() { down = false; setTimeout(function () { strip.classList.remove('is-drag'); }, 0); }
    strip.addEventListener('pointerup', up); strip.addEventListener('pointercancel', up); strip.addEventListener('pointerleave', up);
    var wrap = strip.parentElement;
    $$('[data-strip-prev]', wrap).forEach(function (b) { b.addEventListener('click', function () { strip.scrollBy({ left: -strip.clientWidth * 0.8, behavior: 'smooth' }); }); });
    $$('[data-strip-next]', wrap).forEach(function (b) { b.addEventListener('click', function () { strip.scrollBy({ left: strip.clientWidth * 0.8, behavior: 'smooth' }); }); });
  });

  /* ---- pills: filter the capability rows ---- */
  $$('[data-filter]').forEach(function (p) {
    p.addEventListener('click', function () {
      $$('[data-filter]').forEach(function (q) { q.classList.toggle('is-on', q === p); });
      var f = p.dataset.filter;
      $$('[data-cap]').forEach(function (r) { r.hidden = f !== 'all' && r.dataset.cap !== f; });
    });
  });

  /* ---- chat panel ---- */
  function openChat() { setMenu(false); document.body.classList.add('chat-open'); var i = $('.kai__input'); setTimeout(function () { i && i.focus(); }, 500); }
  function closeChat() { document.body.classList.remove('chat-open'); }
  $$('[data-chat-open]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); openChat(); }); });
  $$('[data-chat-close]').forEach(function (b) { b.addEventListener('click', closeChat); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeChat(); setMenu(false); } });

  /* ---- anchors: offset for the floating nav, close the menu ---- */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href').slice(1); var t = id && document.getElementById(id); if (!t) return;
      e.preventDefault(); setMenu(false);
      var top = t.getBoundingClientRect().top + window.scrollY - 84;
      window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
      history.replaceState(null, '', '#' + id);
    });
  });

  var y = $('[data-year]'); if (y) y.textContent = new Date().getFullYear();
})();
