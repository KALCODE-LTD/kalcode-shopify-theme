/* KALCODE — kalcode.com motion. No dependencies.
   One scroll loop: geometry is measured once (and on resize), every scroll effect
   reads cached numbers and writes only when its value changes. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var vh = window.innerHeight, vw = window.innerWidth;
  var docTop = function (el) { var r = el.getBoundingClientRect(); return r.top + window.scrollY; };

  /* ---- typing logo: <KALCODE/> ⇄ </> ---- */
  $$('[data-mlogo]').forEach(function (el) {
    var word = el.getAttribute('data-word') || 'KALCODE';
    var o = $('[data-open]', el), m = $('[data-mid]', el), c = $('[data-close]', el);
    if (!o || !m || !c) return;
    if (reduce) { o.textContent = '<'; m.textContent = word; c.textContent = '/>'; return; }
    var T = { key: 110, jitter: 70, holdFull: 2600, holdShort: 1700, del: 70 };
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    var k = function () { return T.key + Math.random() * T.jitter; };
    (async function loop() {
      for (;;) {
        o.textContent = '<'; m.textContent = ''; c.textContent = ''; await wait(k());
        for (var i = 1; i <= word.length; i++) { m.textContent = word.slice(0, i); await wait(k()); }
        c.textContent = '/'; await wait(k()); c.textContent = '/>'; await wait(T.holdFull);
        c.textContent = '/'; await wait(T.del); c.textContent = ''; await wait(T.del);
        for (var j = word.length - 1; j >= 0; j--) { m.textContent = word.slice(0, j); await wait(T.del); }
        c.textContent = '/'; await wait(k()); c.textContent = '/>'; await wait(T.holdShort);
        c.textContent = '/'; await wait(T.del); c.textContent = ''; await wait(T.del);
        o.textContent = ''; await wait(T.del * 3);
      }
    })();
  });

  /* ---- word masks ---- */
  var esc = function (w) { return w.replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
  $$('[data-words]').forEach(function (el) {
    var html = '', idx = 0;
    var words = function (text) {
      return text.split(/(\s+)/).map(function (w) {
        if (!w) return ''; if (/^\s+$/.test(w)) return ' ';
        return '<span class="mask"><span style="--i:' + (idx++) + '">' + esc(w) + '</span></span>';
      }).join('');
    };
    el.childNodes.forEach(function (n) {
      if (n.nodeType === 3) html += words(n.textContent);
      else if (n.nodeType === 1) html += '<span class="' + (n.className || '') + '">' + words(n.textContent) + '</span>';
    });
    el.innerHTML = html;
  });

  /* ---- read-along paragraphs ---- */
  $$('[data-readalong]').forEach(function (el) {
    el.classList.add('readalong');
    el.innerHTML = el.textContent.trim().split(/\s+/).map(function (w) { return '<span>' + esc(w) + '</span>'; }).join(' ');
  });

  /* ---- reveal on enter ---- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
  $$('[data-in], .panel').forEach(function (el) { io.observe(el); });

  /* ---- loop bands ---- */
  $$('[data-loop]').forEach(function (el) { el.innerHTML += el.innerHTML; });

  /* ---- rotating industry words ---- */
  $$('[data-rotate]').forEach(function (el) {
    var words = $$('span', el); if (words.length < 2) return;
    var i = 0; words[0].classList.add('is-now');
    var setW = function () { el.style.setProperty('--w', Math.ceil(Math.max.apply(null, words.map(function (w) { return w.getBoundingClientRect().width; }))) + 'px'); };
    setW(); document.fonts.ready.then(setW);
    if (reduce) return;
    setInterval(function () {
      var prev = i; i = (i + 1) % words.length;
      words[prev].classList.remove('is-now'); words[prev].classList.add('is-gone');
      words[i].classList.remove('is-gone'); words[i].classList.add('is-now');
      setTimeout(function () { words[prev].classList.remove('is-gone'); }, 700);
    }, 2200);
  });

  /* ---- count up ---- */
  $$('[data-count]').forEach(function (el) {
    var to = parseFloat(el.getAttribute('data-count')), dec = (el.getAttribute('data-dec') || 0) | 0, suf = el.getAttribute('data-suffix') || '';
    var o = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; o.disconnect();
      if (reduce) { el.textContent = to.toFixed(dec) + suf; return; }
      var t0 = performance.now(), dur = 1400;
      (function tick(t) {
        var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = (to * e).toFixed(dec) + suf;
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    }, { threshold: 0.5 });
    o.observe(el);
  });

  /* ---- footer wordmark: measured to fill the viewport ---- */
  var fits = $$('[data-fit]');
  function fitMarks() {
    fits.forEach(function (el) {
      el.style.fontSize = '100px';
      var rg = document.createRange(); rg.selectNodeContents(el);
      var w = rg.getBoundingClientRect().width || el.scrollWidth;
      el.style.fontSize = (100 * (vw - 8) / w) + 'px';
      el.classList.add('is-fit');
    });
  }

  /* =====================================================================
     Scroll effects. Each one has measure() (layout reads, run on resize)
     and frame(y) (pure math + minimal writes, run once per animation frame).
     ===================================================================== */
  var effects = [];

  // floating bar hides on the way down
  (function () {
    var bar = $('.bar'); if (!bar) return;
    var lastY = window.scrollY, away = false;
    effects.push({ frame: function (y) {
      var want = y > lastY + 4 && y > 160 ? true : (y < lastY - 4 || y < 160) ? false : away;
      lastY = y;
      if (want !== away) { away = want; bar.classList.toggle('is-away', away); }
    } });
  })();

  // progress line
  (function () {
    var el = $('.progress i'); if (!el) return;
    var max = 1, last = -1;
    effects.push({
      measure: function () { max = Math.max(1, document.documentElement.scrollHeight - vh); },
      frame: function (y) { var p = Math.round(clamp(y / max, 0, 1) * 500) / 500; if (p !== last) { last = p; el.style.transform = 'scaleX(' + p + ')'; } }
    });
  })();

  // nav current section
  (function () {
    var navs = $$('.nav[href^="#"]'); if (!navs.length) return;
    var secs = navs.map(function (a) { return $(a.getAttribute('href')); }), tops = [], cur = -2;
    effects.push({
      measure: function () { tops = secs.map(function (s) { return s ? docTop(s) : Infinity; }); },
      frame: function (y) {
        var i = -1, line = y + vh * 0.4;
        for (var k = 0; k < tops.length; k++) if (tops[k] <= line) i = k;
        if (i === cur) return; cur = i;
        navs.forEach(function (a, k) { if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      }
    });
  })();

  // read-along: words brighten as the paragraph passes the lower third
  $$('.readalong').forEach(function (p) {
    var words = p.children, n = 0, top = 0, h = 0;
    effects.push({
      measure: function () { top = docTop(p); h = p.offsetHeight; },
      frame: function (y) {
        var t = (y + vh * 0.85 - top) / (h + vh * 0.35);
        var want = Math.round(clamp(t, 0, 1) * words.length);
        if (want === n) return;
        var a = Math.min(n, want), b = Math.max(n, want), on = want > n;
        for (var i = a; i < b; i++) words[i].classList.toggle('is-read', on);
        n = want;
      }
    });
  });

  // generic parallax
  $$('[data-parallax]').forEach(function (el) {
    if (reduce) return;
    var f = parseFloat(el.getAttribute('data-parallax')) || 0, top = 0, h = 0, last = null;
    effects.push({
      measure: function () { top = docTop(el); h = el.offsetHeight; },
      frame: function (y) {
        if (top + h + 300 < y || top > y + vh + 300) return;
        var v = Math.round(y * f);
        if (v !== last) { last = v; el.style.transform = 'translate3d(0,' + v + 'px,0)'; }
      }
    });
  });

  // hero reel: native horizontal scroll (touch and trackpad); mouse users can also drag
  $$('.reel').forEach(function (reel) {
    if (!fine) return;
    var startX = 0, startL = 0, drag = false, vel = 0, lastX = 0, raf;
    reel.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse') return;
      drag = true; startX = lastX = e.clientX; startL = reel.scrollLeft; vel = 0; cancelAnimationFrame(raf);
      reel.classList.add('is-drag'); reel.setPointerCapture(e.pointerId);
    });
    reel.addEventListener('pointermove', function (e) { if (!drag) return; vel = lastX - e.clientX; lastX = e.clientX; reel.scrollLeft = startL - (e.clientX - startX); });
    function up() {
      if (!drag) return; drag = false; reel.classList.remove('is-drag');
      var v = vel * 1.1;
      (function inertia() { if (Math.abs(v) < 0.4) return; reel.scrollLeft += v; v *= 0.93; raf = requestAnimationFrame(inertia); })();
    }
    reel.addEventListener('pointerup', up); reel.addEventListener('pointercancel', up);
    reel.addEventListener('click', function (e) { if (Math.abs(lastX - startX) > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
  });

  // industries: pinned stage, horizontal travel driven by vertical scroll
  $$('[data-hscroll]').forEach(function (track) {
    if (reduce) return;
    var pin = track.closest('.inds-pin'), stage = track.closest('.inds-stage'), bar = $('.inds-bar i', pin), cards = $$('.indc', track);
    var max = 0, top = 0, span = 1, lastP = -1, centers = [], widths = [];
    effects.push({
      measure: function () {
        max = Math.max(0, track.scrollWidth - stage.clientWidth);
        pin.style.height = (max + vh) + 'px';
        top = docTop(pin); span = Math.max(1, max);
        centers = cards.map(function (c) { return c.offsetLeft + c.offsetWidth / 2; });
        lastP = -1;
      },
      frame: function (y) {
        var p = clamp((y - top) / span, 0, 1);
        if (Math.abs(p - lastP) < 0.0005) return; lastP = p;
        var tx = -p * max;
        track.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,0,0)';
        if (bar) bar.style.transform = 'scaleX(' + p.toFixed(3) + ')';
        var cx = vw / 2 - tx;
        for (var i = 0; i < cards.length; i++) {
          var d = Math.abs(centers[i] - cx) / vw;
          cards[i].style.transform = 'scale(' + (1 - Math.min(0.08, d * 0.14)).toFixed(3) + ')';
        }
      }
    });
  });

  // media showcase: scroll progress picks the screen
  $$('.show').forEach(function (show) {
    if (reduce) return;
    var imgs = $$('.show__screen img', show), steps = $$('.show__steps li', show), dots = $$('.show__dots i', show), cur = -1, top = 0, span = 1;
    effects.push({
      measure: function () { top = docTop(show); span = Math.max(1, show.offsetHeight - vh); },
      frame: function (y) {
        var p = clamp((y - top) / span, 0, 0.999), i = Math.floor(p * imgs.length);
        if (i === cur) return; cur = i;
        imgs.forEach(function (im, k) { im.classList.toggle('is-now', k === i); im.classList.toggle('is-past', k < i); });
        steps.forEach(function (li, k) { li.classList.toggle('is-now', k === i); });
        dots.forEach(function (d, k) { d.classList.toggle('is-now', k === i); });
      }
    });
  });

  // one loop for everything above
  var ticking = false, lastRunY = -1;
  function frame() {
    ticking = false;
    var y = window.scrollY;
    if (y === lastRunY) return; lastRunY = y;
    for (var i = 0; i < effects.length; i++) if (effects[i].frame) effects[i].frame(y);
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  function measure() {
    vh = window.innerHeight; vw = window.innerWidth;
    fitMarks();
    for (var i = 0; i < effects.length; i++) if (effects[i].measure) effects[i].measure();
    lastRunY = -1; frame();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  // re-measure when the width changes or the page grows (fonts, images); ignore the mobile address bar's height jitter
  var rT, lastW = vw, lastH = 0;
  function onResize() {
    if (Math.abs(window.innerWidth - lastW) < 2) return;
    lastW = window.innerWidth; clearTimeout(rT); rT = setTimeout(measure, 120);
  }
  window.addEventListener('resize', onResize);
  if ('ResizeObserver' in window) {
    new ResizeObserver(function () {
      var h = document.documentElement.scrollHeight;
      if (Math.abs(h - lastH) < 4) return; lastH = h; clearTimeout(rT); rT = setTimeout(measure, 120);
    }).observe(document.body);
  }
  measure();
  document.fonts.ready.then(measure);
  window.addEventListener('load', measure);

  /* ---- page transition: lift the curtain once fonts are in ---- */
  Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 1200); })]).then(function () {
    requestAnimationFrame(function () { document.body.classList.add('is-ready'); });
  });

  /* ---- cursor: translate on rAF, scale/colour via CSS on the inner dot; magnetic buttons ---- */
  var cur = $('.cursor');
  if (cur && fine && !reduce) {
    document.body.classList.add('has-cursor');
    var label = $('span', cur), tx = -100, ty = -100, cx = -100, cy = -100, raf2 = null, mode = '';
    function setMode(m, text) {
      if (m === mode && (!text || text === label.textContent)) return;
      mode = m; cur.className = 'cursor' + (m ? ' is-' + m : '');
      if (text) label.textContent = text;
    }
    document.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      var el = e.target, t = el.closest ? el.closest('[data-cursor]') : null;
      if (t) setMode('label', t.getAttribute('data-cursor'));
      else setMode(el.closest && el.closest('a,button,summary,.row,.indc') ? 'link' : '');
      if (!raf2) raf2 = requestAnimationFrame(tick);
    }, { passive: true });
    document.addEventListener('pointerdown', function () { cur.classList.add('is-down'); });
    document.addEventListener('pointerup', function () { cur.classList.remove('is-down'); });
    document.documentElement.addEventListener('mouseleave', function () { tx = -100; ty = -100; if (!raf2) raf2 = requestAnimationFrame(tick); });
    function tick() {
      cx += (tx - cx) * 0.28; cy += (ty - cy) * 0.28;
      cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      raf2 = (Math.abs(tx - cx) > 0.3 || Math.abs(ty - cy) > 0.3) ? requestAnimationFrame(tick) : null;
    }
    $$('.btn, .ind').forEach(function (b) {
      b.classList.add('magnet');
      var r = null;
      b.addEventListener('pointerenter', function () { r = b.getBoundingClientRect(); });
      b.addEventListener('pointermove', function (e) {
        if (!r) r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.16).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.24).toFixed(1) + 'px)';
      }, { passive: true });
      b.addEventListener('pointerleave', function () { r = null; b.style.transform = ''; });
    });
  }

  /* ---- round prev/next circles for native-scroll reels ---- */
  $$('.circs').forEach(function (bar) {
    var sec = bar.closest('section'), reel = sec && $('.reel', sec); if (!reel) return;
    var prev = $('[data-prev]', bar), next = $('[data-next]', bar);
    function sync() { prev.disabled = reel.scrollLeft <= 2; next.disabled = reel.scrollLeft + reel.clientWidth >= reel.scrollWidth - 2; }
    prev.addEventListener('click', function () { reel.scrollBy({ left: -reel.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' }); });
    next.addEventListener('click', function () { reel.scrollBy({ left: reel.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' }); });
    reel.addEventListener('scroll', sync, { passive: true }); window.addEventListener('resize', sync); sync();
  });

  /* ---- platform picker (mobile comparison) ---- */
  $$('.pick').forEach(function (pk) {
    var tabs = $$('[data-pick]', pk), panels = $$('[data-panel]', pk);
    tabs.forEach(function (t) { t.addEventListener('click', function () {
      tabs.forEach(function (x) { x.setAttribute('aria-selected', x === t ? 'true' : 'false'); });
      panels.forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== t.getAttribute('data-pick'); });
    }); });
  });

  /* ---- chat ---- */
  function setChat(on) {
    document.body.classList.toggle('chat-open', on);
    if (on) setTimeout(function () { var i = $('.kai__input'); i && i.focus(); }, 300);
  }
  $$('[data-chat-open]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); setChat(true); }); });
  $$('[data-chat-close]').forEach(function (b) { b.addEventListener('click', function () { setChat(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setChat(false); });

  /* ---- anchors: eased scroll with a fixed duration (CSS smooth scroll fights the scroll effects) ---- */
  function scrollToY(to) {
    if (reduce) { window.scrollTo(0, to); return; }
    var from = window.scrollY, d = to - from, t0 = performance.now(), dur = clamp(Math.abs(d) * 0.4, 500, 1100);
    (function step(t) {
      var p = clamp((t - t0) / dur, 0, 1), e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      window.scrollTo(0, from + d * e);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (a.hasAttribute('data-chat-open')) return;
      var t = $(a.getAttribute('href')); if (!t) return;
      e.preventDefault();
      scrollToY(docTop(t) - 24);
    });
  });

  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
