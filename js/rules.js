// 多人房間的規則：網頁和伺服器共用，純資料
import { KIT, LV } from './aa-sim.js';
import { COKIND, RK } from './coop-sim.js';
import { T3, campOf } from './tri.js';
import { SK } from './street-co.js';
import { CITY } from './street-map.js';
export const VER = 17, T6 = ['b1', 'b2', 'b3', 'r1', 'r2', 'r3'], T8 = ['b1', 'b2', 'b3', 'b4', 'r1', 'r2', 'r3', 'r4'], T10 = ['b1', 'b2', 'b3', 'b4', 'b5', 'r1', 'r2', 'r3', 'r4', 'r5'], sideOf = r => T3.includes(r) ? campOf(r) : r?.[0] === 'r' ? 'RED' : 'BLUE';
export const PLACE = { taoyuan: '桃園機場', taichung: '台中', kaohsiung: '高雄', penghu: '澎湖' };
// 自由開房可以選的戰鬥
export const BATTLE = { land: { n: '地對空' }, sea: { n: '艦對空', m: { w: 'hs2', kind: 'air', j16: 6, j20: 1, ammo: 48, sea: 'ocean_d', where: '台灣海峽' } }, ship: { n: '艦對艦', m: { w: 'tuoS', kind: 'fleet', v: ['l', 'l', 'l', 'e', 'e'].map(t => ({ t, hp: 2 })), ammo: 24, sea: 'ocean_d', where: '台灣海峽' } }, tank: { n: '戰車對戰' }, air: { n: '空對空' }, all: { n: '海陸空' }, street: { n: '巷戰' }, tri: { n: '三方戰略' } };
// 海陸空可以選的戰場；花蓮、沖繩多一個潛艦崗位
export const JMAP = { west: '台灣西岸', hl: '花蓮', oki: '沖繩' };
// 選藍軍或紅軍的對戰
export const isVs = bt => bt === 'tank' || bt === 'air' || bt === 'all';
// 空對空：每方固定 WING 架在天上，全部 PLANES 架，座位順序就是機種
export const WING = 3, PLANES = 8, JETS = { BLUE: ['f16v', 'idf', 'm2000'], RED: ['j16', 'j15t', 'j20'] };
// 戰場設定：伺服器和網頁各建一份，要用同一組。p 是三方戰略中親自打的那一戰 { k, b, r }
export const fieldCfg = (bt, lv, p, map) => bt === 'all' ? { mode: 'DUEL_ONLY', joint: p || { map: map || 'west' }, lv } : p?.k === 'air' ? { mode: 'DUEL_ONLY', lv, h: () => 0, team: { jets: { BLUE: ['f16v', 'fa18e', 'f16v'], RED: ['j16', 'j16', 'j16'] }, wing: WING, n: { BLUE: p.b, RED: p.r }, time: 120 } } : p ? { mode: 'DUEL_ONLY', arm: true, raid: p.r, tanks: { m1a2t: Math.min(3, 1 + p.b), cm34: Math.min(2, Math.ceil(p.b / 2)) } } : bt === 'air' ? { mode: 'DUEL_ONLY', lv, h: () => 0, team: { jets: JETS, wing: WING, n: { BLUE: PLANES, RED: PLANES }, time: 240 } } : { mode: 'DUEL_ONLY', arm: true };
export const seatsOf = (bt, map) => bt === 'tri' ? T3 : bt === 'street' ? SK : bt === 'all' ? Object.hasOwn(JMAP, map) && map !== 'west' ? T10 : T8 : isVs(bt) ? T6 : RK, free = L => Object.fromEntries(L.map(r => [r, '']));
// 巷戰可以選的地方；主線帶進來的還有上岸人數、幾點
export const TOWN = Object.fromEntries(['raohe', 'dadao', 'tyst', 'tyap', 'nahast', 'nahalane'].map(k => [k, CITY[k].n]));
// 守住一個地方，下一場換下一個
export const nextTown = k => { const L = Object.keys(TOWN); return L[(L.indexOf(k) + 1) % L.length]; };
export const isTown = k => typeof k === 'string' && Object.hasOwn(CITY, k);
// 這一場能不能多人：空字串是可以，其他是原因
export const can = c => { const K = Object.hasOwn(KIT, c.w) && KIT[c.w]; return c.kind === 'shore' || !K ? '戰車請用「多人連線」開房間' : c.kind === 'bm' ? '彈道飛彈這一段只能自己打' : K.sup ? '劍翔這一段只能自己打' : K.only ? '改選飛彈，才能一起守' : ''; };
const num = (x, m = 99) => Math.min(m, Math.max(0, Math.floor(+x) || 0)), word = s => typeof s === 'string' && /^[a-z0-9_]{1,16}$/i.test(s) ? s : '';
// 主線戰鬥的內容：每一端都檢查。layOK(地點, 小戰場) 由網頁提供
export const mission = (m, layOK) => {
  if (!m || typeof m !== 'object' || !Object.hasOwn(KIT, m.w) || !COKIND.includes(m.kind) || can(m)) return null; let site = word(m.site), mini = word(m.mini); if (layOK) { if (!layOK(site)) site = ''; if (!site || !layOK(site, mini)) mini = ''; }
  const q = { w: m.w, kind: m.kind, n: num(m.n, 30), j16: num(m.j16, 20), j20: num(m.j20, 10), z8: num(m.z8, 20), ammo: num(m.ammo, 999), site, mini, shut: !!m.shut, sup: num(m.sup, 9), v: m.kind === 'fleet' && Array.isArray(m.v) ? m.v.slice(0, 12).map(q => ({ t: q?.t === 'e' ? 'e' : 'l', hp: Math.min(3, Math.max(0, +q?.hp || 0)) })) : [], sea: ['ocean', 'ocean_d', 'ocean_n'].includes(m.sea) ? m.sea : 'ocean_d', g20: !!m.g20, where: String(m.where || '').replace(/[<>&"']/g, '').slice(0, 16) };
  return (q.kind === 'fleet' ? q.v.some(e => e.hp > 0 && e.t === 'l') : (q.kind === 'air' ? q.j16 + q.j20 : q.n) > 0) ? q : null;
};
export const isLv = l => Object.hasOwn(LV, l);
