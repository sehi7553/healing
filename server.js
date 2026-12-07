const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { WebSocketServer } = require('ws');
try {
  for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
    const i = line.indexOf('=');
    if (i < 1 || line.trimStart().startsWith('#')) continue;
    const k = line.slice(0, i).trim(), v = line.slice(i + 1).trim();
    if (k && process.env[k] == null) process.env[k] = v;
  }
} catch {}
const db = require('./db');
const PORT = process.env.PORT || 3000, W = 40, H = 30, T = 16, SPEED = 60, TICK = 50;
const rooms = new Map(), online = new Map(); let nextId = 1;

const TW = [0, 70, 20, 7.5, 2, 0.45], PB = [0, 10, 26, 65, 170, 450];
const MAP_PRICE = { field: 1, forest: 1.2, volcano: 1.4, ice: 1.65 };
const MAPS = [
  { id: 'field', n: '들판', emoji: '🌿', next: 'forest' },
  { id: 'forest', n: '숲 호수', emoji: '🌲', next: 'volcano' },
  { id: 'volcano', n: '화산 섬', emoji: '🌋', next: 'ice' },
  { id: 'ice', n: '얼음 해안', emoji: '❄️', next: null },
];
const MAP_BY = Object.fromEntries(MAPS.map(m => [m.id, m]));

// [map, water, tier, names]
const POOLS = [
  ['field', 'p', 1, '붕어,올챙이,미꾸라지,우렁이,참붕어,개구리,물방개'],
  ['field', 'p', 2, '잉어,금붕어,가물치,가재,두꺼비,청거북,징거미새우'],
  ['field', 'p', 3, '향어,블루길,자라,백련어,얼룩 도롱뇽'],
  ['field', 'p', 4, '비단잉어,황금붕어,무지개붕어,연꽃 거북'],
  ['field', 'p', 5, '연못 요정어,달빛 잉어,연못 용'],
  ['field', 'r', 1, '피라미,송사리,버들치,갈겨니,참마자,다슬기,납자루,참갈겨니'],
  ['field', 'r', 2, '메기,모래무지,꺽지,동자개,빙어,강준치'],
  ['field', 'r', 3, '쏘가리,산천어,은어,열목어,연어,칠성장어'],
  ['field', 'r', 4, '황금 연어,철갑상어,무지개송어,가시고기'],
  ['field', 'r', 5, '강의 용,은빛 이무기,물의 정령'],
  ['field', 's', 1, '멸치,고등어,정어리,전어,꼴뚜기,소라,바지락'],
  ['field', 's', 2, '오징어,갈치,광어,우럭,꽃게,불가사리'],
  ['field', 's', 3, '복어,문어,도미,가자미,해마'],
  ['field', 's', 4, '참치,대게,곰치,청새치,해파리'],
  ['field', 's', 5, '고래상어,용왕 거북,심해 아귀,대왕 오징어'],
  ['forest', 'p', 1, '산개구리,도롱뇽,물달팽이,잠자리 애벌레'],
  ['forest', 'p', 2, '산붕어,숲잉어,개구리밥 게'],
  ['forest', 'p', 3, '이끼 자라,반딧불 올챙이'],
  ['forest', 'p', 4, '신목 비단잉어,이슬 거북'],
  ['forest', 'p', 5, '숲의 정령어'],
  ['forest', 'r', 1, '산피라미,계류 송사리'],
  ['forest', 'r', 2, '산메기,숲 꺽지'],
  ['forest', 'r', 3, '계곡 은어,이끼 연어'],
  ['forest', 'r', 4, '황금 산천어'],
  ['forest', 'r', 5, '숲강의 수호룡'],
  ['volcano', 'p', 1, '온천올챙이,용암 우렁이'],
  ['volcano', 'p', 2, '불붕어,재잉어'],
  ['volcano', 'p', 3, '용암 자라,화염 가재'],
  ['volcano', 'p', 4, '흑요석 비단잉어'],
  ['volcano', 'p', 5, '화산 요정어'],
  ['volcano', 's', 1, '재멸치,열수 고등어'],
  ['volcano', 's', 2, '화산 오징어,불꽃게'],
  ['volcano', 's', 3, '용암 문어,화염 복어'],
  ['volcano', 's', 4, '흑참치,불꽃 해파리'],
  ['volcano', 's', 5, '용암상어,화산 거북'],
  ['ice', 'r', 1, '빙피라미,눈송사리'],
  ['ice', 'r', 2, '빙어,서리 메기'],
  ['ice', 'r', 3, '북극 산천어,얼음 연어'],
  ['ice', 'r', 4, '다이아 송어'],
  ['ice', 'r', 5, '빙하 이무기'],
  ['ice', 's', 1, '북극멸치,빙하 고등어'],
  ['ice', 's', 2, '빙오징어,서리게'],
  ['ice', 's', 3, '얼음 문어,북극 해마'],
  ['ice', 's', 4, '빙참치,극지 해파리'],
  ['ice', 's', 5, '빙하상어,극지 용왕거북'],
];
const SPECIAL = [
  ['field', 'p', [0, 1], 4, '은하수 금붕어'], ['field', 'p', [0, 4], 4, '달맞이 연꽃어'], ['field', 'p', [6, 7], 5, '황금 개구리 왕자'],
  ['field', 'r', [0, 3], 4, '달빛 빙어'], ['field', 'r', [1, 6], 5, '금비늘 쏘가리'],
  ['field', 's', [1, 5], 4, '야광 해파리'], ['field', 's', [0, 6], 5, '황금 달 참치'],
  ['forest', 'p', [1, 4], 4, '신비 반딧불어'], ['forest', 'r', [4, 7], 5, '세계수 연어'],
  ['volcano', 'p', [2, 6], 4, '흑요석 용어'], ['volcano', 's', [2, 5], 5, '불꽃 심해룡'],
  ['ice', 'r', [3, 0], 4, '오로라 송어'], ['ice', 's', [3, 5], 5, '극지 고래'],
];
const SPCH = 0.03, LUCK = 0.065;
function shapeOf(n) {
  if (/고래상어|빙하상어|용암상어|상어/.test(n)) return 'shark';
  if (/고래|용왕|이무기|용$|수호룡|심해룡|정령어|요정어|정령$/.test(n)) return 'dragon';
  if (/해파리/.test(n)) return 'jellyfish';
  if (/문어/.test(n)) return 'octopus';
  if (/오징어|꼴뚜기/.test(n)) return 'squid';
  if (/아귀/.test(n)) return 'angler';
  if (/불가사리/.test(n)) return 'starfish';
  if (/게$|꽃게|서리게|불꽃게|대게/.test(n)) return 'crab';
  if (/가재|새우|징거미/.test(n)) return 'shrimp';
  if (/거북|자라/.test(n)) return 'turtle';
  if (/해마/.test(n)) return 'seahorse';
  if (/개구리|두꺼비/.test(n)) return 'frog';
  if (/올챙이/.test(n)) return 'tadpole';
  if (/도롱뇽/.test(n)) return 'salamander';
  if (/우렁|소라|바지락|달팽이/.test(n)) return 'shell';
  if (/물방개|잠자리/.test(n)) return 'bug';
  if (/복어/.test(n)) return 'puffer';
  if (/금붕어|황금붕|무지개붕|비단잉어/.test(n)) return 'goldfish';
  if (/메기|곰치/.test(n)) return 'catfish';
  if (/칠성장어|장어|미꾸라지/.test(n)) return 'eel';
  if (/갈치/.test(n)) return 'cutlass';
  if (/광어|가자미|우럭|도미/.test(n)) return 'flatfish';
  if (/고등어|전어|정어리|멸치/.test(n)) return 'mackerel';
  if (/참치|청새치/.test(n)) return 'tuna';
  if (/연어|송어|산천|은어|열목|쏘가리|빙어/.test(n)) return 'salmon';
  if (/철갑|철갑상어/.test(n)) return 'sturgeon';
  if (/가물치/.test(n)) return 'snakehead';
  if (/잉어|향어|백련|붕어|참붕어|피라미|송사리|버들|갈겨|마자|납자|모래무지|꺽지|동자|준치|블루길|가시고기/.test(n)) return 'carp';
  return 'fish';
}
function colorOf(n) {
  if (/황금|금빛|금비늘|금붕어|황금붕/.test(n)) return '#ffb300';
  if (/무지개/.test(n)) return '#ce93d8';
  if (/비단/.test(n)) return '#ef5350';
  if (/고래상어/.test(n)) return '#90a4ae';
  if (/상어/.test(n)) return '#455a64';
  if (/고래|이무기|용|아귀/.test(n)) return '#546e7a';
  if (/해파리/.test(n)) return '#b39ddb';
  if (/문어/.test(n)) return '#e57373';
  if (/오징어|꼴뚜기/.test(n)) return '#f48fb1';
  if (/꽃게|대게|게$/.test(n)) return '#c62828';
  if (/가재/.test(n)) return '#bf360c';
  if (/새우|징거미/.test(n)) return '#ff7043';
  if (/자라/.test(n)) return '#827717';
  if (/거북/.test(n)) return '#558b2f';
  if (/두꺼비/.test(n)) return '#6d4c41';
  if (/개구리/.test(n)) return '#43a047';
  if (/올챙이/.test(n)) return '#9ccc65';
  if (/도롱뇽/.test(n)) return '#8d6e63';
  if (/메기|곰치|가물치/.test(n)) return '#5d4037';
  if (/연어/.test(n)) return '#ef9a9a';
  if (/송어|산천/.test(n)) return '#ffab91';
  if (/은어|열목|빙어|은빛|백련/.test(n)) return '#b0bec5';
  if (/고등어/.test(n)) return '#546e7a';
  if (/갈치/.test(n)) return '#cfd8dc';
  if (/정어리|전어|멸치/.test(n)) return '#90a4ae';
  if (/참치|청새/.test(n)) return '#0d47a1';
  if (/도미/.test(n)) return '#e57373';
  if (/광어|가자미/.test(n)) return '#c0a16b';
  if (/우럭/.test(n)) return '#795548';
  if (/복어/.test(n)) return '#fff59d';
  if (/해마/.test(n)) return '#ff8a65';
  if (/블루길/.test(n)) return '#558b2f';
  if (/향어/.test(n)) return '#8d6e63';
  if (/잉어/.test(n)) return '#e65100';
  if (/참붕어/.test(n)) return '#c7915a';
  if (/붕어/.test(n)) return '#d4834a';
  if (/피라미|송사리|버들/.test(n)) return '#aed581';
  if (/미꾸라지|장어|칠성/.test(n)) return '#6d4c41';
  if (/물방개/.test(n)) return '#37474f';
  if (/우렁/.test(n)) return '#a1887f';
  if (/소라/.test(n)) return '#ce93d8';
  if (/바지락/.test(n)) return '#bcaaa4';
  if (/불|용암|화산|화염|재/.test(n)) return '#ff7043';
  if (/빙|얼음|서리|극지|북극|눈|다이아|오로라/.test(n)) return '#81d4fa';
  if (/이끼|숲|산|신목/.test(n)) return '#66bb6a';
  let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const hue = h % 360, s = 0.55, l = 0.48;
  const a = s * Math.min(l, 1 - l);
  const f = n => { const k = (n + hue / 30) % 12; return Math.round(255 * (l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1))); };
  return '#' + [f(0), f(8), f(4)].map(v => v.toString(16).padStart(2, '0')).join('');
}
const MAPCODE = { field: 'fd', forest: 'fo', volcano: 'vo', ice: 'ic' };
const FISH = [];
POOLS.forEach(([map, w, t, names]) => {
  const a = names.split(',');
  const mp = MAP_PRICE[map] || 1;
  a.forEach((n, i) => FISH.push({
    id: (MAPCODE[map] || map.slice(0, 2)) + w + String(FISH.filter(f => f.map === map && f.w === w).length).padStart(2, '0'),
    n, w, t, map, pr: Math.round(PB[t] * (1 + 0.14 * i) * mp), c: colorOf(n), w0: TW[t] / a.length, shape: shapeOf(n),
  }));
});
SPECIAL.forEach(([map, w, req, t, n], i) => FISH.push({
  id: 'x' + String(i).padStart(2, '0'), n, w, t, map,
  pr: Math.round(PB[t] * 3.5 * (MAP_PRICE[map] || 1)), c: colorOf(n), sp: 1, req, shape: shapeOf(n),
}));
const fishOfMap = mid => FISH.filter(f => f.map === mid);
const normalOfMap = mid => FISH.filter(f => f.map === mid && !f.sp);

