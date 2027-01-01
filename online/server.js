'use strict';
/*
  Pegelstand (Promillerechner) – Server mit Anmeldung, Teilen-Modus und (verstecktem) Admin.
  Ohne Zusatzpakete lauffähig. Mit der Umgebungsvariable DATABASE_URL werden die Daten
  in PostgreSQL gespeichert (Paket "pg"), sonst in der Datei data/data.json.

  Umgebungsvariablen:
    PORT            Port (Render setzt ihn selbst)
    DATABASE_URL    PostgreSQL-Verbindung (z. B. von Neon oder Render).
    GITHUB_TOKEN    Ohne Datenbank: Zugangsschlüssel für ein privates Daten-Repository …
    GITHUB_REPO     … und dessen Name, z. B. "Jiggler67/pegelstand-daten". Ohne beides: Datei.
    ADMIN_NAME      Benutzername des Admins (wird beim Start angelegt)
    ADMIN_PASSWORD  Passwort des Admins
*/
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = +process.env.PORT || 3000;
const PROD = !!process.env.RENDER || process.env.NODE_ENV === 'production';
const DAY = 86400000;

/* ---------------- Speicher ---------------- */
const DB = { users: new Map(), drinks: new Map(), config: { id: 'main' } };
let backend;
// Zustand des Speichers – wird dem Admin in der Verwaltung angezeigt
const STORE = { kind: 'file', ok: true, error: '', last: 0 };
let queue = Promise.resolve();
const persist = fn => { queue = queue.then(fn).catch(e => console.error('Speicherfehler:', e.message)); return queue; };
const load = (kind, data) => {
  if (kind === 'user') DB.users.set(data.id, data);
  else if (kind === 'drink') DB.drinks.set(data.id, data);
  else if (kind === 'config') DB.config = data;
};
const save = (kind, obj) => persist(() => backend.save(kind, obj));
const remove = (kind, id) => persist(() => backend.del(kind, id));

async function initStore() {
  if (process.env.DATABASE_URL) {
    const { Pool } = require('pg');
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.PGSSL === 'off' ? false : { rejectUnauthorized: false },
      max: 4
    });
    await pool.query('create table if not exists pr_items (kind text not null, id text not null, data jsonb not null, primary key (kind, id))');
    const r = await pool.query('select kind, data from pr_items');
    r.rows.forEach(row => load(row.kind, row.data));
    backend = {
      save: (kind, o) => pool.query('insert into pr_items (kind, id, data) values ($1, $2, $3) on conflict (kind, id) do update set data = excluded.data', [kind, o.id, o]),
      del: (kind, id) => pool.query('delete from pr_items where kind = $1 and id = $2', [kind, id])
    };
    STORE.kind = 'postgres';
    console.log('Speicher: PostgreSQL');
  } else if (process.env.GITHUB_TOKEN && process.env.GITHUB_REPO) {
    await initGithubStore();
  } else {
    const dir = path.join(__dirname, 'data'), file = path.join(dir, 'data.json');
    fs.mkdirSync(dir, { recursive: true });
    if (fs.existsSync(file)) {
      const j = JSON.parse(fs.readFileSync(file, 'utf8'));
      (j.users || []).forEach(u => load('user', u));
      (j.drinks || []).forEach(d => load('drink', d));
      if (j.config) load('config', j.config);
    }
    let timer = null;
    const write = () => new Promise(res => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const tmp = file + '.tmp';
        fs.writeFileSync(tmp, JSON.stringify({ users: [...DB.users.values()], drinks: [...DB.drinks.values()], config: DB.config }));
        fs.renameSync(tmp, file);
        res();
      }, 150);
    });
    backend = { save: write, del: write };
    if (PROD) {
      STORE.ok = false;
      STORE.error = 'GITHUB_TOKEN und GITHUB_REPO fehlen bei Render (Environment). Ohne sie gehen alle Profile und Getränke beim nächsten Einschlafen verloren.';
      console.error('ACHTUNG: ' + STORE.error);
    }
    console.log('Speicher: Datei', file, '(nur zum Testen – auf Render GITHUB_TOKEN und GITHUB_REPO oder DATABASE_URL setzen!)');
  }
  if (!DB.config.secret) { DB.config.secret = crypto.randomBytes(32).toString('hex'); }
  if (DB.config.regOpen === undefined) DB.config.regOpen = true;
  if (DB.config.notice === undefined) DB.config.notice = '';
  save('config', DB.config);
  // Einmalige Umstellung: Profile mit dem alten Standard "Watson" rechnen neu mit Widmark
  for (const u of DB.users.values()) if (!u.settings || u.settings.v !== 2) {
    u.settings = { ...(u.settings || {}), model: (!u.settings || u.settings.model === 'watson') ? 'widmark' : u.settings.model, v: 2 };
    save('user', u);
  }
  await bootstrapAdmin();
  // Jede Person bekommt einmal eine feste Farbnummer (0, 1, 2 …) und behält sie
  for (const u of [...DB.users.values()].sort((a, b) => a.created - b.created)) if (!Number.isInteger(u.col)) { u.col = freeCol(); save('user', u); }
}

