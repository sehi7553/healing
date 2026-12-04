const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { WebSocketServer } = require('ws');
const db = require('./db');
const PORT = process.env.PORT || 3000, W = 40, H = 30, T = 16, SPEED = 60, TICK = 50;
const rooms = new Map(), online = new Map(); let nextId = 1;

// ---- 게임 데이터 ----
const TW = [0, 60, 25, 10, 4, 1];            // 등급별 확률 가중치 (같은 등급 물고기끼리 나눠 가짐)
const PB = [0, 10, 35, 110, 400, 1200];      // 등급별 기본 판매가
const POND = [[1,'붕어,올챙이,미꾸라지,우렁이,참붕어,개구리,물방개'],[2,'잉어,금붕어,가물치,가재,두꺼비,청거북,징거미새우'],[3,'향어,블루길,자라,백련어,얼룩 도롱뇽'],[4,'비단잉어,황금붕어,무지개붕어,연꽃 거북'],[5,'연못 요정어,달빛 잉어,연못 용']];
const RIVER = [[1,'피라미,송사리,버들치,갈겨니,참마자,다슬기,납자루,참갈겨니'],[2,'메기,모래무지,꺽지,동자개,빙어,강준치'],[3,'쏘가리,산천어,은어,열목어,연어,칠성장어'],[4,'황금 연어,철갑상어,무지개송어,가시고기'],[5,'강의 용,은빛 이무기,물의 정령']];
const SEA = [[1,'멸치,고등어,정어리,전어,꼴뚜기,소라,바지락'],[2,'오징어,갈치,광어,우럭,꽃게,불가사리'],[3,'복어,문어,도미,가자미,해마'],[4,'참치,대게,곰치,청새치,해파리'],[5,'고래상어,용왕 거북,심해 아귀,대왕 오징어']];
// 장비 태그 조합으로만 나오는 특별 물고기: [물, [태그,태그], 등급, 이름]
const SPECIAL = [
  ['p',[0,1],4,'은하수 금붕어'],['p',[0,4],4,'달맞이 연꽃어'],['p',[1,4],4,'꽃등불 올챙이'],['p',[2,3],4,'온천 거북'],['p',[3,4],4,'설화 잉어'],['p',[6,7],5,'황금 개구리 왕자'],['p',[5,7],5,'무지개 두꺼비'],
  ['r',[0,3],4,'달빛 빙어'],['r',[1,2],4,'불꽃 송어'],['r',[4,7],4,'네잎 연어'],['r',[2,6],4,'용암 메기'],['r',[3,5],5,'빙하 철갑상어'],['r',[1,6],5,'금비늘 쏘가리'],['r',[0,5],5,'달무리 이무기'],
  ['s',[1,5],4,'야광 해파리'],['s',[2,5],4,'화산 아귀'],['s',[4,5],4,'벚꽃 문어'],['s',[0,6],5,'황금 달 참치'],['s',[3,5],5,'극지 고래'],['s',[6,7],5,'보물 거북'],
];
const SPCH = 0.25, LUCK = 0.35;               // 조합이 맞을 때 특별 물고기 확률 / 낚시대 레벨당 레어 보너스
const hue = n => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `hsl(${h % 360},62%,${52 + h % 12}%)`; };
const FISH = [];
[['p', POND], ['r', RIVER], ['s', SEA]].forEach(([w, L]) => L.forEach(([t, names]) => { const a = names.split(',');
  a.forEach((n, i) => FISH.push({ id: w + String(FISH.filter(f => f.w === w).length).padStart(2, '0'), n, w, t, pr: Math.round(PB[t] * (1 + 0.12 * i)), c: hue(n), w0: TW[t] / a.length })); }));
