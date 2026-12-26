// nucleo.ts: partes do Trinta Corvins que JÁ FORAM TESTADAS (three 0.186.1 + rapier3d-compat 0.21).
// Regra para a IA: importe e use. Não reescreva estas funções; ajuste só as constantes marcadas com AJUSTE.
// Unidades: metros, quilos, segundos. Y para cima. Personagem olha para -Z com yaw = 0.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

// ───────────────────────── 1. SEIS DIREÇÕES ─────────────────────────
export type Direcao = 'cima' | 'cimaDireita' | 'direita' | 'baixo' | 'esquerda' | 'cimaEsquerda';
const CENTRO: Record<Direcao, number> = {
  direita: 0, cimaDireita: 45, cima: 90, cimaEsquerda: 135, esquerda: 180, baixo: 270,
};
const difAng = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

/** dx/dy = arrasto acumulado do mouse desde o clique (movementX/Y; Y cresce para baixo).
 *  Zona morta de 24 px e histerese de 8° para a direção não tremer na fronteira entre setores. */
export function direcaoDoMouse(dx: number, dy: number, atual: Direcao | null = null): Direcao | null {
  if (Math.hypot(dx, dy) < 24) return atual;
  const ang = (Math.atan2(-dy, dx) * 180 / Math.PI + 360) % 360;
  let melhor: Direcao = 'cima', menor = 999;
  for (const d of Object.keys(CENTRO) as Direcao[]) {
    const dist = difAng(ang, CENTRO[d]) - (d === atual ? 8 : 0);
    if (dist < menor) { menor = dist; melhor = d; }
  }
  return melhor;
}
/** Golpe da direita do atacante chega pela esquerda de quem defende. Sempre espelhe antes de comparar. */
export function espelhar(d: Direcao): Direcao {
  return ({ direita: 'esquerda', esquerda: 'direita', cimaDireita: 'cimaEsquerda',
    cimaEsquerda: 'cimaDireita', cima: 'cima', baixo: 'baixo' } as const)[d];
}
export type Defesa = 'aparo' | 'bloqueio' | 'aberto';
/** guardaHa = segundos desde que a guarda entrou nesta direção. Aparo = guarda certa há no máximo 0,18 s. */
export function resolverDefesa(golpe: Direcao, guarda: Direcao | null, guardaHa: number): Defesa {
  if (guarda === null || guarda !== espelhar(golpe)) return 'aberto';
  return guardaHa <= 0.18 ? 'aparo' : 'bloqueio';
}

// ───────────────────────── 2. GOLPE COM PESO ─────────────────────────
export interface Arma { massa: number; comp: number; cg: number; maos: 1 | 2; }
/** Inércia de braço + arma em torno do ombro. É daqui que sai a sensação de peso. */
export function inercia(a: Arma): number {
  const braco = a.maos === 2 ? 0.75 : 0.38, alcanceMao = a.maos === 2 ? 0.50 : 0.60;
  return braco + a.massa * (alcanceMao + a.cg) ** 2 + a.massa * a.comp ** 2 / 14;
}
/** Velocidade do golpe integrada quadro a quadro: arma pesada demora a sair e demora a parar.
 *  modo 'arco': ang em radianos, vel em rad/s. modo 'estocada' (direção baixo): ang em metros, vel em m/s. */