const RODS = [
  ['없음', 0],
  ['개싸구려 낚시대', 80],
  ['대나무 낚시대', 280],
  ['강화 대나무 낚시대', 700],
  ['튼튼한 낚시대', 1600],
  ['강철 낚시대', 3600],
  ['은빛 낚시대', 7500],
  ['금빛 낚시대', 15000],
  ['황금 낚시대', 30000],
  ['다이아 낚시대', 60000],
  ['전설 낚시대', 120000],
].map(([n, cost]) => ({ n, cost }));
const TAGS = [['달', '🌙'], ['빛', '✨'], ['불', '🔥'], ['얼음', '❄️'], ['꽃', '🌸'], ['파도', '🌊'], ['황금', '👑'], ['행운', '🍀']];
// 찌 효과: window(+ms), zone(+폭), rare(+), coin(+%), double(%), special(+)
const BOBBERS = [
  { n: '초승달 찌', tag: 0, price: 100, fx: { window: 400 }, desc: '입질 유지 +0.4초 (반응 여유)' },
  { n: '별빛 찌', tag: 1, price: 200, fx: { zone: 8 }, desc: '미니게임 초록존 넓어짐' },
  { n: '불꽃 찌', tag: 2, price: 300, fx: { rare: 0.08 }, desc: '희귀·고급 물고기 확률 UP' },
  { n: '눈꽃 찌', tag: 3, price: 400, fx: { window: 300, zone: 5 }, desc: '입질 +0.3초 · 초록존 소폭↑' },
  { n: '벚꽃 찌', tag: 4, price: 280, fx: { coin: 15 }, desc: '물고기 판매가 +15%' },
  { n: '파도 찌', tag: 5, price: 320, fx: { double: 12 }, desc: '12% 확률로 한 마리 더' },
  { n: '금빛 찌', tag: 6, price: 480, fx: { special: 0.045, rare: 0.05 }, desc: '특별어·레어 확률 UP' },
  { n: '행운 찌', tag: 7, price: 360, fx: { zone: 12, coin: 10 }, desc: '초록존 크게↑ · 판매가 +10%' },
  { n: '번개 찌', tag: 1, price: 300, fx: { window: 600, zone: -4 }, desc: '입질 +0.6초, 대신 존은 좁음' },
  { n: '무지개 찌', tag: 7, price: 560, fx: { special: 0.08, zone: 6 }, desc: '특별어 확률 크게↑ · 존↑' },
];
const BAITS = [
  { n: '달빛 지렁이', tag: 0, price: 60, desc: '입질 대기 단축 · 달 속성' },
  { n: '반딧불이 미끼', tag: 1, price: 120, desc: '입질 대기 단축 · 빛 속성' },
  { n: '매운 고추 미끼', tag: 2, price: 180, desc: '입질 대기 단축 · 불 속성' },
  { n: '얼음 새우', tag: 3, price: 240, desc: '입질 대기 단축 · 얼음 속성' },
  { n: '꽃잎 반죽', tag: 4, price: 200, desc: '입질 대기 단축 · 꽃 속성' },
  { n: '갯지렁이', tag: 5, price: 220, desc: '입질 대기 단축 · 파도 속성' },
  { n: '황금 옥수수', tag: 6, price: 360, desc: '입질 대기 단축 · 황금 속성' },
  { n: '클로버 떡밥', tag: 7, price: 280, desc: '입질 대기 단축 · 행운 속성' },
];
const ACCS = [
  { n: '달토끼 모자', tag: 0, price: 150, desc: '레어 확률 UP · 달 속성' },
  { n: '별 브로치', tag: 1, price: 300, desc: '레어 확률 UP · 빛 속성' },
  { n: '불씨 목도리', tag: 2, price: 450, desc: '레어 확률 UP · 불 속성' },
  { n: '눈송이 귀걸이', tag: 3, price: 600, desc: '레어 확률 UP · 얼음 속성' },
  { n: '꽃 화관', tag: 4, price: 420, desc: '레어 확률 UP · 꽃 속성' },
  { n: '조개 목걸이', tag: 5, price: 380, desc: '레어 확률 UP · 파도 속성' },
  { n: '작은 왕관', tag: 6, price: 520, desc: '레어 확률 UP · 황금 속성' },
  { n: '클로버 핀', tag: 7, price: 400, desc: '레어 확률 UP · 행운 속성' },
];
const EQUIP = [
  ...BAITS.map((e, i) => ({ id: 'e0' + i, slot: 0, ...e, fx: { bite: 600 } })),
  ...BOBBERS.map((e, i) => ({ id: 'e1' + i, slot: 1, ...e })),
  ...ACCS.map((e, i) => ({ id: 'e2' + i, slot: 2, ...e, fx: { rare: 0.2 } })),
];
const EQ_BY_ID = Object.fromEntries(EQUIP.map(e => [e.id, e]));

const LOOK_HAIR = [
  { n: '기본 머리', price: 0, c: '#5d4037' },
  { n: '단발', price: 60, c: '#3e2723' },
  { n: '포니테일', price: 90, c: '#6d4c41' },
  { n: '곱슬', price: 110, c: '#8d6e63' },
  { n: '롱헤어', price: 140, c: '#4e342e' },
  { n: '투블럭', price: 160, c: '#212121' },
  { n: '땋은머리', price: 180, c: '#5d4037' },
  { n: '히메컷', price: 200, c: '#ffcc80' },
  { n: '숏컷', price: 120, c: '#90caf9' },
  { n: '양갈래', price: 220, c: '#ef9a9a' },
  { n: '웨이브', price: 200, c: '#795548' },
  { n: '번헤어', price: 230, c: '#4e342e' },
  { n: '사이드테일', price: 210, c: '#6d4c41' },
  { n: '리본머리', price: 250, c: '#ec407a' },
  { n: '볼륨단발', price: 190, c: '#6d4c41' },
  { n: '모히칸', price: 270, c: '#212121' },
  { n: '은발롱', price: 320, c: '#cfd8dc' },
  { n: '히피머리', price: 290, c: '#8d6e63' },
];
const LOOK_OUTFIT = [
  { n: '기본 옷', price: 0, c: null },
  { n: '줄무늬', price: 80, c: '#fff59d' },
  { n: '후드', price: 120, c: '#81d4fa' },
  { n: '멜빵', price: 150, c: '#a5d6a7' },
  { n: '정장', price: 220, c: '#7e57c2' },
  { n: '체크셔츠', price: 180, c: '#ef9a9a' },
  { n: '세일러복', price: 240, c: '#e3f2fd' },
  { n: '카우보이', price: 260, c: '#8d6e63' },
  { n: '한복', price: 320, c: '#e53935' },
  { n: '우주복', price: 400, c: '#eceff1' },
  { n: '냥이후드', price: 0, c: '#ffcc80', cat: 1 },
  { n: '고양이망토', price: 0, c: '#ffab91', cat: 1 },
  { n: '원피스', price: 280, c: '#f8bbd0' },
  { n: '패딩', price: 300, c: '#90caf9' },
  { n: '유니폼', price: 260, c: '#fff59d' },
  { n: '닌자복', price: 340, c: '#546e7a' },
  { n: '잠옷', price: 200, c: '#ce93d8' },
  { n: '마법사로브', price: 380, c: '#7e57c2' },
  { n: '요리사복', price: 260, c: '#fafafa' },
  { n: '탐험가', price: 300, c: '#a1887f' },
  { n: '낚시조끼', price: 0, c: '#43a047', fish: 1 },
  { n: '아이돌복', price: 420, c: '#f48fb1' },
  { n: '해녀복', price: 0, c: '#26c6da', fish: 1 },
  { n: '선원복', price: 0, c: '#1565c0', fish: 1 },
  { n: '그물망토', price: 0, c: '#90a4ae', fish: 1 },
  { n: '냥이파자마', price: 0, c: '#ffe0b2', cat: 1 },
  { n: '발바닥니트', price: 0, c: '#ffcc80', cat: 1 },
  { n: '고양이턱시도', price: 0, c: '#37474f', cat: 1 },
  { n: '마녀망토', price: 0, c: '#7e57c2', brew: 1 },
  { n: '영약로브', price: 0, c: '#66bb6a', brew: 1 },
  { n: '거품드레스', price: 0, c: '#b3e5fc', brew: 1 },
];
const LOOK_HAT = [
  { n: '모자 없음', price: 0, c: null },
  { n: '베레모', price: 80, c: '#8d6e47' },
  { n: '야구모자', price: 100, c: '#1565c0' },
  { n: '왕관', price: 350, c: '#ffd54f' },
  { n: '프로펠러', price: 140, c: '#ef5350' },
  { n: '삿갓', price: 160, c: '#c0a16b' },
  { n: '리본', price: 180, c: '#f48fb1' },
  { n: '헤드폰', price: 220, c: '#37474f' },
  { n: '선글라스', price: 200, c: '#212121' },
  { n: '꽃핀', price: 240, c: '#ff7043' },
  { n: '고양이귀', price: 0, c: '#ffb74d', cat: 1 },
  { n: '방울리본', price: 0, c: '#fff59d', cat: 1 },
  { n: '고양이쥐', price: 0, c: '#bcaaa4', cat: 1 },
  { n: '비니', price: 150, c: '#5d4037' },
  { n: '토끼귀', price: 280, c: '#fce4ec' },
  { n: '고깔모자', price: 200, c: '#7e57c2' },
  { n: '머리띠', price: 160, c: '#26a69a' },
  { n: '낚시모자', price: 0, c: '#558b2f', fish: 1 },
  { n: '두건', price: 180, c: '#ef5350' },
  { n: '천사링', price: 360, c: '#fff59d' },
  { n: '악마뿔', price: 340, c: '#b71c1c' },
  { n: '우산모자', price: 260, c: '#42a5f5' },
  { n: '해초왕관', price: 0, c: '#43a047', fish: 1 },
  { n: '찌핀', price: 0, c: '#ef5350', fish: 1 },
  { n: '조개핀', price: 0, c: '#f8bbd0', fish: 1 },
  { n: '생선뼈핀', price: 0, c: '#efebe9', cat: 1 },
  { n: '냥이안대', price: 0, c: '#5d4037', cat: 1 },
  { n: '연기모자', price: 0, c: '#90a4ae', brew: 1 },
  { n: '항아리뚜껑', price: 0, c: '#8d6e63', brew: 1 },
  { n: '별가루핀', price: 0, c: '#fff59d', brew: 1 },
];
const LOOK = { hair: LOOK_HAIR, outfit: LOOK_OUTFIT, hat: LOOK_HAT };

