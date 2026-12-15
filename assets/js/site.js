/* SITEORA — motion system. No dependencies. */
(function () {
  var doc = document;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var root = doc.documentElement;
  var EN = root.lang === 'en';

  /* ---------- header ---------- */
  var hdr = doc.getElementById('hdr');
  var darkHero = doc.body.dataset.hero === 'dark';
  var overDark = false;
  function hdrState() {
    if (!hdr) return;
    var atTop = scrollY <= 8;
    var solid = !overDark && (!darkHero || !atTop);
    hdr.classList.toggle('is-solid', solid && !overDark);
    hdr.classList.toggle('is-over-dark', overDark && !atTop);
  }
  hdrState();
  addEventListener('scroll', hdrState, { passive: true });

  /* the header turns dark over any dark section, so there is no light seam */
  var darkZones = [].slice.call(doc.querySelectorAll('.hero, .work, .close, .cs-hero, .ftr'));
  if (hdr && darkZones.length && 'IntersectionObserver' in window) {
    var stripIO = null, seen = [];
    function watchDark() {
      if (stripIO) stripIO.disconnect();
      var h = hdr.offsetHeight || 72;
      var bottom = Math.max(0, innerHeight - h - 2);
      seen = [];
      stripIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var i = seen.indexOf(en.target);
          if (en.isIntersecting && i < 0) seen.push(en.target);
          else if (!en.isIntersecting && i >= 0) seen.splice(i, 1);
        });
        overDark = seen.length > 0;
        hdrState();
      }, { rootMargin: '-' + (h - 1) + 'px 0px -' + bottom + 'px 0px' });
      darkZones.forEach(function (z) { stripIO.observe(z); });
    }
    watchDark();
    addEventListener('resize', watchDark);
  }

  /* ---------- mobile menu ---------- */
  var burger = doc.getElementById('burger');
  var menu = doc.getElementById('menu');
  function setMenu(open) {
    if (!menu || !burger) return;
    menu.dataset.open = open ? 'true' : 'false';
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    doc.body.style.overflow = open ? 'hidden' : '';
  }
  if (burger) burger.addEventListener('click', function () { setMenu(menu.dataset.open !== 'true'); });
  if (menu) menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- reveal on scroll ---------- */
  var small = matchMedia('(max-width:760px)').matches;
  var targets = [].slice.call(doc.querySelectorAll('[data-reveal]'));
  if (reduce.matches || !('IntersectionObserver' in window)) {
    targets.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, small
      ? { rootMargin: '0px 0px -6% 0px', threshold: 0.08 }
      : { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* ---------- eye: iris follows the pointer ---------- */
  var eye = doc.getElementById('eye');
  var iris = doc.getElementById('eyeIris');
  if (eye && iris && !reduce.matches) {
    var ex = 0, ey = 0, cx = 0, cy = 0, raf = 0;
    function loop() {
      cx += (ex - cx) * 0.12;
      cy += (ey - cy) * 0.12;
      iris.style.transform = 'translate(' + (cx * 26).toFixed(2) + 'px,' + (cy * 18).toFixed(2) + 'px)';
      if (Math.abs(ex - cx) > 0.001 || Math.abs(ey - cy) > 0.001) raf = requestAnimationFrame(loop);
      else raf = 0;
    }
    addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var r = eye.getBoundingClientRect();
      ex = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (innerWidth / 2)));
      ey = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (innerHeight / 2)));
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
  }

  /* ---------- eye reacts as the hero leaves (IO, no scroll handler) ---------- */
  var heroEl = doc.querySelector('.hero');
  if (eye && heroEl && 'IntersectionObserver' in window && !reduce.matches) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        eye.classList.toggle('is-scrolled', en.intersectionRatio < 0.45);
      });
    }, { threshold: [0, 0.45, 0.8] }).observe(heroEl);
  }

  /* ---------- work: pinned horizontal carousel (RTL: content moves right) ---------- */
  var pin = doc.getElementById('workPin');
  var track = doc.getElementById('workTrack');
  if (pin && track) {
    var plates = [].slice.call(track.children);
    var now = doc.getElementById('workNow');
    var bar = doc.getElementById('workBar');
    var ar = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    var arabic = function (n) { return String(n).split('').map(function (d) { return ar[+d]; }).join(''); };
    var travel = 0, pinTopAbs = 0, lastIdx = -1, ticking = false;

    var phone = matchMedia('(max-width:760px)');
    function stripProgress() {
      var max = track.scrollWidth - track.clientWidth;
      if (max <= 0) return 0;
      return Math.min(1, Math.max(0, Math.abs(track.scrollLeft) / max));
    }
    function paint(p) {
      if (bar) bar.style.width = (p * 100).toFixed(1) + '%';
      var idx = Math.round(p * (plates.length - 1));
      if (idx !== lastIdx) {
        lastIdx = idx;
        plates.forEach(function (pl, i) { pl.classList.toggle('is-on', i === idx); });
        if (now) now.textContent = ('0' + (idx + 1)).slice(-2);
      }
    }
    function measure() {
      if (phone.matches || reduce.matches) {
        pin.style.height = 'auto';
        track.style.transform = '';
        paint(phone.matches ? stripProgress() : 0);
        return;
      }
      travel = Math.max(0, track.scrollWidth - innerWidth);
      pinTopAbs = pin.getBoundingClientRect().top + scrollY;
      pin.style.height = (innerHeight + travel * 1.05) + 'px';
      update();
    }
    function update() {
      ticking = false;
      if (reduce.matches) return;
      if (phone.matches) { paint(stripProgress()); return; }
      var h = pin.offsetHeight - innerHeight;
      var p = h > 0 ? Math.min(1, Math.max(0, (scrollY - pinTopAbs) / h)) : 0;
      track.style.transform = 'translate3d(' + (p * travel).toFixed(1) + 'px,0,0)';
      paint(p);
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', measure);
    addEventListener('load', measure);
    track.addEventListener('scroll', function () {
      if (!phone.matches || ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }, { passive: true });
    if (phone.addEventListener) phone.addEventListener('change', measure);
    else if (phone.addListener) phone.addListener(measure);
    measure();
  }

  /* ---------- process: scroll-linked active step ---------- */
  var steps = [].slice.call(doc.querySelectorAll('.step'));
  if (steps.length) {
    var procNum = doc.getElementById('procNum');
    var procNow = doc.getElementById('procNow');
    var ar2 = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    var arabic2 = function (n) { return String(n).split('').map(function (d) { return ar2[+d]; }).join(''); };
    function activate(i) {
      steps.forEach(function (s, k) {
        s.classList.toggle('is-active', k === i);
        var b = s.querySelector('.step__h');
        if (b) b.setAttribute('aria-expanded', k === i ? 'true' : 'false');
      });
      if (procNum) procNum.textContent = EN ? String(i + 1) : arabic2(i + 1);
      var segs = doc.querySelectorAll('#procSegs i');
      segs.forEach(function (sg, k) { sg.classList.toggle('on', k <= i); });
      if (procNow) procNow.textContent = steps[i].querySelector('.step__t').textContent;
    }
    steps.forEach(function (s, i) {
      s.querySelector('.step__h').addEventListener('click', function () { activate(i); });
    });
    if ('IntersectionObserver' in window && !reduce.matches) {
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) activate(steps.indexOf(en.target));
        });
      }, { rootMargin: '-46% 0px -46% 0px' });
      steps.forEach(function (s) { spy.observe(s); });
    }
  }


  /* ---------- work filters ---------- */
  var fbar = doc.getElementById('filters');
  if (fbar) {
    var cards = [].slice.call(doc.querySelectorAll('#wgrid .wcard'));
    fbar.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-f]');
      if (!b) return;
      var f = b.dataset.f;
      fbar.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      cards.forEach(function (c) {
        var show = f === 'all' || c.dataset.cat === f;
        c.style.display = show ? '' : 'none';
      });
    });
  }

  /* ---------- brief builder ---------- */
  var form = doc.getElementById('briefForm');
  if (form) {
    var out = doc.getElementById('briefOut');
    var waA = doc.getElementById('waA');
    var waB = doc.getElementById('waB');
    var LABELS = EN ? [
      ['name', 'Name'], ['brand', 'Brand / business'], ['link', 'Link'],
      ['need', 'I want to make'], ['goal', 'Goal'], ['mood', 'Mood / style'],
      ['colors', 'Colours'], ['refs', 'References'], ['no', "Don't want"],
      ['story', 'The story of the business']
    ] : [
      ['name', 'الاسم'], ['brand', 'البراند / النشاط'], ['link', 'لينك'],
      ['need', 'عايز أعمل'], ['goal', 'الهدف'], ['mood', 'المود'],
      ['colors', 'ألوان'], ['refs', 'ريفرنسات'], ['no', 'مش عايز'],
      ['story', 'حكاية النشاط']
    ];
    var HEAD = EN ? 'Brief from the SITEORA site' : 'بريف من موقع SITEORA';
    var NUM_A = '201032878198', NUM_B = '201066357646';
    function build() {
      var lines = [HEAD, ''];
      LABELS.forEach(function (pair) {
        var el = form.elements[pair[0]];
        var v = el && el.value ? el.value.trim() : '';
        if (v) lines.push(pair[1] + ': ' + v);
      });
      var has = lines.length > 2;
      var text = has ? lines.join('\n') : '';
      if (out) {
        out.textContent = has ? text : '';
        if (!has) {
          out.innerHTML = '<span class="brief__empty">' + (EN
            ? 'It builds as you type… fill in what you like and leave the rest.'
            : 'بيتكوّن وانت بتكتب… املا اللي تحبه وسيب الباقي.') + '</span>';
        }
      }
      var q = has ? '?text=' + encodeURIComponent(text) : '';
      if (waA) waA.href = 'https://wa.me/' + NUM_A + q;
      if (waB) waB.href = 'https://wa.me/' + NUM_B + q;
    }
    form.addEventListener('input', build);
    build();
  }

  /* ---------- year ---------- */
  doc.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
