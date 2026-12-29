/* =========================================================
   main.js — Rijoan-style portfolio interactivity
   ========================================================= */

/* ── Particle Canvas Constellation ── */
(function () {
  var canvas = document.getElementById('particle-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var W, H, particles = [];
  var mouse = { x: null, y: null };
  var COUNT = 75, DIST = 130, MOUSE_DIST = 220, BURST_DIST = 260;
  var ink;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function Particle() {
    this.reset();
  }
  Particle.prototype.reset = function () {
    this.x  = Math.random() * W;
    this.y  = Math.random() * H;
    this.vx = (Math.random() - 0.5) * 0.45;
    this.vy = (Math.random() - 0.5) * 0.45;
    this.r  = Math.random() * 1.5 + 0.8;
    this.px = 0; // extra push from the mouse, fades out
    this.py = 0;
  };
  Particle.prototype.update = function () {
    if (mouse.x !== null) {
      var dx = mouse.x - this.x, dy = mouse.y - this.y;
      var d  = Math.sqrt(dx * dx + dy * dy) || 1;
      if (d < MOUSE_DIST) {
        // drawn in from afar, held off up close, so dots circle the cursor instead of piling up
        var pull = d > 80 ? 0.12 : -0.25;
        this.px += dx / d * pull;
        this.py += dy / d * pull;
      }
    }
    this.px *= 0.94;
    this.py *= 0.94;
    this.x += this.vx + this.px;
    this.y += this.vy + this.py;
    if (this.x < 0) this.vx = Math.abs(this.vx);
    if (this.x > W) this.vx = -Math.abs(this.vx);
    if (this.y < 0) this.vy = Math.abs(this.vy);
    if (this.y > H) this.vy = -Math.abs(this.vy);
  };

  function init() {
    particles = [];
    for (var i = 0; i < COUNT; i++) particles.push(new Particle());
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ink = document.documentElement.dataset.theme === 'dark' ? '255,211,172' : '125,54,112';
    var len = particles.length;
    for (var i = 0; i < len; i++) {
      var p = particles[i];
      p.update();
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + ink + ',0.4)';
      ctx.fill();

      for (var j = i + 1; j < len; j++) {
        var q  = particles[j];
        var dx = p.x - q.x, dy = p.y - q.y;
        var d  = Math.sqrt(dx * dx + dy * dy);
        if (d < DIST) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = 'rgba(' + ink + ',' + ((1 - d / DIST) * 0.13) + ')';
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }

      if (mouse.x !== null) {
        var mx = p.x - mouse.x, my = p.y - mouse.y;
        var md = Math.sqrt(mx * mx + my * my);
        if (md < MOUSE_DIST) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.strokeStyle = 'rgba(' + ink + ',' + ((1 - md / MOUSE_DIST) * 0.8) + ')';
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', function () { resize(); init(); });
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; }
  });
  window.addEventListener('pointerdown', function (e) {
    particles.forEach(function (p) {
      var dx = p.x - e.clientX, dy = p.y - e.clientY;
      var d  = Math.sqrt(dx * dx + dy * dy) || 1;
      if (d < BURST_DIST) {
        var force = (1 - d / BURST_DIST) * 16;
        p.px += dx / d * force;
        p.py += dy / d * force;
      }
    });
  });
  document.documentElement.addEventListener('mouseleave', function () { mouse.x = null; mouse.y = null; });

  resize();
  init();
  draw();
})();

/* ── Saturn Ring: skill badges orbit the photo, drag to spin or tilt ── */
(function () {
  var wrap = document.querySelector('.avatar-wrap');
  if (!wrap) return;
  var badges = Array.from(wrap.querySelectorAll('.skill-badge'));
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var TILT = -12 * Math.PI / 180; // matches rotate() on .avatar-ring
  var IDLE = -0.35;               // radians per second
  var angle = 0.5, speed = IDLE, pitch = 0.32;
  var drag = null, last = performance.now();

  function depth(i) { return Math.sin(angle + i * 2 * Math.PI / badges.length); }

  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!drag) {
      // after a throw, ease back to the idle spin
      speed += ((still.matches ? 0 : IDLE) - speed) * Math.min(dt * 1.5, 1);
      angle += speed * dt;
    }
    var rx = wrap.clientWidth / 2;
    badges.forEach(function (b, i) {
      var d = depth(i);
      var x = Math.cos(angle + i * 2 * Math.PI / badges.length) * rx, y = d * rx * pitch;
      b.style.transform = 'translate(-50%, -50%) translate(' +
        (x * Math.cos(TILT) - y * Math.sin(TILT)) + 'px,' +
        (x * Math.sin(TILT) + y * Math.cos(TILT)) + 'px) scale(' + (0.9 + d * 0.15) + ')';
      b.style.zIndex = d < 0 ? 0 : 3;
      b.style.opacity = 0.8 + d * 0.2;
    });
    requestAnimationFrame(frame);
  }

  wrap.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    var i = badges.indexOf(e.target);
    // badges on the far side travel the opposite way
    drag = { x: e.clientX, y: e.clientY, t: e.timeStamp, dir: i >= 0 && depth(i) < 0 ? 1 : -1 };
    speed = 0;
    wrap.setPointerCapture(e.pointerId);
    wrap.classList.add('dragging');
  });
  wrap.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var turn = drag.dir * (e.clientX - drag.x) / (wrap.clientWidth / 2);
    angle += turn;
    pitch = Math.max(0.12, Math.min(0.7, pitch + (e.clientY - drag.y) / wrap.clientWidth));
    wrap.style.setProperty('--pitch', pitch);
    speed = Math.max(-8, Math.min(8, turn * 1000 / Math.max(e.timeStamp - drag.t, 8)));
    drag.x = e.clientX; drag.y = e.clientY; drag.t = e.timeStamp;
  });
  wrap.addEventListener('lostpointercapture', function (e) {
    if (drag && e.timeStamp - drag.t > 100) speed = 0; // held still before release
    drag = null;
    wrap.classList.remove('dragging');
  });

  requestAnimationFrame(frame);
})();

