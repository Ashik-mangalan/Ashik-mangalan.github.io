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


  /* ================= 11. CODING GUIDE ================= */
  var CL = [
    { id: 'html', ic: '🧱', nm: 'HTML', yr: 1993, cat: 'web', d: 1, run: 1,
      en: 'The language that builds the structure of a web page: headings, paragraphs, images, links, buttons. It is a markup language, not a programming language.',
      ml: 'വെബ്‌പേജിന്റെ ഘടന (structure) ഉണ്ടാക്കുന്ന ഭാഷ. തലക്കെട്ട്, ഖണ്ഡിക, ചിത്രം, ലിങ്ക്, ബട്ടൺ എന്നിവ ഇതിലാണ് എഴുതുന്നത്. ഇത് ശരിക്കും programming language അല്ല, markup language ആണ്.',
      ue: 'Every website page|Forms and links|Email templates', um: 'എല്ലാ വെബ്‌സൈറ്റ് പേജുകളും|ഫോമുകളും ലിങ്കുകളും|Email templates',
      xe: 'Every website you visit', xm: 'നമ്മൾ തുറക്കുന്ന എല്ലാ വെബ്‌സൈറ്റും',
      code: '<h1>Hello!</h1>\n<p>My first page.</p>\n<button>Click me</button>', q: 'gives a web page its structure (headings, paragraphs, links)' },
    { id: 'css', ic: '🎨', nm: 'CSS', yr: 1996, cat: 'web', d: 1, run: 1,
      en: 'The language that makes a web page look good: colours, fonts, spacing, layout and animations. It also lets one page fit both phone and laptop screens.',
      ml: 'വെബ്‌പേജിനെ ഭംഗിയാക്കുന്ന ഭാഷ. നിറം, അക്ഷരരൂപം, അകലം, layout, animation എന്നിവ നിയന്ത്രിക്കും. ഫോണിലും ലാപ്ടോപ്പിലും പേജ് ശരിയായി കാണാനും (responsive) ഇത് ഉപയോഗിക്കും.',
      ue: 'Colours and fonts|Page layouts|Animations|Phone-friendly pages', um: 'നിറവും അക്ഷരരൂപവും|പേജ് layout|Animations|ഫോണിന് ചേരുന്ന പേജുകൾ',
      xe: 'The look of almost every website', xm: 'മിക്ക വെബ്‌സൈറ്റുകളുടെയും ഭംഗി',
      code: 'h1 {\n  color: tomato;\n  text-align: center;\n}\nbutton {\n  background: #4de1ff;\n  border-radius: 10px;\n}', q: 'styles web pages with colours, fonts and layouts' },
    { id: 'js', ic: '⚡', nm: 'JavaScript', yr: 1995, cat: 'web', d: 2, run: 1,
      en: 'The language that brings a web page to life: what happens when you press a button, games, form checks and animations. With Node.js it also runs on servers.',
      ml: 'വെബ്‌പേജിന് ജീവൻ നൽകുന്ന ഭാഷ. ബട്ടൺ അമർത്തിയാൽ എന്ത് സംഭവിക്കണം, ഗെയിമുകൾ, ഫോം പരിശോധന, animation എന്നിവ ചെയ്യും. Node.js ഉപയോഗിച്ച് server-ലും ഉപയോഗിക്കാം.',
      ue: 'Interactive websites|Browser games|Web apps|Servers (Node.js)', um: 'Interactive വെബ്‌സൈറ്റുകൾ|Browser games|Web apps|Servers (Node.js)',
      xe: 'Buttons, menus, maps and games on web pages', xm: 'വെബ്‌പേജിലെ ബട്ടൺ, menu, map, ഗെയിമുകൾ',
      code: 'let count = 0;\nfunction add() {\n  count = count + 1;\n  alert("Clicked " + count);\n}', q: 'makes web pages interactive in the browser' },
    { id: 'py', ic: '🐍', nm: 'Python', yr: 1991, cat: 'data', d: 1, run: 1,
      en: 'An easy, readable language and the best first choice for most beginners. Used for AI, data analysis, automation, small tools and website back ends.',
      ml: 'വായിക്കാൻ എളുപ്പമുള്ള ഭാഷ. തുടക്കക്കാർക്ക് ഏറ്റവും നല്ലത്. AI, data analysis, automation, ചെറിയ tools, website backend എന്നിവയ്ക്ക് ഉപയോഗിക്കും.',
      ue: 'Artificial Intelligence|Data analysis|Automation scripts|Website back ends', um: 'Artificial Intelligence|Data analysis|Automation scripts|Website backend',
      xe: 'AI tools, science projects; the Django framework runs Instagram\'s back end', xm: 'AI tools, ശാസ്ത്ര പ്രോജക്ടുകൾ; Instagram-ന്റെ backend Django (Python) ആണ്',
      code: 'for i in range(3):\n    print("Hello", i)\n\nmarks = [80, 90, 70]\nprint(sum(marks) / len(marks))', q: 'is an easy language for AI, data and automation' },
    { id: 'sql', ic: '🗃', nm: 'SQL', yr: 1974, cat: 'db', d: 2,
      en: 'The language for talking to databases. You use it to store, search and change data in tables, for example finding all students with marks above 80.',
      ml: 'Database-മായി സംസാരിക്കാനുള്ള ഭാഷ. പട്ടികകളിലെ (tables) ഡാറ്റ ചേർക്കാനും തിരയാനും മാറ്റാനും ഉപയോഗിക്കും. ഉദാ: 80-ൽ കൂടുതൽ മാർക്ക് ഉള്ള എല്ലാ കുട്ടികളെയും കണ്ടെത്തുക.',
      ue: 'Banks and shops|School records|Any app that stores data', um: 'ബാങ്കുകളും കടകളും|സ്കൂൾ രേഖകൾ|ഡാറ്റ സൂക്ഷിക്കുന്ന ഏതു app-ഉം',
      xe: 'Most apps keep their data in a database', xm: 'മിക്ക apps-ഉം ഡാറ്റ database-ലാണ് സൂക്ഷിക്കുന്നത്',
      code: 'SELECT name, marks\nFROM students\nWHERE marks > 80\nORDER BY marks DESC;', q: 'searches and changes data stored in databases' },
    { id: 'java', ic: '☕', nm: 'Java', yr: 1995, cat: 'app', d: 3,
      en: 'A strong language for large, safe software: banking systems, big servers and many Android apps. Its idea is "write once, run anywhere".',
      ml: 'വലിയതും സുരക്ഷിതവുമായ software-നുള്ള ഭാഷ. ബാങ്കിങ് സിസ്റ്റങ്ങൾ, വലിയ servers, ധാരാളം Android apps. "ഒരിക്കൽ എഴുതൂ, എവിടെയും ഓടിക്കൂ" എന്നതാണ് ആശയം.',
      ue: 'Banking systems|Big company servers|Android apps', um: 'ബാങ്കിങ് സിസ്റ്റങ്ങൾ|വലിയ കമ്പനി servers|Android apps',
      xe: 'Large business systems and many Android apps', xm: 'വലിയ ബിസിനസ് സിസ്റ്റങ്ങളും പല Android apps-ഉം',
      code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Hello");\n  }\n}', q: 'powers big banking systems and many Android apps with "write once, run anywhere"' },
    { id: 'kt', ic: '🤖', nm: 'Kotlin', yr: 2011, cat: 'app', d: 2,
      en: 'The language Google recommends for making Android apps. It is shorter and easier than Java.',
      ml: 'Android apps ഉണ്ടാക്കാൻ Google ശുപാർശ ചെയ്യുന്ന ഭാഷ. Java-യെക്കാൾ ചെറുതും എളുപ്പവുമാണ്.',
      ue: 'Android apps|Servers', um: 'Android apps|Servers',
      xe: 'Modern Android apps', xm: 'പുതിയ Android apps',
      code: 'fun main() {\n    val name = "Manu"\n    println("Hello $name")\n}', q: 'is the language Google recommends for Android apps' },
    { id: 'dart', ic: '🎯', nm: 'Dart (Flutter)', yr: 2011, cat: 'app', d: 2,
      en: 'The language of the Flutter toolkit. One code base can make an app for Android, iPhone and the web.',
      ml: 'Flutter toolkit-ന്റെ ഭാഷ. ഒരേ code കൊണ്ട് Android-നും iPhone-നും web-നും app ഉണ്ടാക്കാം.',
      ue: 'Apps for Android and iPhone from one code|Web apps', um: 'ഒരേ code കൊണ്ട് Android, iPhone apps|Web apps',
      xe: 'Cross-platform mobile apps', xm: 'Android-ലും iPhone-ലും ഓടുന്ന apps',
      code: 'void main() {\n  var name = "Manu";\n  print("Hello $name");\n}', q: 'works with Flutter to build one app for Android and iPhone' },
    { id: 'swift', ic: '🍎', nm: 'Swift', yr: 2014, cat: 'app', d: 2,
      en: 'Apple\'s language for iPhone, iPad, Mac and Apple Watch apps.',
      ml: 'Apple-ന്റെ ഭാഷ: iPhone, iPad, Mac, Apple Watch apps ഉണ്ടാക്കാൻ.',
      ue: 'iPhone apps|Mac apps|Apple Watch apps', um: 'iPhone apps|Mac apps|Apple Watch apps',
      xe: 'Apps in the Apple App Store', xm: 'Apple App Store-ലെ apps',
      code: 'let name = "Manu"\nprint("Hello \\(name)")', q: 'is Apple\'s language for iPhone and Mac apps' },
    { id: 'c', ic: '⚙', nm: 'C', yr: 1972, cat: 'sys', d: 3,
      en: 'An old, very fast language close to the hardware. Used for operating systems, microcontrollers and embedded devices. The Linux kernel is written in C.',
      ml: 'പഴയതും വളരെ വേഗമുള്ളതും hardware-നോട് അടുത്തു നിൽക്കുന്നതുമായ ഭാഷ. Operating systems, microcontrollers, embedded devices എന്നിവയ്ക്ക്. Linux kernel C-യിലാണ്.',
      ue: 'Operating systems|Microcontrollers (Arduino)|Embedded devices', um: 'Operating systems|Microcontrollers (Arduino)|Embedded devices',
      xe: 'The Linux kernel, many device programs', xm: 'Linux kernel, പല ഉപകരണങ്ങളിലെ programs',
      code: '#include <stdio.h>\nint main() {\n  printf("Hello\\n");\n  return 0;\n}', q: 'is a very fast old language used for operating systems and microcontrollers' },
    { id: 'cpp', ic: '🚀', nm: 'C++', yr: 1985, cat: 'sys', d: 3,
      en: 'A powerful extension of C. Used for big games (such as with Unreal Engine), web browsers and any software that must be very fast.',
      ml: 'C-യുടെ ശക്തി കൂട്ടിയ ഭാഷ. വലിയ games (Unreal Engine പോലെ), web browsers, വളരെ വേഗം വേണ്ട software എന്നിവയ്ക്ക്.',
      ue: 'AAA games|Web browsers|High-speed software', um: 'വലിയ games|Web browsers|വേഗം വേണ്ട software',
      xe: 'Game engines and browsers', xm: 'Game engines, browsers',
      code: '#include <iostream>\nint main() {\n  std::cout << "Hello";\n  return 0;\n}', q: 'is used for high-speed games and browsers and extends C' },
    { id: 'cs', ic: '🎮', nm: 'C#', yr: 2000, cat: 'sys', d: 2,
      en: 'Microsoft\'s language. It is the main language of the Unity game engine, and is also used for Windows apps and web services.',
      ml: 'Microsoft-ന്റെ ഭാഷ. Unity game engine-ന്റെ പ്രധാന ഭാഷ; Windows apps, web services എന്നിവയ്ക്കും ഉപയോഗിക്കും.',
      ue: 'Unity games|Windows apps|Web services', um: 'Unity games|Windows apps|Web services',
      xe: 'Many mobile and PC games made in Unity', xm: 'Unity-യിൽ ഉണ്ടാക്കിയ പല mobile, PC ഗെയിമുകൾ',
      code: 'using System;\nclass Program {\n  static void Main() {\n    Console.WriteLine("Hello");\n  }\n}', q: 'is Microsoft\'s language used to make games in Unity' },
    { id: 'php', ic: '🐘', nm: 'PHP', yr: 1995, cat: 'web', d: 2,
      en: 'A language that runs on web servers. WordPress, which powers a huge number of websites, is written in PHP.',
      ml: 'Web server-ൽ പ്രവർത്തിക്കുന്ന ഭാഷ. ധാരാളം websites-ന് പിന്നിലുള്ള WordPress PHP-യിലാണ്.',
      ue: 'Server-side websites|WordPress sites|Login and forms', um: 'Server-side websites|WordPress sites|Login, forms',
      xe: 'WordPress', xm: 'WordPress',
      code: '<?php\n  $name = "Manu";\n  echo "Hello " . $name;\n?>', q: 'runs on web servers and powers WordPress' },
    { id: 'ts', ic: '🛡', nm: 'TypeScript', yr: 2012, cat: 'web', d: 2,
      en: 'JavaScript with added "types" so mistakes are caught early. Popular for large web apps.',
      ml: 'JavaScript-ൽ "type" പരിശോധന കൂട്ടിച്ചേർത്ത ഭാഷ. തെറ്റുകൾ നേരത്തേ പിടിക്കും. വലിയ web apps-ൽ ജനപ്രിയം.',
      ue: 'Large web apps|Safer JavaScript', um: 'വലിയ web apps|കൂടുതൽ സുരക്ഷിതമായ JavaScript',
      xe: 'Big modern web projects', xm: 'വലിയ ആധുനിക web projects',
      code: 'let age: number = 15;\nlet name: string = "Manu";\n// age = "fifteen";  // error!', q: 'is JavaScript with types to catch mistakes early' },
    { id: 'go', ic: '🐹', nm: 'Go', yr: 2009, cat: 'sys', d: 2,
      en: 'A simple and fast language made at Google. Used for servers and cloud tools. Docker is written in Go.',
      ml: 'Google ഉണ്ടാക്കിയ ലളിതവും വേഗമുള്ളതുമായ ഭാഷ. Servers, cloud tools എന്നിവയ്ക്ക്. Docker Go-യിലാണ്.',
      ue: 'Servers|Cloud tools', um: 'Servers|Cloud tools',
      xe: 'Docker and many cloud tools', xm: 'Docker, പല cloud tools',
      code: 'package main\nimport "fmt"\nfunc main() {\n  fmt.Println("Hello")\n}', q: 'is a simple fast language from Google for servers and cloud tools' },
    { id: 'rs', ic: '🦀', nm: 'Rust', yr: 2010, cat: 'sys', d: 3,
      en: 'A fast language that also protects memory, so many bugs cannot happen. Used for browser parts, tools and system software.',
      ml: 'വേഗമുള്ളതും memory സുരക്ഷിതമാക്കുന്നതുമായ ഭാഷ; പല bugs ഉണ്ടാകില്ല. Browser ഭാഗങ്ങൾ, tools, system software എന്നിവയ്ക്ക്.',
      ue: 'System software|Browser parts|Fast tools', um: 'System software|Browser ഭാഗങ്ങൾ|വേഗമുള്ള tools',
      xe: 'Parts of the Firefox browser', xm: 'Firefox browser-ന്റെ ചില ഭാഗങ്ങൾ',
      code: 'fn main() {\n    let name = "Manu";\n    println!("Hello {}", name);\n}', q: 'is fast and keeps memory safe, used for system software' },
    { id: 'r', ic: '📊', nm: 'R', yr: 1993, cat: 'data', d: 2,
      en: 'A language for statistics, graphs and data analysis. Popular with researchers and scientists.',
      ml: 'Statistics, graphs, data analysis എന്നിവയ്ക്കുള്ള ഭാഷ. ഗവേഷകരും ശാസ്ത്രജ്ഞരും ഉപയോഗിക്കുന്നു.',
      ue: 'Statistics|Charts and graphs|Research', um: 'Statistics|Charts, graphs|ഗവേഷണം',
      xe: 'Medical and survey research', xm: 'മെഡിക്കൽ, സർവേ ഗവേഷണങ്ങൾ',
      code: 'marks <- c(80, 90, 70)\nmean(marks)\nplot(marks)', q: 'is used by researchers for statistics and graphs' },
    { id: 'sh', ic: '💲', nm: 'Bash (Shell)', yr: 1989, cat: 'sys', d: 2,
      en: 'The language of the terminal. You type commands to move files, run programs and automate boring tasks.',
      ml: 'Terminal-ന്റെ ഭാഷ. ഫയലുകൾ നീക്കാനും programs ഓടിക്കാനും മടുപ്പിക്കുന്ന ജോലികൾ ഓട്ടോമേറ്റ് ചെയ്യാനും commands ടൈപ്പ് ചെയ്യുന്നു.',
      ue: 'Automation|Server work|Running tools', um: 'Automation|Server ജോലികൾ|Tools ഓടിക്കൽ',
      xe: 'Linux and Mac terminals', xm: 'Linux, Mac terminals',
      code: 'mkdir photos\ncd photos\necho "Hello" > hi.txt\nls', q: 'is the command language of the terminal' },
    { id: 'sc', ic: '🧩', nm: 'Scratch', yr: 2007, cat: 'data', d: 1,
      en: 'A visual language made at MIT. You snap blocks together instead of typing. Great for making games and stories while learning the basic ideas.',
      ml: 'MIT ഉണ്ടാക്കിയ visual ഭാഷ. ടൈപ്പ് ചെയ്യുന്നതിന് പകരം blocks ചേർത്തു വെക്കുന്നു. അടിസ്ഥാന ആശയങ്ങൾ പഠിച്ച് ഗെയിമുകളും കഥകളും ഉണ്ടാക്കാൻ നല്ലത്.',
      ue: 'First steps in coding|Games and animations|School projects', um: 'Coding-ലെ ആദ്യ ചുവടുകൾ|ഗെയിമുകളും animation-ഉം|സ്കൂൾ പ്രോജക്ടുകൾ',
      xe: 'Used in schools around the world', xm: 'ലോകമെമ്പാടും സ്കൂളുകളിൽ',
      code: 'when green flag clicked\nrepeat 10\n  move 10 steps\n  say "Hello!" for 1 seconds', q: 'lets you learn by snapping blocks together instead of typing' }
  ];
  var CATS = [['All', 'all'], ['Web', 'web'], ['Apps', 'app'], ['Data & AI', 'data'], ['Systems & Games', 'sys'], ['Databases', 'db']];
  var ML = true;
  function T(en, ml) { return ML ? ml : en; }
  var WHICH = [
    ['🌐 Make websites', 'വെബ്‌സൈറ്റ് ഉണ്ടാക്കാൻ', ['html', 'css', 'js'], 'Start with HTML, then CSS, then JavaScript. These three work together.', 'HTML, പിന്നെ CSS, പിന്നെ JavaScript. ഈ മൂന്നും ഒരുമിച്ച് പ്രവർത്തിക്കുന്നു.'],
    ['📱 Android apps', 'Android apps', ['kt', 'java', 'dart'], 'Kotlin is the modern choice. Dart with Flutter also builds for iPhone.', 'Kotlin ആണ് പുതിയ തിരഞ്ഞെടുപ്പ്. Dart (Flutter) കൊണ്ട് iPhone-നും കൂടി ഉണ്ടാക്കാം.'],
    ['🍏 iPhone apps', 'iPhone apps', ['swift', 'dart'], 'Swift is Apple\'s own language.', 'Swift ആണ് Apple-ന്റെ സ്വന്തം ഭാഷ.'],
    ['🎮 Games', 'ഗെയിമുകൾ', ['cs', 'cpp', 'js'], 'C# with Unity is a popular path. JavaScript makes browser games like the ones on this site.', 'Unity-യോടൊപ്പം C# ആണ് പ്രിയപ്പെട്ട വഴി. ഈ site-ലെ പോലെ browser games JavaScript കൊണ്ട്.'],
    ['🤖 AI & Data', 'AI & Data', ['py', 'r', 'sql'], 'Python is the number one language for AI. SQL and R help with data.', 'AI-ക്ക് ഒന്നാം സ്ഥാനം Python-നാണ്. Data-യ്ക്ക് SQL, R സഹായിക്കും.'],
    ['🔌 Electronics (Arduino)', 'Electronics (Arduino)', ['c', 'cpp'], 'Microcontroller boards are programmed in C or C++.', 'Microcontroller boards C അല്ലെങ്കിൽ C++ ഉപയോഗിച്ച് programme ചെയ്യുന്നു.'],
    ['🗄 Work with databases', 'Database-ൽ ജോലി', ['sql'], 'SQL is the language of databases.', 'Database-ന്റെ ഭാഷ SQL ആണ്.'],
    ['🌱 Complete beginner', 'തീരെ തുടക്കക്കാരൻ', ['sc', 'py', 'html'], 'Try Scratch for ideas, then Python or HTML. Pick whichever excites you.', 'ആശയങ്ങൾ പഠിക്കാൻ Scratch, പിന്നെ Python അല്ലെങ്കിൽ HTML.'],
    ['💼 Get a software job', 'Software ജോലി', ['py', 'java', 'js', 'sql'], 'Python, Java and JavaScript are asked for most, with SQL for data.', 'Python, Java, JavaScript എന്നിവയ്ക്ക് ആവശ്യം കൂടുതൽ; കൂടെ SQL.']
  ];
  function lbyid(i) { return CL.filter(function (l) { return l.id === i; })[0]; }
  reg('codeguide', '📚', 'Coding Guide', 'What coding is and what HTML, CSS, JavaScript, Python and 15 more languages are used for', function () {
    ML = J('cgml', true); var tab = 'what', cat = 'all', openId = null, lvl = 1, qz = null;
    function setLang(v) { ML = v; S('cgml', v); render(); }
    function render() {
      M.innerHTML = '';
      M.appendChild(btn('← Coding Zone', function () { go('codezone'); }));
      M.appendChild(head('📚 Coding Guide', T('Learn what coding is and what each language is for.', 'Coding എന്താണെന്നും ഓരോ language-ഉം എന്തിനൊക്കെ ഉപയോഗിക്കുമെന്നും പഠിക്കാം.')));
      M.appendChild(chipRow([['മലയാളം', true], ['English', false]], ML, setLang));
      M.appendChild(chipRow([[T('What is coding?', 'Coding എന്നാൽ?'), 'what'], [T('Languages', 'Languages'), 'langs'], [T('Web trio', 'Web trio'), 'web'], [T('Which one for me?', 'ഏതാണ് എനിക്ക്?'), 'pick'], [T('Quiz', 'Quiz'), 'quiz']], tab, function (t) { tab = t; qz = null; render(); }));
      if (tab === 'what') what(); else if (tab === 'langs') langs(); else if (tab === 'web') web(); else if (tab === 'pick') pick(); else quiz();
    }
    function what() {
      var c = card('<h3>' + T('What is coding?', 'Coding എന്നാൽ എന്ത്?') + '</h3><p>' + T('A computer is very fast but it does not think. It only does exactly what it is told. <b>Coding</b> (programming) means writing those instructions in a language the computer can understand.', 'Computer വളരെ വേഗമുള്ളതാണ്, പക്ഷേ സ്വയം ചിന്തിക്കില്ല. പറഞ്ഞത് അതേപടി ചെയ്യും. ആ നിർദേശങ്ങൾ computer-ന് മനസ്സിലാകുന്ന ഒരു ഭാഷയിൽ എഴുതുന്നതാണ് <b>Coding</b> (programming).') + '</p>');
      M.appendChild(c);
      M.appendChild(card('<h3>' + T('Like a recipe', 'ഒരു പാചകക്കുറിപ്പ് പോലെ') + '</h3><p>' + T('A recipe is a list of steps. Code is also a list of steps, written very carefully, one after another.', 'പാചകക്കുറിപ്പ് ഘട്ടങ്ങളുടെ ഒരു പട്ടികയാണ്. Code-ഉം അതുപോലെ, ഓരോന്നായി വളരെ ശ്രദ്ധയോടെ എഴുതിയ ഘട്ടങ്ങളാണ്.') + '</p><pre style="background:var(--pn2);padding:10px;border-radius:10px;white-space:pre-wrap;font-size:13px">1. ' + T('Take 2 cups of rice', '2 കപ്പ് അരി എടുക്കുക') + '\n2. ' + T('Wash it', 'കഴുകുക') + '\n3. ' + T('If water is boiling, add the rice', 'വെള്ളം തിളച്ചാൽ അരി ഇടുക') + '\n4. ' + T('Repeat: stir every minute for 15 minutes', 'ആവർത്തിക്കുക: 15 മിനിറ്റ് ഓരോ മിനിറ്റിലും ഇളക്കുക') + '</pre>'));
      M.appendChild(card('<h3>' + T('Where we see code every day', 'ദിവസവും എവിടെയൊക്കെ code?') + '</h3>' + [['📱', T('Phone apps and games', 'ഫോൺ apps, ഗെയിമുകൾ')], ['🏧', T('ATM and online payments (UPI)', 'ATM, ഓൺലൈൻ പേയ്മെന്റ് (UPI)')], ['🚦', T('Traffic lights and lifts', 'Traffic lights, lifts')], ['🗺', T('Maps and navigation', 'Maps, route കാണിക്കൽ')], ['🎬', T('Videos and music apps', 'Video, music apps')], ['🤖', T('AI like me', 'എന്നെപ്പോലുള്ള AI')]].map(function (x) { return '<div class="row"><span>' + x[0] + ' ' + x[1] + '</span></div>'; }).join('')));
      var b = card('<h3>' + T('4 big ideas in every language', 'എല്ലാ language-ലും ഉള്ള 4 പ്രധാന ആശയങ്ങൾ') + '</h3>');
      [['📦 Variable', T('A box with a name that stores a value: score = 10', 'പേരുള്ള ഒരു പെട്ടി; ഒരു മൂല്യം സൂക്ഷിക്കും: score = 10'), 'score = 10'],
      ['🔀 Condition', T('Choose what to do: if score > 5, say "Win"', 'എന്ത് ചെയ്യണമെന്ന് തീരുമാനിക്കൽ: score > 5 ആണെങ്കിൽ "Win" പറയുക'), 'if score > 5:\n    print("Win")'],
      ['🔁 Loop', T('Repeat something many times without writing it again', 'ഒരേ കാര്യം പലതവണ വീണ്ടും എഴുതാതെ ആവർത്തിക്കൽ'), 'for i in range(3):\n    print("Hi")'],
      ['🧰 Function', T('A named set of steps you can use again and again', 'വീണ്ടും വീണ്ടും ഉപയോഗിക്കാവുന്ന, പേരുള്ള ഘട്ടങ്ങളുടെ കൂട്ടം'), 'def greet(name):\n    print("Hello", name)\n\ngreet("Manu")']].forEach(function (k) {
        var d = E('div'); d.style.cssText = 'padding:8px 0;border-top:1px solid #ffffff14'; d.innerHTML = '<b>' + k[0] + '</b><div class="mu">' + k[1] + '</div><pre style="background:var(--pn2);padding:8px;border-radius:8px;margin-top:4px;font-size:13px;white-space:pre-wrap">' + esc(k[2]) + '</pre>'; b.appendChild(d);
      }); M.appendChild(b);
      M.appendChild(card('<h3>' + T('How a program runs', 'ഒരു program എങ്ങനെ പ്രവർത്തിക്കുന്നു') + '</h3><p>' + T('1) You write code. 2) A <b>compiler</b> or <b>interpreter</b> turns it into machine code (0s and 1s). 3) The computer runs it. 4) If something is wrong you find the <b>bug</b> and fix it. Fixing bugs is a normal part of coding, even for experts.', '1) നിങ്ങൾ code എഴുതുന്നു. 2) <b>Compiler</b> അല്ലെങ്കിൽ <b>interpreter</b> അതിനെ machine code (0, 1) ആക്കുന്നു. 3) Computer അത് ഓടിക്കുന്നു. 4) തെറ്റുണ്ടെങ്കിൽ <b>bug</b> കണ്ടെത്തി തിരുത്തുന്നു. Bugs തിരുത്തുന്നത് വിദഗ്ധർക്കും coding-ന്റെ സാധാരണ ഭാഗമാണ്.') + '</p>'));
      var nx = card('<h3>' + T('Next step', 'അടുത്ത ചുവട്') + '</h3>'); nx.appendChild(btn(T('See all languages', 'എല്ലാ languages-ഉം കാണുക'), function () { tab = 'langs'; render(); }, true)); nx.appendChild(btn(T('Try the Coding Playground', 'Coding Playground-ൽ പരീക്ഷിക്കുക'), function () { go('code'); })); M.appendChild(nx);
    }
    function langs() {
      M.appendChild(chipRow(CATS.map(function (c) { return [c[0], c[1]]; }), cat, function (c) { cat = c; render(); }));
      var list = CL.filter(function (l) { return cat === 'all' || l.cat === cat; });
      list.forEach(function (l) {
        var c = card(), h = E('button', ''); h.type = 'button'; h.style.cssText = 'width:100%;text-align:left;background:none;border:0;color:var(--t);font:inherit;cursor:pointer;display:flex;gap:12px;align-items:center;padding:0';
        h.innerHTML = '<div style="font-size:30px">' + l.ic + '</div><div style="flex:1"><b style="font-size:16px">' + l.nm + '</b> <span class="mu">· ' + l.yr + '</span><div class="mu" style="font-size:12px">' + T(l.en, l.ml).split('.')[0].slice(0, 90) + '…</div></div><div>' + (openId === l.id ? '▲' : '▼') + '</div>'; c.appendChild(h);
        h.onclick = function () { openId = openId === l.id ? null : l.id; render(); setTimeout(function () { var x = document.getElementById('cl_' + l.id); if (x) x.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 50); };
        c.id = 'cl_' + l.id;
        if (openId === l.id) {
          var b = E('div'); b.style.marginTop = '10px';
          var dots = ['Easy', 'Medium', 'Harder'][l.d - 1], dm = ['എളുപ്പം', 'ഇടത്തരം', 'കഠിനം'][l.d - 1];
          b.innerHTML = '<p>' + T(l.en, l.ml) + '</p><div class="grid3" style="margin:8px 0"><div class="st"><b>' + l.yr + '</b><span>' + T('Year', 'വർഷം') + '</span></div><div class="st"><b>' + T(dots, dm) + '</b><span>' + T('To learn', 'പഠിക്കാൻ') + '</span></div><div class="st"><b>' + ({ web: 'Web', app: 'Apps', data: 'Data/AI', sys: 'Systems', db: 'Database' })[l.cat] + '</b><span>' + T('Area', 'മേഖല') + '</span></div></div>' +
            '<h3>' + T('Used for', 'എന്തിനൊക്കെ ഉപയോഗിക്കും') + '</h3><ul style="padding-left:20px">' + T(l.ue, l.um).split('|').map(function (u) { return '<li>' + u + '</li>'; }).join('') + '</ul>' +
            '<h3>' + T('Real example', 'ഉദാഹരണം') + '</h3><p>' + T(l.xe, l.xm) + '</p><h3>' + T('A small example', 'ഒരു ചെറിയ ഉദാഹരണം') + '</h3><pre style="background:var(--pn2);padding:10px;border-radius:10px;overflow-x:auto;font-size:13px">' + esc(l.code) + '</pre>';
          if (l.run) b.appendChild(btn(T('Try it in the Coding Playground', 'Coding Playground-ൽ പരീക്ഷിക്കുക'), function () { go('code'); }, true));
          b.appendChild(btn(T('Copy example', 'ഉദാഹരണം copy ചെയ്യുക'), function () { try { navigator.clipboard.writeText(l.code); toast('Copied'); } catch (e) { toast('Copy not supported'); } }));
          c.appendChild(b);
        }
        M.appendChild(c);
      });
    }
    function web() {
      M.appendChild(card('<h3>' + T('HTML + CSS + JavaScript', 'HTML + CSS + JavaScript') + '</h3><p>' + T('Every web page is built by three languages working together. Tap the steps to see how the same page changes.', 'ഓരോ വെബ്‌പേജും മൂന്ന് languages ഒരുമിച്ച് പ്രവർത്തിച്ചാണ് ഉണ്ടാകുന്നത്. ഒരേ പേജ് എങ്ങനെ മാറുന്നു എന്ന് ഓരോ ഘട്ടത്തിലും കാണുക.') + '</p><div class="mu">🧱 HTML = ' + T('skeleton (structure)', 'അസ്ഥികൂടം (ഘടന)') + ' · 🎨 CSS = ' + T('skin and clothes (look)', 'തൊലിയും വസ്ത്രവും (രൂപം)') + ' · ⚡ JavaScript = ' + T('muscles and brain (action)', 'പേശിയും തലച്ചോറും (പ്രവർത്തനം)') + '</div>'));
      M.appendChild(chipRow([['1 · HTML', 1], ['2 · + CSS', 2], ['3 · + JavaScript', 3]], lvl, function (v) { lvl = v; render(); }));
      var H = '<div class="box"><h1 id="t">Hello, I am Manu</h1><p>This is my first web page.</p><button id="b">Like 👍</button> <span id="n"></span></div>';
      var C = 'body{font-family:sans-serif;background:#0b1030;color:#fff;margin:0;padding:18px}.box{background:#1b2a6b;border-radius:16px;padding:18px;text-align:center}h1{color:#4de1ff}button{background:#f472b6;color:#fff;border:0;border-radius:20px;padding:10px 18px;font-size:16px}';
      var J2 = 'var n=0;document.getElementById("b").onclick=function(){n++;document.getElementById("n").textContent=n+" likes";};';
      var doc = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">' + (lvl >= 2 ? '<style>' + C + '</style>' : '') + H + (lvl >= 3 ? '<scr' + 'ipt>' + J2 + '</scr' + 'ipt>' : '');
      var fc = card('<div class="mu">' + T('Result', 'ഫലം') + '</div>'); var fr = E('iframe'); fr.setAttribute('sandbox', 'allow-scripts'); fr.srcdoc = doc; fr.style.height = '210px'; fr.style.background = lvl >= 2 ? '#0b1030' : '#fff'; fc.appendChild(fr); M.appendChild(fc);
      var cc = card('<h3>' + T('Code', 'Code') + '</h3>'); function pre(t, c) { return '<div class="mu" style="margin-top:6px">' + t + '</div><pre style="background:var(--pn2);padding:10px;border-radius:10px;white-space:pre-wrap;font-size:12px;word-break:break-all">' + esc(c) + '</pre>'; }
      cc.innerHTML += pre('HTML', H) + (lvl >= 2 ? pre('CSS', C.replace(/\}/g, '}\n')) : '') + (lvl >= 3 ? pre('JavaScript', J2) : '');
      cc.innerHTML += '<p class="mu">' + [T('Only HTML: the content is there but it looks plain, and the button does nothing.', 'HTML മാത്രം: ഉള്ളടക്കം ഉണ്ട്, പക്ഷേ ഭംഗിയില്ല; ബട്ടൺ ഒന്നും ചെയ്യുന്നില്ല.'), T('With CSS: colours, shapes and spacing make it beautiful. The button still does nothing.', 'CSS ചേർത്തപ്പോൾ: നിറവും ആകൃതിയും കൊണ്ട് ഭംഗിയായി. ബട്ടൺ ഇപ്പോഴും ഒന്നും ചെയ്യുന്നില്ല.'), T('With JavaScript: press the button and the like count changes.', 'JavaScript ചേർത്തപ്പോൾ: ബട്ടൺ അമർത്തിയാൽ like എണ്ണം കൂടും.')][lvl - 1] + '</p>'; M.appendChild(cc);
    }
    function pick() {
      M.appendChild(card('<h3>' + T('What do you want to make?', 'നിങ്ങൾക്ക് എന്താണ് ഉണ്ടാക്കേണ്ടത്?') + '</h3>'));
      var out = card('<p class="mu">' + T('Tap a goal.', 'ഒരു ലക്ഷ്യം തിരഞ്ഞെടുക്കുക.') + '</p>');
      var g = E('div'); g.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px';
      WHICH.forEach(function (w) { var b = E('button', 'opt', T(w[0], w[1])); b.type = 'button'; b.style.margin = '0'; b.onclick = function () { out.innerHTML = '<h3>' + T(w[0], w[1]) + '</h3><p>' + T(w[3], w[4]) + '</p>'; w[2].forEach(function (i) { var l = lbyid(i); var bb = btn(l.ic + ' ' + l.nm, function () { tab = 'langs'; cat = 'all'; openId = i; render(); setTimeout(function () { var x = document.getElementById('cl_' + i); if (x) x.scrollIntoView(); }, 80); }); out.appendChild(bb); }); }; g.appendChild(b); });
      M.appendChild(g); M.appendChild(out);
      M.appendChild(card('<h3>' + T('A tip', 'ഒരു ഉപദേശം') + '</h3><p>' + T('Do not worry about picking the perfect language. The ideas (variables, conditions, loops, functions) are the same everywhere. Once you know one language, the next is much easier.', 'ഏറ്റവും നല്ല language തിരഞ്ഞെടുക്കാൻ വിഷമിക്കേണ്ട. ആശയങ്ങൾ (variables, conditions, loops, functions) എല്ലായിടത്തും ഒന്നുതന്നെയാണ്. ഒരു language അറിഞ്ഞാൽ അടുത്തത് വളരെ എളുപ്പമാകും.') + '</p>'));
    }
    function quiz() {
      var c = card(); M.appendChild(c);
      if (!qz) qz = { i: 0, s: 0, set: shuf(CL).slice(0, 10) };
      (function nx() {
        if (qz.i >= qz.set.length) { c.innerHTML = '<h3>' + T('Score', 'സ്കോർ') + ': ' + qz.s + ' / ' + qz.set.length + '</h3>'; award(qz.s, 'Coding quiz', 'cq'); c.appendChild(btn(T('Play again', 'വീണ്ടും കളിക്കുക'), function () { qz = null; render(); }, true)); return; }
        var l = qz.set[qz.i], opts = shuf([l].concat(shuf(CL.filter(function (x) { return x !== l; })).slice(0, 3)));
        c.innerHTML = '<div class="mu">' + T('Question', 'ചോദ്യം') + ' ' + (qz.i + 1) + ' / ' + qz.set.length + ' · ' + qz.s + '</div><h3>' + 'Which language ' + esc(l.q) + '?</h3>';
        opts.forEach(function (o) { var b = E('button', 'opt', o.ic + ' ' + o.nm); b.type = 'button'; b.onclick = function () { var ok = o === l; if (ok) qz.s++; [].forEach.call(c.querySelectorAll('.opt'), function (x) { x.disabled = true; if (x.textContent === l.ic + ' ' + l.nm) x.classList.add('ok'); }); if (!ok) b.classList.add('no'); setTimeout(function () { qz.i++; nx(); }, 900); }; c.appendChild(b); });
      })();
    }
    render();
  });

  /* ================= 12. CODE REFERENCE LIBRARY ================= */
  reg('reflib', '📖', 'Code Reference', 'Searchable reference for tags, properties, functions and commands with live examples', function () {
    M.appendChild(btn('← Coding Zone', function () { go('codezone'); }));
    var box = E('div'); M.appendChild(box);
    function go2() { window.NXREF_UI(box); }
    if (window.NXREF_UI) return go2();
    box.appendChild(E('p', 'mu', 'Loading…'));
    var s = document.createElement('script'); s.src = 'nexora-ref.js?v=1'; s.onload = function () { box.innerHTML = ''; go2(); };
    s.onerror = function () { box.innerHTML = '<div class="card"><p>Could not load the reference. It needs an internet connection the first time.</p></div>'; }; document.head.appendChild(s);
  });

  /* ================= MENU ART + CODING ZONE ================= */
  var PAL = { home: ['#0ea5e9', '#6366f1'], play: ['#7c3aed', '#ec4899'], lab: ['#1e1b4b', '#7c3aed'], codezone: ['#0f172a', '#2563eb'], explore: ['#0891b2', '#16a34a'], lang: ['#db2777', '#f59e0b'], studio: ['#f97316', '#e11d48'], plan: ['#0d9488', '#2563eb'], career: ['#4f46e5', '#0ea5e9'], ai: ['#6d28d9', '#06b6d4'], cards: ['#2563eb', '#9333ea'], ptable: ['#065f46', '#0e7490'], mathlab: ['#1d4ed8', '#0f766e'], exam: ['#b45309', '#be123c'], daily5: ['#ea580c', '#facc15'], certs: ['#a16207', '#7c2d12'], typing: ['#334155', '#0891b2'], kerala: ['#15803d', '#0369a1'], notes: ['#7c3aed', '#db2777'], statsx: ['#0f766e', '#1d4ed8'], codeguide: ['#1e3a8a', '#7c3aed'], reflib: ['#0f766e', '#1e40af'], codeplay: ['#111827', '#059669'], cloud: ['#0369a1', '#7c3aed'] };
  function motif(id) {
    var W = 'rgba(255,255,255,.92)', W2 = 'rgba(255,255,255,.45)', Y = '#fde047', P = '#f472b6', C = '#67e8f9', G = '#86efac', i, s = '';
    function r(x, y, w, h, f, rx) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx || 0) + '" fill="' + f + '"/>'; }
    function c(x, y, rr, f, st) { return '<circle cx="' + x + '" cy="' + y + '" r="' + rr + '" fill="' + (f || 'none') + '"' + (st ? ' stroke="' + st + '" stroke-width="2.5"' : '') + '/>'; }
    function t(x, y, sz, txt, f) { return '<text x="' + x + '" y="' + y + '" font-size="' + sz + '" font-weight="800" font-family="system-ui,sans-serif" text-anchor="middle" fill="' + (f || W) + '">' + txt + '</text>'; }
    function pth(d, st, w, f) { return '<path d="' + d + '" fill="' + (f || 'none') + '" stroke="' + (st || 'none') + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
    switch (id) {
      case 'home': [26, 40, 32, 54, 66].forEach(function (h, k) { s += r(58 + k * 20, 78 - h, 13, h, k === 4 ? Y : W, 3); }); s += pth('M58 40 L80 32 L100 38 L120 22 L142 10', Y, 3); break;
      case 'play': s += r(56, 26, 88, 40, W2, 20) + r(66, 34, 68, 24, 'rgba(0,0,0,.25)', 12) + r(76, 39, 14, 5, W, 2) + r(80.5, 34.5, 5, 14, W, 2) + c(116, 42, 4, Y) + c(126, 48, 4, P) + c(106, 48, 4, C); break;
      case 'lab': s += c(100, 45, 21, '#a78bfa') + c(93, 38, 6, 'rgba(255,255,255,.35)') + '<ellipse cx="100" cy="47" rx="42" ry="10" fill="none" stroke="' + Y + '" stroke-width="3" transform="rotate(-18 100 47)"/>' + c(150, 20, 5, C) + c(46, 68, 3.5, P); break;
      case 'codezone': case 'codeplay': s += r(46, 12, 108, 66, 'rgba(0,0,0,.35)', 8) + r(46, 12, 108, 13, 'rgba(255,255,255,.18)', 8) + c(55, 18.5, 2.6, '#f87171') + c(64, 18.5, 2.6, Y) + c(73, 18.5, 2.6, G) + t(100, 62, 30, '&lt;/&gt;', C) + r(58, 34, 40, 4, W2, 2) + r(58, 43, 26, 4, G, 2); break;
      case 'explore': s += c(100, 45, 30, 'rgba(255,255,255,.12)', W) + '<ellipse cx="100" cy="45" rx="13" ry="30" fill="none" stroke="' + W + '" stroke-width="2"/>' + '<ellipse cx="100" cy="45" rx="30" ry="11" fill="none" stroke="' + W + '" stroke-width="2"/>' + pth('M70 45 H130', W, 2) + c(112, 30, 4, Y); break;
      case 'lang': s += r(48, 14, 62, 34, W, 12) + pth('M62 48 L56 60 L76 48', null, 0, W) + t(79, 38, 22, 'അ', '#be185d') + r(94, 40, 58, 32, Y, 12) + pth('M138 72 L146 82 L128 72', null, 0, Y) + t(123, 63, 22, 'A', '#9a3412'); break;
      case 'studio': s += '<ellipse cx="100" cy="46" rx="38" ry="30" fill="rgba(255,255,255,.88)"/>' + c(82, 36, 6, '#ef4444') + c(98, 28, 6, '#3b82f6') + c(116, 34, 6, '#22c55e') + c(122, 52, 6, Y) + c(92, 56, 8, '#f97316') + pth('M134 14 L158 66', Y, 5); break;
      case 'plan': s += r(62, 18, 76, 58, W, 8) + r(62, 18, 76, 14, '#f43f5e', 8) + [0, 1, 2].map(function (a) { return [0, 1, 2].map(function (b) { return c(78 + a * 22, 44 + b * 12, 3.4, a === 1 && b === 1 ? '#16a34a' : '#94a3b8'); }).join(''); }).join(''); break;
      case 'career': s += c(100, 45, 30, 'rgba(255,255,255,.14)', W) + '<polygon points="100,20 108,45 100,70 92,45" fill="' + P + '"/><polygon points="100,70 92,45 108,45" fill="' + W + '"/>' + c(100, 45, 4, '#1e1b4b') + t(100, 17, 10, 'N', W); break;
      case 'ai': s += r(66, 26, 68, 44, W, 14) + c(86, 46, 7, '#1e1b4b') + c(114, 46, 7, '#1e1b4b') + c(88, 44, 2.5, C) + c(116, 44, 2.5, C) + r(88, 58, 24, 4, '#6d28d9', 2) + r(98, 12, 4, 14, W, 2) + c(100, 11, 5, Y) + r(58, 40, 8, 16, W2, 3) + r(134, 40, 8, 16, W2, 3); break;
      case 'cards': s += '<g transform="rotate(-14 100 45)">' + r(66, 16, 50, 64, W2, 8) + '</g>' + '<g transform="rotate(10 100 45)">' + r(84, 14, 50, 64, 'rgba(255,255,255,.6)', 8) + '</g>' + r(74, 12, 52, 66, W, 8) + t(100, 52, 28, '?', '#7c3aed'); break;
      case 'ptable': for (i = 0; i < 18; i++) { s += r(40 + (i % 6) * 21, 14 + Math.floor(i / 6) * 22, 18, 19, ['#fca5a5', '#fde047', '#86efac', '#67e8f9', '#c4b5fd', '#fdba74'][(i * 5) % 6], 4); } s += t(49, 29, 11, 'H', '#7f1d1d'); break;
      case 'mathlab': s += pth('M40 70 H162 M52 14 V80', W2, 2) + pth('M52 76 Q92 -10 132 76', Y, 3.5) + pth('M52 46 Q72 14 92 46 T132 46 T162 46', C, 3); break;
      case 'exam': s += r(66, 10, 68, 72, W, 8) + [0, 1, 2].map(function (k) { return r(78, 24 + k * 16, 36, 4, '#cbd5e1', 2) + pth('M120 ' + (26 + k * 16) + ' l4 4 l8 -8', '#16a34a', 3); }).join('') + t(112, 78, 12, 'A+', '#be123c'); break;
      case 'daily5': for (i = 0; i < 8; i++) { var a = i * Math.PI / 4; s += pth('M' + (100 + Math.cos(a) * 28) + ' ' + (45 + Math.sin(a) * 28) + ' L' + (100 + Math.cos(a) * 38) + ' ' + (45 + Math.sin(a) * 38), W, 3); } s += c(100, 45, 22, Y) + t(100, 54, 26, '5', '#9a3412'); break;
      case 'certs': s += '<polygon points="82,50 70,84 86,76 92,86 98,56" fill="#ef4444"/><polygon points="118,50 130,84 114,76 108,86 102,56" fill="#dc2626"/>' + c(100, 38, 26, Y) + c(100, 38, 19, '#fbbf24', '#f59e0b') + t(100, 47, 24, '★', '#92400e'); break;
      case 'typing': for (i = 0; i < 3; i++) { for (var k = 0; k < 8 - (i === 2 ? 3 : 0); k++) s += r((i === 2 ? 64 : 42 + i * 6) + k * (i === 2 ? 14 : 15), 18 + i * 17, i === 2 ? 56 : 12, 12, i === 2 ? W : W2, 3); if (i === 2) break; } s += r(60, 62, 80, 12, W, 3); break;
      case 'kerala': s += c(150, 22, 11, Y) + pth('M20 68 Q40 60 60 68 T100 68 T140 68 T180 68', C, 3) + pth('M30 78 Q50 70 70 78 T110 78 T150 78 T190 78', 'rgba(255,255,255,.5)', 3) + pth('M92 66 Q96 46 90 26', '#92400e', 5) + pth('M90 26 Q72 18 62 28 M90 26 Q76 12 66 14 M90 26 Q100 10 112 14 M90 26 Q108 20 118 30', '#bbf7d0', 4); break;
      case 'notes': s += r(62, 10, 64, 72, W, 7) + r(62, 10, 10, 72, '#a78bfa', 7) + [0, 1, 2, 3].map(function (k) { return r(80, 24 + k * 14, 36, 3, '#cbd5e1', 2); }).join('') + pth('M134 70 L152 22', Y, 6) + pth('M134 70 L137 78 L142 72', P, 3); break;
      case 'cloud': s += '<path d="M70 62 a16 16 0 0 1 4-31 a24 24 0 0 1 46 6 a13 13 0 0 1 -2 25 z" fill="#fff" opacity=".9"/>' + pth('M100 56 V40 M94 46 L100 40 L106 46', Y, 4); break;
      case 'statsx': s += c(100, 46, 28, 'none', 'rgba(255,255,255,.35)') + '<circle cx="100" cy="46" r="28" fill="none" stroke="' + Y + '" stroke-width="5" stroke-dasharray="110 70" stroke-linecap="round" transform="rotate(-90 100 46)"/>' + pth('M100 46 V30 M100 46 L112 52', W, 3) + r(94, 10, 12, 5, W, 2); break;
      case 'codeguide': s += r(52, 16, 44, 58, W, 5) + r(104, 16, 44, 58, 'rgba(255,255,255,.85)', 5) + t(74, 52, 20, '&lt;/&gt;', '#4338ca') + [0, 1, 2].map(function (k) { return r(112, 28 + k * 11, 28, 3, '#94a3b8', 2); }).join(''); break;
      case 'reflib': s += c(92, 40, 22, 'rgba(255,255,255,.18)', W) + pth('M109 56 L132 80', W, 6) + t(92, 48, 18, '{ }', Y); break;
      default: s += t(100, 56, 40, '★', W);
    }
    return s;
  }
  window.NX_ART = function (id, tall) {
    var p = PAL[id] || ['#334155', '#475569'], h = tall ? 120 : 76, g = 'ga_' + id, i, st = '';
    for (i = 0; i < 9; i++) st += '<circle cx="' + ((i * 47 + 13) % 196 + 2) + '" cy="' + ((i * 31 + 7) % 84 + 3) + '" r="' + (0.6 + (i % 3) * .5) + '" fill="#fff" opacity="' + (.25 + (i % 4) * .15) + '"/>';
    return '<svg viewBox="0 0 200 90" preserveAspectRatio="xMidYMid meet" width="100%" height="' + h + '" style="display:block" aria-hidden="true"><defs><linearGradient id="' + g + '" gradientUnits="userSpaceOnUse" x1="-100" y1="-60" x2="300" y2="150"><stop offset="0" stop-color="' + p[0] + '"/><stop offset="1" stop-color="' + p[1] + '"/></linearGradient><radialGradient id="' + g + 'r" gradientUnits="userSpaceOnUse" cx="100" cy="45" r="85"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect x="-400" y="-200" width="1000" height="500" fill="url(#' + g + ')"/><rect x="-400" y="-200" width="1000" height="500" fill="url(#' + g + 'r)"/>' + st + motif(id) + '</svg>';
  };
  reg('codezone', '💻', 'Coding Zone', 'Learn coding: guide, reference library and playground', function () {
    var h = E('div', 'card'); h.style.cssText = 'padding:0;overflow:hidden'; h.innerHTML = window.NX_ART('codezone', true) + '<div style="padding:12px 14px 14px"><h2>💻 Coding Zone</h2><p class="mu">Learn what coding is, what each language is for, look up any tag or function, and try code yourself.</p></div>'; M.appendChild(h);
    var n = 0; try { n = Object.keys(window.NXREF && NXREF.data || {}).reduce(function (a, k) { return a + NXREF.data[k].length; }, 0); } catch (e) { }
    [['codeguide', '📚', 'Coding Guide', 'What coding is, 19 languages and what each is used for, web trio demo, quiz'], ['reflib', '📖', 'Code Reference', 'Search every tag, property, function and command with live examples'], ['code', '▶', 'Coding Playground', 'Write and run HTML, CSS, JavaScript and Python']].forEach(function (k) {
      var b = E('button', ''); b.type = 'button'; b.style.cssText = 'display:block;width:100%;text-align:left;padding:0;overflow:hidden;border-radius:16px;border:1px solid #ffffff1f;background:var(--pn);color:var(--t);font:inherit;cursor:pointer;margin-bottom:10px';
      b.innerHTML = window.NX_ART(k[0] === 'code' ? 'codeplay' : k[0]) + '<div style="padding:10px 14px 12px"><b style="font-size:16px">' + k[1] + ' ' + k[2] + '</b><div class="mu" style="font-size:12px">' + k[3] + '</div></div>'; b.onclick = function () { go(k[0]); }; M.appendChild(b);
    });
  });
  items = items.filter(function (k) { return k[0] !== 'codeguide' && k[0] !== 'reflib'; });
  window.NX_ITEMS = items;
  /* ================= CLOUD: account + leaderboard (Supabase REST, no library) ================= */
  var SB = window.NEXORA_SB || {};
  function sbOn() { return !!(SB.url && SB.key); }
  function sess() { return J('sbsess', null); }
  function sbFetch(path, opt, tok) {
    opt = opt || {}; var h = { apikey: SB.key, 'Content-Type': 'application/json' };
    h.Authorization = 'Bearer ' + (tok || SB.key); if (opt.prefer) h.Prefer = opt.prefer;
    return fetch(SB.url + path, { method: opt.method || 'GET', headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined })
      .then(function (r) { return r.text().then(function (t) { var d = null; try { d = t ? JSON.parse(t) : null; } catch (e) { } if (!r.ok) throw new Error((d && (d.msg || d.message || d.error_description || d.error)) || ('Error ' + r.status)); return d; }); });
  }
  function saveSess(d) { if (d && d.access_token) { S('sbsess', { at: d.access_token, rt: d.refresh_token, uid: d.user && d.user.id, exp: Date.now() + (d.expires_in || 3600) * 1000 - 60000 }); return true; } return false; }
  function token() {
    var s = sess(); if (!s) return Promise.reject(new Error('Not signed in'));
    if (Date.now() < s.exp) return Promise.resolve(s);
    return sbFetch('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.rt } }).then(function (d) { d.user = d.user || { id: s.uid }; saveSess(d); return sess(); }).catch(function (e) { S('sbsess', null); throw e; });
  }
  function pushProfile(show) {
    return token().then(function (s) {
      var row = { id: s.uid, display_name: (P.name || 'Learner').slice(0, 24), xp: P.xp | 0, streak: P.streak | 0, last_active: today() };
      if (typeof show === 'boolean') row.show_on_leaderboard = show;
      return sbFetch('/rest/v1/profiles?on_conflict=id', { method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal', body: row }, s.at);
    });
  }
  window.NX_CLOUD_SYNC = function () { if (sbOn() && sess()) pushProfile().catch(function () { }); };
  reg('cloud', '🌐', 'Account & Leaderboard', 'Sign in, save progress online, opt in to the leaderboard', function () {
    M.appendChild(head('🌐 Account & Leaderboard', 'Optional. Your progress always works offline. Online you can save it and join the leaderboard.'));
    if (!sbOn()) { M.appendChild(card('<p class="mu">Online features are not connected yet.</p>')); return; }
    var box = E('div'); M.appendChild(box); var lb = E('div'); M.appendChild(lb);
    function msg(el, t, bad) { el.textContent = t; el.style.color = bad ? '#fb7185' : '#4ade80'; }
    function board() {
      lb.innerHTML = ''; var c = card('<h3>🏆 Top learners</h3><p class="mu">Only people who chose to show their name appear here.</p>'); lb.appendChild(c);
      var st = E('p', 'mu', 'Loading…'); c.appendChild(st);
      sbFetch('/rest/v1/profiles?select=display_name,xp,streak&show_on_leaderboard=eq.true&order=xp.desc&limit=20').then(function (rows) {
        st.remove(); if (!rows || !rows.length) { c.appendChild(E('p', 'mu', 'No one is on the leaderboard yet. Be the first!')); return; }
        rows.forEach(function (r, i) { var d = E('div'); d.style.cssText = 'display:flex;gap:10px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.08)'; d.innerHTML = '<b style="width:28px">' + (i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1) + '</b><span style="flex:1">' + esc(r.display_name) + '</span><b>' + (r.xp | 0) + ' XP</b>'; c.appendChild(d); });
      }).catch(function (e) { st.textContent = 'Could not load: ' + e.message; });
    }
    function out() {
      box.innerHTML = ''; var c = card('<h3>Sign in or create an account</h3><p class="mu">Use an email and a password (6+ characters). Under 13? Ask a parent or teacher first.</p>'); box.appendChild(c);
      var em = inp('Email', ''); em.type = 'email'; var pw = inp('Password', ''); pw.type = 'password'; var m = E('p', 'mu'); c.appendChild(em); c.appendChild(pw);
      function auth(up) {
        var e = em.value.trim(), p = pw.value; if (!/.+@.+\..+/.test(e) || p.length < 6) return msg(m, 'Enter a valid email and a password of 6+ characters.', 1);
        msg(m, 'Please wait…');
        sbFetch(up ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password', { method: 'POST', body: { email: e, password: p } }).then(function (d) {
          if (saveSess(d)) { return pushProfile(false).then(function () { toast('Signed in ✔'); go('cloud'); }); }
          msg(m, 'Check your email to confirm your account, then sign in.');
        }).catch(function (x) { msg(m, x.message, 1); });
      }
      c.appendChild(btn('Sign in', function () { auth(false); }, true)); c.appendChild(btn('Create account', function () { auth(true); })); c.appendChild(m);
    }
    function inn() {
      box.innerHTML = ''; var c = card('<h3>You are signed in ✔</h3><p class="mu">Name shown online: <b>' + esc(P.name || 'Learner') + '</b> · ' + (P.xp | 0) + ' XP · ' + (P.streak | 0) + ' day streak</p>'); box.appendChild(c);
      var m = E('p', 'mu');
      c.appendChild(btn('☁ Save my progress now', function () { msg(m, 'Saving…'); pushProfile().then(function () { msg(m, 'Saved ✔'); board(); }).catch(function (e) { msg(m, e.message, 1); }); }, true));
      var lbl = E('label'); lbl.style.cssText = 'display:flex;gap:8px;align-items:center;margin:10px 0'; var cb = E('input'); cb.type = 'checkbox';
      token().then(function (s) { return sbFetch('/rest/v1/profiles?select=show_on_leaderboard&id=eq.' + s.uid, {}, s.at); }).then(function (r) { cb.checked = !!(r && r[0] && r[0].show_on_leaderboard); }).catch(function () { });
      cb.onchange = function () { pushProfile(cb.checked).then(function () { msg(m, cb.checked ? 'You are on the leaderboard' : 'Hidden from the leaderboard'); board(); }).catch(function (e) { msg(m, e.message, 1); }); };
      lbl.appendChild(cb); lbl.appendChild(E('span', '', 'Show my name and XP on the leaderboard')); c.appendChild(lbl);
      c.appendChild(btn('Sign out', function () { S('sbsess', null); go('cloud'); })); c.appendChild(m);
    }
    if (sess()) inn(); else out(); board();
  });
  (function () { var _a = window.award, t; if (typeof _a !== 'function') return; window.award = function () { var r = _a.apply(this, arguments); clearTimeout(t); t = setTimeout(function () { window.NX_CLOUD_SYNC(); }, 4000); return r; }; })();
(function () {
  var b = document.createElement('button'); b.id = 'maxfab'; b.textContent = '🤖 Ask Max'; b.setAttribute('aria-label', 'Ask Max, the AI teacher');
  b.style.cssText = 'position:fixed;right:14px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:7;border:0;border-radius:24px;padding:11px 16px;font-weight:700;color:#fff;background:linear-gradient(135deg,#6d28d9,#06b6d4);box-shadow:0 6px 18px #0007;display:none';
  document.body.appendChild(b);
  function upd() { try { b.style.display = (window.cur === 'ai' || typeof go !== 'function') ? 'none' : 'block'; } catch (e) {} }
  b.onclick = function () { go('ai'); };
  var _g = window.go; if (typeof _g === 'function') { window.go = function () { var r = _g.apply(this, arguments); upd(); return r; }; }
  setTimeout(upd, 300);
})();
  /* ---- finish: show the new items in the main menu and refresh ---- */
  go('menu');
})();
;(function () {
  var _g = window.go; if (typeof _g !== 'function' || !window.NX_SLIDE) return;
  window.go = function (t, nopush) {
    var self = this, args = arguments, c; try { c = cur; } catch (e) {}
    if (t === c) return _g.apply(self, args);
    var d = (nopush || t === 'menu') ? 'back' : 'fwd', el; try { el = M; } catch (e) {}
    window.NX_SLIDE(function () { _g.apply(self, args); }, d, el);
  };
})();
/* ================= 13. "HEY PAL" INSTANT VOICE NAVIGATOR ================= */
;(function () {
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;

  var siriBtn = document.createElement('button');
  siriBtn.id = 'palfab';
  siriBtn.type = 'button';
  siriBtn.title = 'Toggle "Hey Pal" Instant Voice Navigator';
  siriBtn.setAttribute('aria-label', 'Toggle Hey Pal Voice Navigator');
  siriBtn.style.cssText = 'position:fixed;right:14px;bottom:calc(134px + env(safe-area-inset-bottom));z-index:9990;width:48px;height:48px;border-radius:50%;border:1px solid rgba(125,211,252,0.45);background:radial-gradient(circle at 30% 30%,#1e293b,#0f172a 70%);box-shadow:0 6px 20px rgba(0,0,0,0.45);cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:20px;color:#94a3b8;transition:all .15s ease';
  siriBtn.innerHTML = '✦';
  document.body.appendChild(siriBtn);

  var siriBar = document.createElement('div');
  siriBar.style.cssText = 'display:none;position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:9995;width:min(92vw,420px);padding:12px 16px;border-radius:28px;background:rgba(10,15,30,0.94);backdrop-filter:blur(14px);border:1px solid rgba(125,211,252,0.35);box-shadow:0 12px 40px rgba(0,0,0,0.6);color:#f8fafc;align-items:center;gap:12px;box-sizing:border-box';
  siriBar.innerHTML =
    '<div style="width:32px;height:32px;border-radius:50%;flex-shrink:0;background:radial-gradient(circle at 30% 30%,#fff,#38bdf8,#a855f7);box-shadow:0 0 14px #38bdf8;animation:nxPulse .9s infinite alternate"></div>' +
    '<div style="flex:1;min-width:0">' +
      '<div id="nxSiriLabel" style="font-size:10px;color:#7dd3fc;font-weight:700;letter-spacing:.5px">PAL READY</div>' +
      '<div id="nxSiriText" style="font-size:14px;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Say "Hey Pal" + section…</div>' +
    '</div>' +
    '<button id="nxSiriClose" type="button" style="background:none;border:none;color:#94a3b8;font-size:18px;cursor:pointer;padding:4px 8px">✕</button>';
  document.body.appendChild(siriBar);

  var st = document.createElement('style');
  st.textContent = '@keyframes nxPulse{from{transform:scale(.92)}to{transform:scale(1.08)}}.nx-siri-flash{outline:2px solid #38bdf8 !important;box-shadow:0 0 20px rgba(56,189,248,0.6) !important}';
  document.head.appendChild(st);

  var siriText = siriBar.querySelector('#nxSiriText');
  var siriLabel = siriBar.querySelector('#nxSiriLabel');
  var siriClose = siriBar.querySelector('#nxSiriClose');

  var wakeEnabled = false, awake = false, isRunning = false, handledInTurn = false, awakeTimer = null;

  function setOrbVisual(on) {
    siriBtn.style.background = on
      ? 'radial-gradient(circle at 30% 30%,#e0f2fe,#38bdf8 45%,#a855f7 85%)'
      : 'radial-gradient(circle at 30% 30%,#1e293b,#0f172a 70%)';
    siriBtn.style.boxShadow = on ? '0 6px 24px rgba(56,189,248,0.55)' : '0 6px 20px rgba(0,0,0,0.45)';
    siriBtn.style.color = on ? '#fff' : '#94a3b8';
  }

  function instantJump(el) {
    if (!el) return;
    el.scrollIntoView({ behavior: 'auto', block: 'center' });
    el.classList.add('nx-siri-flash');
    setTimeout(function () { el.classList.remove('nx-siri-flash'); }, 900);
  }

  function tryNavigateNow(raw) {
    var cmd = raw.toLowerCase().trim();
    var target = cmd
      .replace(/^(hey\s+|hi\s+|ok\s+|okay\s+)?(pal|paul)[,\s]*/i, '')
      .replace(/^(please\s+)?(go to|open|show me|show|navigate to|take me to|scroll to|find|click|switch to|go)\s+/i, '')
      .replace(/\s+(section|sub\s*section|subsection|page|tab|screen)$/i, '')
      .trim();

    if (target.length < 2) return false;

    // 1. Instant scroll / history
    if (target === 'top' || target === 'up') { window.scrollTo(0, 0); return 'Top'; }
    if (target === 'bottom' || target === 'down') { window.scrollTo(0, document.body.scrollHeight); return 'Bottom'; }
    if (target === 'back') { window.history.back(); return 'Back'; }

    // 2. Multi-Page HTML Navigation
    var pageRoutes = {
      'home': 'index.html',
      'nexora': 'nexora.html',
      'eduverse': 'eduverse.html',
      'games': 'games.html',
      'kingdom defense': 'kingdom-defense.html',
      'tools': 'tools.html',
      'updates': 'updates.html'
    };

    for (var pageKey in pageRoutes) {
      if (target === pageKey || target.indexOf(pageKey) !== -1) {
        var dest = pageRoutes[pageKey];
        if (!window.location.pathname.endsWith(dest)) {
          window.location.href = dest;
          return pageKey;
        }
      }
    }

    // 3. Instant SPA View Switch (all Nexora views & modules)
    var routeAliases = {
      menu: ['menu', 'main menu', 'all', 'start', 'dashboard'],
      ai: ['ai', 'max', 'teacher', 'ask max', 'chat', 'assistant', 'tutor'],
      cloud: ['leaderboard', 'account', 'rank', 'ranking', 'scores', 'sign in', 'login'],
      cards: ['flashcards', 'flashcard', 'cards', 'deck'],
      ptable: ['periodic table', 'elements', 'chemistry', 'table'],
      mathlab: ['math', 'math lab', 'math visual lab', 'graph', 'fractions', 'geometry'],
      exam: ['exam', 'exam mode', 'test', 'timed test'],
      daily5: ['daily', 'daily challenge', 'streak'],
      certs: ['certificates', 'certificate', 'awards', 'badges'],
      typing: ['typing', 'typing tutor', 'wpm'],
      kerala: ['kerala', 'kerala hub', 'districts'],
      notes: ['notes', 'mind map', 'mindmap', 'note'],
      statsx: ['stats', 'study stats', 'timer', 'focus', 'focus timer', 'pomodoro'],
      codezone: ['coding', 'coding zone'],
      codeguide: ['coding guide', 'languages'],
      reflib: ['code reference', 'reference', 'library'],
      code: ['playground', 'coding playground'],
      play: ['play', 'quiz', 'games'],
      lab: ['lab', 'science lab'],
      explore: ['explore'],
      lang: ['language', 'languages'],
      studio: ['studio'],
      plan: ['plan', 'planner'],
      career: ['career', 'careers']
    };

    if (typeof window.V === 'object') {
      for (var viewKey in routeAliases) {
        if (window.V[viewKey] && routeAliases[viewKey].indexOf(target) !== -1) {
          if (typeof window.go === 'function') window.go(viewKey);
          else { if (typeof M !== 'undefined') M.innerHTML = ''; window.V[viewKey](); }
          return viewKey;
        }
      }
    }

    // 4. Match any visible button, link, heading, card, or sub-section on the current page
    var candidates = document.querySelectorAll('button, a, [role="button"], .card, section, h1, h2, h3, h4, [id], [data-section]');
    var exactEl = null, partialEl = null;

    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (siriBar.contains(el) || el === siriBtn || el.offsetParent === null) continue;
      var text = (el.getAttribute('aria-label') || el.dataset.section || el.id || el.textContent || '').toLowerCase().trim();
      if (!text || text.length > 70) continue;

      if (text === target) { exactEl = el; break; }
      if (!partialEl && target.length >= 3 && text.indexOf(target) !== -1) partialEl = el;
    }

    var match = exactEl || partialEl;
    if (match) {
      if (match.tagName === 'BUTTON' || match.tagName === 'A' || match.onclick || match.getAttribute('role') === 'button') {
        match.click();
      } else {
        instantJump(match);
      }
      return (match.getAttribute('aria-label') || match.textContent || target).trim().slice(0, 30);
    }

    return false;
  }

  var rec = new SR();
  rec.continuous = false;
  rec.interimResults = true;

  function startPalListener() {
    if (!wakeEnabled || isRunning) return;
    var maxLiveEl = document.getElementById('nxJellyCanvas');
    if (maxLiveEl && maxLiveEl.offsetParent !== null) {
      setTimeout(startPalListener, 1000);
      return;
    }
    rec.lang = (typeof J === 'function' && J('ail', 'en') === 'ml') ? 'ml-IN' : 'en-IN';
    try { rec.start(); } catch (err) {}
  }

  function finishTurn(label) {
    handledInTurn = true;
    awake = false;
    clearTimeout(awakeTimer);
    siriBar.style.display = 'flex';
    siriLabel.textContent = 'DONE';
    siriText.textContent = label;
    try { rec.abort(); } catch (err) {}
    setTimeout(function () {
      if (!awake) siriBar.style.display = 'none';
    }, 650);
  }

  rec.onstart = function () {
    isRunning = true;
    handledInTurn = false;
  };

  rec.onresult = function (e) {
    if (handledInTurn) return;
    var transcript = '';
    for (var i = 0; i < e.results.length; i++) {
      transcript += e.results[i][0].transcript;
    }
    var lower = transcript.toLowerCase().trim();
    var isFinal = e.results[e.results.length - 1].isFinal;
    var wakeRegex = /\b(hey|hi|ok|okay)\s+(pal|paul)\b/i;

    if (wakeRegex.test(lower)) {
      var afterWake = lower.replace(/^.*?\b(hey|hi|ok|okay)\s+(pal|paul)\b[,\s]*/i, '').trim();
      if (!awake) {
        awake = true;
        clearTimeout(awakeTimer);
        siriBar.style.display = 'flex';
        siriLabel.textContent = 'LISTENING…';
        awakeTimer = setTimeout(function () { awake = false; siriBar.style.display = 'none'; }, 5000);
      }
      siriText.textContent = afterWake || 'Go ahead…';

      if (afterWake) {
        var hit = tryNavigateNow(afterWake);
        if (hit) { finishTurn(hit); return; }
      }
    } else if (awake) {
      siriText.textContent = transcript;
      var hit2 = tryNavigateNow(lower);
      if (hit2) { finishTurn(hit2); return; }
    }

    if (isFinal && awake && !handledInTurn) {
      siriLabel.textContent = 'NOT FOUND';
      setTimeout(function () { awake = false; siriBar.style.display = 'none'; }, 800);
    }
  };

  rec.onerror = function (e) {
    isRunning = false;
    if (e.error === 'not-allowed') {
      wakeEnabled = false;
      setOrbVisual(false);
      return;
    }
    if (wakeEnabled) setTimeout(startPalListener, 50);
  };

  rec.onend = function () {
    isRunning = false;
    if (wakeEnabled) setTimeout(startPalListener, 30);
  };

  function enablePalMode(showBanner) {
    if (wakeEnabled) return;
    wakeEnabled = true;
    sessionStorage.setItem('nx_pal_on', '1');
    setOrbVisual(true);
    if (showBanner) {
      siriBar.style.display = 'flex';
      siriLabel.textContent = 'PAL ACTIVE';
      siriText.textContent = 'Say "Hey Pal" + section…';
      setTimeout(function () { if (!awake) siriBar.style.display = 'none'; }, 1000);
    }
    startPalListener();
  }

  function disablePalMode() {
    wakeEnabled = false;
    awake = false;
    sessionStorage.setItem('nx_pal_on', '0');
    clearTimeout(awakeTimer);
    setOrbVisual(false);
    try { rec.abort(); } catch (err) {}
    siriBar.style.display = 'none';
  }

  siriBtn.onclick = function (e) {
    e.stopPropagation();
    if (wakeEnabled) disablePalMode();
    else enablePalMode(true);
  };

  siriClose.onclick = function (e) {
    e.stopPropagation();
    awake = false;
    clearTimeout(awakeTimer);
    siriBar.style.display = 'none';
  };

  if (sessionStorage.getItem('nx_pal_on') !== '0') {
    var autoArm = function () {
      document.removeEventListener('pointerdown', autoArm, true);
      document.removeEventListener('keydown', autoArm, true);
      enablePalMode(false);
    };
    document.addEventListener('pointerdown', autoArm, true);
    document.addEventListener('keydown', autoArm, true);
    try { enablePalMode(false); } catch (err) {}
  }
})();
