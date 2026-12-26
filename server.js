// OAuth app readiness guides: static site + live research agent.
// No dependencies. Needs Node 18+ (uses built-in fetch).

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

// Load .env if present, so `node server.js` and VS Code's Run (F5) work without extra flags.
try {
  for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]] && m[2]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch { /* no .env: library still works, live agent stays off */ }

const PORT = Number(process.env.PORT) || 3000;
const API_KEY = process.env.ANTHROPIC_API_KEY || '';
const MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-5-6';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_FILE = path.join(__dirname, 'data', 'guides.json');
// Browsers on these sites may call the API (the GitHub Pages copy of the page).
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://harshita-dev-11.github.io').split(',').map(s => s.trim()).filter(Boolean);
// Spending guards: new guides per visitor per hour, and in total per day.
const PER_IP_PER_HOUR = Number(process.env.PER_IP_PER_HOUR) || 5;
const PER_DAY = Number(process.env.PER_DAY) || 60;

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };

// ---------- saved guides (simple JSON file store) ----------
function loadGuides() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch { return {}; }
}
function saveGuide(g) {
  const all = loadGuides();
  all[g.id] = g;
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(all, null, 2));
}

// ---------- agent ----------
const slug = s => String(s).toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '')
  .replace(/\.(com|io|so|ai|dev|app|co|org|net)(\/.*)?$/, '').replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '').slice(0, 40);

const SCHEMA = `{"id":"kebab-case short name","name":"App name","site":"domain","category":"short category","difficulty":1-5 integer (1 = no review, 5 = security assessment or partner-only),"label":"Easy|Easy to medium|Medium|Hard|Very hard","verdict":"2 sentences: how easy it is and the main gate","ready":{"own":"time to work in the developer's own account","public":"time until any outside user can authorize"},"timeline":[{"phase":"...","lo":number or null,"hi":number or null,"unit":"hours|days|business days|none|<short phrase if no fixed time>","who":"agent|you|both|none"}],"requirements":["..."],"steps":[{"t":"short imperative step","who":"agent|you|both","d":"one or two sentences"}],"nuances":["..."],"blockers":[{"issue":"...","fix":"..."}],"agent":["what an agent can do"],"human":["what the developer must do themselves"],"evidence":{"tested":[],"sourced":[{"t":"page title","u":"https://..."}],"uncertain":["..."]}}`;

function buildPrompt(q) {
  return `You are an integrations analyst helping a developer who builds an AI agent and wants their users to connect "${q}" with OAuth. Research the provider's CURRENT official developer documentation on the web: how to register an OAuth app, which scopes or permissions exist, whether any review, verification, partner approval, marketplace listing or security assessment is needed before outside users can authorize, how long each step takes, and what commonly blocks approval. Prefer official docs; use forums only for timing and say so. If the app has no public OAuth, say that in the verdict and give the closest alternative.
Return ONLY one JSON object, no prose and no code fence, matching this shape:
${SCHEMA}
Rules: be specific to ${q}; never invent a review time, use null with a phrase in unit when none is published; list at least 2 sources with real https URLs you used; put anything you could not confirm in evidence.uncertain; evidence.tested must be an empty array because nothing was run; write in a neutral, impersonal tone, never using I, we or my.`;
}

async function callClaude(messages) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 8000,
      tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 8 }],
      messages,
    }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body?.error?.message || `Claude API returned ${res.status}`);
  return body;
}

