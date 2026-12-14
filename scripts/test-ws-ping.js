const WebSocket = require('ws');
const name = 'ping' + Date.now().toString(36).slice(-4);
const ws = new WebSocket('ws://127.0.0.1:3000');
ws.on('open', () => {
  console.log('open');
  ws.send(JSON.stringify({ t: 'auth', mode: 'register', name, password: 'test1234' }));
});
ws.on('message', (raw) => {
  console.log('msg', String(raw).slice(0, 200));
  process.exit(0);
});
ws.on('error', (e) => { console.error('err', e.message); process.exit(1); });
ws.on('close', () => { console.log('close'); process.exit(1); });
setTimeout(() => { console.error('timeout'); process.exit(1); }, 8000);