export class Golpe {
  ang = 0; vel = 0; fase: 'ataque' | 'recolhe' | 'fim' = 'ataque'; t = 0;
  readonly I: number; readonly torque: number; readonly arma: Arma; readonly arco: number; readonly modo: 'arco' | 'estocada';
  constructor(arma: Arma, modo: 'arco' | 'estocada' = 'arco', folego = 1) {
    const dois = arma.maos === 2, f = 0.55 + 0.45 * folego;
    this.arma = arma; this.modo = modo; this.arco = modo === 'arco' ? 2.6 : 0.7;
    this.I = modo === 'arco' ? inercia(arma) : (dois ? 6.5 : 3.8) + arma.massa;
    this.torque = (modo === 'arco' ? (dois ? 95 : 48) : (dois ? 420 : 260)) * f;   // AJUSTE: N·m no arco, N na estocada
  }
  passo(dt: number) {
    this.t += dt;
    if (this.fase === 'ataque') {
      const p = this.ang / this.arco;
      const curva = p < 0.75 ? 1 : 0.25;                    // o músculo solta no fim do arco
      this.vel += (this.torque * curva / this.I - 0.4 * this.vel) * dt;
      this.ang += this.vel * dt;
      if (this.ang >= this.arco) this.fase = 'recolhe';
    } else if (this.fase === 'recolhe') {
      this.vel -= (this.torque * 0.9 / this.I) * dt;        // frear custa quase o mesmo que acelerar
      if (this.vel <= 0) { this.vel = 0; this.fase = 'fim'; }
      this.ang += this.vel * dt;
    }
  }
  velPonta() { return this.modo === 'estocada' ? this.vel : this.vel * ((this.arma.maos === 2 ? 0.5 : 0.6) + this.arma.comp * 0.85); }
  energia() { return 0.5 * this.I * this.vel ** 2; }
  /** Chame no impacto: a arma perde velocidade de verdade. fracao 0,85 = ficou presa; 0,4 = resvalou. */
  impacto(fracao: number) { this.vel *= 1 - fracao; this.fase = 'recolhe'; }
}

/** Só acerta se a lâmina TOCAR: repete a pose da arma a cada 4 cm entre o quadro anterior e o atual e lança
 *  um raio da base à ponta em cada pose. Sem isso a ponta anda uns 30 cm por quadro e atravessa um braço (9 cm)
 *  sem registrar. Serve para corte e para estocada. */
export function varrerLamina(
  world: RAPIER.World,
  antes: { base: THREE.Vector3; ponta: THREE.Vector3 }, agora: { base: THREE.Vector3; ponta: THREE.Vector3 },
  grupos: number, ignorar: (c: RAPIER.Collider) => boolean,
) {
  const passos = Math.max(1, Math.ceil(Math.max(antes.ponta.distanceTo(agora.ponta), antes.base.distanceTo(agora.base)) / 0.04));
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 1; i <= passos; i++) {
    a.lerpVectors(antes.base, agora.base, i / passos); b.lerpVectors(antes.ponta, agora.ponta, i / passos);
    d.subVectors(b, a); const comp = d.length(); d.divideScalar(comp);
    const hit = world.castRay(new RAPIER.Ray(a, d), comp, true, undefined, grupos, undefined, undefined, c => !ignorar(c));
    if (hit) return {
      collider: hit.collider, naLamina: hit.timeOfImpact / comp,          // 0 = guarda, 1 = ponta
      ponto: a.clone().addScaledVector(d, hit.timeOfImpact),
      dir: agora.ponta.clone().sub(antes.ponta).normalize(),               // sentido do golpe, para o impulso
    };
  }
  return null;
}
export type TipoDano = 'corte' | 'perfuracao' | 'contusao';
export const ZONA: Record<string, number> = {
  cabeca: 2.2, peito: 1.0, torax: 1.0, ventre: 1.1, bacia: 0.9, bracoE: 0.6, bracoD: 0.6, antebracoE: 0.5, antebracoD: 0.5,
  maoE: 0.4, maoD: 0.4, coxaE: 0.7, coxaD: 0.7, canelaE: 0.5, canelaD: 0.5, peE: 0.35, peD: 0.35,
};
const V_REF: Record<TipoDano, number> = { corte: 14, contusao: 9, perfuracao: 6 };
/** Dano pela velocidade real no ponto do toque (vel × raio). protecao vai de 0 a 0,95 por tipo de dano. */
export function dano(base: number, tipo: TipoDano, velNoPonto: number, zona: string, protecao: number, condicao01: number) {
  const v = Math.min(1.4, Math.max(0, (velNoPonto - 1.5) / V_REF[tipo]));   // toque lento quase não machuca
  return base * v ** 1.3 * (ZONA[zona] ?? 1) * (1 - protecao) * (0.6 + 0.4 * condicao01);
}