/* ---------------- Speicher in einem privaten GitHub-Repository ----------------
   Alle Daten liegen als eine Datei (z. B. data.json) in einem eigenen, privaten Repository.
   Beim Start wird sie gelesen; Änderungen werden gesammelt und spätestens nach ein paar
   Sekunden als neuer Stand hochgeladen. Beim Herunterfahren wird sofort gespeichert. */
async function initGithubStore() {
  const repo = process.env.GITHUB_REPO.trim().replace(/^https:\/\/github\.com\//, '').replace(/\.git$|\/$/g, '');
  const file = (process.env.GITHUB_FILE || 'data.json').trim();
  const url = `${process.env.GITHUB_API || 'https://api.github.com'}/repos/${repo}/contents/${encodeURIComponent(file)}`;
  const headers = { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN.trim(), 'User-Agent': 'pegelstand', 'X-GitHub-Api-Version': '2022-11-28' };
  let sha = null;
  STORE.kind = 'github';
  const bad = msg => { STORE.ok = false; STORE.error = msg; console.error('ACHTUNG Speicher: ' + msg); };

  // Zuerst prüfen, ob der Schlüssel das Repository überhaupt sieht und schreiben darf
  const base = `${process.env.GITHUB_API || 'https://api.github.com'}/repos/${repo}`;
  const rr = await fetch(base, { headers: { ...headers, Accept: 'application/vnd.github+json' } }).catch(e => ({ ok: false, status: 0, e }));
  if (rr.status === 401) bad('GITHUB_TOKEN ist ungültig oder abgelaufen. Neuen Schlüssel erstellen und bei Render eintragen.');
  else if (rr.status === 404 || rr.status === 403) bad(`Der Schlüssel hat keinen Zugriff auf das Repository "${repo}". Prüfe GITHUB_REPO (genau "Name/pegelstand-daten") und beim Schlüssel "Repository access".`);
  else if (!rr.ok) bad(`GitHub nicht erreichbar (${rr.status || rr.e?.message}).`);
  else {
    const info = await rr.json().catch(() => ({}));
    if (info.permissions && !info.permissions.push) bad(`Der Schlüssel darf in "${repo}" nur lesen. Beim Schlüssel "Contents" auf "Read and write" stellen.`);
  }
  if (!STORE.ok) {
    // Trotzdem starten (damit der Admin die Meldung sieht), aber nichts überschreiben
    backend = { save: async () => {}, del: async () => {} };
    return;
  }

  const fetchMeta = async () => {
    const r = await fetch(url, { headers: { ...headers, Accept: 'application/vnd.github+json' } });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`GitHub ${r.status}: ${(await r.text()).slice(0, 200)}`);
    return r.json();
  };
  const meta = await fetchMeta();
  if (meta) {
    sha = meta.sha;
    let text = meta.content ? Buffer.from(meta.content, 'base64').toString('utf8') : '';
    if (!text && meta.size > 0) {
      const raw = await fetch(url, { headers: { ...headers, Accept: 'application/vnd.github.raw+json' } });
      if (!raw.ok) throw new Error(`GitHub ${raw.status} beim Lesen von ${file}`);
      text = await raw.text();
    }
    if (text.trim()) {
      const j = JSON.parse(text);
      (j.users || []).forEach(u => load('user', u));
      (j.drinks || []).forEach(d => load('drink', d));
      if (j.config) load('config', j.config);
    }
  }

  let dirty = false, timer = null, running = null;
  const upload = async () => {
    const body = JSON.stringify({ users: [...DB.users.values()], drinks: [...DB.drinks.values()], config: DB.config });
    const put = () => fetch(url, {
      method: 'PUT', headers: { ...headers, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Daten ' + new Date().toISOString(), content: Buffer.from(body).toString('base64'), ...(sha ? { sha } : {}) })
    });
    let r = await put();
    if (r.status === 409 || r.status === 422) { const m = await fetchMeta(); sha = m ? m.sha : null; r = await put(); }
    if (!r.ok) throw new Error(`GitHub ${r.status}: ${(await r.text()).slice(0, 200)}`);
    sha = (await r.json()).content.sha;
    STORE.ok = true; STORE.error = ''; STORE.last = Date.now();
  };
  const flush = async () => {
    clearTimeout(timer); timer = null;
    if (running) await running;
    if (!dirty) return;
    dirty = false;
    running = upload().catch(e => { dirty = true; STORE.ok = false; STORE.error = 'Speichern auf GitHub fehlgeschlagen: ' + e.message; console.error('Speicherfehler GitHub:', e.message); schedule(30000); }).finally(() => { running = null; });
    await running;
  };
  const schedule = (ms = 3000) => { dirty = true; if (!timer) timer = setTimeout(flush, ms); };
  backend = { save: async () => schedule(), del: async () => schedule() };
  const stop = async sig => { console.log(sig, '– speichere …'); try { await flush(); } finally { process.exit(0); } };
  process.once('SIGTERM', () => stop('SIGTERM'));
  process.once('SIGINT', () => stop('SIGINT'));
  console.log(`Speicher: GitHub ${repo}/${file}` + (meta ? '' : ' (neu)'));
}

/* ---------------- Helfer ---------------- */
// kleinste Farbnummer, die noch niemand hat
const freeCol = () => { const used = new Set([...DB.users.values()].map(u => u.col)); let n = 0; while (used.has(n)) n++; return n; };
const uid = () => crypto.randomBytes(9).toString('base64url');
const num = (v, lo, hi, def) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def; };
const str = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, '').trim().slice(0, max);
const lower = s => s.toLocaleLowerCase('de-CH');
const findByName = name => [...DB.users.values()].find(u => lower(u.name) === lower(name));

