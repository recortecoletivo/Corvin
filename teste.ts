import RAPIER from '@dimforge/rapier3d-compat'; import * as THREE from 'three';
import * as N from './src/nucleo.ts';
await RAPIER.init(); let falhas=0; const ok=(n:string,c:boolean,x:any='')=>{console.log((c?'OK   ':'FALHA'),n,x); if(!c)falhas++;};
// 1 direcoes
const D:[number,number,string][]=[[0,-50,'cima'],[40,-40,'cimaDireita'],[50,0,'direita'],[0,50,'baixo'],[-50,0,'esquerda'],[-40,-40,'cimaEsquerda'],[50,40,'direita'],[-50,40,'esquerda']];
for(const [x,y,e] of D) ok('dir '+e,N.direcaoDoMouse(x,y)===e,N.direcaoDoMouse(x,y));
ok('zona morta',N.direcaoDoMouse(10,5,null)===null); 
ok('espelho',N.resolverDefesa('direita','esquerda',.5)==='bloqueio'&&N.resolverDefesa('direita','direita',.5)==='aberto'&&N.resolverDefesa('cima','cima',.1)==='aparo');
// 2 armas
const armas:any={adaga:{massa:.35,comp:.38,cg:.04,maos:1},'espada de armar':{massa:1.1,comp:.95,cg:.12,maos:1},machado:{massa:1.3,comp:.75,cg:.5,maos:1},'maca':{massa:1.35,comp:.68,cg:.45,maos:1},mangual:{massa:1.6,comp:.9,cg:.62,maos:1},'espada longa':{massa:1.5,comp:1.2,cg:.15,maos:2},lanca:{massa:1.9,comp:2.2,cg:.35,maos:2},alabarda:{massa:2.7,comp:2.0,cg:.95,maos:2}};
for(const k in armas){const g=new N.Golpe(armas[k]);let vm=0;const dt=1/120;let tA=0;while(g.fase!=='fim'&&g.t<4){g.passo(dt);vm=Math.max(vm,g.velPonta());if(g.fase==='ataque')tA=g.t;}
 console.log(k.padEnd(16),'I',g.I.toFixed(2),'ataque',tA.toFixed(2)+'s','ponta',vm.toFixed(1)+'m/s','total',g.t.toFixed(2)+'s');}
{const g=new N.Golpe(armas['espada de armar'],'estocada');let vm=0,tA=0;while(g.fase!=='fim'&&g.t<4){g.passo(1/120);vm=Math.max(vm,g.velPonta());if(g.fase==='ataque')tA=g.t;}console.log('estocada espada',tA.toFixed(2)+'s',vm.toFixed(1)+'m/s','dano peito nu',N.dano(30,'perfuracao',vm,'peito',0,1).toFixed(0),'| corte espada',N.dano(30,'corte',17,'peito',0,1).toFixed(0),'| corte em placa',N.dano(30,'corte',17,'peito',.9,1).toFixed(0),'| maça em placa',N.dano(28,'contusao',11,'peito',.45,1).toFixed(0));}
// 3 corpo
function mundo(){const w=new RAPIER.World({x:0,y:-9.81,z:0});w.timestep=1/60;w.numSolverIterations=8;
 w.createCollider(RAPIER.ColliderDesc.cuboid(50,.5,50).setTranslation(0,-.5,0).setFriction(.9).setCollisionGroups(N.grupos(N.G.MUNDO,0xffff)));return w;}
function sep(c:N.Corpo){let m=0;for(const p of N.PARTES)if(p.pai){const f=c.partes.get(p.nome)!,q=c.partes.get(p.pai)!,pp=N.PARTES.find(x=>x.nome===p.pai)!;
 const A=new THREE.Vector3(p.junta![0]-p.c[0],p.junta![1]-p.c[1],p.junta![2]-p.c[2]).applyQuaternion(f.rotation() as any).add(f.translation() as any);
 const B=new THREE.Vector3(p.junta![0]-pp.c[0],p.junta![1]-pp.c[1],p.junta![2]-pp.c[2]).applyQuaternion(q.rotation() as any).add(q.translation() as any);m=Math.max(m,A.distanceTo(B));}return m;}