SPECIAL.forEach(([w, req, t, n], i) => FISH.push({ id: 'x' + String(i).padStart(2, '0'), n, w, t, pr: PB[t] * 3, c: hue(n), sp: 1, req }));
const RODS = [['없음', 0], ['개싸구려 낚시대', 30], ['대나무 낚시대', 150], ['튼튼한 낚시대', 500], ['은빛 낚시대', 1500], ['황금 낚시대', 4000]].map(([n, cost]) => ({ n, cost }));
// 장비: 슬롯 0 미끼(입질 빨라짐) / 1 찌(낚을 시간 +0.4초) / 2 장신구(레어 확률 UP). 태그는 순서대로 달·빛·불·얼음·꽃·파도·황금·행운
const TAGS = [['달','🌙'],['빛','✨'],['불','🔥'],['얼음','❄️'],['꽃','🌸'],['파도','🌊'],['황금','👑'],['행운','🍀']];
const EQN = [['달빛 지렁이','반딧불이 미끼','매운 고추 미끼','얼음 새우','꽃잎 반죽','갯지렁이','황금 옥수수','클로버 떡밥'],
  ['초승달 찌','별빛 찌','불꽃 찌','눈꽃 찌','벚꽃 찌','파도 찌','금빛 찌','행운 찌'],
  ['달토끼 모자','별 브로치','불씨 목도리','눈송이 귀걸이','꽃 화관','조개 목걸이','작은 왕관','클로버 핀']], SLOTP = [60, 100, 150];
const EQUIP = EQN.flatMap((l, s) => l.map((n, i) => ({ id: 'e' + s + i, slot: s, n, tag: i, price: i < 4 ? SLOTP[s] * (i + 1) : 0 }))); // 앞 4개만 상점 판매, 나머지는 드롭
const EQ_BY_ID = Object.fromEntries(EQUIP.map(e => [e.id, e]));
const ITEM = { stick: 4, acorn: 7 };          // 길바닥 줍기 보상
const DV = [[0, 1], [0, -1], [-1, 0], [1, 0]];
const SHOP = [20.5 * T, 13 * T];
// 예전 버전(도감 19종) 데이터를 새 번호로 옮기기
const LEGACY = { p1:'붕어',p2:'올챙이',p3:'잉어',p4:'금붕어',p5:'비단잉어',p6:'연못 요정어',r1:'피라미',r2:'송사리',r3:'메기',r4:'쏘가리',r5:'산천어',r6:'황금 연어',r7:'강의 용',s1:'멸치',s2:'고등어',s3:'오징어',s4:'복어',s5:'참치',s6:'고래상어' };
const BYNAME = Object.fromEntries(FISH.map(f => [f.n, f.id]));
const migrate = o => { const r = {}; for (const [k, v] of Object.entries(o || {})) { const id = /^[prs]\d$/.test(k) ? BYNAME[LEGACY[k]] : k; if (id) r[id] = (r[id] || 0) + v; } return r; };
const normEq = e => { const own = (e && Array.isArray(e.own) ? e.own : []).filter(id => EQ_BY_ID[id]);
  return { own, on: [0, 1, 2].map(i => { const id = e && e.on && e.on[i]; return own.includes(id) && EQ_BY_ID[id].slot === i ? id : null; }) }; };
const tagsOf = p => new Set(p.eq.on.filter(Boolean).map(id => EQ_BY_ID[id].tag));

const server = http.createServer((req, res) => {
  fs.readFile(path.join(__dirname, 'index.html'), (e, d) => {
    if (e) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(d);
  });
});
const wss = new WebSocketServer({ server });

