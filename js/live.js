// 指揮所動態畫面：在底圖上用著色器做人物動作、螢幕掃描、目標光點、燈光與鏡頭移動。座標以 1000×562 的底圖量測
const P = (...a) => a, NO = [0, 0, 0, 0], ROOMS = {
  // 大門外：run 的人用跑步的節奏起伏，加上雨絲
  'img/entrance.webp': { gate: 1, tint: [1, .7, .4], foc: [.5, .48], men: [P(419, 330, 36, 80), P(567, 330, 36, 80), P(482, 350, 40, 120), P(224, 360, 80, 165), P(807, 355, 85, 160)], con: [P(458, 243, 552, 300)], scr: NO, rad: [0, 0, 0], rad2: [0, 0, 0], tab: NO, red: [], blue: [] },
  'img/room_tw.webp': { tint: [.35, 1, .62], foc: [.59, .44],
    men: [P(508, 325, 16, 50), P(105, 372, 22, 26), P(188, 377, 24, 28), P(270, 384, 24, 30), P(366, 357, 17, 22), P(235, 345, 14, 16), P(306, 346, 14, 16), P(570, 398, 28, 34), P(682, 405, 30, 36), P(830, 425, 34, 40), P(615, 362, 18, 16), P(805, 374, 20, 18), P(645, 330, 13, 16), P(775, 348, 14, 14)],
    con: [P(185, 255, 290, 312), P(100, 335, 440, 430), P(520, 355, 925, 440)], scr: [423, 190, 757, 312], rad: [607, 247, 76], rad2: [0, 0, 0], tab: [0, 0, 0, 0],
    red: [P(500, 222, 562, 238), P(512, 236, 566, 256), P(520, 214, 578, 228), P(492, 246, 566, 270)], blue: [P(588, 262, 552, 252), P(594, 240, 560, 226), P(690, 262, 622, 262)] },
  'img/room_us.webp': { tint: [.45, .78, 1], foc: [.6, .36],
    men: [P(344, 325, 16, 30), P(373, 318, 14, 26), P(400, 345, 24, 40), P(438, 318, 16, 26), P(470, 312, 14, 22), P(499, 312, 18, 22), P(545, 345, 24, 40), P(590, 325, 18, 28), P(625, 335, 24, 56), P(643, 312, 13, 22), P(60, 338, 26, 30), P(195, 325, 22, 26), P(131, 313, 14, 14), P(290, 312, 14, 16), P(930, 358, 32, 34), P(883, 325, 18, 18), P(863, 310, 14, 14), P(950, 312, 14, 14)],
    con: [P(335, 100, 416, 296), P(0, 315, 170, 360), P(820, 325, 900, 365)], scr: [417, 100, 874, 296], rad: [365, 219, 27], rad2: [520, 224, 78], tab: [0, 0, 0, 0],
    red: [P(512, 214, 532, 222), P(508, 226, 530, 236)], blue: [P(728, 178, 655, 238), P(655, 238, 545, 222), P(722, 160, 560, 170), P(655, 238, 560, 262), P(738, 196, 655, 238)] },
  'img/room_cn.webp': { tint: [.4, .85, 1], foc: [.5, .56],
    men: [P(355, 315, 34, 66), P(448, 310, 42, 68), P(602, 310, 40, 68), P(693, 315, 38, 66), P(838, 355, 42, 50), P(945, 400, 52, 115), P(140, 435, 58, 125), P(60, 420, 52, 125), P(145, 315, 32, 50), P(322, 145, 8, 16), P(540, 150, 9, 18), P(622, 145, 9, 16), P(720, 145, 9, 16), P(50, 285, 16, 18)],
    con: [P(540, 220, 737, 285), P(842, 210, 1000, 292)], scr: [200, 372, 840, 472], rad: [966, 250, 44], /* 第三個 -1：前景不再走人影，會擋住首長和桌面 */ rad2: [0, 0, -1], tab: [520, 422, 330, 52],
    red: [P(400, 420, 585, 400), P(380, 440, 620, 430), P(430, 395, 560, 385)], blue: [P(690, 405, 545, 410), P(700, 425, 560, 440)] } };
