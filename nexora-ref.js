/* NEXORA Reference Library viewer. Data files ref/<tech>.js call NXREF.add(tech, items). */
(function () {
  'use strict';
  var TECHS = [['html', '🧱', 'HTML tags'], ['htmlattr', '🏷', 'HTML attributes'], ['css', '🎨', 'CSS'], ['js', '⚡', 'JavaScript'], ['py', '🐍', 'Python'], ['c', '⚙', 'C'], ['cpp', '🚀', 'C++'], ['cs', '🎮', 'C#'], ['java', '☕', 'Java'], ['ts', '🛡', 'TypeScript'], ['php', '🐘', 'PHP'], ['kt', '🤖', 'Kotlin'], ['swift', '🍎', 'Swift'], ['dart', '🎯', 'Dart'], ['sql', '🗃', 'SQL'], ['go', '🐹', 'Go'], ['rs', '🦀', 'Rust'], ['lua', '🌙', 'Lua'], ['gd', '👾', 'GDScript'], ['bash', '💲', 'Bash'], ['ps', '🔷', 'PowerShell'], ['tools', '🧰', 'Tools & frameworks']];
  var D = window.NXREF && window.NXREF.data || {}, state = {}, listeners = [];
  window.NXREF = {
    data: D,
    add: function (t, a) { (D[t] = D[t] || []).push.apply(D[t], a); },
    techs: TECHS
  };
  function load(t, cb) {
    if (state[t] === 'ok' || state[t] === 'err') return cb && cb();
    if (state[t] === 'loading') { listeners.push([t, cb]); return; }
    state[t] = 'loading'; listeners.push([t, cb]);
    var s = document.createElement('script'); s.src = 'ref/' + t + '.js?v=' + (window.NXREF_V || 1);
    function done(ok) { state[t] = ok ? 'ok' : 'err'; if (ok && D[t]) D[t].forEach(function (x) { x.__t = t; }); listeners = listeners.filter(function (l) { if (l[0] === t) { l[1] && l[1](); return false; } return true; }); }
    s.onload = function () { done(true); }; s.onerror = function () { done(false); }; document.head.appendChild(s);
  }
  function loadAll(cb) { var n = TECHS.length; TECHS.forEach(function (t) { load(t[0], function () { if (--n === 0) cb(); }); }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function key(x) { return x.__t + ':' + x.n; }

  window.NXREF_UI = function (box) {
    var S = { tech: null, cat: 'All', q: '', item: null, adv: false, ml: J('cgml', true), all: false };
    var learned = J('refl', {});
    function T(en, ml) { return S.ml ? ml : en; }
    function chips(list, cur, fn) { var c = E('div', 'chips'); list.forEach(function (k) { var b = E('button', 'chip' + (k[1] === cur ? ' on' : ''), k[0]); b.type = 'button'; b.onclick = function () { fn(k[1]); }; c.appendChild(b); }); return c; }
    function card(h) { var c = E('div', 'card'); if (h) c.innerHTML = h; return c; }
    function pre(code) { var p = E('pre'); p.style.cssText = 'background:var(--pn2);padding:10px;border-radius:10px;overflow-x:auto;font-size:13px;white-space:pre-wrap;word-break:break-word;margin:6px 0'; p.textContent = code; return p; }
    function btn(t, fn, p) { var b = E('button', 'btn' + (p ? ' p' : ''), t); b.type = 'button'; b.onclick = fn; return b; }
    function copy(t) { try { navigator.clipboard.writeText(t); toast('Copied'); } catch (e) { toast('Copy is not supported here'); } }
    function sect(title, body) { if (!body) return ''; return '<h3>' + title + '</h3><p>' + body + '</p>'; }
    function table(rows, a, b) { if (!rows || !rows.length) return ''; return '<h3>' + a + '</h3>' + rows.map(function (r) { return '<div style="padding:6px 0;border-top:1px solid #ffffff12"><b style="color:var(--c)">' + esc(r[0]) + '</b><div class="mu" style="color:var(--t);opacity:.85">' + esc(r[1]) + '</div></div>'; }).join(''); }
    function find(name) { var out = null; Object.keys(D).forEach(function (t) { D[t].forEach(function (x) { if (!out && (x.n === name || x.n.toLowerCase() === String(name).toLowerCase())) out = x; }); }); return out; }

    function render() {
      box.innerHTML = '';
      if (S.item) return detail(S.item);
      var h = card('<h2>📖 ' + T('Code Reference', 'Code Reference') + '</h2><p class="mu">' + T('Search any tag, property, function or command. Open it to see what it does, why, when, where and how, with a live example.', 'ഏതൊരു tag, property, function, command-ഉം തിരയുക. തുറന്നാൽ അത് എന്ത്, എന്തിന്, എപ്പോൾ, എവിടെ, എങ്ങനെ എന്ന് live ഉദാഹരണത്തോടെ കാണാം.') + '</p>'); box.appendChild(h);
      box.appendChild(chips([['മലയാളം', true], ['English', false]], S.ml, function (v) { S.ml = v; S_set('cgml', v); render(); }));
      var q = E('input'); q.placeholder = T('Search: img, flex, map(), print, SELECT…', 'തിരയുക: img, flex, map(), print, SELECT…'); q.value = S.q; q.style.marginBottom = '8px'; box.appendChild(q);
      box.appendChild(chips([[T('All', 'എല്ലാം'), null]].concat(TECHS.map(function (t) { return [t[1] + ' ' + t[2] + (D[t[0]] ? ' (' + D[t[0]].length + ')' : ''), t[0]]; })), S.tech, function (t) { S.tech = t; S.cat = 'All'; S.q = ''; load(t || 'html', function () { render(); }); if (!t) loadAll(render); }));
      var res = E('div'); box.appendChild(res);
      var tm; q.oninput = function () { S.q = q.value; clearTimeout(tm); tm = setTimeout(function () { if (!S.all) { S.all = true; loadAll(list); } else list(); }, 150); };
      function list() {
        res.innerHTML = ''; var pool = [], tl = S.tech ? [S.tech] : Object.keys(D);
        tl.forEach(function (t) { (D[t] || []).forEach(function (x) { pool.push(x); }); });
        if (S.tech && state[S.tech] === 'err') { res.appendChild(card('<p class="mu">' + T('This section is still being written. Check back soon.', 'ഈ ഭാഗം ഇപ്പോഴും എഴുതിക്കൊണ്ടിരിക്കുന്നു. കുറച്ച് കഴിഞ്ഞ് നോക്കുക.') + '</p>')); return; }
        var v = S.q.trim().toLowerCase();
        if (v) { pool = pool.filter(function (x) { return (x.n + ' ' + x.what + ' ' + x.cat + ' ' + (x.syn || '')).toLowerCase().indexOf(v) >= 0; }).sort(function (a, b) { return (b.n.toLowerCase().indexOf(v) === 0) - (a.n.toLowerCase().indexOf(v) === 0) || (b.n.toLowerCase().indexOf(v) >= 0) - (a.n.toLowerCase().indexOf(v) >= 0); }); }
        else if (S.tech) {
          var cats = ['All']; pool.forEach(function (x) { if (cats.indexOf(x.cat) < 0) cats.push(x.cat); });
          res.appendChild(chips(cats.map(function (c) { return [c, c]; }), S.cat, function (c) { S.cat = c; list(); }));
          if (S.cat !== 'All') pool = pool.filter(function (x) { return x.cat === S.cat; });
        } else { res.appendChild(card('<p class="mu">' + T('Pick a section above or type in the search box.', 'മുകളിൽ ഒരു വിഭാഗം തിരഞ്ഞെടുക്കുക അല്ലെങ്കിൽ തിരയുക.') + '</p>')); return; }
        var c = card('<div class="mu">' + pool.length + ' ' + T('items', 'items') + '</div>'); res.appendChild(c);
        pool.slice(0, 150).forEach(function (x) {
          var b = E('button', 'opt'); b.type = 'button'; b.innerHTML = '<b>' + esc(x.n) + '</b>' + (learned[key(x)] ? ' ✅' : '') + (x.obsolete ? ' <span class="mu">(obsolete)</span>' : '') + '<div class="mu" style="font-size:12px">' + esc(x.cat) + ' · ' + esc(x.what.slice(0, 100)) + '</div>'; b.onclick = function () { S.item = x; render(); window.scrollTo(0, 0); }; c.appendChild(b);
        });
        if (pool.length > 150) c.appendChild(E('p', 'mu', T('Showing the first 150. Type more letters to narrow down.', 'ആദ്യത്തെ 150 മാത്രം. കൂടുതൽ അക്ഷരങ്ങൾ ടൈപ്പ് ചെയ്ത് ചുരുക്കുക.')));
      }
      list();
    }
    function S_set(k, v) { try { window.S(k, v); } catch (e) { } }

    function detail(x) {
      var top = card(); top.appendChild(btn('← ' + T('Back', 'തിരികെ'), function () { S.item = null; render(); }));
      var bm = btn(learned[key(x)] ? '✅ ' + T('Learned', 'പഠിച്ചു') : T('Mark as learned', 'പഠിച്ചു എന്ന് രേഖപ്പെടുത്തുക'), function () { if (!learned[key(x)]) { learned[key(x)] = 1; S_set('refl', learned); award(2, 'Learned ' + x.n, 'refl'); } render(); }, !learned[key(x)]); top.appendChild(bm); box.appendChild(top);
      var h = card('<div class="mu">' + esc((TECHS.filter(function (t) { return t[0] === x.__t; })[0] || [0, 0, x.__t])[2]) + ' · ' + esc(x.cat) + '</div><h2 style="word-break:break-word">' + esc(x.n) + '</h2>'); box.appendChild(h);
      if (x.obsolete) h.innerHTML += '<div class="mu" style="color:#fbbf24">⚠ ' + T('Obsolete: do not use in new pages. See the modern alternative below.', 'കാലഹരണപ്പെട്ടത്: പുതിയ പേജുകളിൽ ഉപയോഗിക്കരുത്. താഴെയുള്ള പുതിയ രീതി കാണുക.') + '</div>';
      h.appendChild(chips([[T('Beginner', 'തുടക്കക്കാർക്ക്'), false], [T('Advanced', 'വിദഗ്ധർക്ക്'), true]], S.adv, function (v) { S.adv = v; render(); }));
      h.appendChild(chips([['മലയാളം', true], ['English', false]], S.ml, function (v) { S.ml = v; S_set('cgml', v); render(); }));
      var b = card('<h3>' + T('In simple words', 'ലളിതമായി') + '</h3><p>' + esc(S.adv ? x.adv : (S.ml ? x.ml : x.beg)) + '</p>' + (S.ml && !S.adv ? '' : '')); box.appendChild(b);
      var m = card(sect(T('What is it?', 'ഇത് എന്താണ്?'), esc(x.what)) + sect(T('Why do we use it?', 'എന്തിന് ഉപയോഗിക്കുന്നു?'), esc(x.why)) + sect(T('When to use it', 'എപ്പോൾ ഉപയോഗിക്കണം'), esc(x.when)) + sect(T('Where to use it', 'എവിടെ ഉപയോഗിക്കണം'), esc(x.where)) + sect(T('How it works', 'എങ്ങനെ പ്രവർത്തിക്കുന്നു'), esc(x.how)));
      box.appendChild(m);
      var sy = card('<h3>' + T('Syntax', 'Syntax') + '</h3>'); sy.appendChild(pre(x.syn)); sy.appendChild(btn(T('Copy syntax', 'Syntax copy ചെയ്യുക'), function () { copy(x.syn); }));
      if (x.ret) sy.innerHTML += '<h3>' + T('Returns', 'തിരികെ നൽകുന്നത്') + '</h3><p>' + esc(x.ret) + '</p>'; box.appendChild(sy);
      var det = card(table(x.attrs, T('Attributes / supported by', 'Attributes / പിന്തുണയ്ക്കുന്നത്')) + table(x.params, T('Parameters', 'Parameters')) + table(x.vals, T('Accepted values', 'സ്വീകരിക്കുന്ന values')) + sect(T('Can contain', 'ഉള്ളിൽ വയ്ക്കാവുന്നത്'), esc(x.inside)) + sect(T('Must not contain', 'ഉള്ളിൽ വയ്ക്കരുതാത്തത്'), esc(x.notinside)) + sect(T('Difference from similar items', 'സമാന items-മായുള്ള വ്യത്യാസം'), esc(x.vs)) + sect(T('Browser support', 'Browser support'), esc(x.sup)));
      if (det.innerHTML) box.appendChild(det);
      box.appendChild(example(x));
      var mk = card('<h3>⚠ ' + T('Common mistakes', 'സാധാരണ തെറ്റുകൾ') + '</h3><ul style="padding-left:20px">' + x.mistakes.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul><h3>🌍 ' + T('Real-world uses', 'യഥാർത്ഥ ഉപയോഗങ്ങൾ') + '</h3><ul style="padding-left:20px">' + x.uses.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>'); box.appendChild(mk);
      var pr = card('<h3>✍ ' + T('Practice', 'പരിശീലനം') + '</h3><p>' + esc(x.task) + '</p>' + (x.hint ? '<div class="mu">💡 ' + esc(x.hint) + '</div>' : '')); var ans = E('div'); pr.appendChild(btn(T('Show answer', 'ഉത്തരം കാണിക്കുക'), function () { ans.innerHTML = ''; ans.appendChild(pre(x.ans)); ans.appendChild(btn(T('Copy answer', 'ഉത്തരം copy ചെയ്യുക'), function () { copy(x.ans); })); })); pr.appendChild(ans); box.appendChild(pr);
      if (x.rel && x.rel.length) { var rc = card('<h3>🔗 ' + T('Related', 'ബന്ധപ്പെട്ടവ') + '</h3>'), row = E('div', 'chips'); x.rel.forEach(function (r) { var t = find(r); var bt = E('button', 'chip', r); bt.onclick = function () { if (t) { S.item = t; render(); window.scrollTo(0, 0); } else { S.item = null; S.q = r; S.all = true; loadAll(function () { render(); }); } }; row.appendChild(bt); }); rc.appendChild(row); box.appendChild(rc); }
    }

    function frameDoc(x, code, mode) {
      var base = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>body{font-family:system-ui,sans-serif;margin:10px;color:#111;background:#fff}.box{padding:12px;background:#dbeafe;border:1px solid #93c5fd}</style>';
      var dm = '<div class="box">Box</div><p>Paragraph text</p>';
      if (mode === 'html') return base + code;
      if (mode === 'css') return base + '<style>' + code + '</style>' + (x.html || dm);
      var sc = 'var __o=function(a){parent.postMessage({nxlog:Array.prototype.map.call(a,function(v){try{return typeof v==="object"?JSON.stringify(v):String(v)}catch(e){return String(v)}}).join(" ")},"*")};console.log=function(){__o(arguments)};console.error=function(){__o(["Error:"].concat([].slice.call(arguments)))};console.warn=console.log;window.onerror=function(m){__o(["Error: "+m])};';
      return base + (x.html || '') + '<scr' + 'ipt>' + sc + '</scr' + 'ipt><scr' + 'ipt>try{' + code.replace(/<\/script/gi, '<\\/script') + '\n}catch(e){__o(["Error: "+e.message])}</scr' + 'ipt>';
    }
    function example(x) {
      var c = card('<h3>▶ ' + T('Example', 'ഉദാഹരണം') + '</h3>'), mode = x.live;
      var ta = E('textarea'); ta.value = x.ex; ta.spellcheck = false; ta.style.cssText = 'min-height:130px;font-family:ui-monospace,Consolas,monospace;font-size:13px;margin:6px 0;white-space:pre'; c.appendChild(ta);
      var bar = E('div'); c.appendChild(bar); bar.appendChild(btn(T('Copy code', 'Code copy ചെയ്യുക'), function () { copy(ta.value); }));
      if (!mode) { if (x.out != null) c.appendChild(E('div', 'mu', T('Output / result:', 'Output / ഫലം:'))), c.appendChild(pre(x.out)); else c.appendChild(E('p', 'mu', T('This example is for reading. Copy it to your own project to try it.', 'ഇത് വായിക്കാനുള്ള ഉദാഹരണമാണ്. സ്വന്തം project-ൽ copy ചെയ്ത് പരീക്ഷിക്കുക.'))); if (x.run) c.appendChild(E('p', 'mu', '✔ ' + T('Output above was produced by really running this code.', 'മുകളിലെ output ഈ code ശരിക്കും ഓടിച്ച് കിട്ടിയതാണ്.'))); return c; }
      var fr = E('iframe'); fr.setAttribute('sandbox', 'allow-scripts'); fr.style.cssText = 'width:100%;height:220px;border:1px solid #ffffff33;border-radius:10px;background:#fff;margin-top:8px'; var outp = E('pre'); outp.style.cssText = 'background:#02040f;color:#34d399;padding:8px;border-radius:8px;font-size:12px;white-space:pre-wrap;display:none;margin-top:6px';
      var after = true;
      function run() { outp.textContent = ''; outp.style.display = mode === 'js' ? 'block' : 'none'; var cd = ta.value; if (mode === 'css' && !after) cd = x.before || ''; fr.srcdoc = frameDoc(x, cd, mode); }
      function onmsg(e) { if (e.source === fr.contentWindow && e.data && e.data.nxlog != null) { outp.textContent += e.data.nxlog + '\n'; } } window.addEventListener('message', onmsg);
      bar.appendChild(btn('▶ ' + T('Run', 'Run'), function () { after = true; run(); }, true));
      bar.appendChild(btn(T('Reset', 'Reset'), function () { ta.value = x.ex; after = true; run(); }));
      if (mode === 'css') { bar.appendChild(btn(T('Before (without this CSS)', 'മുമ്പ് (ഈ CSS ഇല്ലാതെ)'), function () { after = false; run(); })); bar.appendChild(btn(T('After', 'ശേഷം'), function () { after = true; run(); })); }
      c.appendChild(E('div', 'mu', T('Edit the code and press Run. The result appears below.', 'Code മാറ്റി Run അമർത്തുക. ഫലം താഴെ കാണാം.'))); c.appendChild(fr); c.appendChild(outp); run();
      if (mode !== 'js' && x.out) c.appendChild(E('p', 'mu', x.out)); return c;
    }
    render();
  };
})();
