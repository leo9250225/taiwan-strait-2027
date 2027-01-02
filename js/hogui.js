// 刺蝟戰略的浮窗：從畫面下方滑出，時間停住，由玩家決定用飛彈、飛機、船艦還是保留戰力
import { ARMS, QN, EVN, CLUES, UN } from './hog.js';
import { cut, loading } from './media.js';
import { KIT, hullOf, AASim } from './aa-sim.js';
import { dock, versus, cards, k2 } from './dock.js';
import { pill } from './guide.js';
import { lvs } from './lever.js';
import { AID, ARRIVE, TAIP } from './aid.js';
import { RED, PORTS } from './redars.js';
import { lvN } from './scale.js';
import { reach } from './reach.js';
import { svg } from './icons.js';
const $ = i => document.getElementById(i), TAB = { msl: '飛彈', uav: '無人機', jet: '飛機', sea: '船艦', mob: '機動載具', tank: '裝甲部隊', hold: '保留戰力' };
const tone = c => c >= 55 ? '#6fd0ff' : c >= 30 ? '#ffc65a' : '#ff6a4d', un = w => ARMS[w].src === 'veh' ? '輛' : ARMS[w].uav ? w === 'kq' ? '艘' : '架' : '枚', PARK = [121.01, 24.78];
const OFFIM = { msl: 'img/u_tk3.webp', mob: 'img/u_himars.webp', tank: 'img/u_m1a2t.webp', jet: 'img/j_f16v.webp', sea: 'img/u_tuo.webp', uav: 'img/u_mq9b.webp' };
const WHY = { bm: { jet: '戰機攔不到彈道飛彈', sea: '艦上飛彈攔不到彈道飛彈', uav: '追不上彈道飛彈', mob: '火箭攔不到彈道飛彈', tank: '打不到空中目標' }, fleet: { tank: '敵人還在海上' }, drone: { uav: '不能攔截無人機', tank: '交給防空部隊' }, air: { uav: '打不到戰機', mob: '射不到高空戰機', tank: '打不到空中目標' }, shore: { msl: '反艦、防空飛彈打不了戰車', sea: '軍艦不能靠近灘頭' } };
// 選項卡怎麼分類
const CLS = k => { const W = ARMS[k]; return W.src === 'unit' ? 'sea' : W.src === 'veh' ? 'tank' : W.uav ? 'uav' : W.mob ? 'mob' : 'msl'; }, NAME = { msl: '發射飛彈', mob: '機動載具', tank: '戰車出動', jet: '飛機出擊', sea: '船艦開火', uav: '派無人機', hold: '保留戰力' };
const COAST = { n: [121.02, 25.07], c: [120.4, 24.1], s: [120.1, 23.0] }, short = k => ARMS[k].n.replace(/ 戰車|CM-34 /, '');
const SHORE = { n: [121.5, 25.1], c: [120.42, 23.9], s: [120.3, 22.72] }, img = (s, a = '') => `<img src="${s}" alt="${a}" draggable="false">`;
// 戰術帶動美軍：一句話
const USN = { shield: '台灣之盾：桃園機場守住，美軍戰機較肯來', porcupine: '刺蝟反擊：每擊沉一艘登陸艦，美軍早到 1 小時', resilience: '韌性動員：每談成一項支援，美軍早到 2 小時' };
export const HogUI = {
  /* ---------- 開關 ---------- */
  raise(t) { this.hs = { t, tab: '', w: '', q: 1, note: '', pick: new Set() }; this.lower = 0; this.hs.note = (t?.usn ? `美國潛艦先擊沉 ${t.usn} 艘。` : '') + (t?.tpn ? '太平島提早通報，少來 1 艘。' : ''); this.tip(''); this.ui(); this.size(); this.glide(this.hlook(t, this.wide ? 1.3 : 1.45)); this.o.snd.tone(300, .3, .12); },
  nextEvent() { this.rep = null; this.raise(this.war.s.ev); },
  evAt(t) { if (t.k === 'bm') return t.chip ? PARK : this.spot(t.base); const q = this.Z[t.z]; return t.k === 'shore' ? COAST[q.sam] : [q.x, q.y]; },
  hlook(t, k) { const [x, y] = this.evAt(t), L = this.look({ x, y }, k); L.cx = x; L.cy = y - this.H * (this.wide ? .17 : .27) / L.S; return L; },
  /* ---------- 內容 ---------- */
  sheet() {
    const e = $('hg'), s = this.war?.s, m = !this.C.hog && !(this.C.atk && this.ars) || this.mv || !s || s.over ? '' : this.ars ? 'ars' : (s.phase === 'battle' && this.war.open() || s.phase === 'event') && this.hs ? 'war' : ''; if (m === 'war') { const t = this.war.open() || s.ev; if (this.hs.t !== t) $('cmd').classList.remove('hgm'), this.hs = { t, tab: '', w: '', q: 1, note: '', pick: new Set() }; }
    $('cmd').dataset.hg = m; if (!m) { e.classList.remove('up'); e.hidden = true; return; } const y = e.dataset.m === m ? e.scrollTop : 0, r = e.querySelector('.hcs')?.scrollLeft || 0; const nw = m === 'ars' && e.dataset.m !== m; e.dataset.m = m; e.innerHTML = m === 'ars' ? this.arsUI() : this.warUI(); if (nw) { e.classList.remove('door'); void e.offsetWidth; e.classList.add('door'); clearTimeout(this.dt); this.dt = setTimeout(() => e.classList.remove('door'), 1300); } e.scrollTop = y; const q = e.querySelector('.hcs'); if (q) q.scrollLeft = r; e.hidden = false; void e.offsetWidth; e.classList.toggle('up', !this.lower);
  },
  arsTabs() { const t = (k, n) => `<button data-a="${k}" aria-pressed="${this.ars === k}">${svg({ ars: 'msl', aid: 'aid', rsk: 'zoom' }[k] || 'msl')}${n}</button>`; return `<div class="atab">${t('ars', '彈藥庫')}${t('aid', '盟軍支援')}${this.war.redSee ? t('rsk', '紅軍彈藥') : this.war.opKeys.includes('rec') ? t('rsk', '紅軍情報') : ''}<button class="btn ax" data-a="${this.ars}" data-v="x" aria-label="關閉">✕</button></div>`; },
  arsUI() {
    if (this.C.atk) return this.atkArs();
    if (this.ars === 'tp') return this.tpUI(); if (this.ars === 'aid') return this.arsTabs() + this.aidUI(); if (this.ars === 'rsk') return this.arsTabs() + (this.war.redSee ? this.redUI() : this.intelRed());
    const s = this.war.s, plan = s.phase === 'plan', row = (k, n, v, cap, re, im, us) => `<li data-k="${k}">${img(im)}<b>${n}</b><span><i class="nv">${v}</i> / ${cap}</span><div class="bar" style="--c:${v < cap * .3 ? '#ff6a4d' : v < cap * .6 ? '#ffc65a' : '#6fd0ff'}"><i style="width:${Math.min(100, v / cap * 100)}%"></i></div>${us ? '' : `<button class="btn" data-a="refill" data-v="${k}" ${s.supply < 1 || v >= cap || !plan ? 'disabled' : ''}>補 ${re}</button>`}</li>`;
    const L = Object.entries(ARMS).filter(([, w]) => w.src === 'ar' || w.src === 'veh'), rows = us => L.filter(([, w]) => !!w.us === us).map(([k, w]) => row(k, w.n + (w.note === '想定' ? '<small style="display:inline">想定</small>' : ''), s.ar[k], w.cap, w.re, w.img, us)).join('');
    return `${this.arsTabs()}<div class="ht"><h3>台灣自製</h3><p>補給剩 <b>${s.supply}</b>，${plan ? '每次用 1' : '交戰後才能補'}</p></div><ul class="ars">${Object.entries(this.C.sams).map(([k, q]) => row(k, q[0], s.sam[k], 25, 5, ARMS.tk3.img)).join('')}${rows(false)}</ul><div class="ht"><h3>美國製造</h3><p>用完只能靠盟軍運來</p><button class="btn ask" data-a="aid">請求空運</button></div><ul class="ars">${rows(true)}</ul>`;
  },
  // 台灣看到的：偵察過的那一回合才有，只有字樣沒有數字
  intelRed() {
    const w = this.war, L = w.redIntel(), P = Object.keys(PORTS).filter(k => w.s.rp?.[k]).map(k => PORTS[k][0]), W = { full: '充足', low: '不足', out: '用盡' };
    return `${pill(L ? '偵察回報，<b>只到這回合結束</b>' : '這回合選了<b>偵察</b>才看得到')}${P.length ? `<p class="okd">紅軍占住：${P.join('、')}。擋下渡輪就能奪回</p>` : ''}${L ? `<ul class="ars rsk rin">${L.map(q => `<li class="${q.st}">${img(q.img)}<b>${q.n}</b><em>${W[q.st]}</em></li>`).join('')}</ul>` : ''}`;
  },
  // 紅軍玩家才看得到：打掉一個少一個，右邊寫每回合補多少
  redUI() {
    const w = this.war, r = w.s.rs, P = Object.keys(PORTS).filter(k => w.s.rp[k]).map(k => PORTS[k][0]);
    return `${pill(!w.redLift ? '紅軍<b>已經沒有船能登陸</b>，最後的登陸戰更好守' : w.redFerry ? `登陸艦沉光，改用<b>渡輪搶${P[0] || '灘'}</b>` : `登陸艦再沉 <b>${r.s071}</b> 艘就沒了`)}${P.length ? `<p class="okd">紅軍占住：${P.join('、')}。擋下渡輪就能奪回</p>` : ''}<ul class="ars rsk">${Object.entries(RED).map(([k, q]) => { const c = w.redCap(k), v = r[k]; return `<li class="${v ? '' : 'nil'}">${img(q.img)}<b>${q.n}</b><span><i class="nv">${v}</i> / ${c} ${q.u}</span><div class="bar" style="--c:#ff6a4d"><i style="width:${v / c * 100}%"></i></div><em>${v ? q.d : '用完了'}<small>${q.re ? `每 6 小時 +${w.redRe(k)}` : '不能補'}</small></em></li>`; }).join('')}</ul><p class="fine">數量是遊戲設定。</p>`;
  },
  // 由易到難排成一條階梯；請求時先閃無線電，再蓋章
  aidUI() {
    const w = this.war, r = this.aidR;
    return `${pill('越上面越容易談成，<b>每回合請求一次</b>')}<ol class="arv4" aria-label="美軍到達順序">${ARRIVE.map(([k, n]) => { const on = k !== 'cv' && w.s.aid.done[k]; return `<li class="${on ? 'ok' : ''}"><b>${n}</b><span>${k === 'cv' ? `${w.s.hours} 小時後` : on ? '已到' : k === 'jets' && w.apLost() ? '不能降落' : '未到'}</span></li>`; }).join('')}</ol><p class="fine arvn">${USN[w.s.doc] || ''}</p><ul class="ars aid">${Object.entries(AID).map(([k, A], i) => { const why = w.aidWhy(k), p = w.aidOdds(k), me = r?.k === k, wait = me && !r.end, done = w.s.aid.done[k] && !A.more; return `<li data-k="${k}" class="${wait ? 'wait' : me ? r.ok ? 'yes' : 'no' : ''}${done ? ' done' : ''}${why && !me && !done ? ' off' : ''}">${img(A.img)}<b><i class="lvn">${i + 1}</i>${A.n}</b><span>${A.d}</span>${wait ? '<em class="wvs"><i></i><i></i><i></i><i></i><i></i></em><em class="st">呼叫中</em>' : me ? `<em class="st">${r.ok ? A.eta ? '同意，6 小時後到' : '同意' : '這次沒談成'}${r.soon ? `，美軍早 ${r.soon} 小時` : ''}</em>` : why ? `<em class="st">${done ? '支援中' : why}</em>` : `<button class="btn ask" data-a="aask" data-v="${k}">請求<small>成功率 ${p}%</small></button>`}</li>`; }).join('')}</ul><p class="fine">成功率是遊戲設定，會隨戰況改變。</p>`;
  },
  // 太平島：後方據點，不是戰場
  tpUI() {
    const w = this.war, why = w.tpWhy(), best = w.tpBest(), k = this.tpk || best;
    return `<div class="atab tpt"><h3>太平島</h3><button class="btn ax" data-a="tp" data-v="x" aria-label="關閉">✕</button></div>${pill('離高雄 1,600 公里，<b>相對安全</b>')}${cards(Object.entries(TAIP).map(([v, q]) => ({ a: 'tpk', v, im: q.img, n: q.n, d: q.d, on: k === v, rec: !why && best === v, no: !!why })))}${dock({ a: 'tp', t: '先不用' }, { a: 'tpg', on: why ? 0 : 1, t: why || TAIP[k].go })}`;
  },
  // 敵情一行：[名稱, 數量, 單位, 在哪裡]
  title(t) {
    const n = this.war.count(t), z = this.Z[t.z]?.n; if (!t.k) return ['敵機', n, '架', `${[t.j16 && `殲-16 ×${t.j16}`, t.j20 && `殲-20 ×${t.j20}`].filter(Boolean).join(' ')}`];
    if (t.k === 'fleet') { const c = q => t.v.filter(v => v.t === q && v.hp > 0 && !v.in).length; return ['敵艦', n, '艘', t.fe ? `${t.po ? `衝向${PORTS[t.po][0]}` : '拖著水橋'}　渡輪 ${c('l')} 護衛 ${c('e')}` : `登陸艦 ${c('l')}　護衛艦 ${c('e')}`]; } if (t.k === 'bm') return ['東風-16', n, '枚', `飛向${t.chip ? '新竹科學園區' : this.C.bases[t.base][0] + '基地'}`]; return t.k === 'shore' ? ['登陸車', n, '輛', '正在西部海岸搶灘'] : t.cj ? ['長劍-10', n, '枚', `飛向${z}的雷達站`] : ['無人機', n, '架', `貼著海面飛向${z}`];
  },
  tabs(t) { const A = this.war.arms(t, t.k || 'air'), o = []; for (const k of ['msl', 'mob', 'tank', 'uav']) if (A.some(a => CLS(a) === k)) o.push(k); if (t.k !== 'bm') o.push('jet'); else if (!t.chip) o.push('jet'); if (t.k !== 'bm' && t.k !== 'shore') o.push('sea'); o.push('hold'); return o; },
  warUI() { const h = this.hs, t = h.t; return t.k === 'fish' ? this.fishUI(t) : this.menuUI(t, this.tabs(t)); },
  // 我方：空戰寫戰機幾架，其他寫選中的武器還有多少
  ours(t, sel, c) { const w = this.war, J = t.k ? [] : Object.entries(w.s.units).filter(([k, u]) => !this.U[k].sea && u.n > 0 && w.zone(k) === t.z), n = J.reduce((a, q) => a + q[1].n, 0); if (!t.k) return ['我方戰機', n, '架', c?.r ? `${c.n}　射程 ${c.r}` : `在${this.Z[t.z].n}`]; return c ? [c.n, c.c, c.u, c.r ? `射程 ${c.r}` : c.x || ''] : ['我方', '0', '', '先不出手']; },
  // 一張武器卡，點「更換」就列出所有能用的；不能用的變灰縮小並寫原因
  menuUI(t, T) {
    const h = this.hs, w = this.war, s = w.s, kind = t.k || 'air', A = w.arms(t, kind).filter(k => w.stock(k, t.z) > 0), J = this.jets(t), un1 = A.filter(k => ARMS[k].src === 'unit'), has = c => A.some(k => CLS(k) === c), B = t.k === 'bm' && !t.dis ? Object.entries(s.units).filter(([k, u]) => u.at === t.base && !this.U[k].sea && u.n > 0) : [];
    const no = { jet: t.k === 'bm' ? t.dis ? '已經疏散' : '基地裡沒有戰機' : t.air ? '機隊正在返航' : '沒有趕得到的飛機', sea: '沒有能調來的軍艦' }, okk = { jet: t.k === 'bm' ? B.length : J.length, sea: un1.length, hold: 1 };
    const all = t.k === 'shore' ? ['tank', 'mob', 'jet', 'uav', 'msl', 'sea', 'hold'] : t.k === 'fleet' ? ['mob', 'msl', 'jet', 'sea', 'uav', 'tank', 'hold'] : ['msl', 'mob', 'jet', 'sea', 'uav', 'tank', 'hold'], can = all.filter(k => T.includes(k) && (okk[k] ?? has(k))), off = all.filter(k => !can.includes(k)), best = this.best(t, can); if (!can.includes(h.sel)) h.sel = best; const sel = h.sel; can.sort((a, b) => (b === best) - (a === best));
    const nm = k => k === 'hold' ? '保留戰力' : k === 'jet' ? t.k === 'bm' ? '疏散戰機' : this.U[this.jt(t)].n : k === 'sea' ? this.U[ARMS[this.top(t, k)].u].n : short(this.top(t, k)).replace(/（.*/, '');
    const L = can.flatMap(k => {
      if (k === 'hold') return [{ a: 'hsel', v: k, im: 'img/tk3_fire.webp', n: '保留戰力', d: this.cost(t), on: sel === k, rec: best === k }]; if (k === 'jet' && t.k === 'bm') return [{ a: 'hsel', v: k, im: this.U[B[0][0]].img, n: '疏散戰機', d: `${B.reduce((a, q) => a + q[1].n, 0)} 架先飛走`, on: sel === k, rec: best === k, c: B.reduce((a, q) => a + q[1].n, 0), u: '架' }];
      if (k === 'jet') { const c = this.jt(t); return J.map(j => ({ a: j === c ? 'hsel' : 'jet', v: j === c ? k : j, im: this.U[j].img, n: this.U[j].n, d: `${s.units[j].n} 架　${t.k === 'fleet' ? '魚叉飛彈' : t.k === 'shore' ? '小牛飛彈' : t.k ? '升空攔截' : `勝算 ${this.jodds(t, j)}%`}`, x: w.zone(j) === t.z ? '已在現場' : `從${this.C.bases[this.U[j].b][0]}起飛`, on: sel === k && j === c, rec: best === k && j === c, c: s.units[j].n, u: '架' })); }
      const c = this.top(t, k); return A.filter(a => CLS(a) === k).sort((a, b) => (b === c) - (a === c)).map(a => { const q = ARMS[a], ship = q.src === 'unit'; return { a: a === c ? 'hsel' : 'arm', v: a === c ? k : a, im: q.img, n: ship ? this.U[q.u].n : short(a).replace(/（.*/, ''), d: `${q.src === 'gun' ? '不限' : `${w.stock(a, t.z)} ${un(a)}`}　命中 ${Math.round(w.pk(t, a) * 100)}%`, on: sel === k && a === c, rec: best === k && a === c, c: q.src === 'gun' ? '不限' : w.stock(a, t.z), u: q.src === 'gun' ? '' : un(a), r: reach(a) }; });
    });
    const arm = !['hold', 'jet'].includes(sel); if (arm) this.armSet(t, sel); const man = arm && this.canMan(t), W = ARMS[h.w], jet = sel === 'jet' && !t.k, o = jet ? this.jodds(t, h.j, h.m) : 0, risk = arm && !man && w.risk(t, h.w), M = jet ? h.m ? [[h.m, o]] : this.mates(t, h.j).filter(q => q[1] > o + 4).slice(0, 2) : [];
    return `${versus(this.title(t), this.ours(t, sel, sel === 'hold' ? null : L.find(q => q.on)))}${pill(this.why(t, sel, best, nm))}${h.note ? `<p class="hn" role="status">${h.note}</p>` : ''}${cards([...L, ...off.map(k => ({ v: k, a: 'off', no: 1, im: OFFIM[k], n: NAME[k], d: T.includes(k) && no[k] || WHY[kind][k] || '沒有可用的武器' }))])}${man ? lvs() : arm && W.src !== 'gun' ? `<div class="qs">${(W.src === 'veh' ? ['一排', '兩排', '三排'] : QN).map((q, i) => `<button data-a="qty" data-v="${i}" aria-pressed="${h.q === i}">${q}<small>${w.salvo(t, h.w, i)} ${un(h.w)}</small></button>`).join('')}</div>` : ''}${M.length ? `<div class="qs">${M.map(([k, q]) => `<button data-a="mate" data-v="${k}" aria-pressed="${h.m === k}">${h.m === k ? '已加派 ' : '加派 '}${this.U[k].n.replace('-5', '')}<small>勝算 ${q}%</small></button>`).join('')}</div>` : ''}${risk ? `<p class="hw">${W.mob ? '已轉移陣地，' : '發射位置已暴露，'}再射有 ${risk}% 機會被反制。</p>` : ''}${this.dockUI(t, sel, man, o)}`;
  },
  // 這一類裡會用哪一種武器、哪一型飛機
  top(t, k) { const h = this.hs, o = h.w; if (h.sel !== k) h.w = ''; this.armSet(t, k); const r = h.w; h.w = o; return r; },
  jt(t) { this.jetSet(t); return this.hs.j; },
  // 參謀建議：優先挑玩家能親自打的；飛彈快用完就換飛機
  best(t, can) {
    const L = can.filter(k => k !== 'hold'), h = this.hs, w = this.war, man = k => { if (k === 'jet') return !t.k; const o = h.w; h.w = this.top(t, k); const r = this.canMan(t); h.w = o; return r; }, few = k => k === 'msl' && !t.k && w.stock(this.top(t, k), t.z) < w.count(t);
    return L.find(k => man(k) && !few(k)) || L.find(man) || L[0] || 'hold';
  },
  why(t, k, best, nm) {
    const w = this.war, h = this.hs, b = `<b>${nm(k)}</b>`; if (k === 'jet' && !t.k && !h.m && this.jodds(t, h.j) < 40) return `${b}單獨出擊勝算低，<b>${this.mates(t, h.j).length ? '加派一支' : '先發射飛彈'}</b>`; if (!['hold', 'jet'].includes(k) && (this.armSet(t, k), !this.canMan(t))) return `用${b}，預估${{ fleet: ARMS[h.w].dmg ? '擊沉' : '壓制', shore: '擊毀', bm: '攔截' }[t.k] || '擊落'} <b>${w.expect(t, h.w, h.q)}</b> ${t.cj ? '枚' : UN[t.k] || '架'}`; if (k !== best) return k === 'hold' ? `先不出手，建議是${nm(best)}` : `改用${b}，建議是${nm(best)}`; if (k === 'hold') return '沒有合適的武器，<b>保留戰力</b>'; if (k === 'jet' && t.k === 'bm') return '先<b>疏散戰機</b>，避免被炸';
    if (k === 'jet' && !t.k) return w.count(t) === 1 ? `只剩一架，開${b}去追` : t.did && Object.keys(t.did).length ? `剩下的敵機，派${b}去追` : `飛彈不多，派${b}升空`; return { bm: `彈道飛彈很快，用${b}攔`, fleet: `趁敵艦還在海上，用${b}`, drone: `${t.cj ? '長劍-10 ' : '無人機'}飛得低，用${b}`, shore: `登陸車上岸了，派${b}` }[t.k] || `先用${b}，戰機留到下一波`;
  },
  // 找朋友一起守：和三人連線同一套
  hco(t) { const C = !t.fe && !t.cj && this.o.coop?.(), w = this.hs.w; if (!C) return ''; const no = C.can({ w, kind: t.k || 'air' }), R = C.badge(); return no ? '' : k2('hco', R || '找朋友一起守'); },
  // 不出手的代價
  cost(t) { return !t.k ? t.solo ? '掌握度 -6' : `掌握度約 ${-16 + Math.round(12 * (t.kk || 0) / t.n0)}` : t.k === 'fleet' ? '敵船會抵達近岸' : t.k === 'bm' ? t.chip ? '晶片廠會被命中' : '基地會被命中' : t.k === 'shore' ? '敵軍會占住灘頭' : '陣地會被破壞'; },
  // 選定武器：沒指定就挑合適的
  armSet(t, tab) { const w = this.war, h = this.hs, kind = t.k || 'air', L = w.arms(t, kind).filter(k => CLS(k) === tab).sort((a, b) => !!ARMS[a].bad?.[kind] - !!ARMS[b].bad?.[kind]); if (L.length && (!L.includes(h.w) || w.stock(h.w, t.z) < 1)) h.w = L.find(k => w.stock(k, t.z) > 0 && !ARMS[k].bad?.[kind]) || L.find(k => w.stock(k, t.z) > 0) || L[0]; return L; },
  canMan(t) { const w = this.hs.w, K = KIT[w]; if (ARMS[w]?.src === 'veh') return !t.did?.m1 && !t.did?.cm && this.war.stock(w) > 0; return !!K && K.pk[t.k || 'air'] !== undefined && !t.did?.[w] && this.war.stock(w, t.z) > 0; },
  jetSet(t) { const w = this.war, h = this.hs, L = this.jets(t); if (L.length && !L.includes(h.j)) h.j = L.find(k => w.zone(k) === t.z) || L[0]; if (h.m && (t.k || h.m === h.j || !this.mates(t, h.j).some(q => q[0] === h.m))) h.m = ''; return L; },
  // 紅色主按鈕寫現在會做什麼：能親自打的一律「親自迎戰」，其他寫發射幾枚
  dockUI(t, k, man, o) {
    const w = this.war, h = this.hs, W = ARMS[h.w]; let r; if (k === 'hold') r = { a: 'hhold', t: '保留戰力，不出手' }; else if (k === 'jet') r = t.k === 'bm' ? { a: 'dis', t: '疏散戰機' } : t.k ? { a: 'strike', t: t.k === 'fleet' ? `發射魚叉 ${Math.min(8, w.s.units[h.j].n * 2)} 枚` : `${this.U[h.j].n} 出擊` } : { a: 'hfly', t: '親自迎戰' };
    else { const q = w.salvo(t, h.w, h.q); r = man ? { a: 'hman', t: '親自迎戰' } : { a: 'shoot', t: W.src === 'gun' ? `${W.n}開火` : `${W.uav ? '派出' : W.src === 'veh' ? '出動' : '發射'} ${q} ${un(h.w)}`, on: q > 0 ? 1 : 0 }; }
    return dock({ a: 'staff', p: t.k ? w.staffOdds() : w.odds(t) }, r, man ? this.hco(t) : k === 'jet' && !t.k ? k2('hjet', '交給飛行員', `勝算 ${o}%`) : '');
  },
  jets(t) { const w = this.war; return t.k && t.air ? [] : this.C.lead.filter(k => w.s.units[k].n > 0 && (w.zone(k) === t.z || !w.zone(k)) && (t.k !== 'fleet' && t.k !== 'shore' || k === 'f16v')); },
  // 勝算含天弓與在場軍艦，跟「交給飛行員」的結算是同一套算法。m：一起加派的機隊
  jodds(b, k, m) { const U = this.war.s.units, a = [k, m].filter(Boolean).map(q => [U[q], U[q].at]); for (const q of a) q[0].at = b.z; const o = this.war.odds(b); for (const [u, at] of a) u.at = at; return o; },
  // 還能一起加派的機隊，勝算高的在前
  mates(t, k) { const w = this.war; if (t.k) return []; const free = 2 - (t.sent || 0) - (w.zone(k) === t.z ? 0 : 1); return free < 1 ? [] : w.spare(t).filter(q => q !== k).map(q => [q, this.jodds(t, k, q)]).sort((a, b) => b[1] - a[1]); },
  // 漁船：8 艘的線索、一個做法、按下去執行
  fishUI(e) {
    const h = this.hs, sus = e.b.map((b, i) => b.st || !b.c.slice(0, b.k).some(c => c < 5) ? -1 : i).filter(i => i >= 0), key = e.scan + ':' + e.b.filter(b => b.st).length; if (h.pre !== key) { h.pre = key; h.pick = new Set(sus); h.fa = ''; } const n = [...h.pick].filter(i => !e.b[i].st).length, jf = this.war.s.ar.jf1, ST = ['', '已放行', '已逼退', '通訊中斷', '已擊中'], left = e.b.filter(b => !b.st).length;
    const A = [{ v: 'scan', im: 'img/u_mq9b.webp', n: 'MQ-9B 靠近看', d: `剩 ${e.scan} 次`, no: !e.scan || !left, go: '靠近看清楚' }, { v: 'board', im: 'img/s_fish.svg', n: '海巡登檢', d: `剩 ${e.cg} 次`, no: !e.cg || !left, go: `登檢 ${Math.min(3, n)} 艘` }, { v: 'jam', im: 'img/s_fish.svg', n: '干擾通訊', d: '可能無效', no: e.jam || !left, go: `干擾 ${n} 艘` }, { v: 'hit', im: 'img/u_jf1.webp', n: '勁蜂攻擊', d: `剩 ${jf} 架，會誤擊`, no: !jf || !left, go: `攻擊 ${Math.min(n, jf)} 艘` }], ok = A.filter(a => !a.no), best = sus.length ? e.cg ? 'board' : !e.jam ? 'jam' : e.scan ? 'scan' : '' : e.scan ? 'scan' : ''; if (!ok.some(a => a.v === h.fa)) h.fa = ok.some(a => a.v === best) ? best : ok[0]?.v || ''; const c = A.find(a => a.v === h.fa), need = c && c.v !== 'scan' && !n;
    const on = A.find(a => a.v === h.fa), q = on && /(\d+) (.)/.exec(on.d); return `${versus(['漁船', left, '艘', `可疑 <u>${sus.length}</u> 艘`], [on ? on.n : '我方', q ? q[1] : on ? 1 : 0, q ? q[2] : '次', on ? '還能用' : '都用完了'])}${pill(!left ? '都處理完了' : sus.length ? best ? `${sus.length} 艘可疑，先<b>${{ board: '海巡登檢', jam: '干擾通訊', scan: '靠近看' }[best]}</b>` : `還有 ${sus.length} 艘可疑，<b>看清楚再打</b>` : e.scan ? '看不出可疑，先<b>靠近看</b>' : '沒有可疑的船，<b>其餘放行</b>')}${h.note ? `<p class="hn" role="status">${h.note}</p>` : ''}<div class="fb">${e.b.map((b, i) => `<button class="fs${b.st ? ' st' + b.st : ''}" data-a="boat" data-v="${i}" aria-pressed="${h.pick.has(i) && !b.st}" ${b.st ? 'disabled' : ''}><b>${i + 1} 號</b><span>${b.st ? b.k > 2 && b.st !== 1 ? b.t ? '是偽裝船' : '是漁民' : ST[b.st] : b.c.slice(0, b.k).map(c => `<u class="${c < 5 ? 'sus' : ''}">${CLUES[c]}</u>`).join('')}</span></button>`).join('')}</div>${left ? cards(A.map(a => ({ ...a, a: 'fsel', on: a.v === h.fa, rec: a.v === best }))) : ''}${dock({ a: 'staff', p: this.war.staffOdds() }, c ? { a: 'fish', v: c.v, t: need ? '先點選要處理的船' : c.go, on: need ? 0 : 1 } : { a: 'fend', t: '其餘放行' }, c ? k2('fend', '其餘放行') : '')}`;
  },
  /* ---------- 操作。回傳 true 代表已處理 ---------- */
  hact(a, v) {
    const w = this.war, s = w.s, h = this.hs, t = h?.t, snd = this.o.snd, re = () => { this.ui(); return true; };
    if (a === 'tpk') { this.tpk = v; snd.tone(560, .06, .05, 'sine'); re(); return true; } if (a === 'tpg') { v = this.tpk || w.tpBest(); if (w.tpUse(v)) { this.ars = 0; this.tpk = ''; snd.tone(640, .2, .12); this.tip(v === 'sup' ? '太平島送來補給，補給 +1' : '偵察機出動，下一支敵艦隊少 1 艘'); } re(); return true; } if (a === 'ars' || a === 'aid' || a === 'rsk' || a === 'tp') { const was = this.ars; this.ars = was && (was === a || v === 'x') ? 0 : a; this.aidR = null; this.sel = this.pz = null; if (this.ars) { if (!was) { snd.tone(90, .42, .16, 'sawtooth'); setTimeout(() => snd.tone(70, .12, .2, 'square'), 430); } else snd.tone(560, .06, .05, 'sine'); } else snd.tone(110, .22, .12, 'sawtooth'); re(); if (was && this.ars) $('hg').scrollTop = 0; return true; }
    if (a === 'aask') { if (this.busyAid) return true; const r = this.C.atk ? w.frdAsk(v) : w.aidAsk(v); if (!r) return true; this.save(); this.aidR = r; this.busyAid = 1; snd.tone(880, .09, .06, 'sine'); setTimeout(() => snd.tone(880, .09, .06, 'sine'), 380); setTimeout(() => { this.busyAid = 0; snd.tone(r.ok ? 660 : 200, .2, .09, 'sine'); if (r.ok) setTimeout(() => snd.tone(990, .28, .08, 'sine'), 170); if (this.aidR === r) { r.end = 1; this.ui(); } }, 1250); return re(); }
    if (a === 'go' || a === 'advise') this.ars = 0;
    if (a === 'himars') { if (w.himars()) { this.save(); this.shot('atac', [120.7, 24.3], [118.7, 24.6], 2, 2); snd.shoot(); this.tip('ATACMS 命中對岸集結區，登陸部隊火力下降。'); } return re(); }
    if (!t || this.lower || !(s.phase === 'battle' || s.phase === 'event')) return false; if (a === 'hsel') { h.sel = v; h.note = ''; snd.tone(700, .05, .05, 'sine'); return re(); } if (['arm', 'qty', 'jet', 'mate'].includes(a)) snd.tone(700, .05, .05, 'sine'); if (a === 'arm') { h.w = v; h.sel = CLS(v); h.note = ''; return re(); } if (a === 'fsel') { h.fa = v; snd.tone(700, .05, .05, 'sine'); return re(); } if (a === 'qty') { h.q = +v; return re(); } if (a === 'jet') { h.j = v; h.sel = 'jet'; h.m = ''; return re(); } if (a === 'mate') { h.m = h.m === v ? '' : v; return re(); }
    if (a === 'hman' || a === 'hco') { this.man(t, h.w, a === 'hco'); return true; } if (a === 'shoot') { this.fire(t, h.w, h.q); return true; } if (a === 'dis') { w.disperse(); h.note = '戰機已經疏散到備用跑道。'; h.sel = ''; this.save(); return re(); } if (a === 'hhold') { t.k ? w.evEnd() : w.hold(t); this.after(); return true; }
    if (a === 'staff' && t.k) { w.staffEvent(); this.after(); return true; } if (a === 'strike') { const at = this.spot(s.units[h.j].at), r = w.airStrike(h.j); if (r) this.play(t, at, r.n, r.hit, `${this.U[r.u].n}${t.k === 'fleet' ? ` 發射魚叉 ${r.n} 枚，命中 ${r.hit} 枚${r.sunk ? `，擊沉 ${r.sunk} 艘` : ''}` : ` ${t.k === 'shore' ? '擊毀' : '擊落'} ${r.hit} ${t.cj ? '枚' : UN[t.k] || '架'}`}${r.lost ? `，損失 ${r.lost} 架` : ''}`, 'jet'); return true; }
    if (a === 'hfly' || a === 'hjet') { if (w.zone(h.j) !== t.z && !w.reinforce(t, h.j)) { h.note = '已經沒有時間再派第三支機隊。'; return re(); } if (h.m) w.reinforce(t, h.m); t.me = h.j; this.save(); a === 'hfly' ? this.pilot(t) : this.crew(t); return true; }
    if (a === 'boat') { h.pick.has(+v) ? h.pick.delete(+v) : h.pick.add(+v); return re(); } if (a === 'fend') { w.evEnd(); this.after(); return true; }
    if (a === 'fish') { const I = [...h.pick].filter(i => !t.b[i].st), r = w.fish(v, I); if (!r) return true; h.pick.clear(); this.save(); h.note = { scan: 'MQ-9B 拍到更多線索。', board: `登檢 ${r.n} 艘，${r.ok} 艘是偽裝船。`, jam: `干擾 ${r.n} 艘，${r.ok} 艘停下來了，其餘沒有反應。`, hit: r.civ ? `誤擊 ${r.civ} 艘平民漁船。` : `擊中 ${r.ok} 艘偽裝船。` }[v]; if (v === 'hit') this.play(t, SHORE.c, r.n, r.ok + r.civ, h.note, 'uav'); else { snd.tone(v === 'jam' ? 900 : 620, .15, .06, 'sine'); s.ev ? this.ui() : this.after(); } return true; }
    return false;
  },
  // 發射：浮窗先退下去，讓玩家看到地圖上的飛彈
  fire(t, w, q) {
    const W = ARMS[w], src = W.src === 'unit' ? this.spot(t.z).map((v, i) => v - (i ? .16 : -.1)) : W.src === 'bat' ? this.C.sams[this.Z[t.z].sam].slice(1) : W.mob || W.src === 'veh' ? this.truck(t) : SHORE[this.Z[t.z].sam], r = this.war.volley(t, w, q); if (!r) return; this.save(); const kind = t.k || 'air', c = un(w), txt = `${W.n} ${W.src === 'gun' ? '' : `${r.n} ${c}，`}${kind === 'fleet' ? W.dmg ? `命中 ${r.hit} 發${r.sunk ? `，擊沉 ${r.sunk} 艘` : ''}` : `壓制雷達 ${r.hit} 次` : kind === 'bm' ? `攔下 ${r.hit} 枚` : kind === 'shore' ? `擊毀 ${r.hit} 輛` : `擊落 ${r.hit} ${t.cj ? '枚' : '架'}`}。${r.lhd ? '後方一艘 075 也被打沉。' : ''}${r.left ? `還剩 ${r.left} ${t.cj ? '枚' : UN[kind] || '架'}。` : '全部解決。'}${r.back ? `陣地遭反制，損失 ${r.back} 枚。` : ''}${r.lost ? '一艘軍艦遭還擊沉沒。' : ''}${r.veh ? `我方損失 ${r.veh} 輛。` : ''}`;
    const go = () => this.play(t, src, r.n, r.hit, txt, W.uav ? 'uav' : 'msl'), im = q === 2 && (w === 'tk3' ? this.K.M.sam : W.u === 'tuo' ? this.K.M.ship : ''); if (!im) return go(); this.cutting = 1; cut(document.body, im, () => { this.cutting = 0; go(); }, `${W.n}　齊射`);
  },
  // 機動車隊的位置：每回合換一次
  truck(t) { if (t?.k === 'shore') { const [x, y] = this.evAt(t); return [x + .28, y - .04]; } return [[120.6, 23.8], [120.52, 23.4], [120.66, 23.6]][this.war.s.turn % 3]; },
  play(t, src, n, hit, txt, kind) { this.lower = 1; $('hg').classList.remove('up'); this.shot(kind, src, this.evAt(t), Math.min(n, 14), hit); this.o.snd.shoot(); setTimeout(() => hit && this.o.snd.boom(500), kind === 'uav' ? 1900 : 1350); const w0 = this.war; this.tip(txt); setTimeout(() => { if (this.war !== w0) return; this.lower = 0; if (!this.active) return; if (this.hs) { this.hs.note = txt; this.hs.w = this.hs.tab = this.hs.sel = ''; } this.tip(''); const s = this.war.s; (s.phase === 'battle' || s.phase === 'event') && (this.war.open() || s.ev) === t ? this.ui() : this.after(); }, kind === 'uav' ? 3100 : 2600); },
  // 親自操作飛彈陣地、軍艦：進 3D 實戰，打完把彈藥、戰果、損失帶回地圖
  man(t, w, co) {
    if (ARMS[w].src === 'veh') return this.drive(t, w, co); const g = this.war, K = KIT[w], kind = t.k || 'air', h = g.clock.h, at = t.k === 'bm' ? t.chip ? '新竹科學園區' : `${this.C.bases[t.base][0]}基地` : this.Z[t.z].n; if (!co) $('hg').classList.remove('up');
    const cap = `${K.ship || K.n}　${at}`, cfg = { aa: { go: 1, w, kind, j16: t.j16, j20: t.j20, n: t.n, n0: t.n0, v: t.v, cj: t.cj, bk: kind !== 'fleet' ? '' : t.fe ? t.br ? 'wbr' : '' : g.s.rs?.s075 ? 's075' : '', sup: t.sup, ammo: Math.max(g.stock(w, t.z), K.sup || kind === 'fleet' ? 0 : AASim.least(w, kind, t.j16 + t.j20 || t.n, kind === 'air' ? Math.max(1, t.j16 + t.j20 - Math.floor((t.n0 || t.j16 + t.j20) * .4)) : (t.j16 + t.j20 || t.n) - Math.floor((t.n0 || t.n) * .25))), where: at, sea: h === 12 ? 'ocean_d' : h === 0 ? 'ocean_n' : 'ocean' }, done: o => { const r = g.manned(t, w, o), u = t.cj ? '枚' : UN[kind] || '架', on = () => g.open() === t || g.s.ev === t; if (on()) this.hs = { t, tab: '', w: '', q: 1, note: `${K.sup ? `劍翔壓制了 ${o.jams} 艘護衛艦的雷達。` : `${K.n}${kind === 'fleet' ? '擊沉' : '擊落'} ${r.hit} ${u}，還剩 ${r.left} ${u}。`}${r.lost ? `${K.ship}重創，退出戰場。` : r.back ? `${K.mob ? '車輛' : '陣地'}被毀，損失 ${r.back} 枚。` : ''}`, pick: new Set() }; const N = this.hs; const [x, y] = this.evAt(t); this.show({ x, y }); if (on()) { this.hs = N; this.ui(); } } }; if (co) return this.o.coop().story(cfg, cap); this.away(K.own === 'tuo' ? this.K.M.ship : K.uav || K.sea || w === 'tk2' ? ARMS[w].img : this.K.M.sam, cap, 2, cfg);
  },
  // 親自開戰車：進海灘戰場，只對付突破的那幾輛
  drive(t, w, co) {
    const g = this.war, W = ARMS[w], a = g.s.ar; if (!co) $('hg').classList.remove('up'); const cap = `${short(w)}　西部海岸`, c = { mode: 'DUEL_ONLY', world: g.landing(), bias: g.punch, raid: t.n, tanks: { m1a2t: a.m1, cm34: a.cm }, lead: W.key, done: (win, sim) => {
      const left = sim ? sim.units.filter(u => u.faction === 'RED' && u.type === 'ifv' && !u.dead).length + sim.breach : t.n, kills = Math.max(0, t.n - left), L = sim?.lostBy || {}, o = w === 'm1' ? 'cm' : 'm1', x = Math.min(L[ARMS[o].key] || 0, a[o]); a[o] -= x; if (x) t.vl = (t.vl || 0) + x; const r = g.manned(t, w, { used: 0, kills, lost: L[W.key] || 0 }), on = g.s.ev === t; if (on) this.hs = { t, tab: '', w: '', q: 1, note: `擊毀 ${kills} 輛，還剩 ${t.n} 輛。`, pick: new Set() }; const N = this.hs, [X, Y] = this.evAt(t); this.show({ x: X, y: Y }); if (on) { this.hs = N; this.ui(); } } }; if (co) return this.o.coop().story({ tank: { side: 'BLUE', n: t.n, p: g.punch.RED / 2, m1: a.m1, cm: a.cm, where: '西部海岸' }, done: c.done }, cap); this.away(this.K.M.land || 'img/u_m1a2t.webp', cap, 2, c);
  },
  // 飛機：剩一架就進纏鬥，多架就進空戰
  pilot(b) {
    const w = this.war, n = w.count(b), me = b.me, cap = `${this.U[me].n} 飛往${this.Z[b.z].n}`; this.cutting = 1; $('hg').classList.remove('up');
    if (n === 1) return this.away(this.K.M.dog, cap, 3, { dog: [me, b.j20 ? 'j20' : 'j16'], arena: this.arena(b.z), done: win => { w.flown(b, { win: !!win, kills: +!!win, lost: win ? 0 : 1, sam: 0, nav: 0, dog: 1 }); this.show(this.Z[b.z]); } });
    this.glide(this.look(b.z, 3), .7); setTimeout(() => loading(document.body, () => { this.cutting = 0; this.active = false; $('cmd').hidden = true; this.o.fly(this.mission(b)); }, cap, this.tag(2)), 380);
  },
  crew(b) { this.war.auto(b, 1); this.save(); this.cutting = 1; this.o.snd.noise(.8, 400, 90, .5); $('hg').classList.remove('up'); cut(document.body, this.K.M.scramble, () => { this.cutting = 0; this.after(); }, `${this.U[b.me].n} 飛往${this.Z[b.z].n}`, this.tag(2)); },
  /* ---------- 地圖上的動態 ---------- */
  shot(kind, a, b, n, hit) { for (let i = 0; i < n; i++) { const j = () => (Math.random() - .5) * .26; this.fxs.push({ kind, a: [a[0] + j() * .25, a[1] + j() * .25], b: [b[0] + j(), b[1] + j()], t: -i * .09, d: kind === 'uav' ? 1.9 : 1.25, c: (Math.random() - .5) * .5 + .2, hit: i < hit }); } },
  hogDraw(dt) {
    if (this.war.s.phase === 'land' && this.war.s.what === 'front') return;
    const g = this.g, s = this.war.s, T = this.t, px = p => [this.X(p[0]), this.Y(p[1])], z = Math.max(.7, Math.min(1.4, this.S / 110)), tri = (x, y, a, r, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(r, 0); g.lineTo(-r * .8, -r * .75); g.lineTo(-r * .35, 0); g.lineTo(-r * .8, r * .75); g.fill(); g.restore(); };
    const hull = (x, y, r, c, a = 1) => { g.save(); g.globalAlpha = a; g.translate(x, y + Math.sin(T * 1.6 + x) * 1.2); g.fillStyle = c; g.beginPath(); g.moveTo(-r, -r * .1); g.lineTo(r * 1.15, -r * .1); g.lineTo(r * .8, r * .32); g.lineTo(-r * .85, r * .32); g.fill(); g.fillRect(-r * .35, -r * .55, r * .6, r * .5); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-r * 1.1, r * .42); g.lineTo(-r * 1.9 - Math.sin(T * 3) * 3, r * .55); g.stroke(); g.restore(); };
    g.textAlign = 'center'; if (!this.mv) for (const b of s.phase === 'battle' ? s.battles.filter(b => b.st === 'open') : []) { const q = this.Z[b.z], n = b.j16 + b.j20, [x, y] = px([q.x, q.y]), R = q.r * this.S * .5; for (let i = 0; i < n; i++) { const a = T * .5 + i * 6.283 / n, rr = R * (i % 2 ? 1 : .68); tri(x + Math.cos(a) * rr, y + Math.sin(a) * rr * .62, a + Math.PI / 2, 7 * z, i < b.j16 ? '#ff8068' : '#ffb08f'); } }
    const e = s.phase === 'event' && !this.mv ? s.ev : null; if (e) {
      const [x, y] = px(this.evAt(e)); if (e.k === 'fleet') e.v.forEach((v, i) => { const X = x + ((i % 3) - 1) * 34 * z + (i > 2 ? 14 : 0) + Math.sin(T * .3 + i) * 5, Y = y + (Math.floor(i / 3) - .6) * 28 * z; hull(X, Y, (v.t === 'l' ? 13 : 10) * z, v.hp > 0 ? v.t === 'l' ? '#ff6a4d' : '#ffb08f' : '#59636b', v.hp > 0 ? 1 : .45); if (v.hp <= 0 || v.hp < 2) for (let k = 0; k < 4; k++) { const q = (T * .5 + k * .25 + i * .1) % 1; g.globalAlpha = (1 - q) * .5; g.fillStyle = '#2b2b2b'; g.beginPath(); g.arc(X + q * 9, Y - q * 24 * z, (3 + q * 7) * z, 0, 7); g.fill(); g.globalAlpha = 1; } });
      if (e.k === 'shore') for (let i = 0; i < e.n0; i++) { const X = x + (i % 5 - 2) * 17 * z, Y = y + (Math.floor(i / 5) * 15 - 6) * z, on = i < e.n; g.globalAlpha = on ? 1 : .5; g.fillStyle = on ? '#ff6a4d' : '#59636b'; g.fillRect(X - 6 * z, Y - 3.5 * z, 12 * z, 7 * z); g.fillStyle = on ? '#ffd0c0' : '#3a4248'; g.fillRect(X - 2 * z, Y - 1.5 * z, 4 * z, 3 * z); g.fillRect(X, Y - .7 * z, 8 * z, 1.4 * z); g.globalAlpha = 1; }
      if (e.k === 'drone') for (let i = 0; i < e.n; i++) tri(x + Math.sin(T * .8 + i * 2.4) * 40 * z + (i % 4 - 1.5) * 16 * z, y + Math.cos(T * .6 + i * 1.7) * 20 * z, .5 + Math.cos(T * .8 + i * 2.4) * .4, 5 * z, '#ff8068');
      if (e.k === 'fish') e.b.forEach((b, i) => hull(x + (i % 4 - 1.5) * 30 * z + Math.sin(T * .4 + i) * 5, y + (i < 4 ? -14 : 16) * z, 8 * z, b.st === 4 ? '#59636b' : b.st ? '#9ff0c4' : this.hs?.pick.has(i) ? '#6fd0ff' : '#ffc65a'));
      if (e.k === 'bm') for (let i = 0; i < e.n; i++) { const a = px([117.6 + i * .12, 25.6 - i * .16]), q = ((T * .22 + i * .13) % 1) * .72, H = 120 * z, P = k => [a[0] + (x - a[0]) * k, a[1] + (y - a[1]) * k - Math.sin(k * Math.PI) * H]; g.strokeStyle = '#ff6a4d'; g.lineWidth = 2; for (let k = 0; k < 10; k++) { const u = Math.max(0, q - k * .02), v = Math.max(0, q - (k + 1) * .02), A = P(u), B = P(v); g.globalAlpha = 1 - k / 10; g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.stroke(); } g.globalAlpha = 1; const h = P(q); g.fillStyle = '#fff1d8'; g.beginPath(); g.arc(h[0], h[1], 3 * z, 0, 7); g.fill(); }
      if (e.k === 'bm') { const q = T * .8 % 1; g.strokeStyle = '#ff6a4d'; g.lineWidth = 2; g.globalAlpha = 1 - q; g.beginPath(); g.arc(x, y, (8 + q * 26) * z, 0, 7); g.stroke(); g.globalAlpha = 1; if (e.chip) { g.font = '700 14px "Noto Sans TC",sans-serif'; g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = 6; g.fillText('新竹科學園區', x, y + 24); g.shadowBlur = 0; } }
    }
    if (this.S > 71 && !this.mv) { const [x, y] = px(this.truck()); g.save(); g.fillStyle = '#9ff0c4'; g.fillRect(x - 9, y - 1, 13, 4); g.fillRect(x - 13, y - 3, 4, 6); g.beginPath(); g.arc(x - 9, y + 4, 2, 0, 7); g.arc(x + 1, y + 4, 2, 0, 7); g.fill(); g.translate(x + 2, y - 1); g.rotate(-.5); g.fillRect(-9, -3, 11, 4); g.restore(); g.font = '600 12px "Noto Sans TC",sans-serif'; g.fillStyle = '#9ff0c4'; g.shadowColor = '#000'; g.shadowBlur = 5; g.textAlign = 'left'; g.fillText(`海馬士 ${s.ar.hms}`, x + 9, y + 1); g.textAlign = 'center'; g.shadowBlur = 0; }
    if (s.phase === 'plan' && s.evp && !this.mv && !this.rep) { const q = this.Z[s.evp.z], [x, y] = px([q.x, q.y]); g.font = '700 13px "Noto Sans TC",sans-serif'; g.fillStyle = '#ffc65a'; g.shadowColor = '#000'; g.shadowBlur = 6; g.fillText(`？ ${EVN[s.evp.k].replace('東風-16 ', '')}動向`, x, y + 6); g.shadowBlur = 0; }
    this.fxs = this.fxs.filter(f => { f.t += dt; if (f.t < 0) return true; const a = px(f.a), b = px(f.b), k = Math.min(1, f.t / f.d), D = Math.hypot(b[0] - a[0], b[1] - a[1]), H = f.kind === 'uav' ? D * .08 : D * f.c * .7, P = u => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * H], N = 14, L = f.kind === 'uav' ? .1 : .5;
      const fade = k < 1 ? 1 : Math.max(0, 1 - (f.t - f.d) / .8); g.lineCap = 'round'; for (let i = 0; i < N; i++) { const u = k - i * L / N, v = u - L / N; if (v < 0) break; g.globalAlpha = (1 - i / N) * .75 * fade; g.strokeStyle = i < 2 ? '#ffd9a0' : '#e8eef2'; g.lineWidth = (f.kind === 'uav' ? 1.2 : 2 + i * .22) * z; g.beginPath(); g.moveTo(...P(u)); g.lineTo(...P(v)); g.stroke(); } g.lineCap = 'butt'; g.globalAlpha = 1;
      if (k < 1) { const p = P(k), q = P(Math.max(0, k - .02)); tri(p[0], p[1], Math.atan2(p[1] - q[1], p[0] - q[0]), (f.kind === 'jet' ? 8 : f.kind === 'uav' ? 5 : 4) * z, '#dff4ff'); }
      else if (f.hit) { const q = Math.min(1, (f.t - f.d) / .8), r = (6 + q * 26) * z, G = g.createRadialGradient(b[0], b[1], 0, b[0], b[1], r); G.addColorStop(0, `rgba(255,246,214,${1 - q})`); G.addColorStop(.35, `rgba(255,160,60,${(1 - q) * .9})`); G.addColorStop(1, 'rgba(255,70,20,0)'); g.fillStyle = G; g.beginPath(); g.arc(b[0], b[1], r, 0, 7); g.fill(); g.strokeStyle = `rgba(255,214,150,${1 - q})`; g.lineWidth = 1.5; for (let i = 0; i < 7; i++) { const A = i * .9 + f.c * 9, r1 = r * .5, r2 = r * (.8 + (i % 3) * .2); g.beginPath(); g.moveTo(b[0] + Math.cos(A) * r1, b[1] + Math.sin(A) * r1); g.lineTo(b[0] + Math.cos(A) * r2, b[1] + Math.sin(A) * r2); g.stroke(); } }
      return f.t < f.d + .8; });
  }
};
