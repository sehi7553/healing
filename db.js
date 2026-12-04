// 저장소: DATABASE_URL 이 있으면 PostgreSQL, 없으면 data.json 파일 (로컬 테스트용)
const fs = require('fs'), path = require('path');
const pending = new Set();
const track = p => { const done = () => pending.delete(p); pending.add(p); p.then(done, done); return p; };
let impl;
if (process.env.DATABASE_URL) {
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.PGSSL === 'off' ? false : { rejectUnauthorized: false }, max: 5 });
  const ready = pool.query(`CREATE TABLE IF NOT EXISTS users(key text PRIMARY KEY, name text NOT NULL, salt text NOT NULL, hash text NOT NULL,
    coins int NOT NULL DEFAULT 0, rod int NOT NULL DEFAULT 0, inv jsonb NOT NULL DEFAULT '{}', updated timestamptz DEFAULT now())`)
    .then(() => pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS dex jsonb NOT NULL DEFAULT '{}'"))
    .then(() => pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS eq jsonb NOT NULL DEFAULT '{}'"))
    .then(() => pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS token text'));
  ready.catch(e => console.error('DB 초기화 실패:', e.message));
  impl = {
    get: async k => { await ready; return (await pool.query('SELECT * FROM users WHERE key=$1', [k])).rows[0] || null; },
    getByToken: async t => { await ready; if (!t) return null; return (await pool.query('SELECT * FROM users WHERE token=$1', [t])).rows[0] || null; },
    create: async u => { await ready; await pool.query('INSERT INTO users(key,name,salt,hash,token) VALUES($1,$2,$3,$4,$5)', [u.key, u.name, u.salt, u.hash, u.token || null]); },
    save: async (k, d) => { await ready; await pool.query('UPDATE users SET coins=$2, rod=$3, inv=$4, dex=$5, eq=$6, updated=now() WHERE key=$1', [k, d.coins, d.rod, JSON.stringify(d.inv), JSON.stringify(d.dex), JSON.stringify(d.eq)]); },
    setToken: async (k, token) => { await ready; await pool.query('UPDATE users SET token=$2 WHERE key=$1', [k, token]); },
    close: () => pool.end(),
  };
  console.log('DB: PostgreSQL');
} else {
  const file = process.env.DATA_FILE || path.join(__dirname, 'data.json');
  let data = {}; try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
  let timer = null;
  const write = () => { timer = null; fs.writeFileSync(file + '.tmp', JSON.stringify(data)); fs.renameSync(file + '.tmp', file); };
  const later = () => { if (!timer) timer = setTimeout(write, 500); };
  impl = {
    get: async k => data[k] || null,
    getByToken: async t => t ? Object.values(data).find(u => u.token === t) || null : null,
    create: async u => { if (data[u.key]) throw new Error('exists'); data[u.key] = { ...u, coins: 0, rod: 0, inv: {}, dex: {}, eq: {}, token: u.token || null }; later(); },
    save: async (k, d) => { if (data[k]) { Object.assign(data[k], { coins: d.coins, rod: d.rod, inv: d.inv, dex: d.dex, eq: d.eq }); later(); } },
    setToken: async (k, token) => { if (data[k]) { data[k].token = token; later(); } },
    close: async () => { if (timer) { clearTimeout(timer); write(); } },
  };
  console.log('DB: 파일 저장 (' + file + ') — 인터넷 배포 시에는 DATABASE_URL 을 설정하세요');
}
module.exports = {
  get: k => track(impl.get(k)),
  getByToken: t => track(impl.getByToken(t)),
  create: u => track(impl.create(u)),
  save: (k, d) => track(impl.save(k, { coins: d.coins, rod: d.rod, inv: { ...d.inv }, dex: { ...d.dex }, eq: JSON.parse(JSON.stringify(d.eq || {})) })),
  setToken: (k, token) => track(impl.setToken(k, token)),
  close: async () => { await Promise.allSettled([...pending]); await impl.close(); },
};