const ITEM = { stick: 6, acorn: 10 };
const DV = [[0, 1], [0, -1], [-1, 0], [1, 0]];
const SHOP = [20.5 * T, 13 * T], SEHI = [18 * T, 14.5 * T];
const WITCH = [14.5 * T, 12.5 * T], MARKET = [25.5 * T, 14 * T];
const FIRE = [23.5 * T, 16 * T];
const GRILL_MS = 10000;
const GRILL_BATCH_MAX = 5;
const STEAL_CD_MS = 10 * 60 * 1000; // 플레이어 돈 뺏기 쿨타임
const STEAL_RANGE = 48;
const CAT_AFF_DECAY_MS = 5 * 60 * 1000; // 호감도 1 감소 / 5분 (구운 생선 판매로 유지)
const GRILL_Q = ['타버린', '구운', '바삭한', '황금'];
/** 타버림 확률 포함 굽기 품질 가중치 (티어↑ → 타버림↓) */
const GRILL_QW = [
  [32, 48, 16, 4],
  [26, 46, 22, 6],
  [20, 42, 28, 10],
  [14, 38, 32, 16],
  [10, 30, 35, 25],
];
const CAT_NAMES = ['나비', '치즈', '밤이', '콩이', '미미', '레오', '초코', '하늘', '모카', '토리'];
const CAT_SAY = {
  look: ['냐앙', '냄새…', '생선?', '꼬르륵'],
  think: ['먹고싶다냥', '살까냥…', '냄새좋다'],
  buy: ['낼름!', '고마워냥', '맛있다냥'],
  leave: ['흠냥', '다음에…', '배안고파'],
};
const POT_Q = ['개맛없는', '평범한', '맛있는', '개쩌는'];
const POT_QW = [
  [55, 32, 11, 2],
  [35, 40, 20, 5],
  [18, 35, 32, 15],
  [8, 25, 37, 30],
  [3, 15, 32, 50],
];
const BUYER_NAMES = ['민수', '지우', '하린', '서준', '예린', '도윤', '수아', '준호', '채원', '현우', '나연', '지호', '소율', '건우', '예나'];
const emptyShop = () => ({
  name: '내 가게', pot: [], stall: [], reviews: [], regulars: [], crowd: [], nid: 1,
  grillBag: [], cooking: null, catAff: 0, catFollow: 0, catAffAt: 0, stealAt: 0,
});
const normShop = raw => {
  const s0 = raw && typeof raw === 'object' ? raw : {};
  const name = String(s0.name || '').replace(/[<>]/g, '').trim().slice(0, 12) || '내 가게';
  let cooking = null;
  if (s0.cooking) {
    // Date.now()는 2^31 초과 → `| 0` 쓰면 타임스탬프가 깨짐
    const readyAt = Math.max(0, Math.floor(Number(s0.cooking.readyAt)) || 0);
    const startedAt = Math.max(0, Math.floor(Number(s0.cooking.startedAt)) || 0) || Math.max(0, readyAt - GRILL_MS);
    let batch = Array.isArray(s0.cooking.batch) ? s0.cooking.batch : [];
    batch = batch.map(x => x && x.fishId ? {
      fishId: String(x.fishId), fishN: x.fishN || '', fishT: x.fishT | 0,
    } : null).filter(Boolean).slice(0, GRILL_BATCH_MAX);
    if (!batch.length && s0.cooking.fishId) {
      batch = [{ fishId: String(s0.cooking.fishId), fishN: s0.cooking.fishN || '', fishT: s0.cooking.fishT | 0 }];
    }
    if (batch.length) {
      cooking = {
        batch,
        fishId: batch[0].fishId, fishN: batch.map(x => x.fishN).filter(Boolean).join('+') || batch[0].fishN,
        fishT: Math.max(...batch.map(x => x.fishT | 0)),
        startedAt, readyAt, notified: s0.cooking.notified ? 1 : 0,
      };
    }
  }
  return {
    name,
    pot: Array.isArray(s0.pot) ? s0.pot.slice(0, 20) : [],
    stall: Array.isArray(s0.stall) ? s0.stall.slice(0, 5) : [],
    reviews: Array.isArray(s0.reviews)
      ? s0.reviews.filter(r => r && !r.cat && !/🐱/.test(String(r.who || ''))).slice(0, 30)
      : [],
    regulars: Array.isArray(s0.regulars) ? s0.regulars.slice(0, 40) : [],
    crowd: Array.isArray(s0.crowd) ? s0.crowd.slice(0, 8) : [],
    grillBag: Array.isArray(s0.grillBag) ? s0.grillBag.slice(0, 20) : [],
    cooking,
    catAff: Math.max(0, Math.min(100, s0.catAff | 0)),
    catFollow: s0.catFollow ? 1 : 0,
    catAffAt: Math.max(0, Math.floor(Number(s0.catAffAt)) || 0),
    stealAt: Math.max(0, Math.floor(Number(s0.stealAt)) || 0),
    nid: Math.max(1, (s0.nid | 0) || 1),
  };
};
function applyCatAffDecay(p, now) {
  if (!p.shop) p.shop = emptyShop();
  let aff = p.shop.catAff | 0;
  if (aff <= 0) {
    if (!p.shop.catAffAt) p.shop.catAffAt = now;
    if (p.shop.catFollow) {
      p.shop.catFollow = 0;
      syncCatFollow(p);
      return 1;
    }
    return 0;
  }
  let at = Math.floor(Number(p.shop.catAffAt)) || 0;
  if (!at || at > now) {
    p.shop.catAffAt = now;
    return 0;
  }
  const steps = Math.floor((now - at) / CAT_AFF_DECAY_MS);
  if (steps <= 0) return 0;
  const next = Math.max(0, aff - steps);
  p.shop.catAff = next;
  p.shop.catAffAt = at + steps * CAT_AFF_DECAY_MS;
  let changed = 1;
  if (p.shop.catFollow && next < 100) {
    p.shop.catFollow = 0;
    toast(p, '🐱 호감도가 떨어져 고양이가 떠났어요…', 1);
    syncCatFollow(p);
  }
  return changed;
}
const CROWD_SAY = {
  look: ['오?', '저건…', '냄새?', '한약인가', '스프네'],
  think: ['살까…', '비싸나?', '고민중…', '음…', '가성비?', '다음에?'],
  thinkDance: ['춤춘다ㅋㅋ', '더 고민된다…', '분위기 좋은데', '살까말까ㅠ', '재치있네', '설득당하는중'],
  leave: ['패스', '다음에…', '글쎄요', '안 살래'],
  buy: ['이걸로!', '산다!', '주세요!', '오케이!'],
};
const crowdSay = (state, dancing) => {
  const pool = state === 'think' && dancing ? CROWD_SAY.thinkDance : (CROWD_SAY[state] || CROWD_SAY.look);
  return pool[Math.random() * pool.length | 0];
};
const BREW_MAX = 3;
const potPrice = (fish, q) => Math.max(3, Math.round((fish.pr || 8) * [0.35, 1.0, 2.1, 4.2][q]));
const potPriceMulti = (fishes, q, mul = 1) => {
  const base = fishes.reduce((s, f) => s + (f.pr || 8), 0);
  return Math.max(5, Math.round(base * [0.28, 0.85, 1.7, 3.4][q] * mul));
};
const potName = (kind, q) => POT_Q[q] + (kind === 'soup' ? ' 스프' : ' 한약');
const rollPotQ = tier => {
  const w = POT_QW[Math.max(1, Math.min(5, tier | 0)) - 1] || POT_QW[0];
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < 4; i++) if ((r -= w[i]) < 0) return i;
  return 0;
};
const rollWeighted = rows => {
  const sum = rows.reduce((s, r) => s + (r.w || 0), 0);
  let r = Math.random() * sum;
  for (const row of rows) if ((r -= row.w) < 0) return row;
  return rows[rows.length - 1];
};
const countByTier = fishes => {
  const c = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  fishes.forEach(f => { const t = Math.max(1, Math.min(5, f.t | 0)); c[t]++; });
  return c;
};
/** 정해진 특수 조합만. 없으면 null → 랜덤 브루 */
const matchBrewRecipe = fishes => {
  const n = fishes.length;
  const tc = countByTier(fishes);
  if (n === 3 && tc[5] === 3) {
    return rollWeighted([
      { w: 38, n: '불멸의 영약', kind: 'herb', q: 3, mul: 12 },
      { w: 22, n: '만병통치 한약', kind: 'herb', q: 3, mul: 9 },
      { w: 18, n: '전설의 스프', kind: 'soup', q: 3, mul: 8 },
      { w: 14, n: '개쩌는 한약', kind: 'herb', q: 3, mul: 5 },
      { w: 8, n: '맛있는 스프', kind: 'soup', q: 2, mul: 2.2 },
    ]);
  }
  if (n === 3 && tc[4] === 3) {
    return rollWeighted([
      { w: 42, n: '만병통치 한약', kind: 'herb', q: 3, mul: 8 },
      { w: 20, n: '개쩌는 한약', kind: 'herb', q: 3, mul: 4.5 },
      { w: 16, n: '개쩌는 스프', kind: 'soup', q: 3, mul: 4.2 },
      { w: 14, n: '맛있는 한약', kind: 'herb', q: 2, mul: 2 },
      { w: 8, n: '평범한 스프', kind: 'soup', q: 1, mul: 1 },
    ]);
  }
  if (n === 3 && tc[5] >= 1 && tc[4] + tc[5] === 3) {
    return rollWeighted([
      { w: 28, n: '신비한 영약', kind: 'herb', q: 3, mul: 10 },
      { w: 22, n: '만병통치 한약', kind: 'herb', q: 3, mul: 8 },
      { w: 20, n: '개쩌는 스프', kind: 'soup', q: 3, mul: 5 },
      { w: 18, n: '맛있는 한약', kind: 'herb', q: 2, mul: 2.4 },
      { w: 12, n: '평범한 한약', kind: 'herb', q: 1, mul: 1.1 },
    ]);
  }
  if (n === 3 && tc[3] === 3) {
    return rollWeighted([
      { w: 18, n: '비상의 스프', kind: 'soup', q: 3, mul: 5.5 },
      { w: 22, n: '개쩌는 한약', kind: 'herb', q: 3, mul: 3.8 },
      { w: 30, n: '맛있는 스프', kind: 'soup', q: 2, mul: 2 },
      { w: 20, n: '평범한 한약', kind: 'herb', q: 1, mul: 1 },
      { w: 10, n: '개맛없는 스프', kind: 'soup', q: 0, mul: 0.5 },
    ]);
  }
  return null;
};
/** 조합 실패 시: 넣은 물고기 레어도↑ → 좋은 품질 확률↑ */
const randomBrew = fishes => {
  const maxT = Math.max(...fishes.map(f => f.t | 0));
  const avgT = fishes.reduce((s, f) => s + (f.t | 0), 0) / fishes.length;
  // 최고·평균 레어를 섞고, 여러 마리일수록 살짝 보정
  let tier = Math.round(maxT * 0.65 + avgT * 0.35 + (fishes.length - 1) * 0.2);
  tier = Math.max(1, Math.min(5, tier));
  let q = rollPotQ(tier);
  // 레어 재료면 한 단계 더 오를 여지
  if (Math.random() < (avgT - 1) * 0.04 + (maxT >= 4 ? 0.08 : 0) + (fishes.length === 3 ? 0.05 : 0)) {
    q = Math.min(3, q + 1);
  }
  const kind = Math.random() < 0.5 ? 'soup' : 'herb';
  return { n: potName(kind, q), kind, q, mul: 1 + (fishes.length - 1) * 0.3 };
};
const reviewText = (q, kind, who) => {
  const thing = kind === 'soup' ? '스프' : '한약';
  const pool = [
    ['이게 뭐야… 입에서 비린내가 안 가셔요.', '다신 안 먹을래요.', '솔직히 폐기 직전이었던 것 같아요.'],
    ['그냥 무난했어요.', '배고플 때 먹기엔 괜찮네요.', '평범하지만 따뜻한 맛이요.'],
    ['오 이건 괜찮다! 또 사고 싶어요.', '집밥 느낌이라 좋았어요.', '가성비 최고, 추천합니다.'],
    ['와… 인생 ' + thing + ' 등극!', '마녀님 손맛 미쳤어요 🔥', '단골 예약합니다. 진짜 개쩌네요.'],
  ][q] || ['맛… 있었나요?'];
  return pool[Math.random() * pool.length | 0];
};
// diff↑ = 더 어렵고 보상↑ (need·난이도에 비례해 newMission에서 재계산)
const MISSIONS = [
  { k: 'catch', n: '물고기 N마리 잡기', min: 3, max: 5, reward: 45, diff: 1 },
  { k: 'catch', n: '물고기 N마리 잡기', min: 7, max: 12, reward: 110, diff: 2 },
  { k: 'catch', n: '물고기 N마리 잡기', min: 14, max: 20, reward: 220, diff: 3 },
  { k: 'tier', n: '보통 이상 N마리 잡기', min: 2, max: 4, reward: 80, tier: 2, diff: 2 },
  { k: 'tier', n: '희귀 이상 N마리 잡기', min: 1, max: 3, reward: 150, tier: 3, diff: 3 },
  { k: 'tier', n: '영웅 이상 N마리 잡기', min: 1, max: 2, reward: 320, tier: 4, diff: 4 },
  { k: 'pick', n: '나뭇가지·도토리 N개 줍기', min: 4, max: 8, reward: 40, diff: 1 },
  { k: 'pick', n: '나뭇가지·도토리 N개 줍기', min: 10, max: 16, reward: 95, diff: 2 },
  { k: 'sell', n: '판매로 N코인 벌기', min: 40, max: 90, reward: 55, diff: 1 },
  { k: 'sell', n: '판매로 N코인 벌기', min: 150, max: 300, reward: 160, diff: 3 },
  { k: 'sell', n: '판매로 N코인 벌기', min: 400, max: 800, reward: 340, diff: 4 },
];