function rng(seed) { return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296; }
// . 잔디 f 꽃 T 나무 ~ 연못 r 강 s 바다 S 모래 = 다리 B 상점
function genMap(seed) {
  const r = rng(seed), g = [];
  for (let y = 0; y < H; y++) { g.push([]); for (let x = 0; x < W; x++) {
    const n = r(); g[y].push(x === 0 || y === 0 || x === W - 1 || y === H - 1 || n < 0.07 ? 'T' : n < 0.14 ? 'f' : '.'); } }
  const set = (x, y, c) => { if (g[y] && g[y][x] !== undefined) g[y][x] = c; };
  for (let y = 0; y < H; y++) {
    const cx = 8 + Math.round(Math.sin(y / 4 + seed % 7) * 1.5); set(cx, y, 'r'); set(cx + 1, y, 'r');
    if (y === 14 || y === 15) for (let x = cx - 1; x <= cx + 2; x++) set(x, y, '=');
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (Math.hypot(x - 28, (y - 7) * 1.1) < 3.2) set(x, y, '~');
    if (x >= W - 7) set(x, y, x >= W - 5 ? 's' : 'S');
  }
  for (let y = 9; y < 17; y++) for (let x = 17; x < 23; x++) set(x, y, '.');
  for (let y = 10; y < 13; y++) for (let x = 19; x < 22; x++) set(x, y, 'B');
  return g.map(a => a.join(''));
}
const hash = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
const clean = (s, n) => String(s || '').replace(/[<>]/g, '').trim().slice(0, n);
const send = (ws, o) => ws.readyState === 1 && ws.send(JSON.stringify(o));
const bcast = (room, o, except) => room.players.forEach(p => p.ws !== except && send(p.ws, o));
const toast = (p, text, bad) => send(p.ws, { t: 'toast', text, bad });
const sendMe = p => { p.dirty = 1; send(p.ws, { t: 'me', coins: p.coins, rod: p.rod, inv: p.inv, dex: p.dex, eq: p.eq }); };
const blocked = (room, x, y) => { const c = room.map[Math.floor(y / T)]?.[Math.floor(x / T)]; return !c || 'T~rsB'.includes(c); };
const hits = (room, x, y) => [[-5,-2],[5,-2],[-5,5],[5,5]].some(([a, b]) => blocked(room, x + a, y + b));
const waterAt = (room, x, y) => ({ '~': 'p', r: 'r', s: 's' })[room.map[Math.floor(y / T)]?.[Math.floor(x / T)]];
const nearShop = p => Math.hypot(p.x - SHOP[0], p.y - SHOP[1]) < 44;

function roll(p) {
  const tags = tagsOf(p), sp = FISH.filter(f => f.sp && f.w === p.w && f.req.every(t => tags.has(t)));
  if (sp.length && Math.random() < SPCH) return sp[Math.random() * sp.length | 0];
  const l = FISH.filter(f => !f.sp && f.w === p.w), k = 1 + LUCK * (p.rod - 1) + (p.eq.on[2] ? 0.2 : 0);
  const ws = l.map(f => f.w0 * Math.pow(k, f.t - 1));
  let r = Math.random() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < l.length; i++) if ((r -= ws[i]) < 0) return l[i];
  return l[0];
}
function dropEq(p, tier) {
  if (Math.random() > 0.06 + 0.02 * tier) return null;
  const left = EQUIP.filter(e => !p.eq.own.includes(e.id)); if (!left.length) return null;
  const e = left[Math.random() * left.length | 0]; p.eq.own.push(e.id); return e.id;
}
function spawnItem(room) {
  if (room.items.size >= 30) return;
  for (let i = 0; i < 20; i++) {
    const x = 1 + Math.random() * (W - 2) | 0, y = 1 + Math.random() * (H - 2) | 0, c = room.map[y][x];
    if (c === '.' || c === 'f') {
      const it = { id: room.ni++, k: Math.random() < 0.7 ? 'stick' : 'acorn', x: x * T + 8, y: y * T + 8 };
      room.items.set(it.id, it); return bcast(room, { t: 'it+', it });
    }
  }
}
const listRooms = () => [...rooms.values()].map(r => ({ id: r.id, name: r.name, locked: !!r.salt, n: r.players.size, max: r.max, owner: r.owner }));

function join(ws, room, color) {
  const id = nextId++, nick = ws.user.name, d = ws.data;
  const p = { id, ws, nick, color, x: 20 * T + (id % 5) * 8, y: 15 * T, dir: 0, dx: 0, dy: 0, last: 0, coins: d.coins, rod: d.rod, inv: { ...d.inv }, dex: { ...d.dex }, eq: JSON.parse(JSON.stringify(d.eq)), fs: 0 };
  room.players.set(id, p); room.emptyAt = 0; ws.pid = id; ws.room = room;
  send(ws, { t: 'joined', id, name: room.name, map: room.map, fish: FISH, rods: RODS, equip: EQUIP, tags: TAGS, items: [...room.items.values()],
    me: { coins: p.coins, rod: p.rod, inv: p.inv, dex: p.dex, eq: p.eq },
    players: [...room.players.values()].map(q => ({ id: q.id, nick: q.nick, color: q.color, x: q.x, y: q.y })) });
  bcast(room, { t: 'pj', id, nick, color, x: p.x, y: p.y }, ws);
}
function leave(ws) {
  const room = ws.room; if (!room) return;
  const p = room.players.get(ws.pid);
  room.players.delete(ws.pid); bcast(room, { t: 'pl', id: ws.pid }); ws.room = null;
  if (p) { ws.data = { coins: p.coins, rod: p.rod, inv: p.inv, dex: p.dex, eq: p.eq }; persist(ws); }
  if (!room.players.size) room.emptyAt = Date.now();   // 10분 뒤 삭제 (재접속하면 내 돈/물고기 복구)
}