/* ── What I Build: boxes glide right, fade out at the edge and return from the left ── */
(function () {
  var grid = document.querySelector('.services-grid');
  if (!grid || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; // stays a plain grid
  var cards = Array.from(grid.children);
  var GAP = 22, SPEED = 55; // px per second
  var offset = 0, speed = SPEED, last = performance.now(), step, track, view, left;
  grid.classList.add('looping');

  function measure() {
    var w = cards[0].offsetWidth;
    step = w + GAP;
    track = step * cards.length;
    // one box is always out of sight, so none has to be in two places at once
    view = Math.min(document.documentElement.clientWidth, track - step);
    left = (document.documentElement.clientWidth - view) / 2;
  }
  function wrap(x) { return ((x % track) + track) % track; }

  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    var paused = grid.querySelector('.glass-card:is(:hover, :focus-visible)');
    speed += ((paused ? 0 : SPEED) - speed) * Math.min(dt * 8, 1);
    offset = wrap(offset + speed * dt);
    cards.forEach(function (card, i) {
      var x = wrap(i * step + step + offset) - step;
      var w = step - GAP;
      var shown = Math.min(x + w, view - x, w) / w; // share of the box inside the view
      card.style.translate = (left + x) + 'px';
      card.style.opacity = Math.max(0, shown);
    });
    requestAnimationFrame(frame);
  }

  // keyboard users may focus a box that is out of sight: bring it to the middle
  cards.forEach(function (card, i) {
    card.addEventListener('focus', function () {
      if (card.matches(':focus-visible')) offset = wrap((view - step + GAP) / 2 - i * step);
    });
  });
  window.addEventListener('resize', measure);
  measure();
  requestAnimationFrame(frame);
})();