const LEGACY = { p1: '붕어', p2: '올챙이', p3: '잉어', p4: '금붕어', p5: '비단잉어', p6: '연못 요정어', r1: '피라미', r2: '송사리', r3: '메기', r4: '쏘가리', r5: '산천어', r6: '황금 연어', r7: '강의 용', s1: '멸치', s2: '고등어', s3: '오징어', s4: '복어', s5: '참치', s6: '고래상어' };
const BYNAME = Object.fromEntries(FISH.filter(f => f.map === 'field').map(f => [f.n, f.id]));
const migrate = o => {
  const r = {};
  const known = new Set(FISH.map(f => f.id));
  for (const [k, v] of Object.entries(o || {})) {
    let id = /^[prs]\d$/.test(k) ? BYNAME[LEGACY[k]] : k;
    if (!id) continue;
    if (!known.has(id) && BYNAME[id]) id = BYNAME[id]; // name key fallback
    if (!known.has(id)) continue; // drop unknown orphan ids
    r[id] = (r[id] || 0) + (v | 0);
  }
  return r;
};
const resolveFish = id => {
  const sid = String(id == null ? '' : id).trim();
  if (!sid) return null;
  return FISH.find(f => f.id === sid) || FISH.find(f => f.n === sid) || null;
};
const normEq = e => {
  const own = (e && Array.isArray(e.own) ? e.own : []).filter(id => EQ_BY_ID[id]);
  return { own, on: [0, 1, 2].map(i => { const id = e && e.on && e.on[i]; return own.includes(id) && EQ_BY_ID[id].slot === i ? id : null; }) };
};
const normLook = l => {
  const own = Array.isArray(l && l.own) ? l.own.filter(x => typeof x === 'string') : [];
  const hair = Math.max(0, Math.min(LOOK_HAIR.length - 1, (l && l.hair) | 0));
  const outfit = Math.max(0, Math.min(LOOK_OUTFIT.length - 1, (l && l.outfit) | 0));
  const hat = Math.max(0, Math.min(LOOK_HAT.length - 1, (l && l.hat) | 0));
  return { hair, outfit, hat, own };
};
const normMaps = m => {
  const arr = Array.isArray(m) ? m.filter(id => MAP_BY[id]) : [];
  return arr.includes('field') ? [...new Set(arr)] : ['field', ...arr];
};
const tagsOf = p => new Set(p.eq.on.filter(Boolean).map(id => EQ_BY_ID[id].tag));
const bobFx = p => { const e = p.eq.on[1] && EQ_BY_ID[p.eq.on[1]]; return (e && e.fx) || {}; };
const normCoins = v => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0; };
const normRod = v => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(RODS.length - 1, Math.floor(n))) : 0; };
const packData = p => ({ coins: normCoins(p.coins), rod: normRod(p.rod), inv: p.inv, dex: p.dex, eq: p.eq, look: p.look, maps: p.maps, mission: p.mission, shop: normShop(p.shop) });

const server = http.createServer((req, res) => {
  fs.readFile(path.join(__dirname, 'index.html'), (e, d) => {
    if (e) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(d);
  });
});
const wss = new WebSocketServer({ server });

