// 大廳：預設是一條五步相連的主線；原本的單場玩法收在「單場練習」
import { preload, MEDIA_US } from './media.js';
import { live } from './live.js';
import { flagURL } from './tags.js';
import { ARSENAL } from './arsenal.js';
import { CLOSE } from './field-sim.js';
import { DOGKEYS } from './field.js';
import { lever, bindLever, getLevel, setLevel } from './lever.js';
import { War, SIDES, saveKey } from './war.js';
const $ = i => document.getElementById(i);
// 空戰地點在地圖上的位置（百分比）。金門、馬祖是同一個戰場，點哪一個都一樣
const PINS = [['kinma', '馬祖', 46.8, 9.7, 'rt'], ['kinma', '金門', 32.3, 40, 'lf'], ['penghu', '澎湖', 43.3, 55.6, 'lf'], ['city', '台北', 61.2, 29.7, 'rt']];
export const MODES = {
  cmd: { },
  fly: { n: '戰機出擊', t: '選一架戰機升空，打完五波敵軍，再平安降落。' },
  field: { n: '聯合戰場', t: '300 秒灘頭攻防，戰機、飛彈陣地、戰車、無人機隨時切換。', go: '進入戰場', bg: 'img/bg_landing.webp' },
  dog: { n: '雙機纏鬥', t: '', go: '開始纏鬥', bg: 'img/dogfight.webp' }
};
// 主線先選陣營，同一條流程、不同的任務
export const CMDS = {
  TW: { s: '台灣', w: '守住本島', n: '守住海峽', t: '撐過 72 小時，等聯軍抵達。每一步的戰果都會帶到下一步。', go: '守住 72 小時，等聯軍到', bg: 'img/map_tw.webp' },
  US: { s: '美國', w: '護送船團', n: '馳援台灣', t: '72 小時內突破封鎖，把船團送進花蓮。每一步的戰果都會帶到下一步。', go: '突破封鎖，把船團送進花蓮', bg: 'img/title.webp' },
  CN: { s: '紅色指揮所', w: '進攻海峽', n: '奪取海峽', t: '五步主線製作中，目前先玩原本的戰役：三選一決策，再逐關作戰。', go: '三選一決策，再逐關作戰', bg: 'img/room_cn.webp' }
};
const NAT = { CN: '中國', TW: '台灣', US: '美國', UK: '英國', JP: '日本', RU: '俄羅斯' }, FIRST = { TW: 0, CN: 2, RU: 2 }, rank = q => FIRST[q[1]] ?? 1, byTW = (a, b) => rank(a) - rank(b), tidy = n => n.split('（')[0].replace(/ 經國號$|-5$|戰機$/, '');
const DOGS = Object.keys(CLOSE).map(k => [k, ARSENAL[k].country]).sort(byTW).map(q => q[0]), side = k => ARSENAL[k].faction;
export class Lobby {
  // o：jets、maps、pickJet、pickMap、play(mode, dog)、turn(弧度)、demo(null 或 { me, foe, map })、store、touch
  constructor(o) {
    this.o = o; this.mode = 'cmd'; $('bprac').onclick = () => this.set(this.mode === 'cmd' ? 'fly' : 'cmd');
    $('modes').innerHTML = Object.entries(MODES).filter(([k]) => k !== 'cmd').map(([k, m]) => `<button role="radio" data-o="${k}" style="background-image:url(img/m_${k}.webp)"><b>${m.n}</b></button>`).join('');
    const d = o.store.get('dog', {}); this.side = CMDS[o.store.get('side')] ? o.store.get('side') : 'TW'; this.dog = CLOSE[d.me] && CLOSE[d.foe] && side(d.me) !== side(d.foe) && o.maps[d.map] && !o.maps[d.map].hidden ? d : { me: 'f16v', foe: 'j20', map: 'penghu' };
    $('dlv').innerHTML = lever(getLevel(), { h: 1 }); bindLever($('dlv'), k => { setLevel(k); o.level?.(k); });
    $('fac').innerHTML = Object.entries(CMDS).map(([k, m]) => `<button role="radio" data-s="${k}"><b>${m.s}</b><small>${m.w}</small></button>`).join('');
    $('maps').innerHTML = `<div class="mw"><img src="img/map_tw.webp" alt="" draggable="false">${PINS.map(([k, n, x, y, c], i) => `<button role="radio" data-m="${k}" class="${c}" style="left:${x}%;top:${y}%"${i ? ` aria-label="${o.maps[k].name}，${o.maps[k].sub}"` : ' aria-hidden="true"'}><i></i><b>${n}</b></button>`).join('')}</div>`;
    const on = (id, a, f) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b) f(b.dataset[a]); });
    on('modes', 'o', k => this.set(k)); on('fac', 's', k => { this.side = k; o.store.set('side', k); this.draw(); }); on('jets', 'j', k => this.mode === 'dog' ? this.duel({ me: k }) : o.pickJet(k)); on('foes', 'j', k => this.duel({ foe: k })); on('maps', 'm', k => this.mode === 'dog' ? this.duel({ map: k }) : o.pickMap(k)); $('go').onclick = () => o.play(this.mode, this.mode === 'cmd' ? this.side : this.dog);
    for (const id of ['modes', 'jets', 'foes', 'maps', 'fac']) $(id).addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); this.move(id, d, 1); });
    addEventListener('keydown', e => { if ($('menu').hidden || !$('title').hidden || document.querySelector('dialog[open]') || e.target.closest?.('button,input,summary,select,.lvr')) return; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') this.move(this.mode === 'cmd' ? 'fac' : ['fly', 'dog'].includes(this.mode) ? 'jets' : 'modes', e.key === 'ArrowRight' ? 1 : -1); if (e.key === 'Enter') $('go').click(); });
    for (const [b, d] of [['bhelp', 'help'], ['bimp', 'imp']]) { $(b).onclick = () => { $('help').close(); if (b === 'bhelp') { this.keys0 ||= $('keys').innerHTML; $('keys').innerHTML = this.mode === 'dog' ? DOGKEYS(o.touch).map(([a, t]) => `<b>${a}</b><span>${t}</span>`).join('') : this.keys0; } $(d).showModal(); $(d).scrollTop = 0; }; $(d).addEventListener('click', e => { if (e.target === $(d) || e.target.closest('.x')) $(d).close(); }); }
    const F = $('bfull'), R = document.documentElement, ios = /iPhone|iPod/.test(navigator.userAgent) && !navigator.standalone && self === top; F.hidden = !document.fullscreenEnabled && !ios; F.onclick = () => ios && !document.fullscreenEnabled ? (F.textContent = '按分享，選加入主畫面') : (document.fullscreenElement ? document.exitFullscreen() : R.requestFullscreen()).catch(() => { F.hidden = true; }); document.addEventListener('fullscreenchange', () => { F.textContent = document.fullscreenElement ? '離開全螢幕' : '全螢幕'; });
    // 在戰機上拖曳就能轉著看
    let x = null; const gl = $('gl'); gl.addEventListener('pointerdown', e => { if (!$('menu').hidden && this.mode === 'fly') x = e.clientX; }); addEventListener('pointermove', e => { if (x === null) return; o.turn((e.clientX - x) / Math.min(innerWidth, 900) * 4.2); x = e.clientX; $('mdrag').hidden = true; }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { x = null; });
  }
  move(id, d, focus) { const L = [...$(id).querySelectorAll('button:not([aria-hidden])')], i = L.findIndex(b => b.getAttribute('aria-checked') === 'true'), b = L[(i + d + L.length) % L.length]; b.click(); if (focus) b.focus(); }
  strip(id, L) { const key = L.map(q => q[0]).join(); if (this[id + 'K'] === key) return; this[id + 'K'] = key; $(id).innerHTML = L.map(([k, c, n, r]) => `<button role="radio" data-j="${k}" data-f="${c}" aria-label="${n}，${NAT[c]}${r ? '，' + r : ''}"><img src="img/j_${k}.webp" alt="" width="320" height="140" draggable="false"><b>${n}</b></button>`).join(''); }
  // 換戰機時對手自動換到另一方
  duel(c) { const d = { ...this.dog, ...c }; if (side(d.me) === side(d.foe)) d.foe = side(d.me) === 'BLUE' ? 'j20' : 'f16v'; this.dog = d; this.o.store.set('dog', d); this.draw(); }
  // 選哪一方，練習也只開那一方的戰機
  own() {
    const S = this.side, L = Object.entries(this.o.jets).filter(q => !q[1].only && q[1].side === S).map(q => q[0]), K = DOGS.filter(k => ARSENAL[k].country === S); if (this.mode === 'field' && S === 'US') this.mode = 'fly';
    if (this.mode === 'fly' && L.length && !L.includes(this.jet)) { this.o.pickJet(L[0]); return true; } if (this.mode === 'dog' && !K.includes(this.dog.me)) { this.duel({ me: K[0] }); return true; }
  }
  set(k) { this.mode = k; if (!this.own()) this.draw(); }
  // 主線進度：看存檔走到哪一步
  steps() { const S = this.side, go = CMDS[S].go; $('steps').hidden = !SIDES[S]; if (!SIDES[S]) return go; const sv = this.o.store.get(saveKey(S), null), w = sv && sv.v === 1 && !sv.over ? new War(sv) : null, i = w ? w.step : 0, c = w?.clock; $('steps').innerHTML = SIDES[S].steps.map(([n, im], k) => `<li class="${k === i ? 'on' : k < i ? 'ok' : ''}"${k === i ? ' aria-current="step"' : ''} style="background-image:url(img/${im}.webp)"><i>${k + 1}</i><b>${n}</b></li>`).join(''); return w ? `接著打　第 ${c.day} 天 ${String(c.h).padStart(2, '0')}:00` : go; }
  check(id, a, v) { for (const b of $(id).querySelectorAll('button')) { const c = b.dataset[a] === v; b.setAttribute('aria-checked', c); b.tabIndex = c && !b.ariaHidden ? 0 : -1; if (c && (id === 'jets' || id === 'foes')) { const p = $(id); if (b.offsetLeft < p.scrollLeft || b.offsetLeft + b.offsetWidth > p.scrollLeft + p.clientWidth) p.scrollLeft = b.offsetLeft - 16; } } }
  draw(jet = this.jet, map = this.map, best = this.best) {
    this.jet = jet; this.map = map; this.best = best; const m = this.mode === 'cmd' ? CMDS[this.side] : MODES[this.mode], fly = this.mode === 'fly', dog = this.mode === 'dog', D = this.dog, info = k => [k, ARSENAL[k].country, tidy(ARSENAL[k].name)], J = this.o.jets[jet], bar = (n, x) => `<div><dt>${n}</dt><dd><i><u style="width:${Math.max(8, Math.min(100, x))}%"></u></i></dd></div>`;
    $('menu').dataset.mode = this.mode; $('menu').dataset.side = this.side; this.check('fac', 's', this.side); if (this.side === 'US') preload(MEDIA_US.gate); if (m.bg) $('mbg').style.backgroundImage = `url(${m.bg})`; live($('mbg'), m.bg); if (fly) this.strip('jets', Object.entries(this.o.jets).filter(q => !q[1].only && q[1].side === this.side).map(([k, j]) => [k, j.side, j.name, j.role])); if (dog) { this.strip('jets', DOGS.filter(k => ARSENAL[k].country === this.side).map(info)); this.strip('foes', DOGS.filter(k => side(k) !== side(D.me)).map(info)); } $('jets').hidden = $('maps').hidden = !fly && !dog; $('foes').hidden = $('vs').hidden = $('mine').hidden = !dog;
    { const on = this.mode !== 'cmd'; if ($('dlv').hidden === on) { $('dlv').hidden = !on; if (on) $('dlv').innerHTML = lever(getLevel(), { h: 1 }); } }
    for (const b of $('modes').children) b.disabled = b.dataset.o === 'field' && this.side === 'US';
    this.check('modes', 'o', this.mode); this.check('jets', 'j', dog ? D.me : jet); this.check('foes', 'j', D.foe); this.check('maps', 'm', dog ? D.map : map);
    $('mname').textContent = fly ? J.name : dog ? info(D.me)[2] : m.n; $('mrole').innerHTML = fly ? `<img src="${flagURL(J.side)}" alt="" width="24" height="16">${NAT[J.side]}　${J.role}` : dog ? `對決 <img src="${flagURL(ARSENAL[D.foe].country)}" alt="${NAT[ARSENAL[D.foe].country]}" width="24" height="16">${info(D.foe)[2]}<i class="sp"></i><br>180 秒內先擊落對手兩次獲勝` : m.t; $('spec').hidden = $('best').hidden = !fly;
    if (fly) $('spec').innerHTML = bar('速度', (J.speed - .7) * 240) + bar('機動', (J.turn - .7) * 215) + bar('耐久', J.hp / 1.3) + `<div class="w"><dt>掛載</dt><dd>${J.w[0]} ×${J.aam}、${J.w[1]} ×${J.asm}${J.guess ? '（鷹擊-15 為外界推測）' : ''}</dd></div><div class="w"><dt>${J.skill}</dt><dd>${J.skillInfo}</dd></div>`;
    $('best').textContent = best ? `最佳紀錄 ${best} 分` : ''; $('bprac').textContent = this.mode === 'cmd' ? '單場練習' : '回到主線'; $('go').innerHTML = this.mode === 'cmd' ? (t => `<b>${t.startsWith('接著打') ? '繼續主線' : '開始主線'}</b><small>${t}</small>`)(this.steps()) : fly ? (J.side === 'TW' ? '跑道起飛' : '彈射起飛') : m.go;
    this.o.demo(dog ? D : null);
  }
}
