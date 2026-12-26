// mundo.ts: monta Corvemburgo a partir de dados.json (testado). Escala real: 1 unidade = 1 metro.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { bx, casa, juntar, malhas, material, uvMundo, LUZ, type Peca } from './visual';
import { G, grupos } from './nucleo';
import { pecasDe, LUZES, SOLIDO } from './decoracao';

export interface Lugar { n: number; id: string; nome: string; bairro: string; entravel: boolean; nivel: number; x: number; z: number; larg: number; prof: number; rotY: number; andares: number; porta: number[]; no: number; recipientes: { tipo: string; fechadura: string; comodo: string; itens: string[] }[]; [k: string]: unknown; }
const Y = new THREE.Vector3(0, 1, 0), rad = Math.PI / 180, MUNDO = grupos(G.MUNDO, 0xffff);

/** Fita de rua com emenda nas curvas. */
function fita(pts: number[][], larg: number, y: number, mat: THREE.Material) {
  const e = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const nx = (b[1] - a[1]) / L * larg / 2, nz = -(b[0] - a[0]) / L * larg / 2; return [[p[0] + nx, y, p[1] + nz], [p[0] - nx, y, p[1] - nz]]; });
  const v: number[] = []; for (let i = 0; i < e.length - 1; i++) { const [a, b] = e[i], [c, d] = e[i + 1]; v.push(...a, ...b, ...c, ...b, ...d, ...c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const m = new THREE.Mesh(uvMundo(g), mat); m.receiveShadow = true;
  const n = m.geometry.attributes.normal; if (n.getY(0) < 0) { for (let i = 0; i < v.length; i += 9) for (let k = 0; k < 3; k++) [v[i + 3 + k], v[i + 6 + k]] = [v[i + 6 + k], v[i + 3 + k]]; const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); m.geometry = uvMundo(h); }
  return m;
}
/** Devolve a cena pronta e os colisores. `pular` = ids de lugares cujo prédio você vai construir com interior. */
export function montarCidade(D: any, cena: THREE.Object3D, world: RAPIER.World, pular: string[] = []) {
  const C = D.cidade, fixo = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const caixa = (x: number, y: number, z: number, w: number, h: number, d: number, rot = 0) => { const q = new THREE.Quaternion().setFromAxisAngle(Y, rot); world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z).setRotation(q).setFriction(0.9).setCollisionGroups(MUNDO), fixo); };
  // chão, ruas, praça e canal
  const chao = new THREE.Mesh(uvMundo(new THREE.PlaneGeometry(640, 480).rotateX(-Math.PI / 2)), material('terra')); chao.receiveShadow = true; cena.add(chao); caixa(0, -0.5, 0, 640, 1, 480);
  C.ruas.forEach((r: any, i: number) => cena.add(fita(r.pontos, r.largura, 0.03 + i * 0.0008, material(r.piso === 'terra' ? 'terra' : 'calcada', r.piso === 'cascalho' ? '#d8c8ac' : r.piso === 'terra' ? '#b8a890' : '#ffffff'))));
  const praca = new THREE.Mesh(uvMundo(new THREE.ShapeGeometry(new THREE.Shape(C.praca.map((p: number[]) => new THREE.Vector2(p[0], -p[1])))).rotateX(-Math.PI / 2)), material('calcada')); praca.position.y = 0.09; praca.receiveShadow = true; cena.add(praca);
  const agua = new THREE.MeshStandardMaterial({ color: '#2c3a34', roughness: 0.12, metalness: 0.2 });
  cena.add(fita(C.canal.pontos, C.canal.largura + 0.9, 0.018, material('pedra')), fita(C.canal.pontos, C.canal.largura, 0.024, agua));   // as ruas passam por cima: ponha guarda-corpo de ponte onde cruzam
  for (const l of C.largos) { const m = new THREE.Mesh(uvMundo(new THREE.CircleGeometry(l.raio, 20).rotateX(-Math.PI / 2)), material('calcada', l.nome === 'Largo da Fonte' ? '#f4ead2' : '#b8a890')); m.position.set(l.x, 0.095, l.z); m.receiveShadow = true; cena.add(m); }
  // prédios em blocos de 80 m, para o frustum descartar o que está fora da tela
  const blocos = new Map<string, Map<string, THREE.BufferGeometry[]>>(), bloco = (x: number, z: number) => { const k = Math.floor(x / 80) + ',' + Math.floor(z / 80); return blocos.get(k) ?? blocos.set(k, new Map()).get(k)!; };
  const predio = (x: number, z: number, w: number, d: number, rot: number, andares: number, bairro: string, seed: number) => {
    juntar(casa(w, d, andares, bairro, seed), bloco(x, z), new THREE.Matrix4().makeRotationAxis(Y, rot * rad).setPosition(x, 0, z)); caixa(x, 4, z, w, 8, d, rot * rad);
  };
  C.casas.forEach((c: any[], i: number) => predio(c[0], c[1], c[2], c[3], c[4], c[5], c[6], i + 1));
  const semPredio = new Set(['castelo', 'cemiterio', ...pular]);
  for (const l of D.lugares as Lugar[]) if (!semPredio.has(l.id)) predio(l.x, l.z, l.larg, l.prof, l.rotY, Math.max(1, l.andares), l.bairro, 5000 + l.n);
  // marcos e feira
  const solto = (P: Peca[], x: number, z: number, rot = 0) => juntar(P, bloco(x, z), new THREE.Matrix4().makeRotationAxis(Y, rot).setPosition(x, 0.09, z)), cil = (a: number, b: number, h: number, n: number, y: number) => { const g = new THREE.CylinderGeometry(a, b, h, n); g.translate(0, y + h / 2, 0); return g; };
  for (const k of C.marcos) {
    if (k.id === 'fonte') { solto([{ m: 'pedra|#efe6d2', g: cil(3.3, 3.5, .22, 12, 0) }, { m: 'pedra|#f2ead8', g: cil(k.raio, k.raio, .95, 12, .2) }, { m: 'vidro', g: cil(k.raio - .28, k.raio - .28, .03, 12, 1.135) }, { m: 'pedra|#efe6d2', g: cil(.42, .62, 2.5, 8, .3) }, { m: 'pedra|#f2ead8', g: cil(.95, .5, .25, 8, 2.1) }, { m: 'pedra|#efe6d2', g: cil(.05, .4, 3.4, 8, 2.8) },
        ...[-1, 1].flatMap(s => [{ m: 'ferro|#2a2a30', g: bx(.16, .2, .42, s * .55, 2.52, 0, s * .2) }, { m: 'ferro|#2a2a30', g: bx(.1, .12, .2, s * .56, 2.68, -.22) }, { m: 'ferro|#c2a05a', g: bx(.05, .05, .5, s * .62, 1.95, -.4) }])], k.x, k.z); caixa(k.x, .6, k.z, k.raio * 1.8, 1.2, k.raio * 1.8); }
    if (k.id === 'poco') { solto([{ m: 'pedra|#a89e8c', g: cil(k.raio, k.raio, .85, 9, 0) }, { m: 'vidro', g: cil(k.raio - .2, k.raio - .2, .02, 9, .84) }, { m: 'madeira|#ffffff', g: bx(.12, 2.1, .12, -.8, 1.05, 0) }, { m: 'madeira|#ffffff', g: bx(.12, 2.1, .12, .8, 1.05, 0) }, { m: 'madeira|#ffffff', g: bx(1.9, .14, .14, 0, 2.05, 0) }, { m: 'madeira|#c9a27a', g: cil(.14, .11, .24, 7, .86) }], k.x, k.z); caixa(k.x, .5, k.z, 1.6, 1, 1.6); }
    if (k.id === 'pelourinho') { solto([{ m: 'pedra|#b8ad9a', g: cil(1.2, 1.35, .3, 8, 0) }, { m: 'pedra|#a89e8c', g: cil(.9, 1, .3, 8, .3) }, { m: 'madeira|#ffffff', g: bx(.2, 2.6, .2, 0, 1.9, 0) }, { m: 'madeira|#c9a27a', g: bx(1.1, .28, .1, 0, 2.1, -.02) }, { m: 'ferro|#6a6a70', g: bx(.08, .5, .08, 0, 3.4, 0) }], k.x, k.z); caixa(k.x, .5, k.z, 2, 1, 2); }
  }
  for (const b of C.barracas) { const w = b.larg, d = b.prof, P: Peca[] = [{ m: 'madeira|#c9a27a', g: bx(w, .06, d * .55, 0, .86, d * .18) }, { m: 'pano|' + b.cor, g: bx(w - .04, .5, .03, 0, .6, d * .46) }];
    for (const x of [-1, 1]) { P.push({ m: 'madeira|#ffffff', g: bx(.07, 2.25, .07, x * (w / 2 - .06), 1.12, d / 2 - .06) }, { m: 'madeira|#ffffff', g: bx(.07, 1.95, .07, x * (w / 2 - .06), .97, -d / 2 + .06) }); }
    const t = new THREE.BoxGeometry(w + .3, .04, d + .5); t.rotateX(-.16); t.translate(0, 2.16, 0); P.push({ m: 'pano|' + b.cor, g: t }); const f = new THREE.BoxGeometry(w + .3, .22, .03); f.translate(0, 2.13, d / 2 + .24); P.push({ m: 'pano|#e6dcc4', g: f });
    const cor = ({ Verduras: '#7f9a4a', Pão: '#c9964a', 'Peixe seco': '#8d9aa0', Especiarias: '#c0602a', Panos: '#5a78a8' } as Record<string, string>)[b.tipo] ?? '#a08060'; for (let i = 0; i < 9; i++) P.push({ m: (i % 3 ? 'pano|' + cor : 'madeira|#b08a60'), g: bx(.2 + (i * 7 % 3) * .05, .12 + (i * 5 % 4) * .04, .2, -w / 2 + .3 + (i % 5) * (w - .6) / 4, .95, d * (.08 + (i > 4 ? .2 : 0)), (i % 3 - 1) * .1) });
    P.push({ m: 'madeira|#b08a60', g: bx(.5, .42, .42, w * .32, .21, -d * .3) }); solto(P, b.x, b.z, b.rotY * rad); caixa(b.x, .5, b.z, w, 1, d * .7, b.rotY * rad); }
  // decoração por bairro; as luzes de poste entram na mesma lista das tochas
  const postes: THREE.Vector3[] = [];
  (C.decoracao as [string, number, number, number, number, number][]).forEach(([t, x, z, rot, a, b], i) => { solto(pecasDe(t, a, b, i + 1), x, z, rot * rad); const l = LUZES[t]; if (l) postes.push(new THREE.Vector3(x + Math.sin(rot * rad) * l[1], l[0], z + Math.cos(rot * rad) * l[1]));
    if (SOLIDO.has(t)) caixa(x, .5, z, t === 'carroca' ? 1.5 : t === 'arvore' ? .5 : .7, t === 'arvore' ? 4 : 1, t === 'carroca' ? 2 : .6, rot * rad); });
  // muralha com ameias, torres e dois portões
  const M = C.muro as number[][], hM = C.alturaMuro, eM = C.espessuraMuro, bk = (w: number, h: number, d: number, x: number, y: number, z: number, rot: number, m = 'pedra|#d6cbb6') => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, y, 0); juntar([{ m, g }], bloco(x, z), new THREE.Matrix4().makeRotationAxis(Y, rot).setPosition(x, 0, z)); };
  M.forEach((a, i) => { const b = M[(i + 1) % M.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), rot = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
    bk(L, hM, eM, x, hM / 2, z, rot); caixa(x, hM / 2, z, L, hM, eM, rot);
    for (let k = 0.9; k < L; k += 1.8) bk(0.9, 0.9, 0.45, a[0] + (b[0] - a[0]) * k / L, hM + 0.45, a[1] + (b[1] - a[1]) * k / L, rot);
    const portao = C.portoes.find((p: any) => Math.hypot(p.x - a[0], p.z - a[1]) < 1);
    const g = new THREE.CylinderGeometry(portao ? 6.5 : 4.2, portao ? 7 : 4.6, hM + 4, 9); g.translate(0, (hM + 4) / 2, 0); juntar([{ m: 'pedra|#cfc3ac', g }], bloco(a[0], a[1]), new THREE.Matrix4().setPosition(a[0], 0, a[1]));
    const t = new THREE.ConeGeometry(portao ? 7.4 : 5.1, 5, 9); t.translate(0, hM + 6.5, 0); juntar([{ m: 'telha|#8a7a70', g: t }], bloco(a[0], a[1]), new THREE.Matrix4().setPosition(a[0], 0, a[1])); caixa(a[0], 5, a[1], 9, 10, 9);
  });
  // castelo: muro próprio, 4 torres, torre de menagem e salão (o interior é trabalho da etapa 8)
  const K = (D.lugares as Lugar[]).find(l => l.id === 'castelo')!; const [kw, kd] = [K.larg / 2, K.prof / 2];
  for (const [x, z, w, d] of [[0, -kd, kw * 2, 1.8], [0, kd, kw * 2, 1.8], [-kw, 0, 1.8, kd * 2], [kw, -kd / 2 - 1.5, 1.8, kd - 3], [kw, kd / 2 + 1.5, 1.8, kd - 3]]) { bk(w, 9, d, K.x + x, 4.5, K.z + z, 0, 'pedra|#b8ad9a'); caixa(K.x + x, 4.5, K.z + z, w, 9, d); }
  for (const x of [-kw, kw]) for (const z of [-kd, kd]) { const g = new THREE.CylinderGeometry(4, 4.4, 14, 8); g.translate(0, 7, 0); juntar([{ m: 'pedra|#b8ad9a', g }], bloco(K.x + x, K.z + z), new THREE.Matrix4().setPosition(K.x + x, 0, K.z + z)); const t = new THREE.ConeGeometry(4.9, 7, 8); t.translate(0, 17.5, 0); juntar([{ m: 'telha|#5a5a66', g: t }], bloco(K.x + x, K.z + z), new THREE.Matrix4().setPosition(K.x + x, 0, K.z + z)); caixa(K.x + x, 7, K.z + z, 7, 14, 7); }
  bk(13, 26, 13, K.x - kw + 14, 13, K.z - kd + 13, 0, 'pedra|#a89e8c'); caixa(K.x - kw + 14, 13, K.z - kd + 13, 13, 26, 13); bk(28, 11, 13, K.x - 4, 5.5, K.z + kd - 12, 0, 'pedra|#c2b8a4'); caixa(K.x - 4, 5.5, K.z + kd - 12, 28, 11, 13);
  for (const m of blocos.values()) for (const x of malhas(m)) cena.add(x);
  // tochas: posição ao lado de cada porta de lugar nomeado. Só as 6 mais próximas recebem PointLight (ver luzesPerto)
  const tochas = (D.lugares as Lugar[]).map(l => { const a = l.rotY * rad, p = new THREE.Vector3(l.porta[0] + Math.sin(a) * 0.55 + Math.cos(a) * 1.1, 2.3, l.porta[1] + Math.cos(a) * 0.55 - Math.sin(a) * 1.1); const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), LUZ); f.position.copy(p); cena.add(f); return p; });
  return { fixo, caixa, tochas: [...tochas, ...postes] };
}
/** Reaproveita 6 PointLights nas tochas mais próximas da câmera: luz dinâmica sem derreter a placa de vídeo. */
export function luzesPerto(cena: THREE.Object3D, tochas: THREE.Vector3[], n = 6) {
  const L = Array.from({ length: n }, () => { const l = new THREE.PointLight('#ff9a3c', 0, 17, 1.8); cena.add(l); return l; });
  return (cam: THREE.Vector3, t: number, forca: number) => { const o = [...tochas].sort((a, b) => a.distanceToSquared(cam) - b.distanceToSquared(cam)); L.forEach((l, i) => { if (o[i]) { l.position.copy(o[i]); l.intensity = forca * (0.85 + 0.15 * Math.sin(t * 11 + i * 2.3) * Math.sin(t * 7.3 + i)); } }); };
}
/** A* na malha de caminhos do dados.json: devolve os pontos [x, z] do nó a ao nó b. */
export function caminho(D: any, a: number, b: number): number[][] {
  const N = D.cidade.malha.nos as number[][]; const viz: number[][] = (D._viz ??= (() => { const v: number[][] = N.map(() => []); for (const [i, j] of D.cidade.malha.arestas) { v[i].push(j); v[j].push(i); } return v; })());
  const d = (i: number, j: number) => Math.hypot(N[i][0] - N[j][0], N[i][1] - N[j][1]), g = new Map([[a, 0]]), de = new Map<number, number>(), ab = new Set([a]);
  while (ab.size) { let c = -1, m = Infinity; for (const i of ab) { const f = g.get(i)! + d(i, b); if (f < m) { m = f; c = i; } } if (c === b) break; ab.delete(c);
    for (const n of viz[c]) { const q = g.get(c)! + d(c, n); if (q < (g.get(n) ?? Infinity)) { g.set(n, q); de.set(n, c); ab.add(n); } } }
  const r = [b]; while (r[0] !== a) { const p = de.get(r[0]); if (p === undefined) return []; r.unshift(p); } return r.map(i => N[i]);
}
