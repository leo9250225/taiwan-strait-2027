// 房間連線：同一個房號的人互相轉傳訊息（Supabase Realtime 廣播，協定 1.0.0）。沒有資料庫、沒有帳號
// KEY 是可公開的用戶端金鑰
const HOST = 'qyywkszceftrkoqeszcr.supabase.co', KEY = 'sb_publishable_xu1hh7pNZpdautkiWnQojw_oJzgYDCN';
export class Net {
  // on(訊息)；state('on' | 'off') 連上與斷線
  constructor(room, id, on, state) { this.topic = `realtime:fs72-${room}`; this.id = id; this.on = on; this.state = state; this.n = 0; this.try = 0; this.open(); this.hb = setInterval(() => this.raw('phoenix', 'heartbeat', {}), 25e3); this.vis = () => { if (!document.hidden && !this.ok) this.open(); }; document.addEventListener('visibilitychange', this.vis); }
  open() {
    if (this.dead) return; clearTimeout(this.tm); const w = this.ws; if (w && w.readyState < 2) { if (w.readyState === 1) return; w.onclose = null; w.close(); } this.ok = false; let s; try { s = new WebSocket(`${window.__ws || `wss://${HOST}/realtime/v1/websocket`}?apikey=${KEY}&vsn=1.0.0`); } catch { this.state('off'); return this.again(); } this.ws = s;
    s.onopen = () => { this.jr = String(++this.n); this.raw(this.topic, 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, private: false } }, this.jr); };
    s.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.topic !== this.topic) return; if (m.event === 'phx_reply' && m.ref === this.jr) { if (m.payload?.status === 'ok') { this.ok = true; this.try = 0; this.state('on'); } else s.close(); } else if (m.event === 'broadcast') { const p = m.payload?.payload; if (p && typeof p === 'object' && typeof p.f === 'string' && p.f !== this.id && p.f.length < 20) this.on(p); } else if (m.event === 'phx_error' || m.event === 'phx_close') s.close(); };
    s.onclose = () => { this.ok = false; if (!this.dead) { this.state('off'); this.again(); } };
  }
  again() { clearTimeout(this.tm); this.tm = setTimeout(() => this.open(), Math.min(6e3, 500 * 2 ** this.try++)); }
  raw(topic, event, payload, ref = String(++this.n)) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ topic, event, payload, ref, join_ref: topic === 'phoenix' ? null : this.jr })); }
  send(k, d) { if (this.ok) this.raw(this.topic, 'broadcast', { type: 'broadcast', event: 'm', payload: { ...d, k, f: this.id } }); }
  close() { this.dead = 1; clearInterval(this.hb); clearTimeout(this.tm); document.removeEventListener('visibilitychange', this.vis); this.ws?.close(); }
}