function rng(seed) { return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296; }
function genMap(seed, mapId) {
  const r = rng(seed), g = [], mid = mapId || 'field';
  const grass = mid === 'forest' ? ['#5d9b4a', '#4e8a3d'] : mid === 'volcano' ? ['#6d5a4a', '#5a4a3a'] : mid === 'ice' ? ['#cfe8f5', '#b8d9ea'] : ['#8fd36a', '#86cc62'];
  for (let y = 0; y < H; y++) {
    g.push([]);
    for (let x = 0; x < W; x++) {
      const n = r();
      let c = '.';
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1 || n < 0.07) c = mid === 'ice' ? 'I' : 'T';
      else if (n < 0.14) c = mid === 'volcano' ? 'L' : 'f';
      g[y].push(c);
    }
  }
  const set = (x, y, c) => { if (g[y] && g[y][x] !== undefined) g[y][x] = c; };
  if (mid === 'field' || mid === 'forest') {
  for (let y = 0; y < H; y++) {
      const cx = 8 + Math.round(Math.sin(y / 4 + seed % 7) * 1.5);
      set(cx, y, 'r'); set(cx + 1, y, 'r');
    if (y === 14 || y === 15) for (let x = cx - 1; x <= cx + 2; x++) set(x, y, '=');
    }
  }
  if (mid === 'ice') {
    for (let y = 0; y < H; y++) {
      const cx = 10 + Math.round(Math.sin(y / 5) * 2);
      set(cx, y, 'r'); set(cx + 1, y, 'r');
    }
  }
  const pond = mid === 'volcano' ? [12, 20] : [28, 7];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (Math.hypot(x - pond[0], (y - pond[1]) * 1.1) < (mid === 'forest' ? 4 : 3.2)) set(x, y, mid === 'volcano' ? 'h' : '~');
    if (mid !== 'forest' && mid !== 'ice' && x >= W - 7) set(x, y, x >= W - 5 ? 's' : (mid === 'volcano' ? 'R' : 'S'));
    if (mid === 'ice' && x >= W - 8) set(x, y, x >= W - 5 ? 's' : 'S');
    if (mid === 'volcano' && x >= W - 7) set(x, y, x >= W - 5 ? 's' : 'R');
  }
  for (let y = 9; y < 17; y++) for (let x = 17; x < 23; x++) set(x, y, '.');
  for (let y = 10; y < 13; y++) for (let x = 19; x < 22; x++) set(x, y, 'B');
  // campfire pad (walkable) near market
  for (let y = 14; y < 18; y++) for (let x = 22; x < 26; x++) set(x, y, '.');
  g._grass = grass;
  return g.map(a => a.join(''));
}
const hash = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
const clean = (s, n) => String(s || '').replace(/[<>]/g, '').trim().slice(0, n);
const send = (ws, o) => ws.readyState === 1 && ws.send(JSON.stringify(o));
const bcast = (room, o, except) => room.players.forEach(p => p.ws !== except && send(p.ws, o));
const toast = (p, text, bad) => send(p.ws, { t: 'toast', text, bad });
const sendMe = p => {
  p.dirty = 1;
  p.coins = normCoins(p.coins); p.rod = normRod(p.rod);
  p.shop = normShop(p.shop);
  send(p.ws, {
    t: 'me', coins: p.coins, rod: p.rod, inv: p.inv, dex: p.dex, eq: p.eq, look: p.look, maps: p.maps, mission: p.mission, shop: p.shop,
    dancing: Date.now() < (p.danceUntil || 0), danceLeft: Math.max(0, (p.danceUntil || 0) - Date.now()),
    catAff: p.shop.catAff | 0, catFollow: !!p.shop.catFollow,
    stealAt: p.shop.stealAt | 0, stealCd: stealCdLeft(p),
  });
};
function stealCdLeft(p, now = Date.now()) {
  p.shop = normShop(p.shop);
  return Math.max(0, STEAL_CD_MS - (now - (p.shop.stealAt | 0)));
}
function stealCdLabel(ms) {
  const m = Math.floor(ms / 60000), s = Math.ceil((ms % 60000) / 1000);
  if (m <= 0) return `${s}초 후`;
  return s ? `${m}분 ${s}초 후` : `${m}분 후`;
}
function stealFrom(p, targetId) {
  const room = p.ws && p.ws.room;
  if (!room) return;
  const tid = targetId | 0;
  const victim = room.players.get(tid);
  if (!victim || victim.id === p.id) return toast(p, '대상이 없어요', 1);
  if (Math.hypot(p.x - victim.x, p.y - victim.y) > STEAL_RANGE) return toast(p, '더 가까이 가야 해요', 1);
  const now = Date.now();
  const left = stealCdLeft(p, now);
  if (left > 0) return toast(p, `아직 못 해요 · ${stealCdLabel(left)}`, 1);
  const vCoins = normCoins(victim.coins);
  if (vCoins <= 0) return toast(p, `${victim.nick}님은 돈이 없어요`, 1);
  // 랜덤 금액: 상대 보유금의 5%~35% 사이 임의값 (최소 1)
  const lo = Math.max(1, Math.floor(vCoins * 0.05) || 1);
  const hi = Math.max(lo, Math.min(vCoins, Math.floor(vCoins * 0.35) || 1));
  const amount = lo + Math.floor(Math.random() * (hi - lo + 1));
  victim.coins = vCoins - amount;
  p.coins = normCoins(p.coins) + amount;
  p.shop.stealAt = now;
  victim.shop = normShop(victim.shop);
  p.dirty = 1;
  victim.dirty = 1;
  toast(p, `💰 ${victim.nick}에게서 ${amount}🪙 뺏음! (10분 쿨타임)`);
  toast(victim, `😱 ${p.nick}이(가) ${amount}🪙 뺏어갔어요!`, 1);
  sendMe(p);
  sendMe(victim);
  if (p.ws) { p.ws.data = packData(p); persist(p.ws); }
  if (victim.ws) { victim.ws.data = packData(victim); persist(victim.ws); }
}
const blocked = (room, x, y) => {
  const c = room.map[Math.floor(y / T)]?.[Math.floor(x / T)];
  return !c || 'T~rsBhIL'.includes(c);
};
const hits = (room, x, y) => [[-5, -2], [5, -2], [-5, 5], [5, 5]].some(([a, b]) => blocked(room, x + a, y + b));
const waterAt = (room, x, y) => {
  const c = room.map[Math.floor(y / T)]?.[Math.floor(x / T)];
  return ({ '~': 'p', h: 'p', r: 'r', s: 's' })[c];
};
const nearShop = p => Math.hypot(p.x - SHOP[0], p.y - SHOP[1]) < 44;
const nearSehi = p => Math.hypot(p.x - SEHI[0], p.y - SEHI[1]) < 40;
const nearWitch = p => Math.hypot(p.x - WITCH[0], p.y - WITCH[1]) < 42;
const nearMarket = p => Math.hypot(p.x - MARKET[0], p.y - MARKET[1]) < 72;
const nearFire = p => Math.hypot(p.x - FIRE[0], p.y - FIRE[1]) < 72;
const catSay = state => {
  const pool = CAT_SAY[state] || CAT_SAY.look;
  return pool[Math.random() * pool.length | 0];
};
const grillPrice = (fish, q) => {
  if (q === 0) return 1;
  return Math.max(2, Math.round((fish.pr || 8) * [0.12, 0.22, 0.4, 0.7][q] + [2, 4, 8, 16][q]));
};
const grillName = (fishN, q) => GRILL_Q[q] + ' ' + (fishN || '생선');
const rollGrillQ = tier => {
  const w = GRILL_QW[Math.max(1, Math.min(5, tier | 0)) - 1] || GRILL_QW[0];
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < 4; i++) if ((r -= w[i]) < 0) return i;
  return 0;
};
function listLookByFlag(flag) {
  const out = [];
  LOOK_OUTFIT.forEach((it, i) => { if (it[flag]) out.push({ kind: 'outfit', idx: i, n: it.n }); });
  LOOK_HAT.forEach((it, i) => { if (it[flag]) out.push({ kind: 'hat', idx: i, n: it.n }); });
  return out;
}
function listCatGifts() { return listLookByFlag('cat'); }
function listBrewGifts() { return listLookByFlag('brew'); }
function listFishLooks() { return listLookByFlag('fish'); }
function grantLookGift(p, gifts) {
  const left = (gifts || []).filter(g => !(p.look.own || []).includes(g.kind + ':' + g.idx));
  if (!left.length) return null;
  const g = left[Math.random() * left.length | 0];
  p.look.own = p.look.own || [];
  p.look.own.push(g.kind + ':' + g.idx);
  send(p.ws, { t: 'discover', kind: 'look', name: g.n });
  return g;
}
function grantCatGift(p) { return grantLookGift(p, listCatGifts()); }
function grantBrewGift(p, q) {
  if ((q | 0) < 2) return null;
  if (Math.random() > ((q | 0) >= 3 ? 0.32 : 0.12)) return null;
  return grantLookGift(p, listBrewGifts());
}
function syncCatFollow(p) {
  if (!p.ws.room) return;
  bcast(p.ws.room, { t: 'cat', id: p.id, follow: !!p.shop.catFollow });
}
function startGrill(p, rawIds) {
  const flat = Array.isArray(rawIds) ? rawIds : (rawIds != null ? [rawIds] : []);
  const ids = flat.map(x => String(x == null ? '' : x).trim()).filter(Boolean).slice(0, GRILL_BATCH_MAX);
  const fail = (msg) => {
    toast(p, msg, 1);
    send(p.ws, { t: 'grillFail', fishIds: ids, fishId: ids[0] || '' });
  };
  // UI를 연 상태면 살짝 벗어나도 허용 (모달 중 이동/오차 대비)
  if (nearFire(p) || p.atFire) p.atFire = 1;
  if (!p.atFire) return fail('모닥불 앞에서 해주세요');
  p.shop = normShop(p.shop);
  if (p.shop.cooking) return fail('이미 굽고 있어요');
  if (!ids.length) return fail('물고기를 하나 이상 넣으세요');
  const roomLeft = 12 - ((p.shop.grillBag || []).length | 0);
  if (roomLeft <= 0) return fail('구운 생선 보관이 가득 찼어요');
  if (ids.length > roomLeft) return fail(`보관 공간이 ${roomLeft}마리분밖에 없어요`);
  const batch = [];
  const need = {};
  for (const id of ids) {
    const fish = resolveFish(id);
    if (!fish) return fail('그 물고기는 없어요');
    need[fish.id] = (need[fish.id] || 0) + 1;
    batch.push({ fishId: fish.id, fishN: fish.n, fishT: fish.t | 0 });
  }
  for (const [id, cnt] of Object.entries(need)) {
    if ((p.inv[id] | 0) < cnt) return fail('넣은 물고기가 부족해요');
  }
  for (const [id, cnt] of Object.entries(need)) {
    p.inv[id] -= cnt;
    if (p.inv[id] <= 0) delete p.inv[id];
  }
  const now = Date.now();
  p.shop.cooking = {
    batch,
    fishId: batch[0].fishId,
    fishN: batch.map(x => x.fishN).join('+'),
    fishT: Math.max(...batch.map(x => x.fishT | 0)),
    startedAt: now, readyAt: now + GRILL_MS, notified: 0,
  };
  toast(p, batch.length > 1 ? `🔥 ${batch.length}마리 굽는중~` : `🔥 ${batch[0].fishN} 굽는중~`);
  send(p.ws, { t: 'grillStart', cooking: p.shop.cooking });
  sendMe(p);
}
function claimGrill(p) {
  if (nearFire(p) || p.atFire || (p.shop && p.shop.cooking)) p.atFire = 1;
  if (!p.atFire) return toast(p, '모닥불 앞에서 해주세요', 1);
  p.shop = normShop(p.shop);
  const c = p.shop.cooking;
  if (!c) return toast(p, '굽는 중인 생선이 없어요', 1);
  if (Date.now() < (c.readyAt || 0)) return toast(p, '아직 덜 익었어요', 1);
  const batch = (Array.isArray(c.batch) && c.batch.length)
    ? c.batch
    : [{ fishId: c.fishId, fishN: c.fishN, fishT: c.fishT }];
  if ((p.shop.grillBag || []).length + batch.length > 12) {
    return toast(p, '구운 생선 보관이 가득 찼어요', 1);
  }
  const items = [];
  let burntN = 0;
  for (const b of batch) {
    const fish = FISH.find(f => f.id === b.fishId) || { n: b.fishN, t: b.fishT, pr: 8, id: b.fishId };
    const q = rollGrillQ(Math.max(1, fish.t | b.fishT | 1));
    const item = {
      id: p.shop.nid++, kind: 'grill', q, n: grillName(fish.n || b.fishN, q),
      price: grillPrice(fish, q), fishId: fish.id || b.fishId, fishN: fish.n || b.fishN, fishT: fish.t || b.fishT,
      burnt: q === 0 ? 1 : 0, madeAt: Date.now(),
    };
    if (q === 0) burntN++;
    p.shop.grillBag.push(item);
    items.push(item);
  }
  p.shop.cooking = null;
  if (items.length === 1) {
    toast(p, burntN ? `💨 앗, 타버렸어요… ${items[0].n}` : `🔥 ${items[0].n}`, burntN ? 1 : 0);
  } else {
    toast(p, burntN ? `🔥 ${items.length}마리 꺼냄 · 탄 것 ${burntN}` : `🔥 ${items.length}마리 다 구워졌어요!`, burntN ? 1 : 0);
  }
  send(p.ws, { t: 'grillok', items, item: items[0] });
  sendMe(p);
}
function listStallGrill(p, id) {
  if (nearMarket(p)) p.atMarket = 1;
  if (!nearMarket(p) && !p.atMarket) return toast(p, '시장 앞에서 내놓으세요', 1);
  if ((p.shop.stall || []).length >= 5) return toast(p, '진열대는 5개까지예요', 1);
  const i = (p.shop.grillBag || []).findIndex(x => x.id === id);
  if (i < 0) return toast(p, '구운 생선이 없어요', 1);
  const [it] = p.shop.grillBag.splice(i, 1);
  it.listedAt = Date.now();
  it.expireAt = Date.now() + 120000;
  p.shop.stall.push(it);
  toast(p, `${it.n} 진열`);
  sendMe(p);
}
function tickGrill(p, now) {
  const c = p.shop && p.shop.cooking;
  if (!c || c.notified) return;
  if (now >= (c.readyAt || 0)) {
    c.notified = 1;
    toast(p, '🔥 구이가 다 됐어요!');
    sendMe(p);
  }
}
function sellGrillToCat(p, it, who, now) {
  p.shop.stall = p.shop.stall.filter(x => x.id !== it.id);
  const burnt = it.q === 0 || it.burnt;
  const coins = Math.max(1, Math.round([1, 5, 11, 22][it.q] + (it.fishT || 1) * (it.q ? 1.2 : 0.3)));
  p.coins += coins;
  applyCatAffDecay(p, now);
  const delta = burnt ? -3 : [1, 7, 11, 16][it.q];
  p.shop.catAff = Math.max(0, Math.min(100, (p.shop.catAff | 0) + delta));
  p.shop.catAffAt = now;
  const giftChance = burnt ? 0 : (0.1 + it.q * 0.09 + (p.shop.catAff | 0) * 0.0015);
  let gift = null;
  if (Math.random() < giftChance) gift = grantCatGift(p);
  if (p.shop.catFollow && (p.shop.catAff | 0) < 100) {
    p.shop.catFollow = 0;
    toast(p, '🐱 호감도가 떨어져 고양이가 떠났어요…', 1);
    syncCatFollow(p);
  } else if ((p.shop.catAff | 0) >= 100 && !p.shop.catFollow) {
    p.shop.catFollow = 1;
    toast(p, '🐱 호감도 100! 고양이가 따라다녀요 · 낚시 행운 UP');
    syncCatFollow(p);
  }
  if (burnt) toast(p, `🐱 ${who}님이 탄 생선을… 호감도 ${delta} · +${coins}🪙`, 1);
  else toast(p, gift
    ? `🐱 ${who} +${coins}🪙 · ${gift.n}!`
    : `🐱 ${who}님이 ${it.n} 구매! +${coins}🪙`);
}

