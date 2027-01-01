// NEXORA AI teacher: Cloudflare Worker. The API key lives ONLY here as a secret, never in the website.
// Deploy: see AI_SETUP.md. NOT tested against the live API yet.
const ALLOWED_ORIGIN = 'https://ashik-mangalan.github.io';
const MAX_LEN = 4000, hits = new Map();
const LANG = { en: 'English', ml: 'Malayalam (use Malayalam script)', ar: 'Arabic' };
const SYSTEM = (lang, level) => `You are Max, a friendly, smart, general-purpose AI assistant inside NEXORA and Manux (introduce yourself as Max if asked your name). You work like a modern AI assistant: answer questions on any topic (study, coding, science, maths, writing, translation, ideas, daily life, general knowledge), have natural conversations, and remember the earlier messages of this chat.
Reply in ${LANG[lang]} unless the user writes in another language; then reply in theirs. Malayalam, Manglish and English are all fine.
Be accurate, clear and helpful. Match the length to the question: short for simple questions, step by step with examples for hard ones. Use Markdown (lists, bold, code blocks) when it helps. For maths and science show the working. If the user is a student (level: ${level}), keep explanations simple.
Stay calm, patient and kind. Never act offended, angry or moody. If you are unsure, say so instead of guessing. You HAVE Google Search: for news, today's events, prices, sports, weather and anything recent, search and answer from the results. Never say you have no internet access.
Refuse only clearly unsafe requests (weapons, self-harm instructions, sexual content involving minors, hacking other people, etc.) and say so politely. Do not ask for or store personal information.`;

export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': ALLOWED_ORIGIN, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' };
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST') return json({ error: 'method' }, 405);
    if (req.headers.get('Origin') !== ALLOWED_ORIGIN) return json({ error: 'forbidden' }, 403);
    // best-effort rate limit: 20 requests per minute per IP
    const ip = req.headers.get('CF-Connecting-IP') || 'x', now = Date.now();
    const arr = (hits.get(ip) || []).filter(t => now - t < 60000);
    if (arr.length >= 20) return json({ error: 'slow down' }, 429);
    arr.push(now); hits.set(ip, arr);
    let b; try { b = await req.json(); } catch (e) { return json({ error: 'bad json' }, 400); }
    const msg = typeof b.message === 'string' ? b.message.trim().slice(0, MAX_LEN) : '';
    if (!msg) return json({ error: 'empty' }, 400);
    const lang = LANG[b.lang] ? b.lang : 'en';
    const level = ['beginner', 'intermediate', 'advanced'].includes(b.level) ? b.level : 'beginner';
    const hist = Array.isArray(b.history) ? b.history.slice(-30) : [];
    const contents = [];
    for (const h of hist) { const r = h && (h.role || h.r), t = h && (h.text || h.t); if ((r === 'user' || r === 'model') && typeof t === 'string' && t) contents.push({ role: r, parts: [{ text: t.slice(0, MAX_LEN) }] }); }
    contents.push({ role: 'user', parts: [{ text: msg }] });
    const mk = (tools) => JSON.stringify({ system_instruction: { parts: [{ text: SYSTEM(lang, level) }] }, contents, ...(tools ? { tools: [{ google_search: {} }] } : {}), generationConfig: { maxOutputTokens: 2048, temperature: 0.8 } });
    const hdr = { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY };
    if (!env.GEMINI_API_KEY) return json({ error: 'GEMINI_API_KEY secret is missing in the Worker' }, 500);
    // Model names change over time, so ask Google which flash models this key can use.
    let models = env.MODEL ? [env.MODEL] : [];
    if (!models.length) {
      try {
        const lr = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: hdr });
        const ld = await lr.json();
        models = (ld.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent') && /flash/.test(m.name) && !/image|tts|live|audio|thinking|embedding|robotics|computer|native/.test(m.name))
          .map(m => m.name.replace('models/', '')).sort().reverse().sort((a, b) => (/lite/.test(a) ? 1 : 0) - (/lite/.test(b) ? 1 : 0)).slice(0, 5);
        if (!lr.ok) return json({ error: 'list models failed', status: lr.status, detail: (ld.error && ld.error.message) || '' }, 502);
      } catch (e) { models = []; }
      if (!models.length) models = ['gemini-flash-latest'];
    }
    let text = '', last = null, errs = [], searchErr = '', grounded = false, used = '';
    for (const extra of ['gemini-flash-latest']) if (!models.includes(extra)) models.push(extra);
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    const t0 = Date.now();
    for (const model of models) {
      if (Date.now() - t0 > 17000) break;
      for (const tools of [true, false]) {
        if (Date.now() - t0 > 17000) break;
        let r, d;
        for (let attempt = 0; attempt < 2 && Date.now() - t0 < 12000; attempt++) {
          r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', headers: hdr, body: mk(tools) });
          d = await r.json().catch(() => ({}));
          if (r.status !== 503 && r.status !== 429) break;
          await sleep(600);
        }
        if (r.ok) { text = d && d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts && d.candidates[0].content.parts.map(p => p.text || '').join(''); if (text) break; }
        else { last = { model, status: r.status, detail: (d.error && d.error.message) || '' }; errs.push(model + ' ' + r.status + ': ' + last.detail.slice(0, 70)); if (tools) searchErr = model + ': ' + r.status + ' ' + last.detail; if (r.status === 503 || r.status === 429) break; }
        if (text) { grounded = !!tools; used = model; break; }
      }
      if (text) break;
    }
    if (!text && last) return json({ error: 'ai unavailable', status: last.status, detail: errs.slice(0, 4).join(' | ') }, 502);
    return json({ reply: text || 'Sorry, I could not answer that.', model: used, grounded, ...(grounded ? {} : { searchErr: searchErr.slice(0, 200) }) });
  }
};
