// 저장소: DATABASE_URL 이 있으면 PostgreSQL, 실패/없으면 data.json 파일
const fs = require('fs'), path = require('path');
const pending = new Set();
const track = p => { const done = () => pending.delete(p); pending.add(p); p.then(done, done); return p; };
const normCoins = v => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0; };
const pack = d => ({
  coins: normCoins(d.coins),
  rod: Number.isFinite(Number(d.rod)) ? Math.max(0, Math.floor(Number(d.rod))) : 0,
  net: Number.isFinite(Number(d.net)) ? Math.max(0, Math.floor(Number(d.net))) : 0,
  inv: { ...(d.inv || {}) }, dex: { ...(d.dex || {}) },
  bugInv: { ...(d.bugInv || d.bug_inv || {}) }, bugDex: { ...(d.bugDex || d.bug_dex || {}) },
  eq: JSON.parse(JSON.stringify(d.eq || { own: [], on: [null, null, null] })),
  look: JSON.parse(JSON.stringify(d.look || { hair: 0, outfit: 0, hat: 0, own: [] })),
  maps: Array.isArray(d.maps) ? [...d.maps] : ['field'],
  mission: d.mission ? JSON.parse(JSON.stringify(d.mission)) : null,
  bugMission: (d.bugMission || d.bug_mission) ? JSON.parse(JSON.stringify(d.bugMission || d.bug_mission)) : null,
  shop: d.shop ? JSON.parse(JSON.stringify({ ...d.shop, crowd: (d.shop.crowd || []).slice(0, 6) })) : { pot: [], stall: [], reviews: [], regulars: [], crowd: [], nid: 1 },
});

function fileStore() {
  const file = process.env.DATA_FILE || path.join(__dirname, 'data.json');
  let data = {}; try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
  let timer = null;
  const write = () => { timer = null; try { fs.writeFileSync(file + '.tmp', JSON.stringify(data)); fs.renameSync(file + '.tmp', file); } catch (e) { console.error('파일 저장 실패:', e.message); } };
  const later = () => { if (!timer) timer = setTimeout(write, 500); };
  console.log('DB: 파일 저장 (' + file + ')');
  return {
    get: async k => data[k] || null,
    findByName: async n => Object.values(data).find(u => u && String(u.name).toLowerCase() === String(n).toLowerCase()) || null,
    getByToken: async t => t ? Object.values(data).find(u => u.token === t) || null : null,
    create: async u => {
      if (data[u.key]) throw new Error('exists');
      data[u.key] = {
        ...u, coins: 0, rod: 0, net: 0, inv: {}, dex: {}, bugInv: {}, bugDex: {}, eq: {}, look: { hair: 0, outfit: 0, hat: 0, own: [] }, maps: ['field'], mission: null, bugMission: null,
        shop: u.shop || { pot: [], stall: [], reviews: [], regulars: [], nid: 1, baitInv: { b0: 30 }, baitId: 'b0', themes: ['default'], appraised: {} },
        token: u.token || null,
      };
      later();
    },
    save: async (k, d) => { if (data[k]) { Object.assign(data[k], pack(d)); later(); } },
    setPassword: async (k, salt, hash) => { if (data[k]) { data[k].salt = salt; data[k].hash = hash; later(); return true; } return false; },
    setToken: async (k, token) => { if (data[k]) { data[k].token = token; later(); } },
    close: async () => { if (timer) { clearTimeout(timer); write(); } },
  };
}

