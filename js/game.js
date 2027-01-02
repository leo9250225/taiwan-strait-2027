import { keyTags, KEYJ } from './keytag.js';
import { lvN } from './scale.js';
import { foe as foeN, seeAs } from './side.js';
import { keepSound } from './wake.js';
import { dkm, zoom, airK } from './reach.js';
import { card } from './guide.js';
import { noZoom } from './nozoom.js';
import { fastTap, pressFx, holder, toggles, HOLD } from './tap.js';
import * as NOW from './now.js';
import { turnTip } from './media.js';
import * as THREE from 'three';
import { Ambient } from './ambient.js';
import { EffectComposer } from '../vendor/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/postprocessing/RenderPass.js';
import { ShaderPass } from '../vendor/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from '../vendor/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/postprocessing/OutputPass.js';
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js';
import * as A from './aircraft.js';
import * as FL from './fleet.js';
import { noiseTex, Particles, Tracers, Ribbon } from './fx.js';
import { World, MAPS } from './world.js';
import { crash } from './crash.js';
import { Hunt, need as lockS, CLOSER } from './hunt.js';
import { MIR } from './mirror.js';
import { Lobby } from './lobby.js';
import { ARSENAL } from './arsenal.js';
import { Campaign } from './campaign.js';
import { Command } from './command.js';
import { kc46 } from './air.js';
import './twjets.js';
import { flying } from './photo-msl.js';
import { BODY } from './photo-units.js';
import { buildSongshan } from './songshan.js';
import { makeMission } from './blue.js';
import { Field } from './field.js';
import { Coop } from './coop.js';
import { loading } from './media.js';
import { IC } from './icons.js';
import { inset } from './inset.js';
import { getLevel } from './lever.js';
import { LV as LVN } from './aa-sim.js';
import { pausePage, knob } from './pause.js';
import { aimRing, rNum, ident, drawTag, drawAlly, drawOwn, drawKill, wordOf, modelOf } from './tags.js';

const $ = i => document.getElementById(i), V3 = THREE.Vector3, v = (x, y, z) => new V3(x, y, z), rnd = (a = 1, b) => b === undefined ? (Math.random() - .5) * 2 * a : a + Math.random() * (b - a);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const touch = matchMedia('(pointer:coarse)').matches; document.body.classList.add('tc', touch ? 'tp' : 'pc');
let CAMP; const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('fs_' + k)) ?? d; } catch { return d; } }, set(k, x) { try { localStorage.setItem('fs_' + k, JSON.stringify(x)); } catch { } } };

