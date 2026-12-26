// combate.ts: braços por IK, seis golpes com arco físico e guarda. Testado sobre o nucleo.ts.
// Todas as posições estão no espaço do PEITO: x direita, y cima, -z frente. Ombro direito em (0.21, 0.03, 0).
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Golpe, varrerLamina, dano, grupos, ALVO, G, type Arma, type Direcao, type TipoDano } from './nucleo';
import type { Pessoa } from './pessoa';
import { material, uvMundo } from './visual';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), BAIXO = V(0, -1, 0);
/** Onde o golpe começa (direção do braço armado). Dali a arma gira 2,6 rad passando pela frente. */
const INICIO: Record<Direcao, THREE.Vector3> = { direita: V(.93, .12, .30), esquerda: V(-.92, .10, .10), cima: V(.18, .93, .32), cimaDireita: V(.70, .70, .22), cimaEsquerda: V(-.62, .74, .10), baixo: V(.25, -.25, -.25) };
/** Guarda: posição da mão e para onde a lâmina aponta. A lâmina cruza a linha do golpe. */
const GUARDA: Record<Direcao, [THREE.Vector3, THREE.Vector3]> = { direita: [V(.33, .06, -.42), V(.18, .92, -.34)], esquerda: [V(-.14, .06, -.42), V(-.18, .92, -.34)], cima: [V(.26, .27, -.38), V(-.95, .16, -.26)], cimaDireita: [V(.34, .20, -.38), V(-.55, .74, -.38)], cimaEsquerda: [V(-.08, .20, -.40), V(.55, .74, -.38)], baixo: [V(.18, .06, -.44), V(-.45, -.72, -.52)] };
const REPOUSO: [THREE.Vector3, THREE.Vector3] = [V(.19, .05, -.44), V(-.20, .60, -.77)];

