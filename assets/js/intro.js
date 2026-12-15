/* SITEORA — entrance. Plays once per browser session on the home page.
   Skippable at any moment; never blocks interaction; nothing fakes progress. */
(function () {
  var KEY = 'siteora:intro';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var root = document.documentElement;

  function finish(store) {
    var el = document.getElementById('intro');
    root.classList.remove('intro-pending');
    if (store) { try { sessionStorage.setItem(KEY, '1'); } catch (e) {} }
    if (!el) return;
    el.classList.add('is-out');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 700);
  }

  if (reduce.matches) { finish(false); return; }

  try { if (sessionStorage.getItem(KEY)) { finish(false); return; } } catch (e) {}

  var EN = document.documentElement.lang === 'en';
  var CHIPS = EN ? [
    ['idea', -30, -26, -34, -30], ['Brand', -14, -34, -8, -36], ['identity', 4, -32, 2, -34],
    ['Vision', 22, -28, 26, -30], ['logo?', 34, -12, 36, -12], ['no idea where to start', 0, -14, 0, -18],
    ['too many colours', -36, -6, -38, -6], ['an ad?', 36, 2, 38, 2], ['Ideas', -26, 8, -30, 10],
    ['Colors', 12, 12, 14, 14], ['a website', -34, 20, -36, 22], ['Mood', 30, 18, 32, 20],
    ['reference', -12, 26, -14, 28], ['something different', 8, 28, 10, 30], ['Style?', 26, 32, 28, 34],
    ['when?', -22, 34, -24, 36]
  ] : [
    ['فكرة', -30, -26, -34, -30], ['Brand', -14, -34, -8, -36], ['هوية', 4, -32, 2, -34],
    ['Vision', 22, -28, 26, -30], ['لوجو؟', 34, -12, 36, -12], ['مش عارف أبدأ منين', 0, -14, 0, -18],
    ['ألوان كتير', -36, -6, -38, -6], ['إعلان؟', 36, 2, 38, 2], ['Ideas', -26, 8, -30, 10],
    ['Colors', 12, 12, 14, 14], ['موقع', -34, 20, -36, 22], ['Mood', 30, 18, 32, 20],
    ['ريفرنس', -12, 26, -14, 28], ['حاجة مختلفة', 8, 28, 10, 30], ['Style?', 26, 32, 28, 34],
    ['إمتى؟', -22, 34, -24, 36]
  ];

  var intro = document.createElement('div');
  intro.className = 'intro';
  intro.id = 'intro';
  intro.setAttribute('aria-hidden', 'true');
  intro.dataset.phase = '1';

  var chips = document.createElement('div');
  chips.className = 'intro__chips';
  CHIPS.forEach(function (c) {
    var s = document.createElement('span');
    s.className = 'intro__chip';
    s.style.setProperty('--x1', c[1] + 'vw');
    s.style.setProperty('--y1', c[2] + 'vh');
    s.style.setProperty('--x2', c[3] + 'vw');
    s.style.setProperty('--y2', c[4] + 'vh');
    s.textContent = c[0];
    chips.appendChild(s);
  });

  var stage = document.createElement('div');
  stage.className = 'intro__stage';

  var l1 = document.createElement('p');
  l1.className = 'intro__line';
  l1.textContent = EN ? 'Your ideas a mess?' : 'أفكارك متلخبطة؟';

  var l2 = document.createElement('p');
  l2.className = 'intro__line';
  l2.textContent = EN ? "Let's sort them out together." : 'يلا نرتبها سوا.';

  var mark = document.createElement('div');
  mark.className = 'intro__mark';
  'SITEORA'.split('').forEach(function (ch, i) {
    var sp = document.createElement('span');
    sp.textContent = ch;
    sp.style.setProperty('--i', i);
    mark.appendChild(sp);
  });

  var l3 = document.createElement('p');
  l3.className = 'intro__line';
  l3.innerHTML = EN ? 'Your idea… <em>is now a vision.</em>' : 'فكرتك… <em>بقت رؤية.</em>';

  stage.appendChild(l1); stage.appendChild(l2); stage.appendChild(mark); stage.appendChild(l3);

  var skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'intro__skip';
  skip.id = 'introSkip';
  skip.innerHTML = EN ? 'Skip' : 'تخطى <span class="en">SKIP</span>';

  intro.appendChild(chips);
  intro.appendChild(stage);
  intro.appendChild(skip);
  document.body.appendChild(intro);

  skip.addEventListener('click', function () { finish(true); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') finish(true); });

  var t = [];
  function at(ms, fn) { t.push(setTimeout(fn, ms)); }

  requestAnimationFrame(function () {
    [].forEach.call(chips.children, function (c, i) {
      setTimeout(function () { c.classList.add('is-in'); }, i * 26);
    });
    l1.classList.add('is-on');
  });

  at(950, function () {
    l1.classList.remove('is-on');
    l2.classList.add('is-on');
    intro.dataset.phase = '2';
  });
  at(1850, function () {
    l2.classList.remove('is-on');
    intro.dataset.phase = '3';
    mark.classList.add('is-on');
  });
  at(2750, function () {
    mark.classList.remove('is-on');
    l3.classList.add('is-on');
  });
  at(3600, function () { finish(true); });
})();