const cab=(c:N.Corpo)=>c.partes.get('cabeca')!.translation().y;
{const w=mundo(),c=new N.Corpo(w,new THREE.Vector3());let mx=0;const roda=(s:number,f?:()=>void)=>{for(let i=0;i<s*60;i++){f?.();c.passo(1/60);w.step();mx=Math.max(mx,sep(c));}};
 roda(3);{const inc=(n:string)=>{const q=c.partes.get(n)!.rotation();return new THREE.Vector3(0,1,0).applyQuaternion(new THREE.Quaternion(q.x,q.y,q.z,q.w)).y;};const pior=Math.min(...N.PARTES.map(p=>inc(p.nome)));ok('todas as partes alinhadas e paradas',pior>.985,'pior '+pior.toFixed(3));}ok('fica em pé 3s',c.estado==='em_pe'&&Math.abs(cab(c)-1.64)<.06,'cabeça '+cab(c).toFixed(3));
 c.velDesejada.set(0,0,-3);roda(2);const z=c.partes.get('bacia')!.linvel().z;ok('anda a 3 m/s',Math.abs(z+3)<.35&&cab(c)>1.5,'vz '+z.toFixed(2)+' cabeça '+cab(c).toFixed(2));
 c.velDesejada.set(0,0,0);roda(1.5);
 c.agachado=1;roda(1);ok('agacha',cab(c)<1.36&&cab(c)>1.15,'cabeça '+cab(c).toFixed(2));c.agachado=0;roda(1);
 const p=()=>new THREE.Vector3().copy(c.partes.get('peito')!.translation() as any);
 const sorteio=Math.random; Math.random=()=>.5; // golpe médio: a pancada tem ±20% de sorte de propósito
 c.bater('peito',new THREE.Vector3(1,0,0),45,p());let tilt=9;roda(.3,()=>{});const st=c.estado;roda(2);ok('espada 45 N·s: balança e continua em pé',c.estado==='em_pe'&&cab(c)>1.55,st+' -> '+c.estado+' cabeça '+cab(c).toFixed(2));
 c.bater('peito',new THREE.Vector3(1,0,0),110,p());roda(.15);const s2=c.estado;roda(2.5);ok('maça 110: cambaleia e recupera',s2==='cambaleando'&&c.estado==='em_pe',s2+' -> '+c.estado);
 c.bater('cabeca',new THREE.Vector3(1,.1,0),150,new THREE.Vector3().copy(c.partes.get('cabeca')!.translation() as any));roda(1.5);ok('alabarda 150 na cabeça: cai',c.estado==='caido'&&cab(c)<.5,'cabeça '+cab(c).toFixed(2));
 Math.random=sorteio;
 roda(2);c.levantar();roda(3);ok('levanta',c.estado==='em_pe'&&cab(c)>1.5,'cabeça '+cab(c).toFixed(2));
 roda(20);ok('estável por 20 s',c.estado==='em_pe'&&Math.abs(cab(c)-1.64)<.06,'cabeça '+cab(c).toFixed(3)+' maior folga de junta '+(mx*100).toFixed(1)+' cm');ok('juntas firmes (folga só no pico da pancada)',mx<.10);
}
{const w=mundo();w.createCollider(RAPIER.ColliderDesc.cuboid(6,3,.5).setTranslation(0,3,-3).setCollisionGroups(N.grupos(N.G.MUNDO,0xffff)));const c=new N.Corpo(w,new THREE.Vector3());c.velDesejada.set(.6,0,-2);for(let i=0;i<60*12;i++){if(i===300)c.velDesejada.set(0,0,-2);c.passo(1/60);w.step();}const p=c.partes.get('bacia')!.translation();ok('empurra a parede 12 s sem cair nem atravessar',c.estado==='em_pe'&&p.z>-2.45,'z '+p.z.toFixed(2)+' x '+p.x.toFixed(2)+' cabeça '+cab(c).toFixed(2));
 c.velDesejada.set(0,0,2);for(let i=0;i<60;i++){c.passo(1/60);w.step();}c.velDesejada.set(0,0,-5);for(let i=0;i<120;i++){c.passo(1/60);w.step();}ok('corre de cara na parede: cai',c.estado==='caido');}