export interface Equipada extends Arma { nome: string; tipo: TipoDano; base: number; impulso: number; }
/** Lâmina com fio, guarda, punho e pomo. O eixo da arma é -Z e a mão segura na origem. */
export function modeloEspada(a: Equipada) {
  const g = new THREE.Group(), L = a.comp * .82, add = (geo: THREE.BufferGeometry, m: THREE.Material, z: number) => { const q = new THREE.Mesh(uvMundo(geo), m); q.position.z = z; q.castShadow = true; g.add(q); }, aco = material('ferro', '#d8dce0'), latao = material('ferro', '#c2a05a');
  const lam = new THREE.CylinderGeometry(.009, .026, L, 4, 1).rotateX(-Math.PI / 2).scale(1, .32, 1); add(lam, aco, -L / 2 - .07); add(new THREE.BoxGeometry(.19, .022, .024), latao, -.065); add(new THREE.CylinderGeometry(.0145, .0165, .15, 7).rotateX(Math.PI / 2), material('madeira', '#8a6a50'), .012); add(new THREE.IcosahedronGeometry(.027, 0), latao, .1);
  return g;
}
export class Lutador {
  modo: 'paz' | 'pronto' | 'armando' | 'ataque' | 'guarda' = 'paz'; dir: Direcao = 'direita'; golpe: Golpe | null = null; arma: Equipada; malha: THREE.Object3D; guardaDesde = 0; folego = 1; p: Pessoa;
  private qMao: THREE.Quaternion | null = null; private mao = V(.24, -.4, 0); private eixo = V(0, -.4, -.9); private antes: { base: THREE.Vector3; ponta: THREE.Vector3 } | null = null; private bateu = false;
  constructor(p: Pessoa, arma: Equipada, malha: THREE.Object3D, cena: THREE.Object3D) { this.p = p; this.arma = arma; this.malha = malha; cena.add(malha); malha.visible = false; }
  sacar() { this.modo = 'pronto'; this.p.bracosLivres = false; this.malha.visible = true; this.p.corpo.firmezaBraco = 2.6; this.p.punho = 1; this.qMao = null; }
  guardar() { this.modo = 'paz'; this.p.bracosLivres = true; this.malha.visible = false; this.p.corpo.firmezaBraco = 1; this.p.punho = 0; this.golpe = null; }
  armar(d: Direcao) { if (this.modo === 'pronto' || this.modo === 'armando') { this.modo = 'armando'; this.dir = d; } }
  soltar() { if (this.modo !== 'armando' || this.folego < .12) { if (this.modo === 'armando') this.modo = 'pronto'; return; } this.modo = 'ataque'; this.bateu = false; this.golpe = new Golpe(this.arma, this.dir === 'baixo' ? 'estocada' : 'arco', this.folego); this.folego -= .06 + this.arma.massa * .05; }
  defender(d: Direcao | null) { if (d === null) { if (this.modo === 'guarda') this.modo = 'pronto'; return; } if (this.modo === 'ataque' || this.modo === 'paz') return; if (this.modo !== 'guarda' || this.dir !== d) this.guardaDesde = 0; this.modo = 'guarda'; this.dir = d; }
  /** Chame ANTES de corpo.passo(dt). */
  passo(dt: number) {
    this.guardaDesde += dt; this.folego = Math.min(1, this.folego + dt * (this.modo === 'guarda' ? .06 : .16)); if (this.modo === 'paz') return;
    let [m, e] = [REPOUSO[0].clone(), REPOUSO[1].clone()], pressa = 10, torso = 0;
    const eixoGiro = (d: Direcao) => new THREE.Vector3().crossVectors(INICIO[d], V(0, -.10, -1)).normalize();
    if (this.modo === 'guarda') { m.copy(GUARDA[this.dir][0]); e.copy(GUARDA[this.dir][1]); pressa = 16; }
    else if (this.modo === 'armando' || this.modo === 'ataque') {
      if (this.dir === 'baixo') { const k = this.golpe ? this.golpe.ang / this.golpe.arco : 0; m = V(.27, -.14, -.12).lerp(V(.10, .10, -.62), k); e = V(-.10 + .06 * k, .16, -1); torso = -.25 + k * .5; }
      else { const a = INICIO[this.dir].clone().normalize(), n = eixoGiro(this.dir), ang = this.golpe?.ang ?? 0, k = ang / 2.6, atraso = this.modo === 'armando' ? -.75 : -.75 + Math.min(1, k * 1.7) * .95;   // a lâmina chega atrasada, como chicote
        const br = a.clone().applyAxisAngle(n, ang); m = V(.08, .04, -.06).addScaledVector(br, .36 + .20 * Math.sin(Math.min(1, k * 1.2) * Math.PI)); e = a.applyAxisAngle(n, ang + atraso); torso = (this.dir === 'direita' || this.dir === 'cimaDireita' ? -1 : this.dir === 'cima' ? -.3 : 1) * (.42 - k * .95); }
      pressa = this.modo === 'ataque' ? 60 : 13;
      if (this.golpe) { this.golpe.passo(dt); if (this.golpe.fase === 'fim') { this.golpe = null; this.modo = 'pronto'; this.antes = null; } }
    }
    const k = 1 - Math.exp(-pressa * dt); this.mao.lerp(m, k); this.eixo.lerp(e.normalize(), k).normalize(); const pose = this.p.corpo.pose;
    pose.set('peito', new THREE.Quaternion().setFromEuler(new THREE.Euler(-.03, torso * .5, 0))); pose.set('torax', new THREE.Quaternion().setFromEuler(new THREE.Euler(-.03, torso * .4, 0)));
    this.ik('D', this.mao, this.eixo); const esq = this.arma.maos === 2 ? this.mao.clone().addScaledVector(this.eixo, -.11) : V(-.19, .03, -.40).add(V(0, .015 * Math.sin(this.guardaDesde * 2), 0)); this.ik('E', esq, this.arma.maos === 2 ? this.eixo : V(.2, .7, -.6));
  }
  /** IK de dois ossos: braço 0,27 m, antebraço 0,235 m; o cotovelo aponta para baixo e para fora. */
  private ik(L: 'D' | 'E', alvo: THREE.Vector3, eixoArma: THREE.Vector3) {
    const s = L === 'D' ? 1 : -1, O = V(s * .21, .03, 0), A = .27, B = .235, d = alvo.clone().sub(O), dist = Math.min(A + B - .005, Math.max(.12, d.length())); d.normalize();
    const polo = V(s * .55, -1, .25), lado = polo.clone().addScaledVector(d, -polo.dot(d)).normalize(), ca = (A * A + dist * dist - B * B) / (2 * A * dist), cot = d.clone().multiplyScalar(A * ca).addScaledVector(lado, A * Math.sqrt(Math.max(0, 1 - ca * ca))), pulso = d.clone().multiplyScalar(dist);
    const base = (dir: THREE.Vector3, ref: THREE.Vector3) => { const y = dir.clone().negate().normalize(), x = new THREE.Vector3().crossVectors(y, ref).normalize(), z = new THREE.Vector3().crossVectors(x, y); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
    const nn = new THREE.Vector3().crossVectors(d, lado).cross(d).negate(), q1 = base(cot, nn), q2 = base(pulso.clone().sub(cot), nn), pose = this.p.corpo.pose;
    pose.set('braco' + L, q1); pose.set('antebraco' + L, q1.clone().invert().multiply(q2));
    // punho: leva a arma até o eixo pedido pelo caminho MAIS CURTO. Reconstruir a base a cada quadro faz a mão rodopiar
    // quando a lâmina alinha com o antebraço, bem no meio do golpe, e a espada passa ao lado do alvo.
    if (L === 'E' && this.arma.maos === 1) { pose.set('maoE', new THREE.Quaternion().setFromEuler(new THREE.Euler(.15, 0, 0))); return; }
    const alvoZ = eixoArma.clone().negate(), ini = () => { const x = new THREE.Vector3().crossVectors(V(0, 1, 0), alvoZ); if (x.lengthSq() < .05) x.set(1, 0, 0); x.normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(alvoZ, x), alvoZ)); };
    if (L === 'D') { if (!this.qMao) this.qMao = ini(); const z = V(0, 0, 1).applyQuaternion(this.qMao); this.qMao.premultiply(new THREE.Quaternion().setFromUnitVectors(z, alvoZ)).normalize(); if (this.modo !== 'ataque') this.qMao.slerp(ini(), .06); }
    pose.set('mao' + L, q2.clone().invert().multiply(this.qMao ?? ini()));
  }
  /** Chame DEPOIS de world.step(): posiciona a arma na mão física e testa o contato real. */
  contato(world: RAPIER.World, meus: Map<number, string>, aoAcertar: (h: { collider: RAPIER.Collider; ponto: THREE.Vector3; dir: THREE.Vector3; vel: number; dano: (zona: string, protecao: number) => number }) => void) {
    const mao = this.p.corpo.partes.get('maoD')!, q = new THREE.Quaternion().copy(mao.rotation() as THREE.Quaternion), o = V(0, -.03, 0).applyQuaternion(q).add(mao.translation() as THREE.Vector3); this.malha.position.copy(o); this.malha.quaternion.copy(q);
    const f = V(0, 0, -1).applyQuaternion(q), agora = { base: o.clone().addScaledVector(f, .08), ponta: o.clone().addScaledVector(f, this.arma.comp * .88) };
    if (this.golpe?.fase === 'ataque' && this.antes && !this.bateu) {
      const h = varrerLamina(world, this.antes, agora, grupos(0xffff, ALVO), c => meus.has(c.handle));
      if (h) { this.bateu = true; const vel = this.golpe.velPonta() * (.55 + .45 * h.naLamina), g = this.golpe; aoAcertar({ ...h, vel, dano: (z, pr) => dano(this.arma.base, this.arma.tipo, vel, z, pr, 1) }); g.impacto(.8); }
    }
    this.antes = agora;
  }
}