function pgStore(url) {
  const { Pool } = require('pg');
  const pool = new Pool({
    connectionString: url,
    ssl: process.env.PGSSL === 'off' ? false : { rejectUnauthorized: false },
    max: 5,
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 30000,
  });
  let use = null;
  const fallback = fileStore();
  const ready = pool.query(`CREATE TABLE IF NOT EXISTS users(
      key text PRIMARY KEY, name text NOT NULL, salt text NOT NULL, hash text NOT NULL,
      coins int NOT NULL DEFAULT 0, rod int NOT NULL DEFAULT 0, inv jsonb NOT NULL DEFAULT '{}',
      updated timestamptz DEFAULT now())`)
    .then(() => pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS dex jsonb NOT NULL DEFAULT '{}'"))
    .then(() => pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS eq jsonb NOT NULL DEFAULT '{}'"))
    .then(() => pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS token text'))
    .then(() => pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS look jsonb NOT NULL DEFAULT '{\"hair\":0,\"outfit\":0,\"hat\":0,\"own\":[]}'"))
    .then(() => pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS maps jsonb NOT NULL DEFAULT '[\"field\"]'"))
    .then(() => pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS mission jsonb'))
    .then(() => pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS shop jsonb NOT NULL DEFAULT '{\"pot\":[],\"stall\":[],\"reviews\":[],\"regulars\":[],\"nid\":1}'"))
    .then(() => pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS net int NOT NULL DEFAULT 0'))
    .then(() => pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS bug_inv jsonb NOT NULL DEFAULT '{}'"))
    .then(() => pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS bug_dex jsonb NOT NULL DEFAULT '{}'"))
    .then(() => pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS bug_mission jsonb'))
    .then(() => { use = 'pg'; console.log('DB: PostgreSQL 준비 완료'); })
    .catch(e => { use = 'file'; console.error('DB 초기화 실패, 파일 저장으로 전환:', e.message); try { pool.end(); } catch {} });

  const gate = Promise.race([
    ready,
    new Promise(res => setTimeout(() => {
      if (use === null) { use = 'file'; console.error('DB 연결 시간 초과, 파일 저장으로 전환'); }
      res();
    }, 8000)),
  ]);

  const backend = async () => { await gate; return use === 'pg' ? 'pg' : 'file'; };
  return {
    get: async k => (await backend()) === 'pg' ? ((await pool.query('SELECT * FROM users WHERE key=$1', [k])).rows[0] || null) : fallback.get(k),
    findByName: async n => (await backend()) === 'pg'
      ? ((await pool.query('SELECT * FROM users WHERE lower(name)=lower($1) LIMIT 1', [n])).rows[0] || null)
      : fallback.findByName(n),
    getByToken: async t => (await backend()) === 'pg' ? (t ? ((await pool.query('SELECT * FROM users WHERE token=$1', [t])).rows[0] || null) : null) : fallback.getByToken(t),
    create: async u => {
      if ((await backend()) === 'pg') {
        await pool.query('INSERT INTO users(key,name,salt,hash,token,look,maps) VALUES($1,$2,$3,$4,$5,$6,$7)',
          [u.key, u.name, u.salt, u.hash, u.token || null, JSON.stringify({ hair: 0, outfit: 0, hat: 0, own: [] }), JSON.stringify(['field'])]);
      } else await fallback.create(u);
    },
    save: async (k, d) => {
      if ((await backend()) === 'pg') {
        const p = pack(d);
        await pool.query('UPDATE users SET coins=$2, rod=$3, inv=$4, dex=$5, eq=$6, look=$7, maps=$8, mission=$9, shop=$10, net=$11, bug_inv=$12, bug_dex=$13, bug_mission=$14, updated=now() WHERE key=$1',
          [k, p.coins, p.rod, JSON.stringify(p.inv), JSON.stringify(p.dex), JSON.stringify(p.eq), JSON.stringify(p.look), JSON.stringify(p.maps), p.mission ? JSON.stringify(p.mission) : null, JSON.stringify(p.shop || { pot: [], stall: [], reviews: [], regulars: [], nid: 1 }), p.net | 0, JSON.stringify(p.bugInv || {}), JSON.stringify(p.bugDex || {}), p.bugMission ? JSON.stringify(p.bugMission) : null]);
      } else await fallback.save(k, d);
    },
    setPassword: async (k, salt, hash) => {
      if ((await backend()) === 'pg') {
        const r = await pool.query('UPDATE users SET salt=$2, hash=$3, updated=now() WHERE key=$1', [k, salt, hash]);
        return r.rowCount > 0;
      }
      return fallback.setPassword(k, salt, hash);
    },
    setToken: async (k, token) => { if ((await backend()) === 'pg') await pool.query('UPDATE users SET token=$2 WHERE key=$1', [k, token]); else await fallback.setToken(k, token); },
    close: async () => { await fallback.close(); if (use === 'pg') await pool.end().catch(() => {}); },
  };
}

const impl = process.env.DATABASE_URL ? pgStore(process.env.DATABASE_URL) : fileStore();

module.exports = {
  get: k => track(impl.get(k)),
  findByName: n => track(impl.findByName(n)),
  getByToken: t => track(impl.getByToken(t)),
  create: u => track(impl.create(u)),
  save: (k, d) => track(impl.save(k, d)),
  setPassword: (k, salt, hash) => track(impl.setPassword(k, salt, hash)),
  setToken: (k, token) => track(impl.setToken(k, token)),
  close: async () => { await Promise.allSettled([...pending]); await impl.close(); },
};