// ---- 계정 / 저장 ----
const safeEq = (a, b) => { try { return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex')); } catch { return false; } };
const persist = ws => ws.user && db.save(ws.user.key, ws.data).catch(e => console.error('저장 실패:', e.message));
function flush() { rooms.forEach(r => r.players.forEach(p => { if (p.dirty) { p.dirty = 0; p.ws.data = { coins: p.coins, rod: p.rod, inv: p.inv, dex: p.dex, eq: p.eq }; persist(p.ws); } })); }
function finishAuth(ws, u) {
  const key = u.key;
  const old = online.get(key);
  if (old && old !== ws) { try { old.close(); } catch {} }
  online.set(key, ws);
  ws.user = { key, name: u.name };
  ws.data = { coins: u.coins, rod: u.rod, inv: migrate(u.inv), dex: migrate(u.dex), eq: normEq(u.eq) };
  send(ws, { t: 'authok', name: u.name, coins: u.coins, token: u.token });
}
async function doAuth(ws, m) {
  if (ws.busy) return send(ws, { t: 'err', msg: '처리 중이에요. 잠시만 기다려 주세요' });
  ws.busy = 1;
  try {
    if (m.mode === 'session') {
      const token = String(m.token || '').slice(0, 80);
      const u = await db.getByToken(token);
      if (!u || !u.token) return send(ws, { t: 'authfail', msg: '세션이 만료됐어요. 다시 로그인해 주세요' });
      return finishAuth(ws, u);
    }
    const name = clean(m.name, 12), pw = String(m.password || '').slice(0, 50), key = name.toLowerCase();
    if (name.length < 2) return send(ws, { t: 'err', msg: '아이디는 2자 이상이어야 해요' });
    if (pw.length < 4) return send(ws, { t: 'err', msg: '비밀번호는 4자 이상이어야 해요' });
    let u = await db.get(key);
    if (m.mode === 'register') {
      if (u) return send(ws, { t: 'err', msg: '이미 있는 아이디예요' });
      const salt = crypto.randomBytes(8).toString('hex');
      const token = crypto.randomBytes(24).toString('hex');
      u = { key, name, salt, hash: hash(pw, salt), coins: 0, rod: 0, inv: {}, dex: {}, eq: {}, token };
      await db.create(u);
      return finishAuth(ws, u);
    }
    if (!u || !safeEq(hash(pw, u.salt), u.hash)) {
      if (++ws.fails >= 5) ws.close();
      return send(ws, { t: 'err', msg: '아이디 또는 비밀번호가 틀렸어요' });
    }
    u.token = crypto.randomBytes(24).toString('hex');
    await db.setToken(u.key, u.token);
    finishAuth(ws, u);
  } catch (e) {
    console.error('auth 실패:', e.message || e);
    const dbFail = /시간 초과|ECONN|ENOTFOUND|password|SSL|database|timeout/i.test(String(e.message || e));
    send(ws, { t: 'err', msg: dbFail
      ? '데이터베이스 연결에 실패했어요. Render Environment에 Neon DATABASE_URL을 확인해 주세요'
      : '서버 오류예요. 잠시 후 다시 시도해 주세요' });
  } finally { ws.busy = 0; }
}
async function doLogout(ws) {
  if (!ws.user) return;
  const key = ws.user.key;
  await db.setToken(key, null).catch(() => {});
  if (online.get(key) === ws) online.delete(key);
  leave(ws);
  ws.user = null; ws.data = null;
  send(ws, { t: 'logoutok' });
}
setInterval(flush, 10000);
for (const sg of ['SIGTERM', 'SIGINT']) process.on(sg, async () => { flush(); await db.close(); process.exit(0); });

wss.on('connection', ws => {
  ws.fails = 0;
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    const room = ws.room;
    if (m.t === 'auth' && !ws.user) return doAuth(ws, m);
    if (m.t === 'logout') return doLogout(ws);
    if (m.t === 'list') return send(ws, { t: 'rooms', rooms: listRooms() });
    if (m.t === 'create' && !room) {
      if (!ws.user) return send(ws, { t: 'err', msg: '먼저 로그인하세요' });
      const name = clean(m.name, 20); if (!name) return send(ws, { t: 'err', msg: '서버 이름을 입력하세요' });
      if (rooms.size >= 50) return send(ws, { t: 'err', msg: '서버가 너무 많아요' });
      const r = { id: 'r' + nextId++, name, max: Math.min(30, Math.max(2, +m.max || 10)), owner: ws.user ? ws.user.name : '',
        players: new Map(), map: genMap(Date.now() & 0xffffff), items: new Map(), ni: 1, emptyAt: 0 };
      if (m.password) { r.salt = crypto.randomBytes(8).toString('hex'); r.hash = hash(String(m.password).slice(0, 50), r.salt); }
      rooms.set(r.id, r); for (let i = 0; i < 20; i++) spawnItem(r);
      join(ws, r, m.color | 0);
    } else if (m.t === 'join' && !room) {
      if (!ws.user) return send(ws, { t: 'err', msg: '먼저 로그인하세요' });
      const r = rooms.get(m.id); if (!r) return send(ws, { t: 'err', msg: '없는 서버예요' });
      if (r.players.size >= r.max) return send(ws, { t: 'err', msg: '서버가 가득 찼어요' });
      const isOwner = ws.user.name === r.owner;
      if (r.salt && !isOwner && hash(String(m.password || '').slice(0, 50), r.salt) !== r.hash) return send(ws, { t: 'err', msg: '비밀번호가 틀렸어요' });
      join(ws, r, m.color | 0);
    } else if (room) {
      const p = room.players.get(ws.pid), now = Date.now();
      if (m.t === 'in') { p.dx = Math.sign(m.dx) || 0; p.dy = Math.sign(m.dy) || 0; if ((p.dx || p.dy) && p.fs) { p.fs = 0; send(ws, { t: 'fish', s: 'cancel' }); } }
      else if (m.t === 'chat' && now - p.last > 500) { p.last = now; const s = clean(m.text, 80); if (s) bcast(room, { t: 'chat', id: p.id, text: s }); }
      else if (m.t === 'emote') bcast(room, { t: 'emote', id: p.id, e: m.e | 0 });
      else if (m.t === 'leave') leave(ws);
      else if (m.t === 'cast') {
        if (p.fs === 0) {
          if (!p.rod) return toast(p, '낚시대가 없어요! 상점에서 먼저 사야 해요 🎣', 1);
          const [dx, dy] = DV[p.dir], w = waterAt(room, p.x + dx * 14, p.y + dy * 14 + 1);
          if (!w) return toast(p, '물가를 바라보고 던져 보세요!', 1);
          p.fs = 1; p.w = w; p.biteAt = Math.max(now + 1200, now + 2500 + Math.random() * 4000 - p.rod * 250 - (p.eq.on[0] ? 600 : 0));
          send(ws, { t: 'fish', s: 'cast', w });
        } else if (p.fs === 1) { p.fs = 0; send(ws, { t: 'fish', s: 'early' }); }
        else if (p.fs === 2) {
          p.fs = 0; const f = roll(p); p.inv[f.id] = (p.inv[f.id] || 0) + 1;
          const first = !p.dex[f.id]; p.dex[f.id] = (p.dex[f.id] || 0) + 1; const bonus = first ? (f.sp ? 300 : f.t * 25) : 0; p.coins += bonus;
          const drop = dropEq(p, f.t); send(ws, { t: 'fish', s: 'catch', id: f.id, first, bonus, drop }); sendMe(p);
          if (f.t >= 4) bcast(room, { t: 'big', nick: p.nick, fish: f.n, tier: f.t });
        }
      }
      else if (m.t === 'equip') {
        const e = EQ_BY_ID[m.id]; if (!e || !p.eq.own.includes(e.id)) return;
        p.eq.on[e.slot] = p.eq.on[e.slot] === e.id ? null : e.id; sendMe(p);
      }
      else if (m.t === 'buyeq') {
        if (!nearShop(p)) return toast(p, '상점 앞에서 해주세요!', 1);
        const e = EQ_BY_ID[m.id]; if (!e || !e.price) return;
        if (p.eq.own.includes(e.id)) return toast(p, '이미 가지고 있어요', 1);
        if (p.coins < e.price) return toast(p, `돈이 부족해요 (${e.price}🪙 필요)`, 1);
        p.coins -= e.price; p.eq.own.push(e.id); toast(p, `${e.n} 구매!`); sendMe(p);
      }
      else if (m.t === 'sell' || m.t === 'buy') {
        if (!nearShop(p)) return toast(p, '상점 앞에서 해주세요!', 1);
        if (m.t === 'sell') {
          let g = 0;
          for (const f of FISH) if (p.inv[f.id] && (m.id === 'all' || m.id === f.id)) {
            const n = m.id === 'all' ? p.inv[f.id] : 1; g += n * f.pr; if ((p.inv[f.id] -= n) <= 0) delete p.inv[f.id];
          }
          if (g) { p.coins += g; toast(p, `+${g}🪙 판매 완료!`); }
        } else {
          const nx = RODS[p.rod + 1];
          if (!nx) return toast(p, '이미 최고 등급이에요 ✨');
          if (p.coins < nx.cost) return toast(p, `돈이 부족해요 (${nx.cost}🪙 필요)`, 1);
          p.coins -= nx.cost; p.rod++; toast(p, `${nx.n} 장착! 레어 물고기 확률 UP 🎉`);
        }
        sendMe(p);
      }
    }
  });
  ws.on('close', () => { leave(ws); if (ws.user && online.get(ws.user.key) === ws) online.delete(ws.user.key); });
});

