// /api/views?case=<slug>: the case study view counter on the live site.
// Storage: Upstash Redis over its REST API (no dependencies), the same store as /api/notes.
// Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in the Vercel project.
// GET  -> { count }            the total for that case study
// POST -> { count }            counts a view, at most once per visitor per case every 6 hours
const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const CASES = ['healthcare', 'staffcare', 'adani'], WINDOW = 6 * 3600;
const crypto = require('crypto');

async function redis(...cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error('store ' + r.status);
  return (await r.json()).result;
}
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse/i;

module.exports = async (req, res) => {
  res.setHeader('cache-control', 'no-store');
  if (!URL_ || !TOKEN) return res.status(503).json({ error: 'Views are not set up yet.' });
  const slug = String((req.query && req.query.case) || '');
  if (!CASES.includes(slug)) return res.status(400).json({ error: 'Unknown case study.' });
  const key = 'views:' + slug;
  try {
    if (req.method === 'POST' && !BOT.test(String(req.headers['user-agent'] || ''))) {
      // one view per visitor per window; the visitor is a hash, never the raw address
      const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim();
      const who = crypto.createHash('sha256').update(ip + '|' + (req.headers['user-agent'] || '')).digest('hex').slice(0, 24);
      const fresh = await redis('SET', `views:seen:${slug}:${who}`, '1', 'EX', WINDOW, 'NX');
      if (fresh === 'OK') return res.status(200).json({ count: Number(await redis('INCR', key)) });
    }
    if (req.method !== 'GET' && req.method !== 'POST') { res.setHeader('allow', 'GET, POST'); return res.status(405).json({ error: 'Method not allowed.' }); }
    return res.status(200).json({ count: Number(await redis('GET', key)) || 0 });
  } catch (e) {
    return res.status(500).json({ error: 'The counter is resting.' });
  }
};