// ───────────────────────── 3. RAGDOLL ATIVO ─────────────────────────
interface Parte { nome: string; pai: string | null; c: [number, number, number]; junta?: [number, number, number];
  forma: ['caixa', number, number, number] | ['capsula', number, number] | ['bola', number]; massa: number; freq: number; perna?: boolean; }
/** Corpo de 1,75 m e 77 kg com 17 segmentos, o mesmo número que o boneco do HUD do Standard Procedures mostra.
 *  Pose de descanso: em pé, braços ao lado do corpo. */
const lado = (s: 1 | -1, L: 'D' | 'E'): Parte[] => [
  { nome: 'braco' + L, pai: 'peito', c: [s * 0.24, 1.29, 0], junta: [s * 0.21, 1.42, 0], forma: ['capsula', 0.09, 0.05], massa: 2.2, freq: 6 },
  { nome: 'antebraco' + L, pai: 'braco' + L, c: [s * 0.24, 1.035, 0], junta: [s * 0.24, 1.15, 0], forma: ['capsula', 0.075, 0.04], massa: 1.3, freq: 6 },
  { nome: 'mao' + L, pai: 'antebraco' + L, c: [s * 0.24, 0.86, 0], junta: [s * 0.24, 0.915, 0], forma: ['caixa', 0.03, 0.05, 0.045], massa: 0.6, freq: 7 },
  { nome: 'coxa' + L, pai: 'bacia', c: [s * 0.10, 0.69, 0], junta: [s * 0.10, 0.88, 0], forma: ['capsula', 0.13, 0.075], massa: 8.5, freq: 7, perna: true },
  { nome: 'canela' + L, pai: 'coxa' + L, c: [s * 0.10, 0.29, 0], junta: [s * 0.10, 0.48, 0], forma: ['capsula', 0.13, 0.055], massa: 3.5, freq: 7, perna: true },
  { nome: 'pe' + L, pai: 'canela' + L, c: [s * 0.10, 0.045, -0.045], junta: [s * 0.10, 0.09, 0], forma: ['caixa', 0.045, 0.04, 0.125], massa: 1.0, freq: 7, perna: true },
];
export const PARTES: Parte[] = [
  { nome: 'bacia', pai: null, c: [0, 0.97, 0], forma: ['caixa', 0.16, 0.08, 0.10], massa: 12, freq: 0 },
  { nome: 'ventre', pai: 'bacia', c: [0, 1.11, 0], junta: [0, 1.04, 0], forma: ['caixa', 0.15, 0.07, 0.10], massa: 8, freq: 7 },
  { nome: 'torax', pai: 'ventre', c: [0, 1.25, 0], junta: [0, 1.18, 0], forma: ['caixa', 0.165, 0.075, 0.105], massa: 9, freq: 7 },
  { nome: 'peito', pai: 'torax', c: [0, 1.39, 0], junta: [0, 1.32, 0], forma: ['caixa', 0.18, 0.08, 0.11], massa: 9.5, freq: 7 },
  { nome: 'cabeca', pai: 'peito', c: [0, 1.64, -0.01], junta: [0, 1.50, 0], forma: ['bola', 0.115], massa: 5, freq: 7 },
  ...lado(-1, 'E'), ...lado(1, 'D'),
];
/** Grupos de colisão (16 bits de quem é << 16 | 16 bits de com quem colide). */
export const G = { MUNDO: 0x0001, CORPO: 0x0002, PERNA: 0x0004, ARMA: 0x0008 };   // PERNA = pernas e braços
export const ALVO = G.CORPO | G.PERNA;                 // o que a lâmina pode acertar
export const grupos = (quem: number, com: number) => ((quem << 16) | com) >>> 0;
export type Estado = 'em_pe' | 'cambaleando' | 'caido' | 'levantando';

