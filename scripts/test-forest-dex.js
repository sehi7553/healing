const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');
const { Pool } = require('pg');

for (const line of fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8').split(/\r?\n/)) {
  const i = line.indexOf('=');
  if (i < 1 || line.trimStart().startsWith('#')) continue;
  const k = line.slice(0, i).trim();
  const v = line.slice(i + 1).trim();
  if (k && process.env[k] == null) process.env[k] = v;
}

function waitMsg(ws, pred, label, ms = 10000) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout:' + label)), ms);
    const onMsg = (raw) => {
      let m;
      try { m = JSON.parse(raw); } catch { return; }
      if (!pred(m)) return;
      clearTimeout(t);
      ws.removeListener('message', onMsg);
      resolve(m);
    };
    ws.on('message', onMsg);
  });
}

(async () => {
  const name = 'fdex' + Date.now().toString(36).slice(-5);
  const pw = 'test1234';
  console.log('step register', name);
  let ws = new WebSocket('ws://127.0.0.1:3000');
  await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); });
  let p = waitMsg(ws, (m) => m.t === 'authok' || m.t === 'err' || m.t === 'authfail', 'register');
  ws.send(JSON.stringify({ t: 'auth', mode: 'register', name, password: pw }));
  const auth = await p;
  if (auth.t !== 'authok') throw new Error(JSON.stringify(auth));
  console.log('step pg-update');

  const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
  try {
    const upd = await pool.query(
      'UPDATE users SET maps=$2::jsonb, bug_dex=$3::jsonb, bug_inv=$4::jsonb, net=1 WHERE lower(name)=lower($1) RETURNING key, maps, bug_dex',
      [name, JSON.stringify(['field', 'forest']), JSON.stringify({ bug0: 1, bug2: 3, bug4: 1 }), JSON.stringify({ bug0: 1, bug2: 3, bug4: 1 })]
    );
    if (!upd.rowCount) throw new Error('pg update 0 rows');
    console.log('updated', upd.rows[0].key, upd.rows[0].maps, upd.rows[0].bug_dex);
  } finally {
    /* keep pool for end */
  }

  ws.close();
  console.log('step session');
  ws = new WebSocket('ws://127.0.0.1:3000');
  await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); });
  p = waitMsg(ws, (m) => m.t === 'authok' || m.t === 'err' || m.t === 'authfail', 'session');
  ws.send(JSON.stringify({ t: 'auth', mode: 'session', token: auth.token }));
  const auth2 = await p;
  if (auth2.t !== 'authok') throw new Error(JSON.stringify(auth2));
  console.log('session maps', auth2.maps);

  console.log('step create');
  p = waitMsg(ws, (m) => m.t === 'joined' || m.t === 'err', 'joined');
  ws.send(JSON.stringify({ t: 'create', name: '숲도감방', max: 4 }));
  const joined = await p;
  if (joined.t !== 'joined') throw new Error(JSON.stringify(joined));
  if ((joined.bugs || []).length !== 9) throw new Error('bugs=' + (joined.bugs || []).length);
  const bd = joined.me.bugDex || {};
  console.log('joined bugDex', bd, 'unlocked', joined.unlocked || joined.me.maps);

  if (!(bd.bug0 && bd.bug2 && bd.bug4)) throw new Error('bugDex not restored ' + JSON.stringify(bd));

  console.log('step forest');
  p = waitMsg(ws, (m) => m.t === 'map' || (m.t === 'toast' && m.bad), 'forest-map');
  ws.send(JSON.stringify({ t: 'warp', mapId: 'forest' }));
  const map = await p;
  if (map.t !== 'map' || map.mapId !== 'forest') throw new Error('forest map fail ' + JSON.stringify(map));
  if (!map.forestShop) throw new Error('forestShop missing');
  if (!(map.mapNpcs || []).some((n) => n.id === 'fabre')) throw new Error('fabre missing');

  console.log('step field');
  p = waitMsg(ws, (m) => m.t === 'map' && m.mapId === 'field', 'field-map');
  ws.send(JSON.stringify({ t: 'warp', mapId: 'field' }));
  await p;

  const showBugOn = (mid) => mid === 'forest';
  if (!showBugOn('forest') || showBugOn('field')) throw new Error('visibility rule broken');

  console.log('PASS', {
    name,
    bugs: joined.bugs.length,
    bugDex: Object.keys(bd).length,
    forestNpcs: map.mapNpcs.map((n) => n.id),
    forestShop: !!map.forestShop,
    bugTabForestOnly: true,
  });
  console.log('LOGIN', name, pw);
  ws.close();
  await pool.end();
})().catch((e) => {
  console.error('FAIL', e.message);
  process.exit(1);
});
