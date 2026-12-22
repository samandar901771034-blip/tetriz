// 3D sahna: toshlar, maydon, bo'laklar va uchqunlar. Hammasi InstancedMesh, shuning uchun telefonda yengil ishlaydi.
import * as T from './three.module.min.js';
import { LETTERS } from './letters.js';

export const PALETTE = [0xd00020, 0x0048ff, 0x009a28, 0xffd000, 0x6a00cc, 0xff7200, 0xbdeaff].map(c => new T.Color(c));
const WHITE = new T.Color(0xffffff);

export const renderer = new T.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.toneMapping = T.NeutralToneMapping;
renderer.toneMappingExposure = 1.08;
const S = new T.Scene(), FOV = 20;
export const camera = new T.PerspectiveCamera(FOV, 1, 1, 400);
export const hot = { value: .42 };                 // toshlarning ichki nuri, olov rejimida kuchayadi

// --- Studiya yorug'ligi: toshlar shu lampalarni aks ettiradi
{
  const e = new T.Scene();
  e.add(new T.Mesh(new T.SphereGeometry(30, 32, 16), new T.ShaderMaterial({ side: T.BackSide,
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;void main(){gl_FragColor=vec4(mix(vec3(.12,.17,.2),vec3(.75,.85,.9),smoothstep(-.5,1.,p.y+p.z*.3)),1.);}' })));
  for (const [x, y, z, w, h, p, t = 0xffffff] of [[-9, 13, 13, 8, 7, 9], [13, 9, 9, 3, 14, 7, 0xfff1dc], [-16, 0, 7, 3, 12, 5, 0xe0f4ff], [5, -12, 12, 9, 2, 3], [4, 6, 20, 2, 3, 6], [0, 18, 3, 14, 4, 6], [-5, 5, 20, 7, 6, 2.6], [3, -3, 20, 5, 3, 1.6]]) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(t).multiplyScalar(p), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m);
  }
  const g = new T.PMREMGenerator(renderer); S.environment = g.fromScene(e, .01).texture; g.dispose();
}
const sun = new T.DirectionalLight(0xffffff, 2.1); sun.position.set(-7, 11, 17); S.add(sun);

// --- Shakllar
const rr = (w, h, a) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + a, y); s.lineTo(x + w - a, y); s.quadraticCurveTo(x + w, y, x + w, y + a); s.lineTo(x + w, y + h - a); s.quadraticCurveTo(x + w, y + h, x + w - a, y + h); s.lineTo(x + a, y + h); s.quadraticCurveTo(x, y + h, x, y + h - a); s.lineTo(x, y + a); s.quadraticCurveTo(x, y, x + a, y); return s; };
const ex = (s, d, b, seg = 2) => new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: seg, curveSegments: 4 });
const oct = (a, k, z) => [[k, a], [a, k], [a, -k], [k, -a], [-k, -a], [-a, -k], [-a, k], [-k, a]].map(p => [...p, z]);
const band = (A, B) => A.flatMap((_, i) => { const j = (i + 1) % A.length; return [[A[i], A[j], B[i]], [A[j], B[j], B[i]]]; });
const rnd = i => { const x = Math.sin(i * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); };
function facets(tris, tint = () => [1, 1], front = true) { // har qirra alohida tekis yuzli
  const p = [], c = [];
  tris.forEach((t, i) => {
    const [a, b, d] = t.map(v => new T.Vector3(...v)), n = b.clone().sub(a).cross(d.clone().sub(a)), [v, al] = tint(i);
    for (const u of front && n.z < 0 ? [a, d, b] : [a, b, d]) { p.push(u.x, u.y, u.z); c.push(v, v, v, al); }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); g.computeVertexNormals();
  return g;
}
function join(...list) { // [geometriya, yorqinlik]
  const p = [], n = [], c = [];
  for (let [g, v, al = 1] of list) {
    if (g.index) g = g.toNonIndexed();
    p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array);
    if (g.attributes.color) c.push(...g.attributes.color.array); else for (let i = 0; i < g.attributes.position.count; i++) c.push(v, v, v, al);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4));
  return g;
}
const K = 1.17, up = (g, z = .13) => g.scale(K, K, 1).translate(0, 0, z);
const pv = oct(.2, .085, .3), out = oct(.4, .248, .46), tab = oct(.235, .12, .64);
const gPav = up(facets([...band(oct(.4, .25, .45), pv), ...pv.map((v, i) => [v, pv[(i + 1) % 8], [0, 0, .22]])], i => [[.38, 1.7, .8, 2.6, .3, 1.25][i % 6] * (.75 + .5 * rnd(i)), 1]));
const gBody = join([ex(rr(.88, .88, .15), .3, .04), .58], [gPav]);
const gTop = up(facets([...band(out, tab), ...tab.slice(1, -1).map((v, i) => [tab[0], tab[i + 1], tab[i + 2]])], i => [1, i < 16 ? .3 : .16]));
const gGlint = up(facets([[[-.3, .33, .6], [-.05, .35, .6], [-.22, .2, .66]], [[-.3, .33, .6], [-.22, .2, .66], [-.34, .12, .6]], [[.32, -.1, .6], [.34, -.28, .6], [.2, -.24, .66]]]));