const VS = `attribute vec2 a;varying vec2 u,w;uniform vec4 fit,men[18];uniform vec2 foc;uniform float t,mo,gate;void main(){vec2 q=a,d=vec2(0.);for(int i=0;i<18;i++){vec4 m=men[i];if(m.z<=0.)continue;vec2 k=(a-m.xy)/m.zw;float g=exp(-dot(k,k)*1.5),p=float(i)*2.4,s=sin(t*(.55+fract(p)*.5)+p),n=smoothstep(.35,.9,sin(t*.31+p*1.7));float up=clamp(.75-k.y*.6,0.,1.4);float o=t*(i<2?9.:i==2?6.5:3.2)+p;d+=gate*g*vec2(sin(o*.5)*(i<2?.0062:.0045),abs(sin(o*.5))*(i<2?.0085:.0038))*(i<2?1.:up);d+=g*vec2((s*.006+n*sin(t*1.7+p)*.0065)*up,(sin(t*1.5+p)*.002+n*sin(t*3.1+p)*.0034)*up);}
vec2 r=a-foc;float z=clamp(dot(r,r)*2.2+smoothstep(.5,1.,a.y)*.6,0.,1.3);d+=vec2(sin(t*.27),cos(t*.21)*.5)*.013*z*mo;u=a-d;vec2 c=(a-foc)*(1.07+.045*sin(t*.32)*mo)+foc+vec2(sin(t*.23)*.018,0.)*mo;w=a;gl_Position=vec4((c*fit.xy+fit.zw)*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}`;
const FS = `precision highp float;varying vec2 u,w;uniform sampler2D m;uniform float t,mo,gate;uniform vec3 tint,rad,rad2;uniform vec4 scr,tab,red[4],blue[5],con[3];float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float sweep(vec2 p,vec3 r,float v){vec2 d=p-r.xy;float l=length(d);if(r.z<=0.||l>r.z)return 0.;float a=fract((atan(d.y,d.x)-t*v)/6.28318);return pow(a,6.)*.75+smoothstep(.985,1.,a)*.6+smoothstep(1.6,.0,abs(l-r.z*fract(t*.22)))*.18;}
float dotp(vec2 p,vec4 l,float s,float ph,float z){if(l.x<=0.)return 0.;float k=fract(t*s+ph);vec2 c=mix(l.xy,l.zw,k),e=l.zw-l.xy;vec2 n=normalize(e),q=p-c;float w=dot(q,n),y=abs(dot(q,vec2(-n.y,n.x)));float a=smoothstep(0.,.1,k)*smoothstep(1.,.9,k);return a*(smoothstep(z,z*.45,length(q))+smoothstep(2.2,0.,y)*step(w,0.)*smoothstep(-46.,0.,w)*.75);}
float hitr(vec2 p,vec4 l,float s,float ph){if(l.x<=0.)return 0.;float k=fract(t*s+ph),q=length(p-l.zw);return smoothstep(.94,.96,k)*smoothstep(9.,0.,q)*1.4+(1.-smoothstep(0.,.22,k))*smoothstep(3.,0.,abs(q-k*110.));}
float man(vec2 p,float x,float y,float r,float b){vec2 q=p-vec2(x,y);float h=length(q*vec2(1.,.84))-r;vec2 e=abs(q-vec2(0.,r*4.7))-vec2(r*.95,r*2.5);float s=length(max(e,0.))+min(max(e.x,e.y),0.)-r*.95,n=max(abs(q.x)-r*.62,abs(q.y-r*1.15)-r*.8);return smoothstep(b,-b,min(min(h,s),n));}
void main(){vec2 p=u*vec2(1000.,562.);vec3 c=texture2D(m,u).rgb;float L=dot(c,vec3(.3,.6,.1)),cool=smoothstep(.02,.12,max(c.g,c.b)-c.r)*smoothstep(.16,.4,L),warm=smoothstep(.1,.3,c.r-c.b)*smoothstep(.45,.8,L);
vec2 b=smoothstep(scr.xy,scr.xy+4.,p)*smoothstep(scr.zw,scr.zw-4.,p);float S=b.x*b.y;if(tab.z>0.){vec2 e=(p-tab.xy)/tab.zw;S=smoothstep(1.,.9,dot(e,e));}
float C=0.;for(int i=0;i<3;i++){vec4 q=con[i];C=max(C,step(q.x,p.x)*step(p.x,q.z)*step(q.y,p.y)*step(p.y,q.w));}c*=1.+cool*C*(h(vec2(floor(p.x/3.),floor(p.y/2.)+floor(t*5.)))-.45)*.5;
c*=1.+warm*(ns(vec2(t*5.,floor(p.x/120.)))-.5)*.35;
c+=tint*S*(smoothstep(5.,0.,abs(p.y-mix(scr.y,scr.w,fract(t*.13))))*.22+(ns(vec2(p.x*.05+t*.6,p.y*.09))-.5)*.16);
c+=tint*(sweep(p,rad,1.15)*.62*(rad.x>scr.x&&rad.x<scr.z?S:1.)+sweep(p,rad2,-.9)*.5);
float sc=tab.z>0.?4.6:4.2,H=0.,R=0.,B=0.;for(int i=0;i<4;i++){R+=dotp(p,red[i],.16,float(i)*.27,sc);H+=hitr(p,red[i],.16,float(i)*.27);}for(int i=0;i<5;i++)B+=dotp(p,blue[i],.13,float(i)*.21,sc);c=mix(c,vec3(1.,.24,.14)*1.15,min(R,1.)*S);c+=vec3(1.,.42,.2)*min(H,1.2)*S;c=mix(c,vec3(.55,.9,1.)*1.1,min(B,1.)*S);
if(tab.z>0.){float x=(p.x-tab.x)/tab.z,y=(tab.y-p.y)/110.;c+=tint*smoothstep(1.,.2,abs(x))*smoothstep(1.,.1,y)*step(0.,y)*ns(vec2(p.x*.03,p.y*.035+t*.9))*ns(vec2(p.x*.011-t*.15,p.y*.02+t*.5))*.42;vec2 e=(p-tab.xy)/tab.zw;c+=tint*S*smoothstep(.06,0.,abs(length(e)-fract(t*.25)))*.3;}
for(int i=0;i<2;i++){float s=i==0?46.:80.;vec2 g=p/s+vec2(t*.05,-t*.08+float(i)*3.),f=fract(g)-.5,k=floor(g);float r=h(k);vec2 o=vec2(sin(t*.7+r*40.),cos(t*.5+r*60.))*.28;c+=vec3(.9,.85,.7)*step(.55,r)*smoothstep(.03,0.,length(f-o))*(.12+.1*sin(t*2.+r*50.));}
float al=pow(max(0.,sin(t*1.9)),3.)*smoothstep(-.2,.6,sin(t*.42));c+=vec3(1.,.13,.07)*al*(L*.5+.035)*(1.-S)*(1.-gate);
if(gate>.5){for(int i=0;i<3;i++){float z=float(i),q=16.+z*13.;vec2 g=vec2(p.x+p.y*.12,p.y*.16-t*(150.+z*70.)*.55)/vec2(q*.32,q);float r=h(floor(g)+z*17.);vec2 f=fract(g)-.5;c+=vec3(.62,.72,.8)*step(.8,r)*smoothstep(.16,0.,abs(f.x))*smoothstep(.5,.05,abs(f.y))*(.09+.05*z);}c+=vec3(1.,.62,.25)*L*max(0.,ns(vec2(t*3.2,1.))-.45)*.55;}else if(rad2.z>-.5){float a=fract(t/13.)*1500.-250.,b=1250.-fract(t/17.+.45)*1500.;vec2 v=w*vec2(1000.,562.);float M=max(man(v,a,350.-abs(sin(t*4.3))*6.,25.,5.),man(v,b,378.-abs(sin(t*4.+1.))*7.,33.,8.));c=mix(c,vec3(.012,.02,.026)+c*.05,M*.96);}
gl_FragColor=vec4(c,1.);}`;
let gl, cv, U, N = 0, host = null, cur = '', raf = 0, t0 = 0, last = 0, pos = .5; const tex = {};
function init() {
  cv = document.createElement('canvas'); cv.className = 'live'; cv.setAttribute('aria-hidden', 'true'); gl = cv.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' }); if (!gl) return false;
  const pr = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); return gl = null, false; } gl.attachShader(pr, o); } gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return gl = null, false; gl.useProgram(pr);
  U = new Proxy({}, { get: (o, k) => o[k] ??= gl.getUniformLocation(pr, k) }); const X = 140, Y = 80, v = [], ix = []; for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) v.push(i / X, j / Y); for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const a = j * (X + 1) + i, b = a + X + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } N = ix.length;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  cv.addEventListener('webglcontextlost', () => { host?.classList.remove('lv'); host = null; cv.remove(); gl = null; cv = null; cur = ''; for (const k in tex) delete tex[k]; }); return true;
}
function setup(src) {
  const R = ROOMS[src], pad = (l, n) => { const o = new Float32Array(n * 4); l.forEach((q, i) => o.set(q, i * 4)); return o; }; gl.bindTexture(gl.TEXTURE_2D, tex[src]); gl.uniform4fv(U['men'], pad(R.men.map(([x, y, w, h]) => [x / 1000, y / 562, w / 1000, h / 562]), 18)); gl.uniform4fv(U['red'], pad(R.red, 4)); gl.uniform4fv(U['blue'], pad(R.blue, 5)); gl.uniform4fv(U['con'], pad(R.con, 3));
  gl.uniform2f(U.foc, ...R.foc); gl.uniform3f(U.tint, ...R.tint); gl.uniform3f(U.rad, ...R.rad); gl.uniform3f(U.rad2, ...R.rad2); gl.uniform4f(U.scr, ...R.scr); gl.uniform4f(U.tab, ...R.tab); cur = src;
}
function draw(now) {
  raf = 0; if (!host || !gl) return; if (!host.isConnected || !host.checkVisibility?.()) { raf = 0; idle = setTimeout(kick, 400); return; } raf = requestAnimationFrame(draw); if (now - last < 30) return; last = now;
  const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(devicePixelRatio || 1, 1.5), W = Math.round(w * d), H = Math.round(h * d); if (!W || !H) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); } const s = Math.max(w, h * 16 / 9), fx = s / w, fy = s * 9 / 16 / h; gl.uniform4f(U.fit, fx, fy, (1 - fx) * pos, (1 - fy) * .5); gl.uniform1f(U.gate, ROOMS[cur]?.gate || 0); gl.uniform1f(U.mo, calm.matches ? 0 : 1); gl.uniform1f(U.t, (now - t0) / 1000 % 3600 + 3); gl.drawElements(gl.TRIANGLES, N, gl.UNSIGNED_SHORT, 0); cv.style.opacity = 1; host.classList.add('lv'); cv.dataset.n = +(cv.dataset.n || 0) + 1;
}
let idle = 0; const calm = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)') || {}; // 手機開了「減少動態」時鏡頭不動，人物、螢幕與燈光照常
const kick = () => { clearTimeout(idle); raf ||= requestAnimationFrame(draw); };
// el 換上指揮所底圖時呼叫；不是指揮所的圖就收掉動態層。讀不到或不支援時維持原本的靜態圖
export function live(el, src, x = .5) {
  if (!ROOMS[src]) { el.classList.remove('lv'); if (host === el) { cv?.remove(); host = null; } return; }
  if (!gl && !init()) return; pos = x; if (host !== el) { host?.classList.remove('lv'); host = el; cv.style.opacity = 0; el.prepend(cv); } const go = () => { if (host !== el) return; setup(src); kick(); }; t0 ||= performance.now(); if (cur !== src) cv.style.opacity = 0; if (tex[src]) return go();
  const im = new Image(); im.onload = () => { if (!gl) return; const q = tex[src] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, q); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); go(); }; im.src = src;
}
