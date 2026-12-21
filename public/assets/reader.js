/* Newspaper reader: zoom buttons, the "Page 3 of 24" counter, and getting the next pages ready early. */
(function () {
  'use strict';

  var main = document.getElementById('rd-main');
  var pages = document.querySelectorAll('.rd-page');
  if (!main || !pages.length) return;

  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  /* ---------- Zoom ---------- */

  var LEVELS = [1, 1.35, 1.75, 2.25];
  var level = 0;
  try { level = Math.max(0, Math.min(LEVELS.length - 1, parseInt(localStorage.getItem('pt-reader-zoom') || '0', 10) || 0)); } catch (e) {}
  var label = document.getElementById('rd-zoom-level');
  var minus = document.querySelector('[data-zoom="-1"]');
  var plus = document.querySelector('[data-zoom="1"]');

  function applyZoom(keepPlace) {
    // Remember which part of the page you were looking at, so zooming doesn't lose your place.
    var anchor = keepPlace ? (window.scrollY + window.innerHeight / 2) / document.documentElement.scrollHeight : 0;
    main.style.setProperty('--zoom', LEVELS[level]);
    main.classList.toggle('is-zoomed', level > 0);

    if (label) label.textContent = Math.round(LEVELS[level] * 100) + '%';
    if (minus) minus.disabled = level === 0;
    if (plus) plus.disabled = level === LEVELS.length - 1;
    if (keepPlace) {
      window.scrollTo(0, anchor * document.documentElement.scrollHeight - window.innerHeight / 2);
      main.scrollLeft = (main.scrollWidth - main.clientWidth) / 2;
    }
    try { localStorage.setItem('pt-reader-zoom', String(level)); } catch (e) {}
  }
  each(document.querySelectorAll('[data-zoom]'), function (b) {
    b.addEventListener('click', function () {
      level = Math.max(0, Math.min(LEVELS.length - 1, level + parseInt(b.getAttribute('data-zoom'), 10)));
      applyZoom(true);
    });
  });
  applyZoom(false);

  /* ---------- Page counter and preparing the next pages ---------- */

  var current = document.getElementById('rd-current');
  if ('IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var n = parseInt(entry.target.getAttribute('data-page'), 10);
        if (current) current.textContent = n;
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    each(pages, function (p) { seen.observe(p); });
  }
})();