// main.ts: base que já roda. Andar, correr, agachar, cair, levantar, sacar a espada, golpear e defender em 6 direções. A IA expande daqui.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import D from './dados.json';
import { criarTela } from './visual';
import { montarCidade, luzesPerto, caminho } from './mundo';
import { Pessoa, type Visual } from './pessoa';
import { criarHud } from './hud';
import { Lutador, Chute, CHUTE_NO_ALVO, modeloEspada, type Equipada } from './combate';
import { direcaoDoMouse, espelhar, type Direcao } from './nucleo';

async function iniciar() {
  await RAPIER.init();
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(75, 1, 0.05, 420), tela = criarTela(document.querySelector('canvas')!, cena, cam);
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); world.timestep = 1 / 60; world.numSolverIterations = 8;
  const { tochas } = montarCidade(D, cena, world), tochasPerto = luzesPerto(cena, tochas);
  const ceu = new THREE.HemisphereLight('#c9d2dc', '#5a4632', 2), sol = new THREE.DirectionalLight('#ffd9a0', 3.2); cena.add(ceu, sol, sol.target); cena.fog = new THREE.FogExp2('#b9a88c', 0.0095);
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 160 }); sol.shadow.bias = -0.00015; sol.shadow.normalBias = 0.03;   // em 160 m de alcance, 0,0006 são 10 cm: a sombra descolava do pé
  const L = Object.fromEntries((D as any).lugares.map((l: any) => [l.id, l]));
  const eu = new Pessoa(cena, world, new THREE.Vector3(L.arco.porta[0] - 2, 0.1, L.arco.porta[1] - 2), { tunica: '#5a5a42', calca: '#3c342c', semente: 3, idade: 19 }, true, [.75]), hud = criarHud();
  const espada: Equipada = { nome: 'Espada de armar', massa: 1.1, comp: 0.95, cg: 0.12, maos: 1, tipo: 'corte', base: 30, impulso: 45 }, luta = new Lutador(eu, espada, modeloEspada(espada), cena), chute = new Chute(eu);
  const N = (D as any).cidade.malha.nos as number[][];
  const TIPOS: Partial<Visual>[] = [
    { semente: 3, barba: 2, penteado: 'careca', idade: 38, cabelo: '#3a2618', tunica: '#b8b09c', calca: '#7a5e38', manga: 'arregacada', rasgado: true, barra: .72 }, { semente: 8, sexo: 'f', idade: 28, penteado: 'longo', cabelo: '#7a4a24', tunica: '#3f5668', barba: 0, barra: .28, olho: '#4a6a5a', bolsa: false, avental: '#a89e88' },
    { semente: 12, idade: 41, barba: 1, chapeu: 'ferro', armadura: 'malha', tabardo: '#5e1f23', calca: '#3c342c', barra: .62, bolsa: false }, { semente: 41, idade: 33, barba: 2, chapeu: 'capuz', tunica: '#454f30', cabelo: '#3a2618', armadura: 'gambeson' },
    { semente: 30, sexo: 'f', idade: 50, chapeu: 'coifa', penteado: 'coque', tunica: '#5a4a3a', avental: '#a89e88', barba: 0, barra: .3 }, { semente: 17, idade: 60, barba: 1, penteado: 'medio', cabelo: '#5a4a3a', tunica: '#6b3a2e', chapeu: 'aba' }, { semente: 21, idade: 45, barba: 1, chapeu: 'capuz', tunica: '#2c2c32', armadura: 'placa', tabardo: '#26242a', bolsa: false, barra: .66 }];
  const npcs = Array.from({ length: 14 }, (_, i) => { const a = Math.floor(Math.random() * N.length), p = new Pessoa(cena, world, new THREE.Vector3(N[a][0], 0.1, N[a][1]), TIPOS[i % TIPOS.length]); return { p, vida: 100, parado: false, no: a, rota: [] as number[][], alvo: 0 }; });
  const T: Record<string, boolean> = {}; let yaw = 0, inc = 0, hora = 16.5, iniciou = false;
  addEventListener('keydown', e => { T[e.code] = true; if (e.code === 'KeyH') { eu.corpo.bater('peito', new THREE.Vector3(Math.sin(yaw), 0.1, Math.cos(yaw)), 40, eu.corpo.partes.get('peito')!.translation() as THREE.Vector3); eu.corpo.cair(); } if (e.code === 'Space') eu.corpo.levantar(); if (e.code === 'KeyF') chute.iniciar(inc); if (e.code === 'KeyR') luta.modo === 'paz' ? luta.sacar() : luta.guardar(); }); addEventListener('keyup', e => { T[e.code] = false; });
  let livre = false;                                                          // sem trava de mouse (pré-visualização em iframe), usa o movimento solto
  const preso = () => livre || !!document.pointerLockElement, tela0 = tela.renderer.domElement; tela0.addEventListener('click', () => { if (preso()) return; iniciou = true; try { const r = tela0.requestPointerLock() as unknown as Promise<void> | undefined; r?.catch?.(() => { livre = true; }); } catch { livre = true; } }); let botao = -1, ax = 0, ay = 0, dir: Direcao | null = null;                 // botão segurado, arrasto acumulado e direção escolhida
  const pegar = (b: number) => { botao = b; ax = ay = 0; dir = null; if (luta.modo !== 'paz') b === 0 ? luta.armar('direita') : luta.defender('cima'); };
  const arrastar = (dx: number, dy: number) => { ax += dx; ay += dy; const l = Math.hypot(ax, ay); if (l > 90) { ax *= 90 / l; ay *= 90 / l; } dir = direcaoDoMouse(ax, ay, dir); if (dir) botao === 0 ? luta.armar(dir) : luta.defender(dir); };
  const largar = () => { if (botao === 0) luta.soltar(); if (botao === 2) luta.defender(null); botao = -1; };
  addEventListener('contextmenu', e => e.preventDefault()); addEventListener('mousedown', e => { if (preso()) pegar(e.button); }); addEventListener('mouseup', largar);
  addEventListener('mousemove', e => { if (preso() && botao >= 0 && luta.modo !== 'paz') { arrastar(e.movementX, e.movementY); yaw -= e.movementX * 0.0005; } else if (preso()) { yaw -= e.movementX * 0.0022; inc = Math.max(-1.35, Math.min(1.35, inc - e.movementY * 0.0022)); } });
  let ultimo = ''; const olho = new THREE.Vector3(), frente = new THREE.Vector3(), lado = new THREE.Vector3(), qCab = new THREE.Quaternion(); let acum = 0, ant = performance.now();
  function passo(dt: number) {
    const c = eu.corpo, x = +!!T.KeyD - +!!T.KeyA, z = +!!T.KeyW - +!!T.KeyS, v = T.ControlLeft ? 1.3 : T.ShiftLeft ? 4.8 : 2.0, n = Math.hypot(x, z) || 1;
    frente.set(-Math.sin(yaw), 0, -Math.cos(yaw)); lado.set(Math.cos(yaw), 0, -Math.sin(yaw)); c.yaw = yaw; c.agachado = T.ControlLeft ? 1 : 0;
    c.velDesejada.set(0, 0, 0).addScaledVector(frente, z / n * v).addScaledVector(lado, x / n * v); eu.animar(dt); luta.passo(dt); chute.passo(dt); c.passo(dt);
    for (const q of npcs) { const b = q.p.corpo.partes.get('bacia')!.translation();
      if (Math.hypot(b.x - olho.x, b.z - olho.z) > 70) { q.p.corpo.partes.forEach(p => p.setEnabled(false)); continue; } q.p.corpo.partes.forEach(p => p.setEnabled(true));   // longe: física desligada (a etapa 5 troca por simulação barata)
      if (q.alvo >= q.rota.length) { const d = Math.floor(Math.random() * N.length); q.rota = caminho(D, q.no, d); q.no = d; q.alvo = 0; }
      const p = q.parado ? null : q.rota[q.alvo]; if (!p) q.p.corpo.velDesejada.set(0, 0, 0); else { const dx = p[0] - b.x, dz = p[1] - b.z, m = Math.hypot(dx, dz); if (m < 1) q.alvo++; else { q.p.corpo.velDesejada.set(dx / m * 1.35, 0, dz / m * 1.35); const ay = Math.atan2(-dx, -dz), e = ((ay - q.p.corpo.yaw + 9.4248) % 6.2832) - 3.1416; q.p.corpo.yaw += e * Math.min(1, dt * 5); } }
      if (q.p.corpo.estado === 'caido' && q.vida > 0) q.p.corpo.levantar(); q.p.animar(dt); q.p.corpo.passo(dt); }
    world.step();
    chute.contato(world, dt, h => { if (h.mundo) { ultimo = 'chute na parede'; return; } const q = npcs.find(n => n.p.corpo.colisores.has(h.collider.handle)); if (!q) return; const zona = q.p.corpo.colisores.get(h.collider.handle)!;
      q.p.corpo.bater(zona, h.dir, h.impulso, h.ponto, CHUTE_NO_ALVO); q.vida -= 4; ultimo = `chute: ${zona}, ${Math.round(h.impulso)} N·s, equilíbrio dele ${Math.max(0, Math.round(q.p.corpo.equilibrio))}`; });
    luta.contato(world, c.colisores, h => { const q = npcs.find(n => n.p.corpo.colisores.has(h.collider.handle)); if (!q) return; const zona = q.p.corpo.colisores.get(h.collider.handle)!, d = h.dano(zona, 0);
      q.vida -= d; q.p.corpo.bater(zona, h.dir, espada.impulso * Math.min(1.6, h.vel / 11), h.ponto); if (q.vida <= 0) q.p.corpo.cair(); ultimo = `${zona}: ${Math.round(d)} de dano a ${h.vel.toFixed(1)} m/s`; });
  }
  function quadro(agora: number) {
    acum = Math.min(0.1, acum + (agora - ant) / 1000); ant = agora; while (acum >= 1 / 60) { passo(1 / 60); acum -= 1 / 60; }
    eu.desenhar(); eu.detalhe(olho); npcs.forEach(q => { q.p.desenhar(); q.p.detalhe(olho); }); hud.boneco(eu.corpo, luta.folego); const at = luta.modo === 'armando' || luta.modo === 'ataque'; hud.roda(luta.modo !== 'paz', at ? luta.dir : null, luta.modo === 'guarda' ? luta.dir : null, null);
    hud.ajuda(eu.corpo.estado === 'caido' ? '[Espaço] Levantar' : luta.modo === 'paz' ? '[W A S D] Andar\n[Shift] Correr\n[Ctrl] Agachar\n[R] Sacar a arma\n[F] Chutar\n[H] Se jogar no chão' : '[Esquerdo + arrastar] Armar golpe\n[Soltar] Golpear\n[Direito + arrastar] Defender\n[F] Chutar\n[R] Guardar a arma'); hora = (hora + 1 / 60 / 120) % 24;
    // a câmera mora na cabeça do ragdoll: em pé usa a mira; caído, herda a rotação do crânio
    const cab = eu.corpo.partes.get('cabeca')!; olho.copy(cab.translation() as THREE.Vector3); if (eu.corpo.estado !== 'caido') olho.addScaledVector(frente, 0.07).y += 0.05; cam.position.lerp(olho, 0.45); if (cam.position.distanceTo(olho) > 1) cam.position.copy(olho);
    const mira = new THREE.Quaternion().setFromEuler(new THREE.Euler(inc, yaw, 0, 'YXZ')); qCab.copy(cab.rotation() as THREE.Quaternion); cam.quaternion.slerp(eu.corpo.estado === 'caido' ? mira.slerp(qCab, 0.45) : mira.slerp(qCab, eu.corpo.estado === 'em_pe' ? 0.04 : 0.3), 0.5);
    const alt = Math.sin((hora - 6) / 12 * Math.PI), dia = Math.max(0, Math.min(1, alt * 2.5 + 0.2)); sol.position.set(olho.x + Math.cos((hora - 6) / 12 * Math.PI) * 60, 12 + Math.max(0.1, alt) * 50, olho.z + 26); sol.target.position.copy(olho); sol.intensity = 0.5 + 2.7 * dia; sol.color.set(dia > 0.3 ? '#ffd9a0' : '#8fa6d8'); ceu.intensity = 0.9 + 1.2 * dia;
    const cor = new THREE.Color('#141a26').lerp(new THREE.Color('#b9a88c'), dia); (cena.fog as THREE.FogExp2).color.copy(cor); (cena.fog as THREE.FogExp2).density = 0.018 - 0.0085 * dia; cena.background = cor; tochasPerto(olho, agora / 1000, 26 - 17 * dia); tela.desenhar(agora / 1000);
    document.getElementById('hud')!.textContent = !iniciou ? 'Clique na tela para jogar' : `${String(Math.floor(hora)).padStart(2, '0')}h  |  ${{ em_pe: 'em pé', cambaleando: 'cambaleando', caido: 'caído: Espaço para levantar', levantando: 'levantando' }[eu.corpo.estado]}${ultimo ? '  |  ' + ultimo : ''}`;
    if (!parado) requestAnimationFrame(quadro);
  }
  let parado = false; (window as any).jogo = { eu, npcs, luta, chute, hud, espelhar, pegar, arrastar, largar, passo, quadro, T, cena, cam, tela, D, parar: () => { parado = true; }, mirar: (a: number, b = 0) => { yaw = a; inc = b; }, setHora: (h: number) => { hora = h; } };
  requestAnimationFrame(t => { ant = t; quadro(t); }); document.title = 'Trinta Corvins';
}
iniciar();