async function research(q) {
  const messages = [{ role: 'user', content: buildPrompt(q) }];
  let content = [];
  // Long searches can pause mid-turn; continue up to 3 times.
  for (let i = 0; i < 4; i++) {
    const r = await callClaude(messages);
    content = content.concat(r.content);
    if (r.stop_reason !== 'pause_turn') break;
    messages.push({ role: 'assistant', content: r.content });
  }
  const text = content.filter(b => b.type === 'text').map(b => b.text).join('');
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error('The agent did not return a guide.');
  const g = JSON.parse(m[0]);

  // Add URLs that the web search actually returned and the answer cited.
  const found = [];
  for (const b of content) {
    if (b.type === 'text' && Array.isArray(b.citations)) b.citations.forEach(c => c.url && found.push({ t: c.title || c.url, u: c.url }));
  }
  g.id = slug(g.id || q) || 'app';
  g.checked = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  g.evidence = g.evidence || {};
  g.evidence.tested = [];
  const seen = new Set((g.evidence.sourced || []).map(s => s.u));
  g.evidence.sourced = [...(g.evidence.sourced || []), ...found.filter(s => !seen.has(s.u) && seen.add(s.u))]
    .filter(s => /^https:\/\//.test(s.u || '')).slice(0, 10);
  g.createdAt = new Date().toISOString();
  return g;
}

// ---------- http ----------
function cors(req, res) {
  const o = req.headers.origin;
  if (o && ALLOWED_ORIGINS.includes(o)) {
    res.setHeader('Access-Control-Allow-Origin', o);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
}

const hits = new Map(); // ip -> [timestamps]
let day = new Date().toISOString().slice(0, 10), dayCount = 0;
function allowGenerate(ip) {
  const now = Date.now(), today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; dayCount = 0; }
  if (dayCount >= PER_DAY) return 'The daily limit for new guides has been reached. Try again tomorrow, or open a saved guide.';
  const list = (hits.get(ip) || []).filter(t => now - t < 3600_000);
  if (list.length >= PER_IP_PER_HOUR) return 'Hourly limit reached for new guides from this connection. Try again later.';
  list.push(now); hits.set(ip, list); dayCount++;
  return null;
}

function send(res, code, obj) {
  res.writeHead(code, { 'content-type': 'application/json' });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let d = '';
    req.on('data', c => { d += c; if (d.length > 10_000) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(d || '{}')); } catch (e) { reject(e); } });
  });
}

const busy = new Set();

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname.startsWith('/api/')) {
    cors(req, res);
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  }
  try {
    if (url.pathname === '/api/health') return send(res, 200, { ok: true, agent: Boolean(API_KEY), model: MODEL, guidesToday: dayCount, dailyLimit: PER_DAY });
    if (url.pathname === '/api/guides' && req.method === 'GET') return send(res, 200, loadGuides());
    if (url.pathname.startsWith('/api/guides/') && req.method === 'GET') {
      const g = loadGuides()[decodeURIComponent(url.pathname.slice(12))];
      return g ? send(res, 200, g) : send(res, 404, { error: 'Not found' });
    }
    if (url.pathname === '/api/generate' && req.method === 'POST') {
      if (!API_KEY) return send(res, 503, { error: 'ANTHROPIC_API_KEY is not set on the server.' });
      const { q } = await readBody(req);
      const name = String(q || '').trim().slice(0, 80);
      if (!name) return send(res, 400, { error: 'Enter an app name or website.' });
      const id = slug(name);
      const saved = loadGuides()[id];
      if (saved) return send(res, 200, { guide: saved, cached: true });
      if (busy.has(id)) return send(res, 429, { error: 'A guide for this app is already being written. Try again in a minute.' });
      const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
      const limited = allowGenerate(ip);
      if (limited) return send(res, 429, { error: limited });
      busy.add(id);
      try {
        const guide = await research(name);
        saveGuide(guide);
        console.log(`Generated guide: ${guide.name} (${guide.evidence.sourced.length} sources)`);
        return send(res, 200, { guide });
      } finally { busy.delete(id); }
    }

    // static files
    let p = path.normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, '');
    if (!p) p = 'index.html';
    const file = path.join(PUBLIC_DIR, p);
    if (!file.startsWith(PUBLIC_DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); return res.end('Not found');
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    console.error(e);
    send(res, 500, { error: e.message || 'Server error' });
  }
}).listen(PORT, () => {
  console.log(`OAuth app readiness guides running at http://localhost:${PORT}`);
  console.log(API_KEY ? `Live agent on (model ${MODEL}).` : 'Live agent off: add ANTHROPIC_API_KEY to .env to turn it on.');
});
