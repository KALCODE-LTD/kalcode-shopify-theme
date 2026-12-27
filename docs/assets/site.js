/* KALCODE static site — glue that the Shopify theme layout used to provide */
(function () {
  /* --header-height for the pinned scenes' top offsets */
  function setHeaderHeight() {
    var h = document.querySelector('#header-component');
    if (h) document.documentElement.style.setProperty('--header-height', h.offsetHeight + 'px');
  }
  /* Case-studies section: scroll runway = one screen + the track's horizontal overflow, so the
     scrub runs 1:1 with the wheel and ends exactly when the last card is in view. */
  function sizeTrack() {
    document.querySelectorAll('.hs').forEach(function (hs) {
      var track = hs.querySelector('.hs__track'); if (!track) return;
      var over = Math.max(0, track.scrollWidth - window.innerWidth);
      hs.style.height = (window.innerHeight + over) + 'px';
    });
  }
  /* Marquees: pipe-separated text → spans, duplicated for a seamless loop */
  function buildMarquees() {
    document.querySelectorAll('[data-marquee]').forEach(function (row) {
      if (row.dataset.built) return;
      var items = row.textContent.split('|').map(function (s) { return s.trim(); }).filter(Boolean);
      var html = items.map(function (t) { return '<span>' + t.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>'; }).join('');
      row.innerHTML = html + html;
      row.dataset.built = '1';
    });
  }
  function init() {
    buildMarquees();
    setHeaderHeight();
    sizeTrack();
    var y = document.querySelector('[data-year]'); if (y) y.textContent = new Date().getFullYear();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setHeaderHeight(); sizeTrack(); window.dispatchEvent(new Event('scroll')); });
  }
  window.addEventListener('resize', function () { setHeaderHeight(); sizeTrack(); });
  window.addEventListener('load', function () { setHeaderHeight(); sizeTrack(); });
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
