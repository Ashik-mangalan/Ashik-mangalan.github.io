/* NEXORA extra features: Flashcards, Periodic Table, Math Lab, Exam Mode, Daily Challenge,
   Certificates, Typing Tutor, Kerala Hub, Notes + Mind map, Study Stats.
   Runs after the main NEXORA script and uses its globals (E, J, S, P, M, V, QB, award, toast, shuf, go, today, lv). */
(function () {
  'use strict';
  var items = [];
  window.NX_ITEMS = items;
  function reg(id, ic, t, d, fn) { V[id] = fn; items.push([id, ic, t, d]); }
  function card(html) { var c = E('div', 'card'); if (html) c.innerHTML = html; return c; }
  function head(t, sub) { return card('<h2>' + t + '</h2>' + (sub ? '<p class="mu">' + sub + '</p>' : '')); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function chipRow(list, cur, fn) {
    var c = E('div', 'chips');
    list.forEach(function (k) { var b = E('button', 'chip' + (k[1] === cur ? ' on' : ''), k[0]); b.onclick = function () { fn(k[1]); }; c.appendChild(b); });
    return c;
  }
  function btn(t, fn, p) { var b = E('button', 'btn' + (p ? ' p' : ''), t); b.type = 'button'; b.onclick = fn; return b; }
  function inp(ph, v, type) { var i = E('input'); i.placeholder = ph || ''; if (v != null) i.value = v; if (type) i.type = type; i.style.marginBottom = '8px'; return i; }
  function dayNum(d) { return Math.floor((d || Date.now()) / 864e5); }
  function dkey(t) { var d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function beep() { try { var C = window.AudioContext || window.webkitAudioContext, a = new C(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.value = .15; o.start(); setTimeout(function () { o.stop(); a.close(); }, 350); } catch (e) { } }
  function realQ() { return QB.filter(function (q) { return q && q[3] && q[3].length >= 2; }); }
  BD.push(['fc', '🗂 20 flashcards reviewed', function () { return (P.stats.fc || 0) >= 20; }],
    ['exa', '📝 Exam score 80%+', function () { return J('exb', 0) >= 80; }],
    ['wpm', '⌨ Typed 30 WPM', function () { return J('tyb', 0) >= 30; }],
    ['dc3', '📅 3 daily challenges', function () { return Object.keys((J('dc', {}).h) || {}).length >= 3; }],
    ['pomo', '⏱ First focus session', function () { return (P.stats.pomo || 0) >= 1; }]);

  /* ================= 1. FLASHCARDS ================= */
  var INT = [0, 1, 3, 7, 14];
  function fcLoad() {
    var d = J('fc', null);
    if (!d || !d.decks) {
      d = {
        sel: 'Science basics', decks: {
          'Science basics': [['What gas do plants take in?', 'Carbon dioxide (CO₂)'], ['What is H₂O?', 'Water'], ['Which planet is the Red Planet?', 'Mars'], ['What force pulls things to Earth?', 'Gravity'], ['Which organ pumps blood?', 'The heart'], ['What is the unit of force?', 'Newton (N)'], ['Boiling point of water?', '100 °C at sea level'], ['What do we call animals that eat only plants?', 'Herbivores']].map(function (x) { return { q: x[0], a: x[1], b: 1, d: 0 }; }),
          'Malayalam words': [['Water', 'വെള്ളം'], ['Book', 'പുസ്തകം'], ['Mother', 'അമ്മ'], ['Father', 'അച്ഛൻ'], ['House', 'വീട്'], ['Tree', 'മരം'], ['Sun', 'സൂര്യൻ'], ['Thank you', 'നന്ദി']].map(function (x) { return { q: x[0], a: x[1], b: 1, d: 0 }; })
        }
      };
    }
    return d;
  }
  reg('cards', '🗂', 'Flashcards', 'Make your own cards. Spaced repetition shows hard ones more often', function () {
    var D = fcLoad(), mode = 'study', queue = [], flip = false;
    function save() { S('fc', D); }
    function render() {
      if (stopFn) { stopFn(); stopFn = null; } M.innerHTML = '';
      M.appendChild(head('🗂 Flashcards', 'Cards you get right come back later. Cards you miss come back sooner.'));
      var names = Object.keys(D.decks);
      if (!D.decks[D.sel]) D.sel = names[0];
      var dr = E('div', 'card'); dr.appendChild(E('div', 'mu', 'Deck'));
      dr.appendChild(chipRow(names.map(function (n) { return [n + ' (' + D.decks[n].length + ')', n]; }), D.sel, function (n) { D.sel = n; save(); queue = []; flip = false; render(); }));
      var nd = E('div'); nd.style.cssText = 'display:flex;gap:8px'; var ni = inp('New deck name'); ni.style.marginBottom = '0';
      nd.appendChild(ni); nd.appendChild(btn('+ Deck', function () { var n = ni.value.trim().slice(0, 30); if (!n || D.decks[n]) { toast('Pick a new name'); return; } D.decks[n] = []; D.sel = n; save(); render(); })); dr.appendChild(nd);
      M.appendChild(dr);
      M.appendChild(chipRow([['Study', 'study'], ['Cards', 'list'], ['Add cards', 'add']], mode, function (m) { mode = m; queue = []; flip = false; render(); }));
      var deck = D.decks[D.sel], body = card();
      if (mode === 'study') {
        var dn = dayNum();
        if (!queue.length) queue = deck.filter(function (c) { return c.d <= dn; });
        var due = deck.filter(function (c) { return c.d <= dn; }).length;
        body.innerHTML = '<div class="mu">Due today: ' + due + ' of ' + deck.length + '</div>';
        if (!deck.length) body.innerHTML += '<p>This deck is empty. Add cards first.</p>';
        else if (!due) body.innerHTML += '<h3>🎉 All done for today</h3><p class="mu">Come back tomorrow, or add more cards.</p>';
        else {
          var c = queue[0];
          var fb = E('button', ''); fb.type = 'button';
          fb.style.cssText = 'width:100%;min-height:150px;margin:10px 0;border-radius:16px;border:1px solid #ffffff26;background:var(--pn2);color:var(--t);font:inherit;font-size:20px;padding:16px;cursor:pointer';
          fb.textContent = flip ? c.a : c.q; if (flip) fb.style.borderColor = 'var(--c)';
          fb.onclick = function () { flip = !flip; render(); }; body.appendChild(fb);
          body.appendChild(E('div', 'mu', flip ? 'Answer (tap to flip back)' : 'Question. Tap to see the answer'));
          if (flip) {
            var rt = E('div'); rt.style.marginTop = '8px';
            [['Again', 0], ['Good', 1], ['Easy', 2]].forEach(function (r) {
              rt.appendChild(btn(r[0], function () {
                if (r[1] === 0) { c.b = 1; c.d = dayNum(); queue.push(queue.shift()); }
                else { c.b = Math.min(5, c.b + r[1]); c.d = dayNum() + INT[c.b - 1]; queue.shift(); award(1, 'Flashcard', 'fc'); }
                save(); flip = false; render();
              }, r[1] === 1));
            }); body.appendChild(rt);
          }
        }
      } else if (mode === 'list') {
        if (!deck.length) body.innerHTML = '<p class="mu">No cards yet.</p>';
        deck.forEach(function (c, i) {
          var r = E('div', 'row'); var sp = E('span'); sp.innerHTML = '<b>' + esc(c.q) + '</b><br><span class="mu">' + esc(c.a) + '</span>'; r.appendChild(sp);
          r.appendChild(btn('✕', function () { deck.splice(i, 1); save(); render(); })); body.appendChild(r);
        });
        if (names.length > 1) body.appendChild(btn('Delete this deck', function () { if (confirm('Delete deck "' + D.sel + '"?')) { delete D.decks[D.sel]; D.sel = null; save(); render(); } }));
      } else {
        body.innerHTML = '<h3>Add a card</h3>'; var q = inp('Front (question)'), a = inp('Back (answer)');
        body.appendChild(q); body.appendChild(a);
        body.appendChild(btn('Add card', function () { var x = q.value.trim().slice(0, 200), y = a.value.trim().slice(0, 300); if (!x || !y) { toast('Fill both sides'); return; } deck.push({ q: x, a: y, b: 1, d: 0 }); save(); toast('Card added'); q.value = ''; a.value = ''; q.focus(); }, true));
        body.appendChild(E('h3', '', 'Paste many cards')); body.appendChild(E('div', 'mu', 'One per line: question | answer'));
        var ta = E('textarea'); ta.placeholder = 'Capital of Kerala | Thiruvananthapuram\nH2O | Water'; ta.style.marginBottom = '8px'; body.appendChild(ta);
        body.appendChild(btn('Import', function () {
          var n = 0; ta.value.split('\n').forEach(function (l) { var p = l.split('|'); if (p.length >= 2 && p[0].trim() && p[1].trim()) { deck.push({ q: p[0].trim().slice(0, 200), a: p.slice(1).join('|').trim().slice(0, 300), b: 1, d: 0 }); n++; } });
          save(); toast(n + ' cards added'); if (n) { mode = 'list'; render(); }
        }));
      }
      M.appendChild(body);
    }
    render();
  });

  /* ================= 2. PERIODIC TABLE ================= */
  var EL = 'H Hydrogen 1.008|He Helium 4.0026|Li Lithium 6.94|Be Beryllium 9.0122|B Boron 10.81|C Carbon 12.011|N Nitrogen 14.007|O Oxygen 15.999|F Fluorine 18.998|Ne Neon 20.180|Na Sodium 22.990|Mg Magnesium 24.305|Al Aluminium 26.982|Si Silicon 28.085|P Phosphorus 30.974|S Sulfur 32.06|Cl Chlorine 35.45|Ar Argon 39.948|K Potassium 39.098|Ca Calcium 40.078|Sc Scandium 44.956|Ti Titanium 47.867|V Vanadium 50.942|Cr Chromium 51.996|Mn Manganese 54.938|Fe Iron 55.845|Co Cobalt 58.933|Ni Nickel 58.693|Cu Copper 63.546|Zn Zinc 65.38|Ga Gallium 69.723|Ge Germanium 72.630|As Arsenic 74.922|Se Selenium 78.971|Br Bromine 79.904|Kr Krypton 83.798|Rb Rubidium 85.468|Sr Strontium 87.62|Y Yttrium 88.906|Zr Zirconium 91.224|Nb Niobium 92.906|Mo Molybdenum 95.95|Tc Technetium 98|Ru Ruthenium 101.07|Rh Rhodium 102.91|Pd Palladium 106.42|Ag Silver 107.87|Cd Cadmium 112.41|In Indium 114.82|Sn Tin 118.71|Sb Antimony 121.76|Te Tellurium 127.60|I Iodine 126.90|Xe Xenon 131.29|Cs Caesium 132.91|Ba Barium 137.33|La Lanthanum 138.91|Ce Cerium 140.12|Pr Praseodymium 140.91|Nd Neodymium 144.24|Pm Promethium 145|Sm Samarium 150.36|Eu Europium 151.96|Gd Gadolinium 157.25|Tb Terbium 158.93|Dy Dysprosium 162.50|Ho Holmium 164.93|Er Erbium 167.26|Tm Thulium 168.93|Yb Ytterbium 173.05|Lu Lutetium 174.97|Hf Hafnium 178.49|Ta Tantalum 180.95|W Tungsten 183.84|Re Rhenium 186.21|Os Osmium 190.23|Ir Iridium 192.22|Pt Platinum 195.08|Au Gold 196.97|Hg Mercury 200.59|Tl Thallium 204.38|Pb Lead 207.2|Bi Bismuth 208.98|Po Polonium 209|At Astatine 210|Rn Radon 222|Fr Francium 223|Ra Radium 226|Ac Actinium 227|Th Thorium 232.04|Pa Protactinium 231.04|U Uranium 238.03|Np Neptunium 237|Pu Plutonium 244|Am Americium 243|Cm Curium 247|Bk Berkelium 247|Cf Californium 251|Es Einsteinium 252|Fm Fermium 257|Md Mendelevium 258|No Nobelium 259|Lr Lawrencium 266|Rf Rutherfordium 267|Db Dubnium 268|Sg Seaborgium 269|Bh Bohrium 270|Hs Hassium 277|Mt Meitnerium 278|Ds Darmstadtium 281|Rg Roentgenium 282|Cn Copernicium 285|Nh Nihonium 286|Fl Flerovium 289|Mc Moscovium 290|Lv Livermorium 293|Ts Tennessine 294|Og Oganesson 294'.split('|').map(function (s, i) { var p = s.split(' '); return { n: i + 1, s: p[0], nm: p[1], m: p[2] }; });
  function ecat(n) {
    if ([3, 11, 19, 37, 55, 87].indexOf(n) >= 0) return 'alkali';
    if ([4, 12, 20, 38, 56, 88].indexOf(n) >= 0) return 'alkaline';
    if ([2, 10, 18, 36, 54, 86, 118].indexOf(n) >= 0) return 'noble';
    if ([9, 17, 35, 53, 85, 117].indexOf(n) >= 0) return 'halogen';
    if ([5, 14, 32, 33, 51, 52].indexOf(n) >= 0) return 'metalloid';
    if ([1, 6, 7, 8, 15, 16, 34].indexOf(n) >= 0) return 'nonmetal';
    if (n >= 57 && n <= 71) return 'lanth';
    if (n >= 89 && n <= 103) return 'actin';
    if ([13, 31, 49, 50, 81, 82, 83, 84, 113, 114, 115, 116].indexOf(n) >= 0) return 'post';
    return 'trans';
  }
  var ECOL = { alkali: ['Alkali metals', '#f87171'], alkaline: ['Alkaline earth', '#fb923c'], trans: ['Transition metals', '#facc15'], post: ['Other metals', '#a3e635'], metalloid: ['Metalloids', '#2dd4bf'], nonmetal: ['Non-metals', '#38bdf8'], halogen: ['Halogens', '#818cf8'], noble: ['Noble gases', '#c084fc'], lanth: ['Lanthanides', '#f472b6'], actin: ['Actinides', '#fb7185'] };
  function epos(n) {
    if (n === 1) return [1, 1]; if (n === 2) return [1, 18]; if (n <= 4) return [2, n - 2]; if (n <= 10) return [2, n + 8];
    if (n <= 12) return [3, n - 10]; if (n <= 18) return [3, n]; if (n <= 36) return [4, n - 18]; if (n <= 54) return [5, n - 36];
    if (n <= 56) return [6, n - 54]; if (n <= 70) return [9, n - 54]; if (n <= 86) return [6, n - 68];
    if (n <= 88) return [7, n - 86]; if (n <= 102) return [10, n - 86]; return [7, n - 100];
  }
  var EFACT = { 1: 'Lightest element. Most of the universe is hydrogen. Stars burn it.', 2: 'Lighter than air and does not burn. Used in balloons.', 6: 'The basis of all life. Diamond and graphite are both carbon.', 7: 'About 78% of the air we breathe is nitrogen.', 8: 'We need it to breathe. About 21% of air.', 11: 'A soft metal that reacts violently with water. Table salt is NaCl.', 13: 'Light metal used in cans, foil and aircraft.', 14: 'Found in sand. Computer chips are made from silicon.', 17: 'Used to disinfect drinking water and swimming pools.', 20: 'Makes bones and teeth strong.', 26: 'The most-used metal. Steel is mostly iron. Blood carries oxygen using iron.', 29: 'A very good conductor of electricity. Used in wires.', 47: 'The best conductor of electricity. Used in jewellery.', 79: 'A precious yellow metal that does not rust.', 80: 'The only metal that is liquid at room temperature. Poisonous.', 82: 'A heavy, soft metal. Once used in pipes and paint, now avoided as it is toxic.', 92: 'A heavy radioactive element used as fuel in nuclear power.', 16: 'A yellow solid. Found near volcanoes. Used to make sulfuric acid.', 53: 'Needed by the thyroid gland. Added to table salt.', 15: 'Found in matchheads, bones and DNA.', 19: 'Found in bananas. Needed by nerves and muscles.', 30: 'Used to coat iron so it does not rust (galvanising).', 78: 'An expensive metal used in jewellery and catalytic converters.', 10: 'Glows red-orange in advertising signs.', 18: 'A very unreactive gas used inside light bulbs.' };
  reg('ptable', '⚛', 'Periodic Table', 'All 118 elements. Tap one for details, then try the quiz', function () {
    var mode = 'table', sel = null, qz = null;
    function render() {
      M.innerHTML = '';
      M.appendChild(head('⚛ Periodic Table', 'Tap an element to see its details. Slide sideways to see all 18 groups.'));
      M.appendChild(chipRow([['Table', 'table'], ['Quiz', 'quiz']], mode, function (m) { mode = m; qz = null; render(); }));
      if (mode === 'table') {
        var q = inp('Search name or symbol…'); M.appendChild(q);
        var info = card('<h3>Tap an element</h3><p class="mu">Atomic number, symbol, name and mass will show here.</p>');
        var wrap = E('div'); wrap.style.cssText = 'overflow-x:auto;padding-bottom:6px';
        var g = E('div'); g.style.cssText = 'display:grid;grid-template-columns:repeat(18,40px);grid-auto-rows:44px;gap:3px;width:max-content;min-width:100%';
        var tiles = [];
        EL.forEach(function (e) {
          var p = epos(e.n), c = ecat(e.n), b = E('button', ''); b.type = 'button'; b.dataset.n = e.n;
          b.style.cssText = 'grid-row:' + p[0] + ';grid-column:' + p[1] + ';border:1px solid ' + ECOL[c][1] + '88;background:' + ECOL[c][1] + '22;color:var(--t);border-radius:6px;font:inherit;font-size:13px;font-weight:700;padding:0;line-height:1.05;cursor:pointer';
          b.innerHTML = '<span style="font-size:8px;display:block;font-weight:400;opacity:.8">' + e.n + '</span>' + e.s;
          b.onclick = function () {
            sel = e.n; tiles.forEach(function (t) { t.style.outline = ''; }); b.style.outline = '2px solid #fff';
            info.innerHTML = '<h3 style="color:' + ECOL[c][1] + '">' + e.s + ' · ' + e.nm + '</h3><div class="grid3" style="margin:8px 0"><div class="st"><b>' + e.n + '</b><span>Atomic number</span></div><div class="st"><b>' + e.m + '</b><span>Atomic mass</span></div><div class="st"><b>' + ECOL[c][0].split(' ')[0] + '</b><span>Type</span></div></div><div class="mu">Group ' + (p[0] > 7 ? '—' : p[1]) + ' · Period ' + (p[0] > 7 ? (p[0] === 9 ? 6 : 7) : p[0]) + '</div>' + (EFACT[e.n] ? '<p style="margin-top:6px">' + EFACT[e.n] + '</p>' : '');
          };
          tiles.push(b); g.appendChild(b);
        });
        q.oninput = function () { var v = q.value.trim().toLowerCase(); tiles.forEach(function (t) { var e = EL[t.dataset.n - 1]; t.style.opacity = !v || e.nm.toLowerCase().indexOf(v) >= 0 || e.s.toLowerCase() === v ? 1 : .15; }); };
        wrap.appendChild(g); var wc = card(); wc.appendChild(wrap); M.appendChild(wc); M.appendChild(info);
        var lg = E('div', 'chips'); Object.keys(ECOL).forEach(function (k) { var s = E('span', 'chip', ECOL[k][0]); s.style.borderColor = ECOL[k][1]; lg.appendChild(s); }); M.appendChild(card()).appendChild(lg);
      } else {
        var bx = card(); M.appendChild(bx);
        if (!qz) qz = { i: 0, sc: 0, n: 10, set: shuf(EL.slice(0, 54)).slice(0, 10), kind: Math.random() < .5 ? 0 : 1 };
        (function nx() {
          if (qz.i >= qz.n) { bx.innerHTML = '<h3>Finished: ' + qz.sc + ' / ' + qz.n + '</h3>'; award(qz.sc, 'Element quiz', 'ptq'); bx.appendChild(btn('Again', function () { qz = null; render(); }, true)); return; }
          var e = qz.set[qz.i], wrong = shuf(EL.filter(function (x) { return x !== e; })).slice(0, 3), opts = shuf([e].concat(wrong));
          var asks = qz.i % 2 === 0; bx.innerHTML = '<div class="mu">Question ' + (qz.i + 1) + ' of ' + qz.n + ' · Score ' + qz.sc + '</div><h3>' + (asks ? 'What is the symbol of <b>' + e.nm + '</b>?' : 'Which element has the symbol <b>' + e.s + '</b>?') + '</h3>';
          opts.forEach(function (o) {
            var b = E('button', 'opt', asks ? o.s : o.nm); b.type = 'button';
            b.onclick = function () { var ok = o === e; if (ok) qz.sc++; [].forEach.call(bx.querySelectorAll('.opt'), function (x) { x.disabled = true; if (x.textContent === (asks ? e.s : e.nm)) x.classList.add('ok'); }); if (!ok) b.classList.add('no'); setTimeout(function () { qz.i++; nx(); }, 700); };
            bx.appendChild(b);
          });
        })();
      }
    }
    render();
  });

  /* ================= 3. MATH LAB ================= */
  function compile(s) {
    s = String(s).toLowerCase().replace(/\s+/g, '').replace(/π/g, 'pi').replace(/\^/g, '**').replace(/²/g, '**2').replace(/³/g, '**3');
    if (!s || s.length > 80 || !/^[0-9a-z+\-*\/().,]*$/.test(s)) return null;
    var ok = { x: 1, sin: 1, cos: 1, tan: 1, sqrt: 1, abs: 1, log: 1, ln: 1, exp: 1, pi: 1, e: 1, floor: 1, ceil: 1 };
    var ids = s.match(/[a-z]+/g) || [];
    for (var i = 0; i < ids.length; i++) if (!ok[ids[i]]) return null;
    s = s.replace(/(^|\()-/g, '$10-').replace(/(\d)(?=[a-z(])/g, '$1*').replace(/\)(?=[a-z0-9(])/g, ')*').replace(/(^|[^a-z])x(?=[0-9(])/g, '$1x*').replace(/(^|[^a-z])(pi|e)(?=x)/g, '$1$2*');
    s = s.replace(/[a-z]+/g, function (w) { return w === 'x' ? 'x' : w === 'pi' ? 'Math.PI' : w === 'e' ? 'Math.E' : w === 'ln' ? 'Math.log' : w === 'log' ? 'Math.log10' : 'Math.' + w; });
    try { var f = new Function('x', '"use strict";return (' + s + ')'); f(1); return f; } catch (e) { return null; }
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  reg('mathlab', '📐', 'Math Visual Lab', 'Graph plotter, fraction bars and geometry calculator', function () {
    var tab = 'graph';
    function render() {
      if (stopFn) { stopFn(); stopFn = null; } M.innerHTML = '';
      M.appendChild(head('📐 Math Visual Lab', 'See maths instead of just calculating it.'));
      M.appendChild(chipRow([['Graph plotter', 'graph'], ['Fractions', 'frac'], ['Geometry', 'geo']], tab, function (t) { tab = t; render(); }));
      if (tab === 'graph') graph(); else if (tab === 'frac') frac(); else geo();
    }
    function graph() {
      var c = card('<div class="mu">Type a formula using x. Examples: x^2, 2x+1, sin(x), sqrt(x), 1/x, abs(x)</div>');
      var f1 = inp('y = ', 'x^2'), f2 = inp('second graph (optional)', 'sin(x)');
      c.appendChild(f1); c.appendChild(f2); M.appendChild(c);
      var pr = E('div', 'chips'); ['x^2', '2x+1', 'sin(x)', 'x^3-3x', '1/x', 'sqrt(x)', 'abs(x)', 'cos(x)'].forEach(function (p) { var b = E('button', 'chip', p); b.onclick = function () { f1.value = p; st(); }; pr.appendChild(b); }); c.appendChild(pr);
      var cv = E('canvas'); cv.width = 720; cv.height = 520; cv.style.cursor = 'grab'; var cc = card(); cc.appendChild(cv); M.appendChild(cc);
      var msg = E('div', 'mu', 'Drag to move. Use the slider to zoom.'); cc.appendChild(msg);
      var z = E('input'); z.type = 'range'; z.min = 8; z.max = 120; z.value = 40; cc.appendChild(z);
      var s = { ox: 0, oy: 0, k: 40 }, x = cv.getContext('2d'), fa = null, fb = null;
      function st() { fa = compile(f1.value); fb = f2.value.trim() ? compile(f2.value) : null; msg.textContent = (f1.value && !fa) || (f2.value.trim() && !fb) ? '⚠ I cannot read that formula. Use x, + − * / ^ ( ) and sin cos tan sqrt abs log ln.' : 'Drag to move. Use the slider to zoom.'; draw(); }
      function draw() {
        var W = cv.width, H = cv.height, k = s.k; x.fillStyle = '#02040f'; x.fillRect(0, 0, W, H);
        var cx = W / 2 + s.ox, cy = H / 2 + s.oy, step = k < 18 ? 5 : k < 40 ? 2 : 1; if (k > 80) step = .5;
        x.lineWidth = 1; x.font = '16px system-ui'; x.fillStyle = '#7f8fb8'; x.textAlign = 'center';
        for (var u = Math.ceil((-cx) / k / step) * step; cx + u * k < W; u += step) { var px = cx + u * k; x.strokeStyle = u === 0 ? '#ffffff88' : '#ffffff14'; x.beginPath(); x.moveTo(px, 0); x.lineTo(px, H); x.stroke(); if (u !== 0) x.fillText(+u.toFixed(2), px, Math.min(H - 6, Math.max(18, cy + 18))); }
        x.textAlign = 'right';
        for (var v = Math.ceil((cy - H) / k / step) * step; cy - v * k > 0; v += step) { var py = cy - v * k; x.strokeStyle = v === 0 ? '#ffffff88' : '#ffffff14'; x.beginPath(); x.moveTo(0, py); x.lineTo(W, py); x.stroke(); if (v !== 0) x.fillText(+v.toFixed(2), Math.min(W - 6, Math.max(40, cx - 6)), py + 5); }
        [[fa, '#4de1ff'], [fb, '#f472b6']].forEach(function (g) {
          if (!g[0]) return; x.strokeStyle = g[1]; x.lineWidth = 3; x.beginPath(); var pen = false, last = 0;
          for (var i = 0; i <= W; i += 2) {
            var X = (i - cx) / k, Y; try { Y = g[0](X); } catch (e) { Y = NaN; }
            if (typeof Y !== 'number' || !isFinite(Y) || Math.abs(Y) > 1e5) { pen = false; continue; }
            var yy = cy - Y * k; if (pen && Math.abs(yy - last) > H) pen = false;
            if (!pen) { x.moveTo(i, yy); pen = true; } else x.lineTo(i, yy); last = yy;
          } x.stroke();
        });
      }
      var drag = false, lx = 0, ly = 0;
      cv.onpointerdown = function (e) { drag = true; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; };
      cv.onpointermove = function (e) { if (!drag) return; var r = cv.getBoundingClientRect(), sc = cv.width / r.width; s.ox += (e.clientX - lx) * sc; s.oy += (e.clientY - ly) * sc; lx = e.clientX; ly = e.clientY; draw(); };
      cv.onpointerup = cv.onpointercancel = function () { drag = false; cv.style.cursor = 'grab'; };
      z.oninput = function () { s.k = +z.value; draw(); }; f1.oninput = f2.oninput = st; st();
      cv.addEventListener('wheel', function (e) { e.preventDefault(); s.k = Math.max(8, Math.min(120, s.k * (e.deltaY < 0 ? 1.1 : .9))); z.value = s.k; draw(); }, { passive: false });
    }
    function frac() {
      var c = card('<div class="mu">Enter two fractions and pick an operation.</div>'); M.appendChild(c);
      var r = E('div'); r.style.cssText = 'display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center;margin:8px 0';
      function fr() { var w = E('div'); w.style.cssText = 'display:grid;gap:4px'; var a = inp('top', 1, 'number'), b = inp('bottom', 2, 'number'); a.style.marginBottom = b.style.marginBottom = '0'; a.min = 0; b.min = 1; w.appendChild(a); w.appendChild(b); w.a = a; w.b = b; return w; }
      var A = fr(), B = fr(), op = E('select'); ['+', '−', '×', '÷'].forEach(function (o) { var p = E('option', '', o); p.value = o; op.appendChild(p); }); op.style.width = '64px';
      r.appendChild(A); r.appendChild(op); r.appendChild(B); c.appendChild(r);
      var out = card(); M.appendChild(out);
      function bar(n, d, col) { var w = E('div'); w.style.cssText = 'display:flex;height:26px;border-radius:8px;overflow:hidden;border:1px solid #ffffff33;margin:4px 0'; var dd = Math.max(1, Math.min(24, d)); for (var i = 0; i < dd; i++) { var s = E('div'); s.style.cssText = 'flex:1;border-right:1px solid #00000055;background:' + (i < n * dd / d ? col : 'transparent'); w.appendChild(s); } return w; }
      function calc() {
        var a = Math.round(+A.a.value), b = Math.round(+A.b.value), cN = Math.round(+B.a.value), d = Math.round(+B.b.value), o = op.value;
        out.innerHTML = ''; if (!(b > 0 && d > 0) || a < 0 || cN < 0 || a > 999 || b > 999 || cN > 999 || d > 999) { out.innerHTML = '<p class="mu">Use whole numbers. The bottom number must be 1 or more.</p>'; return; }
        var n, m; if (o === '+') { n = a * d + cN * b; m = b * d; } else if (o === '−') { n = a * d - cN * b; m = b * d; } else if (o === '×') { n = a * cN; m = b * d; } else { if (cN === 0) { out.innerHTML = '<p class="mu">You cannot divide by zero.</p>'; return; } n = a * d; m = b * cN; }
        var g = gcd(n, m); n /= g; m /= g; if (m < 0) { n = -n; m = -m; }
        out.innerHTML = '<div class="mu">' + a + '/' + b + ' ' + o + ' ' + cN + '/' + d + '</div><h2>= ' + (m === 1 ? n : n + '/' + m) + '</h2><div class="mu">Decimal: ' + +(n / m).toFixed(4) + (Math.abs(n) > m && m > 1 ? ' · Mixed: ' + (n < 0 ? '-' : '') + Math.floor(Math.abs(n) / m) + ' ' + (Math.abs(n) % m) + '/' + m : '') + '</div>';
        out.appendChild(E('div', 'mu', 'First')); out.appendChild(bar(Math.min(a, b), b, '#4de1ff')); out.appendChild(E('div', 'mu', 'Second')); out.appendChild(bar(Math.min(cN, d), d, '#f472b6'));
        if (n >= 0) { out.appendChild(E('div', 'mu', 'Answer (shown up to 1 whole)')); out.appendChild(bar(Math.min(n, m), m, '#34d399')); }
      }
      [A.a, A.b, B.a, B.b].forEach(function (i) { i.oninput = calc; }); op.onchange = calc; calc();
    }
    function geo() {
      var SH = [['Rectangle', [['Length', 8], ['Width', 5]], function (v) { return ['Area = length × width = ' + v[0] * v[1], 'Perimeter = 2 × (l + w) = ' + 2 * (v[0] + v[1])]; }],
      ['Square', [['Side', 6]], function (v) { return ['Area = side² = ' + v[0] * v[0], 'Perimeter = 4 × side = ' + 4 * v[0]]; }],
      ['Triangle', [['Base', 10], ['Height', 6]], function (v) { return ['Area = ½ × base × height = ' + v[0] * v[1] / 2]; }],
      ['Circle', [['Radius', 7]], function (v) { return ['Area = π r² = ' + +(Math.PI * v[0] * v[0]).toFixed(2), 'Circumference = 2 π r = ' + +(2 * Math.PI * v[0]).toFixed(2)]; }],
      ['Trapezium', [['Parallel side a', 8], ['Parallel side b', 5], ['Height', 4]], function (v) { return ['Area = ½ (a + b) × h = ' + (v[0] + v[1]) * v[2] / 2]; }],
      ['Cube', [['Side', 4]], function (v) { return ['Volume = side³ = ' + Math.pow(v[0], 3), 'Surface area = 6 × side² = ' + 6 * v[0] * v[0]]; }],
      ['Cylinder', [['Radius', 3], ['Height', 10]], function (v) { return ['Volume = π r² h = ' + +(Math.PI * v[0] * v[0] * v[1]).toFixed(2), 'Curved surface = 2 π r h = ' + +(2 * Math.PI * v[0] * v[1]).toFixed(2)]; }],
      ['Sphere', [['Radius', 5]], function (v) { return ['Volume = 4/3 π r³ = ' + +(4 / 3 * Math.PI * Math.pow(v[0], 3)).toFixed(2), 'Surface area = 4 π r² = ' + +(4 * Math.PI * v[0] * v[0]).toFixed(2)]; }]];
      var cur = 0, c = card(); M.appendChild(c); var out = card(); M.appendChild(out);
      function show() {
        c.innerHTML = ''; c.appendChild(chipRow(SH.map(function (s, i) { return [s[0], i]; }), cur, function (i) { cur = i; show(); }));
        var ins = SH[cur][1].map(function (f) { var i = inp(f[0], f[1], 'number'); i.min = 0; var w = E('div'); w.appendChild(E('div', 'mu', f[0])); w.appendChild(i); c.appendChild(w); i.oninput = calc; return i; });
        function calc() { var v = ins.map(function (i) { return Math.max(0, +i.value || 0); }); out.innerHTML = '<h3>' + SH[cur][0] + '</h3>' + SH[cur][2](v).map(function (l) { return '<div class="row"><span>' + l + '</span></div>'; }).join('') + '<div class="mu" style="margin-top:6px">Units: use the same unit for every side (cm gives cm², cm³).</div>'; }
        calc();
      }
      show();
    }
    render();
  });

  /* ================= 4. EXAM MODE ================= */
  reg('exam', '📝', 'Exam Mode', 'Timed test with score, weak topics and answer review', function () {
    var subs = ['Mixed'].concat(Object.keys(realQ().reduce(function (a, q) { a[q[0]] = 1; return a; }, {})));
    var cfg = { s: 'Mixed', n: 10 };
    function setup() {
      M.innerHTML = ''; M.appendChild(head('📝 Exam Mode', 'Answer every question before the timer ends. You see the result at the end, like a real exam.'));
      var c = card('<h3>Subject</h3>'); c.appendChild(chipRow(subs.map(function (s) { return [s, s]; }), cfg.s, function (s) { cfg.s = s; setup(); }));
      c.appendChild(E('h3', '', 'Number of questions')); c.appendChild(chipRow([['10', 10], ['20', 20], ['30', 30]], cfg.n, function (n) { cfg.n = n; setup(); }));
      c.appendChild(E('p', 'mu', 'Time: 45 seconds per question. No answers are shown until you finish.')); c.appendChild(btn('Start exam', start, true)); M.appendChild(c);
      var h = J('ex', []); if (h.length) { var hc = card('<h3>Recent results</h3>'); h.slice(0, 5).forEach(function (r) { hc.innerHTML += '<div class="row"><span>' + r.d + ' · ' + esc(r.s) + '</span><b>' + r.sc + '/' + r.n + ' (' + r.p + '%)</b></div>'; }); M.appendChild(hc); }
    }
    function start() {
      var pool = realQ().filter(function (q) { return cfg.s === 'Mixed' || q[0] === cfg.s; }), qs = shuf(pool).slice(0, Math.min(cfg.n, pool.length));
      if (!qs.length) { toast('No questions'); return; }
      var ans = qs.map(function () { return -1; }), i = 0, left = qs.length * 45, tm;
      var order = qs.map(function (q) { return shuf([0, 1, 2, 3].slice(0, q[3].length)); });
      function fin() { clearInterval(tm); stopFn = null; result(qs, ans, order); }
      function show() {
        M.innerHTML = ''; var q = qs[i], c = card();
        var top = E('div'); top.style.cssText = 'display:flex;justify-content:space-between;align-items:center'; var t = E('b', '', ''); var pc = E('span', 'mu', 'Question ' + (i + 1) + ' / ' + qs.length); top.appendChild(pc); top.appendChild(t); c.appendChild(top);
        function tick() { t.textContent = '⏱ ' + Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2); t.style.color = left < 30 ? 'var(--r,#f87171)' : 'var(--t)'; }
        tick(); var bar = E('div', 'bar'); bar.innerHTML = '<i style="width:' + (i + 1) / qs.length * 100 + '%"></i>'; c.appendChild(bar);
        c.appendChild(E('h3', '', q[2]));
        order[i].forEach(function (oi) { var b = E('button', 'opt', q[3][oi]); b.type = 'button'; if (ans[i] === oi) b.style.borderColor = 'var(--c)'; b.onclick = function () { ans[i] = oi; show(); }; c.appendChild(b); });
        var nv = E('div'); nv.style.marginTop = '8px';
        if (i > 0) nv.appendChild(btn('← Back', function () { i--; show(); }));
        if (i < qs.length - 1) nv.appendChild(btn('Next →', function () { i++; show(); }, true)); else nv.appendChild(btn('Finish exam', function () { if (ans.indexOf(-1) < 0 || confirm('Some questions are not answered. Finish anyway?')) fin(); }, true));
        c.appendChild(nv); M.appendChild(c);
        var dots = card(); dots.style.padding = '10px'; var dg = E('div', 'chips'); qs.forEach(function (_, k) { var d = E('button', 'chip' + (k === i ? ' on' : ''), k + 1); d.style.opacity = ans[k] >= 0 ? 1 : .55; d.onclick = function () { i = k; show(); }; dg.appendChild(d); }); dots.appendChild(dg); M.appendChild(dots);
        if (stopFn) stopFn(); clearInterval(tm); tm = setInterval(function () { left--; if (left <= 0) { fin(); return; } var tt = M.querySelector('b'); if (tt) { tick2(tt); } }, 1000);
        function tick2(tt) { tt.textContent = '⏱ ' + Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2); tt.style.color = left < 30 ? '#f87171' : ''; }
        stopFn = function () { clearInterval(tm); };
      }
      show();
    }
    function result(qs, ans, order) {
      var sc = 0, by = {}; qs.forEach(function (q, k) { var ok = ans[k] === q[4]; if (ok) sc++; by[q[0]] = by[q[0]] || [0, 0]; by[q[0]][1]++; if (ok) by[q[0]][0]++; });
      var p = Math.round(sc / qs.length * 100); var h = J('ex', []); var d = new Date(); h.unshift({ d: d.getDate() + '/' + (d.getMonth() + 1), s: cfg.s, sc: sc, n: qs.length, p: p }); S('ex', h.slice(0, 20));
      if (p > J('exb', 0)) S('exb', p); award(Math.max(2, sc * 2), 'Exam ' + p + '%', 'exam');
      M.innerHTML = ''; var c = card('<h2>Result</h2><div class="grid3"><div class="st"><b>' + sc + '/' + qs.length + '</b><span>Score</span></div><div class="st"><b>' + p + '%</b><span>Percent</span></div><div class="st"><b>' + (p >= 80 ? 'A' : p >= 60 ? 'B' : p >= 40 ? 'C' : 'D') + '</b><span>Grade</span></div></div>');
      var ks = Object.keys(by); c.innerHTML += '<h3>By subject</h3>'; ks.forEach(function (k) { var r = by[k], pp = Math.round(r[0] / r[1] * 100); c.innerHTML += '<div class="row"><span>' + esc(k) + '</span><b>' + r[0] + '/' + r[1] + '</b></div><div class="bar"><i style="width:' + pp + '%"></i></div>'; });
      var weak = ks.filter(function (k) { return by[k][0] / by[k][1] < .6; }); c.innerHTML += weak.length ? '<p>📌 Practise more: <b>' + weak.map(esc).join(', ') + '</b></p>' : '<p>👏 No weak subject in this test.</p>';
      c.appendChild(btn('New exam', setup, true)); M.appendChild(c);
      var rv = card('<h3>Review your answers</h3>');
      qs.forEach(function (q, k) { var ok = ans[k] === q[4]; var d = E('div'); d.style.cssText = 'padding:10px 0;border-top:1px solid #ffffff14'; d.innerHTML = '<div>' + (ok ? '✅' : '❌') + ' <b>' + esc(q[2]) + '</b></div><div class="mu">Your answer: ' + (ans[k] >= 0 ? esc(q[3][ans[k]]) : 'not answered') + (ok ? '' : ' · Correct: <b>' + esc(q[3][q[4]]) + '</b>') + '</div>' + (q[5] ? '<div class="mu">' + esc(q[5]) + '</div>' : ''); rv.appendChild(d); });
      M.appendChild(rv);
    }
    setup();
  });

  /* ================= 5. DAILY CHALLENGE ================= */
  reg('daily5', '📅', 'Daily Challenge', 'Five new questions every day. Same for everyone. Keep your streak', function () {
    var key = today(), D = J('dc', { h: {} }); D.h = D.h || {};
    function streak() { var n = 0, t = Date.now(); if (D.h[dkey(t)] == null) t -= 864e5; while (D.h[dkey(t)] != null) { n++; t -= 864e5; } return n; }
    function strip() {
      var c = E('div', 'grid3'); c.style.gridTemplateColumns = 'repeat(7,1fr)';
      for (var k = 6; k >= 0; k--) { var t = Date.now() - k * 864e5, v = D.h[dkey(t)], s = E('div', 'st'); s.innerHTML = '<b style="font-size:16px">' + (v != null ? '✅' : '·') + '</b><span>' + ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][new Date(t).getDay()] + '</span>'; c.appendChild(s); } return c;
    }
    M.appendChild(head('📅 Daily Challenge', 'Today: ' + key.split('-').reverse().join('/') + ' · Streak: 🔥 ' + streak()));
    var r = rng(hash('nexora' + key)), pool = realQ().slice(), qs = [];
    for (var i = 0; i < 5 && pool.length; i++) qs.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    var bx = card(); M.appendChild(bx); var sc = M.appendChild(card('<h3>This week</h3>')); sc.appendChild(strip());
    if (D.h[key] != null) { bx.innerHTML = '<h3>✅ Done for today</h3><p>You scored <b>' + D.h[key] + ' / 5</b>. A new challenge arrives tomorrow.</p>'; return; }
    var n = 0, right = 0;
    (function nx() {
      if (n >= qs.length) { D.h[key] = right; S('dc', D); award(20 + right * 2, 'Daily challenge ' + right + '/5', 'daily'); bx.innerHTML = '<h3>Finished: ' + right + ' / 5</h3><p>+' + (20 + right * 2) + ' XP. Streak: 🔥 ' + streak() + '</p>'; sc.innerHTML = '<h3>This week</h3>'; sc.appendChild(strip()); return; }
      var q = qs[n], o = shuf([0, 1, 2, 3].slice(0, q[3].length)); bx.innerHTML = '<div class="mu">Question ' + (n + 1) + ' / 5 · ' + esc(q[0]) + '</div><h3>' + esc(q[2]) + '</h3>';
      o.forEach(function (oi) { var b = E('button', 'opt', q[3][oi]); b.type = 'button'; b.onclick = function () { var ok = oi === q[4]; if (ok) right++; [].forEach.call(bx.querySelectorAll('.opt'), function (x) { x.disabled = true; }); b.classList.add(ok ? 'ok' : 'no'); if (!ok) [].forEach.call(bx.querySelectorAll('.opt'), function (x) { if (x.textContent === q[3][q[4]]) x.classList.add('ok'); }); if (q[5]) bx.appendChild(E('p', 'mu', q[5])); var nb = btn(n === 4 ? 'Finish' : 'Next', function () { n++; nx(); }, true); bx.appendChild(nb); }; bx.appendChild(b); });
    })();
  });

  /* ================= 6. CERTIFICATES ================= */
  var CERTS = [
    ['lvl5', '🌟', 'Level 5 Learner', 'Reach level 5', function () { return lv(P.xp) >= 5; }, function () { return 'Level ' + lv(P.xp) + ' of 5'; }],
    ['lvl10', '🚀', 'Level 10 Champion', 'Reach level 10', function () { return lv(P.xp) >= 10; }, function () { return 'Level ' + lv(P.xp) + ' of 10'; }],
    ['q50', '🧠', 'Quiz Master', 'Answer 50 questions correctly', function () { return (P.stats.correct || 0) >= 50; }, function () { return (P.stats.correct || 0) + ' of 50'; }],
    ['exa', '📝', 'Exam Ace', 'Score 80% or more in Exam Mode', function () { return J('exb', 0) >= 80; }, function () { return 'Best ' + J('exb', 0) + '% of 80%'; }],
    ['typ', '⌨', 'Speed Typist', 'Type 30 words per minute', function () { return J('tyb', 0) >= 30; }, function () { return 'Best ' + J('tyb', 0) + ' of 30 WPM'; }],
    ['st7', '🔥', 'Consistent Learner', 'Keep a 7-day streak', function () { return P.streak >= 7; }, function () { return P.streak + ' of 7 days'; }],
    ['dch', '📅', 'Daily Champion', 'Finish 5 daily challenges', function () { return Object.keys(J('dc', { h: {} }).h || {}).length >= 5; }, function () { return Object.keys(J('dc', { h: {} }).h || {}).length + ' of 5'; }]
  ];
  function drawCert(cv, name, title, why) {
    var x = cv.getContext('2d'), W = cv.width = 1200, H = cv.height = 850;
    var g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0a1030'); g.addColorStop(1, '#2a1260'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#fbbf24'; x.lineWidth = 8; x.strokeRect(30, 30, W - 60, H - 60); x.lineWidth = 2; x.strokeRect(50, 50, W - 100, H - 100);
    x.textAlign = 'center'; x.fillStyle = '#4de1ff'; x.font = '700 40px system-ui,sans-serif'; x.fillText('NEXORA', W / 2, 130);
    x.fillStyle = '#b8c4ff'; x.font = '24px system-ui,sans-serif'; x.fillText('Learn Beyond Limits.', W / 2, 170);
    x.fillStyle = '#fbbf24'; x.font = '700 52px Georgia,serif'; x.fillText('CERTIFICATE OF ACHIEVEMENT', W / 2, 270);
    x.fillStyle = '#c9d3ff'; x.font = 'italic 28px Georgia,serif'; x.fillText('This is proudly presented to', W / 2, 345);
    var fs = 84; x.font = '700 ' + fs + 'px Georgia,serif'; while (x.measureText(name).width > W - 240 && fs > 30) { fs -= 4; x.font = '700 ' + fs + 'px Georgia,serif'; }
    x.fillStyle = '#fff'; x.fillText(name, W / 2, 450); x.strokeStyle = '#fbbf2488'; x.lineWidth = 2; x.beginPath(); x.moveTo(250, 480); x.lineTo(W - 250, 480); x.stroke();
    x.fillStyle = '#c9d3ff'; x.font = '28px Georgia,serif'; x.fillText('for earning the title', W / 2, 545);
    x.fillStyle = '#4de1ff'; x.font = '700 54px system-ui,sans-serif'; x.fillText(title, W / 2, 620);
    x.fillStyle = '#9fb0e8'; x.font = '24px system-ui,sans-serif'; x.fillText(why, W / 2, 665);
    var d = new Date(); x.fillStyle = '#c9d3ff'; x.font = '22px system-ui,sans-serif'; x.textAlign = 'left'; x.fillText('Date: ' + d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(), 110, 745);
    x.textAlign = 'right'; x.fillText('ashik-mangalan.github.io', W - 110, 745);
    x.beginPath(); x.arc(W / 2, 745, 48, 0, 7); x.fillStyle = '#fbbf24'; x.fill(); x.fillStyle = '#2a1260'; x.textAlign = 'center'; x.font = '700 44px system-ui,sans-serif'; x.fillText('★', W / 2, 760);
  }
  reg('certs', '🏆', 'Certificates', 'Earn titles and download a certificate with your name', function () {
    M.appendChild(head('🏆 Certificates', 'Reach a goal, then create a certificate with your name. Save it as a picture.'));
    var out = E('div');
    CERTS.forEach(function (c) {
      var ok = c[4](), r = E('div', 'card'); r.style.opacity = ok ? 1 : .6;
      r.innerHTML = '<div style="display:flex;gap:12px;align-items:center"><div style="font-size:32px">' + (ok ? c[1] : '🔒') + '</div><div style="flex:1"><b>' + c[2] + '</b><div class="mu">' + c[3] + ' · ' + c[5]() + '</div></div></div>';
      if (ok) r.appendChild(btn('Create certificate', function () {
        out.innerHTML = ''; var box = card('<h3>' + c[2] + '</h3>'); var ni = inp('Your name', P.name || ''); ni.maxLength = 40; box.appendChild(ni);
        var cv = E('canvas'); cv.style.marginTop = '8px'; box.appendChild(cv);
        function dr() { drawCert(cv, ni.value.trim() || 'NEXORA Learner', c[2], c[3]); } ni.oninput = dr; dr();
        box.appendChild(btn('⬇ Save picture', function () { var a = document.createElement('a'); a.download = 'NEXORA-' + c[0] + '.png'; a.href = cv.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove(); }, true));
        out.appendChild(box); box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, true));
      M.appendChild(r);
    }); M.appendChild(out);
  });

  /* ================= 7. TYPING TUTOR ================= */
  var TYP = {
    en: ['Practice makes a person perfect.', 'The quick brown fox jumps over the lazy dog.', 'Reading every day makes your mind strong and your words rich.', 'Kerala is a land of backwaters, hills, beaches and kind people.', 'A small step taken every day brings you a long way in a year.', 'Science helps us understand how the world works around us.', 'Good habits are built slowly, one day at a time.', 'Learning never exhausts the mind, it only makes it grow.'],
    ml: ['കേരളം ദൈവത്തിന്റെ സ്വന്തം നാടാണ്.', 'അറിവാണ് ഏറ്റവും വലിയ സമ്പത്ത്.', 'ഇന്ന് ഞാൻ പുതിയ കാര്യങ്ങൾ പഠിച്ചു.', 'എല്ലാവർക്കും നല്ല നമസ്കാരം.', 'വായിച്ചാൽ വളരും, വായിച്ചില്ലെങ്കിൽ വളയും.']
  };
  reg('typing', '⌨', 'Typing Tutor', 'Practise typing in English or Malayalam. See speed and accuracy', function () {
    var lang = J('tylang', 'en'), len = 60;
    function render() {
      if (stopFn) { stopFn(); stopFn = null; } M.innerHTML = '';
      M.appendChild(head('⌨ Typing Tutor', 'Type the sentence shown. The timer starts when you press the first key.'));
      M.appendChild(chipRow([['English', 'en'], ['മലയാളം', 'ml']], lang, function (l) { lang = l; S('tylang', l); render(); }));
      var best = card('<div class="grid3"><div class="st"><b>' + J('tyb', 0) + '</b><span>Best WPM (English)</span></div><div class="st"><b>' + J('tym', 0) + '</b><span>Best WPM (Malayalam)</span></div><div class="st"><b>' + (J('tyn', 0)) + '</b><span>Tests done</span></div></div>'); M.appendChild(best);
      var c = card(), txt = TYP[lang][Math.floor(Math.random() * TYP[lang].length)], started = 0, done = false, tm = null;
      var disp = E('div'); disp.style.cssText = 'font-size:20px;line-height:1.7;margin:6px 0;word-break:break-word;font-family:system-ui,sans-serif';
      var spans = []; Array.from(txt).forEach(function (ch) { var s = E('span', '', ch); spans.push(s); disp.appendChild(s); });
      var chars = Array.from(txt);
      var inpt = E('input'); inpt.placeholder = 'Start typing here…'; inpt.autocomplete = 'off'; inpt.autocapitalize = 'off'; inpt.spellcheck = false;
      var live = E('div', 'mu', 'WPM 0 · Accuracy 100% · ' + len + 's'), res = E('div');
      c.appendChild(disp); c.appendChild(inpt); c.appendChild(live); c.appendChild(res); M.appendChild(c);
      function stats(typed) { var ok = 0; for (var i = 0; i < typed.length; i++) if (typed[i] === chars[i]) ok++; var el = Math.max(1, (Date.now() - started) / 1000); return { wpm: Math.round(ok / 5 / (el / 60)), acc: typed.length ? Math.round(ok / typed.length * 100) : 100, ok: ok, el: el }; }
      function paint(typed) { spans.forEach(function (s, i) { s.style.cssText = i < typed.length ? (typed[i] === chars[i] ? 'color:#34d399' : 'color:#fff;background:#f87171;border-radius:3px') : (i === typed.length ? 'border-bottom:2px solid var(--c)' : 'opacity:.7'); }); }
      function finish() {
        if (done) return; done = true; clearInterval(tm); stopFn = null; inpt.disabled = true; var typed = Array.from(inpt.value), s = stats(typed);
        var key = lang === 'en' ? 'tyb' : 'tym', nb = s.wpm > J(key, 0) && s.acc >= 80; if (nb) S(key, s.wpm); S('tyn', J('tyn', 0) + 1); award(Math.min(15, 3 + Math.floor(s.wpm / 5)), 'Typing ' + s.wpm + ' WPM', 'typing');
        res.innerHTML = '<h3>' + s.wpm + ' WPM · ' + s.acc + '% accuracy' + (nb ? ' 🎉 New best!' : '') + '</h3><p class="mu">Speed counts only correct letters. Accuracy under 80% does not set a new best.</p>';
        res.appendChild(btn('Next sentence', render, true));
      }
      inpt.oninput = function () {
        if (done) return; var typed = Array.from(inpt.value);
        if (!started) { started = Date.now(); tm = setInterval(function () { var left = len - Math.floor((Date.now() - started) / 1000); var t = Array.from(inpt.value), s = stats(t); live.textContent = 'WPM ' + s.wpm + ' · Accuracy ' + s.acc + '% · ' + Math.max(0, left) + 's'; if (left <= 0) finish(); }, 500); stopFn = function () { clearInterval(tm); }; }
        paint(typed); var s = stats(typed); live.textContent = 'WPM ' + s.wpm + ' · Accuracy ' + s.acc + '%';
        if (typed.length >= chars.length) finish();
      };
      paint([]);
    }
    render();
  });

  /* ================= 8. KERALA HUB ================= */
  var KD = [
    ['Thiruvananthapuram', 'Thiruvananthapuram', 'The state capital. Home of Technopark, the Secretariat and the Padmanabhaswamy Temple.'],
    ['Kollam', 'Kollam', 'Famous for the cashew industry and the Ashtamudi Lake.'],
    ['Pathanamthitta', 'Pathanamthitta', 'Home of the Sabarimala temple and the Aranmula boat race and mirror.'],
    ['Alappuzha', 'Alappuzha', 'Known for backwaters, houseboats and the Nehru Trophy Boat Race.'],
    ['Kottayam', 'Kottayam', 'Called the land of letters, latex and lakes. Kumarakom is here.'],
    ['Idukki', 'Painavu', 'Hilly district with the Idukki arch dam and the tea hills of Munnar.'],
    ['Ernakulam', 'Kakkanad', 'Home of Kochi, the main port and commercial centre with Kochi Metro.'],
    ['Thrissur', 'Thrissur', 'The cultural capital of Kerala, famous for Thrissur Pooram.'],
    ['Palakkad', 'Palakkad', 'The rice bowl of Kerala. The Palakkad Gap and Silent Valley are here.'],
    ['Malappuram', 'Malappuram', 'The district with the largest population in Kerala. Home of Calicut International Airport.'],
    ['Kozhikode', 'Kozhikode', 'The City of Spices. Vasco da Gama landed near here in 1498.'],
    ['Wayanad', 'Kalpetta', 'Green hill district known for spices, coffee and the Edakkal caves.'],
    ['Kannur', 'Kannur', 'Famous for Theyyam, handlooms and St. Angelo Fort.'],
    ['Kasaragod', 'Kasaragod', 'The northernmost district, with Bekal Fort.']
  ];
  var KT = [['1498', 'Vasco da Gama reaches Kappad near Kozhikode.'], ['1741', 'Battle of Colachel: Travancore defeats the Dutch.'], ['1819', 'Kerala Varma and the early reforms of the royal houses begin to change schooling.'], ['1888', 'Sree Narayana Guru consecrates the Shiva idol at Aruvippuram.'], ['1924', 'Vaikom Satyagraha for temple-road entry begins.'], ['1936', 'Temple Entry Proclamation in Travancore.'], ['1956', 'The state of Kerala is formed on 1 November.'], ['1957', 'The first elected Communist government in the world to come through elections, led by E. M. S. Namboodiripad.'], ['1991', 'Kerala is declared India\'s first fully literate state.'], ['2017', 'Kochi Metro starts running.']];
  var KP = [['Sree Narayana Guru', 'Social reformer (1856-1928). "One caste, one religion, one god for man."'], ['Ayyankali', 'Leader who fought for the rights and education of oppressed communities.'], ['Raja Ravi Varma', 'Famous painter (1848-1906) known for oil paintings of Indian stories.'], ['Kumaran Asan', 'Poet of the Malayalam language. Author of "Veena Poovu".'], ['Thunchaththu Ezhuthachan', 'Called the father of the Malayalam language. Wrote the Malayalam Ramayana.'], ['Vaikom Muhammad Basheer', 'Celebrated Malayalam writer, known for simple and warm stories.'], ['K. R. Narayanan', 'Became President of India. Born in Kerala.'], ['Fathima Beevi', 'The first woman judge of the Supreme Court of India. From Kerala.'], ['Anna Chandy', 'First woman judge of a High Court in India.']];
  reg('kerala', '🌴', 'Kerala Hub', 'Districts, timeline, great people and a Kerala quiz', function () {
    var tab = 'dist', qz = null;
    function render() {
      M.innerHTML = ''; M.appendChild(head('🌴 Kerala Hub', 'Learn about our state. Always check exact facts with your school textbook.'));
      M.appendChild(chipRow([['Districts', 'dist'], ['Timeline', 'time'], ['People', 'ppl'], ['Quiz', 'quiz']], tab, function (t) { tab = t; qz = null; render(); }));
      var c = card(); M.appendChild(c);
      if (tab === 'dist') {
        c.innerHTML = '<div class="mu">14 districts. Tap one to open.</div>';
        KD.forEach(function (d, i) { var b = E('button', 'opt'); b.type = 'button'; b.innerHTML = '<b>' + (i + 1) + '. ' + d[0] + '</b><div class="mu">Headquarters: ' + d[1] + '</div><div class="kx" hidden style="margin-top:4px">' + d[2] + '</div>'; b.onclick = function () { var x = b.querySelector('.kx'); x.hidden = !x.hidden; }; c.appendChild(b); });
      } else if (tab === 'time') {
        KT.forEach(function (t) { c.innerHTML += '<div class="row"><b style="min-width:52px;color:var(--c)">' + t[0] + '</b><span>' + t[1] + '</span></div>'; });
      } else if (tab === 'ppl') {
        KP.forEach(function (p) { c.innerHTML += '<div style="padding:8px 0;border-bottom:1px solid #ffffff12"><b>' + p[0] + '</b><div class="mu">' + p[1] + '</div></div>'; });
      } else {
        if (!qz) { var qs = []; shuf(KD).slice(0, 10).forEach(function (d, i) { if (i % 2) { qs.push({ q: 'Which district is described: "' + d[2].split('.')[0] + '"?', a: d[0], o: shuf(KD.filter(function (x) { return x !== d; })).slice(0, 3).map(function (x) { return x[0]; }) }); } else { qs.push({ q: 'What is the headquarters of ' + d[0] + ' district?', a: d[1], o: shuf(KD.filter(function (x) { return x[1] !== d[1]; })).slice(0, 3).map(function (x) { return x[1]; }) }); } }); qz = { i: 0, s: 0, qs: qs }; }
        (function nx() {
          if (qz.i >= qz.qs.length) { c.innerHTML = '<h3>Score: ' + qz.s + ' / ' + qz.qs.length + '</h3>'; award(qz.s, 'Kerala quiz', 'kq'); c.appendChild(btn('Play again', function () { qz = null; render(); }, true)); return; }
          var q = qz.qs[qz.i]; c.innerHTML = '<div class="mu">Question ' + (qz.i + 1) + ' / ' + qz.qs.length + ' · Score ' + qz.s + '</div><h3>' + esc(q.q) + '</h3>';
          shuf([q.a].concat(q.o)).forEach(function (o) { var b = E('button', 'opt', o); b.type = 'button'; b.onclick = function () { var ok = o === q.a; if (ok) qz.s++; [].forEach.call(c.querySelectorAll('.opt'), function (x) { x.disabled = true; if (x.textContent === q.a) x.classList.add('ok'); }); if (!ok) b.classList.add('no'); setTimeout(function () { qz.i++; nx(); }, 800); }; c.appendChild(b); });
        })();
      }
      if (tab !== 'quiz') { var sf = card('<h3>State symbols</h3><div class="row"><span>Animal</span><b>Indian elephant</b></div><div class="row"><span>Bird</span><b>Great hornbill</b></div><div class="row"><span>Tree</span><b>Coconut palm</b></div><div class="row"><span>Flower</span><b>Kanikonna (golden shower)</b></div><div class="row"><span>Fish</span><b>Karimeen (pearl spot)</b></div>'); M.appendChild(sf); }
    }
    render();
  });

  /* ================= 9. NOTES + MIND MAP ================= */
  reg('notes', '📒', 'Notes & Mind Map', 'Write study notes. Draw a mind map and save it as a picture', function () {
    var tab = 'notes', open = null;
    function render() {
      if (stopFn) { stopFn(); stopFn = null; } M.innerHTML = '';
      M.appendChild(head('📒 Notes & Mind Map', 'Everything is saved on this device.'));
      M.appendChild(chipRow([['Notes', 'notes'], ['Mind map', 'mm']], tab, function (t) { tab = t; open = null; render(); }));
      if (tab === 'notes') notes(); else mm();
    }
    function notes() {
      var N = J('nt', []);
      if (open != null) {
        var n = N.filter(function (x) { return x.id === open; })[0]; if (!n) { open = null; return notes(); }
        var c = card(); var t = inp('Title', n.t), b = E('textarea'); b.value = n.b; b.style.cssText = 'min-height:260px;font-family:inherit;font-size:16px;margin-bottom:8px'; b.placeholder = 'Write your notes here…';
        function sv() { n.t = t.value.slice(0, 80); n.b = b.value.slice(0, 20000); n.u = Date.now(); S('nt', N); } t.oninput = b.oninput = sv;
        c.appendChild(t); c.appendChild(b); c.appendChild(E('div', 'mu', 'Saved automatically')); c.appendChild(btn('← All notes', function () { sv(); open = null; render(); }, true));
        c.appendChild(btn('Delete', function () { if (confirm('Delete this note?')) { N = N.filter(function (x) { return x.id !== open; }); S('nt', N); open = null; render(); } })); M.appendChild(c); return;
      }
      var top = card(); top.appendChild(btn('+ New note', function () { var n = { id: Date.now(), t: '', b: '', u: Date.now() }; N.unshift(n); S('nt', N); open = n.id; render(); }, true));
      var q = inp('Search notes…'); q.style.marginTop = '8px'; top.appendChild(q); M.appendChild(top);
      var list = card(); M.appendChild(list);
      function show() { var v = q.value.toLowerCase(); list.innerHTML = ''; var f = N.filter(function (n) { return !v || (n.t + ' ' + n.b).toLowerCase().indexOf(v) >= 0; }); if (!f.length) list.innerHTML = '<p class="mu">' + (N.length ? 'No match.' : 'No notes yet. Tap “New note”.') + '</p>'; f.forEach(function (n) { var b = E('button', 'opt'); b.type = 'button'; b.innerHTML = '<b>' + (esc(n.t) || 'Untitled') + '</b><div class="mu">' + esc(n.b.slice(0, 80)) + '</div>'; b.onclick = function () { open = n.id; render(); }; list.appendChild(b); }); }
      q.oninput = show; show();
    }
    function mm() {
      var T = J('mm', null) || { t: 'My topic', k: [] }, sel = T, par = null;
      function save() { S('mm', T); }
      var cv = E('canvas'); cv.width = 900; cv.height = 640; var x = cv.getContext('2d'), pos = [];
      var COLS = ['#4de1ff', '#f472b6', '#facc15', '#34d399', '#c084fc', '#fb923c', '#60a5fa'];
      function layout(n, a0, a1, d, col, p) {
        var mid = (a0 + a1) / 2, r = d === 0 ? 0 : 200 + (d - 1) * 170, px = 450 + Math.cos(mid) * r, py = 320 + Math.sin(mid) * r * .82; pos.push({ n: n, x: px, y: py, c: col, p: p, d: d });
        var ks = n.k || [], w = (a1 - a0) / Math.max(1, ks.length);
        ks.forEach(function (k, i) { layout(k, a0 + w * i, a0 + w * (i + 1), d + 1, d === 0 ? COLS[i % COLS.length] : col, n); });
      }
      function draw() {
        pos = []; layout(T, -Math.PI / 2, 3 * Math.PI / 2, 0, '#fff', null); x.fillStyle = '#02040f'; x.fillRect(0, 0, 900, 640);
        pos.forEach(function (o) { if (!o.p) return; var pp = pos.filter(function (q) { return q.n === o.p; })[0]; x.strokeStyle = o.c + '99'; x.lineWidth = 3; x.beginPath(); x.moveTo(pp.x, pp.y); x.lineTo(o.x, o.y); x.stroke(); });
        x.font = '600 26px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        pos.forEach(function (o) { var t = o.n.t.length > 14 ? o.n.t.slice(0, 13) + '…' : o.n.t, w = Math.max(100, x.measureText(t).width + 34), h = o.d === 0 ? 64 : 52; o.w = w; o.h = h; x.fillStyle = o.d === 0 ? '#7c3aed' : '#0f1840'; x.strokeStyle = o.n === sel ? '#fff' : (o.d === 0 ? '#c4b5fd' : o.c); x.lineWidth = o.n === sel ? 4 : 2; x.beginPath(); if (x.roundRect) x.roundRect(o.x - w / 2, o.y - h / 2, w, h, 16); else x.rect(o.x - w / 2, o.y - h / 2, w, h); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.fillText(t, o.x, o.y + 1); });
      }
      var cc = card(); cc.appendChild(cv); cc.appendChild(E('div', 'mu', 'Tap a box to select it. Then add branches below.')); M.appendChild(cc);
      cv.onclick = function (e) { var r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) * 900 / r.width, my = (e.clientY - r.top) * 640 / r.height, hit = null; pos.forEach(function (o) { if (Math.abs(mx - o.x) < o.w / 2 && Math.abs(my - o.y) < o.h / 2) hit = o; }); if (hit) { sel = hit.n; par = hit.p; ctl(); draw(); } };
      var cl = card(); M.appendChild(cl);
      function ctl() {
        cl.innerHTML = ''; cl.appendChild(E('div', 'mu', 'Selected: ' + sel.t)); var ni = inp('New branch name'); ni.style.marginTop = '6px'; cl.appendChild(ni);
        function add() { var v = ni.value.trim().slice(0, 40); if (!v) return; if (!sel.k) sel.k = []; if (sel.k.length >= 8) { toast('Max 8 branches here'); return; } sel.k.push({ t: v, k: [] }); ni.value = ''; save(); draw(); ctl(); }
        ni.onkeydown = function (e) { if (e.key === 'Enter') add(); };
        cl.appendChild(btn('+ Add branch', add, true));
        var rn = inp('Rename selected', sel.t); rn.style.marginTop = '8px'; cl.appendChild(rn); cl.appendChild(btn('Rename', function () { var v = rn.value.trim().slice(0, 40); if (v) { sel.t = v; save(); draw(); ctl(); } }));
        if (sel !== T) cl.appendChild(btn('Delete box', function () { par.k = par.k.filter(function (k) { return k !== sel; }); sel = T; par = null; save(); draw(); ctl(); }));
        cl.appendChild(btn('⬇ Save picture', function () { var a = document.createElement('a'); a.download = 'NEXORA-mindmap.png'; a.href = cv.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove(); }));
        cl.appendChild(btn('New map', function () { if (confirm('Start a new empty map? The current one will be removed.')) { T = { t: 'My topic', k: [] }; sel = T; par = null; save(); draw(); ctl(); } }));
      }
      draw(); ctl();
    }
    render();
  });

  /* ================= 10. STUDY STATS + FOCUS TIMER ================= */
  var PT = J('pt', null) || { len: 25, run: false, end: 0, left: 25 * 60 };
  window.NX_PT = PT;
  function ptSave() { S('pt', PT); }
  function addMin(m) { var sd = J('sd', {}); var k = today(); sd[k] = (sd[k] || 0) + m; S('sd', sd); }
  function ptDone() {
    PT.run = false; PT.left = PT.len * 60; ptSave(); addMin(PT.len); award(Math.max(3, Math.round(PT.len / 2.5)), 'Focus ' + PT.len + ' min', 'pomo'); toast('✅ Focus session done. Take a short break!'); beep();
    try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) { }
  }
  setInterval(function () { if (PT.run && Date.now() >= PT.end) ptDone(); }, 500);
  reg('statsx', '⏱', 'Study Stats & Focus Timer', 'Focus sessions and a weekly chart of your study time', function () {
    var disp = E('div'), run;
    function fmt(s) { s = Math.max(0, Math.round(s)); return ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + s % 60).slice(-2); }
    function secsLeft() { return PT.run ? Math.max(0, Math.ceil((PT.end - Date.now()) / 1000)) : PT.left; }
    M.appendChild(head('⏱ Study Stats & Focus Timer', 'Work in focused blocks. Finished sessions are added to your study time.'));
    var tc = card(); tc.appendChild(E('div', 'mu', 'Session length'));
    tc.appendChild(chipRow([['15 min', 15], ['25 min', 25], ['45 min', 45]], PT.len, function (m) { if (PT.run) { toast('Reset the timer first'); return; } PT.len = m; PT.left = m * 60; ptSave(); render(); }));
    disp.style.cssText = 'font-size:56px;font-weight:800;text-align:center;margin:8px 0;font-variant-numeric:tabular-nums'; tc.appendChild(disp);
    var pb = E('div', 'bar'); pb.innerHTML = '<i style="width:0%"></i>'; tc.appendChild(pb);
    var bs = E('div'); bs.style.textAlign = 'center';
    var go1 = btn('Start', function () { if (PT.run) { PT.left = secsLeft(); PT.run = false; } else { PT.end = Date.now() + PT.left * 1000; PT.run = true; } ptSave(); upd(); }, true);
    bs.appendChild(go1); bs.appendChild(btn('Reset', function () { PT.run = false; PT.left = PT.len * 60; ptSave(); upd(); })); tc.appendChild(bs); M.appendChild(tc);
    var lg = card('<h3>Add study time by hand</h3>'); var mi = inp('Minutes', '', 'number'); mi.min = 1; mi.max = 600; lg.appendChild(mi); lg.appendChild(btn('Add', function () { var v = Math.round(+mi.value); if (v >= 1 && v <= 600) { addMin(v); mi.value = ''; toast('+' + v + ' min'); render(); } else toast('1 to 600 minutes'); })); M.appendChild(lg);
    var cv = E('canvas'); cv.width = 720; cv.height = 360; var st = card('<h3>Last 7 days</h3>'); st.appendChild(cv); var sm = E('div', 'grid3'); st.appendChild(sm); M.appendChild(st);
    function upd() { var s = secsLeft(); disp.textContent = fmt(s); go1.textContent = PT.run ? 'Pause' : (PT.left < PT.len * 60 ? 'Resume' : 'Start'); pb.firstChild.style.width = Math.round((1 - s / (PT.len * 60)) * 100) + '%'; }
    function render() {
      var sd = J('sd', {}), days = [], tot = 0, best = 0, x = cv.getContext('2d'); x.fillStyle = '#02040f'; x.fillRect(0, 0, 720, 360);
      for (var k = 6; k >= 0; k--) { var t = Date.now() - k * 864e5, v = sd[dkey(t)] || 0; days.push([['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][new Date(t).getDay()], v]); tot += v; best = Math.max(best, v); }
      var mx = Math.max(60, best); x.font = '20px system-ui,sans-serif'; x.textAlign = 'center';
      days.forEach(function (d, i) { var bx = 40 + i * 94, h = d[1] / mx * 240, g = x.createLinearGradient(0, 300 - h, 0, 300); g.addColorStop(0, '#4de1ff'); g.addColorStop(1, '#7c3aed'); x.fillStyle = g; x.fillRect(bx, 300 - h, 60, h); x.fillStyle = '#9fb0e8'; x.fillText(d[0], bx + 30, 335); x.fillStyle = '#fff'; x.fillText(d[1] ? d[1] + 'm' : '', bx + 30, 290 - h); });
      x.strokeStyle = '#ffffff33'; x.beginPath(); x.moveTo(20, 300); x.lineTo(700, 300); x.stroke();
      var td = sd[today()] || 0, act = Object.keys(sd).length; sm.innerHTML = '<div class="st"><b>' + td + 'm</b><span>Today</span></div><div class="st"><b>' + tot + 'm</b><span>This week</span></div><div class="st"><b>' + act + '</b><span>Days studied</span></div>';
    }
    render(); upd(); run = setInterval(upd, 500); stopFn = function () { clearInterval(run); };
  });

  /* ---- finish: show the new items in the main menu and refresh ---- */
  go('menu');
})();
