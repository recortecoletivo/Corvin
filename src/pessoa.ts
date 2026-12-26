// pessoa.ts: UMA malha esculpida por pessoa (escultura.ts), presa em 17 ossos, com três níveis de detalhe.
// Os ossos são os próprios corpos rígidos do ragdoll: o que a física faz é o que se vê.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Corpo, PARTES } from './nucleo';
import { material } from './visual';
import { pessoaGeo, PADRAO, type Visual } from './escultura';
export type { Visual };

const E = (x: number, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
const DESC = PARTES.map(p => new THREE.Vector3(...p.c));
let matPessoa: THREE.MeshStandardMaterial | null = null, matMetal: THREE.MeshStandardMaterial | null = null;
export class Pessoa {
  corpo: Corpo; malhas: THREE.SkinnedMesh[]; fase = Math.random() * 6; bracosLivres = true; pernasLivres = true; punho = 0; private ossos: THREE.Bone[];
  constructor(cena: THREE.Object3D, world: RAPIER.World, pos: THREE.Vector3, visual: Partial<Visual> = {}, semCabeca = false, niveis = [.7, .36]) {
    this.corpo = new Corpo(world, pos);
    if (!matPessoa) { matPessoa = material('pano').clone(); matPessoa.map = null; matPessoa.vertexColors = true; matPessoa.flatShading = false; matPessoa.color.set('#ffffff'); matPessoa.normalScale.set(.35, .35); matPessoa.roughness = .82; matPessoa.roughnessMap = null; matPessoa.metalnessMap = null; matMetal = matPessoa.clone(); matMetal.roughness = .42; matMetal.metalness = .35; }
    this.ossos = PARTES.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; });
    const inv = DESC.map(d => new THREE.Matrix4().makeTranslation(-d.x, -d.y, -d.z)), esq = new THREE.Skeleton(this.ossos, inv), V = { ...PADRAO, ...visual };
    this.malhas = niveis.map((q, i) => { const m = new THREE.SkinnedMesh(pessoaGeo(V, q, semCabeca), [matPessoa!, matMetal!]); m.bind(esq, new THREE.Matrix4()); m.bindMode = 'detached'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = i === 0; cena.add(m); return m; });
  }
  /** Troca o nível de detalhe pela distância à câmera e fecha a mão quando ela segura algo. */
  detalhe(cam: THREE.Vector3) { const b = this.corpo.partes.get('peito')!.translation(), d = Math.hypot(b.x - cam.x, b.y - cam.y, b.z - cam.z), n = Math.min(this.malhas.length - 1, d < 6 ? 0 : d < 18 ? 1 : 2); this.malhas.forEach((m, i) => { m.visible = i === n && d < 90; if (m.morphTargetInfluences) m.morphTargetInfluences[0] = this.punho; }); }
  /** Passada procedural: a fase anda com a velocidade REAL, então o pé não patina. */
  animar(dt: number) {
    const c = this.corpo, v = c.partes.get('bacia')!.linvel(), vel = Math.hypot(v.x, v.z), a = Math.min(1, vel / 1.4), corre = Math.min(1, Math.max(0, (vel - 2.2) / 2.5));
    this.fase += dt * (vel * (2.9 - corre * 0.7) + 0.0001); const s = Math.sin(this.fase), k = Math.cos(this.fase), amp = (0.42 + 0.3 * corre) * a, ag = c.agachado, jE = Math.max(0, k) * (0.75 + corre * 0.6) * a + 0.06 + ag * 1.75, jD = Math.max(0, -k) * (0.75 + corre * 0.6) * a + 0.06 + ag * 1.75;
    if (this.pernasLivres) {
    c.pose.set('coxaE', E(s * amp + ag * 1.15)); c.pose.set('coxaD', E(-s * amp + ag * 1.15)); c.pose.set('canelaE', E(-jE)); c.pose.set('canelaD', E(-jD)); c.pose.set('peE', E(-s * amp * 0.5 + jE * 0.55 - ag * 0.4)); c.pose.set('peD', E(s * amp * 0.5 + jD * 0.55 - ag * 0.4)); }
    c.pose.set('ventre', E(-0.02 - corre * 0.05 - ag * 0.2)); c.pose.set('torax', E(-0.02 - corre * 0.06 - ag * 0.2, s * 0.05 * a)); c.pose.set('peito', E(-0.01 - corre * 0.05 - ag * 0.15, s * 0.05 * a)); c.pose.set('cabeca', E(0.05 + corre * 0.16 + ag * 0.5, -s * 0.08 * a));
    if (!this.bracosLivres) return;
    c.pose.set('bracoE', E(-s * amp * 0.7, 0, -0.10)); c.pose.set('bracoD', E(s * amp * 0.7, 0, 0.10)); c.pose.set('antebracoE', E(0.25 + corre)); c.pose.set('antebracoD', E(0.25 + corre)); c.pose.set('maoE', E(0.1)); c.pose.set('maoD', E(0.1));
  }
  desenhar() { this.ossos.forEach((o, i) => { const b = this.corpo.partes.get(PARTES[i].nome)!; o.matrixWorld.compose(TP.copy(b.translation() as THREE.Vector3), TQ.copy(b.rotation() as THREE.Quaternion), UM); }); }   // copie antes: compose() lê _x, que o objeto do Rapier não tem
}
const UM = new THREE.Vector3(1, 1, 1), TP = new THREE.Vector3(), TQ = new THREE.Quaternion();