/** Chute (tecla F). Joelho sobe, perna estica, o PÉ FÍSICO tem de tocar. Empurra o alvo e devolve parte do empurrão em quem chutou.
 *  Efeito na CHANCE de cair (medido com pancadas de 90 a 250 N·s): 42% parado, cerca de 30% enquanto chuta, cerca de 55% levando o chute.
 *  Por isso os fatores são 0,90 e 1,12, e não 0,7 e 1,3. Chutar o ar desequilibra. */
export const CHUTE_NO_ALVO = 1.12;
export class Chute {
  t = -1; espera = 0; private bateu = false; private ant: { base: THREE.Vector3; ponta: THREE.Vector3 } | null = null; private alt = 0; p: Pessoa;
  constructor(p: Pessoa) { this.p = p; }
  get ativo() { return this.t >= 0; }
  /** mira: inclinação da câmera em rad. Olhar para baixo chuta a canela, reto chuta a barriga. */
  iniciar(mira = 0) { const c = this.p.corpo; if (this.ativo || this.espera > 0 || (c.estado !== 'em_pe' && c.estado !== 'cambaleando')) return false; this.t = 0; this.bateu = false; this.ant = null; this.alt = Math.max(-.75, Math.min(.35, mira)); c.fatorQueda = .90; this.p.pernasLivres = false; return true; }
  passo(dt: number) {
    this.espera -= dt; if (!this.ativo) return; this.t += dt; const c = this.p.corpo, E = (x: number, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)), s = (a: number, b: number) => { const k = Math.max(0, Math.min(1, (this.t - a) / (b - a))); return k * k * (3 - 2 * k); };
    const sobe = s(0, .15) * (1 - s(.40, .66)), estica = s(.15, .25) * (1 - s(.33, .46)), quadril = 1.60 + this.alt * .95;       // preparo 0,15 s, extensão 0,10 s, volta 0,33 s
    c.pose.set('coxaD', E(quadril * sobe - .10 * (1 - estica) * sobe)); c.pose.set('canelaD', E(-1.75 * sobe * (1 - estica) - .05)); c.pose.set('peD', E(.45 * estica)); c.pose.set('coxaE', E(-.10 * sobe)); c.pose.set('canelaE', E(-.22 * sobe)); c.pose.set('peE', E(.2 * sobe));
    c.pose.set('bacia', E(.16 * sobe + .06 * estica)); c.pose.set('ventre', E(.10 * sobe)); if (this.p.bracosLivres) { c.pose.set('bracoE', E(.55 * sobe, 0, -.55 * sobe)); c.pose.set('bracoD', E(-.55 * sobe, 0, .45 * sobe)); }
    if (this.t > .10 && this.t < .27) c.velDesejada.add(V(-Math.sin(c.yaw), 0, -Math.cos(c.yaw)).multiplyScalar(2.2));   // o quadril entra junto
    if (this.t > .68) { if (!this.bateu) c.tropecar(16); this.t = -1; this.espera = .45; c.fatorQueda = 1; this.p.pernasLivres = true; c.pose.set('bacia', E(0)); }
  }
  /** Chame DEPOIS de world.step(). aoAcertar recebe a parte atingida e já pode chamar alvo.bater(parte, dir, impulso, ponto, CHUTE_NO_ALVO). */
  contato(world: RAPIER.World, dt: number, aoAcertar: (h: { collider: RAPIER.Collider; mundo: boolean; ponto: THREE.Vector3; dir: THREE.Vector3; vel: number; impulso: number }) => void) {
    if (!this.ativo) return; const c = this.p.corpo, k = c.partes.get('canelaD')!, f = c.partes.get('peD')!, base = V(0, .12, 0).applyQuaternion(new THREE.Quaternion().copy(k.rotation() as THREE.Quaternion)).add(k.translation() as THREE.Vector3), ponta = V(0, -.03, -.12).applyQuaternion(new THREE.Quaternion().copy(f.rotation() as THREE.Quaternion)).add(f.translation() as THREE.Vector3), agora = { base, ponta };
    if (this.ant && !this.bateu && this.t > .13 && this.t < .36) { const h = varrerLamina(world, this.ant, agora, grupos(0xffff, ALVO | G.MUNDO), q => c.colisores.has(q.handle));
      if (h && h.ponto.y > .12) { this.bateu = true; const vel = Math.min(11, ponta.distanceTo(this.ant.ponta) / dt), dir = V(-Math.sin(c.yaw), .12, -Math.cos(c.yaw)).normalize(), impulso = 64 * Math.max(.45, Math.min(1.25, vel / 7)), mundo = (h.collider.collisionGroups() >>> 16 & G.MUNDO) !== 0;
        c.bater('bacia', dir.clone().negate(), impulso * (mundo ? .45 : .28), h.ponto); aoAcertar({ collider: h.collider, mundo, ponto: h.ponto, dir, vel, impulso }); } }
    this.ant = agora;
  }
}