function cleanName(v) {
  const s = str(v, 40).replace(/\s+/g, ' ');
  if (s.length < 2 || s.length > 20) return null;
  if (!/^[\p{L}\p{N} ._-]+$/u.test(s)) return null;
  return s;
}
function hashPw(pw, salt = crypto.randomBytes(16).toString('hex')) {
  return salt + ':' + crypto.scryptSync(String(pw), salt, 32).toString('hex');
}
function checkPw(pw, stored) {
  const [salt, h] = String(stored || '').split(':');
  if (!salt || !h) return false;
  const a = Buffer.from(h, 'hex'), b = crypto.scryptSync(String(pw), salt, 32);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const DEF_PROFILE = { sex: 'm', age: 25, h: 175, w: 70 };
// Standard: Widmark (wie in der Rechtsmedizin üblich; liegt näher an Messungen und eher etwas zu hoch als zu tief)
const DEF_SETTINGS = { model: 'widmark', rman: 0.7, food: 'snack', def: 15, ta: 60, beta: 0.15, limit: 0.5, v: 2 };
function cleanProfile(p = {}, base = DEF_PROFILE) {
  return {
    sex: p.sex === 'f' ? 'f' : p.sex === 'm' ? 'm' : base.sex,
    age: Math.round(num(p.age, 10, 110, base.age)),
    h: Math.round(num(p.h, 100, 230, base.h)),
    w: num(p.w, 30, 250, base.w)
  };
}
function cleanSettings(s = {}, base = DEF_SETTINGS) {
  return {
    model: ['watson', 'seidl', 'widmark', 'manual'].includes(s.model) ? s.model : base.model,
    rman: num(s.rman, 0.4, 0.9, base.rman),
    food: ['empty', 'snack', 'meal', 'big'].includes(s.food) ? s.food : base.food,
    def: Math.round(num(s.def, 0, 35, base.def)),
    ta: Math.round(num(s.ta, 15, 150, base.ta)),
    beta: num(s.beta, 0.08, 0.25, base.beta),
    limit: num(s.limit, 0, 3, base.limit),
    goal: num(s.goal, 0, 3, base.goal || 0),   // persönliches Limit für den Abend (0 = keins)
    v: 2
  };
}
function cleanDrink(b = {}, base = {}) {
  const now = Date.now();
  const d = {
    n: str(b.n ?? base.n, 30) || 'Getränk',
    cat: str(b.cat ?? base.cat, 10) || 'sonst',
    ml: num(b.ml, 1, 5000, base.ml ?? 100),
    a: num(b.a, 0, 96, base.a ?? 5),
    d: Math.round(num(b.d, 0, 600, base.d ?? 20)),
    t: Math.round(num(b.t, now - 800 * DAY, now + DAY, base.t ?? now))
  };
  const mix = b.mix === undefined ? base.mix : b.mix;
  if (mix && typeof mix === 'object') {
    d.mix = { sh: Math.round(num(mix.sh, 1, 100, 40)), a: num(mix.a, 0, 96, 40) };
    d.a = +(d.mix.a * d.mix.sh / 100).toFixed(2);
  }
  return d;
}
// ‰ pro Gramm aufgenommener Alkohol (gleich wie im Browser)
function factorK(p, s) {
  const W = p.w, H = p.h, A = p.age, m = p.sex === 'm';
  if (s.model === 'watson') {
    const tbw = m ? 2.447 - 0.09516 * A + 0.1074 * H + 0.3362 * W : -2.097 + 0.1069 * H + 0.2466 * W;
    return 0.8 / (1.055 * tbw);
  }
  let r = s.model === 'seidl' ? (m ? 0.31608 - 0.004821 * W + 0.004632 * H : 0.31223 - 0.006446 * W + 0.004466 * H)
    : s.model === 'widmark' ? (m ? 0.68 : 0.55) : s.rman;
  return 1 / (Math.max(0.3, r) * W);
}

const meView = u => ({ id: u.id, name: u.name, profile: u.profile, settings: u.settings, share: !!u.share, created: u.created, admin: !!u.admin, pic: u.pic || '', col: u.col });
// Profilbild: kleines JPEG/WebP (im Browser auf 160×160 verkleinert) oder ein Emoji
function cleanPic(v) {
  v = typeof v === 'string' ? v.trim() : '';
  if (/^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= 60000) return v;
  if (v && v.length <= 12 && !/[<>"'&\s]/.test(v) && !v.startsWith('data:')) return v;
  return '';
}
const drinkView = d => ({ id: d.id, n: d.n, cat: d.cat, ml: d.ml, a: d.a, d: d.d, t: d.t, mix: d.mix, shared: !!d.shared, pending: !!d.pending });
// Nachträge: Getränke, die mehr als 12 Stunden zurückliegen, muss der Admin bestätigen (bis dahin nicht in der Gruppe)
const LATE = 12 * 3600000;
const isLate = t => t < Date.now() - LATE;
const drinksOf = id => [...DB.drinks.values()].filter(d => d.uid === id).sort((a, b) => a.t - b.t);

async function bootstrapAdmin() {
  const name = cleanName(process.env.ADMIN_NAME || ''), pw = process.env.ADMIN_PASSWORD || '';
  if (!name || pw.length < 4) { console.log('Kein Admin gesetzt (ADMIN_NAME / ADMIN_PASSWORD fehlen).'); return; }
  for (const u of DB.users.values()) if (u.admin && lower(u.name) !== lower(name)) { u.admin = false; save('user', u); }
  let u = findByName(name);
  if (!u) {
    u = { id: uid(), name, pw: hashPw(pw), profile: { ...DEF_PROFILE }, settings: { ...DEF_SETTINGS }, share: false, created: Date.now(), seen: Date.now(), tv: 1 };
    DB.users.set(u.id, u);
  } else if (!checkPw(pw, u.pw)) { u.pw = hashPw(pw); u.tv = (u.tv || 1) + 1; }
  u.admin = true;
  save('user', u);
  console.log('Admin bereit.');
}

/* ---------------- Sitzung ---------------- */
const sign = s => crypto.createHmac('sha256', DB.config.secret).update(s).digest('base64url');
function makeToken(u) {
  const body = `${u.id}.${u.tv || 1}.${Date.now() + 180 * DAY}`;
  return body + '.' + sign(body);
}
function readToken(t) {
  const p = String(t || '').split('.');
  if (p.length !== 4) return null;
  const body = p.slice(0, 3).join('.');
  const sig = Buffer.from(p[3]), ok = Buffer.from(sign(body));
  if (sig.length !== ok.length || !crypto.timingSafeEqual(sig, ok)) return null;
  if (+p[2] < Date.now()) return null;
  const u = DB.users.get(p[0]);
  return u && String(u.tv || 1) === p[1] ? u : null;
}
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(c => c.trim().split('=')).filter(x => x[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
const setCookie = (res, val, maxAge) => res.setHeader('Set-Cookie', `pr=${val}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${PROD ? '; Secure' : ''}`);

/* Schutz gegen Passwort-Raten */
const tries = new Map();
function limited(ip) {
  const now = Date.now(), e = tries.get(ip) || { n: 0, t: now };
  if (now - e.t > 10 * 60000) { e.n = 0; e.t = now; }
  e.n++; tries.set(ip, e);
  return e.n > 25;
}

/* ---------------- HTTP ---------------- */
const send = (res, code, obj) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
};
const fail = (res, code, msg) => send(res, code, { error: msg });
const readBody = req => new Promise((resolve, reject) => {
  let s = '';
  req.on('data', c => { s += c; if (s.length > 200000) { reject(new Error('zu gross')); req.destroy(); } });
  req.on('end', () => { try { resolve(s ? JSON.parse(s) : {}); } catch (e) { reject(e); } });
  req.on('error', reject);
});

const INDEX = path.join(__dirname, 'public', 'index.html');
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'";

function sendPage(res) {
  fs.readFile(INDEX, (err, buf) => {
    if (err) { res.writeHead(500); return res.end('index.html fehlt'); }
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache',
      'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin'
    });
    res.end(buf);
  });
}

/* ---------------- API ---------------- */
const routes = [];
const route = (method, pattern, fn, opts = {}) => routes.push({ method, re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), fn, opts });

route('POST', '/api/register', async (req, res, b) => {
  if (limited(req.ip)) return fail(res, 429, 'Zu viele Versuche. Warte ein paar Minuten.');
  if (!DB.config.regOpen) return fail(res, 403, 'Neue Profile sind gerade nicht möglich.');
  const name = cleanName(b.name);
  if (!name) return fail(res, 400, 'Name: 2–20 Zeichen, nur Buchstaben, Zahlen, Leerzeichen, Punkt, - und _.');
  if (String(b.password || '').length < 4) return fail(res, 400, 'Passwort: mindestens 4 Zeichen.');
  if (findByName(name)) return fail(res, 409, 'Diesen Namen gibt es schon. Wähle „Ich habe schon ein Profil“.');
  const u = {
    id: uid(), name, pw: hashPw(b.password), profile: cleanProfile(b.profile), settings: cleanSettings(b.settings),
    share: true, created: Date.now(), seen: Date.now(), tv: 1, col: freeCol()   // neue Profile teilen zuerst
  };
  DB.users.set(u.id, u); save('user', u);
  // Getränke, die vorher ohne Profil im Browser eingetragen wurden, übernehmen (privat)
  if (Array.isArray(b.drinks)) b.drinks.slice(0, 50).forEach(x => {
    const d = { id: uid(), uid: u.id, ...cleanDrink(x), shared: false, created: Date.now() };
    DB.drinks.set(d.id, d); save('drink', d);
  });
  setCookie(res, makeToken(u), 180 * 86400);
  send(res, 200, { ok: true });
}, { anon: true });

route('POST', '/api/login', async (req, res, b) => {
  if (limited(req.ip)) return fail(res, 429, 'Zu viele Versuche. Warte ein paar Minuten.');
  const u = findByName(str(b.name, 40).replace(/\s+/g, ' '));
  if (!u || !checkPw(b.password, u.pw)) return fail(res, 401, 'Name oder Passwort stimmt nicht.');
  setCookie(res, makeToken(u), 180 * 86400);
  send(res, 200, { ok: true });
}, { anon: true });

route('POST', '/api/logout', async (req, res) => { setCookie(res, '', 0); send(res, 200, { ok: true }); }, { anon: true });

route('GET', '/api/config', async (req, res) => send(res, 200, { regOpen: !!DB.config.regOpen, notice: DB.config.notice || '' }), { anon: true });

route('GET', '/api/me', async (req, res, b, u) => {
  if (Date.now() - (u.seen || 0) > 5 * 60000) { u.seen = Date.now(); save('user', u); }
  send(res, 200, { user: meView(u), drinks: drinksOf(u.id).map(drinkView), feels: u.feels || [], notice: DB.config.notice || '' });
});

/* Gefühls-Check: "Wie fühlst du dich gerade?" (privat, nur für die Person selbst und den Admin) */
route('POST', '/api/me/feel', async (req, res, b, u) => {
  const lvl = Math.round(num(b.lvl, 1, 5, 0));
  if (!lvl) return fail(res, 400, 'Ungültige Angabe.');
  const f = { id: uid(), t: Math.round(num(b.t, Date.now() - 3 * DAY, Date.now() + DAY, Date.now())), lvl };
  u.feels = [...(u.feels || []), f].sort((a, c) => a.t - c.t).slice(-500);
  save('user', u);
  send(res, 200, { feel: f });
});
route('DELETE', '/api/me/feel/:id', async (req, res, b, u, p) => {
  u.feels = (u.feels || []).filter(f => f.id !== p.id);
  save('user', u);
  send(res, 200, { ok: true });
});

route('PUT', '/api/me', async (req, res, b, u) => {
  if (b.profile) u.profile = cleanProfile(b.profile, u.profile);
  if (b.settings) u.settings = cleanSettings(b.settings, u.settings);
  if (typeof b.share === 'boolean') u.share = b.share;
  if (typeof b.pic === 'string') {
    if (!b.pic.trim()) delete u.pic;
    else { const pic = cleanPic(b.pic); if (!pic) return fail(res, 400, 'Dieses Bild geht leider nicht. Versuch ein anderes Foto.'); u.pic = pic; }
  }
  save('user', u);
  send(res, 200, { user: meView(u) });
});

route('POST', '/api/me/password', async (req, res, b, u) => {
  if (!checkPw(b.old, u.pw)) return fail(res, 400, 'Das bisherige Passwort stimmt nicht.');
  if (String(b.password || '').length < 4) return fail(res, 400, 'Neues Passwort: mindestens 4 Zeichen.');
  u.pw = hashPw(b.password); u.tv = (u.tv || 1) + 1; save('user', u);
  setCookie(res, makeToken(u), 180 * 86400);
  send(res, 200, { ok: true });
});

route('DELETE', '/api/me/drinks', async (req, res, b, u) => {
  drinksOf(u.id).forEach(d => { DB.drinks.delete(d.id); remove('drink', d.id); });
  if (u.feels && u.feels.length) { u.feels = []; save('user', u); }
  send(res, 200, { ok: true });
});

route('DELETE', '/api/me', async (req, res, b, u) => {
  if (u.admin) return fail(res, 400, 'Dieses Profil kann nicht gelöscht werden.');
  drinksOf(u.id).forEach(d => { DB.drinks.delete(d.id); remove('drink', d.id); });
  DB.users.delete(u.id); remove('user', u.id);
  setCookie(res, '', 0);
  send(res, 200, { ok: true });
});

route('POST', '/api/drinks', async (req, res, b, u) => {
  if (drinksOf(u.id).length > 5000) return fail(res, 400, 'Zu viele Einträge.');
  const d = { id: uid(), uid: u.id, ...cleanDrink(b), shared: typeof b.shared === 'boolean' ? b.shared : !!u.share, created: Date.now() };
  if (!u.admin && isLate(d.t)) d.pending = true;
  DB.drinks.set(d.id, d); save('drink', d);
  send(res, 200, { drink: drinkView(d) });
});

const ownDrink = (u, id) => { const d = DB.drinks.get(id); return d && (d.uid === u.id || u.admin) ? d : null; };

route('PUT', '/api/drinks/:id', async (req, res, b, u, p) => {
  const d = ownDrink(u, p.id); if (!d) return fail(res, 404, 'Nicht gefunden.');
  const oldT = d.t;
  Object.assign(d, cleanDrink(b, d));
  if (typeof b.shared === 'boolean') d.shared = b.shared;
  if (u.admin && typeof b.pending === 'boolean') d.pending = b.pending;          // Admin bestätigt
  else if (!u.admin && d.t !== oldT) d.pending = isLate(d.t) ? true : undefined; // Datum geändert
  if (!d.pending) delete d.pending;
  save('drink', d);
  send(res, 200, { drink: drinkView(d) });
});

route('DELETE', '/api/drinks/:id', async (req, res, b, u, p) => {
  const d = ownDrink(u, p.id); if (!d) return fail(res, 404, 'Nicht gefunden.');
  DB.drinks.delete(d.id); remove('drink', d.id);
  send(res, 200, { ok: true });
});

// Gruppe: nur geteilte Getränke der anderen (und die eigenen geteilten)
route('GET', '/api/group', async (req, res, b, u, p, q) => {
  const days = q.get('days') === 'all' ? 100000 : num(q.get('days'), 1, 100000, 30);
  const since = Date.now() - Math.max(days * DAY, 1.5 * DAY);
  const people = [];
  for (const x of DB.users.values()) {
    const ds = drinksOf(x.id).filter(d => d.shared && !d.pending && d.t >= since);
    if (!ds.length && !x.share) continue;
    people.push({
      id: x.id, name: x.name, pic: x.pic || '', col: x.col, share: !!x.share, me: x.id === u.id,
      k: factorK(x.profile, x.settings), beta: x.settings.beta, ta: x.settings.ta, def: x.settings.def, limit: x.settings.limit,
      drinks: ds.map(drinkView)
    });
  }
  send(res, 200, { people, now: Date.now() });
});

/* ---- Admin (für alle anderen unsichtbar: antwortet wie „nicht vorhanden“) ---- */
route('GET', '/api/admin', async (req, res) => {
  const users = [...DB.users.values()].sort((a, b) => a.created - b.created).map(x => ({
    ...meView(x), seen: x.seen, k: factorK(x.profile, x.settings), drinks: drinksOf(x.id).map(drinkView)
  }));
  send(res, 200, { users, config: { regOpen: !!DB.config.regOpen, notice: DB.config.notice || '' }, storage: STORE });
}, { admin: true });

route('PUT', '/api/admin/config', async (req, res, b) => {
  if (typeof b.regOpen === 'boolean') DB.config.regOpen = b.regOpen;
  if (b.notice !== undefined) DB.config.notice = str(b.notice, 300);
  save('config', DB.config);
  send(res, 200, { ok: true });
}, { admin: true });

route('PUT', '/api/admin/users/:id', async (req, res, b, u, p) => {
  const x = DB.users.get(p.id); if (!x) return fail(res, 404, 'Nicht gefunden.');
  if (b.name !== undefined) {
    const n = cleanName(b.name); if (!n) return fail(res, 400, 'Ungültiger Name.');
    const other = findByName(n); if (other && other.id !== x.id) return fail(res, 409, 'Name schon vergeben.');
    x.name = n;
  }
  if (b.password) { if (String(b.password).length < 4) return fail(res, 400, 'Passwort zu kurz.'); x.pw = hashPw(b.password); x.tv = (x.tv || 1) + 1; }
  if (b.profile) x.profile = cleanProfile(b.profile, x.profile);
  if (b.settings) x.settings = cleanSettings(b.settings, x.settings);
  if (typeof b.share === 'boolean') x.share = b.share;
  if (b.logout) x.tv = (x.tv || 1) + 1;
  if (b.pic === '') delete x.pic;   // Admin kann ein unpassendes Bild entfernen
  save('user', x);
  send(res, 200, { ok: true });
}, { admin: true });

route('DELETE', '/api/admin/users/:id', async (req, res, b, u, p) => {
  const x = DB.users.get(p.id); if (!x) return fail(res, 404, 'Nicht gefunden.');
  if (x.admin) return fail(res, 400, 'Das eigene Admin-Profil kann nicht gelöscht werden.');
  drinksOf(x.id).forEach(d => { DB.drinks.delete(d.id); remove('drink', d.id); });
  DB.users.delete(x.id); remove('user', x.id);
  send(res, 200, { ok: true });
}, { admin: true });

route('POST', '/api/admin/users/:id/drinks', async (req, res, b, u, p) => {
  const x = DB.users.get(p.id); if (!x) return fail(res, 404, 'Nicht gefunden.');
  const d = { id: uid(), uid: x.id, ...cleanDrink(b), shared: typeof b.shared === 'boolean' ? b.shared : !!x.share, created: Date.now() };
  DB.drinks.set(d.id, d); save('drink', d);
  send(res, 200, { drink: drinkView(d) });
}, { admin: true });

route('GET', '/api/admin/export', async (req, res) => {
  send(res, 200, {
    exported: new Date().toISOString(),
    users: [...DB.users.values()].map(x => ({ ...meView(x), seen: x.seen })),
    drinks: [...DB.drinks.values()]
  });
}, { admin: true });

/* ---------------- Server ---------------- */
const server = http.createServer(async (req, res) => {
  req.ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;
  const url = new URL(req.url, 'http://x');
  if (!url.pathname.startsWith('/api/')) {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    if (url.pathname === '/healthz') { res.writeHead(200); return res.end('ok'); }
    return sendPage(res);
  }
  // nur Anfragen von der eigenen Seite (Schutz gegen fremde Formulare)
  if (req.method !== 'GET' && req.headers['x-pr'] !== '1') return fail(res, 403, 'Nicht erlaubt.');
  for (const r of routes) {
    if (r.method !== req.method) continue;
    const m = r.re.exec(url.pathname);
    if (!m) continue;
    let u = null;
    if (!r.opts.anon) {
      u = readToken(cookies(req).pr);
      if (!u) return fail(res, 401, 'Bitte anmelden.');
      if (r.opts.admin && !u.admin) return fail(res, 404, 'Nicht gefunden.');
    }
    try {
      const body = req.method === 'GET' ? {} : await readBody(req);
      await r.fn(req, res, body, u, m.groups || {}, url.searchParams);
    } catch (e) {
      console.error(e);
      if (!res.headersSent) fail(res, 400, 'Ungültige Anfrage.');
    }
    return;
  }
  fail(res, 404, 'Nicht gefunden.');
});

initStore().then(() => server.listen(PORT, () => console.log(`Pegelstand läuft auf http://localhost:${PORT}`)))
  .catch(e => { console.error('Start fehlgeschlagen:', e); process.exit(1); });
