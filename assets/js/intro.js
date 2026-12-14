/* SITEORA — intro: confusion, alignment, then the eye opens on the site.
   Roughly 3.4s, skippable at any moment, never shown twice in a session. */
(function () {
  'use strict';
  var intro = document.getElementById('intro');
  if (!intro) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var KEY = 'siteora:intro';
  var timers = [];

  function clearAll() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function finish() {
    clearAll();
    intro.dataset.state = 'done';
    intro.setAttribute('aria-hidden', 'true');
    document.documentElement.style.overflow = '';
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
    window.__siteoraIntroDone = true;
    setTimeout(function () {
      if (intro && intro.parentNode) intro.parentNode.removeChild(intro);
    }, 800);
  }

  var seen = false;
  try { seen = sessionStorage.getItem(KEY) === '1'; } catch (e) {}
  if (seen || reduce.matches) {
    if (intro.parentNode) intro.parentNode.removeChild(intro);
    window.__siteoraIntroDone = true;
    return;
  }

  document.documentElement.style.overflow = 'hidden';
  var step = function (n, at) { timers.push(setTimeout(function () { intro.dataset.step = String(n); }, at)); };
  timers.push(setTimeout(function () { intro.dataset.step = '1'; }, 120));
  step(2, 980);
  step(3, 1780);
  step(4, 2480);
  timers.push(setTimeout(finish, 3500));

  var skip = intro.querySelector('.intro__skip');
  if (skip) skip.addEventListener('click', finish);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') finish();
  });
})();