setInterval(() => {
  const dt = TICK / 1000, now = Date.now();
  rooms.forEach(room => {
    const out = [];
    room.players.forEach(p => {
      const l = Math.hypot(p.dx, p.dy) || 1, vx = p.dx / l * SPEED * dt, vy = p.dy / l * SPEED * dt;
      if (vx && !hits(room, p.x + vx, p.y)) p.x += vx;
      if (vy && !hits(room, p.x, p.y + vy)) p.y += vy;
      if (p.dx || p.dy) p.dir = Math.abs(p.dx) > Math.abs(p.dy) ? (p.dx > 0 ? 3 : 2) : (p.dy > 0 ? 0 : 1);
      if (p.fs === 1 && now >= p.biteAt) { p.fs = 2; p.until = now + 1400 + (p.eq.on[1] ? 400 : 0); send(p.ws, { t: 'fish', s: 'bite' }); }
      else if (p.fs === 2 && now > p.until) { p.fs = 0; send(p.ws, { t: 'fish', s: 'miss' }); }
      room.items.forEach(it => { if (Math.hypot(it.x - p.x, it.y - p.y) < 11) {
        room.items.delete(it.id); p.coins += ITEM[it.k]; bcast(room, { t: 'it-', id: it.id });
        toast(p, `${it.k === 'stick' ? '나뭇가지' : '도토리'} 줍기! +${ITEM[it.k]}🪙`); sendMe(p); } });
      out.push([p.id, Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, p.dir, +!!(p.dx || p.dy), p.fs]);
    });
    bcast(room, { t: 's', p: out });
  });
}, TICK);
setInterval(() => rooms.forEach((r, id) => {
  if (r.emptyAt && now10(r.emptyAt)) rooms.delete(id); else if (r.players.size) spawnItem(r);
}), 6000);
const now10 = t => Date.now() - t > 600000;

if (require.main === module) server.listen(PORT, () => console.log('Pixel Village running: http://localhost:' + PORT));
else module.exports = { FISH, EQUIP, roll, migrate, normEq, tagsOf, SPECIAL };
