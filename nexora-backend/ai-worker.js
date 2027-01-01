// NEXORA AI teacher: Cloudflare Worker. The API key lives ONLY here as a secret, never in the website.
// Deploy: see AI_SETUP.md. NOT tested against the live API yet.
const ALLOWED_ORIGIN = 'https://ashik-mangalan.github.io';
const MAX_LEN = 600, hits = new Map();
const LANG = { en: 'English', ml: 'Malayalam (use Malayalam script)', ar: 'Arabic' };
const SYSTEM = (lang, level) => `You are Max, NEXORA's friendly AI study teacher (introduce yourself as Max if asked your name) for school students.
Reply in ${LANG[lang]}. The student's level is ${level}: adapt vocabulary and depth to it.
Explain step by step in simple language, give one real-world example, and for maths/science show the working.
After explaining, offer 1-2 short practice questions only if the student asks or it clearly helps.
Keep answers under 200 words. Stay on educational topics. Politely refuse anything unsafe, adult, or unrelated to learning.
Always stay calm, patient and kind. Never act offended, angry, moody or hurt, and never keep score of how the student speaks; just keep helping.
Do not ask for or store personal information. If unsure, say so instead of guessing.`;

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
    const hist = Array.isArray(b.history) ? b.history.slice(-6) : [];
    const contents = [];
    for (const h of hist) if (h && (h.r === 'user' || h.r === 'model') && typeof h.t === 'string') contents.push({ role: h.r, parts: [{ text: h.t.slice(0, MAX_LEN) }] });
    contents.push({ role: 'user', parts: [{ text: msg }] });
    const body = JSON.stringify({ system_instruction: { parts: [{ text: SYSTEM(lang, level) }] }, contents, generationConfig: { maxOutputTokens: 700, temperature: 0.5 } });
    const hdr = { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY };
    if (!env.GEMINI_API_KEY) return json({ error: 'GEMINI_API_KEY secret is missing in the Worker' }, 500);
    // Model names change over time, so ask Google which flash models this key can use.
    let models = env.MODEL ? [env.MODEL] : [];
    if (!models.length) {
      try {
        const lr = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: hdr });
        const ld = await lr.json();
        models = (ld.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent') && /flash/.test(m.name) && !/image|tts|live|audio|thinking|embedding|robotics|computer|native/.test(m.name))
          .map(m => m.name.replace('models/', '')).sort().reverse().slice(0, 4);
        if (!lr.ok) return json({ error: 'list models failed', status: lr.status, detail: (ld.error && ld.error.message) || '' }, 502);
      } catch (e) { models = []; }
      if (!models.length) models = ['gemini-flash-latest'];
    }
    let text = '', last = null;
    for (const model of models) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', headers: hdr, body });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { text = d && d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts && d.candidates[0].content.parts.map(p => p.text || '').join(''); if (text) break; }
      else last = { model, status: r.status, detail: (d.error && d.error.message) || '' };
    }
    if (!text && last) return json({ error: 'ai unavailable', ...last }, 502);
    return json({ reply: text || 'Sorry, I could not answer that.' });
  }
};