export class Corpo {
  partes = new Map<string, RAPIER.RigidBody>(); colisores = new Map<number, string>();
  pose = new Map<string, THREE.Quaternion>();          // rotação local desejada: escreva aqui a animação procedural
  estado: Estado = 'em_pe'; equilibrio = 100; tEstado = 0;
  velDesejada = new THREE.Vector3(); yaw = 0; agachado = 0;
  forcaPernas = 1;                                     // cai com ferimento
  fatorQueda = 1;                                      // quanto do desequilíbrio recebido conta: 0,90 enquanto chuta
  firmezaBraco = 1;                                    // 1,8 em combate: o braço persegue a pose com mais força
  massa = 0; readonly world: RAPIER.World; private musculo = 1; private antes = new Map<string, THREE.Quaternion>(); private ondeAntes = new Map<string, THREE.Vector3>(); private altura = 0.97;
  constructor(world: RAPIER.World, pos: THREE.Vector3) {
    this.world = world;
    for (const p of PARTES) {
      const corpo = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(pos.x + p.c[0], pos.y + p.c[1], pos.z + p.c[2])
        .setLinearDamping(0.05).setAngularDamping(0.6).setCanSleep(false));
      const f = p.forma;
      const desc = f[0] === 'caixa' ? RAPIER.ColliderDesc.cuboid(f[1], f[2], f[3])
        : f[0] === 'bola' ? RAPIER.ColliderDesc.ball(f[1]) : RAPIER.ColliderDesc.capsule(f[1], f[2]);
      const col = world.createCollider(desc.setMass(p.massa).setFriction(0.7).setRestitution(0), corpo);
      this.partes.set(p.nome, corpo); this.colisores.set(col.handle, p.nome); this.massa += p.massa;
      this.pose.set(p.nome, new THREE.Quaternion());
      if (p.pai && p.junta) {
        const pai = PARTES.find(q => q.nome === p.pai)!;
        const a1 = { x: p.junta[0] - pai.c[0], y: p.junta[1] - pai.c[1], z: p.junta[2] - pai.c[2] };
        const a2 = { x: p.junta[0] - p.c[0], y: p.junta[1] - p.c[1], z: p.junta[2] - p.c[2] };
        const j = world.createImpulseJoint(RAPIER.JointData.spherical(a1, a2), this.partes.get(p.pai)!, corpo, true);
        j.setContactsEnabled(false);
      }
    }
    this.atualizarGrupos();
  }
  /** Em pé: tronco e cabeça colidem com o mundo e com os outros; pernas e braços só com armas (quem sustenta é a mola
   *  da bacia). Caído: tudo colide. Desligar os braços ao levantar evita que fiquem presos embaixo do corpo. */
  private atualizarGrupos() {
    const caido = this.estado === 'caido';
    for (const p of PARTES) {
      const membro = p.perna || /^(braco|ante|mao)/.test(p.nome);
      const com = caido ? G.MUNDO | G.ARMA : membro ? G.ARMA : G.MUNDO | G.ARMA | (p.nome === 'peito' ? G.CORPO : 0);   // só o peito esbarra em outros: vértebra com vértebra trava o corpo dobrado
      this.partes.get(p.nome)!.collider(0).setCollisionGroups(grupos(membro ? G.PERNA : G.CORPO, com));
    }
  }
  private mudar(e: Estado) { this.estado = e; this.tEstado = 0; this.atualizarGrupos(); }

  /** Pancada no ponto do toque. impulso em N·s: soco 25, espada 45, maça 90, alabarda 150 (AJUSTE). */
  bater(parte: string, dir: THREE.Vector3, impulso: number, ponto: THREE.Vector3, desequilibra = 1) {
    // a parte atingida leva no máximo 9 m/s; o resto vai para o tronco. Sem o teto, a cabeça (5 kg) sairia a 30 m/s
    const P = PARTES.find(p => p.nome === parte)!, local = Math.min(impulso, P.massa * 9), resto = impulso - local;
    this.partes.get(parte)!.applyImpulseAtPoint(dir.clone().multiplyScalar(local), ponto, true);
    for (const n of ['peito', 'torax', 'bacia']) this.partes.get(n)!.applyImpulse(dir.clone().multiplyScalar(resto / 3), true);
    const perna = P.perna ? 1.5 : parte === 'cabeca' ? 1.4 : 1;
    const sorte = 0.8 + Math.random() * 0.4;                         // ±20%: ninguém sabe exatamente qual pancada derruba
    this.equilibrio -= impulso * 0.55 * perna * desequilibra * this.fatorQueda * sorte;
    this.musculo = Math.max(0.15, this.musculo - impulso / 190);   // a pancada solta os músculos por um instante: é o tranco que se vê
    if (this.equilibrio <= 0) this.cair(); else if (this.equilibrio < 45 && this.estado === 'em_pe') this.mudar('cambaleando');
  }
  /** Perde equilíbrio sem levar pancada (chute no vazio, escorregão). */
  tropecar(q: number) { this.equilibrio -= q * this.fatorQueda; if (this.equilibrio <= 0) this.cair(); else if (this.equilibrio < 45 && this.estado === 'em_pe') this.mudar('cambaleando'); }
  cair() { if (this.estado !== 'caido') { this.equilibrio = 0; this.mudar('caido'); } }
  /** Leva o corpo inteiro para outro ponto (porta, viagem, carregar jogo). Zera a memória da pose, senão ele chega voando. */
  teleportar(x: number, z: number, y = 0) { const b = this.partes.get('bacia')!.translation(), dx = x - b.x, dy = y + 0.97 - b.y, dz = z - b.z; for (const p of this.partes.values()) { const t = p.translation(); p.setTranslation({ x: t.x + dx, y: t.y + dy, z: t.z + dz }, true); p.setLinvel({ x: 0, y: 0, z: 0 }, true); p.setAngvel({ x: 0, y: 0, z: 0 }, true); } this.antes.clear(); this.ondeAntes.clear(); }
  /** O jogador pede para levantar. Só funciona depois de 0,9 s no chão. */
  levantar() { if (this.estado === 'caido' && this.tEstado > 0.9) this.mudar('levantando'); }

  passo(dt: number) {
    this.tEstado += dt;
    const bacia = this.partes.get('bacia')!, pos = bacia.translation(), v = bacia.linvel();
    const q = quat(bacia.rotation()), cima = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    if (this.estado === 'em_pe' || this.estado === 'cambaleando') {
      this.equilibrio = Math.min(100, this.equilibrio + 24 * dt * this.forcaPernas);
      if (this.estado === 'cambaleando' && this.equilibrio > 65) this.mudar('em_pe');
      if (cima.y < 0.45) this.cair();                       // passou de ~63° de inclinação
    }
    if (this.estado === 'levantando' && this.tEstado > 1.3 && (cima.y > 0.85 || this.tEstado > 3)) { this.equilibrio = 60; this.mudar('em_pe'); }
    // força muscular: 1 em pé, mole no chão, rampa suave para levantar
    const alvo = this.estado === 'caido' ? 0.04 : this.estado === 'levantando' ? suave(this.tEstado / 1.3)
      : this.estado === 'cambaleando' ? 0.55 : 1;
    this.musculo += (alvo - this.musculo) * Math.min(1, dt * (alvo < this.musculo ? 14 : 5));
    const m = this.musculo;

    // sustentação: raio para baixo + mola crítica na bacia
    if (this.estado !== 'caido') {
      const raio = new RAPIER.Ray(pos, { x: 0, y: -1, z: 0 });
      const hit = this.world.castRay(raio, 1.5, true, undefined, grupos(G.MUNDO, G.MUNDO));
      const alvoAlt = 0.97 - 0.36 * this.agachado;
      this.altura = this.estado === 'levantando' ? 0.25 + (alvoAlt - 0.25) * suave(this.tEstado / 1.1) : alvoAlt;
      if (hit && hit.timeOfImpact < this.altura + 0.30) {
        const w = 2 * Math.PI * 2.6, erro = this.altura - hit.timeOfImpact;
        const a = Math.max(0, Math.min(60, 9.81 + w * w * erro - 2 * w * v.y)) * (this.estado === 'levantando' ? 1 : Math.max(0.6, m));
        // parede à frente: desliza em vez de empurrar (sem isso as pernas entram no muro e o corpo tomba)
        const quer = this.velDesejada.clone(), rap = quer.length();
        if (rap > 0.1) for (const g of [0, 0.7, -0.7]) for (const alt of [0, 0.42]) {
          const d = quer.clone().setLength(1).applyAxisAngle(new THREE.Vector3(0, 1, 0), g); if (!isFinite(d.x)) continue;
          const h = this.world.castRayAndGetNormal(new RAPIER.Ray({ x: pos.x, y: pos.y + alt, z: pos.z }, d), 0.42, true, undefined, grupos(G.MUNDO, G.MUNDO));
          if (h) { const n = new THREE.Vector3(h.normal.x, 0, h.normal.z).normalize(), k = quer.dot(n); if (k < 0) quer.addScaledVector(n, -k); }
        }
        if (rap > 4 && quer.length() < rap * 0.35) { this.equilibrio -= 160 * dt; if (this.equilibrio < 15) this.cair(); }   // correu de cara na parede
        // tração: acelera até a velocidade desejada, com teto (não desliza, não teleporta)
        const ax = (quer.x - v.x) * 9, az = (quer.z - v.z) * 9, n = Math.hypot(ax, az), teto = 16 * m;
        const k = n > teto ? teto / n : 1;
        for (const p of PARTES)   // distribua por TODAS as partes: aplicada só na bacia, o tronco fica para trás e o corpo cai sozinho
          this.partes.get(p.nome)!.applyImpulse({ x: ax * k * p.massa * dt, y: a * p.massa * dt, z: az * k * p.massa * dt }, true);
      }
      // ficar em pé: torque na bacia até a orientação desejada
      const qAlvo = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw).multiply(this.pose.get('bacia')!);
      puxar(bacia, qAlvo, 0.11, Math.max(m, this.estado === 'levantando' ? 0.5 : 0));
    }
    // músculos. Caído: cada parte puxa o pai de volta (ação e reação). Em pé: o chão paga a conta, então não há reação,
    // e cada parte persegue a pose IDEAL no mundo em vez da pose do pai: o erro não se soma do ombro até a ponta da espada.
    const caido = this.estado === 'caido', ideal = new Map<string, THREE.Quaternion>(), onde = new Map<string, THREE.Vector3>([['bacia', new THREE.Vector3(pos.x, pos.y, pos.z)]]);
    ideal.set('bacia', new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw).multiply(this.pose.get('bacia')!));
    for (const p of PARTES) if (p.pai) {
      const pai = this.partes.get(p.pai)!, filho = this.partes.get(p.nome)!, pose = this.pose.get(p.nome)!;
      ideal.set(p.nome, ideal.get(p.pai)!.clone().multiply(pose));
      const PP = PARTES.find(k => k.nome === p.pai)!, J = p.junta!;   // cinemática direta: onde o centro desta parte deveria estar
      onde.set(p.nome, onde.get(p.pai)!.clone().add(new THREE.Vector3(J[0] - PP.c[0], J[1] - PP.c[1], J[2] - PP.c[2]).applyQuaternion(ideal.get(p.pai)!)).sub(new THREE.Vector3(J[0] - p.c[0], J[1] - p.c[1], J[2] - p.c[2]).applyQuaternion(ideal.get(p.nome)!)));
      const alvo = caido ? quat(pai.rotation()).multiply(pose) : ideal.get(p.nome)!;
      const f = /^(braco|ante|mao)/.test(p.nome) ? this.firmezaBraco : 1;
      if (caido) torquePD(filho, pai, alvo, p.freq, dt, m);
      else {
        const tau = 0.6 / (p.freq * f), O = onde.get(p.nome)!, A = this.ondeAntes.get(p.nome) ?? O; puxar(filho, alvo, tau, m, this.antes.get(p.nome), dt);
        // e leva o centro junto. Só girar não basta: a junta devolve metade do giro e o braço nunca alcança a pose do golpe
        const t = filho.translation(), l = filho.linvel(), g = Math.min(1, 0.7 * m), dx = (O.x - A.x) / dt, dy = (O.y - A.y) / dt, dz = (O.z - A.z) / dt, lim = (q: number) => Math.max(-22, Math.min(22, q));
        filho.setLinvel({ x: l.x + (lim((O.x - t.x) / tau + dx) - l.x) * g, y: l.y + (lim((O.y - t.y) / tau + dy) - l.y) * g, z: l.z + (lim((O.z - t.z) / tau + dz) - l.z) * g }, true);
      }
      this.ondeAntes.set(p.nome, onde.get(p.nome)!);
      this.antes.set(p.nome, alvo.clone());
    }
  }
}
const quat = (r: { x: number; y: number; z: number; w: number }) => new THREE.Quaternion(r.x, r.y, r.z, r.w);
const suave = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** Músculo em pé: leva a parte até a pose em `tau` segundos mexendo na velocidade angular. É sempre estável: torque com ganho
 *  alto faz a perna tremer e cruzar, porque a coxa carrega canela e pé que a mola não conhece. */
