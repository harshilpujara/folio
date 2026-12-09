// /api/notes: the notes wall on the live site.
// Storage: Upstash Redis over its REST API (no dependencies).
// Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in the Vercel project
// (the Upstash integration in the Vercel marketplace adds both for you).
// GET  -> { notes: [{ id, name, text, t }] }  newest first, up to 300
// POST { name, text } -> { note }            one note, rate-limited per visitor
const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const KEY = 'notes:v1', MAXN = 280, MAXW = 40, KEEP = 500, PER_HOUR = 5;

async function redis(...cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error('store ' + r.status);
  return (await r.json()).result;
}
const clean = (v, n) => String(v || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

module.exports = async (req, res) => {
  res.setHeader('cache-control', 'no-store');
  if (!URL_ || !TOKEN) return res.status(503).json({ error: 'Notes are not set up yet.' });
  try {
    if (req.method === 'GET') {
      const rows = await redis('LRANGE', KEY, 0, 299);
      const notes = (rows || []).map(s => { try { return JSON.parse(s); } catch (e) { return null; } }).filter(Boolean);
      return res.status(200).json({ notes });
    }
    if (req.method === 'POST') {
      let body = req.body;
      if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
      const text = clean(body && body.text, MAXN), name = clean(body && body.name, MAXW);
      if (!text || !name) return res.status(400).json({ error: 'A note needs some words and a name.' });
      const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim();
      const rk = 'notes:rate:' + ip;
      const n = await redis('INCR', rk);
      if (n === 1) await redis('EXPIRE', rk, 3600);
      if (n > PER_HOUR) return res.status(429).json({ error: 'That’s a lot of notes. Try again in a bit.' });
      const note = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name, text, t: Date.now() };
      await redis('LPUSH', KEY, JSON.stringify(note));
      await redis('LTRIM', KEY, 0, KEEP - 1);
      return res.status(201).json({ note });
    }
    res.setHeader('allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (e) {
    return res.status(500).json({ error: 'The notes wall is resting. Try again soon.' });
  }
};