// bezaklar: 0 asl, 1 konfet, 2 marmar, 3 neon, 4 yulduzli, 5 kamalak
export const skin = { value: 0 }; const clock = { value: 0 };
const glow = (m, hex = 0) => {
  m.onBeforeCompile = s => {
    s.uniforms.uHot = hot; s.uniforms.uSkin = skin; s.uniforms.uTime = clock;
    s.vertexShader = 'varying vec3 vObj;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vObj = position;');
    s.fragmentShader = `uniform float uHot, uSkin, uTime; varying vec3 vObj;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
    ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float neon = 0.; vec2 o = vObj.xy;
      if (uSkin > .5 && uSkin < 1.5) { float a = fract((o.x + o.y) * 1.9 + .25), w = fwidth((o.x + o.y) * 1.9) + .01; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), .9 * smoothstep(.5 - w, .5 + w, a) * (1. - smoothstep(1. - w * 2., 1., a))); }
      else if (uSkin > 1.5 && uSkin < 2.5) { float q = n2(o * 5. + n2(o * 9.) * 2.2), v = pow(1. - abs(q * 2. - 1.), 7.) + .4 * pow(1. - abs(n2(o * 14.) * 2. - 1.), 9.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), clamp(v, 0., 1.) * .85); }
      else if (uSkin > 2.5 && uSkin < 3.5) { float d = ${hex ? 'max(abs(o.x), abs(o.x) * .5 + abs(o.y) * .866) * .92' : 'max(abs(o.x), abs(o.y))'}; neon = smoothstep(.27, .35, d) * (1. - smoothstep(.40, .45, d)); diffuseColor.rgb = mix(diffuseColor.rgb * .5, diffuseColor.rgb * .6 + vec3(.5), neon); neon *= 1.5 + .35 * sin(uTime * 3. + o.y * 6.); }
      else if (uSkin > 3.5 && uSkin < 4.5) { vec2 c = floor(o * 7.), f = fract(o * 7.) - .5; float r = h2(c), z = .5 + .5 * sin(uTime * (2. + r * 4.) + r * 40.); vec2 g = abs(f); float st = step(.45, r) * smoothstep(.42, .1, g.x + g.y + 6. * g.x * g.y) * z; diffuseColor.rgb = mix(diffuseColor.rgb * .85, vec3(1.), st); neon = st * .9; }
      else if (uSkin > 4.5) { vec3 rb = .5 + .5 * cos(6.28318 * (o.x * .8 + o.y * 1.1 + uTime * .22 + vec3(0., .33, .67))); float d = ${hex ? 'max(abs(o.x), abs(o.x) * .5 + abs(o.y) * .866) * .92' : 'max(abs(o.x), abs(o.y))'}, e = smoothstep(.29, .36, d); diffuseColor.rgb = mix(diffuseColor.rgb, rb * 1.15, e * .85 + .05); neon = e * .35; }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * (uHot + neon);');
  };
  m.customProgramCacheKey = () => 'gem' + hex; return m;
};
const mBody = glow(new T.MeshStandardMaterial({ vertexColors: true, roughness: .2, envMapIntensity: .45 }));
const mTop = new T.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: .04, metalness: .1, envMapIntensity: 1 });
const mGold = new T.MeshStandardMaterial({ color: 0xffc443, metalness: 1, roughness: .2, emissive: 0xc07000, emissiveIntensity: .34, vertexColors: true });
const mBomb = new T.MeshStandardMaterial({ color: 0x20242c, roughness: .16, metalness: .5, vertexColors: true });

class Pool { // bir xil buyumlar to'plami, har kadr qaytadan yoziladi
  constructor(g, m, n, order = 0, tint = true) {
    this.m = new T.InstancedMesh(g, m, n); this.max = n; this.n = 0;
    this.m.instanceMatrix.setUsage(T.DynamicDrawUsage); this.m.frustumCulled = false; this.m.renderOrder = order;
    if (tint) { this.m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); this.m.instanceColor.setUsage(T.DynamicDrawUsage); }
    S.add(this.m);
  }
  put(mat, col) { if (this.n >= this.max) return; this.m.setMatrixAt(this.n, mat); if (col) this.m.setColorAt(this.n, col); this.n++; }
  end() { this.m.count = this.n; this.m.visible = this.n > 0; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; this.n = 0; }
}
const paint = (f, w = 128, h = 128) => { const v = document.createElement('canvas'); v.width = w; v.height = h; f(v.getContext('2d')); return new T.CanvasTexture(v); };
const soft = paint(x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
const star = paint(x => { x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? 7 : 62; x.lineTo(64 + Math.cos(a) * q, 64 + Math.sin(a) * q); } x.fill(); });
const fade = paint(x => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, '#fff'); x.fillStyle = g; x.fillRect(0, 0, 8, 128); }, 8);
const shade = paint(x => { x.shadowColor = '#000'; x.shadowBlur = 16; x.fillStyle = '#000'; x.beginPath(); x.roundRect(24, 24, 80, 80, 18); x.fill(); });
const add = map => new T.MeshBasicMaterial({ map, transparent: true, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, depthWrite: false, depthTest: false, toneMapped: false });
const flat = o => new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, ...o });
const quad = new T.PlaneGeometry(1, 1);

// --- Maydon
const board = new T.Group(); S.add(board);
const tint = c => new T.MeshStandardMaterial({ color: c, roughness: .3 });
const h12 = (r, z, q = .14) => { const o = [], p = k => [Math.cos(k * Math.PI / 3 + Math.PI / 6) * r, Math.sin(k * Math.PI / 3 + Math.PI / 6) * r]; for (let i = 0; i < 6; i++) { const B = p(i); for (const e of [p(i - 1), p(i + 1)]) o.push([B[0] + (e[0] - B[0]) * q, B[1] + (e[1] - B[1]) * q, z]); } return o; };
const hx = (r, q = .12) => { const s = new T.Shape(), p = h12(r, 0, q), c = k => [Math.cos(k * Math.PI / 3 + Math.PI / 6) * r, Math.sin(k * Math.PI / 3 + Math.PI / 6) * r]; for (let i = 0; i < 6; i++) { i ? s.lineTo(...p[i * 2].slice(0, 2)) : s.moveTo(...p[0].slice(0, 2)); s.quadraticCurveTo(...c(i), ...p[i * 2 + 1].slice(0, 2)); } return s; };
export function field(W, H, cells, tone = [0x12a04a, 0xcdbdf6]) { // cells: olti burchak uchun kataklar o'rni
  board.clear();
  if (cells) {
    const M = new T.Matrix4(), lay = (g, m, z, order) => { const o = new T.InstancedMesh(g, m, cells.length); cells.forEach(([x, y], i) => o.setMatrixAt(i, M.makeTranslation(x, y, z))); o.renderOrder = order; board.add(o); };
    lay(ex(hx(.7, .2), .1, .04), tint(0xffffff), -.66, -7); lay(ex(hx(.61, .2), .02, .03), tint(tone[1]), -.5, -6);
    lay(ex(hx(.485), .02, .03), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .3, transparent: true, opacity: .72, depthWrite: false }), -.3, -5);
    return;
  }
  const garden = W === H; if (garden) { const p = new T.Mesh(new T.ShapeGeometry(rr(W + .2, H + .2, .25)), new T.MeshBasicMaterial({ color: tone[0], transparent: true, opacity: .2 })); p.position.z = -.45; p.renderOrder = -6; board.add(p); }
  const o = rr(W + .3, H + .3, .32); o.holes.push(rr(W + .1, H + .1, .2));
  const rim = new T.Mesh(ex(o, .5, .04, 3), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .25, metalness: .05 })); rim.position.z = -.4; board.add(rim);
  const tile = ex(rr(.84, .84, .13), .02, .03), M = new T.Matrix4();
  (garden ? [.62, .42] : [.42, .24]).forEach((op, k) => {
    const m = new T.InstancedMesh(tile, new T.MeshStandardMaterial({ color: k && !garden ? 0xe6f4ff : 0xffffff, roughness: .35, transparent: true, opacity: op, depthWrite: false }), Math.ceil(W * H / 2)); let n = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x + y) % 2 === k) m.setMatrixAt(n++, M.makeTranslation(x - (W - 1) / 2, (H - 1) / 2 - y, -.2));
    m.count = n; m.renderOrder = -5; board.add(m);
  });
}
const pShade = new Pool(quad, flat({ map: shade, color: 0x06306b, opacity: .3 }), 160, -4, false);
const ringShape = rr(.9, .9, .17); ringShape.holes.push(rr(.74, .74, .12));
const pRing = new Pool(new T.ShapeGeometry(ringShape), flat({}), 12, -3), pFill = new Pool(new T.ShapeGeometry(rr(.8, .8, .13)), flat({ opacity: .5 }), 12, -3);
const pTrail = new Pool(quad, flat({ map: fade, opacity: .55 }), 12, -2);
const pBody = new Pool(gBody, mBody, 230), pTop = new Pool(gTop, mTop, 230, 1), pGlint = new Pool(gGlint, new T.MeshBasicMaterial({ transparent: true, opacity: .62, depthWrite: false }), 230, 2, false);
// olti qirrali toshlar
const hp = h12(.27, .42, .3), ht = h12(.33, .76, .2), hBody = join([ex(hx(.51), .36, .04), .58], [facets([...band(h12(.52, .56), hp), ...hp.map((v, i) => [v, hp[(i + 1) % 12], [0, 0, .32]])], i => [[.4, 1.6, .85, 2.5, .35, 1.2, 1.9][i % 7] * (.75 + .5 * rnd(i)), 1])]);
const hTop = facets([...band(h12(.55, .55), ht), ...ht.slice(1, -1).map((v, i) => [ht[0], ht[i + 1], ht[i + 2]])], i => [1, i < 24 ? .3 : .16]);
const hGl = facets([[[-.34, .25, .74], [-.02, .42, .74], [-.2, .2, .78]], [[-.34, .25, .74], [-.2, .2, .78], [-.36, .05, .74]], [[.38, -.05, .74], [.34, -.24, .74], [.22, -.18, .78]]]);
const mBody2 = glow(new T.MeshStandardMaterial({ vertexColors: true, roughness: .2, envMapIntensity: .45 }), 1);
const qBody = new Pool(hBody, mBody2, 110), qTop = new Pool(hTop, mTop, 110, 1), qGlint = new Pool(hGl, pGlint.m.material, 110, 2, false);
const hRing = hx(.54); hRing.holes.push(hx(.44)); const qRing = new Pool(new T.ShapeGeometry(hRing), pRing.m.material, 8, -3), qFill = new Pool(new T.ShapeGeometry(hx(.48)), pFill.m.material, 8, -3);
let six = false; export const setSix = v => { six = v; };
// muz qobig'i, chaqmoq, kamalak
const mIce = new T.MeshStandardMaterial({ color: 0xbfecff, vertexColors: true, transparent: true, opacity: .85, emissive: 0x2a86b8, emissiveIntensity: .25, roughness: .05, metalness: .1, envMapIntensity: 1.5, depthWrite: false });
const crack = z => [[[-.3, .1, z], [-.05, .02, z], [-.3, .15, z]], [[-.05, .02, z], [.1, .3, z], [-.02, .06, z]], [[-.05, .02, z], [.12, -.3, z], [0, -.02, z]], [[.05, -.1, z], [.34, -.02, z], [.06, -.06, z]]];
const iceOf = (g, frame, z) => join([g, .92, .55], [frame, 1.15], [facets(crack(z)), 1.2]);
const rimOf = (o, i) => { o.holes.push(i); return o; };
const pIce = new Pool(iceOf(ex(rr(.86, .86, .14), .86, .06), ex(rimOf(rr(.9, .9, .15), rr(.7, .7, .1)), .06, .03).translate(0, 0, .9), .96), mIce, 130, 4, false), qIce = new Pool(iceOf(ex(hx(.5), .9, .05), ex(rimOf(hx(.52), hx(.4)), .06, .03).translate(0, 0, .94), 1), mIce, 64, 4, false);
const bolt = new T.Shape([[.06, .36], [-.2, -.04], [-.02, -.04], [-.1, -.38], [.2, .08], [.02, .08], [.14, .36]].map(p => new T.Vector2(...p)));
const pZap = new Pool(ex(bolt, .1, .03), new T.MeshStandardMaterial({ color: 0xffe23a, emissive: 0xffa800, emissiveIntensity: .75, roughness: .25, metalness: .2 }), 30, 3, false);
const pZapB = new Pool(ex(bolt, .04, .085), new T.MeshStandardMaterial({ color: 0x12308f, roughness: .3 }), 30, 3, false);
const pRain = [0xff2a3a, 0xff9a1a, 0xffe21a, 0x2ed04a, 0x2a8cff, 0xb04aff].map((c, i) => new Pool(new T.CylinderGeometry(.29, .29, .12, 6, 1, false, i * Math.PI / 3, Math.PI / 3).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .5, roughness: .15 }), 30, 3, false));
const pRim = new Pool(new T.TorusGeometry(.3, .045, 10, 32), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .15, emissive: 0xffffff, emissiveIntensity: .3 }), 30, 3, false);
const tube = new T.CylinderGeometry(.03, .03, .17, 8).rotateZ(-.7).translate(.17, .22, .08);
const pBomb = new Pool(join([new T.SphereGeometry(.27, 28, 20), 1], [tube, 9]), mBomb, 24, 3, false);
const pCoin = new Pool(join([new T.CylinderGeometry(.26, .26, .08, 32).rotateX(Math.PI / 2), 1], [new T.TorusGeometry(.18, .024, 8, 28).translate(0, 0, .05), 1.25]), mGold, 40, 3, false);
const chip = v => facets([[v[0], v[1], v[3]], [v[1], v[2], v[3]], [v[2], v[0], v[3]], [v[0], v[2], v[1]]], i => [[.8, 1.7, 1.1, .6][i], 1], false);
const mChip = glow(new T.MeshStandardMaterial({ vertexColors: true, roughness: .15, envMapIntensity: .6, side: T.DoubleSide }));
const pChip = [new Pool(chip([[0, .24, 0], [-.2, -.14, .05], [.19, -.1, 0], [.02, 0, .2]]), mChip, 420, 4), new Pool(chip([[-.12, .2, 0], [-.14, -.2, 0], [.2, .05, .04], [0, 0, .15]]), mChip, 420, 4)];
const pSoft = new Pool(quad, add(soft), 420, 6), pStar = new Pool(quad, add(star), 260, 7);

// --- Sarlavha: haqiqiy 3D harflar, oq yuzli, rangli qalin gavdali
const title = new T.Group(), logo = []; S.add(title); title.visible = false;
{
  const tone = [0, 1, 2, 3, 4, 5, 0, 1, 2], shadowMat = flat({ map: soft, color: 0x052a66, opacity: .5 });
  const white = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .16, clearcoat: 1, clearcoatRoughness: .05, emissive: 0xffffff, emissiveIntensity: .16 });
  let x = 0;
  [...'Tetriz-3D'].forEach((ch, i) => {
    const [w, d] = LETTERS[ch], path = new T.ShapePath(), n = d.split(' '); let cur;
    for (let k = 0; k < n.length;) {
      const c = n[k++], v = () => +n[k++];
      if (c === 'M') { path.moveTo(v(), v()); cur = path.currentPath; } else if (c === 'L') path.lineTo(v(), v()); else if (c === 'H') path.lineTo(v(), cur.currentPoint.y); else if (c === 'V') path.lineTo(cur.currentPoint.x, v()); else if (c === 'Q') path.quadraticCurveTo(v(), v(), v(), v());
    }
    const shapes = path.toShapes(false), mk = o => new T.ExtrudeGeometry(shapes, { curveSegments: 6, bevelEnabled: true, ...o }).translate(-w / 2, -.34, 0);
    const col = PALETTE[tone[i]], g = new T.Group(), body = new T.MeshPhysicalMaterial({ color: col, roughness: .2, clearcoat: 1, emissive: col, emissiveIntensity: .32 });
    const back = new T.Mesh(mk({ depth: .2, bevelThickness: .05, bevelSize: .075, bevelSegments: 5 }), body); back.position.z = -.2;
    const face = new T.Mesh(mk({ depth: .05, bevelThickness: .035, bevelSize: .006, bevelSegments: 4 }), white); face.position.z = .07;
    g.add(back, face); g.position.x = x + w / 2; title.add(g);
    const sh = new T.Mesh(quad, shadowMat); sh.renderOrder = 7.5; title.add(sh);
    logo.push({ g, sh, x: g.position.x, w }); x += w + .075;
  });
  for (const l of logo) l.x -= (x - .075) / 2;
  title.userData.w = x;
  title.traverse(o => { if (o.isMesh && o.renderOrder === 0) o.renderOrder = 8; });
}
let logoAt = 0;
export function placeTitle(cx, cy, w) { const s = w / title.userData.w; title.position.set(cx, cy, 5); title.scale.setScalar(s); }
export function showTitle(v, t) { title.visible = v; logoAt = t; }
export function moveTitle(t) { // harflar tepadan sakrab tushadi, keyin to'lqin bo'lib tebranadi va navbat bilan aylanadi
  const q0 = t - logoAt;
  logo.forEach((l, i) => {
    const q = Math.max(0, q0 - .12 - i * .09), fall = q < .42 ? 1 - (q / .42) ** 2 : 0, land = Math.max(0, q - .42), sq = Math.exp(-land * 6) * Math.cos(land * 17) * (land > 0 ? .3 : 0);
    const wave = Math.sin(t * 2.1 - i * .55), turn = ((q0 - 2.4 - i * .3) % 7 + 7) % 7, spin = q0 > 2.4 + i * .3 && turn < .95 ? (1 - Math.cos(turn / .95 * Math.PI)) * Math.PI : 0;
    const y = fall * 3.2 + wave * .055 + Math.abs(sq) * .1 + Math.sin(spin / 2) * .2;
    l.g.position.set(l.x, y, .15 * Math.sin(spin / 2)); l.g.rotation.set(-.16 + .07 * Math.sin(t * 1.7 + i), .34 * Math.sin(t * 1.35 - i * .4) + spin, .05 * wave);
    l.g.scale.set(1 + sq * .35, 1 - sq * .6, 1);
    l.sh.position.set(l.x + .1, -.2 - .02 * wave, -.5); l.sh.scale.set((l.w + .5) * (1 - fall * .5), 1.15 * (1 - fall * .5), 1); l.sh.visible = fall < .6 && q > 0;
  });
  const g = (q0 % 3.2) / 1.1;                      // harflar ustidan yugurib o'tadigan yulduz
  if (g < 1 && q0 > 1.6) { const x = title.position.x + (g - .5) * title.userData.w * title.scale.x, a = Math.sin(g * Math.PI); spark(x, title.position.y + .28 * title.scale.y, a * 1.9, 0xffffff, a, t * 2); puff(x, title.position.y + .28 * title.scale.y, a * 2.4, 0xffffff, a * .5); }
}

// --- Kadrga qo'yish
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), Z = new T.Vector3(), C = new T.Color(), C2 = new T.Color();
const mat = (x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), Z.set(sx, sy, sz));
export function gem(c, x, y, o = {}) { // o: z, s, sx, sy, r, tilt, white, sp
  const { z = 0, s = 1, sx = 1, sy = 1, r = 0, tilt = 0, white = 0, sp = 0, shadow = 0, t = 0, ice = 0 } = o;
  if (shadow && !(six && z > 0)) pShade.put(mat(x + .06 + z * .35, y - .1 - z * .5, -.1, (six ? 1.16 : 1.34) * s, (six ? 1.16 : 1.34) * s, 1));
  mat(x, y, z, s * sx, s * sy, s, 0, tilt, r);
  C.copy(typeof c === 'number' ? PALETTE[c] : c); if (white) C.lerp(WHITE, white).multiplyScalar(1 + white * 1.2);
  if (six) { qBody.put(M, C); qTop.put(M, C); qGlint.put(M); } else { pBody.put(M, C); pTop.put(M, C); pGlint.put(M); }
  if (sp === 1) { pBomb.put(mat(x, y, z + .86 * s, s, s, s)); const f = .3 + .16 * Math.sin(t * 17 + x * 3); spark(x + .25 * s, y + .31 * s, f * s * 1.5, 0xffc040, 1, t * 3); }
  if (sp === 3) { pZapB.put(mat(x, y, z + .8 * s, s, s, s, 0, Math.sin(t * 3 + x) * .4, 0)); pZap.put(mat(x, y, z + .9 * s, s, s, s, 0, Math.sin(t * 3 + x) * .4, 0)); if (Math.sin(t * 9 + x * 5 + y * 3) > .8) spark(x + .15 * s, y + .2 * s, .5 * s, 0xfff2a0, 1, t * 4); }
  if (sp === 4) { for (const p of pRain) p.put(mat(x, y, z + .9 * s, s, s, s, 0, 0, t * 1.6)); pRim.put(mat(x, y, z + .95 * s, s, s, s)); }
  if (ice) (six ? qIce : pIce).put(mat(x, y, z, s * sx, s * sy, s));
  if (sp === 2) pCoin.put(mat(x, y, z + .86 * s, s, s, s, 0, Math.sin(t * 2.2 + x) * .55));
}
export function ghost(c, x, y, a) { mat(x, y, -.06, 1, 1, 1); C.copy(PALETTE[c]); (six ? qRing : pRing).put(M, C2.copy(C).lerp(WHITE, .02 + .2 * a)); (six ? qFill : pFill).put(M, C2.copy(C).lerp(WHITE, .3)); }
export function trail(c, x, y, h) { if (h > .1) pTrail.put(mat(x, y + h / 2, .1, .8, h, 1), C.copy(PALETTE[c]).lerp(WHITE, .35)); }
export function puff(x, y, s, col, a = 1, sy = s) { pSoft.put(mat(x, y, 2.4, s, sy, 1), C.set(col).multiplyScalar(a)); }
export function spark(x, y, s, col, a = 1, r = 0) { pStar.put(mat(x, y, 2.6, s, s, 1, 0, 0, r), C.set(col).multiplyScalar(a)); }

// --- Zarrachalar
const parts = [], pops = [], rn = (a, b) => a + Math.random() * (b - a);
export function shatter(x, y, c, n = 9, force = 1) {
  pops.push({ x, y, t: 0, c });
  const col = PALETTE[c];
  for (let i = 0; i < n && parts.length < 800; i++) {
    const a = rn(0, 6.283), v = rn(1.4, 6.2) * force;
    parts.push({ k: i & 1, x: x + rn(-.3, .3), y: y + rn(-.3, .3), z: 1, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .9 + 3.2, vz: rn(1, 7), s: rn(.45, 1.35), r: rn(0, 6), w: rn(-7, 7), u: rn(2, 7), t: 0, life: rn(.9, 1.5), col });
  }
  for (let i = 0; i < 4 && parts.length < 860; i++) { const a = rn(0, 6.283), v = rn(1, 5) * force; parts.push({ k: 2 + (i & 1), x, y, z: 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1.5, vz: 0, s: rn(.25, .7), r: 0, w: 2, u: 0, t: 0, life: rn(.5, 1.1), col: i & 1 ? WHITE : col }); }
}
export function dust(x, y, c, n) { for (let i = 0; i < n; i++) parts.push({ k: 2 + (i & 1), x: x + rn(-.45, .45), y, z: 2, vx: rn(-2.4, 2.4), vy: rn(.4, 2.6), vz: 0, s: rn(.12, .34), r: 0, w: 2, u: 0, t: 0, life: rn(.25, .5), col: PALETTE[c] }); }
export function ember(x, y) { parts.push({ k: 2, x, y, z: 2, vx: rn(-.5, .5), vy: rn(3, 6), vz: 0, s: rn(.2, .55), r: 0, w: 0, u: 0, t: 0, life: rn(.7, 1.4), col: PALETTE[5], up: 1 }); }
export function party(w, h) { for (let i = 0; i < 130; i++) { const l = i & 1 ? 1 : -1; parts.push({ k: i % 2, x: l * w / 2, y: -h * .25, z: 1.5, vx: -l * rn(1, 9), vy: rn(8, 19), vz: rn(0, 4), s: rn(.6, 1.3), r: rn(0, 6), w: rn(-9, 9), u: rn(2, 8), t: 0, life: rn(1.4, 2.4), col: PALETTE[i % 6] }); } }
const beams = []; export function beam(x, y, a, len, col = 0xfff27a) { beams.push({ x, y, a, len, col, t: 0 }); }   // chaqmoq nuri: markaz, burchak, uzunlik
export const busy = () => parts.length;

let shake = 0, view = { x: 0, y: 0 };
export const kick = v => { shake = Math.min(.5, Math.max(shake, v)); };
export function frame(dt, t) {
  clock.value = t;
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.t += dt; const q = p.t / p.life;
    if (q >= 1) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
    if (!p.up) p.vy -= 15 * dt * (p.k < 2 ? 1 : .5);
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt;
    if (p.k < 2) pChip[p.k].put(mat(p.x, p.y, p.z, ...Array(3).fill(p.s * (1 - q ** 4)), Math.sin(p.t * p.u) * 1.1, Math.cos(p.t * p.u * 1.3), p.r), p.col);
    else { const s = p.s * (1 - q); (p.k === 2 ? pSoft : pStar).put(mat(p.x, p.y, 2.5, s, s, 1, 0, 0, p.r), C.copy(p.col).multiplyScalar(p.k === 2 ? .7 : 1)); }
  }
  for (let i = beams.length - 1; i >= 0; i--) { const b = beams[i]; b.t += dt; const q = b.t / .38; if (q >= 1) { beams.splice(i, 1); continue; } const w = (1 - q) * (1.1 + .5 * Math.sin(b.t * 90)); for (const [k, c] of [[1.5, b.col], [.55, 0xffffff]]) pSoft.put(mat(b.x, b.y, 2.7, w * k, b.len * 1.5, 1, 0, 0, b.a), C.set(c).multiplyScalar(1 - q * q)); }
  for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t += dt; const q = p.t / .22; if (q >= 1) { pops.splice(i, 1); continue; } pSoft.put(mat(p.x, p.y, 2.2, 1.3 + q * 1.5, 1.3 + q * 1.5, 1), C.copy(PALETTE[p.c]).lerp(WHITE, .4).multiplyScalar((1 - q) * .55)); }
  for (const p of [pShade, pRing, pFill, pTrail, pBody, pTop, pGlint, qRing, qFill, qBody, qTop, qGlint, pBomb, pCoin, pIce, qIce, pZapB, pZap, ...pRain, pRim, ...pChip, pSoft, pStar]) p.end();
  S.environmentRotation.set(Math.sin(t * .9) * .18, Math.sin(t * 1.3) * .5, 0);
  camera.position.x = view.x + (shake ? rn(-shake, shake) * .5 : 0); camera.position.y = view.y + (shake ? rn(-shake, shake) : 0);
  shake = shake < .004 ? 0 : shake * Math.exp(-dt * 11);
  renderer.render(S, camera);
}
// Maydon markazi ekrandagi (cx, cy) nuqtaga, bitta katak px pikselga to'g'ri keladi
export function place(w, h, cx, cy, px, dpr) {
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.position.z = h / px / 2 / Math.tan(FOV * Math.PI / 360); camera.updateProjectionMatrix();
  view = { x: (w / 2 - cx) / px, y: (cy - h / 2) / px };
}
export const showBoard = v => { board.visible = v; };