function puxar(b: RAPIER.RigidBody, alvo: THREE.Quaternion, tau: number, forca: number, antes?: THREE.Quaternion, dt = 1 / 60) {
  const e = alvo.clone().multiply(quat(b.rotation()).invert()); if (e.w < 0) e.set(-e.x, -e.y, -e.z, -e.w);
  const s = Math.sqrt(Math.max(1e-9, 1 - e.w * e.w)), k = 2 * Math.acos(Math.min(1, e.w)) / s / tau, w = b.angvel(), f = Math.min(1, 0.75 * forca);
  // soma a velocidade com que a própria pose está girando: sem isso o braço chega 0,1 s atrasado e a espada passa por baixo do alvo
  let vx = 0, vy = 0, vz = 0; if (antes) { const d = alvo.clone().multiply(antes.clone().invert()); if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w); const g = 2 * Math.acos(Math.min(1, d.w)), q = Math.min(28, g / dt) / Math.sqrt(Math.max(1e-9, 1 - d.w * d.w)); vx = d.x * q; vy = d.y * q; vz = d.z * q; }
  b.setAngvel({ x: w.x + (e.x * k + vx - w.x) * f, y: w.y + (e.y * k + vy - w.y) * f, z: w.z + (e.z * k + vz - w.z) * f }, true);
}
/** Mola angular implícita: estável em 60 Hz, sem depender de motor de junta (que muda entre versões do Rapier). */
function torquePD(filho: RAPIER.RigidBody, pai: RAPIER.RigidBody | null, alvo: THREE.Quaternion, freq: number, dt: number, ganho: number) {
  const e = alvo.clone().multiply(quat(filho.rotation()).invert()); if (e.w < 0) e.set(-e.x, -e.y, -e.z, -e.w);
  const s = Math.sqrt(Math.max(0, 1 - e.w * e.w)), ang = 2 * Math.acos(Math.min(1, e.w));
  const eixo = s < 1e-4 ? new THREE.Vector3() : new THREE.Vector3(e.x / s, e.y / s, e.z / s).multiplyScalar(ang);
  const wf = filho.angvel(), wp = pai ? pai.angvel() : { x: 0, y: 0, z: 0 };
  const w = 2 * Math.PI * freq, k = w * w, d = 2 * w, g = 1 / (1 + dt * d + dt * dt * k);
  const ax = g * (k * eixo.x - d * (wf.x - wp.x)), ay = g * (k * eixo.y - d * (wf.y - wp.y)), az = g * (k * eixo.z - d * (wf.z - wp.z));
  const I = filho.effectiveAngularInertia(), h = dt * ganho;
  const t = { x: (I.m11 * ax + I.m12 * ay + I.m13 * az) * h, y: (I.m12 * ax + I.m22 * ay + I.m23 * az) * h, z: (I.m13 * ax + I.m23 * ay + I.m33 * az) * h };
  filho.applyTorqueImpulse(t, true); if (pai) pai.applyTorqueImpulse({ x: -t.x, y: -t.y, z: -t.z }, true);
}

