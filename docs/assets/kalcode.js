/* KALCODE — kalcode.com motion. No dependencies. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---- typing logo: <KALCODE/> ⇄ </> ---- */
  function motionLogo(el) {
    var word = el.getAttribute('data-word') || 'KALCODE';
    var o = $('[data-open]', el), m = $('[data-mid]', el), c = $('[data-close]', el);
    if (!o || !m || !c) return;
    if (reduce) { o.textContent = '<'; m.textContent = word; c.textContent = '/>'; return; }
    var T = { key: 110, jitter: 70, holdFull: 2600, holdShort: 1700, del: 70 };
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    var k = function () { return T.key + Math.random() * T.jitter; };
    (async function loop() {
      for (;;) {
        o.textContent = ''; m.textContent = ''; c.textContent = '';
        o.textContent = '<'; await wait(k());
        for (var i = 1; i <= word.length; i++) { m.textContent = word.slice(0, i); await wait(k()); }
        c.textContent = '/'; await wait(k()); c.textContent = '/>'; await wait(T.holdFull);
        c.textContent = '/'; await wait(T.del); c.textContent = ''; await wait(T.del);
        for (var j = word.length - 1; j >= 0; j--) { m.textContent = word.slice(0, j); await wait(T.del); }
        c.textContent = '/'; await wait(k()); c.textContent = '/>'; await wait(T.holdShort);
        c.textContent = '/'; await wait(T.del); c.textContent = ''; await wait(T.del);
        o.textContent = ''; await wait(T.del * 3);
      }
    })();
  }
  $$('[data-mlogo]').forEach(motionLogo);

  /* ---- word masks ---- */
  $$('[data-words]').forEach(function (el) {
    var html = '', idx = 0;
    el.childNodes.forEach(function (n) {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { html += ' '; return; }
          html += '<span class="mask"><span style="--i:' + (idx++) + '">' + w.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span></span>';
        });
      } else if (n.nodeType === 1) {
        var cls = n.className ? ' ' + n.className : '';
        var inner = '';
        n.textContent.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { inner += ' '; return; }
          inner += '<span class="mask"><span style="--i:' + (idx++) + '">' + w.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span></span>';
        });
        html += '<span class="' + cls.trim() + '">' + inner + '</span>';
      }
    });
    el.innerHTML = html;
  });

  /* ---- read-along paragraphs ---- */
  $$('[data-readalong]').forEach(function (el) {
    el.classList.add('readalong');
    el.innerHTML = el.textContent.trim().split(/\s+/).map(function (w) { return '<span>' + w + '</span>'; }).join(' ');
  });

  /* ---- reveal on enter ---- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
  $$('[data-in], .panel').forEach(function (el) { io.observe(el); });

  /* ---- scroll: bar hides when reading down; read-along; nav current ---- */
  var bar = $('.bar'), lastY = window.scrollY, navs = $$('.nav[href^="#"]');
  var sections = navs.map(function (a) { return $(a.getAttribute('href')); });
  var ra = $$('.readalong');
  function onScroll() {
    var y = window.scrollY;
    if (bar) {
      if (y > lastY + 4 && y > 160) bar.classList.add('is-away');
      else if (y < lastY - 4 || y < 160) bar.classList.remove('is-away');
    }
    lastY = y;
    // read-along: words brighten as the paragraph passes the lower third
    ra.forEach(function (p) {
      var r = p.getBoundingClientRect(), vh = window.innerHeight;
      var t = (vh * 0.85 - r.top) / (r.height + vh * 0.35);
      var words = p.children, n = Math.round(Math.max(0, Math.min(1, t)) * words.length);
      for (var i = 0; i < words.length; i++) words[i].classList.toggle('is-read', i < n);
    });
    // current section
    var cur = -1;
    sections.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= window.innerHeight * 0.4) cur = i; });
    navs.forEach(function (a, i) { if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---- rotating industry words ---- */
  $$('[data-rotate]').forEach(function (el) {
    var words = $$('span', el); if (words.length < 2) return;
    var i = 0; words[0].classList.add('is-now');
    if (reduce) return;
    setInterval(function () {
      words[i].classList.remove('is-now'); words[i].classList.add('is-gone');
      var prev = i; i = (i + 1) % words.length;
      words[i].classList.remove('is-gone'); words[i].classList.add('is-now');
      setTimeout(function () { words[prev].classList.remove('is-gone'); }, 700);
    }, 2200);
  });

  /* ---- count up ---- */
  $$('[data-count]').forEach(function (el) {
    var to = parseFloat(el.getAttribute('data-count')), dec = (el.getAttribute('data-dec') || 0) | 0, suf = el.getAttribute('data-suffix') || '';
    var done = false;
    var o = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting || done) return; done = true; o.disconnect();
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

  /* ---- loop bands: content written twice, slides by half ---- */
  $$('[data-loop]').forEach(function (el) {
    el.innerHTML += el.innerHTML;
  });

  /* ---- drag reel ---- */
  $$('.reel').forEach(function (reel) {
    var track = $('.reel__track', reel), x = 0, startX = 0, startT = 0, drag = false, max = 0, vel = 0, lastX = 0, raf;
    function bound() { max = Math.max(0, track.scrollWidth - reel.clientWidth); }
    function set(v) { x = Math.max(-max, Math.min(0, v)); track.style.transform = 'translate3d(' + x + 'px,0,0)'; }
    bound(); window.addEventListener('resize', bound);
    track.addEventListener('pointerdown', function (e) { drag = true; startX = e.clientX; startT = x; vel = 0; lastX = e.clientX; track.setPointerCapture(e.pointerId); cancelAnimationFrame(raf); track.style.transition = 'none'; });
    track.addEventListener('pointermove', function (e) { if (!drag) return; vel = e.clientX - lastX; lastX = e.clientX; set(startT + (e.clientX - startX)); });
    function up() {
      if (!drag) return; drag = false;
      var v = vel * 1.2;
      (function inertia() { if (Math.abs(v) < 0.3) return; set(x + v); v *= 0.93; raf = requestAnimationFrame(inertia); })();
    }
    track.addEventListener('pointerup', up); track.addEventListener('pointercancel', up);
    track.addEventListener('click', function (e) { if (Math.abs(lastX - startX) > 6) e.preventDefault(); }, true);
    // scroll parallax: the reel drifts left slightly as it enters
    if (!reduce) window.addEventListener('scroll', function () {
      if (drag) return;
      var r = reel.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      var p = 1 - r.top / window.innerHeight; // 0 at bottom edge → 1 at top
      set(-p * Math.min(260, max));
    }, { passive: true });
  });

  /* ---- photo drift: a slow vertical parallax inside its frame ---- */
  var drifts = $$('[data-drift]');
  if (drifts.length && !reduce) {
    var drift = function () {
      var vh = window.innerHeight;
      drifts.forEach(function (img) {
        var r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var p = (r.top + r.height / 2 - vh / 2) / vh; // -0.5..0.5 across the viewport
        img.style.setProperty('--dy', (p * -6).toFixed(2) + '%');
      });
    };
    window.addEventListener('scroll', drift, { passive: true }); drift();
  }

  /* ---- footer wordmark: measured to fill the viewport edge to edge ---- */
  $$('[data-fit]').forEach(function (el) {
    function fit() {
      el.style.fontSize = '100px';
      var rg = document.createRange(); rg.selectNodeContents(el);
      var w = rg.getBoundingClientRect().width || el.scrollWidth, target = window.innerWidth - 8;
      el.style.fontSize = (100 * target / w) + 'px';
      el.classList.add('is-fit');
    }
    document.fonts.ready.then(fit); window.addEventListener('resize', fit); fit();
  });

  /* ---- industries: horizontal travel driven by vertical scroll ---- */
  $$('[data-hscroll]').forEach(function (track) {
    if (reduce) return;
    var pin = track.closest('.inds-pin'), stage = track.closest('.inds-stage'), bar = $('.inds-bar i', pin), cards = $$('.indc', track), max = 0;
    function size() {
      max = Math.max(0, track.scrollWidth - stage.clientWidth);
      pin.style.height = (max + window.innerHeight) + 'px';
      update();
    }
    function update() {
      var r = pin.getBoundingClientRect();
      var p = Math.max(0, Math.min(1, -r.top / (pin.offsetHeight - window.innerHeight || 1)));
      track.style.transform = 'translate3d(' + (-p * max) + 'px,0,0)';
      if (bar) bar.style.setProperty('--p', p.toFixed(3));
      var cx = window.innerWidth / 2;
      cards.forEach(function (c) {
        var b = c.getBoundingClientRect(), d = Math.abs((b.left + b.width / 2) - cx) / window.innerWidth;
        c.style.setProperty('--s', (1 - Math.min(0.08, d * 0.14)).toFixed(3));
      });
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', size);
    document.fonts.ready.then(size); size();
  });

  /* ---- page transition: lift the curtain once fonts are in ---- */
  Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 1200); })]).then(function () {
    requestAnimationFrame(function () { document.body.classList.add('is-ready'); });
  });

  /* ---- scroll progress line + generic parallax ---- */
  var prog = $('.progress i'), pxs = $$('[data-parallax]');
  function onScroll2() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (prog) prog.style.setProperty('--p', (max > 0 ? window.scrollY / max : 0).toFixed(4));
    if (!reduce) pxs.forEach(function (el) {
      var r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
      var f = parseFloat(el.getAttribute('data-parallax')) || 0;
      el.style.transform = 'translate3d(0,' + (window.scrollY * f).toFixed(1) + 'px,0)';
    });
  }
  window.addEventListener('scroll', onScroll2, { passive: true }); onScroll2();

  /* ---- media showcase: progress picks the screen ---- */
  $$('.show').forEach(function (show) {
    if (reduce) return;
    var imgs = $$('.show__screen img', show), steps = $$('.show__steps li', show), dots = $$('.show__dots i', show), cur = -1;
    function upd() {
      var r = show.getBoundingClientRect(), span = show.offsetHeight - window.innerHeight;
      var p = Math.max(0, Math.min(0.999, -r.top / (span || 1)));
      var i = Math.floor(p * imgs.length);
      if (i === cur) return; cur = i;
      imgs.forEach(function (im, k) { im.classList.toggle('is-now', k === i); im.classList.toggle('is-past', k < i); });
      steps.forEach(function (li, k) { li.classList.toggle('is-now', k === i); });
      dots.forEach(function (d, k) { d.classList.toggle('is-now', k === i); });
    }
    window.addEventListener('scroll', upd, { passive: true }); upd();
  });

  /* ---- cursor: a dot that follows, grows over links, labels drag areas; magnetic buttons ---- */
  var cur = $('.cursor');
  if (cur && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
    document.body.classList.add('has-cursor');
    var label = $('span', cur), tx = -100, ty = -100, cx = -100, cy = -100, raf2;
    document.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      var t = e.target.closest ? e.target.closest('[data-cursor]') : null;
      var l = e.target.closest ? e.target.closest('a,button,summary,.row,.indc') : null;
      cur.classList.toggle('is-label', !!t); cur.classList.toggle('is-link', !t && !!l);
      if (t) label.textContent = t.getAttribute('data-cursor');
      if (!raf2) raf2 = requestAnimationFrame(tick);
    });
    document.addEventListener('pointerdown', function () { cur.classList.add('is-down'); });
    document.addEventListener('pointerup', function () { cur.classList.remove('is-down'); });
    document.addEventListener('mouseleave', function () { tx = -100; ty = -100; });
    function tick() {
      cx += (tx - cx) * 0.22; cy += (ty - cy) * 0.22;
      cur.style.setProperty('--x', cx.toFixed(1) + 'px'); cur.style.setProperty('--y', cy.toFixed(1) + 'px');
      raf2 = (Math.abs(tx - cx) > 0.2 || Math.abs(ty - cy) > 0.2) ? requestAnimationFrame(tick) : null;
    }
    $$('.btn, .ind').forEach(function (b) {
      b.classList.add('magnet');
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.28).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  /* ---- chat ---- */
  function setChat(on) {
    document.body.classList.toggle('chat-open', on);
    if (on) setTimeout(function () { var i = $('.kai__input'); i && i.focus(); }, 300);
  }
  $$('[data-chat-open]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); setChat(true); }); });
  $$('[data-chat-close]').forEach(function (b) { b.addEventListener('click', function () { setChat(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setChat(false); });

  /* ---- anchors ---- */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (a.hasAttribute('data-chat-open')) return;
      var t = $(a.getAttribute('href')); if (!t) return;
      e.preventDefault();
      window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 24, behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
