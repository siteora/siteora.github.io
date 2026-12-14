/* SITEORA — motion system.
   Every movement is tied to the story: the pointer moves the eye,
   the scroll resolves it from wide-open confusion to focus. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  /* ---------- nav ---------- */
  var nav = document.querySelector('.nav');
  function onScrollNav() {
    if (!nav) return;
    nav.dataset.stuck = window.scrollY > 8 ? 'true' : 'false';
  }
  onScrollNav();

  /* ---------- mobile sheet ---------- */
  var sheet = document.querySelector('.sheet');
  var openBtn = document.querySelector('[data-menu-open]');
  var closeBtn = document.querySelector('[data-menu-close]');
  function setSheet(open) {
    if (!sheet) return;
    sheet.dataset.open = open ? 'true' : 'false';
    sheet.setAttribute('aria-hidden', open ? 'false' : 'true');
    document.body.style.overflow = open ? 'hidden' : '';
    if (open && closeBtn) closeBtn.focus();
    if (!open && openBtn) openBtn.focus();
  }
  if (openBtn) openBtn.addEventListener('click', function () { setSheet(true); });
  if (closeBtn) closeBtn.addEventListener('click', function () { setSheet(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && sheet && sheet.dataset.open === 'true') setSheet(false);
  });

  /* ---------- eye background: ticks ---------- */
  var iris = document.getElementById('eyeIris');
  var tickGroup = document.querySelector('.eye-ticks');
  if (tickGroup) {
    var svgNS = 'http://www.w3.org/2000/svg';
    for (var t = 0; t < 60; t++) {
      var ln = document.createElementNS(svgNS, 'line');
      ln.setAttribute('x1', '0'); ln.setAttribute('y1', '-150');
      ln.setAttribute('x2', '0'); ln.setAttribute('y2', t % 5 === 0 ? -134 : -143);
      ln.setAttribute('transform', 'rotate(' + t * 6 + ')');
      ln.setAttribute('stroke-opacity', t % 5 === 0 ? '.38' : '.16');
      tickGroup.appendChild(ln);
    }
  }

  /* ---------- pointer + scroll engine ---------- */
  var px = 0, py = 0;          // normalised -0.5..0.5
  var tx = 0, ty = 0;          // eased eye offset
  var lx = 0, ly = 0;          // eased pupil offset
  var sy = 0;                  // scroll progress 0..1
  var idleAt = -1e9;
  var rafId = 0, lastScroll = window.scrollY;

  function onPointer(e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    px = e.clientX / window.innerWidth - 0.5;
    py = e.clientY / window.innerHeight - 0.5;
    idleAt = performance.now();
  }

  function frame(now) {
    var idle = now - idleAt > 2600;
    var gx = idle ? Math.sin(now / 3200) * 0.34 : px;
    var gy = idle ? Math.sin(now / 4700) * 0.12 : py;
    tx += (gx - tx) * 0.045;
    ty += (gy - ty) * 0.045;
    lx += (gx * 2 - lx) * 0.07;
    ly += (gy * 2 - ly) * 0.07;
    if (iris) {
      iris.setAttribute('transform', 'translate(' + (tx * 92).toFixed(2) + ' ' + (ty * 56).toFixed(2) + ')');
      var pupil = document.getElementById('eyePupil');
      if (pupil) pupil.setAttribute('transform', 'translate(' + (lx * 26).toFixed(2) + ' ' + (ly * 18).toFixed(2) + ')');
    }
    root.style.setProperty('--px', tx.toFixed(4));
    root.style.setProperty('--py', ty.toFixed(4));
    rafId = requestAnimationFrame(frame);
  }

  /* ---------- progress of an element through the viewport ---------- */
  function progressOf(el) {
    var r = el.getBoundingClientRect();
    var vh = window.innerHeight;
    var span = r.height + vh * 0.55;
    return clamp((vh * 0.92 - r.top) / span, 0, 1);
  }

  var progressEls = [].slice.call(document.querySelectorAll('[data-progress]'));
  var steps = [].slice.call(document.querySelectorAll('.step, .tl__item'));
  var meterItems = [].slice.call(document.querySelectorAll('.meter__item'));

  function onFrameProgress() {
    progressEls.forEach(function (el) {
      el.style.setProperty('--p', progressOf(el).toFixed(4));
    });
    if (steps.length) {
      var vh = window.innerHeight;
      steps.forEach(function (s) {
        var r = s.getBoundingClientRect();
        s.dataset.on = r.top < vh * 0.72 ? 'true' : 'false';
      });
    }
    if (meterItems.length) {
      var best = null, bestD = 1e9;
      meterItems.forEach(function (m) {
        var target = document.getElementById(m.getAttribute('data-target'));
        if (!target) return;
        var d = Math.abs(target.getBoundingClientRect().top - window.innerHeight * 0.45);
        if (d < bestD) { bestD = d; best = m; }
      });
      meterItems.forEach(function (m) { m.dataset.on = m === best ? 'true' : 'false'; });
    }
    root.style.setProperty('--sy', (window.scrollY / Math.max(1, document.body.scrollHeight - window.innerHeight)).toFixed(4));
  }

  var bg = document.querySelector('.bg');
  var meter = document.querySelector('.meter');

  function loop() {
    onScrollNav();
    if (bg) bg.classList.toggle('bg--quiet', window.scrollY > window.innerHeight * 0.55);
    if (meter) meter.dataset.hidden = window.scrollY < window.innerHeight * 0.5 ? 'true' : 'false';
    onFrameProgress();
    drawTangle();
    requestAnimationFrame(loop);
  }

  /* ---------- act 01: the tangle that untangles ---------- */
  var canvas = document.querySelector('.tangle');
  var tangleP = 0;
  var lines = null;

  function seedLines() {
    lines = [];
    var count = 11;
    var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })(20260302);
    for (var i = 0; i < count; i++) {
      var chaos = [];
      for (var k = 0; k < 4; k++) chaos.push({ x: rnd(), y: rnd() });
      lines.push({ chaos: chaos, y: (i + 0.5) / count, delay: rnd() * 0.25 });
    }
  }

  function drawTangle() {
    if (!canvas) return;
    var host = canvas.parentElement;
    if (host.getBoundingClientRect().top > window.innerHeight || host.getBoundingClientRect().bottom < 0) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!lines) seedLines();
    var p = clamp((window.innerHeight * 0.95 - host.getBoundingClientRect().top) / (host.getBoundingClientRect().height + window.innerHeight * 0.5), 0, 1);
    tangleP = p;
    var style = getComputedStyle(root);
    var ink = style.getPropertyValue('--ink').trim() || '#101A35';
    var violet = style.getPropertyValue('--violet').trim() || '#7652D6';
    var mx = (px + 0.5) * w, my = (py + 0.5) * h;

    lines.forEach(function (L, i) {
      var q = clamp((p - L.delay) / (1 - L.delay), 0, 1);
      q = q * q * (3 - 2 * q);
      var y0 = h * L.y;
      var c = L.chaos;
      var cx1 = (c[0].x * 1.1 - 0.05) * w, cy1 = (c[0].y * 2 - 1) * h * 0.9;
      var cx2 = (c[1].x * 1.1 - 0.05) * w, cy2 = (c[1].y * 2 - 1) * h * 0.9;
      var ax = 0, ay = y0, bx = w, by = y0;
      var ox1 = ax + (cx1 - ax) * (1 - q), oy1 = ay + (cy1 - ay) * (1 - q);
      var ox2 = bx + (cx2 - bx) * (1 - q), oy2 = by + (cy2 - by) * (1 - q);
      // pointer pulls the nearest part of the still-tangled lines
      var pull = (1 - q) * 0.06;
      ox1 += (mx - ox1) * pull; oy1 += (my - oy1) * pull;
      ox2 += (mx - ox2) * pull; oy2 += (my - oy2) * pull;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.bezierCurveTo(ox1, oy1, ox2, oy2, bx, by);
      ctx.lineWidth = i % 4 === 0 ? 1.6 : 1;
      ctx.strokeStyle = i % 4 === 0 ? violet : ink;
      ctx.globalAlpha = 0.18 + 0.42 * q + (i % 4 === 0 ? 0.12 : 0);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }

  /* ---------- work filters ---------- */
  var filters = [].slice.call(document.querySelectorAll('.filter'));
  var plates = [].slice.call(document.querySelectorAll('.plate'));
  filters.forEach(function (f) {
    f.addEventListener('click', function () {
      var cat = f.getAttribute('data-cat');
      filters.forEach(function (o) { o.setAttribute('aria-pressed', o === f ? 'true' : 'false'); });
      plates.forEach(function (pl) {
        var show = cat === 'all' || pl.getAttribute('data-cat') === cat;
        pl.style.display = show ? '' : 'none';
      });
    });
  });

  /* ---------- brief builder ---------- */
  var form = document.getElementById('briefForm');
  var out = document.getElementById('briefOut');
  var waLink = document.getElementById('briefSend');
  var WA = '201032878198';

  function briefText() {
    if (!form) return '';
    var g = function (n) { var el = form.elements[n]; return el && el.value ? el.value.trim() : ''; };
    var parts = ['أهلاً SITEORA 👋', 'ده بريف مشروعي:'];
    var who = [g('name') && 'الاسم: ' + g('name'), g('brand') && 'البراند: ' + g('brand'), g('links') && 'لينك: ' + g('links')].filter(Boolean);
    if (who.length) parts.push('— مين أنا —', who.join('\n'));
    var idea = [g('what') && 'عايز أعمل: ' + g('what'), g('about') && 'عن النشاط: ' + g('about'), g('goal') && 'الهدف: ' + g('goal')].filter(Boolean);
    if (idea.length) parts.push('— الفكرة —', idea.join('\n'));
    var feel = [g('colors') && 'ألوان مفضلة: ' + g('colors'), g('mood') && 'المود: ' + g('mood'), g('refs') && 'ريفرنسات: ' + g('refs'), g('avoid') && 'حاجات مش عايزها: ' + g('avoid')].filter(Boolean);
    if (feel.length) parts.push('— الإحساس —', feel.join('\n'));
    return parts.join('\n');
  }

  function updateBrief() {
    if (!form || !out) return;
    var txt = briefText();
    out.textContent = txt;
    if (waLink) waLink.setAttribute('href', 'https://wa.me/' + WA + '?text=' + encodeURIComponent(txt));
  }
  if (form) {
    form.addEventListener('input', updateBrief);
    updateBrief();
  }

  /* ---------- start ---------- */
  if (!reduce.matches) {
    window.addEventListener('pointermove', onPointer, { passive: true });
    rafId = requestAnimationFrame(frame);
    requestAnimationFrame(loop);
  } else {
    onFrameProgress();
    window.addEventListener('scroll', onFrameProgress, { passive: true });
  }
  window.addEventListener('scroll', onScrollNav, { passive: true });
  window.addEventListener('resize', onFrameProgress, { passive: true });
})();