// ───────────────────────── 4. GAZUA (fechaduras) ─────────────────────────
export const FECHADURA = {   // tolerância e faixa em graus; quebra = segundos forçando errado
  simples: { tol: 14, faixa: 55, quebra: 1.6 }, boa: { tol: 10, faixa: 45, quebra: 1.2 },
  forte: { tol: 6.5, faixa: 36, quebra: 0.9 }, mestra: { tol: 4, faixa: 28, quebra: 0.65 }, real: { tol: 2.5, faixa: 20, quebra: 0.45 },
};
export class Gazua {
  giro = 0; desgaste = 0; readonly alvo: number; readonly n: { tol: number; faixa: number; quebra: number }; readonly habilidade: number;
  constructor(nivel: keyof typeof FECHADURA, sorteio01: number, habilidade = 0) { this.habilidade = habilidade; this.n = FECHADURA[nivel]; this.alvo = -80 + 160 * sorteio01; }
  giroMax(angulo: number) {
    const tol = this.n.tol * (1 + this.habilidade * 0.6), dist = Math.abs(angulo - this.alvo);
    return dist <= tol ? 1 : Math.max(0.04, 1 - (dist - tol) / this.n.faixa);
  }
  /** angulo da gazua (-90 a 90), girando = tecla de tensão. Retorna o que aconteceu neste quadro. */
  passo(dt: number, angulo: number, girando: boolean): 'nada' | 'abriu' | 'quebrou' | 'travado' {
    if (!girando) { this.giro = Math.max(0, this.giro - dt * 2.2); return 'nada'; }
    const max = this.giroMax(angulo); this.giro = Math.min(max, this.giro + dt * 1.1);
    if (this.giro >= 1) return 'abriu';
    if (this.giro < max) return 'nada';
    this.desgaste += dt / this.n.quebra;                    // o desgaste fica na gazua: soltar não cura
    if (this.desgaste >= 1) { this.desgaste = 0; this.giro = 0; return 'quebrou'; }
    return 'travado';                                       // tremer a gazua e tocar o rangido
  }
}

