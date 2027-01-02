// 多人房間的規則：網頁和伺服器共用，純資料
import { KIT, LV } from './aa-sim.js';
import { COKIND, RK } from './coop-sim.js';
import { T3, campOf } from './tri.js';
import { SK } from './street-co.js';
import { CITY } from './street-map.js';
export const VER = 42, T6 = ['b1', 'b2', 'b3', 'r1', 'r2', 'r3'], T8 = ['b1', 'b2', 'b3', 'b4', 'r1', 'r2', 'r3', 'r4'], T10 = ['b1', 'b2', 'b3', 'b4', 'b5', 'r1', 'r2', 'r3', 'r4', 'r5'], sideOf = r => T3.includes(r) ? campOf(r) : r?.[0] === 'r' ? 'RED' : 'BLUE';
// 地對空守的地方：選哪一方就守那一方的。美軍守沖繩的基地；國軍以守為主、不打到對岸，所以紅軍守的是登陸後占住的灘頭、機場、漁港，國軍來反擊
export const PLACES = { TW: { taoyuan: '桃園機場', taichung: '台中', kaohsiung: '高雄', penghu: '澎湖' }, US: { kadena: '嘉手納跑道', kview: '嘉手納展望台', kcoast: '嘉手納海岸', naha: '那霸機場', iwakuni: '岩國基地', osan: '烏山基地' }, CN: { cnbeach: '海湖灘頭', cnair: '桃園機場', cnport: '竹圍漁港' } }, PLACE = { ...PLACES.TW, ...PLACES.US, ...PLACES.CN };
// 地對空用的飛彈
export const LANDW = { TW: 'tk3', US: 'pac3u', CN: 'hq9b' };
// 自由開房可以選的戰鬥
export const BATTLE = { land: { n: '地對空' }, sea: { n: '艦對空', m: { w: 'hs2', kind: 'air', j16: 6, j20: 1, ammo: 48, sea: 'ocean_d', where: '台灣海峽' } }, ship: { n: '艦對艦', m: { w: 'tuoS', kind: 'fleet', v: ['l', 'l', 'l', 'e', 'e'].map(t => ({ t, hp: 2 })), ammo: 24, sea: 'ocean_d', where: '台灣海峽' } }, tank: { n: '戰車對戰' }, air: { n: '空對空' }, all: { n: '海陸空' }, street: { n: '巷戰' }, tri: { n: '三方戰略' } };
// 海陸空可以選的戰場；花蓮、沖繩多一個潛艦崗位
export const JMAP = { west: '台灣西岸', hl: '花蓮', oki: '沖繩' };
// 選藍軍或紅軍的對戰
export const isVs = bt => bt === 'tank' || bt === 'air' || bt === 'all';
// 空對空：每方固定 WING 架在天上，全部 PLANES 架，座位順序就是機種
export const WING = 3, PLANES = 8, JETS = { BLUE: ['f16v', 'idf', 'm2000'], RED: ['j16', 'j15t', 'j20'] }, JETU = ['fa18e', 'f35c', 'f15ex'];
// 選哪一方，就只用那一方自己的裝備。nat：房主選的 TW 台灣、US 美國、CN 紅軍
export const NATS = ['TW', 'US', 'CN'], PLAYS = { TW: Object.keys(BATTLE), US: Object.keys(BATTLE), CN: Object.keys(BATTLE) }, MAPS = { TW: ['west', 'hl'], US: ['hl', 'oki'], CN: ['west', 'hl', 'oki'] };
// 藍軍這一場用哪一國的裝備；海陸空每個崗位由哪一國操作（不是自己的崗位由電腦打）
const POSTNAT = { hl: { TW: '134', US: '125' }, oki: { US: '1235' } };
export const blueOf = R => R.nat === 'US' || R.bt === 'all' && R.map === 'oki' ? 'US' : 'TW', seatOk = (R, r) => R.bt === 'tank' && R.story && R.sd ? sideOf(r) === R.sd : R.bt !== 'all' || sideOf(r) === 'RED' || (POSTNAT[R.map]?.[blueOf(R)] || '12345').includes(r[1]), hostOk = (R, r) => !!R.story || (R.bt === 'tri' ? r === R.nat : !isVs(R.bt) || sideOf(r) === (R.nat === 'CN' ? 'RED' : 'BLUE')), jetsOf = nat => ({ ...JETS, BLUE: nat === 'US' ? JETU : JETS.BLUE });
// 空戰每個位子開哪一種戰機：自己選，同一種可以好幾個人開；沒選的照順序排
export const jetsFor = R => { const J = jetsOf(blueOf(R)), q = f => [1, 2, 3].map(i => { const k = R.jets?.[(f === 'RED' ? 'r' : 'b') + i]; return J[f].includes(k) ? k : J[f][i - 1]; }); return { BLUE: q('BLUE'), RED: q('RED') }; };
// 軍艦的兩種戰鬥：美軍用伯克級，紅軍用 055；055 打的是要開進花蓮的美軍運補船隊
const SHIPW = { US: { sea: ['sm2u'], ship: ['sm6u'] }, CN: { sea: ['hq9s'], ship: ['yj18s', '花蓮外海'] } };
export const natM = (bt, nat) => { const m = BATTLE[bt].m, q = m && SHIPW[nat]?.[bt]; return q ? { ...m, w: q[0], where: q[1] || m.where } : m; };
// 連續打：共 ROUNDS 場，守住就進下一場，敵軍一場比一場多。rd 第幾場（0 開始）、f 哪一方加兵。兩邊都有真人就不加，人數要公平
// ch：0 只打一場、1 連打 ROUNDS 場、2 巷戰一路打下去，加兵加到第 TOP 場為止
export const TOP = 20, FAR = 99, chOf = (bt, v) => bt === 'street' ? v === 2 ? 2 : 1 : v ? 1 : 0;
export const ROUNDS = 5, MANY = 2, grow = R => { const S = Object.entries(R.seats).filter(([, id]) => id).map(([r]) => sideOf(r)), b = S.includes('BLUE'), r = S.includes('RED'); return { rd: R.ch && !R.story && R.bt !== 'tri' && !(isVs(R.bt) && b && r) ? Math.min(R.rd, TOP) : 0, nat: isVs(R.bt) ? blueOf(R) : 'TW', f: isVs(R.bt) && r && !b ? 'BLUE' : 'RED', ...(R.bt === 'air' && { jets: jetsFor(R) }) }; };
// 敵人變多時，每一個的火力稍微收一點，最後一場才有機會贏
export const EASE = { air: .86, all: .93 };
// 軍艦的兩種戰鬥：每場多幾架、幾艘，飛彈也多補一些
export const more = (m, rd) => !m || !rd ? m : m.kind === 'fleet' ? { ...m, v: [...m.v, ...Array.from({ length: rd }, (_, i) => ({ t: i % 2 ? 'e' : 'l', hp: 2 }))], ammo: m.ammo + rd * 4 } : { ...m, j16: m.j16 + rd, j20: m.j20 + (rd >> 1), ammo: m.ammo + rd * 6 };
// 戰場設定：伺服器和網頁各建一份，要用同一組。up 是連續打的加兵。p 是三方戰略中親自打的那一戰 { k, b, r }
export const fieldCfg = (bt, lv, p, map, up = { rd: 0 }) => bt === 'all' ? { mode: 'DUEL_ONLY', joint: p || { map: map || 'west', up }, lv } : p?.k === 'air' ? { mode: 'DUEL_ONLY', lv, h: () => 0, team: { jets: { BLUE: ['f16v', 'fa18e', 'f16v'], RED: ['j16', 'j16', 'j16'] }, wing: WING, n: { BLUE: p.b, RED: p.rn || p.r }, time: 120 } } : p ? { mode: 'DUEL_ONLY', arm: true, raid: p.rn || p.r, hx: p.hx || 0, nd: p.nd || 0, tanks: { m1a2t: Math.min(3, 1 + p.b), cm34: Math.min(2, Math.ceil(p.b / 2)) } } : bt === 'air' ? { mode: 'DUEL_ONLY', lv, h: () => 0, team: { jets: up.jets || jetsOf(up.nat), wing: WING, n: { BLUE: PLANES + (up.f === 'BLUE' ? up.rd : 0), RED: PLANES + (up.f === 'RED' ? up.rd : 0) }, time: 240 + up.rd * 15 } } : { mode: 'DUEL_ONLY', arm: true, up, ...(up.nat === 'US' ? { own: 'US', map: 'oki' } : { own: 'TW' }) };
export const seatsOf = (bt, map) => bt === 'tri' ? T3 : bt === 'street' ? SK : bt === 'all' ? Object.hasOwn(JMAP, map) && map !== 'west' ? T10 : T8 : isVs(bt) ? T6 : RK, free = L => Object.fromEntries(L.map(r => [r, '']));
// 巷戰可以選的地方；主線帶進來的還有上岸人數、幾點
// 選哪一方就打那一方的：台灣守自己的城市，美軍守沖繩，紅軍占住台灣的路口、擋國軍反攻
export const TOWNS = { TW: ['raohe', 'dadao', 'tyst', 'typz', 'tyap'], US: ['nahast', 'nahalane'], CN: ['cn_tyst', 'cn_typz', 'cn_tyap', 'cn_raohe', 'cn_dadao'] };
// 守住一個地方，下一場換下一個
export const nextTown = k => { const L = Object.values(TOWNS).find(q => q.includes(k)) || TOWNS.TW; return L[(L.indexOf(k) + 1) % L.length]; };
export const isTown = k => typeof k === 'string' && Object.hasOwn(CITY, k);
// 這一場能不能多人：空字串是可以，其他是原因
export const can = c => { const K = Object.hasOwn(KIT, c.w) && KIT[c.w]; return c.kind === 'shore' ? '' : !K ? '到「選玩法」找朋友' : K.sup ? '劍翔這一段只能自己打' : K.only ? '改選飛彈，才能一起守' : ''; };
const num = (x, m = 99) => Math.min(m, Math.max(0, Math.floor(+x) || 0)), word = s => typeof s === 'string' && /^[a-z0-9_]{1,16}$/i.test(s) ? s : '';
// 主線戰鬥的內容：每一端都檢查。layOK(地點, 小戰場) 由網頁提供
// 主線的戰車戰：side 哪一方、n 只打上岸的那幾輛（0 是整個灘頭）、lim 最多放過幾輛、p 局勢讓紅軍強多少、m1 cm m60 我軍有幾輛
const tankM = (m, layOK) => { let site = word(m.site), mini = word(m.mini); if (layOK) { if (!layOK(site)) site = ''; if (!site || !layOK(site, mini)) mini = ''; } const q = { k: 'tank', side: m.side === 'RED' ? 'RED' : 'BLUE', n: num(m.n, 20), lim: num(m.lim, 20), nd: Math.min(1, Math.max(0, +m.nd || 0)), p: Math.min(1.6, Math.max(.6, +m.p || 1)), m1: num(m.m1, 3), cm: num(m.cm, 3), m60: num(m.m60, 4), site, mini, more: Math.max(-3, Math.min(3, Math.round(+m.more || 0))), shut: !!m.shut, where: String(m.where || '').replace(/[<>&"']/g, '').slice(0, 16) }; /* 三個人都要有車開 */ if (q.n && q.m1 + q.cm + q.m60 < 3) q.cm = 3 - q.m1 - q.m60; return q; };
// 兩個人打，登陸車多六成，三個人多一倍半；打完照比例折回地圖上的數量
export const raidN = (m, n) => Math.round(m.n * ([1, 1, 1.6, 2.5][n] || 1));
export const storyTank = (m, lv, co = { n: 1, q: 1 }) => m.n ? { mode: 'DUEL_ONLY', arm: true, co, lv, bias: { BLUE: .46, RED: +(2 * m.p).toFixed(3) }, raid: raidN(m, co.n), nd: m.nd || .35, own: 'TW', gap: m.mini === 'kbeach' ? 50 : m.site === 'taipei' ? 120 : 230, tanks: { m1a2t: m.m1, cm34: m.cm, ...(m.m60 && { m60a3: m.m60, z: 400 }) } } : { ...fieldCfg('tank', 'mid', null, '', { rd: 0, nat: 'TW', f: 'RED' }), more: m.more || 0 };
export const mission = (m, layOK) => {
  if (m?.k === 'tank') return tankM(m, layOK);
  if (!m || typeof m !== 'object' || !Object.hasOwn(KIT, m.w) || !COKIND.includes(m.kind) || can(m)) return null; let site = word(m.site), mini = word(m.mini); if (layOK) { if (!layOK(site)) site = ''; if (!site || !layOK(site, mini)) mini = ''; }
  const q = { w: m.w, kind: m.kind, n: num(m.n, 30), j16: num(m.j16, 20), j20: num(m.j20, 10), z8: num(m.z8, 20), ammo: num(m.ammo, 999), site, mini, shut: !!m.shut, sup: num(m.sup, 9), v: m.kind === 'fleet' && Array.isArray(m.v) ? m.v.slice(0, 12).map(q => ({ t: q?.t === 'e' ? 'e' : 'l', hp: Math.min(3, Math.max(0, +q?.hp || 0)) })) : [], sea: ['ocean', 'ocean_d', 'ocean_n'].includes(m.sea) ? m.sea : 'ocean_d', g20: !!m.g20, cj: m.cj ? 1 : 0, where: String(m.where || '').replace(/[<>&"']/g, '').slice(0, 16) };
  return (q.kind === 'fleet' ? q.v.some(e => e.hp > 0 && e.t === 'l') : (q.kind === 'air' ? q.j16 + q.j20 : q.n) > 0) ? q : null;
};
export const isLv = l => Object.hasOwn(LV, l);