/* ---------- 渲染 ---------- */
const R = new THREE.WebGLRenderer({ canvas: $('gl'), powerPreference: 'high-performance' });
R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .8, 34000); let pr = Math.min(devicePixelRatio, touch ? 1.4 : 1.6);
const comp = new EffectComposer(R, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: touch ? 2 : 4 }));
const rpass = new RenderPass(scene, cam); comp.addPass(rpass);
// 手機 GPU 偶爾會算出 NaN／無限大的像素，光暈模糊後會讓整個畫面變黑。先用鄰近像素補掉
const clean = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform highp sampler2D tDiffuse;
  bool ok(vec3 c){uvec3 b=floatBitsToUint(c)&uvec3(0x7f800000u);return b.x!=0x7f800000u&&b.y!=0x7f800000u&&b.z!=0x7f800000u;}
  void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(tDiffuse,0)-1;vec3 c=texelFetch(tDiffuse,p,0).rgb;
    if(!ok(c)){vec3 s=vec3(0.);float n=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec3 q=texelFetch(tDiffuse,clamp(p+ivec2(x,y),ivec2(0),m),0).rgb;if(ok(q)){s+=clamp(q,0.,64.);n+=1.;}}c=n>0.?s/n:vec3(0.);}
    gl_FragColor=vec4(clamp(c,0.,64.),1.);}` }); comp.addPass(clean);
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .42, .55, 1.15); comp.addPass(bloom); comp.addPass(new OutputPass()); { const r = comp.render.bind(comp); comp.render = d => { r(d); MIR.draw(R, rpass.scene); }; }
const ov = $('ov'), o2 = ov.getContext('2d'), mp = $('map').getContext('2d'); let W, H;
function size() { W = innerWidth; H = innerHeight; document.documentElement.style.setProperty('--ch', H + 'px'); R.setPixelRatio(pr); R.setSize(W, H, false); comp.setPixelRatio(pr); comp.setSize(W, H); cam.aspect = W / H; cam.updateProjectionMatrix(); CAMP?.size(W / H); const d = Math.min(2, devicePixelRatio); ov.width = W * d; ov.height = H * d; o2.setTransform(d, 0, 0, d, 0, 0); }
addEventListener('resize', size);

/* ---------- 聲音 ---------- */
const snd = { on: store.get('snd', true), init() {
  if (this.c) return this.wake(); this.open(); }, wake() { this.c.resume(); }, open() {
  const old = this.c; try { old?.close().catch(() => { }); const c = this.c = new (window.AudioContext || webkitAudioContext)(); this.m = c.createGain(); this.m.gain.value = this.on ? .5 : 0; const cp = c.createDynamicsCompressor(); this.m.connect(cp).connect(c.destination);
    c.onstatechange = () => this.cut?.(c); let b = this.nb; if (!b) { b = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const e = this.e = c.createBufferSource(); e.buffer = b; e.loop = true; this.ef = c.createBiquadFilter(); this.ef.type = 'lowpass'; this.ef.frequency.value = 300; this.eg = c.createGain(); this.eg.gain.value = 0; e.connect(this.ef).connect(this.eg).connect(this.m); e.start(); } catch { } },
  noise(t, f0, f1, g, q = .7, type = 'lowpass') { const c = this.c; if (!c || !this.on) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(), n = c.currentTime; s.buffer = this.nb; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, n); f.frequency.exponentialRampToValueAtTime(f1, n + t); a.gain.setValueAtTime(g, n); a.gain.exponentialRampToValueAtTime(.001, n + t); s.connect(f).connect(a).connect(this.m); s.start(n, Math.random()); s.stop(n + t); },
  tone(f, t, g = .1, type = 'square') { const c = this.c; if (!c || !this.on) return; const o = c.createOscillator(), a = c.createGain(), n = c.currentTime; o.type = type; o.frequency.value = f; a.gain.setValueAtTime(g, n); a.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(a).connect(this.m); o.start(); o.stop(n + t); },
  boom(d) { this.noise(1.8, 900 / (1 + d / 900), 40, clamp(1.4 - d / 3500, .1, 1.3)); }, gun() { this.noise(.09, 2400, 500, .4); }, shoot() { this.noise(1.3, 500, 3800, .5, .8, 'bandpass'); },
  engine(th, ab) { if (!this.eg) return; const n = this.c.currentTime; this.eg.gain.setTargetAtTime(th * .22 + (ab ? .22 : 0), n, .15); this.ef.frequency.setTargetAtTime(220 + th * 700 + (ab ? 500 : 0), n, .15); }
};

/* ---------- 場景 ---------- */
A.initMats(); const noise = noiseTex(256), fx = new Particles(scene, noise, touch ? 1500 : 2600), tr = new Tracers(scene);
let world, mapId = store.get('map', 'kinma'), jetId = store.get('jet', 'f16v'); if (!store.get('lead', 0)) { store.set('lead', 1); store.set('jet', jetId = 'f16v'); } if (!MAPS[mapId] || MAPS[mapId].hidden) mapId = 'kinma'; if (!A.JETS[jetId]) jetId = 'f16v';
const pm = new THREE.PMREMGenerator(R); let envRT;
function envOf(world) { const s = new THREE.Scene(), d = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: 1, uniforms: world.u, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: world.dome.material.fragmentShader.replace(/c\+=sunC\*smoothstep\([^;]*;/, 'if(v.y<0.)c=mix(c,vec3(.02,.05,.08),.8);') })); s.add(d); return pm.fromScene(s, .02); }
function setMap(id) { mapId = id; if (!MAPS[id].hidden) store.set('map', id); fx.p.length = 0; world?.dispose(); world = new World(scene, id, noise, touch); R.toneMappingExposure = world.cfg.exp; envRT?.dispose(); envRT = envOf(world); scene.environment = envRT.texture; scene.environmentIntensity = .75 * world.cfg.amb; }
setMap(mapId);
// 三個陣營的起降基地：福建艦、喬治·華盛頓號、台灣空軍基地。用到才建
let ship, dY, escorts = [], hm, far = 0;
const wakeM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { nz: { value: noise }, time: world.u.time }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D nz;uniform float time;varying vec2 u;void main(){float t=1.-u.y;float e=abs(u.x-.5)*2.;float w=.26+t*.42;float n=texture2D(nz,vec2(u.x*1.3,u.y*3.+time*.03)).g*.6+texture2D(nz,vec2(u.x*4.,u.y*9.+time*.07)).r*.4;float a=(smoothstep(w,w*.6,e)*.45+smoothstep(.12,0.,abs(e-w*.86))*.6)*smoothstep(.3,.72,n+.12)*pow(clamp(1.-t,0.,1.),1.7)*smoothstep(0.,.05,t);gl_FragColor=vec4(vec3(.8,.87,.9),a*.8);}' });
function wake(p, w, l, z) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), wakeM); m.rotation.x = -Math.PI / 2; m.position.set(0, .5, z + l / 2); m.renderOrder = 1; p.add(m); }
const parkJ = (g, id, x, z, r, y) => { const j = A.JETS[id].build(); j.root.position.set(x, y + j.gearH, z); j.root.rotation.y = r; j.folds.forEach(f => f.g.rotation.z = f.s * 2.05); j.burners.forEach(b => b.visible = false); j.hook.visible = false; g.add(j.root); };
const LAND = new Set(['j16', 'j20', 'su35']), WORDS = { CN: { to: '返艦', on: '著艦', home: '航艦', go: '彈射', deck: '平安降回甲板', man: { launch: '電磁彈射起飛' } }, US: { to: '返艦', on: '著艦', home: '航艦', go: '彈射', deck: '平安降回甲板', man: { launch: '蒸汽彈射起飛' } }, TW: { to: '返場', on: '降落', home: '基地', go: '起飛', deck: '平安降回跑道', man: { launch: '跑道起飛', fold: 0, land: '跑道降落', refuel: 0 } } };
const HOMES = {}, buildHome = side => {
  const g = new THREE.Group(), s = side === 'TW' ? buildSongshan(touch) : side === 'US' ? FL.buildWashington(touch ? 14 : 24) : FL.buildFujian(touch ? 14 : 24), E = []; g.add(s); scene.add(g);
  if (side !== 'TW') { wake(s, 190, 900, -165); [[-330, -260], [360, 40]].forEach(([x, z], i) => { const d = side === 'US' ? FL.UNITS[i ? 'mccampbell' : 'shoup'].build() : i ? FL.RED.s052('172') : FL.RED.s055('101'); d.position.set(x, 0, z); g.add(d); wake(d, 80, 420, -80); E.push({ m: d, cd: rnd(4, 12) }); }); parkJ(s, side === 'US' ? 'fa18e' : 'j15t', 26, side === 'US' ? 90 : 78, -1.3, s.deckY); parkJ(s, side === 'US' ? 'f35c' : 'j15t', 26, side === 'US' ? 109 : 103, -1.3, s.deckY); }
  return { g, s, E, side };
};
// 遠方基地：台灣、美國從戰區外起飛，升空後再切進戰場
function setHome(side, f) { const h = HOMES[side] ||= buildHome(side); for (const k in HOMES) HOMES[k].g.visible = k === side; hm = h; far = f ? 14000 : 0; h.g.position.z = far; ship = h.s; dY = ship.deckY; escorts = h.E; if (G.mode === 'menu') G.t = 0; }
const at = q => q.clone().add(v(0, 0, far)), W_ = () => WORDS[hm.side], home = () => { const s = A.JETS[jetId].side; return s === 'JP' || jetId === 'f15ex' || LAND.has(jetId) ? 'TW' : s; };
const mslMat = A.M.plain, mslG = A.missileGeo(4.2, .16), mslBig = A.missileGeo(6.4, .3, '#dfe2e3');

/* ---------- 玩家座機 ---------- */
let G = { mode: 'menu', t: 0 }, jet, P; const custom = {}; const rib = [new Ribbon(scene), new Ribbon(scene)];
function setJet(id, tmp) {
  jetId = id; if (!tmp) store.set('jet', id); if (G.mode === 'menu' || !hm || hm.side !== home()) setHome(home(), home() === 'TW'); if (jet) scene.remove(jet.holder);
  jet = A.JETS[id].build(); jet.id = id; jet.holder = new THREE.Group(); jet.holder.add(jet.root); scene.add(jet.holder); applyCustom(); jet.fold = jet.folds.length || jet.cust ? 1 : 0; jet.gearK = 1; jet.bayK = 0; jet.hookK = 0; pose();
}
function applyCustom() { const c = custom[jetId]; if (!c) return; jet.root.children.forEach(o => { if (!jet.burners.includes(o) && o !== jet.gear) o.visible = false; }); if (jet.gear) jet.gear.visible = true; jet.folds = []; jet.doors = null; jet.root.add(c.g); jet.cust = c.g; }
function pose() { for (const f of jet.folds) f.g.rotation.z = f.s * 2.05 * jet.fold; jet.gear.visible = jet.gearK > .02; jet.gear.scale.y = Math.max(.02, jet.gearK); jet.gear.position.y = -(1 - jet.gearK) * .6; jet.hook.rotation.x = .02 + jet.hookK * .62; if (jet.doors) { for (const d of jet.doors) d.g.rotation.z = d.s * 1.75 * jet.bayK; jet.inside.visible = jet.bayK > .1; } }
function burn(k) { jet.burners.forEach(b => { b.children[0].visible = k > .05; b.flame.visible = k > .05; b.flame.scale.y = .25 + k * .85; b.flame.position.z = b.baseZ + b.len * b.flame.scale.y / 2; }); }

/* ---------- 遊戲狀態 ---------- */
let foes = [], msl = [], flares = [], shake = 0, slow = 1, paused = false; const HT = new Hunt(), trail = new Ribbon(scene, 60, .6); HT.duo = store.get('duo', true);
const MAN = [['launch', '電磁彈射起飛'], ['cruise', '高空巡航'], ['alpha', '大仰角拉起', '1'], ['fold', '機翼展開整備'], ['land', '阻攔著艦', 'L'], ['skim', '超低空掠海', '2'], ['bank', '九十度急轉', '3'], ['inv', '倒飛', '4'], ['refuel', '空中加油', 'R'], ['weapon', '飛彈接戰', 'F'], ['brk', '編隊解散', '5'], ['zoom', '垂直躍升', '6']];
// 戰機出擊難度：rate 全場飛彈間隔、cd 單架飛彈間隔、trk 飛彈追蹤力、dmg 玩家受傷、gap 敵機機砲間隔、aim 機砲散布、turn 敵機轉彎、fl 熱焰彈成功率、re 反艦飛彈用完後幾秒補一枚（沒有就要自己返航）。架數三級都一樣；主線任務也照難度
const FLV = {
  easy: { rate: 2.5, cd: 1.95, trk: .72, dmg: .39, gap: 2, aim: 1.7, turn: .85, fl: 1, re: 7 },
  mid: { rate: 1.9, cd: 1.5, trk: .85, dmg: .31, gap: 1.2, aim: 1.15, turn: 1, fl: .92, re: 9 },
  hard: { rate: 1.5, cd: 1.2, trk: .95, dmg: .39, gap: .85, aim: .9, turn: 1.12, fl: .85, re: 14 }
}, FLM = { // 主線任務一場只有兩三波，敵機打得比較兇
  easy: { rate: 1.7, cd: 1.5, trk: .85, dmg: .62, gap: 1.6, aim: 1.4, turn: .92, fl: .95 },
  mid: { rate: 1.05, cd: 1.05, trk: 1, dmg: .96, gap: 1.1, aim: 1.1, turn: 1, fl: .9 },
  hard: { rate: .78, cd: .85, trk: 1.12, dmg: 1.15, gap: .85, aim: .9, turn: 1.12, fl: .82 }
}, bestKey = () => jetId + mapId + { easy: '_easy', mid: '', hard: '_hard' }[getLevel()];
const WAVES = {
  sea: [{ f: 3 }, { f: 2, s: 2 }, { f: 5 }, { f: 3, s: 3 }, { f: 4, s: 2, boss: 'ship' }],
  city: [{ f: 2, h: 3 }, { f: 5 }, { f: 3, h: 4 }, { f: 4, b: 2 }, { f: 4, h: 2, b: 1, boss: 'big' }]
};
let TG = null; const key = {}, stick = { x: 0, y: 0 }, mouse = { x: 0, y: 0, on: false }; let fire = false, lastDone = {};
function done(k) { if (!G.man || G.man[k] || W_().man[k] === 0) return; G.man[k] = 1; G.pts += 25; drawMan(); feed(`動作完成　${MANS().find(m => m[0] === k)[1]}　+25`); snd.tone(880, .12, .06, 'sine'); }
const MANS = () => { const w = W_().man; return MAN.filter(m => w[m[0]] !== 0).map(m => w[m[0]] ? [m[0], w[m[0]], m[2]] : m); };
function drawMan() { const n = Object.keys(G.man).length, L = MANS(); G.mn = n + '/' + L.length; $('manc').textContent = '飛行動作 ' + G.mn; $('pausedk').lastElementChild.textContent = '動作 ' + G.mn; $('manl').innerHTML = L.map(m => `<li data-k="${m[2] || ''}" class="${G.man[m[0]] ? 'ok' : ''}"><span>${m[1]}</span><kbd>${G.man[m[0]] ? '✓' : m[2] || ''}</kbd></li>`).join(''); }
// 魚雷結果的大字卡：ok 打中、dots 已打中／需要次數
$('banner').insertAdjacentHTML('afterend', '<div id="tres" class="tres" role="status"></div>'); const verdict = (...a) => card($('tres'), ...a);
let banT; function banner(t, good, sub) { const b = $('banner'); b.textContent = t; if (sub) { const s = document.createElement('small'); s.textContent = sub; b.append(s); } b.className = 'on' + (good ? ' good' : ''); clearTimeout(banT); banT = setTimeout(() => b.className = good ? 'good' : '', 2300); }
function feed(t) { const p = document.createElement('p'); p.textContent = t; $('feed').prepend(p); while ($('feed').children.length > (touch ? 1 : 5)) $('feed').lastChild.remove(); setTimeout(() => p.remove(), touch ? 3000 : 5000); }
let tipT; function tip(t, s = 5) { $('tip').textContent = t; NOW.note(t, s); clearTimeout(tipT); if (s) tipT = setTimeout(() => $('tip').textContent = '', s * 1000); }
const fade = f => { $('fade').classList.add('on'); setTimeout(() => { f(); setTimeout(() => $('fade').classList.remove('on'), 120); }, 420); };

const later = (s, f) => (G.q ||= []).push({ s, f });
function clearAll() { o2.clearRect(0, 0, W, H); foes.forEach(f => scene.remove(f.m)); msl.forEach(m => scene.remove(m.m)); foes = []; msl = []; flares = []; G.m?.dispose(); hold = false; $('choice').hidden = true; tr.l.length = 0; fx.p.length = 0; if (G.tanker) scene.remove(G.tanker); if (G.wing) scene.remove(G.wing.m); rib.forEach(r => r.clear()); HT.reset(); MIR.clear(); trail.clear(); trail.m.visible = false; }
function toMenu() { clearAll(); G = { mode: 'menu', t: 0 }; paused = false; { const id = store.get('jet', 'f16v'); setJet(A.JETS[id] ? id : jetId); } $('menu').hidden = false; $('hud').hidden = $('end').hidden = $('paused').hidden = true; $('mis').hidden = true; if (MAPS[mapId].hidden) { setMap('kinma'); wakeM.uniforms.time = world.u.time; } tip('', 0); $('warn').textContent = ''; drawMenu(); snd.engine(0); slow = 1; }
const asw = () => A.JETS[jetId].asw, hunted = () => asw() ? [] : foes;
function start(mis) {
  snd.init(); clearAll(); setJet(mis?.kind === 'hunt' ? mis.side === 'US' ? 'p8a' : 'p3c' : mis?.jet && A.JETS[mis.jet] ? mis.jet : A.JETS[jetId].only ? store.get('jet', 'f16v') : jetId, 1); setHome(home(), mis ? mis.home : home() === 'TW'); const J = A.JETS[jetId];
  P = { pos: at(ship.cat).add(v(0, jet.gearH, 0)), yaw: 0, pitch: 0, roll: 0, spd: 0, hp: J.hp, fuel: 100, aam: J.aam, asm: J.asm, fl: 6, gunCd: 0, mCd: 0, skCd: 0, sk: 0, heat: 0, man: null, ox: 0, oz: 0, ab: 0, inv: 0, dir: v(0, 0, -1), alive: true, g: 0 };
  G = { mode: 'deck', t: 0, pts: 0, epts: 0, kills: 0, wave: -1, man: {}, sn: {}, nextW: 0, cruise: 0, lock: null, lockT: 0, refCd: 0, amb: 2, emCd: 6, force: home() === 'CN' ? 'us' : 'red', waves: WAVES[mapId] || WAVES.sea, rate: 1, L: (mis ? FLM : FLV)[getLevel()], ln: mis ? '' : LVN[getLevel()].n }; seeAs(J.side === 'CN', mis ? 'TW' : 'US');
  camP.copy(P.pos).add(v(9, 5, 27)); camL.copy(P.pos).add(v(0, 1.5, -14)); $('mis').hidden = !mis; if (mis) setupMission(mis);
  $('menu').hidden = $('end').hidden = true; $('hud').hidden = false; $('launch').hidden = false; drawMan(); TB.skill && (TB.skill.lastElementChild.textContent = J.skill.slice(-2), $('btns').classList.toggle('sv', J.sk === 'salvo'), $('btns').classList.toggle('asw', !!J.asw), TB.msl.lastElementChild.textContent = J.asw ? '魚雷' : '飛彈', TB.hard.lastElementChild.textContent = J.asw ? '找潛艦' : '追敵', J.asw && (TB.msl.style.setProperty('--ti', `url("${new URL(`img/i_${J.tp[0]}.webp`, document.baseURI).href}")`)));
  $('launch').textContent = W_().go; tip(ship.runway ? touch ? '按「起飛」滑行升空。' : '按空白鍵或「起飛」滑行升空。' : touch ? '機翼展開後，按「彈射」起飛。' : '機翼展開後，按空白鍵或「彈射」起飛。', 0);
}
function launch() { if (G.mode !== 'deck' || jet.fold > .05) return; if (!ship.runway) done('fold'); G.mode = 'cat'; G.t = 0; $('launch').hidden = true; tip('', 0); snd.noise(2.6, 300, 2600, .9); }

/* ---------- 敵軍 ---------- */
const TYPES = { f: { hp: 34, r: 12, pt: 60, spd: 150, turn: .62 }, h: { hp: 26, r: 12, pt: 45, spd: 42, turn: .5 }, s: { sf: 1, hp: 150, r: 46, pt: 140, spd: 9, turn: .02 }, b: { hp: 170, r: 26, pt: 150, spd: 95, turn: .12 } };
function spawn(k, i, boss, id) {
  const F = FL.FORCES[G.mis?.force || G.force][k], U = FL.UNITS[id || k === 'f' && G.m?.type?.() || F[(G.sn[k] = (G.sn[k] ?? -1) + 1) % F.length]], T = { ...TYPES[k], ...(U.hp && { hp: U.hp }), ...(U.spd && { spd: U.spd }) }, m = U.build(), e = { k, T, U, n: U.n + (boss && k === 's' ? '（旗艦）' : ''), hp: T.hp * (boss ? 2.6 : 1), r: U.r || T.r, m, yaw: 0, pitch: 0, roll: 0, vel: v(0, 0, 0), cd: rnd(3, 9), gcd: rnd(1, 3), brk: 0, boss, ph: rnd(9), scale: 1 };
  e.max = e.hp; const city = mapId === 'city', a = i * 1.3 - 1.4;
  if (k === 's') m.position.set(city ? -1200 + i * 900 : [-700, 700, -1700, 1900, 100][i % 5], 0, city ? -1500 : -2050 - (i % 3) * 420);
  else { const d = k === 'h' ? 0 : 900; m.position.set(P.pos.x * .3 + a * 620, k === 'h' ? 380 + i * 50 : k === 'b' ? 800 + i * 90 : 560 + i * 70, (city ? -3500 : -3300) - (city ? d * .5 : d) - Math.abs(a) * 220); m.position.y = Math.max(m.position.y, world.h(m.position.x, m.position.z) + 160); }
  if (k === 'f' && !G.mis) { const y = P.yaw + a * .2, d = 2300 + Math.abs(a) * 160; m.position.set(P.pos.x - Math.sin(y) * d, 0, P.pos.z - Math.cos(y) * d); m.position.y = Math.max(clamp(P.pos.y + a * 60, 380, 1100), world.h(m.position.x, m.position.z) + 160); }
  const B = G.mis?.from; if (B && k !== 's') { const s = Math.sign(B[1]); m.position.x = B[0] * .6 + a * 620; m.position.z = (G.mis.start[2] + B[1]) / 2 + s * Math.abs(a) * 220; m.position.y = Math.max(560 + i * 70, world.h(m.position.x, m.position.z) + 160); } if (B && k === 's' && G.mis.fleetAt) m.position.set(G.mis.fleetAt[0] + (i % 3 - 1) * 800, 0, G.mis.fleetAt[1] - (i % 2) * 300);
  e.yaw = k === 's' ? (i % 2 ? 1.2 : -1.3) : B && B[1] > 0 ? 0 : Math.PI; if (k === 'f' && !G.mis) e.yaw = Math.atan2(m.position.x - P.pos.x, m.position.z - P.pos.z); m.rotation.order = 'YXZ'; m.rotation.y = e.yaw; if (k === 's') U.small ? wake(m, 34, 260, -28) : wake(m, 80, 420, -80); if (k !== 's' && k !== 'b') m.scale.multiplyScalar(1.25); scene.add(m); foes.push(e);
}
// 還剩幾個敵人：飛機、軍艦、陣地，加上水下的潛艦
const left = () => foes.filter(e => !e.dead && e.k !== 'm').length + (G.m?.under?.() || 0);
// 空中沒有敵機時的去處：任務目標，或打完返航
function aimGoal() { if (HT.tg) return HT.aimAt(); const M = G.m && !G.won ? G.m.marks().filter(q => !q.f) : [], D = q => q.p.distanceTo(P.pos) - (q.hot ? 1e5 : 0), q = M.sort((a, b) => D(a) - D(b))[0]; if (q) HT.aimAt(q.p, q.lab || (q.t || '').replace(/\s.*$/, ''), q.foe || q.hot); else if (G.won && !far) HT.aimAt(ship.position, W_().to, 0); else HT.aimAt(); }
function nextWave() { G.wave++; const w = G.waves[G.wave]; for (const k of 'fhsb') { const n = (w[k] || 0) - (k === 'f' ? Math.min((G.wave < 2 ? G.fewer || 0 : 0) + (G.drop || 0), Math.max(0, (w[k] || 0) - 1)) : 0); for (let i = 0; i < n + (k === 'f' && G.wave < 2 && G.xtra || 0); i++) spawn(k, i); } if (w.boss) spawn(w.boss === 'ship' ? 's' : 'b', 4, true); if (!asw()) banner(w.boss ? `最後一波　${foeN()}主力來襲` : `第 ${G.wave + 1} 波${foeN()}`); if (G.wave === 0 && !G.mis) tip(touch ? '點「追敵」轉向敵機，出現「可發射」就按「飛彈」。' : '按 Q 轉向敵機，出現「可發射」就按 F 或右鍵。', 6); }
const dirOf = (yaw, pitch) => v(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
const KIND = { f: '戰機', h: '直升機', b: '大型機', s: '軍艦', c: '航空母艦', g: '陸上設施', m: '巡弋飛彈', u: '無人機' }, natOf = e => e.nat || e.U?.nat || '';
function hurt(e, d, how) {
  if (e.dead) return; e.hp -= d; e.hit = .15; if (e.hp > 0) return; e.dead = true; const p = e.m.position.clone(); if (e.k === 's') p.y = 14; if (e.aimY) p.y += e.aimY; G.kills++; G.m?.killed(e); G.pts += e.T.pt * (e.boss ? 2 : 1); const act = `擊${/[sc]/.test(e.k) ? '沉' : e.k === 'g' ? '毀' : '落'}`, nat = natOf(e); ident(e); banner(`【${wordOf(e)}】[${e.country}] ${e.model}`, false, `${nat}　${KIND[e.k] || ''}${e.k === 'g' && e.bt ? '（飛彈陣地）' : ''}`); (G.tags ||= []).push({ p: p.clone(), d: p.distanceTo(P.pos), s: G.clock, e }); feed(`${/^(DF|095|維吉尼亞|支援|鷹擊-2|天弓|愛國者|標準|雄風|聯軍|AGM-158C$)/.test(how) ? '' : A.JETS[jetId].asw ? '護航戰機　' : A.JETS[jetId].name + '　'}${how}　${act}　[${e.country}] ${e.model}`);
  fx.boom(p, e.k === 's' ? 3.2 : e.k === 'b' || e.T.sf ? 2.6 : 1.3, e.k === 's'); snd.boom(p.distanceTo(P.pos)); if (p.distanceTo(P.pos) < 500) shake = Math.max(shake, .8); e.t = 0; if (e.k === 's') for (let i = 1; i < 5; i++) later(i * .38, () => fx.boom(p.clone().add(v(rnd(30), 6, rnd(50))), 1.8));
}
function missile(pos, dir, own, tgt, big, n) { n ||= own ? A.JETS[jetId].w[!big ? 0 : tgt?.rad ? 3 : tgt?.k === 'g' ? 2 : 1] : ''; const m = flying(n, big ? 10 : 6.6, BODY) || new THREE.Mesh(big ? mslBig : mslG, mslMat); m.position.copy(pos); if (!m.key) m.scale.setScalar(1.5); scene.add(m); const o = { m, d: dir.clone().normalize(), s: own ? 230 : 190, max: own ? big ? 430 : 560 : 345, own, tgt, big, n, t: 0, tr: 0 }; msl.push(o); if (pos.distanceTo(P.pos) < 700) snd.shoot(); return o; }
function damage(n, p) { if (P.inv > 0 || !P.alive || G.mode !== 'fly') return; if (!p) n *= G.L?.dmg ?? 1; P.hp -= n; shake = Math.max(shake, .5 + n * .03); G.epts += Math.round(n); snd.noise(.4, 1500, 120, .8); if (P.hp <= 0) { P.hp = 0; P.alive = false; G.mode = 'dead'; G.t = 0; G.epts += 100; fx.boom(P.pos, 1.8); snd.boom(0); jet.holder.visible = false; slow = .35; } }

function updFoe(e, dt) {
  const m = e.m, p = m.position; e.hit = Math.max(0, (e.hit || 0) - dt); if (e.upd) { e.dist = p.distanceTo(P.pos); return e.upd(e, dt); }
  if (e.dead) { e.t += dt; if (e.k === 's') { m.rotation.z += dt * .06; m.rotation.x += dt * .02; p.y -= dt * 3.2; if (Math.random() < .6) fx.add(p.x + rnd(14), 14, p.z + rnd(40), rnd(3), 16, rnd(3), 3.5, 14, 60, .05, .05, .055, .8, 0, .5); if (e.t > 13) e.gone = 1; } else { e.vel.y -= 34 * dt; p.addScaledVector(e.vel, dt); m.rotation.z += dt * 4; m.rotation.x -= dt * .5; fx.add(p.x, p.y, p.z, rnd(4), rnd(4), rnd(4), 2.4, 7, 26, .06, .06, .065, .8, 0); fx.add(p.x, p.y, p.z, rnd(4), rnd(4), rnd(4), .4, 9, 14, 4, 1.4, .3, .9, .8); if (p.y < Math.max(0, world.h(p.x, p.z)) + 3 || e.t > 9) { if (p.y < 8) fx.splash(p, 2.2); else fx.boom(p, 1.2); e.gone = 1; } } return; }
  const to = v(0, 0, 0).subVectors(P.pos, p), dist = to.length(), see = P.alive && G.mode === 'fly' && !(P.sk > 0 && A.JETS[jetId].sk === 'stealth'), jam = P.sk > 0 && A.JETS[jetId].sk === 'jam'; e.gcd -= dt; e.cd -= dt; e.dist = dist; if (touch && !e.T.sf) { e.sc ??= m.scale.x; m.scale.setScalar(e.sc * airK(dist)); }
  if (e.k === 's') {
    const f = dirOf(e.yaw, 0); p.addScaledVector(f, e.T.spd * dt); e.yaw += Math.sin(G.clock * .05 + e.ph) * .012 * dt; if (world.h(p.x + f.x * 260, p.z + f.z * 260) > -8) e.yaw += .12 * dt; m.rotation.y = e.yaw; m.rotation.z = Math.sin(G.clock * .6 + e.ph) * .012;
    if (e.hp < e.max * .55 && Math.random() < .35) fx.add(p.x, 18, p.z, rnd(2), 14, rnd(2), 3, 9, 40, .05, .05, .055, .7, 0, .5);
    if (see && e.gcd < 0 && dist < 1150) { e.bs = (e.bs || 14) - 1; e.gcd = e.bs > 0 ? .07 : 2.6 * G.L.gap; if (e.bs <= 0) e.bs = 14; const q = p.clone().add(v(0, 20, 0)), d = P.pos.clone().addScaledVector(P.dir, P.spd * dist / 900).sub(q).normalize().add(v(rnd(.035), rnd(.035), rnd(.035)).multiplyScalar(G.L.aim)); tr.add(q, d.multiplyScalar(900), false, 1.5); }
  } else {
    let ty, tp; const flat = Math.hypot(to.x, to.z);
    if (e.k === 'h') { const a = G.clock * .12 + e.ph, c = e.orbit ? e.orbit : world.tower ? v(e.ph * 90, 0, -3300) : v(0, 0, -2500); const q = v(c.x + Math.cos(a) * (e.or || 620), (e.or ? 210 : 330) + Math.sin(a * 2 + e.ph) * 60, c.z + Math.sin(a) * (e.or || 420)), d = q.sub(p); ty = Math.atan2(-d.x, -d.z); tp = clamp(d.y * .006, -.35, .35); if (m.rot) { m.rot.rotation.y += dt * 34; m.trot.rotateY(dt * 60); } }
    else if (e.k === 'b') { const d = v(Math.cos(e.ph + G.clock * .04) * 1700 - p.x, 0, -3400 + Math.sin(e.ph + G.clock * .04) * 1300 - p.z); ty = Math.atan2(-d.x, -d.z); tp = clamp((760 - p.y) * .002, -.12, .12); }
    else { e.brk -= dt; e.ev = Math.max(-6, (e.ev || 0) - dt); const tail = see && dist < 1000 && (e.face ?? 1) < -.2 && inFront(e) > .82; if (tail && e.ev < -5) e.ev = rnd(5, 9); if (e.ev > 0 && tail) { ty = e.yaw + Math.sin(G.clock * 1.15 + e.ph) * .85; tp = Math.sin(G.clock * .8 + e.ph * 2) * .3; } else if (dist < 85 && e.brk < 0) { e.brk = rnd(1.3, 2.4); e.by = e.yaw + (Math.random() < .5 ? -1 : 1) * rnd(1, 2); e.bp = rnd(-.1, .5); } if (ty !== undefined) { } else if (e.brk > 0) { ty = e.by; tp = e.bp; } else if (see) { ty = Math.atan2(-to.x, -to.z); tp = Math.atan2(to.y, flat); } else { ty = e.yaw + .5; tp = 0; } }
    const g = Math.max(0, world.h(p.x, p.z), world.h(p.x - Math.sin(e.yaw) * 420, p.z - Math.cos(e.yaw) * 420)) + (e.k === 'h' ? 60 : 90); if (p.y < g) tp = Math.max(tp, .6);
    const dy = wrap(ty - e.yaw), tn = e.T.turn * G.L.turn * (e.k === 'f' && dist < 1000 ? 1.3 : 1); e.yr = damp(e.yr || 0, clamp(dy * 1.6, -tn, tn), 2.5, dt); e.yaw += e.yr * dt; e.pitch += clamp(tp - e.pitch, -tn, tn) * dt * 1.6; e.roll = damp(e.roll, e.yr * (e.k === 'f' ? 2 : e.k === 'h' ? .5 : 1.2), 3, dt); m.rotation.set(e.k === 'h' ? -.12 : e.pitch, e.yaw, e.roll);
    const f = dirOf(e.yaw, e.pitch); if (e.k === 'f') { e.sp = damp(e.sp || e.T.spd, dist < 1300 && P.alive ? clamp(P.spd * (e.ev > 0 ? .84 : .97), 105, 215) : e.T.spd * 1.1, .9, dt); if (dist < 24 && dist > .1) p.addScaledVector(to, -(24 - dist) / dist * Math.min(1, dt * 6)); } e.vel.copy(f).multiplyScalar((e.sp || e.T.spd) * (e.brk > 0 ? 1.1 : 1)); p.addScaledVector(e.vel, dt); if (p.y < g - 40) p.y = damp(p.y, g - 40, 3, dt);
    const c = f.dot(to) / dist; e.face = c;
    if (see && e.U.gun && e.gcd < 0 && dist < 900 && c > (e.k === 'b' ? -2 : .955)) { e.bs = (e.bs || 9) - 1; e.gcd = e.bs > 0 ? .09 : rnd(2, 3.6) * G.L.gap; if (e.bs <= 0) e.bs = 9; const d = P.pos.clone().addScaledVector(P.dir, P.spd * dist / 950).sub(p).normalize().add(v(rnd(.028), rnd(.028), rnd(.028)).multiplyScalar(G.L.aim)); tr.add(p, d.multiplyScalar(950), false, 1.2); }
    if (e.hp < e.max * .5 && Math.random() < .5) fx.add(p.x, p.y, p.z, 0, 0, 0, 1.6, 4, 18, .09, .09, .1, .55, 0);
  }
  if (see && e.U.aa && !jam && e.cd < 0 && G.emCd < 0 && dist < 3000 && dist > 420 && (e.k === 's' || e.k === 'b' || (e.face ?? 1) > .45)) { e.cd = (rnd(7, 12) - G.wave * .7) * G.L.cd; G.emCd = (3.2 - G.wave * .35) * G.rate * G.L.rate; missile(p.clone().add(v(0, e.k === 's' ? 14 : -3, 0)), e.k === 's' ? to.clone().normalize().add(v(0, 1.4, 0)) : to, false, P, false, e.U.aa); }
}

/* ---------- 武器 ---------- */
// 裝填中或快鎖定好時按飛彈：記住 0.9 秒，好了馬上射出；q 是自動補射
function shootMissile(q) {
  if (G.mode !== 'fly') return; const L = G.lock; if (asw()) return P.mCd > 0 ? 0 : G.m?.drop?.(); if (P.mCd > 0 || L && G.lockT < lockS(L)) { if (q !== 1) { P.mq = .9; tip(P.mCd > 0 ? '裝填中，好了馬上發射' : '鎖定中，好了馬上發射', 1); } return; } P.mq = 0; if (!L) { const w = NOW.reason(); NOW.nope(); tip(/太遠/.test(w) ? `${w.replace('太遠 ', '敵機在 ')}，超過飛彈射程，先靠近` : /沒有/.test(w) ? '現在沒有敵機可以打。' : '還沒鎖定。把敵人留在畫面中央的框內。', 2); return snd.tone(200, .15, .08); }
  const big = !!L.T.sf; if (big ? P.asm <= 0 : P.aam <= 0) { NOW.nope(); tip(big ? '反艦與對地飛彈用完了。' + W_().to + '補給或打下一波就會補充。' : '空對空飛彈用完了。先用機砲，或' + W_().to + '補充。', 3); return; }
  big ? P.asm-- : P.aam--; P.mCd = big ? 1.5 : .75; P.bay = 1.3; P.side = -(P.side || 1); done('weapon');
  later(jet.doors ? .26 : 0, () => { if (G.mode === 'fly') missile(P.pos.clone().add(v(P.side * 2.4, -2, 0).applyQuaternion(jet.holder.quaternion)), P.dir, true, L, big); });
}
function flare() { if (G.mode !== 'fly') return; if (P.fl <= 0) return asw() ? 0 : tip('熱焰彈用完了，往旁邊轉閃開', 1.5); P.fl--; P.flT = G.clock + .9; snd.noise(.5, 3000, 600, .4); for (let i = 0; i < 10; i++) later(i * .065, () => { if (!P.alive) return; const p = P.pos.clone().addScaledVector(P.dir, -10), q = v((i % 2 ? 1 : -1) * rnd(16, 36), rnd(-22, 2), 0).applyQuaternion(jet.holder.quaternion).addScaledVector(P.dir, P.spd * .55); flares.push({ p, v: q, t: 0 }); }); for (const m of msl) if (!m.own && m.tgt === P && Math.random() < G.L.fl) m.decoy = 1; }
function skill(q) {
  if (G.mode !== 'fly') return; if (P.skCd > 0) return q === 1 ? 0 : tip(`「${A.JETS[jetId].skill.slice(-2)}」準備中，再 ${Math.ceil(P.skCd)} 秒`, 1.2); if (A.JETS[jetId].sk === 'salvo') { const c = foes.filter(e => !e.dead && e.dist < 3800 && inFront(e) > .55).sort((a, b) => a.dist - b.dist).slice(0, 4); if (!c.length) return tip('前方沒有目標可以齊射。', 2); c.forEach((e, i) => later(i * .17, () => G.mode === 'fly' && missile(P.pos.clone().add(v((i - 1.5) * 3, -2, 0).applyQuaternion(jet.holder.quaternion)), P.dir, true, e, !!e.T.sf))); done('weapon'); P.skCd = 24; } else { P.sk = 7; P.skCd = 26; { const k = A.JETS[jetId].sk; if (k === 'jam' || k === 'agile') msl.forEach(m => { if (!m.own && (k === 'jam' || Math.random() < .6)) m.lost = 1; }); } snd.tone(420, .6, .1, 'sine'); } banner(A.JETS[jetId].skill, true);
}
const inFront = e => v(0, 0, 0).subVectors(e.m.position, P.pos).normalize().dot(P.dir);
function manoeuvre(k) {
  if (G.mode !== 'fly' || P.man) return; if (asw()) return tip('反潛機不能做特技。', 2); const D = { alpha: 2.6, skim: 6, bank: 2.6, inv: 4, brk: 2.2, zoom: 3.6 }[k]; if (!D) return; P.man = { k, t: 0, D, s: P.pos.y, sg: (P.ix || 0) < 0 ? -1 : 1 }; if (k === 'brk') { flare(); if (G.wing) G.wing.brk = 3; } done(k); if (k !== 'inv') { for (const m of msl) if (!m.own && Math.random() < .5) m.lost = 1; }
}
function refuel() {
  if (G.mode !== 'fly' || asw()) return; if (W_().man.refuel === 0) return tip('台灣空軍沒有加油機，返場落地就能補滿。', 3); if (G.refCd > 0) return tip(`加油機 ${Math.ceil(G.refCd)} 秒後才會就位。`, 2);
  G.mode = 'cine'; fade(() => { msl.forEach(m => { if (!m.own) m.lost = 1; }); G.mode = 'refuel'; G.t = 0; G.back = P.pos.clone(); P.man = null; const y = Math.max(1050, P.pos.y); G.tanker = hm.side === 'US' ? kc46() : A.buildBig(false); const hose = new THREE.Group(); hose.add(new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 1, 8).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: '#2a2d30' }))); const bk = new THREE.Mesh(new THREE.CylinderGeometry(.75, .25, .9, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#cfd4d6', side: 2 })); hose.bk = bk; G.tanker.add(hose, bk); G.tanker.hose = hose; scene.add(G.tanker); G.tanker.position.set(P.pos.x, y, P.pos.z); G.tanker.rotation.y = P.yaw; P.pitch = P.roll = 0; G.back.y = y; tip('正在對接加油管', 0); });
}
function land() {
  if (G.mode !== 'fly') return; G.mode = 'cine'; fade(() => { msl.forEach(m => { if (!m.own) m.lost = 1; }); G.mode = 'land'; G.t = 0; P.man = null; P.sk = 0; rib.forEach(r => r.clear()); tip('自動導引進場', 0); });
}

/* ---------- 主更新 ---------- */
const E = new THREE.Euler(0, 0, 0, 'YXZ'), tq = new THREE.Quaternion(), camP = v(0, 40, 60), camL = v(0, 0, 0);
function input() {
  let x = 0, y = 0; if (key.KeyA || key.ArrowLeft) x--; if (key.KeyD || key.ArrowRight) x++; if (key.KeyW || key.ArrowUp) y++; if (key.KeyS || key.ArrowDown) y--;
  if (!x && !y) { if (touch || stick.on) { x = stick.x; y = -stick.y; } else if (mouse.on) { const dz = a => Math.abs(a) < .07 ? 0 : (a - Math.sign(a) * .07) / .93; x = dz(clamp(mouse.x * 1.5, -1, 1)); y = -dz(clamp(mouse.y * 1.5, -1, 1)); } } return [x, y];
}
// 按住機砲：前方 1500 公尺內的目標，機頭自己往它前面一點轉；搖桿往反方向推就讓開
function gunAim(ix, iy) {
  let n = null, m = .5; for (const e of foes) if (!e.dead && !e.T.st && e.dist < 1500) { const p = e.m.position.clone().addScaledVector(e.vel, e.dist / 1200); if (e.T.sf) p.y += e.aimY || 10; p.sub(P.pos); const y = wrap(Math.atan2(-p.x, -p.z) - P.yaw), q = Math.atan2(p.y, Math.hypot(p.x, p.z)) - P.pitch, a = Math.hypot(y, q) * (e === HT.tg ? .7 : 1); if (a < m) { m = a; n = [-clamp(y * 4, -1, 1), clamp(q * 4, -1, 1)]; } }
  if (!n) return [ix, iy]; const k = Math.hypot(ix, iy) > .5 && ix * n[0] + iy * n[1] < -.12 ? .25 : .8; return [ix + (n[0] - ix) * k, iy + (n[1] - iy) * k];
}
function updFly(dt) {
  const J = A.JETS[jetId]; let [ix, iy] = input(); const held = key.KeyQ || key.t_hard, hard = HT.chase(P, held, dt) && HT.to, st = hard && (!held || (touch || stick.on ? !stick.x && !stick.y : true) && !['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].some(k => key[k])) && HT.steer(P); if (st) [ix, iy] = st; else if (HT.ga !== 0 && !P.man && !J.asw && (fire || key.Space || key.t_gun)) [ix, iy] = gunAim(ix, iy); const hk = hard ? 1.4 : 1; P.ix = ix; const boost = (key.ShiftLeft || key.ShiftRight || key.t_boost && !key.KeyZ) && P.fuel > 0, brake = key.KeyZ || key.ControlLeft || key.t_brake;
  const ag = P.sk > 0 && J.sk === 'agile' ? 1.35 : 1, da = P.sk > 0 && J.sk === 'dash'; let yr = -ix * .82 * J.turn * hk * ag, pr_ = iy * .8 * J.turn * hk * ag, rollT = -ix * 1.22, spdT = (da ? 390 : boost ? 330 : brake ? 105 : 205) * J.speed, ox = 0, oz = 0; const M = P.man;
  if (M) {
    M.t += dt; const k = M.t / M.D, env = Math.sin(Math.min(1, k) * Math.PI);
    if (M.k === 'alpha') { pr_ = .62 * env; ox = .62 * env; spdT *= .55; if (Math.random() < .9) for (const s of [-1, 1]) { const q = v(s * rnd(1.4, 4.4), 1, rnd(-3, 4)).applyQuaternion(jet.holder.quaternion).add(P.pos); fx.add(q.x, q.y, q.z, P.dir.x * P.spd * .8, P.dir.y * P.spd * .8 + 3, P.dir.z * P.spd * .8, .45, 2, 7, .95, .97, 1, .55, 0, .6); } }
    if (M.k === 'zoom') { const tgt = k < .7 ? 1.46 : .25; pr_ = clamp((tgt - P.pitch) * 2.4, -1.4, 1.4); spdT = 330; yr *= .3; rollT = 0; }
    if (M.k === 'bank') { yr = -M.sg * 1.35 * env; rollT = -M.sg * Math.PI / 2; pr_ = -P.pitch * .8; }
    if (M.k === 'inv') { oz = Math.PI * (k < .18 ? k / .18 : k > .82 ? 1 + (k - .82) / .18 : 1); }
    if (M.k === 'brk') { yr = -M.sg * 1.1 * env; rollT = -M.sg * 1.5; oz = -M.sg * Math.PI * 2 * clamp(k * 1.4, 0, 1); pr_ = .25 * env; }
    if (M.k === 'skim') { const g = Math.max(0, world.h(P.pos.x, P.pos.z)) + 20; pr_ = clamp((clamp((g - P.pos.y) * .006, -.75, .4) - P.pitch) * 3, -1.2, 1.2); if (P.pos.y < g + 60) M.D = Math.max(M.D, 6); }
    if (k >= 1) { P.man = null; if (M.k === 'inv' || M.k === 'brk') P.oz = 0, oz = 0; }
  } else { if (!iy) pr_ = -P.pitch * .35; if (P.oz > 3) P.oz = 0; }
  // 地形規避
  const la = 1.5, px = P.pos.x + P.dir.x * P.spd * la, pz = P.pos.z + P.dir.z * P.spd * la, wg = world.gh || world.h, g0 = Math.max(0, wg(P.pos.x, P.pos.z)), g1 = Math.max(0, wg(px, pz), wg(P.pos.x + P.dir.x * P.spd * .7, P.pos.z + P.dir.z * P.spd * .7)), clr = 16, need = g1 + clr + 14 - (P.pos.y + P.dir.y * P.spd * la);
  G.pull = need > 0; if (need > 0) pr_ = Math.max(pr_, clamp((clamp(need * .012, .05, 1.25) - P.pitch) * 4, 0, 2.2)); if (P.pos.y > 2600) pr_ = Math.min(pr_, -(P.pitch + .1) * 1.5);
  P.pr = damp(P.pr || 0, pr_, 5, dt); P.yr = damp(P.yr || 0, yr, 4, dt); P.pitch = clamp(P.pitch + P.pr * dt, -1.2, 1.5); P.yaw += P.yr * dt; P.roll = damp(P.roll, rollT, 4.5, dt);
  P.ox = damp(P.ox, ox, 7, dt); P.oz = M && (M.k === 'inv' || M.k === 'brk') ? oz : damp(P.oz, oz, 7, dt); if (!P.man && Math.abs(P.oz) > 5) P.oz = 0;
  spdT -= Math.sin(P.pitch) * 45; if (P.fuel <= 0) spdT = Math.min(spdT, 140); P.spd = damp(P.spd, spdT, .9, dt); P.dir.copy(dirOf(P.yaw, P.pitch)); P.pos.addScaledVector(P.dir, P.spd * dt);
  if (P.pos.y < g0 + clr) { if (g0 + clr - P.pos.y > 45) damage(26 * dt, P.pos); P.pos.y = damp(P.pos.y, g0 + clr, 7, dt); }
  if (world.hit) {
    G.bc = Math.max(0, (G.bc || 0) - dt); const b = P.alive && G.mode === 'fly' && world.hit(P.pos.x, P.pos.y, P.pos.z); if (b) { const c = crash(b, P.pos, P.yaw, P.pitch, P.spd); fx.boom(P.pos, .7); snd.boom(.6); P.yaw = c.yaw; P.pitch = c.pitch; P.spd *= .78; P.man = null; if (!G.bc) { G.bc = .6; P.inv = 0; G.crash = 1; damage(c.dmg); if (P.alive) { G.crash = 0; tip('撞上建築，機體受損。', 2); } } }
    else { const q = s => world.hit(P.pos.x + P.dir.x * P.spd * s, P.pos.y + P.dir.y * P.spd * s, P.pos.z + P.dir.z * P.spd * s, 7); if ((q(.5) || q(1) || q(1.5)) && !(G.bw > G.clock)) { G.bw = G.clock + 1; tip('前方建築，拉起或轉開！', 1); snd.tone(980, .1, .08); } }
  }
  const far = Math.hypot(P.pos.x, P.pos.z + 2600); if (far > 7600) { const a = Math.atan2(P.pos.x, P.pos.z + 2600); P.yaw += clamp(wrap(a - P.yaw), -1, 1) * dt * 1.8; if (!G.edge || G.edge < G.clock) { G.edge = G.clock + 6; tip('離開戰區，自動轉回。', 3); } }
  P.ab = damp(P.ab, boost || M?.k === 'zoom' ? 1 : .28, 5, dt); P.fuel = Math.max(0, P.fuel - (P.sk > 0 && J.sk === 'dash' ? 0 : dt * (boost ? .85 : .28))); if (P.fuel < 20 && !G.lowf) { G.lowf = 1; tip(W_().man.refuel === 0 ? `燃油不足，${touch ? '按「返場補給」' : '按 L 返場'}。` : '燃油不足，按 R 呼叫加油機。'.replace('按 R', touch ? '按「加油」' : '按 R'), 5); } if (P.fuel > 30) G.lowf = 0;
  if (P.mq > 0) { P.mq -= dt; shootMissile(1); }
  for (const k of ['gunCd', 'mCd', 'skCd', 'sk', 'inv', 'bay']) P[k] = Math.max(0, (P[k] || 0) - dt); G.refCd -= dt; G.emCd -= dt;
  G.cruise = P.pos.y > 420 && Math.abs(P.pitch) < .16 && Math.abs(P.roll) < .3 ? G.cruise + dt : 0; if (G.cruise > 4) done('cruise'); if (P.pos.y < 60 && !g0) { G.sk = (G.sk || 0) + dt; if (G.sk > 4) done('skim'); if (Math.random() < P.spd * dt * .22 && P.pos.y < 40) for (const s of [-1, 1]) fx.add(P.pos.x - P.dir.x * 14 + s * Math.cos(P.yaw) * 6, 1.5, P.pos.z - P.dir.z * 14 - s * Math.sin(P.yaw) * 6, s * 14 * Math.cos(P.yaw), rnd(10, 22), -s * 14 * Math.sin(P.yaw), 1, 4, 15, .85, .9, .94, .5, 0, 1, 30); } else G.sk = 0;
  // 鎖定
  let best = null, bs = .9; for (const e of foes) if (!e.dead && !J.asw) { const c = inFront(e), r = (e.T.sf ? 5200 : 3400) * CLOSER(e) * (G.lr || 1) * (P.sk > 0 && J.sk === 'radar' ? 1.35 : 1); if (e.dist < r && c > .9) { const s = c - e.dist / r * .06 + (e === G.lock ? .012 : 0) + (e === HT.tg ? .02 : 0); if (s > bs - .05 && (!best || s > best.s)) best = { e, s }; } }
  best = best?.e || null; if (best !== G.lock) { G.lock = best; G.lockT = 0; } else if (best) { const o = G.lockT, n = lockS(best); G.lockT += dt * (P.sk > 0 && J.sk === 'radar' ? 2 : 1); if (o < n && G.lockT >= n) { snd.tone(1250, .18, .07); } }
  // 機砲
  if (J.asw) { if ((fire || key.Space) && !(G.asg > G.clock)) { G.asg = G.clock + 4; tip('水下目標，請用魚雷。按 F 投放。', 2); } } else if ((fire || key.Space || key.t_gun) && P.gunCd <= 0) { P.gunCd = .055; const q = P.pos.clone().add(v(1.4, .2, -7).applyQuaternion(jet.holder.quaternion)); let d = P.dir.clone(); let near = null, nc = .994; for (const e of foes) if (!e.dead && e.dist < 1500) { const a = e.m.position.clone().addScaledVector(e.vel, e.dist / 1200); if (e.T.sf) a.y += e.aimY || 10; const c = a.sub(q).normalize().dot(P.dir); if (c > nc) { nc = c; near = a; } } if (near) d.lerp(near, .85).normalize(); d.add(v(rnd(.004), rnd(.004), rnd(.004))); tr.add(q, d.multiplyScalar(1200), true, 1.35); fx.add(q.x, q.y, q.z, P.dir.x * P.spd, P.dir.y * P.spd, P.dir.z * P.spd, .06, 2.4, 4, 6, 4, 1.6, 1, 1); if (!G.gs || G.gs < G.clock) { G.gs = G.clock + .075; snd.gun(); } shake = Math.max(shake, .06); }
  // 關卡
  if (G.L.re && !J.asw && P.asm < 1 && foes.some(e => !e.dead && e.T.sf)) { if ((G.reT = (G.reT || 0) + dt) > G.L.re) { G.reT = 0; P.asm = 1; tip('反艦飛彈補好一枚', 1.5); } }
  if (!G.won && !foes.some(e => !e.dead && !e.T.st)) { G.nextW -= dt; if (G.nextW < 0) { if (G.wave < G.waves.length - 1) { if (G.wave >= 0) { if (!J.asw) P.aam = Math.min(J.aam, P.aam + 4); P.asm = Math.min(J.asm, P.asm + 2); P.fl = Math.min(6, P.fl + 2); P.hp = Math.min(J.hp, P.hp + 25); } nextWave(); G.nextW = 3; } else if (G.m?.loop) { G.waves.push(G.waves.at(-1)); } else if (!G.m || G.m.won()) { G.won = 1; banner(`${foeN()}已全數擊退`, true); tip(backTip(), 0); } } }
}
/* ---------- 戰役任務 ---------- */
const backTip = () => touch ? `按「${W_().to}　完成任務」。` : `按 L 返回${W_().home}，完成任務。`;
let hold = false; const mctx = { get escorts() { return escorts; }, jam: () => P.sk > 0 && A.JETS[jetId].sk !== 'salvo', scene, fx, snd, touch, wake, feed, banner, verdict, tip, later, missile, hurt, world: () => world, G: () => G, P: () => P, foes: () => foes, spawn(k, i, id) { spawn(k, i, 0, id); return foes.at(-1); },
  win(t) { if (G.won) return; G.won = 1; G.emCd = 999; banner(t, true); if (G.mis?.done || asw()) { tip('', 0); return void later(asw() ? 5.4 : 3.2, () => end(true)); } tip(backTip(), 0); },
  lose(why, title) { if (G.won || G.over || !P.alive) return; G.why = why; G.lost = title; tip('', 0); end(false); },
  finish(win) { end(win); },
  choose(t, d, opts, f) { hold = true; for (const k in key) key[k] = false; fire = false; $('c3t').textContent = t; $('c3d').textContent = d; $('c3o').innerHTML = opts.map((o, i) => `<button class="btn" data-i="${i}"><b>${o.label}</b><span>${o.hint}</span></button>`).join(''); $('choice').hidden = false; $('c3o').firstChild.focus(); $('c3o').onclick = e => { const b = e.target.closest('button'); if (!b) return; hold = false; $('choice').hidden = true; f(opts[b.dataset.i]); }; } };
function setupMission(m) {
  Object.assign(G, { mis: m, waves: [...m.waves], rate: m.mods.missileRate, fewer: m.mods.fewer, drop: m.mods.drop, xtra: m.mods.extra }); P.aam = Math.ceil(P.aam * m.mods.ammo); P.asm = Math.ceil(P.asm * m.mods.ammo); P.fuel = m.mods.fuel; G.m = makeMission(mctx, m); foes.forEach(e => e.dist = e.m.position.distanceTo(P.pos));
}
const supSwitch = () => { if (G.mode !== 'fly') return; if (HT.snap > 0 && / 剩 /.test(G.m?.label() || '')) return tip('正在轉向敵機，轉好就能發射', 1.5); G.m?.action(); };
function misPanel() {
  if (!G.m) return; const h = rowsOf().map(([a, b, w]) => `<p class="${w ? 'hot' : ''}"><span>${a}</span><span>${b}</span></p>`).join(''); if (G.mh !== h) $('mist').innerHTML = G.mh = h; const l = G.m.label(); $('sup').hidden = !l; if (l && G.sl !== l) $('sup').textContent = (G.sl = l) + (touch ? '' : '（T）');
}
function updWing(dt) {
  if (!G.wing) return; const w = G.wing; w.brk = Math.max(0, (w.brk || 0) - dt); w.cd -= dt; const off = v(w.brk > 0 ? -90 : asw() ? -58 : -30, w.brk > 0 ? 30 : asw() ? 14 : 5, asw() ? -95 : 26).applyEuler(new THREE.Euler(0, P.yaw, 0)), q = P.pos.clone().add(off); w.m.position.x = damp(w.m.position.x, q.x, 4, dt); w.m.position.y = damp(w.m.position.y, q.y, 2.5, dt); w.m.position.z = damp(w.m.position.z, q.z, 4, dt); const f = Math.max(world.h(w.m.position.x, w.m.position.z), 0) + 22; if (w.m.position.y < f) w.m.position.y = f; w.r = damp(w.r || 0, P.roll * .85 + (w.brk > 0 ? 1.3 : 0), 2.5, dt); w.m.rotation.set(P.pitch, P.yaw, w.r, 'YXZ');
  if (w.cd < 0) { w.cd = asw() ? rnd(7, 11) : rnd(13, 19); const e = foes.find(e => !e.dead && e !== G.lock && !e.T.sf && e.dist < 2800); if (e && G.mode === 'fly') { missile(w.m.position, P.dir, true, e, false, w.w); feed(`${w.n}　發射${w.w}`); } }
}
function updMsl(dt) {
  G.inc = 0; for (const m of msl) {
    m.t += dt; m.s = Math.min(m.max, m.s + 330 * dt); const p = m.m.position, T = m.tgt, alive = T && !m.lost && !m.decoy && (T === P ? P.alive : !T.dead);
    if (alive) { const q = T === P ? P.pos.clone() : T.m.position.clone(); if (T.k === 's') q.y = 9; if (T.aimY) q.y += T.aimY; const D = q.distanceTo(p); if (T !== P) q.addScaledVector(T.vel, D / m.s * .8); else q.addScaledVector(P.dir, P.spd * D / m.s * .6); if (m.big && D > 380) q.y = T.k === 'g' ? q.y + (D - 380) * .16 : Math.max(16, q.y); if (T.guard && D < 700 && !m.gd) { m.gd = 1; if (T.guard(m)) { fx.boom(p, 1); m.x = 1; } } const w = q.sub(p).normalize(), a = m.d.angleTo(w), mx = (m.own ? 2.7 : 1.02 * G.L.trk) * dt * (m.t < .3 ? .2 : 1); m.d.lerp(w, a < .001 ? 1 : Math.min(1, mx / a)).normalize(); if (m.t > 1.2 && !m.own && a > 1.5) m.lost = 1; if (T === P) { if (1 - D / 3000 > G.inc) { G.inc = 1 - D / 3000; G.incN = m.n; } } if (D < (T === P ? 11 : T.r + 5)) { if (T === P) { damage(16); } else if (!m.x) m.hitCb ? m.hitCb() : hurt(T, m.dmg || (m.big ? 85 : 38), m.n || '飛彈'); fx.boom(p, m.big ? 1.6 : .8); snd.boom(p.distanceTo(P.pos)); m.x = 1; } } else if (m.decoy && flares[0]) m.d.lerp(flares[0].p.clone().sub(p).normalize(), 4 * dt).normalize();
    p.addScaledVector(m.d, m.s * dt); m.m.lookAt(p.clone().sub(m.d)); m.tr += m.s * dt; let n = 0; while (m.tr > 9 && n++ < 5) { m.tr -= 9; const b = p.clone().addScaledVector(m.d, -m.tr - 4); const h = clamp(b.distanceTo(cam.position) / 150, .16, 1); fx.add(b.x, b.y, b.z, rnd(1.5) * h, rnd(1.5) * h, rnd(1.5) * h, 1 + h * .5, 2.2 * h, 9 * h, .82, .84, .87, .28 + h * .2, 0, 1); } fx.add(p.x - m.d.x * 4, p.y - m.d.y * 4, p.z - m.d.z * 4, 0, 0, 0, .06, 6, 5, 7, 3.6, 1.2, 1, 1);
    if (m.t > (m.life || 11) || p.y < Math.max(0, world.h(p.x, p.z))) { if (p.y < 4) fx.splash(p, 1.2); else if (m.t < (m.life || 11)) fx.boom(p, .7); m.x = 1; } if (m.x) scene.remove(m.m);
  } msl = msl.filter(m => !m.x);
  for (const f of flares) { f.t += dt; f.v.multiplyScalar(Math.exp(-dt * .7)); f.v.y -= 16 * dt; f.p.addScaledVector(f.v, dt); fx.add(f.p.x, f.p.y, f.p.z, 0, 0, 0, .1, 9, 5, 8, 6, 3, 1, 1); if (Math.random() < .6) fx.add(f.p.x, f.p.y, f.p.z, 0, 1, 0, 1.6, 2, 8, .85, .85, .88, .45, 0); } flares = flares.filter(f => f.t < 2.6);
}
const seg = new THREE.Line3(), cp = v(0, 0, 0);
function bulletHit(b) {
  seg.set(b.q, b.p); if (b.own) { for (const e of foes) if (!e.dead) { const c = e.m.position; seg.closestPointToPoint(c, true, cp); const sf = e.T.sf, y0 = e.k === 'g' ? c.y + e.aimY : 12, dy = sf ? Math.max(0, Math.abs(cp.y - y0) - (e.k === 'g' ? 22 : 14)) : 0, d = sf ? Math.hypot(cp.x - c.x, cp.z - c.z) + dy * 3 : cp.distanceTo(c); if (d < e.r) { hurt(e, 1.7, '機砲'); fx.add(cp.x, cp.y, cp.z, rnd(8), rnd(8), rnd(8), .16, 5, 9, 7, 4, 1.4, 1, 1); return true; } } }
  else if (P.alive) { seg.closestPointToPoint(P.pos, true, cp); if (cp.distanceTo(P.pos) < 7) { damage(1.1); return true; } }
  if (b.p.y < 0) { if (Math.random() < .5) fx.add(b.p.x, 1, b.p.z, 0, 22, 0, .7, 2, 8, .85, .9, .93, .7, 0, 1, 40); return true; } return b.p.y < 700 && b.p.y < world.h(b.p.x, b.p.z);
}
function ambient(dt) {
  if (world.fw && (G.amb = (G.amb || 0) - dt) < 0) { G.amb = rnd(.7, 2.2); const f = world.fw[Math.random() * 5 | 0].clone().add(v(rnd(260), rnd(200), rnd(200))); if (f.distanceTo(cam.position) > 600) fx.firework(f); }
  if (world.vent && Math.random() < dt * 9) fx.add(world.vent.x + rnd(60), world.vent.y - 30, world.vent.z + rnd(60), rnd(60), rnd(90, 190), rnd(60), 3, 18, 6, 7, 2.2, .4, 1, 1, .2, 60);
  if (G.mode === 'fly' && !far) for (const e of escorts) if ((e.cd -= dt) < 0) { e.cd = rnd(14, 24); const t = foes.find(x => !x.dead && !x.T.sf); if (t) missile(e.m.position.clone().add(v(0, 16, -30)), v(0, 1, -.35), true, t); }
}
function syncJet() { E.set(P.pitch, P.yaw, P.roll); jet.holder.quaternion.setFromEuler(E); jet.holder.position.copy(P.pos); jet.root.rotation.set(P.ox, 0, P.oz); }
const cinem = (p, l, fov, dt, k = 99) => { camP.lerp(p, 1 - Math.exp(-k * dt)); camL.lerp(l, 1 - Math.exp(-k * dt)); cam.position.copy(camP); cam.up.set(0, 1, 0); cam.lookAt(camL); setFov(fov, dt); };
let fov = 55; function setFov(f, dt) { if (W < H) f = Math.min(92, f * 1.35); fov = damp(fov, f, 4, dt); if (Math.abs(cam.fov - fov) > .02) { cam.fov = fov; cam.updateProjectionMatrix(); } }

function airborne() {
  const S = far ? G.mis?.start || (mapId === 'city' ? [-160, 600, -1750, -.08] : [0, 620, 0, 0]) : (G.mis?.done || asw()) && G.mis.start; if (S) { P.pos.set(S[0], S[1], S[2]); P.yaw = S[3]; P.pitch = .02; P.spd = 210; msl.forEach(m => { if (!m.own) m.lost = 1; }); rib.forEach(r => r.clear()); } G.mode = 'fly'; P.inv = 2; P.ab = 1; P.roll = P.pr = P.yr = 0; jet.gearK = 0; pose(); P.dir.copy(dirOf(P.yaw, P.pitch)); if (S) { camP.copy(P.pos).addScaledVector(P.dir, -40).add(v(0, 9, 0)); camL.copy(P.pos).addScaledVector(P.dir, 70); } if (!G.mis?.done) done('launch'); G.nextW = 1.2;
  const sd = home(), wj = A.JETS[G.mis?.wing] || A.JETS[sd === 'CN' ? jetId === 'j35' ? 'j15dt' : 'j35' : sd === 'US' ? jetId === 'f35c' ? 'fa18e' : 'f35c' : 'f16v'], w = wj.build(); if (G.wing) scene.remove(G.wing.m); w.gear.visible = false; w.hook.visible = false; w.burners.forEach(b => b.flame.scale.y = .5); w.root.position.copy(P.pos).add(v(-60, 20, 60)); scene.add(w.root); G.wing = { m: w.root, cd: 9, sd: wj.side, n: wj.name, w: wj.w[0] }; if (S) { tip(G.mis ? G.mis.objectives.join('；') + '。' : '已抵達戰區。', 7); if (G.wave < 0) G.arr = 1; }
}
// 指揮中心的空戰：座機被擊落後，由中隊下一架接手
function relieve() { G.mode = 'cine'; P.spd = 0; fade(() => { if (G.mode !== 'cine') return; const J = A.JETS[jetId]; Object.assign(P, { hp: J.hp, fuel: 100, aam: J.aam, asm: J.asm, fl: 6, alive: true, man: null, heat: 0 }); jet.holder.visible = true; airborne(); P.inv = 4; G.arr = 0; G.emCd = 5; tip(`下一架 ${A.JETS[jetId].name} 接手，我軍剩 ${G.m.left} 架。`, 5); }); }
function step(dt, raw) {
  if (G.mode !== 'fly' || P.fuel <= 0) TG?.off();
  G.t += dt; if (G.q?.length) { const due = []; G.q = G.q.filter(x => (x.s -= dt) > 0 || !due.push(x)); due.forEach(x => x.f()); } G.clock = (G.clock || 0) + dt; ship.jbd.position.y = dY + .17 - Math.sin(ship.jbd.rotation.x) * 2.4; A.M.flame.uniforms.t.value = G.clock; const c = at(ship.cat);
  escorts.forEach((e, i) => { e.m.rotation.z = Math.sin(G.clock * .5 + i) * .012; });
  if (G.mode === 'menu') {
    const c = at(ship.stage || ship.cat), base = v(c.x, dY + jet.gearH, c.z), big = jet.L < 16 ? .74 : 1; jet.holder.position.copy(base); jet.holder.rotation.set(0, ship.stageYaw || ship.catYaw || 0, 0); jet.root.rotation.set(0, 0, 0); jet.fold = damp(jet.fold, Math.sin(G.t * .35 - 1.1) > .55 ? 1 : 0, 2.2, dt); if (jet.doors) jet.bayK = 0; pose(); burn(0); ship.jbd.rotation.x = 0;
    const SY = ship.stageYaw || 0, a = SY - .62 + Math.sin(G.t * .13) * (SY ? .1 : .35) + spin, r = (W < H ? 40 : 29) * big, off = W > H ? $('title').hidden ? -2.5 : 4.5 : 0; const p = v(c.x + Math.sin(a) * r, dY + 4.6 + Math.sin(G.t * .17) * 1.4, c.z - Math.cos(a) * r), l = base.clone().add(v(-Math.cos(a) * -off * -1, W < H ? -5 : -.2, -Math.sin(a) * -off * -1)); if (off) { l.set(base.x + Math.cos(a) * off, base.y, base.z + Math.sin(a) * off); } if (SY) l.y += W < H ? .6 : 1.9; if (G.t < .1) { camP.copy(p); camL.copy(l); } cinem(p, l, 46, dt, 5); P = null; world.update(dt, cam, base);
  } else if (G.mode === 'deck') {
    jet.fold = Math.max(0, jet.fold - dt * .75); P.yaw = ship.catYaw || 0; pose(); syncJet(); burn(clamp(G.t - 1, 0, .4)); ship.jbd.rotation.x = damp(ship.jbd.rotation.x, -.95, 2, dt); snd.engine(.4 + .2 * Math.min(1, G.t)); $('launch').style.opacity = jet.fold > .05 ? .45 : 1;
    cinem(P.pos.clone().add(v((ship.runway ? 9 : 12) + Math.sin(G.t * .2) * 2, 4.2, 25)), P.pos.clone().add(v(0, 1.5, -14)), 58, dt, 2.6); if (jet.jd !== 1 && jet.fold <= 0) { jet.jd = 1; snd.tone(660, .12, .08, 'sine'); }
  } else if (G.mode === 'cat') {
    const RW = ship.runway; if (RW) P.spd = Math.min(190, P.spd + (G.t < .5 ? 10 : 82) * dt); else P.spd = Math.min(190, P.spd + (G.t < .7 ? 4 : 92) * dt); P.pos.z -= P.spd * dt; P.pos.x -= P.spd * dt * Math.tan(P.yaw = ship.catYaw || 0); burn(1); snd.engine(1, true); shake = Math.max(shake, RW ? .07 : .16); if (!RW) for (let i = 0; i < 2; i++) fx.add(P.pos.x + rnd(2), dY + .6, P.pos.z + rnd(4, 14), rnd(6), rnd(2, 5), rnd(5, 26), 1.4, 2, 11, .82, .84, .87, .4, 0);
    if (RW ? P.spd > 118 : P.pos.z - far < -158) { P.pitch = damp(P.pitch, .26, 2.2, dt); P.pos.y += Math.sin(P.pitch) * P.spd * dt; if (P.pos.y > dY + jet.gearH + (RW ? 9 : 0)) jet.gearK = Math.max(0, jet.gearK - dt * .8); } pose(); syncJet(); cinem(P.pos.clone().add(v(7, 4.5 + G.t, 24 + P.spd * .05)), P.pos.clone().add(v(0, 1, -16)), 68, dt, 9);
    if (P.pos.z - far < (RW ? -540 : -420)) { if (far) { G.mode = 'cine'; fade(() => airborne()); } else airborne(); }
  } else if (G.mode === 'fly' || G.mode === 'cine') {
    if (G.mode === 'fly') updFly(dt); else P.pos.addScaledVector(P.dir, P.spd * dt); jet.bayK = damp(jet.bayK, P.bay > .15 ? 1 : 0, 9, dt); jet.hookK = 0; pose(); syncJet(); burn(P.ab); snd.engine(.6, P.ab > .6);
    const gl = Math.abs(P.yr || 0) + Math.abs(P.pr || 0); const T = jet.tips; if (!touch || gl > .1) T.forEach((t, i) => rib[i].update(dt, t.clone().applyQuaternion(jet.root.getWorldQuaternion(tq)).add(P.pos), clamp(gl * .6 - .2, 0, .42), cam.position));
    const cl = P.man?.k === 'bank' || P.man?.k === 'alpha', q = new THREE.Quaternion().setFromEuler(new THREE.Euler(P.pitch * .92, P.yaw, P.roll * .22, 'YXZ')); const back = 31 + P.spd * .035 + (jet.L - 17) * .8; const p = P.pos.clone().add(v(cl ? 9 : 0, 8.4, back).applyQuaternion(q)).addScaledVector(v(Math.cos(P.yaw), 0, -Math.sin(P.yaw)), (P.yr || 0) * -7), l = P.pos.clone().add(v(0, 5, -70).applyQuaternion(q)); const fl = Math.max(0, world.h(p.x, p.z)) + 5; if (p.y < fl) p.y = fl;
    camP.addScaledVector(P.dir, P.spd * dt); camL.addScaledVector(P.dir, P.spd * dt); cinem(p, l, 60 + clamp((P.spd - 180) * .09, 0, 15), dt, 6.5); const up = v(0, 1, 0).applyEuler(new THREE.Euler(0, P.yaw, P.roll * .3, 'YXZ')); cam.up.copy(up); cam.lookAt(camL); const hs = HT.camera(cam, P, camP, camL, (x, z) => Math.max(0, world.h(x, z)) + 5, dt); if (hs) { cam.fov = fov + (Math.min(80, HT.fov * (W < H ? 1.3 : 1)) - fov) * hs; cam.updateProjectionMatrix(); } else if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } HT.eye = cam.position; if (G.mode === 'fly' && HT.back && HT.w > .5) MIR.set(scene, P.pos, HT.tg.m.position, MIR.small(mirTop(), H < 520 ? Math.max(14, inset().l || 0) : 12)); else if (G.pip = G.mode === 'fly' && G.m?.pip?.()) { const R = G.pip.full ? [0, 0, W, H] : MIR.rect(mirTop(), 14, G.pip.big); document.body.classList.toggle('subwin', !!G.pip.full); G.pip.un ? MIR.own(scene, G.pip.un(R[2] / R[3]), R) : MIR.set(scene, G.pip.from, G.pip.to, R, G.pip.span, G.pip.lift); } else MIR.clear();
  } else if (MIR.clear(), G.mode === 'refuel') {
    const f = dirOf(P.yaw, 0), T = G.tanker; T.position.addScaledVector(f, 190 * dt); const k = clamp(G.t / 2.6, 0, 1), s = k * k * (3 - 2 * k), bob = Math.sin(G.clock * 1.3) * .35, rp = jet.probe, hx = T.pod ? T.pod[0] : 8, dz = 46 + 14 * (1 - s); P.pos.copy(T.position).add(v(hx - rp.x, -9 + bob * .5 - 4 * (1 - s), dz).applyEuler(new THREE.Euler(0, P.yaw, 0))); P.pitch = .02 + bob * .02; P.roll = bob * .04; syncJet(); burn(.2);
    const bz = v(hx, -9 + bob * .5 + rp.y, 46 + rp.z + Math.sin(G.clock * 2) * .1), a = T.pod ? v(...T.pod) : v(8, 1.6, 6), d = bz.clone().sub(a), h = T.hose; h.position.copy(a); h.scale.y = d.length(); h.quaternion.setFromUnitVectors(v(0, 1, 0), d.normalize()); h.bk.position.copy(bz); h.bk.rotation.set(-Math.PI / 2 , 0, 0);
    cinem(T.position.clone().add(v(-46 + G.t * 5, 2 + G.t, 74 - G.t * 4).applyEuler(new THREE.Euler(0, P.yaw, 0))), T.position.clone().add(v(hx - 3, -4, 27).applyEuler(new THREE.Euler(0, P.yaw, 0))), 50, dt); if (G.t > 2.6) { P.fuel = Math.min(100, P.fuel + 34 * dt); P.hp = Math.min(A.JETS[jetId].hp, P.hp + 9 * dt); if (!G.con) { G.con = 1; snd.tone(520, .2, .1, 'sine'); tip('加油中', 0); } }
    if (G.t > 6.2 && !G.lv) { G.lv = 1; done('refuel'); fade(() => { scene.remove(T); G.tanker = null; G.mode = 'fly'; G.con = G.lv = 0; G.refCd = 45; P.spd = 200; P.inv = 2; P.dir.copy(f); tip('', 0); if (G.won) tip(backTip(), 0); rib.forEach(r => r.clear()); camP.copy(P.pos).addScaledVector(f, -40).add(v(0, 9, 0)); camL.copy(P.pos).addScaledVector(f, 70); }); }
  } else if (G.mode === 'land') {
    const D = ship.landDir, yaw = Math.atan2(-D.x, -D.z), RW = ship.runway, RT = RW ? 4.6 : 1.9, td = at(ship.land0).addScaledVector(D, 62), T1 = 6.2, h = jet.gearH; jet.gearK = Math.min(1, jet.gearK + dt); jet.hookK = RW ? 0 : Math.min(1, jet.hookK + dt); let s; if (G.t < T1) s = -(T1 - G.t) * 88; else { const u = Math.min(G.t - T1, RT); s = 88 * u - 44 / RT * u * u; if (!G.tdn) { G.tdn = 1; shake = .7; snd.noise(1, 3000, 200, .9); done('land'); for (let i = 0; i < 26; i++) fx.add(td.x + rnd(3), dY + .5, td.z + rnd(4), rnd(6), rnd(1, 5), rnd(4, 18), 1.6, 1.5, 8, .75, .77, .8, .5, 0); } }
    P.pos.copy(td).addScaledVector(D, s); const ht = s < 0 ? -s * .062 : 0; P.pos.y = dY + h + ht; P.yaw = yaw; P.roll = s < 0 ? Math.sin(G.t * 1.7) * .035 * Math.min(1, -s / 100) : 0; P.pitch = s < 0 ? .13 : damp(P.pitch, 0, 5, dt); P.dir.copy(D); pose(); syncJet(); burn(s < 0 ? .2 : 0); snd.engine(s < 0 ? .5 : .2);
    G.wing && (G.wing.m.visible = false); if (G.t < 3.4) cinem(P.pos.clone().addScaledVector(D, -34).add(v(6, 8, 0)), P.pos.clone().addScaledVector(D, 70).add(v(0, -3, 0)), 50, dt); else { const q = td.clone().addScaledVector(D, RW ? 150 : 52).add(v(RW ? -26 : -15, RW ? 4.5 : 3.2, 0)); if (!G.cut) { G.cut = 1; camP.copy(q); camL.copy(P.pos); } cinem(q, P.pos.clone().add(v(0, 1, 0)), 52, dt, 14); }
    if (G.t > T1 + (RW ? 5.4 : 3.3) && !G.lv) { G.lv = 1; tip('', 0); if (G.won) end(true); else fade(() => { const J = A.JETS[jetId]; P.hp = J.hp; P.fuel = 100; P.aam = J.aam; P.asm = J.asm; P.fl = 6; P.pos.copy(at(ship.cat)).add(v(0, h, 0)); P.yaw = P.pitch = P.roll = 0; P.spd = 0; P.dir.set(0, 0, -1); jet.fold = 0; jet.hookK = 0; if (G.wing) { scene.remove(G.wing.m); G.wing = null; } camP.copy(P.pos).add(v(9, 5, 27)); camL.copy(P.pos).add(v(0, 1.5, -14)); G.mode = 'deck'; G.t = 0; G.lv = G.tdn = G.cut = 0; $('launch').hidden = false; tip(`補給完成，再次${W_().go}升空。`, 0); }); }
  } else if (G.mode === 'dead') { cinem(camP.clone().add(v(0, 14 * dt, 0)), P.pos, 50, dt); if (G.t > 1.3) { slow = 1; if (G.m?.relief?.()) relieve(); else end(false); } }
  if (P) {
    if (G.mode === 'fly') { foes.forEach(e => updFoe(e, dt)); { const o = HT.tg, t = HT.pick(hunted(), P, G.lock, G.lockT, dt); aimGoal(); if (o !== t) trail.clear(); if (trail.m.visible = !!t && t.k === 'f' ) trail.update(dt, t.m.position.clone().addScaledVector(t.vel, -.05), .4, cam.position); } foes = foes.filter(e => { if (e.gone) scene.remove(e.m); return !e.gone; }); updWing(dt); G.m?.update(dt); } if (G.mode !== 'refuel' && G.mode !== 'land') updMsl(dt); tr.update(dt, bulletHit);
    if (shake > .001) { cam.position.add(v(rnd(shake), rnd(shake), rnd(shake))); shake *= Math.exp(-raw * 5); } world.update(dt, cam, P.pos);
  }
  if (hm?.s.hill) hm.s.hill.visible = G.mode !== 'fly' && cam.position.z > far - 6500; /* 機場四周的山只在機場看得到 */
  ambient(dt); fx.update(dt);
}
// 任務結束：先看清楚贏了還是輸了、打中幾次，按了才回作戰中心
function missionCard(win, go) {
  const hunt = G.mis.kind === 'hunt', m = G.m, e = document.createElement('div'); e.id = 'mend'; e.className = win ? 'ok' : 'no'; const R = [...(hunt ? [['魚雷命中', `${m.hits} / ${m.m.need}`], ['我軍軍艦', `剩 ${Math.round(m.fl)}%`]] : [['打下敵機', G.kills]]), ['飛行時間', `${Math.floor(G.clock / 60)} 分 ${Math.floor(G.clock % 60)} 秒`]];
  e.innerHTML = `<section role="dialog" aria-labelledby="mendt"><h2 id="mendt">${win ? '勝利' : '任務失敗'}</h2><p>${win ? hunt ? '093B 型核潛艦中雷，已經退走，航線守住了。' : `${foeN()}戰機退走了，天空${foeN() === '紅軍' ? '守住了' : '搶下來了'}。` : G.why || G.lost || '座機被擊落。'}</p><dl>${R.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><button class="go">繼續</button></section>`; document.body.append(e); const b = e.querySelector('button'); b.focus(); if (win) [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => snd.tone(f, .4, .12, 'sine'), i * 130)); const t0 = performance.now(); e.classList.add('lk'); setTimeout(() => e.classList.remove('lk'), 1100); b.onclick = () => { if (performance.now() - t0 < 1100) return; e.remove(); go(); };
}
function end(win) {
  if (G.over) return; G.over = 1; G.mode = 'over'; snd.engine(0); $('hud').hidden = true; if (G.mis?.done) { const m = G.mis, r = { win, lost: G.m.shot || 0, ...G.m.result() }; document.body.classList.remove('subwin'); return void setTimeout(() => missionCard(win, () => { clearAll(); G = { mode: 'camp', t: 0 }; $('mis').hidden = $('paused').hidden = true; tip('', 0); m.done(r); }), 420); } const n = Object.keys(G.man).length, J = A.JETS[jetId], tot = Math.round(G.pts + (win ? 300 + P.hp * 2 : 0)), k = G.mis ? jetId + G.mis.id : bestKey(), b = store.get('best', {}), nb = tot > (b[k] || 0); if (nb) { b[k] = tot; store.set('best', b); }
  const T = G.lost ? G.lost : win ? '任務完成' : G.crash ? '撞上建築墜毀' : '座機被擊落'; $('rechoose').hidden = !G.mis; $('nexts').hidden = true; $('endt').textContent = T; $('ends').textContent = win ? `${J.name} ${W_().deck}。` : `你撐到第 ${G.wave + 1} 波。${G.crash ? '低空飛越市區時留意「前方建築」警告，提早拉起。' : '留意來襲警告，早一點放熱焰彈。'}`; $('endd').innerHTML = [[`擊毀${foeN()}`, G.kills], ['飛行動作', n + '/' + MANS().length], ['總分', tot], ['最佳紀錄', b[k] + (nb ? '（新）' : '')]].map(([a, c]) => `<dt>${a}</dt><dd>${c}</dd>`).join(''); if (G.why) $('ends').textContent = G.why; $('end').hidden = false; $('again').focus(); if (G.mis) CAMP.missionEnd(win, G.m.result());
}

/* ---------- HUD ---------- */
const pv = v(0, 0, 0); function proj(p) { pv.copy(p).project(cam); const b = pv.z > 1; return [(pv.x * .5 + .5) * W, (-pv.y * .5 + .5) * H, b]; }
let hudT = 0, hudN = 0; function hud(dt) {
  o2.clearRect(0, 0, W, H); if (!P || G.mode === 'over' || G.mode === 'menu') return; cam.updateMatrixWorld(); if (['fly', 'cat'].includes(G.mode)) marks(); else G.inc = G.pull = 0; panel(dt); }
const mirTop = () => ($('mis').hidden || !$('mist').offsetHeight ? $('score') : $('mist')).getBoundingClientRect().bottom + 8;
// 主線空戰只在角落留敵機數，其他資訊放暫停畫面；其他任務的目標條件仍留細字
const rowsAll = () => (G.m?.rows?.() || []).filter(Boolean), sortie = () => rowsAll()[0]?.[0] === '敵機', rowsOf = () => sortie() ? [] : rowsAll(), waveT = () => G.m?.loop || G.wave < 0 ? `第 ${Math.max(1, G.wave + 1)} 波` : `第 ${G.wave + 1}/${G.waves.length} 波`;
let mapR; addEventListener('resize', () => mapR = null);
function marks() { const c = o2, f = '600 15px "Barlow Condensed",sans-serif'; c.font = f; c.textAlign = 'center'; c.lineWidth = 1.6;
  const [ax, ay] = proj(P.pos.clone().addScaledVector(P.dir, 1500)); c.strokeStyle = c.fillStyle = MIR.q || asw() ? 'transparent' : 'rgba(220,245,255,.9)'; c.beginPath(); c.arc(ax, ay, 9, 0, 7); c.moveTo(ax - 22, ay); c.lineTo(ax - 9, ay); c.moveTo(ax + 9, ay); c.lineTo(ax + 22, ay); c.moveTo(ax, ay - 9); c.lineTo(ax, ay - 17); c.stroke(); c.strokeStyle = 'rgba(220,245,255,.28)'; if (!touch && !asw()) { const RR = Math.min(W, H) * .3; c.beginPath(); c.arc(ax, ay, RR, 0, 7); c.stroke(); }
  if (mouse.on && !touch) { const mx = (mouse.x * .5 + .5) * W, my = (mouse.y * .5 + .5) * H; c.strokeStyle = 'rgba(159,216,255,.8)'; c.beginPath(); c.arc(mx, my, 5, 0, 7); c.stroke(); }
  const box = [[W / 2 - 40, H / 2 - 40, W / 2 + 40, H / 2 + 40]]; if (!asw() || !HT.goal || Math.hypot(HT.goal.m.position.x - P.pos.x, HT.goal.m.position.z - P.pos.z) > 650) HT.marks(c, W, H, P, proj, touch, G.lock, G.lockT); for (const e of [...foes].sort((a, b) => a.dist - b.dist)) if (!e.dead) {
    const q = e.m.position.clone(); if (e.T.sf) q.y += e.aimY || 14; let [x, y, b] = proj(q);
    // 反潛機打不到戰機：不畫鎖定框和箭頭，只留灰色小字，交給護航機
    if (asw()) { if (!b && e.dist < 3500 && x > 40 && x < W - 40 && y > 20 && y < H - 20) { c.fillStyle = 'rgba(205,214,220,.75)'; c.font = '600 11px "Barlow Condensed","Noto Sans TC",sans-serif'; c.fillText(`${ident(e).model}　護航機處理`, x, y - 12); } continue; }
    const L = e === G.lock, k = L && G.lockT > lockS(e); c.strokeStyle = c.fillStyle = k ? '#ff4b33' : L ? '#ffd23e' : 'rgba(255,120,100,.95)'; const tg = e === HT.tg; if (tg && (b || x < 24 || x > W - 24 || y < 24 || y > H - 24)) continue;
    if (b || x < 20 || x > W - 20 || y < 20 || y > H - 20) { let dx = x - W / 2, dy = y - H / 2; if (b) { dx = -dx; dy = -dy; } const a = Math.atan2(dy, dx), r = Math.min(W, H) * .4; x = W / 2 + Math.cos(a) * r; y = H / 2 + Math.sin(a) * r; c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(11, 0); c.lineTo(-6, -7); c.lineTo(-6, 7); c.fill(); c.restore(); continue; }
    const s = clamp(e.r * 2 / (e.dist || 1) * H, 9, touch ? 26 : 60); if (tg) { } else if (L) aimRing(c, x, y, k ? 1 : G.lockT / lockS(G.lock)); else { c.beginPath(); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.moveTo(x + i * s, y + j * s * .5); c.lineTo(x + i * s, y + j * s); c.lineTo(x + i * s * .5, y + j * s); } c.stroke(); }
    if (!tg && e.U?.stl) { c.save(); c.shadowColor = '#000'; c.shadowBlur = 4; c.fillStyle = '#ffd98a'; c.font = '700 11px "Barlow Condensed","Noto Sans TC",sans-serif'; c.fillText('匿蹤', x, y - s - 6); c.restore(); }
    if (tg || e.boss) drawTag(c, x, y - 34, ident(e), e.dist, { size: touch ? 10 : 11, hot: L, aim: true });
  }
  if (world.places && G.mode === 'fly' && (G.pt ??= G.clock + 14) > G.clock) { c.font = `600 ${touch ? 11 : 12}px "Noto Sans TC",sans-serif`; c.fillStyle = `rgba(242,245,246,${clamp(G.pt - G.clock, 0, .92)})`; c.shadowColor = '#000'; c.shadowBlur = 5; for (const [t, X, Y, Z] of world.places) { const [x, y, b] = proj(v(X, Y, Z)); if (!b) c.fillText(t, x, y); } c.shadowBlur = 0; }
  if (G.m && !G.won && G.mode === 'fly') for (const o of G.m.marks()) { const [x, y, b] = proj(o.p); if (b || HT.goal && o.p.distanceTo(HT.goal.m.position) < 1) continue; c.strokeStyle = c.fillStyle = o.hot ? '#ffb03e' : o.f ? '#7fe0b4' : '#9fd8ff'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 8, y - 12); c.lineTo(x + 8, y - 12); c.closePath(); c.stroke(); c.font = '600 12px "Barlow Condensed","Noto Sans TC",sans-serif'; if (o.tor) { c.shadowColor = '#000'; c.shadowBlur = 4; c.font = '700 13px "Barlow Condensed","Noto Sans TC",sans-serif'; c.fillText(o.t, clamp(x, 70, W - 70), y - 18); c.shadowBlur = 0; } else if (!touch || Math.abs(x - W / 2) < W * .2) c.fillText(o.t, x, y - 18); }
  if (G.mode === 'fly') { const [x, y0, b] = proj(P.pos), J = A.JETS[jetId], z = 4 / P.pos.distanceTo(cam.position) * H; if (!b) drawOwn(c, x, y0, z * 1.1, P.hp / J.hp, touch, clamp(P.fuel / 100, 0, 1)); }
  if (G.wing && G.mode === 'fly') { const q = G.wing.m.position.clone(); q.y += 6; const [x, y, b] = proj(q), sd = A.JETS[jetId].side; if (!b) drawAlly(c, x, y, { model: modelOf(G.wing.n), hp: 1, maxHp: 1 }, { size: touch ? 10 : 11, lab: '僚機', box }); }
  if (G.tags?.length) G.tags = G.tags.filter(t => { const a = G.clock - t.s; if (a > 3.6) return false; if (!t.e.gone) t.p.copy(t.e.m.position); const [x, y, b] = proj(t.p); if (!b) drawKill(c, x, y - 18, t.e, t.d, a, touch ? 10 : 11); return true; });
  if (G.pip && MIR.q) MIR.frame(c, G.pip.t, G.pip.c);
  if (G.mode === 'fly' && !HT.tg && HT.goal) HT.line(c, P, mapR ||= $('map').getBoundingClientRect(), touch, '', 1);
  if (G.mode === 'fly' && HT.tg) { ident(HT.tg); MIR.q && MIR.frame(c, `後方 ${dkm(HT.tg.dist)}`); HT.line(c, P, mapR ||= $('map').getBoundingClientRect(), touch, HT.tg.model, HT.list?.length || 1); }
  for (const m of msl) if (!m.own && !m.lost && !m.decoy) { const [x, y, b] = proj(m.m.position); if (!b) { c.strokeStyle = '#ff4b33'; c.beginPath(); c.moveTo(x, y - 11); c.lineTo(x + 11, y); c.lineTo(x, y + 11); c.lineTo(x - 11, y); c.closePath(); c.stroke(); } }
}
const TB = {};
// 武器按鈕：打得到才亮。轉向、返程、天上沒有敵人的時候全部變暗
function litBtns(J) {
  if (!touch) return; const fly = G.mode === 'fly' && P.alive, live = foes.filter(e => !e.dead), turn = HT.snap > 0, l = G.m?.label() || '', all = !fly || G.won || P.man;
  NOW.dim(TB.gun, all || !live.some(e => e.dist < 900 && inFront(e) > .93)); if (!J.asw) NOW.dim(TB.skill, all || turn || P.sk <= 0 && P.skCd <= 0 && !(J.sk === 'salvo' ? live.some(e => e.dist < 3800 && inFront(e) > .55) : live.length));
  if (/ 剩 /.test(l)) { const w = G.won ? '沒有目標' : G.m.why?.() || (turn ? '轉向中' : ''); NOW.dim(TB.sup, !!w, w); } else NOW.dim(TB.sup, false); if (G.won && !J.asw) NOW.none(TB.msl);
}
// 下一步寫一句，該按的按鈕亮黃框
function nextStep(J) {
  if (J.asw && G.mode === 'fly' && !G.won && P.alive) { if (G.inc > .25 && P.fl > 0) return NOW.show(`飛彈來襲，按${touch ? '「熱焰」' : ' X'}`, TB.flare); const [t, b] = G.m.now(P, touch); return NOW.show(t, b && TB[b]); }
  if (G.mode !== 'fly' || G.won || !P.alive || P.man) return NOW.hide(); const e = G.lock || HT.tg; if (!e || e.dead) return NOW.none(TB.msl); const p = e.m.position, sf = !!e.T.sf, dx = p.x - P.pos.x, dy = p.y + (sf ? e.aimY || 14 : 0) - P.pos.y, dz = p.z - P.pos.z, h = Math.hypot(dx, dz), d = Math.hypot(h, dy);
  zoom({ g: 700, gk: 1, r: (sf ? 5200 : 3400) * (G.lr || 1), k: sf ? 148 : { idf: 60, m2000: 60 }[jetId] || (A.JETS[jetId]?.side === 'CN' ? 200 : 100) }); NOW.jet({ inc: G.inc > .25, md: (1 - G.inc) * 3000, cw: P.flT > G.clock ? 1 : 0, cm: P.fl, tg: { d, yaw: wrap(Math.atan2(-dx, -dz) - P.yaw), pitch: Math.atan2(dy, h) - P.pitch }, lock: G.lock ? G.lockT / lockS(G.lock) : -1, ammo: sf ? P.asm : P.aam, cd: P.mCd, rng: (sf ? 5200 : 3400) * CLOSER(e) * (G.lr || 1), grng: 700, aim: inFront(e) > .994, snap: HT.snap > 0, hard: true }, $('btns'), touch);
}
function panel(dt) { if ((hudT -= dt) > 0) return; hudT = .1; const J = A.JETS[jetId]; misPanel(); nextStep(J); litBtns(J);
  { const n = left(), w = !G.won && !foes.some(e => !e.dead && !e.T.st) && G.wave < G.waves.length - 1, set = (e, h) => { if (e.innerHTML !== h) e.innerHTML = h; }; set($('s2'), sortie() ? `敵機 <b>${parseInt(rowsAll()[0][1])}</b> 架` : asw() ? `潛艦 <b>${G.won ? 0 : 1}</b> 艘` : `敵人 <b>${G.won ? 0 : n}</b> 個`); set($('wave'), G.won ? '已擊退' : w && !n ? `${Math.max(1, Math.ceil(G.nextW))} 秒後來襲` : ''); }
  { const sf = G.lock?.T.sf, set = (a, n) => { const b = TB[a], v = String(n); if (b.dataset.n !== v) { b.dataset.n = v; b.classList.toggle('out', v === '0'); } }; set('msl', sf ? P.asm : P.aam); set('flare', P.fl); const ring = (a, k) => TB[a].style.setProperty('--p', clamp(k, 0, 1).toFixed(2)), l = G.m?.label() || ''; if (P.skCd > (P.skM || 0)) P.skM = P.skCd; if (P.skCd <= 0) P.skM = 0;
    ring('skill', P.skM ? 1 - P.skCd / P.skM : 1); TB.skill.classList.toggle('wait', P.skCd > 0); TB.skill.classList.toggle('act', P.sk > 0); const q = J.asw && G.m; if (q && TB.msl.querySelector('span').textContent !== '魚雷') TB.msl.querySelector('span').textContent = '魚雷'; ring('msl', q ? q.con / 100 : G.lock ? P.mCd > 0 ? 0 : G.lockT / lockS(G.lock) : 0); TB.msl.classList.toggle('lock', q ? q.ready : !!G.lock && G.lockT > lockS(G.lock) && P.mCd <= 0); TB.msl.classList.toggle('dim', !!q && !q.ready); if (G.inc > 0) G.thr = G.clock + 1.2; TB.flare.classList.toggle('no', !!J.asw && !(G.thr > G.clock)); TB.boost.classList.toggle('act', P.ab > .6); TB.hard.classList.toggle('go', HT.snap > 0);
    TB.sup.hidden = !l; if (l && TB.sup.l !== l) { TB.sup.l = l; const n = l.match(/剩 (\d+)/); TB.sup.querySelector('span').textContent = n ? ({ 天: '天弓', 愛: '愛國者', 標: '標準六', 紅: '紅旗-9', 海: '伴航', 神: '伴航', 聲: '浮標', A: '反艦' })[l[0]] || '鷹擊-20' : l.slice(-2); n ? TB.sup.dataset.n = n[1] : delete TB.sup.dataset.n; }
    const fly = G.mode === 'fly'; $('touch').classList.toggle('off', !fly); $('btns').classList.toggle('su', !!l); TB.refuel.hidden = J.asw || !fly || G.won || P.fuel > 45 || W_().man.refuel === 0; TB.land.hidden = J.asw || !fly || !(G.won || P.hp < J.hp * .45 || P.aam + P.asm === 0 || (P.fuel < 30 && W_().man.refuel === 0)); TB.land.textContent = G.won ? `${W_().to}　完成任務` : `${W_().to}補給`; TB.land.classList.toggle('go', !!G.won); const wn = J.w[!sf ? 0 : G.lock.rad ? 3 : G.lock.k === 'g' ? 2 : 1]; if ($('ammo').textContent !== wn) $('ammo').textContent = wn; }
  $('warn').textContent = G.inc > 0 ? `${G.incN || '飛彈'} 來襲　` + (touch ? '' : '按 X 放熱焰彈') : G.pull && P.pos.y < 400 ? '注意高度' : ''; if (G.pull && P.pos.y < 400) NOW.note('注意高度，往上拉', .4); if (G.inc > 0 && (G.wb = (G.wb || 0) - .1) < 0) { G.wb = .5 - G.inc * .35; snd.tone(980, .08, .09); }
  if (hudN++ % 10 === 0) mapR = null; if (G.mode !== 'fly') HT.pick(hunted(), P, null, 0, .1); HT.radar(mp, P, { islands: world.islands, tower: world.tower, marks: G.m && !G.won ? G.m.marks() : [], ship: far ? null : ship.position, foes, dim: asw(), msl: msl.filter(m => !m.own && !m.lost && !m.decoy).map(m => m.m.position) });
}

/* ---------- 選單 ---------- */
let spin = 0, FIELD = null, demoK = '';
// 纏鬥的大廳背景：先顯示主視覺，場景建好後換成即時空戰
function demo(d) {
  const k = d ? [d.map, d.me, d.foe].join() : ''; if (k === demoK && (!d || FIELD?.on === 'demo')) return; demoK = k; if (!d || !FIELD) { if (FIELD?.on === 'demo') { FIELD.stopDemo(); rpass.scene = scene; rpass.camera = cam; R.toneMappingExposure = world.cfg.exp; } delete $('menu').dataset.live; return; }
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; setTimeout(() => { if (demoK !== k || $('menu').hidden) return; FIELD.demo(d.map, d.me, d.foe); rpass.scene = FIELD.scene; rpass.camera = FIELD.cam; R.toneMappingExposure = FIELD.world.cfg.exp; o2.clearRect(0, 0, W, H); $('menu').dataset.live = 1; }, 90);
}
const LOB = new Lobby({ level: () => LOB.draw(jetId, mapId, store.get('best', {})[bestKey()]), jets: A.JETS, maps: MAPS, store, touch, turn: a => { spin -= a; }, demo,
  pickJet(k) { if (k !== jetId) setJet(k); drawMenu(); snd.tone(520, .05, .04, 'sine'); }, pickMap(k) { if (k !== mapId) fade(() => { setMap(k); wakeM.uniforms.time = world.u.time; drawMenu(); }); },
  play(m, d) { if (m === 'fly') return start(); if (m === 'cmd') { snd.init(); return CMD.open(d); } if (m === 'dog') { FIELD.cfg = null; FIELD.mode = 'DOG'; FIELD.arena = d.map; const b = ARSENAL[d.me].faction === 'BLUE'; $('fjb').value = b ? d.me : d.foe; $('fjr').value = b ? d.foe : d.me; return fade(() => { $('field').hidden = false; FIELD.start(b ? 'BLUE' : 'RED'); }); } if (FIELD.mode === 'DOG') FIELD.mode = null; FIELD.menu(); } });
function drawMenu() {
  LOB.draw(jetId, mapId, store.get('best', {})[bestKey()]); for (const i of ['rot', 'flip', 'undo']) $(i).hidden = !custom[jetId];
}
const KEYS = touch ? [['左搖桿', '控制方向'], ['追敵', '變大發藍光時點一下，自動轉向目標'], ['點雷達', '換下一個目標'], ['機砲／飛彈', '先鎖定再發射'], ['熱焰', '變大發紅光時馬上按，甩開飛彈'], ['加力／減速', '點一下開，再點一下關'], ['加油／返航', '補燃油、補彈藥'], ['飛行動作', '點上方「動作」，選一個就會做']] : [['滑鼠或 WASD', '控制方向，往上移就爬升'], ['Q', '按一下，自動轉到目標出現在前方'], ['Tab／C', '換目標／切換同框視角'], ['空白鍵／左鍵', '機砲'], ['F／右鍵', '飛彈，自動分空對空和反艦'], ['X', '熱焰彈'], ['E', '機種專長'], ['Shift／Z', '加力／減速'], ['1 至 6', '特技動作'], ['R／L', '空中加油／返航著陸'], ['T', '戰役支援指令'], ['P', '暫停']]; $('keys').innerHTML = KEYS.map(([a, b]) => `<b>${a}</b><span>${b}</span>`).join('');
const PZ = pausePage($('paused'), { go: 'resume', quit: 'quit', quitT: '離開', duo: 1, keys: '<h3 id="manc"></h3><ol id="manl"></ol>' + $('keys').innerHTML }); $('again').onclick = () => { if (G.mis && !CAMP.replay()) return; start(G.mis); }; $('sup').onclick = supSwitch; $('back').onclick = $('quit').onclick = () => { if (G.mis?.done) { paused = false; $('paused').hidden = true; return end(false); } CAMP.toMenu(); toMenu(); }; $('launch').onclick = launch; $('pause').onclick = $('resume').onclick = pauseT; $('manl').onclick = e => { const k = e.target.closest('li')?.dataset.k; if (k) { pauseT(); act(k); } };
const sndUI = () => { for (const b of document.querySelectorAll('[data-snd]')) knob(b, snd.on, snd.on ? 'snd' : 'off'); $('msnd').setAttribute('aria-pressed', snd.on); $('msnd').lastElementChild.textContent = snd.on ? '聲音開' : '聲音關'; }, sndT = () => { snd.on = !snd.on; store.set('snd', snd.on); snd.init(); if (snd.m) snd.m.gain.value = snd.on ? .5 : 0; if (!snd.on) window.speechSynthesis?.cancel(); sndUI(); snd.tone(900, .08, .1, 'sine'); }; snd.ui = sndUI; $('msnd').onclick = sndT; document.addEventListener('click', e => { if (e.target.closest('[data-snd]')) sndT(); });
const duoUI = hit => { knob($('duo'), HT.duo); const d = HT.tg && HT.tg.m.position.distanceTo(P.pos); if (hit) { pzV = 3.2; $('duoh').textContent = HT.duo ? `同框視角開了：1.5 公里內，敵我兩架一起入鏡。${d ? `最近的敵人在 ${dkm(d)}。` : ''}` : '同框視角關了：鏡頭固定跟在自己飛機後面。'; } };
const nextTg = () => { if (G.mode !== 'fly') return; const o = HT.tg, t = HT.next(P); if (t && t !== o) { ident(t); tip(`改追 ${t.model}`, 1.5); snd.tone(700, .06, .05, 'sine'); } else tip(t ? '只剩這一個目標。' : HT.goal ? `空中沒有敵機，跟著箭頭去「${HT.goal.lab}」。` : '目前沒有目標。', 2); }, duoT = () => { HT.duo = !HT.duo; store.set('duo', HT.duo); duoUI(1); if (G.mode === 'fly' && !paused) tip(HT.duo ? '同框視角：接近敵機時，兩架一起入鏡。' : '一般視角：鏡頭固定在自己機後。', 2.5); }; $('map').addEventListener('pointerdown', e => { e.preventDefault(); nextTg(); }); $('duo').onclick = duoT; duoUI();
let pzV = 0, pzT = 0, pzC = null;
function pauseT() {
  if (hold || FIELD?.on || ['menu', 'over', 'camp'].includes(G.mode)) return; paused = !paused; $('paused').hidden = !paused; if (!paused) { if (pzC) { cam.position.copy(pzC.p); cam.quaternion.copy(pzC.q); cam.fov = pzC.f; cam.updateProjectionMatrix(); pzC = null; } return; }
  snd.engine(0); MIR.clear(); pzV = 0; pzT = .7; pzC = { p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov }; $('duoh').textContent = ''; const J = A.JETS[jetId], n = foes.filter(e => !e.dead).length;
  PZ.show(`${J.name}　${G.ln ? G.ln + '　' : ''}${{ deck: '準備起飛', cat: '起飛中', land: '返航中', refuel: '空中加油' }[G.mode] || (n ? `敵方還有 ${n} 個` : '空中巡弋')}`, [['hp', '機體', P.hp / J.hp], ['fuel', '燃油', P.fuel / 100], ['msl', '飛彈', P.aam + P.asm], ['hard', '擊落', G.kills || 0], ['skill', '得分', G.pts], ['play', '波次', waveT().replace(/[第波\s]/g, '')], ...(sortie() ? rowsAll().slice(1).map(q => [/^我軍/.test(q[0]) ? 'duo' : 'msl', q[0].replace('我軍 ', ''), parseInt(q[1])]) : [])]); drawMan(); $('resume').focus({ preventScroll: true });
}
// 暫停時鏡頭繞著自己的飛機；切換同框視角時，先讓玩家看到那個鏡頭
function pauseCam(dt) {
  pzV -= dt; const T = HT.tg && !HT.tg.dead && HT.tg.m.position, tall = W < H, o = P.pos.clone(); let e, l = o.clone(), f = tall ? 46 : 34;
  // 開：長鏡頭把自己和最近的敵機拉進同一格；關：跟在機後
  if (pzV > 0) { const on = HT.duo && T && T.distanceTo(o) < 2600, q = on ? T.clone().sub(o).normalize() : P.dir.clone(), s = v(-q.z, 0, q.x).normalize(); e = o.clone().addScaledVector(q, on ? -125 : -38).addScaledVector(s, on ? 9 : 0); e.y += on ? 9 : 10; l = o.clone().addScaledVector(q, on ? 600 : 80); l.y -= on ? tall ? 10 : 42 : tall ? 0 : 22; f = on ? tall ? 25 : 17 : tall ? 64 : 50; }
  else { if (!matchMedia('(prefers-reduced-motion:reduce)').matches) pzT += dt * .16; const a = P.yaw + pzT, d = tall ? 40 : 27; e = o.clone().add(v(-Math.sin(a) * d, d * .22, -Math.cos(a) * d)); l.y += tall ? 0 : -1.9; }
  e.y = Math.max(e.y, Math.max(0, world.h(e.x, e.z)) + 3); cam.position.lerp(e, 1 - Math.exp(-7 * dt)); cam.up.set(0, 1, 0); cam.lookAt(l); cam.fov = f; cam.updateProjectionMatrix();
}
document.addEventListener('visibilitychange', () => { if (document.hidden && !paused && G.mode === 'fly') pauseT(); }); document.addEventListener('zoomed', () => { if (!paused && G.mode === 'fly') pauseT(); }); noZoom();
function act(k) { ({ 1: () => manoeuvre('alpha'), 2: () => manoeuvre('skim'), 3: () => manoeuvre('bank'), 4: () => manoeuvre('inv'), 5: () => manoeuvre('brk'), 6: () => manoeuvre('zoom'), R: refuel, L: land, F: shootMissile })[k]?.(); }
addEventListener('keydown', e => { if (FIELD?.on || CMD.active || CAMP?.active || G.mode === 'camp' || G.mode === 'menu' || G.mode === 'over') return; if (/^(Space|Arrow|Tab)/.test(e.code) && !paused) e.preventDefault(); if (e.repeat) return; key[e.code] = true; if (e.code === 'KeyP' || e.code === 'Escape') return pauseT(); if (paused || hold) return; if (e.code === 'Space') launch(); const d = /^(?:Digit|Numpad)([1-6])$/.exec(e.code); if (d) act(d[1]); ({ KeyF: shootMissile, KeyX: flare, KeyE: skill, KeyR: refuel, KeyL: land, KeyT: supSwitch, Tab: nextTg, KeyC: duoT })[e.code]?.(); });
addEventListener('keyup', e => { key[e.code] = false; }); addEventListener('blur', () => { for (const k in key) key[k] = false; fire = false; });
if (!touch) { addEventListener('pointermove', e => { mouse.on = !e.target.closest?.('#hud button,#touch button,#stick'); mouse.x = e.clientX / W * 2 - 1; mouse.y = e.clientY / H * 2 - 1; }); document.addEventListener('mouseleave', () => mouse.on = false); const gl = $('gl'); gl.addEventListener('pointerdown', e => { if (e.button === 0) fire = true; if (e.button === 2) shootMissile(); }); addEventListener('pointerup', () => fire = false); addEventListener('contextmenu', e => { if (G.mode !== 'menu') e.preventDefault(); }); }
// 觸控
// 以開火鍵為圓心的兩道弧：[代號, 名稱, 直徑, 半徑, 角度（0 左、90 上）]
{ $('btns').innerHTML = [['gun', '機砲', 88, 0, 0], ['boost', '加力', 56, 95, -4], ['msl', '飛彈', 68, 96, 43], ['flare', '熱焰', 56, 95, 90], ['brake', '減速', 44, 150, 14], ['hard', '追敵', 54, 154, 35], ['skill', '專長', 48, 152, 58], ['sup', '支援', 48, 151, 81]].map(([a, t, d, r, k]) => `<button data-a="${a}" aria-label="${t}" style="width:${d}px;height:${d}px;right:${(48 + r * Math.cos(k * Math.PI / 180) - d / 2).toFixed(1)}px;bottom:${(48 + r * Math.sin(k * Math.PI / 180) - d / 2).toFixed(1)}px"><svg viewBox="0 0 24 24" aria-hidden="true">${IC[a]}</svg><span>${t}</span></button>`).join('') + '<div id="ctx"><button data-a="refuel">呼叫加油</button><button data-a="land">返航補給</button></div>';
  for (const b of $('btns').querySelectorAll('button')) TB[b.dataset.a] = b;
  if (!touch) keyTags($('btns'), KEYJ);
  const TH = holder((k, on) => key['t_' + k] = on); TG = toggles(key, k => TB[k], ['boost', 'brake']);
  $('btns').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); b.setPointerCapture(e.pointerId); const a = b.dataset.a; navigator.vibrate?.(8); if (TG.has(a)) { const on = TG.flip(a); snd.tone(on ? 620 : 360, .07, .06); return; } TH.down(a); ({ refuel, land, skill, flare: () => { flare(); if (asw() && P.fl >= 0) skill(1); }, sup: supSwitch, hard: () => HT.snap = 6, msl: shootMissile, zoom: () => manoeuvre('zoom') })[a]?.(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('btns').addEventListener(t, e => { const b = e.target.closest('button'); if (b) TH.up(b.dataset.a); });
  const s = $('stick'), n = s.firstElementChild; let id = null; const mv = e => { if (e.pointerId !== id) return; const r = s.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l; n.style.transform = `translate(${stick.x * 44}px,${stick.y * 44}px)`; }; s.addEventListener('pointerdown', e => { id = e.pointerId; stick.on = 1; s.setPointerCapture(id); mv(e); }); s.addEventListener('pointermove', mv); for (const t of ['pointerup', 'pointercancel']) s.addEventListener(t, () => { id = null; stick.on = 0; stick.x = stick.y = 0; n.style.transform = ''; }); }

/* ---------- Tripo GLB 匯入 ---------- */
function idb(mode, f) { return new Promise((ok, no) => { try { const r = indexedDB.open('fs_models', 1); r.onupgradeneeded = () => r.result.createObjectStore('m'); r.onerror = no; r.onsuccess = () => { const t = r.result.transaction('m', mode), q = f(t.objectStore('m')); t.oncomplete = () => ok(q.result); t.onerror = no; }; } catch (e) { no(e); } }); }
async function loadGLB(buf, id, turn = 0, flip = 0) {
  const keep = window.createImageBitmap; let g; try { window.createImageBitmap = undefined; const pr = new GLTFLoader().parseAsync(buf.slice(0), ''); g = await pr; } finally { window.createImageBitmap = keep; }
  const m = g.scene, w = new THREE.Group(), b = new THREE.Box3().setFromObject(m), s = b.getSize(v(0, 0, 0)), c = b.getCenter(v(0, 0, 0)); if (!(s.length() > 0)) throw Error('empty'); m.position.sub(c); const i = new THREE.Group(); i.add(m); const L = A.JETS[id].build().L; i.scale.setScalar(L / Math.max(s.x, s.z)); if (s.x > s.z) i.rotation.y = Math.PI / 2; w.add(i); w.rotation.order = 'ZYX'; m.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); const cu = custom[id] = { g: w, buf, turn, flip }; orient(cu);
}
function orient(c) { c.g.rotation.set(0, c.turn * Math.PI / 2, c.flip ? Math.PI : 0); }
const saveC = () => { const c = custom[jetId]; idb('readwrite', s => c ? s.put({ buf: c.buf, turn: c.turn, flip: c.flip }, jetId) : s.delete(jetId)).catch(() => { }); };
$('glb').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; $('impmsg').textContent = '讀取中'; try { await loadGLB(await f.arrayBuffer(), jetId); setJet(jetId); saveC(); $('impmsg').textContent = '已換上。機頭若沒朝向艦首，按「轉 90 度」。'; } catch (x) { console.warn(x); $('impmsg').textContent = '這個檔案讀不進來。請在 Tripo 匯出未壓縮的 GLB 再試。'; } drawMenu(); };
$('rot').onclick = () => { const c = custom[jetId]; c.turn = (c.turn + 1) % 4; orient(c); saveC(); }; $('flip').onclick = () => { const c = custom[jetId]; c.flip = c.flip ? 0 : 1; orient(c); saveC(); }; $('undo').onclick = () => { delete custom[jetId]; saveC(); setJet(jetId); $('impmsg').textContent = '已還原內建模型。'; drawMenu(); };

/* ---------- 迴圈 ---------- */
let last = 0, acc = 0, frames = 0, late = 0, manual = false;
// 首頁地圖或進場影片蓋滿畫面時，後面的 3D 機場看不到，不必畫；否則顯示卡會被占滿，影片跟著卡住
const covered = () => !!document.querySelector('.cut:not(.ld):not(.out)') || ($('title').hidden || $('title').classList.contains('off')) && !$('menu').hidden && $('menu').dataset.mode === 'cmd';
function frame(dt) { if (CMD.active) return CMD.update(dt); if (!manual && covered()) return; if (FIELD?.on) { FIELD.frame(dt); if (rpass.scene) comp.render(); return; } if (CAMP?.active) { CAMP.update(dt); if (CAMP.gl) comp.render(); return; } if (!paused && !hold) { step(dt * slow, dt); hud(dt); } else if (paused) pauseCam(dt); comp.render(); }
// 畫質自動調整：太慢才降，先關光暈再降解析度；降了沒變快（例如手機省電模式鎖 30 格）就還原
const Q = { lv: 0, max: touch ? 3 : 4, f0: 0, lock: false }, pr0 = pr;
function quality(lv) { Q.lv = lv; bloom.enabled = lv < 1; pr = Math.max(Math.min(1, pr0), pr0 * [1, 1, .86, .74, .62][lv]); size(); }
function loop(t) {
  requestAnimationFrame(loop); if (manual) return; const gap = t - last, raw = Math.min(.05, gap / 1000 || .016); last = t; frame(raw);
  // 連續好幾格都超過 0.2 秒：電腦真的跑不動，馬上降畫質；只有一格（切換分頁）不算
  if (gap > 200) { frames = 0; acc = 0; if (gap < 2500 && ++late >= 5 && Q.lv < Q.max) { late = 0; quality(Q.lv + 1); } return; } late = 0; acc += gap; if (++frames < 90) return; const f = 90000 / acc; frames = 0; acc = 0;
  if (Q.lock) return; if (Q.f0 && f < Q.f0 * 1.08) { quality(Q.lv - 1); Q.lock = true; return; } if (f < 36 && Q.lv < Q.max) { Q.f0 = f; quality(Q.lv + 1); } else Q.f0 = 0;
}
const CMD = new Command({ store, snd, fade, menu: toMenu, hide() { $('menu').hidden = $('end').hidden = $('hud').hidden = true; clearAll(); G = { mode: 'camp', t: 0 }; },
  field(c) { FIELD.story(c); }, coop: () => COOP, phases: () => CAMP.P,
  warm() { FIELD?.warm((s, c) => { R.setRenderTarget(comp.renderTarget1); const p = R.compileAsync(s, c); R.setRenderTarget(null); return p.catch(() => { }); }, (s, c) => { if (!CMD.active || FIELD.on) return; const a = rpass.scene, b = rpass.camera; rpass.scene = s; rpass.camera = c; comp.render(); rpass.scene = a; rpass.camera = b; }); },
  // 直接在戰區上空開始，不必每次都從跑道滑行
  fly(m) { if (jetId !== (m.jet || 'f16v')) setJet(m.jet || 'f16v', 1); if (mapId !== m.map) { setMap(m.map); wakeM.uniforms.time = world.u.time; } start(m); jet.fold = 0; $('launch').hidden = true; airborne(); } });
size(); setJet(jetId); toMenu();
CAMP = new Campaign({ snd, store, touch, fade, jetName: () => A.JETS[jetId].name, go: () => start(G.mis),
  view(b) { rpass.scene = b ? b.scene : scene; rpass.camera = b ? b.cam : cam; R.toneMappingExposure = b ? 1.05 : world.cfg.exp; bloom.strength = b ? .6 : .42; if (b) b.size?.(W / H); },
  hideMenu() { $('menu').hidden = $('end').hidden = $('hud').hidden = true; clearAll(); G = { mode: 'camp', t: 0 }; }, menu: toMenu,
  field(c) { FIELD.campaign(c); },
  launch(mis) { if (mapId !== mis.map) { setMap(mis.map); wakeM.uniforms.time = world.u.time; } start(mis); if (asw()) { $('launch').hidden = true; airborne(); } else if (!far) tip(mis.objectives.join('；') + '。', 9); },
  // 戰役依陣營配機；機庫選的飛機不會被蓋掉
  crew(side, next) { const L = Object.keys(A.JETS).filter(k => A.JETS[k].side === side && !A.JETS[k].only), m = store.get('crew', {}), c = A.JETS[jetId].side === side && !A.JETS[jetId].only ? jetId : L.includes(m[side]) ? m[side] : L[0], id = next ? L[(L.indexOf(c) + 1) % L.length] : c; if (id !== jetId) setJet(id, 1); m[side] = id; store.set('crew', m); return { n: L.length, next: A.JETS[L[(L.indexOf(id) + 1) % L.length]].name }; },
  back() { const id = store.get('jet', 'f16v'); if (A.JETS[id] && id !== jetId) setJet(id); } });
(async () => { for (const id of Object.keys(A.JETS)) { try { const c = await idb('readonly', s => s.get(id)); if (c) await loadGLB(c.buf, id, c.turn, c.flip); } catch { } } if (custom[jetId]) { setJet(jetId); drawMenu(); } })();
FIELD = new Field({ snd, touch, nat: () => LOB.side, coop: () => CMD.war && COOP, noise, ov: o2, fade, env: w => envOf(w).texture,
  enter(s, c, e) { $('menu').hidden = $('hud').hidden = true; if (G.mode !== 'field') { clearAll(); G = { mode: 'field', t: 0 }; } rpass.scene = s; rpass.camera = c; R.toneMappingExposure = e; bloom.strength = .42; },
  leave() { o2.clearRect(0, 0, W, H); snd.engine(0); rpass.scene = scene; rpass.camera = cam; R.toneMappingExposure = world.cfg.exp; },
  exit() { CAMP?.toMenu(); rpass.scene = scene; rpass.camera = cam; R.toneMappingExposure = world.cfg.exp; toMenu(); } }); $('fieldb').onclick = () => FIELD.menu(); demoK = ''; drawMenu();
if (jetId !== 'f16v') setJet('f16v', 1); // 開場固定是松山機場與 F-16V
let ready = 0, tapped = window.__tap || 0; let going = 0; const go = () => { if (going) return; going = 1; last = performance.now(); requestAnimationFrame(loop); }, enter = () => { go(); snd.init(); setJet(store.get('jet', 'f16v')); drawMenu(); COOP.link(); { if (/[?&]try=kinmen\b/.test(location.search)) { try { history.replaceState(null, '', location.pathname); } catch { } $('menu').hidden = true; FIELD.story({ aa: { solo: 1, w: 'stg', kind: 'heli', n: 7, n0: 7, z8: 2, byLv: lv => { const n = lvN(7, lv); return { n, n0: n, z8: Math.floor(n / 3), lim: lvN(2, lv) }; }, ammo: 30, where: '金門莒光樓', site: 'kinmen', mini: 'juk', g20: 1, sea: 'ocean_d' }, done: () => { $('menu').hidden = false; drawMenu(); } }); } const T = { yanping: 'tyyp', jinmen: 'tyjp', jinmen2: 'tyjy', yanping2: 'tyyw', yanping3: 'tyyz', jinmen3: 'tyjc', jinmen4: 'tyjf', jinmen5: 'tyjt', jinmen6: 'tyjw', bridge: 'tybr', oldstreet: 'tyold', roof: 'tyroof', plaza: 'tywc', shops: 'tyshop', station: 'tysta', hospital: 'tyhos', hospitalroof: 'tyhot', hospitalpark: 'tyhop', hospitalave: 'tyhog', parkroad: 'tyhpk', avenue: 'tyhav', parking: 'tyhpg' }, Y = { taoyuan: 'tyst', airport: 'tyap', raohe: 'raohe', kokusai: 'nahast', lane: 'nahalane', dadaocheng: '' }, q = /[?&]street=(\w+)/.exec(location.search); if (q && (q[1] === 'free' || q[1] === 'jinmen3d' || q[1] in T || q[1] in Y)) { try { history.replaceState(null, '', location.pathname); } catch { } $('menu').hidden = true; const y = /^(hospital|park|avenue)/.test(q[1]) ? 'typz' : T[q[1]] ? 'tyst' : Y[q[1]]; FIELD.story({ street: 1, trial: 1, walk: q[1] === 'free' || q[1] === 'jinmen3d', map: q[1] === 'jinmen3d' ? 'jm' : 'yp', city: y || 'dadao', at: T[q[1]], n: 15, jav: y ? 0 : 1, h: 12, done: () => { $('menu').hidden = false; drawMenu(); } }); } } $('title').classList.add('off'); setTimeout(() => $('title').hidden = true, 600); };
const AMB = new Ambient(snd, () => CMD.side, () => ['deck', 'cat', 'fly', 'cine', 'land', 'refuel'].includes(G.mode) || FIELD?.on === 'aa' || FIELD?.on === 'street' || FIELD?.on === 'play', () => CAMP?.active); window.speechSynthesis?.getVoices(); keepSound(snd);
{ let was = 0; setInterval(() => { const q = AMB.fight() && !document.querySelector('.cut'); if (!!q !== !!was) turnTip(was = q); }, 300); } // 直式進戰鬥時提示可以轉橫式
const COOP = new Coop({ snd, touch, play(c, story) { loading(document.body, () => { if (story) { CMD.active = false; $('cmd').hidden = true; } FIELD.story({ ...(c.street ? c : c.view ? { story: 1, net: c.co, view: c.view, side: c.side, dog: c.dog, arena: 'ocean_d' } : { aa: c }), done(r) { if (!story) toMenu(); c.done(r); } }); }, `前往${c.where}`, COOP.loc ? '自己打' : '多人連線'); }, held: () => !!(FIELD.paused || FIELD.aa?.paused), side: () => LOB.side, prac() { LOB.set('fly'); }, solo(c, cap) { loading(document.body, () => FIELD.story(c.street ? c : { aa: { ...c.aa, solo: 1 }, done: c.done }), cap || '前往戰場', '自己打'); }, stop(map) { if (FIELD.on === 'street') { FIELD.str.stop(); if (!map) toMenu(); } else if (FIELD.on === 'aa') { FIELD.aa.stop(); toMenu(); } else if (FIELD.cfg?.net && FIELD.on) { FIELD.cfg.done = () => { }; FIELD.home(null); toMenu(); } }, tip(t) { FIELD.say(t, 3); }, main() { snd.init(); CMD.open(LOB.side); }, map: () => CMD.active && CMD.war && !CMD.sp ? [CMD.side, CMD.war.s] : null, mapFit() { if (CMD.sp) { CMD.lift(); CMD.size(0); CMD.lift(); } }, watch(side, s) { CMD.watch(side, s); $('menu').classList.toggle('bh', !!side); } }); $('bcoop').onclick = () => COOP.show(); $('bmode').onclick = () => { snd.init(); COOP.modes(); };
$('tgo').onclick = () => ready ? enter() : (tapped = 1);
window.__RC = THREE.Raycaster; window.__game = { HT, get COOP() { return COOP; }, frames(s, dt = 1 / 20) { manual = true; for (let i = 0; i < s / dt; i++) frame(dt); }, AMB, snd, get CMD() { return CMD; }, renderCmd(s, dt = 1 / 20) { manual = true; for (let i = 0; i < s / dt; i++) CMD.update(dt); },  get ready() { return ready; }, get FIELD() { return FIELD; }, field(s, dt = 1 / 30) { manual = true; for (let i = 0; i < s / dt; i++) FIELD.frame(dt); comp.render(); }, hurt, still() { manual = true; world.update(.05, cam, cam.position); comp.render(); }, get CAMP() { return CAMP; }, renderCamp(s, dt = 1 / 20) { manual = true; for (let i = 0; i < s / dt; i++) CAMP.update(dt); if (CAMP.gl) comp.render(); }, sim: d => step(d * slow, d), get G() { return G; }, get P() { return P; }, get foes() { return foes; }, HT, MIR, get jet() { return jet; }, key, start, launch, land, refuel, manoeuvre, shootMissile, skill, setMap, setJet, cam, scene, R, clean, hurt, run(s, dt = 1 / 30) { manual = true; for (let i = 0; i < s / dt; i++) step(dt * slow, dt); hud(1); comp.render(); }, view(p, l, f = 45) { manual = true; cam.position.set(...p); cam.up.set(0, 1, 0); cam.lookAt(...l); cam.fov = f; cam.updateProjectionMatrix(); world.sea_.position.set(p[0], 0, p[2]); comp.render(); } };
// 手機點按：一碰就亮、放手立刻執行；長按不要跳出瀏覽器的放大鏡、選字與「拷貝、翻譯」選單，輸入房號的格子保留。這一段拿掉，全站按鈕都會變鈍（tests/tap.js 會查）
{ const typing = e => e.target?.closest?.('input,textarea,select'); fastTap(); pressFx();
  for (const n of ['contextmenu', 'selectstart', 'dragstart']) document.addEventListener(n, e => { if (!typing(e)) e.preventDefault(); });
  document.addEventListener('touchstart', e => { if (e.cancelable && e.target.closest?.(HOLD)) e.preventDefault(); }, { passive: false }); }
// 開場：程式一到就能按「開始遊戲」；封面先用靜態圖，3D 機場在後面編譯完才換上，不讓玩家等
(async () => {
  try { step(.016, .016); } catch { } const open = () => { ready = 1; $('title').classList.remove('wait'); $('tgo').textContent = '開始遊戲'; if (tapped) enter(); }; requestAnimationFrame(open); await new Promise(r => setTimeout(r, 120));
  const home = () => !going && !manual && !$('title').classList.contains('off'); if (home()) try { R.setRenderTarget(comp.renderTarget1); const p = R.compileAsync(scene, cam); R.setRenderTarget(null); await Promise.race([p, new Promise(r => setTimeout(r, 6000))]); } catch { }
  requestAnimationFrame(t => { if (home()) { last = t; frame(.016); $('tpost').style.opacity = 0; } setTimeout(() => $('tpost').remove(), 700); go(); });
})();