// ───────────────────────── 5. FURTIVIDADE ─────────────────────────
export type Classe = 'LEVE' | 'MEDIA' | 'PESADA';
export const RUIDO = {   // raio em metros
  passo: { parado: 0, agachado: 2, andando: 5, correndo: 11 } as Record<string, number>,
  classe: { LEVE: 0.7, MEDIA: 1.0, PESADA: 1.6 } as Record<Classe, number>,
  piso: { palha: 0.5, terra: 0.8, pedra: 1.0, madeira: 1.25, cascalho: 1.4 } as Record<string, number>,
};
export const raioDeRuido = (mov: string, classe: Classe, piso: string, paredes = 0) =>
  RUIDO.passo[mov] * RUIDO.classe[classe] * RUIDO.piso[piso] * 0.5 ** paredes;
/** Pontos de suspeita por segundo (0 a 100 = descoberto). luz01: 1 = sol, 0,35 = tocha a 4 m, 0,05 = beco à noite. */
export function taxaDeVisao(dist: number, anguloGraus: number, luz01: number, mov: string, agachado: boolean, temLinha: boolean) {
  const alcance = 6 + 22 * luz01; if (!temLinha || dist > alcance) return 0;
  const fDist = (1 - dist / alcance) ** 1.2, a = Math.abs(anguloGraus);
  const fAng = a < 30 ? 1 : a < 60 ? 0.45 : a < 95 ? 0.12 : 0;
  const fMov = mov === 'correndo' ? 1.5 : mov === 'parado' ? 0.6 : 1;
  return 150 * fDist * fAng * (0.25 + 0.75 * luz01) * fMov * (agachado ? 0.55 : 1);
}
