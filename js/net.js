// 房間連線：每個房號接到遊戲伺服器上的一個房間（server/）。戰況由伺服器計算
const HOST = 'wss://strait72.9taiwan.com', DEV = 'ws://localhost:8787';
export class Net {
  // on(訊息)；state('on' | 'off') 連上與斷線
  constructor(room, id, on, state) { this.room = room; this.id = id; this.on = on; this.state = state; this.try = 0; this.open(); this.hb = setInterval(() => { if (!this.ok || document.hidden) return; if (Date.now() - this.at > 13e3) return this.redo(); this.send('pg'); }, 4000); this.vis = () => { if (document.hidden) return; this.at = Date.now() - 9e3; if (this.ok) this.send('pg'); else this.open(); }; document.addEventListener('visibilitychange', this.vis); }
  open() {
    if (this.dead) return; clearTimeout(this.tm); const w = this.ws; if (w && w.readyState < 2) { if (w.readyState === 1) return; w.onclose = null; w.close(); } this.ok = false; let s; try { s = new WebSocket(`${window.__ws || (location.hostname === 'localhost' ? DEV : HOST)}/r/${this.room}?id=${this.id}`); } catch { this.state('off'); return this.again(); } this.ws = s;
    s.onopen = () => { this.ok = true; this.try = 0; this.at = Date.now(); this.state('on'); };
    s.onmessage = e => { this.at = Date.now(); let m; try { m = JSON.parse(e.data); } catch { return; } if (m && typeof m === 'object') this.on(m); };
    s.onclose = e => { this.ok = false; if (this.dead) return; this.state('off'); if (e.code === 4000) return this.on({ k: 'dup' }); this.again(); };
  }
  // 太久沒收到東西：丟掉舊連線重來
  redo() { const w = this.ws; w.onclose = w.onmessage = null; w.close(); this.ws = null; this.state('off'); this.open(); }
  again() { clearTimeout(this.tm); this.tm = setTimeout(() => this.open(), Math.min(6e3, 500 * 2 ** this.try++)); }
  send(k, d) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ ...d, k })); }
  close() { this.dead = 1; clearInterval(this.hb); clearTimeout(this.tm); document.removeEventListener('visibilitychange', this.vis); this.ws?.close(); }
}
