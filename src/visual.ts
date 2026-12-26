// visual.ts: receita visual do Trinta Corvins, testada com three 0.186.1. Low poly + PBR procedural + tela pixelada.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
// ATENÇÃO: o GTAOPass não existe mais no three 0.188. Fixe three@0.186.1.
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ───────── 1. TELA PIXELADA ─────────
/** Renderiza TUDO em 360 linhas e o CSS estica sem suavizar. O HUD em HTML fica por cima, nítido. */
export function criarTela(canvas: HTMLCanvasElement, cena: THREE.Scene, cam: THREE.PerspectiveCamera, linhas = 360, comAO = true) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.2;
  canvas.style.cssText = 'width:100vw;height:100vh;display:block;image-rendering:pixelated';
  const comp = new EffectComposer(r); comp.addPass(new RenderPass(cena, cam));
  if (comAO) { const ao = new GTAOPass(cena, cam, 640, 360); ao.updateGtaoMaterial({ radius: 0.7, distanceExponent: 1.5, thickness: 1.2, scale: 1.25, samples: 8 }); comp.addPass(ao); }
  comp.addPass(new UnrealBloomPass(new THREE.Vector2(640, 360), 0.35, 0.6, 0.85));
  comp.addPass(new OutputPass());
  const final = new ShaderPass({ uniforms: { tDiffuse: { value: null }, tam: { value: new THREE.Vector2(640, 360) }, tempo: { value: 0 }, dor: { value: 0 } },
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 tam; uniform float tempo, dor; varying vec2 u;
      float bayer(vec2 p){ ivec2 q=ivec2(mod(p,4.)); int i=q.x+q.y*4; int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[i])+.5)/16.-.5; }
      void main(){ vec3 c=texture2D(tDiffuse,u).rgb; float l=dot(c,vec3(.299,.587,.114));
        c=mix(vec3(l),c,.86);                                             // dessatura um pouco
        c=mix(c*vec3(.90,.97,1.10),c*vec3(1.08,1.0,.88),smoothstep(.1,.7,l)); // sombra fria, luz quente
        c=floor(c*31.+bayer(gl_FragCoord.xy)*.9+.5)/31.;                   // 5 bits por canal com pontilhado
        vec2 v=u-.5; c*=1.-dot(v,v)*.75; c=mix(c,c*vec3(1.25,.55,.5),dor*dot(v,v)*3.);
        gl_FragColor=vec4(c,1.); }` });
  comp.addPass(final);
  const ajustar = () => { const a = innerWidth / innerHeight, w = Math.round(linhas * a); r.setPixelRatio(1); r.setSize(w, linhas, false); comp.setPixelRatio(1); comp.setSize(w, linhas);
    (final.uniforms as any).tam.value.set(w, linhas); cam.aspect = a; cam.updateProjectionMatrix(); };
  ajustar(); addEventListener('resize', ajustar);
  return { renderer: r, desenhar: (t: number, dor = 0) => { (final.uniforms as any).tempo.value = t; (final.uniforms as any).dor.value = dor; comp.render(); } };
}

// ───────── 2. MATERIAIS PROCEDURAIS (cor + normal + rugosidade a partir de UMA altura) ─────────
const N = 128;
function azar(seed: number) { let s = seed >>> 0; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296); }
function ruido(seed: number, cel: number) {            // ruído de valor que repete sem emenda
  const r = azar(seed), g = Array.from({ length: cel * cel }, r), f = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => { const X = x / N * cel, Y = y / N * cel, i = Math.floor(X), j = Math.floor(Y), a = f(X - i), b = f(Y - j);
    const q = (m: number, n: number) => g[((n % cel) + cel) % cel * cel + ((m % cel) + cel) % cel];
    return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
}
export type Mat = 'reboco' | 'pedra' | 'calcada' | 'madeira' | 'telha' | 'palha' | 'terra' | 'tijolo' | 'pano' | 'ferro' | 'pele' | 'folha';
const RECEITA: Record<Mat, { cor: [number, number, number]; var: number; rug: number; rel: number; m?: number }> = {
  reboco: { cor: [196, 178, 146], var: 34, rug: .95, rel: 1.2 }, pedra: { cor: [122, 116, 106], var: 46, rug: .88, rel: 3.2 },
  calcada: { cor: [104, 98, 90], var: 44, rug: .72, rel: 3.6 }, madeira: { cor: [74, 54, 38], var: 34, rug: .85, rel: 2.2 },
  telha: { cor: [128, 66, 44], var: 42, rug: .82, rel: 3.2 }, palha: { cor: [150, 124, 72], var: 46, rug: 1, rel: 2.6 },
  terra: { cor: [92, 74, 54], var: 34, rug: .97, rel: 1.8 }, tijolo: { cor: [138, 74, 54], var: 38, rug: .9, rel: 2.6 },
  folha: { cor: [255, 255, 255], var: 60, rug: 1, rel: 2.2 }, pano: { cor: [255, 255, 255], var: 46, rug: 1, rel: 1.4 }, ferro: { cor: [168, 168, 172], var: 40, rug: .38, rel: 1.0, m: .35 }, pele: { cor: [206, 158, 128], var: 18, rug: .62, rel: .5 },
};
const cache = new Map<string, THREE.MeshStandardMaterial>();
/** Textura de 128 px = 2 m de mundo (64 px por metro). Use uvMundo() para a escala ficar igual em tudo. */
export function material(t: Mat, tinta = '#ffffff'): THREE.MeshStandardMaterial {
  const chave = t + tinta; if (cache.has(chave)) return cache.get(chave)!;
  const R = RECEITA[t], sd = t.length * 97 + t.charCodeAt(0), a = ruido(sd, 6), b = ruido(sd + 1, 18), c = ruido(sd + 2, 48), rnd = azar(sd + 3);
  const h = new Float32Array(N * N), tom = new Float32Array(N * N), blocos = Array.from({ length: 512 }, rnd);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = a(x, y) * .5 + b(x, y) * .3 + c(x, y) * .2, id = 0;
    if (t === 'pedra' || t === 'tijolo' || t === 'telha') {
      const H = t === 'pedra' ? 21.33 : t === 'tijolo' ? 8 : 16, W = t === 'pedra' ? 32 : t === 'tijolo' ? 21.33 : 10.66;
      const l = Math.floor(y / H), dx = (l % 2) * W / 2, k = Math.floor((x + dx) / W) % Math.round(N / W), fx = ((x + dx) % W) / W, fy = (y % H) / H; id = l * 13 + k;
      const borda = Math.min(fx * W, (1 - fx) * W, fy * H, (1 - fy) * H);
      v = t === 'telha' ? v * .3 + (1 - fy) * .55 + Math.sin(fx * Math.PI) * .25 : v * .5 + Math.min(1, borda / 2.2) * .6;
    } else if (t === 'calcada') {                       // pedras irregulares: Voronoi que repete
      let d1 = 9, d2 = 9; const G = 9;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const gx = Math.floor(x / N * G) + i, gy = Math.floor(y / N * G) + j, q = ((gy + G) % G) * G + ((gx + G) % G);
        const d = Math.hypot(gx + .2 + blocos[q] * .6 - x / N * G, gy + .2 + blocos[q + 100] * .6 - y / N * G); if (d < d1) { d2 = d1; d1 = d; id = q; } else if (d < d2) d2 = d; }
      v = v * .3 + Math.min(1, (d2 - d1) * 3.2) * .75;
    } else if (t === 'madeira') { const fibra = ruido(sd + 9, 32)(x * 1, y * .12); v = v * .35 + fibra * .7; if (x % 32 < 1.2) v *= .25; id = Math.floor(x / 32); }
    else if (t === 'palha') v = v * .3 + c(x * 1.0, y * .16) * .8 - (y % 26 < 2 ? .35 : 0);
    else if (t === 'pano') v = v * .5 + ((x + y) % 2) * .25;
    h[y * N + x] = v; tom[y * N + x] = v + (id ? (blocos[id % 512] - .5) * .5 : 0);
  }
  const cor = new Uint8Array(N * N * 4), nor = new Uint8Array(N * N * 4), rug = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4, k = (tom[y * N + x] - .5) * R.var * 2;
    for (let q = 0; q < 3; q++) cor[i + q] = Math.max(0, Math.min(255, R.cor[q] + k * (1 - q * .08))); cor[i + 3] = 255;
    const gx = (h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N]) * R.rel, gy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * R.rel, n = Math.hypot(gx, gy, 1);
    nor[i] = (-gx / n * .5 + .5) * 255; nor[i + 1] = (-gy / n * .5 + .5) * 255; nor[i + 2] = (1 / n * .5 + .5) * 255; nor[i + 3] = 255;
    const g = Math.max(0, Math.min(1, R.rug - (h[y * N + x] - .5) * .25)) * 255; rug[i] = rug[i + 1] = g; rug[i + 2] = (R.m ?? 0) * 255; rug[i + 3] = 255;
  }
  const tex = (d: Uint8Array, srgb = false) => { const T = new THREE.DataTexture(d, N, N); T.wrapS = T.wrapT = THREE.RepeatWrapping; T.magFilter = THREE.NearestFilter; T.minFilter = THREE.LinearMipmapLinearFilter; T.generateMipmaps = true; T.anisotropy = 4; if (srgb) T.colorSpace = THREE.SRGBColorSpace; T.needsUpdate = true; return T; };
  const rt = tex(rug), m = new THREE.MeshStandardMaterial({ map: tex(cor, true), normalMap: tex(nor), roughnessMap: rt, metalnessMap: rt, roughness: 1, metalness: R.m ? 1 : 0, color: tinta, flatShading: true });
  cache.set(chave, m); return m;
}
/** UV pelo tamanho real (projeção pelo eixo dominante da normal): nenhuma textura estica. */
export function uvMundo(g: THREE.BufferGeometry) {
  const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); const p = q.attributes.position, n = q.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i));
    const [a, b] = y > x && y > z ? [p.getX(i), p.getZ(i)] : x > z ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)]; uv[i * 2] = a / 2; uv[i * 2 + 1] = b / 2; }
  q.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return q;
}

// ───────── 3. CASA MEDIEVAL ─────────
export type Peca = { m: string; g: THREE.BufferGeometry };
export const bx = (w: number, h: number, d: number, x: number, y: number, z: number, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; };
/** Extruda um polígono (x,y) ao longo de z, com as faces sempre viradas para fora. */
function prisma(p: number[][], z0: number, z1: number) {
  let area = 0; p.forEach((q, i) => { const n = p[(i + 1) % p.length]; area += q[0] * n[1] - n[0] * q[1]; }); if (area < 0) p = [...p].reverse();
  const v: number[] = [], t = (...q: number[][]) => q.forEach(k => v.push(...k));
  for (let i = 1; i < p.length - 1; i++) { t([...p[0], z1], [...p[i], z1], [...p[i + 1], z1]); t([...p[0], z0], [...p[i + 1], z0], [...p[i], z0]); }
  p.forEach((q, i) => { const n = p[(i + 1) % p.length]; t([...q, z1], [...q, z0], [...n, z0]); t([...q, z1], [...n, z0], [...n, z1]); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g;
}
const TINTAS: Record<string, string[]> = { cimo: ['#e8e2d4', '#d9d2c2'], alto: ['#f0e2c0', '#e4c9a0', '#d8b48c'], mercado: ['#ecd8ae', '#d9a878', '#c98f68'], igreja: ['#e6e0d0', '#d4cdb8'], martelos: ['#cfc4ae', '#b9ab92'], ponte: ['#e2cfa2', '#cdb27e'], baixa: ['#a8987c', '#94846a', '#b0a080'] };
/** Frente em +Z. Térreo de pedra, andares em enxaimel que avançam 0,35 m sobre a rua, telhado de 52°. */
export function casa(w: number, d: number, andares: number, bairro: string, seed: number): Peca[] {
  const r = azar(seed * 7919 + 13), P: Peca[] = [], add = (m: string, g: THREE.BufferGeometry) => P.push({ m, g });
  const pobre = bairro === 'baixa', hT = pobre ? 2.35 : 2.9, hA = pobre ? 2.2 : 2.55, reb = 'reboco|' + TINTAS[bairro][Math.floor(r() * TINTAS[bairro].length)], pedra = r() < .5 ? 'pedra|#ffffff' : 'pedra|#d8cbb4', viga = 'madeira|#ffffff';
  add(pobre && r() < .5 ? reb : pedra, bx(w, hT, d, 0, hT / 2, 0));
  add('pedra|#8d8576', bx(w + .16, .35, d + .16, 0, .17, 0));
  const px = (r() - .5) * Math.max(0, w - 2), pw = .95, ph = 1.95;                     // porta para gente de 1,70 m
  add('madeira|#c9a27a', bx(pw, ph, .1, px, ph / 2 + .1, d / 2 + .02)); add(viga, bx(pw + .3, .18, .22, px, ph + .2, d / 2 + .03));
  for (const s of [-1, 1]) add(viga, bx(.15, ph, .18, px + s * (pw / 2 + .08), ph / 2 + .1, d / 2 + .02));
  add('ferro|#6a6a70', bx(.05, .12, .07, px + pw * .36, 1.05, d / 2 + .1)); add('pedra|#9a917f', bx(1.3, .16, .5, px, .08, d / 2 + .3));
  const jan = (x: number, y: number, z: number, acesa: boolean, l = .6, h = .75) => { add(acesa ? 'luz' : 'vidro', bx(l, h, .04, x, y, z)); add(viga, bx(l + .16, .08, .1, x, y - h / 2 - .04, z + .02)); add(viga, bx(l + .16, .08, .1, x, y + h / 2 + .04, z + .02));
    add(viga, bx(.05, h, .06, x, y, z + .03)); for (const s of [-1, 1]) add('madeira|#8fa08c', bx(l * .48, h, .05, x + s * (l * .74 + .06), y, z + .05)); };
  if (w > 4.6) { const jx = px > 0 ? -w / 4 : w / 4; if (Math.abs(jx - px) > 1.1) jan(jx, 1.45, d / 2 + .02, r() < .35); }
  let y = hT, L = w, D = d, zc = 0;
  if (bairro === 'cimo') for (let a = 1; a < andares; a++) {                           // rochedo do castelo: pedra até em cima, sem enxaimel
    add(pedra, bx(L, hA, D, 0, y + hA / 2, 0)); add('pedra|#8d8576', bx(L + .12, .18, D + .12, 0, y, 0)); for (let i = 0; i < Math.floor(L / 2.4); i++) { const jx = -L / 2 + 1.2 + i * 2.4; add('vidro', bx(.34, 1.1, .05, jx, y + 1.3, D / 2 + .02)); for (let b = -1; b <= 1; b += 2) add('ferro|#4a4a50', bx(.03, 1.1, .04, jx + b * .08, y + 1.3, D / 2 + .06)); } y += hA; }
  else for (let a = 1; a < andares; a++) {
    D += .35; zc += .175; L += .02; add(reb, bx(L, hA, D, 0, y + hA / 2, zc)); const f = zc + D / 2 + .02;
    add(viga, bx(L + .06, .2, .16, 0, y + .1, f)); add(viga, bx(L + .06, .18, .14, 0, y + hA - .09, f)); add(viga, bx(L + .04, .12, .12, 0, y + hA * .5, f));
    const n = Math.max(2, Math.round(L / 1.35)); for (let i = 0; i <= n; i++) add(viga, bx(.16, hA, .13, -L / 2 + .08 + i * (L - .16) / n, y + hA / 2, f));
    for (const s of [-1, 1]) add(viga, bx(.13, Math.hypot(hA * .5, L / n) * .92, .1, s * (L / 2 - L / n / 2), y + hA * .26, f, s * Math.atan2(L / n, hA * .5)));
    for (let i = 0; i < n; i++) if ((i + a) % 2 === 0) jan(-L / 2 + (i + .5) * L / n, y + hA * .74, f, r() < .4, .5, .62);
    for (let i = 0; i < 4; i++) add(viga, bx(.14, .16, .5, -L / 2 + .2 + i * (L - .4) / 3, y - .06, zc + D / 2 - .1));  // cachorros
    y += hA;
  }
  // telhado de 52° (mais baixo em prédio largo). Prédio comprido vira a cumeeira para correr paralela à rua.
  const deitado = L > D * 1.35, W = deitado ? D : L, F = deitado ? L : D, be = .4, esp = .17;
  const ht = W / 2 * Math.tan(52 * Math.PI / 180) * (W > 9 ? .8 : 1), tel = pobre ? 'palha|#ffffff' : r() < .8 ? 'telha|#ffffff' : 'telha|#c9b0a0';
  const por = (m: string, g: THREE.BufferGeometry) => { if (deitado) g.rotateY(Math.PI / 2); g.translate(0, 0, zc); add(m, g); };
  por(reb, prisma([[-W / 2, y], [W / 2, y], [0, y + ht]], -F / 2, F / 2));
  const inc = ht / (W / 2), ex = W / 2 + be, ey = y - be * inc;
  for (const s of [-1, 1]) por(tel, prisma([[0, y + ht], [s * ex, ey], [s * ex, ey + esp], [0, y + ht + esp * 1.6]], -F / 2 - be, F / 2 + be));
  if (!pobre) for (let i = 0; i < Math.floor(F / .5); i++) { const z = -F / 2 - be + .25 + i * .5; por(tel, bx(.24, .1, .46, 0, y + ht + .27, z, (r() - .5) * .1)); }                                     // telhas da cumeeira
  for (const s of [-1, 1]) if (pobre) for (let c = 1; c < 4; c++) { const t = c / 4, hx = ex * (1 - t), hy = ey + (y + ht - ey) * t; por(tel, prisma([[s * hx, hy + esp * 1.35], [s * (hx + .34), hy + esp * 1.35 - .34 * inc], [s * (hx + .34), hy + esp * 1.9 - .34 * inc], [s * hx, hy + esp * 1.35 + .02]], -F / 2 - be, F / 2 + be)); }   // palha em camadas
    else for (let z = -F / 2 - be + .2; z < F / 2 + be; z += .36) por(tel, bx(.3, .07, .3, s * (ex + .02 + r() * .05), ey + .1 + (r() - .5) * .03, z, s * -Math.atan(inc)));                                         // beiral de telha solta
  if (!pobre && ht > 2.6 && F > 6 && r() < .55) { const s = r() < .5 ? -1 : 1, zz = (r() - .5) * F * .35, hx = ex * .5, hy = y + ht * .42; const cx = bx(1.5, 1.05, 1.1, s * (hx - .2), hy + .55, zz); por(reb, cx); const jg = bx(.05, .55, .6, s * (hx + .57), hy + .55, zz); por(r() < .5 ? 'luz' : 'vidro', jg); const tg = prisma([[-.8, 0], [.8, 0], [0, .72]], -1.15, .75); tg.rotateY(s * Math.PI / 2); tg.translate(s * (hx - .05), hy + 1.05, zz); por(tel, tg); }   // água-furtada
  por(viga, bx(.14, ht * .8, .1, 0, y + ht * .4, F / 2 + .05)); por(viga, bx(W * .5, .14, .1, 0, y + ht * .42, F / 2 + .05));
  if (r() < .75) por('tijolo|#b0a090', bx(.6, 1.6 + ht * .5, .6, W * .22 * (r() < .5 ? -1 : 1), y + ht * .75 + .5, -F * .2));
  if (pobre) { const inc2 = (r() - .5) * .07, m = new THREE.Matrix4().set(1, inc2, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); for (const q of P) q.g.applyMatrix4(m);   // casa torta
    if (r() < .6) add('madeira|#a08a70', bx(.9, .7, .06, (r() - .5) * (w - 1.4), 1.2 + r() * .6, d / 2 + .04, (r() - .5) * .3)); }                          // remendo de tábua
  if (bairro === 'alto') { for (const s of [-1, 1]) { add('pedra|#efe6d2', bx(.35, hT, .2, s * (w / 2 - .18), hT / 2, d / 2 + .06)); } add('ferro|#c2a05a', bx(.55, .7, .06, px, ph + .75, d / 2 + .08)); }   // cunhais e brasão
  return P;
}
export const LUZ = new THREE.MeshStandardMaterial({ color: '#2a1606', emissive: '#ffae52', emissiveIntensity: 1.5 }), VIDRO = new THREE.MeshStandardMaterial({ color: '#141a1c', roughness: .25, metalness: .1 });
/** Junta milhares de peças em UMA malha por material: a cidade inteira cabe em menos de 40 draw calls. */
export function juntar(pecas: Peca[], mats: Map<string, THREE.BufferGeometry[]>, m4: THREE.Matrix4) {
  for (const { m, g } of pecas) { const q = uvMundo(g); q.applyMatrix4(m4); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); (mats.get(m) ?? mats.set(m, []).get(m)!).push(q); }
}
export function malhas(mats: Map<string, THREE.BufferGeometry[]>) {
  return [...mats].map(([k, gs]) => { const [t, tinta] = k.split('|'); const m = new THREE.Mesh(mergeGeometries(gs, false)!, k === 'luz' ? LUZ : k === 'vidro' ? VIDRO : material(t as Mat, tinta)); m.castShadow = m.receiveShadow = true; return m; });
}