// custo
{const w=mundo();const cs=Array.from({length:12},(_,i)=>new N.Corpo(w,new THREE.Vector3(i*1.5-9,0,0)));const t=performance.now();for(let i=0;i<300;i++){cs.forEach(c=>c.passo(1/60));w.step();}console.log('12 corpos:',((performance.now()-t)/300).toFixed(2),'ms por quadro');ok('12 em pé',cs.every(c=>c.estado==='em_pe'));}
// varredura vs sobreposicao
{const w=mundo();let hv=0,hs=0,N2=200;for(let k=0;k<N2;k++){const col=w.createCollider(RAPIER.ColliderDesc.capsule(.11,.045).setTranslation(1.2,1.2,0).setCollisionGroups(N.grupos(N.G.CORPO,0xffff)));w.step();
 const g=new N.Golpe(armas['espada de armar']);let ant:any=null,v=false,s=false;const dt=1/60;const fase=k/N2*.05;g.passo(fase||1e-4);while(g.fase!=='fim'){g.passo(dt);const a=-1.1+g.ang;const P=(r:number)=>new THREE.Vector3(Math.cos(a)*r,1.2,Math.sin(a)*r);const ag={base:P(.6),ponta:P(1.5)};if(ant&&N.varrerLamina(w,ant,ag,N.grupos(0xffff,N.G.CORPO),()=>false))v=true;
  {const d=ag.ponta.clone().sub(ag.base);const L=d.length();if(w.castRay(new RAPIER.Ray(ag.base,d.divideScalar(L)),L,true,undefined,N.grupos(0xffff,N.G.CORPO)))s=true;}ant=ag;}
 hv+=+v;hs+=+s;w.removeCollider(col,false);}ok('varredura pega 100%',hv===N2,`varredura ${hv}/${N2}, só um teste por quadro ${hs}/${N2}`);}
// gazua: jogador que procura com passos
for(const n of Object.keys(N.FECHADURA) as any[]){let q=0,tt=0,R=400;for(let k=0;k<R;k++){const g=new N.Gazua(n,(k+.5)/R);let lo=-90,hi=90,t=0,ab=false,ang=0,best=0;// busca: testa em grade e refina
 let passoG=30,cands=[-75,-45,-15,15,45,75];let mel={a:0,m:-1};let quebr=0;
 while(!ab&&t<90){for(const a of cands){g.giro=0;let r='nada' as string;let vis=0;for(let f=0;f<120;f++){r=g.passo(1/60,a,true);t+=1/60;vis=g.giro;if(r==='abriu'){ab=true;break;}if(r==='quebrou'){quebr++;break;}if(r==='travado'){for(let h=0;h<13;h++){r=g.passo(1/60,a,true);t+=1/60;if(r==='quebrou'){quebr++;break;}}break;}}if(ab)break;t+=.35;if(vis>mel.m)mel={a,m:vis};}
  passoG/=2;cands=[mel.a-passoG,mel.a+passoG];if(passoG<.8){passoG=20;mel={a:0,m:-1};cands=[-75,-45,-15,15,45,75];}}
 q+=quebr;tt+=t;}console.log('fechadura',n.padEnd(8),'tempo médio',(tt/R).toFixed(1)+'s','gazuas quebradas',(q/R).toFixed(2));}
// furtividade
const T=(d:number,a:number,l:number,m:string,ag:boolean)=>{const x=N.taxaDeVisao(d,a,l,m,ag,true);return x?(100/x).toFixed(1)+'s':'não vê';};
console.log('dia, em pé andando, 5 m de frente:',T(5,0,1,'andando',false),'| 15 m:',T(15,0,1,'andando',false));
console.log('noite beco, agachado, 5 m de frente:',T(5,0,.05,'andando',true),'| tocha, agachado 5 m:',T(5,0,.35,'andando',true),'| tocha, em pé 5 m',T(5,0,.35,'andando',false));
console.log('ruído: agachado leve palha',N.raioDeRuido('agachado','LEVE','palha').toFixed(1),'agachado pesada madeira',N.raioDeRuido('agachado','PESADA','madeira').toFixed(1),'correndo pesada pedra',N.raioDeRuido('correndo','PESADA','pedra').toFixed(1));
console.log(falhas?`\n${falhas} FALHAS`:'\nTUDO OK');
