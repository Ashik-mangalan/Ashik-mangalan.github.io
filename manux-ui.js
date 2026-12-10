/* Manux premium UI layer. Everything is optional: the page works without this file. */
(function () {
  'use strict';
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  var fine = window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* ---------- boot screen ---------- */
  var boot = $('#boot');
  if (boot) {
    var seen = false; try { seen = sessionStorage.getItem('mx_seen') === '1'; sessionStorage.setItem('mx_seen', '1'); } catch (e) { }
    if (seen || RM) boot.remove();
    else setTimeout(function () { boot.classList.add('out'); setTimeout(function () { boot.remove(); }, 600); }, 1250);
  }

  /* ---------- sound (off by default, mute switch in the header) ---------- */
  var AC = null, snd = get('manux_snd') === '1', sb = $('#sndBtn');
  function paintSnd() { if (sb) { sb.textContent = snd ? '🔊' : '🔇'; sb.setAttribute('aria-pressed', snd ? 'true' : 'false'); } }
  function beep(f, d, v, t) {
    if (!snd) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
      var o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime;
      o.type = t || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(v || .04, n); g.gain.exponentialRampToValueAtTime(.0001, n + d);
      o.connect(g); g.connect(AC.destination); o.start(n); o.stop(n + d);
    } catch (e) { }
  }
  window.mxBeep = beep;
  if (sb) sb.addEventListener('click', function () { snd = !snd; put('manux_snd', snd ? '1' : '0'); paintSnd(); beep(880, .12, .06); });
  paintSnd();
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.btn,.tbtn,.tag,.tchips button,nav a')) beep(520, .07, .035, 'triangle'); }, true);
  if (fine) document.addEventListener('mouseover', function (e) { var t = e.target.closest && e.target.closest('.btn,nav a'); if (t && t !== document.__lh) { document.__lh = t; beep(1200, .03, .015); } });

  /* ---------- scroll progress + top button already handled elsewhere ---------- */
  var prog = $('#prog'), tick = false;
  function onScroll() {
    if (tick) return; tick = true;
    requestAnimationFrame(function () {
      var h = document.documentElement.scrollHeight - innerHeight;
      if (prog) prog.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0) + ')';
      tick = false;
    });
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- live local clock ---------- */
  var clk = $('#clk'), dt = $('#dt');
  function clock() {
    var d = new Date();
    if (clk) clk.textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    if (dt) { var h = d.getHours(); dt.textContent = (h < 5 ? 'Late night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 21 ? 'Good evening' : 'Good night') + ' · ' + d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }); }
  }
  clock(); var ci = setInterval(clock, 1000);
  document.addEventListener('visibilitychange', function () { if (document.hidden) clearInterval(ci); else { clock(); ci = setInterval(clock, 1000); } });

  /* ---------- count-up stats ---------- */
  var sts = $$('.stats b[data-n]');
  function count(el) {
    var to = +el.getAttribute('data-n'), t0 = performance.now(), dur = 1200;
    if (RM) { el.textContent = to; return; }
    (function step(n) { var p = Math.min(1, (n - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(t0);
  }
  if ('IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { count(e.target); so.unobserve(e.target); } }); }, { threshold: .5 });
    sts.forEach(function (s) { so.observe(s); });
  } else sts.forEach(function (s) { s.textContent = s.getAttribute('data-n'); });

  /* ---------- card reveal stagger, spotlight and tilt ---------- */
  var cards = $$('.cards .card');
  if ('IntersectionObserver' in window && !RM) {
    var co = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); co.unobserve(e.target); } }); }, { threshold: .08 });
    cards.forEach(function (c, i) { c.style.setProperty('--d', (i % 3) * .08 + 's'); co.observe(c); });
  }
  if (fine && !RM) cards.forEach(function (c) {
    var raf = 0;
    c.addEventListener('pointermove', function (e) {
      var r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        c.style.setProperty('--mx', x + 'px'); c.style.setProperty('--my', y + 'px');
        c.style.transform = 'perspective(800px) rotateX(' + ((y / r.height - .5) * -6).toFixed(2) + 'deg) rotateY(' + ((x / r.width - .5) * 6).toFixed(2) + 'deg) translateY(-4px)';
      });
    });
    c.addEventListener('pointerleave', function () { cancelAnimationFrame(raf); c.style.transform = ''; });
  });

  /* ---------- logo tilt + easter egg (7 taps) ---------- */
  var orb = $('.orb'), logo = $('.orb .hero-logo'), taps = 0, tt = 0;
  if (orb && logo) {
    if (fine && !RM) {
      orb.addEventListener('pointermove', function (e) { var r = orb.getBoundingClientRect(); logo.style.transform = 'rotateY(' + (((e.clientX - r.left) / r.width - .5) * 22).toFixed(1) + 'deg) rotateX(' + (((e.clientY - r.top) / r.height - .5) * -22).toFixed(1) + 'deg)'; });
      orb.addEventListener('pointerleave', function () { logo.style.transform = ''; });
    }
    orb.addEventListener('click', function () { taps++; clearTimeout(tt); tt = setTimeout(function () { taps = 0; }, 900); beep(300 + taps * 90, .08, .05); if (taps >= 7) { taps = 0; matrix('LOGO UNLOCKED. YOU FOUND IT.'); } });
  }

  /* ---------- particle network (pointer aware, pauses when hidden) ---------- */
  var cv = $('#fx');
  if (cv && cv.getContext && !RM) {
    var lite = !fine || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
    if (lite) document.documentElement.classList.add('lite');
    var cx = cv.getContext('2d'), W, H, P = [], dpr = lite ? 1 : Math.min(devicePixelRatio || 1, 2), mp = { x: -999, y: -999 }, run = true, last = 0, GAP = lite ? 40 : 16;
    var N = lite ? 20 : innerWidth < 1100 ? 44 : 64, LINK = lite ? 100 : 120, LD = LINK * LINK;
    var size = function () { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener('resize', size);
    for (var i = 0; i < N; i++) P.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35, r: Math.random() * 1.6 + .6, c: Math.random() < .5 ? '0,234,255' : '168,85,247' });
    addEventListener('pointermove', function (e) { mp.x = e.clientX; mp.y = e.clientY; }, { passive: true });
    addEventListener('pointerleave', function () { mp.x = mp.y = -999; });
    var frame = function (now) {
      if (!run) return;
      if (now - last < GAP) { requestAnimationFrame(frame); return; }
      last = now;
      cx.clearRect(0, 0, W, H);
      for (var i = 0; i < N; i++) {
        var p = P[i], dx = p.x - mp.x, dy = p.y - mp.y, dm = dx * dx + dy * dy;
        if (dm < 14400 && dm > 1) { p.vx += dx / dm * .6; p.vy += dy / dm * .6; }
        p.vx *= .995; p.vy *= .995;
        var sp = Math.abs(p.vx) + Math.abs(p.vy); if (sp < .12) { p.vx += (Math.random() - .5) * .02; p.vy += (Math.random() - .5) * .02; }
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = W; else if (p.x > W) p.x = 0; if (p.y < 0) p.y = H; else if (p.y > H) p.y = 0;
        cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283); cx.fillStyle = 'rgba(' + p.c + ',.75)'; cx.fill();
        for (var j = i + 1; j < N; j++) {
          var q = P[j], ax = p.x - q.x, ay = p.y - q.y, d = ax * ax + ay * ay;
          if (d < LD) { cx.strokeStyle = 'rgba(' + p.c + ',' + (.2 * (1 - d / LD)).toFixed(3) + ')'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(q.x, q.y); cx.stroke(); }
        }
        if (dm < 22500) { cx.strokeStyle = 'rgba(0,234,255,' + (.35 * (1 - dm / 22500)).toFixed(3) + ')'; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(mp.x, mp.y); cx.stroke(); }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', function () { run = !document.hidden; if (run) requestAnimationFrame(frame); });
  }

  /* ---------- terminal ---------- */
  var tout = $('#tout'), tin = $('#tin'), hist = [], hi = 0;
  function line(t, cls) { var d = document.createElement('div'); if (cls) d.className = cls; d.textContent = t; tout.appendChild(d); tout.scrollTop = tout.scrollHeight; return d; }
  var CMD = {
    help: function () { line('Commands: about, skills, projects, games, tools, nexora, contact, clock, theme, sound, clear, matrix', 'm'); line('Try the Konami code too.', 'm'); },
    about: function () { line('Ashik Mangalan (Manux). Curious about coding, design and building things on the web. Not a book learner.'); },
    whoami: function () { line('visitor@manux ~ guest'); },
    skills: function () { line('HTML  CSS  JavaScript  Python  GitHub  PWA  Creative Thinking  Problem Solving'); },
    projects: function () { $$('#projects .card h3').forEach(function (h) { line('  ' + h.textContent); }); },
    ls: function () { CMD.projects(); },
    games: function () { line('Opening Game Zone: 69 games...', 'c'); setTimeout(function () { location.href = 'games.html'; }, 500); },
    tools: function () { line('Opening Tools...', 'c'); setTimeout(function () { location.href = 'tools.html'; }, 500); },
    nexora: function () { line('Opening NEXORA: Learn Beyond Limits...', 'c'); setTimeout(function () { location.href = 'nexora.html'; }, 500); },
    contact: function () { line('Email: manumangalan78@gmail.com'); line('Instagram: @manux_____________'); line('Or use the form in the Contact section.'); },
    clock: function () { line(new Date().toString()); },
    theme: function () { var b = $('#themeBtn'); if (b) b.click(); line('Theme switched.', 'c'); },
    sound: function () { if (sb) sb.click(); line('Sound ' + (snd ? 'on' : 'off') + '.', 'c'); },
    clear: function () { tout.textContent = ''; },
    matrix: function () { matrix('WELCOME TO THE MATRIX'); },
    sudo: function () { line('Nice try. You are not root here. 😄', 'e'); },
    hello: function () { line('Hey! Type help to see what I can do.', 'c'); },
    exit: function () { line('There is no escape. Scroll up instead.', 'm'); }
  };
  function exec(raw) {
    var c = raw.trim(); if (!c) return;
    line('visitor@manux:~$ ' + c, 'c'); hist.push(c); hi = hist.length;
    var k = c.toLowerCase().split(/\s+/)[0];
    if (CMD.hasOwnProperty(k)) CMD[k](); else line('command not found: ' + c.slice(0, 40) + '. Type help.', 'e');
    beep(660, .05, .03);
  }
  if (tout && tin) {
    line('Manux terminal v1.0. Type help, or tap a command below.', 'm');
    tin.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { exec(tin.value); tin.value = ''; }
      else if (e.key === 'ArrowUp') { if (hi > 0) tin.value = hist[--hi]; e.preventDefault(); }
      else if (e.key === 'ArrowDown') { tin.value = hi < hist.length - 1 ? hist[++hi] : (hi = hist.length, ''); e.preventDefault(); }
    });
    $$('.tchips button').forEach(function (b) { b.addEventListener('click', function () { exec(b.getAttribute('data-c')); }); });
  }

  /* ---------- matrix easter egg (Konami code, terminal "matrix", 7 logo taps) ---------- */
  function matrix(msg) {
    var m = $('#mx'), mm = $('#mxmsg'); if (!m || m.classList.contains('on')) return;
    var c = m.getContext('2d'), w = m.width = innerWidth, h = m.height = innerHeight, fs = 16, cols = Math.ceil(w / fs), drops = [], t = 0;
    for (var i = 0; i < cols; i++) drops[i] = Math.random() * -30;
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    m.classList.add('on'); mm.textContent = msg; mm.classList.add('on'); beep(220, .4, .06, 'sawtooth');
    var ch = 'ManuxアイウエオカキクケコサシスセソナニヌネノHTMLCSSJS01'.split(''), end = performance.now() + 5200;
    (function f(n) {
      c.fillStyle = 'rgba(0,0,0,.09)'; c.fillRect(0, 0, w, h); c.fillStyle = '#22ff88'; c.font = fs + 'px monospace';
      if ((t++ & 1) === 0) for (var i = 0; i < cols; i++) { c.fillText(ch[(Math.random() * ch.length) | 0], i * fs, drops[i] * fs); if (drops[i] * fs > h && Math.random() > .975) drops[i] = 0; drops[i]++; }
      if (n < end) requestAnimationFrame(f); else { m.classList.remove('on'); mm.classList.remove('on'); }
    })(performance.now());
  }
  var KS = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'], kp = 0;
  addEventListener('keydown', function (e) {
    if (e.target && /input|textarea/i.test(e.target.tagName)) return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kp = k === KS[kp] ? kp + 1 : (k === KS[0] ? 1 : 0);
    if (kp === KS.length) { kp = 0; matrix('KONAMI CODE ACCEPTED'); }
  });
})();