function brewPotion(p, rawIds) {
  const flat = Array.isArray(rawIds) ? rawIds : (rawIds != null ? [rawIds] : []);
  const ids = flat.map(x => String(x == null ? '' : x).trim()).filter(Boolean).slice(0, BREW_MAX);
  if (!ids.length) return toast(p, '물고기를 하나 이상 넣으세요', 1);
  if ((p.shop.pot || []).length >= 12) return toast(p, '항아리 보관함이 가득 찼어요', 1);
  const fishes = [];
  for (const id of ids) {
    const fish = resolveFish(id);
    if (!fish) return toast(p, '그 물고기는 없어요', 1);
    fishes.push(fish);
  }
  const need = {};
  for (const f of fishes) need[f.id] = (need[f.id] || 0) + 1;
  for (const [id, cnt] of Object.entries(need)) {
    if ((p.inv[id] | 0) < cnt) return toast(p, '넣은 물고기가 부족해요', 1);
  }
  for (const [id, cnt] of Object.entries(need)) {
    p.inv[id] -= cnt;
    if (p.inv[id] <= 0) delete p.inv[id];
  }
  const recipe = matchBrewRecipe(fishes) || randomBrew(fishes);
  const item = {
    id: p.shop.nid++, kind: recipe.kind, q: recipe.q, n: recipe.n,
    price: potPriceMulti(fishes, recipe.q, recipe.mul || 1),
    fishId: fishes[0].id, fishN: fishes.map(f => f.n).join('+'), fishT: Math.max(...fishes.map(f => f.t)),
    fishIds: ids.slice(), combo: ids.length > 1 ? 1 : 0, madeAt: Date.now(),
  };
  p.shop.pot.push(item);
  const emoji = item.kind === 'soup' ? '🥣' : '🧪';
  toast(p, `${emoji} ${item.n}`);
  const brewGift = grantBrewGift(p, item.q);
  if (brewGift) toast(p, `✨ 항아리에서 ${brewGift.n} 발견!`);
  send(p.ws, { t: 'brewok', item });
  sendMe(p);
}
function listStall(p, id) {
  if (nearMarket(p)) p.atMarket = 1;
  if (!nearMarket(p) && !p.atMarket) return toast(p, '시장 앞에서 내놓으세요', 1);
  if ((p.shop.stall || []).length >= 5) return toast(p, '진열대는 5개까지예요', 1);
  const i = p.shop.pot.findIndex(x => x.id === id);
  if (i < 0) return toast(p, '보관함에 없어요', 1);
  const [it] = p.shop.pot.splice(i, 1);
  it.listedAt = Date.now();
  it.expireAt = Date.now() + 120000;
  p.shop.stall.push(it);
  toast(p, `${it.n} 진열`);
  sendMe(p);
}
function discardGoods(p, id, where) {
  const arr = where === 'stall' ? p.shop.stall : where === 'grill' ? p.shop.grillBag : p.shop.pot;
  if (!arr) return toast(p, '없어요', 1);
  const i = arr.findIndex(x => x.id === id);
  if (i < 0) return toast(p, '없어요', 1);
  const [it] = arr.splice(i, 1);
  toast(p, `${it.n} 폐기`, 1);
  sendMe(p);
}
function unstallGoods(p, id) {
  if (nearMarket(p)) p.atMarket = 1;
  if (!nearMarket(p) && !p.atMarket) return toast(p, '시장 앞에서 해주세요', 1);
  const i = (p.shop.stall || []).findIndex(x => x.id === id);
  if (i < 0) return toast(p, '없어요', 1);
  const [it] = p.shop.stall.splice(i, 1);
  delete it.listedAt; delete it.expireAt;
  if (it.kind === 'grill') {
    if (!Array.isArray(p.shop.grillBag)) p.shop.grillBag = [];
    p.shop.grillBag.push(it);
  } else {
    if (!Array.isArray(p.shop.pot)) p.shop.pot = [];
    p.shop.pot.push(it);
  }
  toast(p, `${it.n} 회수`);
  sendMe(p);
}
function likeReview(p, id) {
  const r = (p.shop.reviews || []).find(x => x.id === id);
  if (!r) return;
  if (r.liked) return toast(p, '이미 좋아요 눌렀어요');
  r.liked = 1;
  const chance = 0.12 + (r.stars || 1) * 0.08 + (r.q >= 3 ? 0.12 : 0);
  if (Math.random() < chance && !p.shop.regulars.includes(r.who)) {
    p.shop.regulars.push(r.who);
    toast(p, `❤️ ${r.who}님이 단골이 되었어요!`);
  } else toast(p, '좋아요!');
  sendMe(p);
}
function startDance(p, now) {
  if (!nearMarket(p)) return toast(p, '시장 앞에서만 가능해요', 1);
  if (now < (p.danceUntil || 0)) {
    p.danceUntil = 0;
    sendMe(p);
    return;
  }
  p.danceUntil = now + 12000;
  (p.shop.crowd || []).forEach(c => {
    if (c.state === 'think' || c.state === 'look') {
      c.until = Math.max(c.until || now, now) + 2200;
      c.say = crowdSay('think', true);
      c.danced = 1;
    }
  });
  sendMe(p);
}
function sellStallItem(p, it, who, now) {
  if (it.kind === 'grill') return sellGrillToCat(p, it, who, now);
  p.shop.stall = p.shop.stall.filter(x => x.id !== it.id);
  p.coins += it.price;
  const stars = Math.max(1, Math.min(5, it.q + 1 + (Math.random() < 0.3 ? 1 : 0)));
  p.shop.reviews.unshift({
    id: p.shop.nid++, who, text: reviewText(it.q, it.kind, who),
    stars, q: it.q, liked: 0, at: now, item: it.n,
  });
  if (p.shop.reviews.length > 25) p.shop.reviews.length = 25;
  toast(p, `🛒 ${who}님이 ${it.n} 구매! +${it.price}🪙`);
}
function tickShop(p, now) {
  if (!p.shop) p.shop = emptyShop();
  if (!Array.isArray(p.shop.crowd)) p.shop.crowd = [];
  let changed = 0;
  const dancing = now < (p.danceUntil || 0);
  for (let i = p.shop.stall.length - 1; i >= 0; i--) {
    const it = p.shop.stall[i];
    if (now >= (it.expireAt || 0)) {
      p.shop.stall.splice(i, 1);
      toast(p, `⏰ ${it.n} 유통기한 지나 폐기!`, 1);
      changed = 1;
    }
  }
  const humanGoods = p.shop.stall.filter(x => x.kind !== 'grill');
  const catGoods = p.shop.stall.filter(x => x.kind === 'grill');
  const crowdN = p.shop.crowd.length;
  // 손님 드묾 · 구매 까다로움 (품질·춤·단골·호감으로 보완)
  const spawnRate = dancing ? 0.04 : 0.022;
  if (humanGoods.length && crowdN < 4 && Math.random() < spawnRate) {
    const it = humanGoods[Math.random() * humanGoods.length | 0];
    const who = BUYER_NAMES[Math.random() * BUYER_NAMES.length | 0];
    p.shop.crowd.push({
      id: p.shop.nid++, who, state: 'look', itemId: it.id, itemN: it.n, q: it.q, cat: 0,
      say: crowdSay('look', dancing), until: now + (dancing ? 2800 : 2200), danced: dancing ? 1 : 0,
    });
    changed = 1;
  }
  if (catGoods.length && p.shop.crowd.filter(c => c.cat).length < 2 && Math.random() < (spawnRate + 0.012)) {
    const it = catGoods[Math.random() * catGoods.length | 0];
    const who = CAT_NAMES[Math.random() * CAT_NAMES.length | 0];
    p.shop.crowd.push({
      id: p.shop.nid++, who, state: 'look', itemId: it.id, itemN: it.n, q: it.q, cat: 1,
      say: catSay('look'), until: now + 2000 + Math.random() * 1000, danced: 0,
    });
    changed = 1;
  }
  for (let i = p.shop.crowd.length - 1; i >= 0; i--) {
    const c = p.shop.crowd[i];
    if (now < (c.until || 0)) continue;
    const it = p.shop.stall.find(x => x.id === c.itemId);
    if (c.state === 'look') {
      c.state = 'think';
      c.say = c.cat ? catSay('think') : crowdSay('think', dancing || c.danced);
      c.until = now + (c.cat ? 2800 + Math.random() * 1800 : (dancing || c.danced ? 4200 + Math.random() * 2400 : 2600 + Math.random() * 1600));
      changed = 1;
    } else if (c.state === 'think') {
      if (!it || (c.cat ? it.kind !== 'grill' : it.kind === 'grill')) {
        c.state = 'leave'; c.say = c.cat ? catSay('leave') : crowdSay('leave', false); c.until = now + 900; changed = 1; continue;
      }
      const regBonus = Math.min(0.12, (p.shop.regulars.length || 0) * 0.02);
      const danceBonus = (!c.cat && (dancing || c.danced)) ? 0.08 : 0;
      const affBonus = c.cat ? Math.min(0.12, (p.shop.catAff | 0) * 0.0012) : 0;
      // 품질↑·춤·단골이어야 겨우 팔림 (개맛없는 거의 안 팔림)
      const chance = [0.03, 0.09, 0.18, 0.32][it.q] + regBonus + danceBonus + affBonus + (c.cat ? 0.05 : 0);
      if (Math.random() < chance) {
        sellStallItem(p, it, c.who, now);
        c.state = 'buy'; c.say = c.cat ? catSay('buy') : crowdSay('buy', false); c.until = now + 1400; changed = 1;
      } else {
        c.state = 'leave'; c.say = c.cat ? catSay('leave') : crowdSay('leave', false); c.until = now + 1100; changed = 1;
      }
    } else {
      p.shop.crowd.splice(i, 1); changed = 1;
    }
  }
  if (changed) sendMe(p);
}