/* ── Skills Book: click, drag, swipe or arrow keys to turn pages ── */
(function () {
  var book = document.querySelector('.book');
  if (!book) return;
  var leaves = Array.from(book.querySelectorAll('.leaf'));
  var prev = document.querySelector('.book-prev'), next = document.querySelector('.book-next');
  var label = document.querySelector('.book-label');
  var names = [].concat.apply([], leaves.map(function (l) { return Array.from(l.children); }))
    .concat(book.querySelector('.page-base')).map(function (p) { return p.dataset.name; });
  var LAST = names.length - 1;                              // page 0 is the cover
  var single = window.matchMedia('(max-width: 768px)');     // phones show one page at a time
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var page = 0, touched = false, running = false, drag = null;
  var turns = leaves.map(function () { return { p: 0, from: 0, to: 0, start: 0 }; });

  function flipped() { return Math.ceil(page / 2); }        // leaves lying on the left

  function paint() {
    leaves.forEach(function (leaf, i) {
      var p = turns[i].p;
      leaf.style.setProperty('--p', p);
      leaf.style.setProperty('--shade', Math.sin(Math.PI * p) * 0.8);
      leaf.style.setProperty('--z', p < 0.5 ? leaves.length - i : i + 1);
    });
  }
  function frame(now) {
    var busy = false;
    turns.forEach(function (t) {
      if (t.p === t.to) return;
      var k = still.matches ? 1 : Math.max(0, Math.min((now - t.start) / 900, 1));
      t.p = k === 1 ? t.to : t.from + (t.to - t.from) * (1 - Math.cos(Math.PI * k)) / 2;
      busy = busy || k < 1;
    });
    paint();
    running = busy;
    if (busy) requestAnimationFrame(frame);
  }

  function show(n) {
    n = Math.max(0, Math.min(LAST, n));
    if (!single.matches && n && n % 2 === 0) n -= 1;         // a spread is named by its left page
    page = n;
    var f = flipped(), now = performance.now();
    turns.forEach(function (t, i) {
      var to = i < f ? 1 : 0;
      if (t.to !== to || t.p !== to) { t.from = t.p; t.to = to; t.start = now; }
    });
    // desktop: centre the closed book. phone: slide to the page being read
    book.style.transform = single.matches ? 'translateX(' + (n % 2 ? 0 : -50) + '%)' : n ? '' : 'translateX(-25%)';
    label.textContent = !n ? 'Cover' : single.matches ? names[n] : names[n] + ' · ' + names[n + 1];
    prev.disabled = n === 0;
    next.disabled = n >= (single.matches ? LAST : LAST - 1);
    if (!running) { running = true; requestAnimationFrame(frame); }
  }
  function turn(dir) {
    touched = true;
    show(single.matches || !page ? page + dir : page + dir * 2);
  }

  prev.addEventListener('click', function () { turn(-1); });
  next.addEventListener('click', function () { turn(1); });
  book.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') turn(1);
    if (e.key === 'ArrowLeft') turn(-1);
  });

  book.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    drag = { x: e.clientX, dx: 0, leaf: null };
    book.setPointerCapture(e.pointerId);
  });
  book.addEventListener('pointermove', function (e) {
    if (!drag) return;
    drag.dx = e.clientX - drag.x;
    if (single.matches || Math.abs(drag.dx) < 6) return;
    var i = drag.dx < 0 ? flipped() : flipped() - 1;
    if (drag.leaf !== null && drag.leaf !== i) turns[drag.leaf].p = turns[drag.leaf].to;
    drag.leaf = turns[i] ? i : null;
    if (drag.leaf === null) return paint();
    var part = Math.min(Math.abs(drag.dx) / (book.offsetWidth * 0.7), 1);
    turns[i].to = turns[i].p = drag.dx < 0 ? part : 1 - part; // the page follows the pointer
    paint();
  });
  book.addEventListener('pointerup', function (e) {
    if (!drag) return;
    var dx = drag.dx, box = book.getBoundingClientRect();
    drag = null;
    if (Math.abs(dx) < 6) {
      var middle = single.matches ? window.innerWidth / 2 : box.left + box.width / 2;
      turn(!page || e.clientX > middle ? 1 : -1);
    } else if (Math.abs(dx) > (single.matches ? 40 : box.width * 0.12)) turn(dx < 0 ? 1 : -1);
    else show(page);
  });
  book.addEventListener('pointercancel', function () { drag = null; show(page); });
  single.addEventListener('change', function () { show(page); });
  show(0);

  // open the cover once the reader gets here
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      setTimeout(function () { if (!touched && !drag) show(1); }, 700);
    }, { threshold: 0.6 });
    io.observe(book.parentNode);
  } else show(1);
})();

