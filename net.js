/* Playing with a friend. Each player keeps publishing its whole state (hero, and every decision it made so far),
   so a lost message or a dropped connection repairs itself with the next one.
   Two roads: the artifact's own room when this page runs inside Claude, otherwise public MQTT relays over secure WebSocket. */
export const PROTO = 'sd-0.5-1';
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rnd = (n) => { const a = new Uint32Array(n); crypto.getRandomValues(a); return a; };
export const newCode = () => [...rnd(5)].map((x) => ABC[x % ABC.length]).join('');
export const newSeed = () => rnd(1)[0];
export const newId = () => [...rnd(3)].map((x) => x.toString(36)).join('').slice(0, 16);
const enc = new TextEncoder(), dec = new TextDecoder();

/* ------------------------------------------------ the room of a Claude artifact */
let roomP = null;
export const inClaude = () => !!(window.claude && window.claude.use);
export function getRoom() { if (!roomP) roomP = inClaude() ? window.claude.use('room').catch(() => null) : Promise.resolve(null); return roomP; }
/** Tables waiting for a second player, seen in the room. */
export async function watchTables(fn) { const room = await getRoom(); if (!room) return () => {}; return room.onPeers(({ peers }) => { fn(peers.filter((p) => !p.sameTab && p.presence.sd && p.presence.sd.seat === 0 && !p.presence.sd.w).map((p) => ({ code: String(p.presence.sd.c).slice(0, 5), name: String(p.presence.sd.n).slice(0, 20) })), peers.filter((p) => p.kind === 'viewer').length); }, () => fn([], 1)); }
function roomLink(room, code, id, hear, status) {
  const offs = [room.onPeers(({ peers }) => { for (const p of peers) { const m = p.presence.sd; if (!p.sameTab && m && m.c === code && m.id !== id) hear(m); } }, () => status('off')), room.onConnection((ok) => status(ok ? 'on' : 'wait'), () => status('off'))];
  return { kind: 'room', has: (x) => room.peers().some((p) => p.presence.sd && p.presence.sd.id === x), set: (m) => room.presence({ sd: m }).catch(() => {}), close: () => { offs.forEach((f) => f()); room.presence({ sd: null }).catch(() => {}); } };
}

/* ------------------------------------------------ public relays: a very small MQTT 3.1.1 client */
const BROKERS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://mqtt.eclipseprojects.io/mqtt'], ROOT = 'sunstone-duel-v1';
const str = (s) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
export function packet(type, body) { const h = [type]; let n = body.length; do { let b = n % 128; n = Math.floor(n / 128); if (n) b |= 128; h.push(b); } while (n); const o = new Uint8Array(h.length + body.length); o.set(h); o.set(body, h.length); return o; }
export const pConnect = (id) => packet(0x10, [...str('MQTT'), 4, 2, 0, 30, ...str(id)]);
export const pSub = (t) => packet(0x82, [0, 1, ...str(t), 0]);
export const pPub = (t, m) => packet(0x30, [...str(t), ...enc.encode(m)]);
export function reader(on) { let buf = new Uint8Array(0); return (chunk) => { const a = new Uint8Array(buf.length + chunk.length); a.set(buf); a.set(chunk, buf.length); let i = 0; for (;;) { if (a.length - i < 2) break; let len = 0, mul = 1, j = i + 1, ok = false; for (let k = 0; k < 4 && j < a.length; k++) { const b = a[j++]; len += (b & 127) * mul; mul *= 128; if (!(b & 128)) { ok = true; break; } } if (!ok || a.length - j < len) break; on(a[i] >> 4, a[i] & 15, a.slice(j, j + len)); i = j + len; } buf = a.slice(i); }; }
export function readPub(fl, b) { const n = (b[0] << 8) | b[1]; return [dec.decode(b.slice(2, 2 + n)), dec.decode(b.slice(2 + n + ((fl >> 1) & 3 ? 2 : 0)))]; }
function relayLink(code, id, hear, status, urls = BROKERS) {
  let dead = false, last = null; const live = new Set(), base = `${ROOT}/${code}/`; const tell = () => status(live.size ? 'on' : 'wait');
  const got = (s) => { if (s.length > 6000) return; try { const m = JSON.parse(s); if (m && m.c === code && m.id !== id) hear(m); } catch { /* not ours */ } };
  const open = (url, back = 1500) => {
    if (dead) return; let ws, ping, up = false; try { ws = new WebSocket(url, 'mqtt'); } catch { return; } ws.binaryType = 'arraybuffer'; const late = setTimeout(() => { if (!up) ws.close(); }, 8000);
    const read = reader((t, fl, b) => { if (t === 2) { if (b[1]) return ws.close(); ws.send(pSub(base + '+')); } else if (t === 9) { up = true; clearTimeout(late); live.add(ws); tell(); if (last) ws.send(pPub(base + id, last)); } else if (t === 3) { const [tp, m] = readPub(fl, b); if (tp !== base + id) got(m); } });
    ws.onopen = () => { ws.send(pConnect('sd' + newId())); ping = setInterval(() => { if (ws.readyState === 1) ws.send(new Uint8Array([0xc0, 0])); }, 20000); }; ws.onmessage = (e) => read(new Uint8Array(e.data)); ws.onclose = () => { clearInterval(ping); clearTimeout(late); live.delete(ws); tell(); if (!dead) setTimeout(() => open(url, Math.min(back * 1.7, 20000)), back); };
  };
  urls.forEach((u) => open(u)); const send = () => { if (last) for (const ws of live) if (ws.readyState === 1) ws.send(pPub(base + id, last)); }; const beat = setInterval(send, 3000);
  return { kind: 'relay', set: (m) => { last = JSON.stringify(m); send(); }, close: () => { dead = true; clearInterval(beat); for (const ws of live) ws.close(); } };
}
/** Two tabs of the same browser. */
function tabLink(code, id, hear, status) { const bc = new BroadcastChannel('sunstone-duel-' + code); let last = null; bc.onmessage = (e) => { const m = e.data; if (m && m.c === code && m.id !== id) hear(m); }; const t = setInterval(() => last && bc.postMessage(last), 1000); setTimeout(() => status('on'), 50); return { kind: 'tab', set: (m) => { last = JSON.parse(JSON.stringify(m)); bc.postMessage(last); }, close: () => { clearInterval(t); bc.close(); } }; }

export async function openLink(code, id, hear, status) {
  const only = new URLSearchParams(location.search).get('net'); if (only === 'tab') return tabLink(code, id, hear, status);
  const room = await getRoom(); if (room) return roomLink(room, code, id, hear, status);
  const a = relayLink(code, id, hear, status, only && only.startsWith('ws') ? [only] : BROKERS), b = 'BroadcastChannel' in window ? tabLink(code, id, hear, () => {}) : null;
  return { kind: 'relay', set: (m) => { a.set(m); b && b.set(m); }, close: () => { a.close(); b && b.close(); } };
}