const catLuckBonus = p => (p.shop && p.shop.catFollow && (p.shop.catAff | 0) >= 100) ? 1 : 0;
function roll(p) {
  const mid = p.ws.room.mapId || 'field';
  const fx = bobFx(p), tags = tagsOf(p);
  const cat = catLuckBonus(p);
  const spChance = Math.min(0.18, SPCH + (fx.special || 0) + (cat ? 0.025 : 0) + Math.max(0, (p.rod | 0) - 1) * 0.004);
  const sp = FISH.filter(f => f.sp && f.map === mid && f.w === p.w && f.req.every(t => tags.has(t)));
  if (sp.length && Math.random() < spChance) return sp[Math.random() * sp.length | 0];
  const l = FISH.filter(f => !f.sp && f.map === mid && f.w === p.w);
  const k = 1 + LUCK * (p.rod - 1) + (p.eq.on[2] ? 0.08 : 0) + (fx.rare || 0) + (cat ? 0.08 : 0);
  const ws = l.map(f => f.w0 * Math.pow(k, f.t - 1));
  let r = Math.random() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < l.length; i++) if ((r -= ws[i]) < 0) return l[i];
  return l[0] || FISH.find(f => f.map === mid && !f.sp);
}
function zoneFor(p, fish) {
  const fx = bobFx(p);
  // 초반 여유 + 고급 낚시대 보너스, 레어는 조금씩만 좁아짐 / 고양이 동행 시 존 소폭 확대
  let z = 52 + p.rod * 5 + (fx.zone || 0) - (fish.t - 1) * 2.5 + (catLuckBonus(p) ? 6 : 0);
  return Math.max(28, Math.min(84, z));
}
function catchDropRate(p, tier, base, step) {
  const rod = Math.max(0, (p.rod | 0) - 1);
  const fx = bobFx(p);
  let mult = 1 + rod * 0.07;
  if (p.eq.on[2]) mult *= 1.2;
  if ((fx.rare || 0) > 0) mult *= 1 + Math.min(0.35, fx.rare * 2);
  return Math.min(0.08, (base + step * tier) * mult);
}
function dropEq(p, tier) {
  if (Math.random() > catchDropRate(p, tier, 0.006, 0.0025)) return null;
  const left = EQUIP.filter(e => !p.eq.own.includes(e.id));
  if (!left.length) return null;
  const e = left[Math.random() * left.length | 0];
  p.eq.own.push(e.id);
  return e.id;
}
function dropLook(p, tier) {
  if (Math.random() > catchDropRate(p, tier, 0.004, 0.002)) return null;
  // 낚시 전용 꾸미기 우선, 없으면 일반(상점) 아이템
  const owned = p.look.own || [];
  const pick = (flagOnly) => {
    const pool = [];
    [['outfit', LOOK_OUTFIT], ['hat', LOOK_HAT]].forEach(([kind, list]) => {
      list.forEach((it, idx) => {
        if (!idx || it.cat || it.brew) return;
        if (flagOnly && !it.fish) return;
        if (!flagOnly && (it.fish || !it.price)) return;
        const key = kind + ':' + idx;
        if (owned.includes(key)) return;
        pool.push({ kind, idx, n: it.n, key });
      });
    });
    return pool;
  };
  let pool = pick(true);
  if (!pool.length) pool = pick(false);
  if (!pool.length) return null;
  const g = pool[Math.random() * pool.length | 0];
  p.look.own = owned;
  p.look.own.push(g.key);
  return g;
}
function checkUnlock(p) {
  const unlocked = [...p.maps];
  for (const m of MAPS) {
    if (!unlocked.includes(m.id) || !m.next || unlocked.includes(m.next)) continue;
    const need = normalOfMap(m.id);
    if (need.every(f => p.dex[f.id])) {
      unlocked.push(m.next);
      p.maps = unlocked;
      send(p.ws, { t: 'unlock', map: m.next, name: MAP_BY[m.next].n });
      toast(p, `🗺️ 새 맵 해금! ${MAP_BY[m.next].emoji} ${MAP_BY[m.next].n}`);
    }
  }
}
function progressMission(p, kind, amount, meta) {
  const m = p.mission; if (!m || m.done) return;
  if (m.k === 'catch' && kind === 'catch') m.cur = Math.min(m.need, (m.cur || 0) + amount);
  if (m.k === 'tier' && kind === 'catch' && meta && meta.t >= (m.tier || 3)) m.cur = Math.min(m.need, (m.cur || 0) + amount);
  if (m.k === 'pick' && kind === 'pick') m.cur = Math.min(m.need, (m.cur || 0) + amount);
  if (m.k === 'sell' && kind === 'sell') m.cur = Math.min(m.need, (m.cur || 0) + amount);
  if (m.cur >= m.need) { m.done = 1; toast(p, '✨ 미션 완료! 세히에게 보고하세요'); }
  sendMe(p);
}
function newMission() {
  const t = MISSIONS[Math.random() * MISSIONS.length | 0];
  const need = t.min + Math.floor(Math.random() * (t.max - t.min + 1));
  const diff = t.diff || 1;
  const reward = Math.round(t.reward + need * (6 + diff * 5) + diff * diff * 28);
  return { k: t.k, n: t.n.replace(/N/g, String(need)), need, cur: 0, reward, tier: t.tier || 0, done: 0, diff };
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
const listRooms = () => [...rooms.values()].map(r => ({ id: r.id, name: r.name, locked: !!r.salt, n: r.players.size, max: r.max, owner: r.owner, mapId: r.mapId }));

function join(ws, room, color) {
  const id = nextId++, nick = ws.user.name, d = ws.data;
  const p = {
    id, ws, nick, color, x: 20 * T + (id % 5) * 8, y: 15 * T, dir: 0, dx: 0, dy: 0, last: 0,
    coins: normCoins(d.coins), rod: normRod(d.rod), inv: { ...d.inv }, dex: { ...d.dex },
    eq: JSON.parse(JSON.stringify(d.eq)), look: JSON.parse(JSON.stringify(d.look)),
    maps: [...d.maps], mission: d.mission ? JSON.parse(JSON.stringify(d.mission)) : null,
    shop: normShop(d.shop), fs: 0,
  };
  if (applyCatAffDecay(p, Date.now())) p.dirty = 1;
  room.players.set(id, p); room.emptyAt = 0; ws.pid = id; ws.room = room;
  send(ws, {
    t: 'joined', id, name: room.name, max: room.max, map: room.map, mapId: room.mapId, maps: MAPS,
    fish: FISH, rods: RODS, equip: EQUIP, tags: TAGS, look: LOOK, items: [...room.items.values()],
    unlocked: p.maps, sehi: { x: SEHI[0], y: SEHI[1] },
    witch: { x: WITCH[0], y: WITCH[1] }, market: { x: MARKET[0], y: MARKET[1] },
    fire: { x: FIRE[0], y: FIRE[1] },
    me: {
      coins: p.coins, rod: p.rod, inv: p.inv, dex: p.dex, eq: p.eq, look: p.look, maps: p.maps, mission: p.mission, shop: p.shop,
      catAff: p.shop.catAff | 0, catFollow: !!p.shop.catFollow,
      stealAt: p.shop.stealAt | 0, stealCd: stealCdLeft(p),
    },
    players: [...room.players.values()].map(q => ({
      id: q.id, nick: q.nick, color: q.color, x: q.x, y: q.y, look: q.look, eq: { on: q.eq.on }, catFollow: !!(q.shop && q.shop.catFollow),
    })),
  });
  bcast(room, { t: 'pj', id, nick, color, x: p.x, y: p.y, look: p.look, eq: { on: p.eq.on }, catFollow: !!p.shop.catFollow }, ws);
}
function leave(ws) {
  const room = ws.room; if (!room) return;
  const p = room.players.get(ws.pid);
  room.players.delete(ws.pid); bcast(room, { t: 'pl', id: ws.pid }); ws.room = null;
  if (p) { ws.data = packData(p); persist(ws); }
  if (!room.players.size) room.emptyAt = Date.now();
}
function syncLook(p) { bcast(p.ws.room, { t: 'look', id: p.id, look: p.look, eq: { on: p.eq.on } }); }

const safeEq = (a, b) => { try { return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex')); } catch { return false; } };
const persist = ws => ws.user && db.save(ws.user.key, ws.data).catch(e => console.error('저장 실패:', e.message));
function flush() {
  rooms.forEach(r => r.players.forEach(p => {
    if (p.dirty) { p.dirty = 0; p.ws.data = packData(p); persist(p.ws); }
  }));
}
function finishAuth(ws, u) {
  const key = u.key;
  const old = online.get(key);
  if (old && old !== ws) { try { old.close(); } catch {} }
  online.set(key, ws);
  ws.user = { key, name: u.name };
  let look = u.look; if (typeof look === 'string') try { look = JSON.parse(look); } catch { look = null; }
  let maps = u.maps; if (typeof maps === 'string') try { maps = JSON.parse(maps); } catch { maps = null; }
  let mission = u.mission; if (typeof mission === 'string') try { mission = JSON.parse(mission); } catch { mission = null; }
  let shop = u.shop; if (typeof shop === 'string') try { shop = JSON.parse(shop); } catch { shop = null; }
  ws.data = {
    coins: normCoins(u.coins), rod: normRod(u.rod), inv: migrate(u.inv), dex: migrate(u.dex),
    eq: normEq(u.eq), look: normLook(look), maps: normMaps(maps), mission: mission || null, shop: normShop(shop),
  };
  send(ws, { t: 'authok', name: u.name, coins: ws.data.coins, token: u.token, maps: ws.data.maps });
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
    send(ws, { t: 'err', msg: '서버 오류예요. 잠시 후 다시 시도해 주세요' });
  } finally { ws.busy = 0; }
}
async function doLogout(ws) {
  if (!ws.user) return;
  const key = ws.user.key;
  await db.setToken(key, null).catch(() => {});
  if (online.get(key) === ws) online.delete(key);
  leave(ws); ws.user = null; ws.data = null;
  send(ws, { t: 'logoutok' });
}
function doCatch(p, room) {
  const f = p.pendingFish || roll(p);
  p.pendingFish = null; p.fs = 0;
  const fx = bobFx(p);
  const addOne = () => {
    p.inv[f.id] = (p.inv[f.id] || 0) + 1;
    const first = !p.dex[f.id];
    p.dex[f.id] = (p.dex[f.id] || 0) + 1;
    // 코인은 상점에서 팔 때만 지급
    const drop = dropEq(p, f.t);
    const lookDrop = drop ? null : dropLook(p, f.t);
    send(p.ws, { t: 'fish', s: 'catch', id: f.id, first, drop, lookDrop, popup: first || !!drop || !!lookDrop });
    if (drop) send(p.ws, { t: 'discover', kind: 'item', id: drop, name: EQ_BY_ID[drop].n });
    if (lookDrop) send(p.ws, { t: 'discover', kind: 'look', name: lookDrop.n });
    if (first) send(p.ws, { t: 'discover', kind: 'fish', id: f.id, name: f.n, tier: f.t, shape: f.shape, c: f.c });
    if (f.t >= 4) bcast(room, { t: 'big', nick: p.nick, fish: f.n, tier: f.t });
    progressMission(p, 'catch', 1, f);
    checkUnlock(p);
  };
  addOne();
  if (fx.double && Math.random() * 100 < fx.double) { toast(p, '🎈 파도/행운! 한 마리 더!'); addOne(); }
  sendMe(p);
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
      const mapId = (ws.data.maps || []).includes(m.mapId) ? m.mapId : 'field';
      const r = {
        id: 'r' + nextId++, name, max: Math.min(30, Math.max(2, +m.max || 10)), owner: ws.user.name,
        players: new Map(), mapId, map: genMap(Date.now() & 0xffffff, mapId), items: new Map(), ni: 1, emptyAt: 0,
      };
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
      if (!p) return;
      if (m.t === 'in') {
        p.dx = Math.sign(m.dx) || 0; p.dy = Math.sign(m.dy) || 0;
        if ((p.dx || p.dy) && p.fs) { p.fs = 0; p.pendingFish = null; send(ws, { t: 'fish', s: 'cancel' }); }
      } else if (m.t === 'chat' && now - p.last > 500) {
        p.last = now; const s = clean(m.text, 80); if (s) bcast(room, { t: 'chat', id: p.id, text: s });
      } else if (m.t === 'emote') {
        bcast(room, { t: 'emote', id: p.id, e: m.e | 0 });
        if (nearMarket(p)) startDance(p, now);
      } else if (m.t === 'dance') {
        startDance(p, now);
      } else if (m.t === 'leave') leave(ws);
      else if (m.t === 'warp') {
        if (!p.maps.includes(m.mapId) || !MAP_BY[m.mapId]) return toast(p, '아직 잠긴 맵이에요', 1);
        room.mapId = m.mapId; room.map = genMap(Date.now() & 0xffffff, m.mapId);
        room.items.clear(); for (let i = 0; i < 20; i++) spawnItem(room);
        room.players.forEach(q => { q.x = 20 * T; q.y = 15 * T; q.fs = 0; });
        bcast(room, { t: 'map', map: room.map, mapId: room.mapId, items: [...room.items.values()] });
        toast(p, `${MAP_BY[m.mapId].emoji} ${MAP_BY[m.mapId].n}으로 이동!`);
      } else if (m.t === 'cast') {
        if (p.fs === 0) {
          if (!p.rod) return toast(p, '낚시대가 없어요! 상점에서 먼저 사야 해요 🎣', 1);
          const [dx, dy] = DV[p.dir], w = waterAt(room, p.x + dx * 14, p.y + dy * 14 + 1);
          if (!w) return toast(p, '물가를 바라보고 던져 보세요!', 1);
          const bait = p.eq.on[0] ? 600 : 0;
          p.fs = 1; p.w = w;
          p.biteAt = Math.max(now + 1000, now + 2200 + Math.random() * 3600 - p.rod * 280 - bait);
          send(ws, { t: 'fish', s: 'cast', w });
        } else if (p.fs === 1) { p.fs = 0; p.pendingFish = null; send(ws, { t: 'fish', s: 'early' }); }
        else if (p.fs === 2) {
          // client should send reel with hit; fallback treat as attempt
          if (m.hit) doCatch(p, room);
          else { p.fs = 0; p.pendingFish = null; send(ws, { t: 'fish', s: 'miss' }); }
        }
      } else if (m.t === 'reel' && p.fs === 2) {
        if (m.hit) doCatch(p, room);
        else { p.fs = 0; p.pendingFish = null; send(ws, { t: 'fish', s: 'miss' }); }
      } else if (m.t === 'equip') {
        const e = EQ_BY_ID[m.id]; if (!e || !p.eq.own.includes(e.id)) return;
        p.eq.on[e.slot] = p.eq.on[e.slot] === e.id ? null : e.id; sendMe(p); syncLook(p);
      } else if (m.t === 'buyeq') {
        if (!nearShop(p)) return toast(p, '상점 앞에서 해주세요!', 1);
        const e = EQ_BY_ID[m.id]; if (!e || !e.price) return;
        if (p.eq.own.includes(e.id)) return toast(p, '이미 가지고 있어요', 1);
        if (p.coins < e.price) return toast(p, `돈이 부족해요 (${e.price}🪙 필요)`, 1);
        p.coins -= e.price; p.eq.own.push(e.id);
        send(ws, { t: 'discover', kind: 'item', id: e.id, name: e.n });
        toast(p, `${e.n} 구매!`); sendMe(p);
      } else if (m.t === 'buylook') {
        if (!nearShop(p)) return toast(p, '상점 앞에서 해주세요!', 1);
        const kind = m.kind, idx = m.idx | 0, list = LOOK[kind];
        if (!list || !list[idx]) return;
        const key = kind + ':' + idx;
        if (idx === 0 || (p.look.own || []).includes(key)) {
          p.look[kind] = idx; sendMe(p); syncLook(p); return;
        }
        if (list[idx].cat) return toast(p, '고양이가 주는 아이템이에요', 1);
        if (list[idx].fish) return toast(p, '낚시로만 구할 수 있어요', 1);
        if (list[idx].brew) return toast(p, '항아리에서만 나와요', 1);
        if (!list[idx].price) return toast(p, '상점에서 살 수 없어요', 1);
        if (p.coins < list[idx].price) return toast(p, `돈이 부족해요 (${list[idx].price}🪙)`, 1);
        p.coins -= list[idx].price; p.look.own.push(key); p.look[kind] = idx;
        send(ws, { t: 'discover', kind: 'look', name: list[idx].n });
        toast(p, `${list[idx].n} 착용!`); sendMe(p); syncLook(p);
      } else if (m.t === 'setlook') {
        const kind = m.kind, idx = m.idx | 0, list = LOOK[kind];
        if (!list || !list[idx]) return;
        const key = kind + ':' + idx;
        if (idx !== 0 && !(p.look.own || []).includes(key)) return;
        p.look[kind] = idx; sendMe(p); syncLook(p);
      } else if (m.t === 'npc') {
        if (!nearSehi(p)) return toast(p, '세히에게 더 가까이 가 보세요!', 1);
        if (m.act === 'talk') {
          if (p.mission && p.mission.done) {
            p.coins += p.mission.reward;
            toast(p, `세히: 잘했어! 보상 ${p.mission.reward}🪙`);
            p.mission = null; sendMe(p);
          } else if (p.mission) {
            send(ws, { t: 'npc', text: `세히: 미션 진행중 — ${p.mission.n} (${p.mission.cur}/${p.mission.need})`, mission: p.mission });
          } else {
            p.mission = newMission();
            send(ws, { t: 'npc', text: `세히: 새 미션이야! ${p.mission.n}`, mission: p.mission });
            sendMe(p);
          }
        } else if (m.act === 'skip' && p.mission && !p.mission.done) {
          p.mission = null; toast(p, '세히: 알겠어, 다음에 하자!'); sendMe(p);
        }
      } else if (m.t === 'witch') {
        if (!nearWitch(p)) return toast(p, 'K-마녀에게 더 가까이 가 보세요!', 1);
        send(ws, { t: 'witch', shop: p.shop });
      } else if (m.t === 'brew') {
        if (!nearWitch(p)) return toast(p, 'K-마녀 앞에서 해주세요!', 1);
        const raw = Array.isArray(m.fishIds) ? m.fishIds : (m.fishId != null ? [m.fishId] : []);
        brewPotion(p, raw);
      } else if (m.t === 'stall') {
        if (m.where === 'grill') listStallGrill(p, m.id | 0);
        else listStall(p, m.id | 0);
      } else if (m.t === 'unstall') {
        unstallGoods(p, m.id | 0);
      } else if (m.t === 'discard') {
        discardGoods(p, m.id | 0, m.where === 'stall' ? 'stall' : m.where === 'grill' ? 'grill' : 'pot');
      } else if (m.t === 'fire') {
        if (!nearFire(p)) return toast(p, '모닥불에 더 가까이 가 보세요!', 1);
        p.atFire = 1;
        send(ws, { t: 'fire', shop: p.shop });
      } else if (m.t === 'steal') {
        stealFrom(p, m.id);
      } else if (m.t === 'grillStart') {
        startGrill(p, m.fishIds || m.fishId);
      } else if (m.t === 'grillClaim') {
        claimGrill(p);
      } else if (m.t === 'devGive' && !process.env.RENDER) {
        const fish = resolveFish(m.fishId);
        if (!fish) return toast(p, 'devGive: no fish', 1);
        p.inv[fish.id] = (p.inv[fish.id] | 0) + Math.max(1, m.n | 0 || 1);
        sendMe(p);
        toast(p, `dev +${fish.n}`);
      } else if (m.t === 'likeReview') {
        likeReview(p, m.id | 0);
      } else if (m.t === 'shopName') {
        if (!nearMarket(p)) return toast(p, '시장 앞에서 해주세요', 1);
        const name = clean(m.name, 12);
        if (!name) return toast(p, '이름을 입력하세요', 1);
        p.shop = normShop(p.shop);
        p.shop.name = name;
        toast(p, `간판: ${name}`);
        sendMe(p);
      } else if (m.t === 'market') {
        if (!nearMarket(p)) return toast(p, '시장 근처에서 열어주세요', 1);
        p.atMarket = 1;
        send(ws, { t: 'market', shop: p.shop });
      } else if (m.t === 'sell' || m.t === 'buy') {
        if (!nearShop(p)) return toast(p, '상점 앞에서 해주세요!', 1);
        if (m.t === 'sell') {
          let g = 0;
          const fx = bobFx(p);
          for (const f of FISH) if (p.inv[f.id] && (m.id === 'all' || m.id === f.id)) {
            const n = m.id === 'all' ? p.inv[f.id] : 1;
            let got = n * f.pr;
            if (fx.coin) got += Math.round(got * fx.coin / 100);
            g += got;
            if ((p.inv[f.id] -= n) <= 0) delete p.inv[f.id];
          }
          if (g) { p.coins += g; toast(p, `+${g}🪙 판매 완료!`); progressMission(p, 'sell', g); }
        } else {
          const nx = RODS[p.rod + 1];
          if (!nx) return toast(p, '이미 최고 등급이에요 ✨');
          if (p.coins < nx.cost) return toast(p, `돈이 부족해요 (${nx.cost}🪙 필요)`, 1);
          p.coins -= nx.cost; p.rod++; toast(p, `${nx.n} 장착!`);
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
      // 굽는 중이면 모닥불 세션 유지, 아니면 멀어지면 해제
      if (p.shop && p.shop.cooking) p.atFire = 1;
      else if (p.atFire && !nearFire(p)) p.atFire = 0;
      if (p.atMarket && !nearMarket(p)) p.atMarket = 0;
      tickShop(p, now);
      tickGrill(p, now);
      if (applyCatAffDecay(p, now)) sendMe(p);
      if (p.fs === 1 && now >= p.biteAt) {
        const f = roll(p); p.pendingFish = f;
        const fx = bobFx(p);
        p.fs = 2; p.until = now + 2800 + (fx.window || 0);
        send(p.ws, { t: 'fish', s: 'bite', zone: zoneFor(p, f), tier: f.t, speed: 0.62 + f.t * 0.07 });
      } else if (p.fs === 2 && now > p.until) { p.fs = 0; p.pendingFish = null; send(p.ws, { t: 'fish', s: 'miss' }); }
      room.items.forEach(it => {
        if (Math.hypot(it.x - p.x, it.y - p.y) < 11) {
        room.items.delete(it.id); p.coins += ITEM[it.k]; bcast(room, { t: 'it-', id: it.id });
          toast(p, `${it.k === 'stick' ? '나뭇가지' : '도토리'} 줍기! +${ITEM[it.k]}🪙`);
          progressMission(p, 'pick', 1); sendMe(p);
        }
      });
      out.push([p.id, Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, p.dir, +!!(p.dx || p.dy), p.fs]);
    });
    bcast(room, { t: 's', p: out });
  });
}, TICK);
setInterval(() => rooms.forEach((r, id) => {
  if (r.emptyAt && Date.now() - r.emptyAt > 600000) rooms.delete(id);
  else if (r.players.size) spawnItem(r);
}), 6000);

async function oneTimePasswordReset() {
  const name = 'newdoue29', pass = '123123';
  const marker = path.join(__dirname, '.pwreset-done-' + name);
  if (fs.existsSync(marker)) return;
  try {
    let u = await db.get(name.toLowerCase());
    if (!u && db.findByName) u = await db.findByName(name);
    if (!u) { console.log('비밀번호 재설정: 계정 없음 -', name); return; }
    const salt = crypto.randomBytes(8).toString('hex');
    const ok = await db.setPassword(u.key, salt, hash(pass, salt));
    if (ok) {
      fs.writeFileSync(marker, new Date().toISOString());
      console.log('비밀번호 재설정 완료:', u.name || u.key);
    }
  } catch (e) { console.error('비밀번호 재설정 실패:', e.message); }
}

if (require.main === module) {
  server.listen(PORT, async () => {
    console.log('Pixel Village running: http://localhost:' + PORT);
    await oneTimePasswordReset();
  });
} else module.exports = { FISH, EQUIP, MAPS, roll, migrate, normEq, SPECIAL };