/* ── Journey: a rocket flies the route between planets as you scroll ── */
(function () {
  var voyage = document.querySelector('.voyage');
  if (!voyage) return;
  var stops = Array.from(voyage.querySelectorAll('.stop'));
  var dim = voyage.querySelector('.route-dim'), lit = voyage.querySelector('.route-lit');
  var rocket = voyage.querySelector('.rocket');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var ys = [], total = 0, at = 0, running = false;

  function draw() {
    var box = voyage.getBoundingClientRect();
    var pts = stops.map(function (s) {
      var p = s.querySelector('.planet').getBoundingClientRect();
      return [p.left + p.width / 2 - box.left, p.top + p.height / 2 - box.top];
    });
    ys = pts.map(function (p) { return p[1]; });
    var d = 'M' + pts[0];
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], mid = (a[1] + b[1]) / 2;
      var bow = Math.abs(a[0] - b[0]) < 20 ? (i % 2 ? 22 : -22) : 0; // keep a curve where planets line up (phones)
      d += 'C' + [a[0] + bow, mid, b[0] + bow, mid, b[0], b[1]];
    }
    dim.setAttribute('d', d);
    lit.setAttribute('d', d);
    total = lit.getTotalLength();
    lit.style.strokeDasharray = total;
    fly();
  }

  // distance along the route at height y (the route only ever goes down)
  function lengthAt(y) {
    var lo = 0, hi = total;
    for (var i = 0; i < 14; i++) {
      var mid = (lo + hi) / 2;
      if (lit.getPointAtLength(mid).y < y) lo = mid; else hi = mid;
    }
    return lo;
  }

  function frame() {
    var goal = lengthAt(window.innerHeight * 0.55 - voyage.getBoundingClientRect().top);
    at += (goal - at) * (still.matches ? 1 : 0.09);
    if (Math.abs(goal - at) < 0.5) at = goal;
    var p = lit.getPointAtLength(at), q = lit.getPointAtLength(Math.min(at + 2, total)), o = lit.getPointAtLength(Math.max(at - 2, 0));
    rocket.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ') rotate(' + Math.atan2(q.y - o.y, q.x - o.x) * 180 / Math.PI + ')');
    lit.style.strokeDashoffset = total - at;
    stops.forEach(function (s, i) { s.classList.toggle('reached', p.y >= ys[i] - 30); });
    running = at !== goal;
    if (running) requestAnimationFrame(frame);
  }
  function fly() { if (!running) { running = true; requestAnimationFrame(frame); } }

  window.addEventListener('scroll', fly, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(voyage);
  else window.addEventListener('resize', draw);
  draw();
})();

/* ── Theme Toggle: drag or click the bucket to pour the other theme ── */
(function () {
  var button = document.querySelector('.theme-toggle');
  if (!button) return;
  var root = document.documentElement;
  var POUR = 1600; // matches the pour animation in style.css
  var TRAVEL = 40; // px the bucket slides, matches .theme-knob

  function update(theme) {
    root.dataset.theme = theme;
    button.setAttribute('aria-checked', String(theme === 'dark'));
  }

  // Top of the stream, in px from the bucket's centre when tipped 115deg to the right:
  // out of the mouth at the lower rim, then curving over into the fall
  var LIP = [[-0.5, 13], [0.5, 5], [3, 1], [6, 1], [8.5, 4], [9.5, 10]];

  // Clip shape at time t (0-1): a falling stream plus a wavy surface rising from the bottom.
  // x, top: centre of the bucket. dir: 1 pours right, -1 pours left
  function paintShape(t, x, top, dir) {
    var W = window.innerWidth, H = window.innerHeight;
    var rise = Math.max(0, (t - 0.27) / 0.73);
    var level = H + 30 - (H + 60) * (1 - Math.cos(Math.PI * rise)) / 2;
    var swell = Math.sin(Math.PI * rise); // waves build up, then settle
    var fall = Math.max(0, Math.min((t - 0.15) / 0.17, 1)); // wait for the bucket to tip
    var tip = top + 13 + (H + 20 - top) * fall * fall;
    var tail = (H + 20 - top) * Math.pow(Math.max(0, (t - 0.7) / 0.3), 2);
    function surface(px) { 
      return level + swell * (34 * Math.sin(px / 95 + t * 16) + 16 * Math.sin(px / 48 - t * 21));
    }

    var lip = LIP.map(function (p) { return [x + (fall ? p[0] * dir : 0), top + p[1] + tail]; });
    if (dir < 0) lip.reverse();
    var left = lip[0][0], right = lip[lip.length - 1][0];

    var pts = [[0, H + 100]], poured = false;
    for (var i = 0; i <= 100; i++) {
      var px = W * i / 100;
      if (!poured && px > x) {
        poured = true;
        pts.push([x, surface(x)], [x, tip], [left, tip]);
        pts = pts.concat(lip);
        pts.push([right, tip], [x, tip], [x, surface(x)]);
      }
      pts.push([px, surface(px)]);
    }
    pts.push([W, H + 100]);
    return 'polygon(' + pts.map(function (p) {
      return p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px';
    }).join(',') + ')';
  }

  function swap(theme) {
    localStorage.setItem('portfolio-theme', theme);
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      update(theme);
      return;
    }
    var box = button.getBoundingClientRect();
    var dark = theme === 'dark';
    var x = box.left + (dark ? 20 + TRAVEL : 20); // where the bucket's centre ends up
    var frames = [];
    for (var i = 0; i <= 40; i++) frames.push(paintShape(i / 40, x, box.top + box.height / 2, dark ? 1 : -1));

    var transition = document.startViewTransition(function () {
      update(theme);
      button.classList.add('pouring');
    });
    transition.ready.then(function () {
      root.animate({ clipPath: frames }, { duration: POUR, fill: 'both', pseudoElement: '::view-transition-new(root)' });
    }).catch(function () {}); // skipped (e.g. hidden tab): the theme still changes
    transition.finished.finally(function () { button.classList.remove('pouring'); });
  }

  function current() { return root.dataset.theme === 'dark' ? 1 : 0; }

  update(localStorage.getItem('portfolio-theme') === 'dark' ? 'dark' : 'light');

  var startX = null, moved = false, pos = 0;
  button.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    startX = e.clientX; moved = false; pos = current();
    button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('pointermove', function (e) {
    if (startX === null) return;
    var dx = e.clientX - startX;
    if (!moved && Math.abs(dx) < 4) return;
    moved = true;
    button.classList.add('dragging');
    pos = Math.max(0, Math.min(1, current() + dx / TRAVEL));
    button.style.setProperty('--x', pos);
  });
  button.addEventListener('lostpointercapture', function () {
    startX = null;
    button.classList.remove('dragging');
    button.style.removeProperty('--x');
  });
  button.addEventListener('pointerup', function () {
    if (moved && Math.round(pos) !== current()) swap(pos > 0.5 ? 'dark' : 'light');
  });
  button.addEventListener('click', function (e) {
    // a drag also ends in a click; keyboard clicks have detail 0
    if (moved && e.detail) return;
    swap(current() ? 'light' : 'dark');
  });
})();

