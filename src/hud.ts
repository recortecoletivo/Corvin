// hud.ts: HUD no espírito da referência. O boneco desenha os COLISORES REAIS do jogador: se ele está no chão, o boneco está no chão.
import * as THREE from 'three';
import { PARTES, type Corpo } from './nucleo';
const VISTA = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.30, 0, 0));
export function criarHud() {
  const css = document.createElement('style'); css.textContent = `#boneco{position:fixed;left:50%;bottom:74px;width:92px;height:184px;margin-left:-46px;image-rendering:pixelated;pointer-events:none}
  #ajuda{position:fixed;right:22px;top:20px;text-align:right;color:#f2ead6;font:500 13px/1.62 Georgia,serif;text-shadow:0 1px 0 #000,0 0 4px #000;pointer-events:none;white-space:pre-line}#roda{position:fixed;left:50%;top:50%;width:200px;height:200px;margin:-100px;pointer-events:none;opacity:0;transition:opacity .12s}`; document.head.append(css);
  const nova = (id: string, w: number, h: number) => { const c = document.createElement('canvas'); c.id = id; c.width = w; c.height = h; document.body.append(c); return c.getContext('2d')!; };
  const b = nova('boneco', 46, 92), roda = nova('roda', 200, 200), ajuda = document.createElement('div'); ajuda.id = 'ajuda'; document.body.append(ajuda);
  return {
    ajuda(t: string) { if (ajuda.textContent !== t) ajuda.textContent = t; },
    /** ferido: nome da parte -> 0 a 1. Partes se sobrepõem translúcidas, por isso as juntas clareiam sozinhas. */
    boneco(c: Corpo, folego = 1, ferido: Record<string, number> = {}) {
      b.clearRect(0, 0, 46, 92); const o = c.partes.get('bacia')!.translation(), giro = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -c.yaw), E = 45, chao = c.estado === 'caido' || c.estado === 'levantando';
      const P = (v: THREE.Vector3): [number, number] => { v.sub(o as THREE.Vector3).applyQuaternion(giro).applyQuaternion(VISTA); return [23 + v.x * E, 44 - (v.y + (o.y - 0.97)) * E]; };
      for (const p of PARTES) { const q = c.partes.get(p.nome)!, t = q.translation() as THREE.Vector3, r = q.rotation() as THREE.Quaternion, f = p.forma, h = f[0] === 'caixa' ? f[2] : f[0] === 'capsula' ? f[1] : 0, l = f[0] === 'caixa' ? f[1] : f[0] === 'capsula' ? f[2] : f[1];
        const pe = p.nome.startsWith('pe') && p.nome !== 'peito', e = new THREE.Vector3(0, pe ? 0 : h, pe ? 0.09 : 0).applyQuaternion(r), A = P(new THREE.Vector3().copy(t).add(e)), B = P(new THREE.Vector3().copy(t).sub(e)), d = ferido[p.nome] ?? 0;
        b.strokeStyle = d > 0 ? `rgba(${200 + 40 * d},${150 - 110 * d},${130 - 100 * d},.8)` : chao ? 'rgba(255,214,150,.55)' : 'rgba(240,240,235,.5)'; b.lineWidth = l * 2 * E * (f[0] === 'caixa' && !pe ? 0.95 : 1.05); b.lineCap = f[0] === 'caixa' ? 'butt' : 'round'; b.beginPath(); b.moveTo(...A); b.lineTo(A[0] === B[0] && A[1] === B[1] ? B[0] + .01 : B[0], B[1]); b.stroke(); }
      b.fillStyle = 'rgba(0,0,0,.45)'; b.fillRect(7, 89, 32, 3); b.fillStyle = c.equilibrio < 45 ? '#e0a040' : '#e8e4da'; b.fillRect(7, 89, 32 * folego, 3);
    },
    /** Roda de combate: 6 setores. dir = meu golpe, guarda = minha defesa, perigo = de onde vem o golpe do inimigo (já espelhado). */
    roda(visivel: boolean, dir: string | null, guarda: string | null, perigo: string | null) {
      (roda.canvas as HTMLCanvasElement).style.opacity = visivel ? '1' : '0'; if (!visivel) return; roda.clearRect(0, 0, 200, 200);
      const S: [string, number, number][] = [['direita', -22.5, 45], ['cimaDireita', -67.5, -22.5], ['cima', -112.5, -67.5], ['cimaEsquerda', -157.5, -112.5], ['esquerda', 135, 202.5], ['baixo', 45, 135]];
      for (const [n, a, z] of S) { const g = Math.PI / 180, on = n === dir || n === guarda; roda.lineWidth = on ? 9 : 4; roda.strokeStyle = n === perigo ? 'rgba(214,64,40,.95)' : n === dir ? 'rgba(244,226,176,.95)' : n === guarda ? 'rgba(150,186,214,.95)' : 'rgba(235,228,210,.28)'; roda.beginPath(); roda.arc(100, 100, 78, (a + 3) * g, (z - 3) * g); roda.stroke(); }
    },
  };
}
