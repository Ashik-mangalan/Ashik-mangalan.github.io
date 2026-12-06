// NEXORA AI teacher: Cloudflare Worker. The API key lives ONLY here as a secret, never in the website.
// Deploy: see AI_SETUP.md. NOT tested against the live API yet.
const ALLOWED_ORIGIN = 'https://ashik-mangalan.github.io';
const MAX_LEN = 600, hits = new Map();
const LANG = { en: 'English', ml: 'Malayalam (use Malayalam script)', ar: 'Arabic' };
const SYSTEM = (lang, level) => `You are NEXORA's friendly study teacher for school students.
Reply in ${LANG[lang]}. The student's level is ${level}: adapt vocabulary and depth to it.
Explain step by step in simple language, give one real-world example, and for maths/science show the working.
After explaining, offer 1-2 short practice questions only if the student asks or it clearly helps.
Keep answers under 200 words. Stay on educational topics. Politely refuse anything unsafe, adult, or unrelated to learning.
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
    const model = env.MODEL || 'gemini-2.0-flash';
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({ system_instruction: { parts: [{ text: SYSTEM(lang, level) }] }, contents, generationConfig: { maxOutputTokens: 700, temperature: 0.5 } })
    });
    if (!r.ok) return json({ error: 'ai unavailable' }, 502);
    const d = await r.json();
    const text = d && d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts && d.candidates[0].content.parts.map(p => p.text || '').join('');
    return json({ reply: text || 'Sorry, I could not answer that.' });
  }
};