/* ── Contact Form Local Fallback ── */
(function () {
  var form = document.querySelector('.contact-form');
  if (!form) return;
  var note = form.querySelector('.form-note');
  var isLocal = window.location.protocol === 'file:' ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname.endsWith('.test') ||
    window.location.hostname.endsWith('.local');
  if (!isLocal) {
    if (note) note.textContent = 'Your message will be submitted securely.';
    return;
  }
  if (note) note.textContent = 'On this local preview, submission opens your email app.';

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var data = new FormData(form);
    var subject = data.get('subject') || 'Portfolio contact';
    var body = [
      'Name: ' + (data.get('name') || ''),
      'Email: ' + (data.get('email') || ''),
      '',
      data.get('message') || ''
    ].join('\n');
    window.location.href = 'mailto:mahinahmad911@gmail.com?subject=' +
      encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    if (note) note.textContent = 'Your email app should open with this message ready to send.';
  });
})();

/* ── Scroll Reveal ── */
(function () {
  var els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    els.forEach(function (e) { e.classList.add('visible'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
    });
  }, { threshold: 0.1 });
  els.forEach(function (e) { io.observe(e); });
})();

/* ── Sticky Header Scroll Style ── */
(function () {
  var header = document.querySelector('.site-header');
  if (!header) return;
  function update() { header.classList.toggle('scrolled', window.scrollY > 30); }
  window.addEventListener('scroll', update, { passive: true });
  update();
})();

/* ── Active Nav Link On Scroll ── */
(function () {
  var sections = document.querySelectorAll('section[id]');
  var links    = document.querySelectorAll('.site-nav a');
  if (!sections.length || !links.length) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        links.forEach(function (l) { l.classList.remove('active'); });
        var a = document.querySelector('.site-nav a[href="#' + e.target.id + '"]');
        if (a) a.classList.add('active');
      }
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  sections.forEach(function (s) { io.observe(s); });
})();

/* ── Mobile Nav Toggle ── */
(function () {
  var btn = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (!btn || !nav) return;
  btn.addEventListener('click', function () {
    var open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    nav.classList.toggle('open', !open);
  });
  nav.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () {
      btn.setAttribute('aria-expanded', 'false');
      nav.classList.remove('open');
    });
  });
})();

/* ── Footer Year ── */
(function () {
  var el = document.getElementById('year');
  if (el) el.textContent = new Date().getFullYear();
})();

/* ── Back To Top Visibility ── */
(function () {
  var btn = document.querySelector('.back-to-top');
  if (!btn) return;
  function update() { btn.classList.toggle('visible', window.scrollY > 400); }
  window.addEventListener('scroll', update, { passive: true });
  update();
})();
