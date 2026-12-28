/* Skrollify website. No library. Every text on the page also works without this file. */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Menu on phones: closes after a tap on a link, outside, or Escape
  var menu = $('.menu');
  if (menu) {
    menu.addEventListener('click', function (e) { if (e.target.closest('nav a')) menu.open = false; });
    document.addEventListener('click', function (e) { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); }
    });
  }

  // Policy pages: the list of sections is open where there is room for it
  var toc = $('.toc');
  if (toc && window.matchMedia('(min-width: 1000px)').matches) toc.open = true;

  // Cards slide in once when they come into view
  if ('IntersectionObserver' in window && !calm.matches) {
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('[data-rv]').forEach(function (el) { el.classList.add('rv'); io.observe(el); });
  } else {
    $$('[data-rv]').forEach(function (el) { el.classList.add('in'); });
  }

  // The menu shows which part of the page you are in
  var links = $$('.nav-wide a[href^="#"]');
  if (links.length && 'IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (list) {
      list.forEach(function (x) {
        links.forEach(function (a) { if (a.getAttribute('href') === '#' + x.target.id) a.classList.toggle('on', x.isIntersecting); });
      });
    }, { rootMargin: '-30% 0px -65% 0px' });
    links.forEach(function (a) { var t = $(a.getAttribute('href')); if (t) spy.observe(t); });
  }

  function face(box, name) {
    $$('img', box).forEach(function (i) { i.classList.toggle('on', i.dataset.f === name); });
  }

  // Companion slider. The steps are the app's own: 40 %, 70 %, over the limit, 135 % of the limit
  var sl = $('#mood');
  if (sl) {
    var out = $('#mood-out'), st = $('.stage .faces');
    var moods = [[0, 'happy', 'Within daily goal'], [60, 'normal', 'Relaxed pace · In control'], [105, 'mild_sad', 'Approaching daily goal'],
      [151, 'sad', 'Over daily goal'], [203, 'exhausted', 'Exhausted · Take a break']];
    var paint = function () {
      var v = +sl.value, m = moods[0];
      moods.forEach(function (x) { if (v >= x[0]) m = x; });
      face(st, m[1]);
      out.textContent = v + ' of 150 videos: ' + m[2];
    };
    sl.addEventListener('input', paint);
    paint();
  }

  // Smart Break dials
  function sentence() {
    var s = $('#brk-say'), o = $$('.dial output');
    if (s && o.length === 2) s.textContent = 'After ' + o[0].textContent + ' videos, take a break of ' + o[1].textContent + '.';
  }
  $$('.dial').forEach(function (d) {
    var steps = d.dataset.steps.split(','), i = +d.dataset.at, o = $('output', d);
    $$('button', d).forEach(function (b) {
      b.addEventListener('click', function () {
        i = Math.max(0, Math.min(steps.length - 1, i + (+b.dataset.d)));
        o.textContent = steps[i];
        sentence();
      });
    });
  });

  // App screens: dots under the row
  var rail = $('.rail-p');
  if (rail) {
    var shots = $$('.shot', rail), dots = $('.dots');
    var go = function (i) {
      rail.scrollTo({ left: shots[i].offsetLeft - (rail.clientWidth - shots[i].offsetWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' });
    };
    shots.forEach(function (s, i) {
      var a = document.createElement('a');
      a.href = '#showcase';
      a.setAttribute('aria-label', 'Show screen ' + (i + 1) + ': ' + $('b', s).textContent);
      a.addEventListener('click', function (e) { e.preventDefault(); go(i); });
      dots.appendChild(a);
    });
    var mark = function () {
      var c = rail.scrollLeft + rail.clientWidth / 2, best = 0, gap = 1e9;
      shots.forEach(function (s, i) {
        var g = Math.abs(s.offsetLeft + s.offsetWidth / 2 - c);
        if (g < gap) { gap = g; best = i; }
      });
      if (rail.scrollLeft < 4) best = 0;
      if (rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 4) best = shots.length - 1;
      $$('a', dots).forEach(function (a, i) { a.classList.toggle('on', i === best); });
    };
    rail.addEventListener('scroll', function () { window.requestAnimationFrame(mark); }, { passive: true });
    window.addEventListener('resize', mark);
    mark();
    rail.tabIndex = 0;
  }

  // Live demo: ten short videos with a daily limit of 10, the lowest the app allows
  var demo = $('.demo');
  if (!demo) return;
  var LIMIT = 10, n = +demo.dataset.at, timer = 0, running = false, inView = true, wanted = !calm.matches;
  var reels = $('.reels', demo), emo = $('.emo', demo), num = $('.emo b', demo), say = $('.say', demo), stop = $('.stop', demo);
  var ring = $('.fg', demo), ringNum = $('.ring b span', demo), pct = $('.goal > span', demo), play = $('.play', demo);
  var emoFaces = $('.emo .faces', demo), buddy = $('.buddy .faces', demo), clock = $('.stop time', demo), btn = $('.stop .x', demo);
  var lines = { 3: "7 left for today. Let's make them last!", 6: 'My smile is fading. Can you feel it too?', 9: 'NOOO! 1 left! Phone down, please!' };

  function emojiFor(c) {
    var p = c / LIMIT;
    return p >= 1 ? 'angry' : p >= 0.8 ? 'weeping' : p >= 0.6 ? 'worried' : p >= 0.33 ? 'steady' : p >= 0.2 ? 'happy' : 'joyful';
  }
  function moodFor(c) { var p = c / LIMIT; return p >= 0.7 ? 'mild_sad' : p >= 0.4 ? 'normal' : 'happy'; }

  function show(c) {
    num.textContent = c;
    ringNum.textContent = c;
    pct.textContent = c * 100 / LIMIT + '% of your limit';
    ring.style.strokeDashoffset = 100 - Math.min(100, c * 100 / LIMIT);
    ring.style.stroke = c >= 8 ? '#E5533D' : c >= 6 ? '#F5A524' : '#10B27C';
    face(emoFaces, emojiFor(c));
    face(buddy, moodFor(c));
    emo.classList.remove('pop');
    void emo.offsetWidth;
    emo.classList.add('pop');
    say.classList.remove('on');
  }
  function wait(fn, ms) {
    clearTimeout(timer);
    timer = setTimeout(function () { if (running) fn(); }, ms);
  }
  function swipe() {
    var a = reels.animate([{ transform: 'none' }, { transform: 'translateY(-100%)' }], { duration: 420, easing: 'cubic-bezier(.25,.8,.3,1)' });
    a.onfinish = function () {
      reels.appendChild(reels.firstElementChild);
      if (!running) return;
      wait(function () {
        n += 1;
        show(n);
        if (lines[n]) { say.textContent = lines[n]; say.classList.add('on'); }
        if (n >= LIMIT) wait(limit, 900); else wait(swipe, lines[n] ? 2700 : 850);
      }, 170);
    };
  }
  function limit() {
    var s = 15;
    clock.textContent = '00:15';
    stop.classList.add('on');
    demo.classList.add('lim');
    (function tick() {
      wait(function () {
        s -= 1;
        clock.textContent = '00:' + (s < 10 ? '0' : '') + s;
        if (s > 12) { tick(); return; }
        wait(function () { btn.classList.add('press'); wait(fresh, 420); }, 900);
      }, 1000);
    })();
  }
  function fresh() {
    btn.classList.remove('press');
    stop.classList.remove('on');
    demo.classList.remove('lim');
    n = 0;
    show(0);
    wait(swipe, 1300);
  }

  function sync() {
    var on = wanted && inView && !document.hidden && !!reels.animate;
    play.classList.toggle('off', !wanted);
    play.setAttribute('aria-label', wanted ? 'Pause the demo' : 'Play the demo');
    if (on && !running) {
      running = true;
      if (stop.classList.contains('on')) wait(fresh, 900);
      else if (n >= LIMIT) wait(limit, 500);
      else wait(swipe, 1500);
    }
    if (!on && running) { running = false; clearTimeout(timer); }
  }
  play.hidden = false;
  play.addEventListener('click', function () { wanted = !wanted; sync(); });
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (l) { inView = l[0].isIntersecting; sync(); }, { threshold: 0.15 }).observe(demo);
  }
  sync();
})();
