// Guerra das tribos: servidor. Um único "mundo" guarda contas, mapa e aldeias.
import { DurableObject } from 'cloudflare:workers';
import html from './index.html';

const BT=(()=>{
const K=['inf','arc','cav'];
const U={inf:{n:'Lanceiros',h:'Vencem cavalaria',hp:130,d:12,cd:.9,r:14,sp:25,c:10},
arc:{n:'Arqueiros',h:'Vencem lanceiros',hp:85,d:16,cd:1.5,r:120,sp:23,c:12},
cav:{n:'Cavaleiros',h:'Vencem arqueiros',hp:185,d:19,cd:.9,r:17,sp:55,c:22}};
const VS={inf:{cav:2.1},arc:{inf:1.5,cav:.7},cav:{arc:1.9,inf:.8}};
const T={vik:{n:'Vikings',atk:1.15,hp:.95,cost:1,loot:200,col:'#2f79a3',d:'Golpe mais forte, menos armadura e saque dobrado na vitória.'},
rom:{n:'Romanos',atk:1,hp:1.25,cost:1.15,loot:100,col:'#c23038',d:'Armadura pesada e disciplina, mas cada soldado custa mais.'}};
const F={lin:{n:'Linha',d:'Equilibrada. Arqueiros causam 10% a mais.'},
cun:{n:'Cunha',d:'Avança rápido. Lança e cavalo batem 37% mais forte, mas todos sofrem 8% a mais.'},
def:{n:'Muralha',d:'Espera o inimigo chegar debaixo de flechas, mas bate 22% mais fraco no corpo a corpo.'}};
const G={campo:{n:'Campo aberto',d:'Cavalaria causa 10% a mais.'},
floresta:{n:'Floresta',d:'Flechas perdem 30% da força e cavalos ficam lentos.'},
neve:{n:'Neve',d:'Todos marcham devagar. Arqueiros atiram por mais tempo.'}};
const price=(t,k)=>Math.round(U[k].c*T[t].cost)*5;
const total=a=>Object.values(a).reduce((n,x)=>n+(x||0),0);Object.assign(U,{ari:{n:'Aríetes',hp:420,d:3,cd:1.6,r:16,sp:15,c:1},cat:{n:'Catapultas',hp:110,d:30,cd:4,r:190,sp:12,c:1},lid:{n:'Líder',hp:520,d:30,cd:.8,r:17,sp:42,c:1},her:{n:'Herói',hp:520,d:30,cd:.8,r:17,sp:42,c:1}});
function rng(s){return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function deploy(a,form,s){a={inf:0,arc:0,cav:0,ari:0,cat:0,lid:0,her:0,...a};
  const o=[];let y=62;
  if(form==='cun'){let left=a.inf,w=7;while(left>0){const n=Math.min(w,left);for(let i=0;i<n;i++)o.push(['inf',(i-(n-1)/2)*17,y]);left-=n;w=Math.min(w+4,15);y+=14}}
  else{const w=form==='def'?15:13,g=form==='def'?14.5:17;for(let i=0;i<a.inf;i++){const r=Math.floor(i/w),n=Math.min(w,a.inf-r*w);o.push(['inf',(i%w-(n-1)/2)*g,y+r*14])}y+=Math.ceil(a.inf/w)*14}
  y=Math.max(y+8,96);
  for(let i=0;i<a.arc;i++){const w=12,r=Math.floor(i/w),n=Math.min(w,a.arc-r*w);o.push(['arc',(i%w-(n-1)/2)*17+(r%2)*6,y+r*14])}
  for(let i=0;i<a.cav;i++){const e=i%2?1:-1,j=i>>1;o.push(['cav',e*(126+(j%2)*21),(form==='def'?100:66)+(j>>1)*21])}
  for(let i=0;i<a.ari;i++)o.push(['ari',(i%6-(Math.min(6,a.ari-(i-i%6))-1)/2)*42,46-Math.floor(i/6)*20]);for(let i=0;i<a.cat;i++)o.push(['cat',(i%7-(Math.min(7,a.cat-(i-i%7))-1)/2)*42,188-Math.floor(i/7)*18]);for(let i=0;i<a.lid;i++)o.push(['lid',i*30,Math.max(y+4,96)-4]);for(let i=0;i<a.her;i++)o.push(['her',-34-i*30,Math.max(y+4,96)-4]);
  return o.map(([k,x,y])=>({k,x,y:Math.min(y,192)*s}));
}
function battle(sides,ground,seed){ // sides[0]=jogador (embaixo), sides[1]=inimigo (em cima)
  const b={t:0,u:[],arrows:[],ev:[],sides,ground,rnd:rng(seed),n0:sides.map(s=>total(s.army)),alive:[0,0],win:-1};
  sides.forEach((s,i)=>deploy(s.army,s.form,i?-1:1).forEach(p=>{const h=p.k==='her'&&s.hr,q=h&&{...U[h.u],hp:U[h.u].hp*4*(1+.08*h.l)*(h.m||1),d:U[h.u].d*3*(1+.08*h.l)*(h.m||1)},hp=(q||U[p.k]).hp*T[s.tribe].hp*(s.hx||1);b.u.push({...p,...(q?{S:q}:{}),s:i,hp,max:hp,cd:b.rnd()*.8,sw:0,fl:0,face:1,charge:p.k==='cav'&&ground!=='floresta',re:0,tg:null,walk:b.rnd()*6,mv:false})}));
  b.alive=[...b.n0];return b;
}
function hit(b,a,t,dmg){
  if(t.hp<=0)return;t.hp-=dmg;t.fl=.12;b.ev.push({k:'hit',x:t.x,y:t.y});
  if(t.hp<=0){b.alive[t.s]--;b.ev.push({k:'die',u:t})}
}
function power(b,a,t){
  const A=b.sides[a.s],D=b.sides[t.s];let d=(a.S||U[a.k]).d*(A.ax||1)*T[A.tribe].atk*(VS[a.k]?.[t.k]||1)*(.8+b.rnd()*.4);
  if(A.form==='lin'&&a.k==='arc')d*=1.1;if(A.form==='cun'&&a.k!=='arc')d*=1.37;
  if(A.form==='def'&&a.k!=='arc')d*=.78;if(D.form==='cun')d*=1.08;
  if(b.ground==='floresta'&&a.k==='arc')d*=.7;if(b.ground==='campo'&&a.k==='cav')d*=1.1;
  if(a.charge){d*=t.k==='inf'?1.3:2;a.charge=false}
  return d;
}
function step(b,dt){
  if(b.win>=0)return;b.t+=dt;const L=b.u.filter(u=>u.hp>0);
  for(const u of L){
    if(u.hp<=0)continue;const S=u.S||U[u.k],form=b.sides[u.s].form;u.cd-=dt;u.sw=Math.max(0,u.sw-dt*4);u.fl=Math.max(0,u.fl-dt);u.re-=dt;
    if(!u.tg||u.tg.hp<=0||u.re<=0){let m=1e9;u.tg=null;for(const e of L)if(e.s!==u.s&&e.hp>0){let d=Math.hypot(e.x-u.x,e.y-u.y);if(u.k==='cav'&&e.k==='arc')d*=.65;if(d<m){m=d;u.tg=e}}u.re=.4+b.rnd()*.3}
    if(!u.tg)continue;const e=u.tg,dx=e.x-u.x,dy=e.y-u.y,D=Math.hypot(dx,dy)||1;if(Math.abs(dx)>3)u.face=dx>0?1:-1;u.mv=false;
    if(D<=S.r+(e.k==='cav'&&u.k!=='arc'?4:0)){
      if(u.cd<=0){u.cd=S.cd*(.9+b.rnd()*.2);u.sw=1;const p=power(b,u,e);
        if(S.r>60)b.arrows.push({k:u.k,x:u.x,y:u.y-10,tg:e,tx:e.x,ty:e.y-8,t:0,dur:.25+D/260,p,s:u.s});else hit(b,u,e,p)}
    }else if(!(form==='def'&&b.t<3&&D>70)){
      let v=S.sp;if(form==='cun')v*=1.25;if(b.ground==='neve')v*=.72;if(b.ground==='floresta'&&u.k==='cav')v*=.65;
      u.x+=dx/D*v*dt;u.y+=dy/D*v*dt;u.walk+=v*dt*.22;u.mv=true;
    }
  }
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],c=L[j],dx=c.x-a.x,dy=c.y-a.y,m=(a.k==='cav'?7:5.5)+(c.k==='cav'?7:5.5),d2=dx*dx+dy*dy;if(d2<m*m&&d2>.001){const d=Math.sqrt(d2),p=(m-d)/d*.25;a.x-=dx*p;a.y-=dy*p;c.x+=dx*p;c.y+=dy*p}}
  for(const u of L){u.x=Math.max(-158,Math.min(158,u.x));u.y=Math.max(-196,Math.min(196,u.y))}
  for(const a of b.arrows){a.t+=dt;if(a.t>=a.dur&&!a.done){a.done=true;if(a.tg.hp>0&&Math.hypot(a.tg.x-a.tx,a.tg.y-8-a.ty)<26)hit(b,a,a.tg,a.p)}}
  b.arrows=b.arrows.filter(a=>!a.done);
  const f=b.alive.map((n,i)=>n/b.n0[i]);
  if(!b.alive[0]||!b.alive[1])b.win=b.alive[0]?0:1;
  else if(f[0]<=.2&&f[1]>f[0])b.win=1;else if(f[1]<=.2&&f[0]>f[1])b.win=0;
  else if(b.t>120)b.win=f[0]>=f[1]?0:1;
}
const left=(b,s)=>{const a={inf:0,arc:0,cav:0,ari:0,cat:0,lid:0,her:0};for(const u of b.u)if(u.s===s&&u.hp>0)a[u.k]++;return a};
function recruit(t,have,gold,last,rnd){
  const mixes={inf:[.65,.2,.15],arc:[.3,.5,.2],cav:[.35,.15,.5],mis:[.4,.3,.3]},counter={inf:'arc',arc:'cav',cav:'inf'};
  const pick=last&&rnd()<.65?counter[last]:Object.keys(mixes)[Math.floor(rnd()*4)],m=mixes[pick],a={...have};
  for(;;){const val=K.map(k=>a[k]*price(t,k)),sum=val[0]+val[1]+val[2]+1;
    const o=K.map((k,i)=>[m[i]-val[i]/sum,k]).filter(([,k])=>price(t,k)<=gold).sort((x,y)=>y[0]-x[0]);
    if(!o.length||total(a)+5>75)break;a[o[0][1]]+=5;gold-=price(t,o[0][1])}
  return{army:a,gold};
}

T.bar={n:'Bárbaros',atk:1.15,hp:1.1,cost:1,loot:0,col:'#7d8a3c'};Object.assign(T,{vik2:{...T.vik,col:'#7a4bb0'},rom2:{...T.rom,col:'#2f8f6a'}});T.fera={n:'Feras',atk:.8,hp:.75,cost:1,loot:0,col:'#a07a52'};
return{T,F,G,U,total,battle,step,left}})();

const RN=['Madeira','Barro','Ferro','Trigo'],RC=['#b9793f','#e07f4f','#b9c4cc','#f4d35e'];
const TR={vik:{n:'Vikings',atk:1.15,hp:.95,cost:1,d:'Soldados mais baratos e golpe mais forte.'},rom:{n:'Romanos',atk:1,hp:1.25,cost:1.15,d:'Soldados caros, mas muito resistentes.'}};
// c: custo do nível 1; s: segundos do nível 1; x,y: lugar na cena
const BD={
bosque:{n:'Bosque',c:[40,90,50,60],s:180,x:62,y:66,f:0,d:'Lenhadores cortam madeira, usada em quase tudo.'},
mina:{n:'Mina',c:[90,75,30,55],s:220,x:338,y:66,f:2,d:'Ferro para armas, escudos e armaduras.'},
barreiro:{n:'Barreiro',c:[80,40,80,50],s:190,x:62,y:352,f:1,d:'Barro para tijolos e muros.'},
fazenda:{n:'Fazenda',c:[70,90,65,0],s:170,x:336,y:352,f:3,d:'Alimenta moradores e soldados. Sem trigo, a tropa deserta.'},
fazenda2:{n:'Fazenda 2',c:[70,90,65,0],s:170,x:272,y:64,f:3,d:'Mais um campo de cereal. Soma trigo ao da primeira Fazenda.'},
sede:{n:'Sede',c:[110,120,80,40],s:480,x:200,y:140,d:'Acelera as obras e limita as outras construções a 2 níveis acima dela.'},
armazem:{n:'Armazém',c:[90,70,40,20],s:260,x:97,y:200,d:'Guarda madeira, barro e ferro. O que passar do limite se perde.'},
celeiro:{n:'Celeiro',c:[70,90,30,15],s:240,x:304,y:200,d:'Guarda o trigo que mantém o exército vivo.'},
quartel:{n:'Quartel',c:[150,110,170,70],s:600,x:118,y:266,q:['sede',2],d:'Treina lanceiros e arqueiros. Cada nível treina mais rápido.'},
estabulo:{n:'Estábulo',c:[220,150,250,90],s:900,x:284,y:266,q:['quartel',3],d:'Treina cavaleiros (comem 3 vezes mais) e batedores.'},
mercado:{n:'Mercado',c:[120,80,60,50],s:420,x:200,y:238,q:['sede',3],d:'Troca um recurso por outro. A taxa melhora com o nível.'},
oficina:{n:'Oficina',c:[260,220,300,90],s:1000,x:116,y:140,q:['quartel',5],d:'Monta aríetes, que derrubam muralhas, e catapultas, que destroem prédios.'},
residencia:{n:'Residência',c:[400,420,300,180],s:1400,x:286,y:140,q:['sede',7],d:'Forma colonizadores para fundar aldeias e, no nível 5, o líder que conquista as dos outros.'},
prm:{n:'Ponto de Reunião',c:[110,160,90,70],s:200,x:200,y:190,d:'De onde as tropas saem. Níveis altos revelam os atacantes e melhoram a mira das catapultas.'},
tes:{n:'Tesouraria',c:[180,200,190,80],s:500,x:200,y:88,q:['sede',5],d:'Guarda um artefato. O nível 5 recebe os pequenos, o nível 10 os grandes.'},
mar:{n:'Maravilha',c:[300,320,300,150],s:6400,x:200,y:42,q:['sede',8],d:'A obra que encerra o mundo. Exige uma Planta da Maravilha na sua aliança. Quem chegar ao nível 10 vence.'},
muralha:{n:'Muralha',c:[60,150,40,20],s:400,x:200,y:306,d:'Cada nível deixa seus soldados 6% mais resistentes quando a aldeia é atacada.'}};
const BK=Object.keys(BD),MAX=10;
// Ponto de Reunião: sem ele as tropas não saem
const SEMPRM='Construa o Ponto de Reunião para enviar tropas';
const MIRA={rec:['bosque','barreiro','mina','fazenda','fazenda2'],infra:['sede','armazem','celeiro','mercado','residencia','tes','mar'],mil:['quartel','estabulo','oficina','prm']};
const miras=l=>l>=8?[...MIRA.rec,...MIRA.infra,...MIRA.mil]:l>=5?[...MIRA.rec,...MIRA.infra]:l>=2?MIRA.rec:[];
const DOIS=20,CANCELA=90;
const cancelavel=(S,m)=>['go','set','apo','spy','art'].includes(m.k)&&!m.st&&m.sent!==undefined&&(S.t-m.sent)/S.W.speed<=CANCELA;
// assalto, como no Travian: o perdedor não é aniquilado e o vencedor perde menos (x/(1+x))
function assalto(r){if(!r.s)return r;const w=r.w,n=a=>Object.values(a).reduce((t,q)=>t+q,0),ini=n(r.a[w]);if(!ini)return r;const x=1-n(r.z[w])/ini;
  const z=r.a.map((a,i)=>Object.fromEntries(Object.keys(a).map(k=>[k,Math.round(i===w?a[k]-(a[k]-(r.z[w][k]||0))/(1+x):a[k]*x/(1+x))])));return{...r,z}}
const UN={inf:{n:'Lanceiros',c:[50,30,60,20],s:240,e:1,a:12,h:13,b:'quartel',m:1},arc:{n:'Arqueiros',c:[70,30,40,25],s:300,e:1,a:16,h:8.5,b:'quartel',m:2},cav:{n:'Cavaleiros',c:[90,60,130,60],s:600,e:3,a:19,h:18.5,b:'estabulo',m:1},ari:{n:'Aríetes',c:[300,180,220,90],s:1500,e:3,a:1,h:20,b:'oficina',m:1,big:1},cat:{n:'Catapultas',c:[550,650,400,180],s:2700,e:5,a:8,h:8,b:'oficina',m:3,big:1},col:{n:'Colonizadores',c:[1400,1300,1200,900],s:14400,e:1,a:0,h:3,b:'residencia',m:1,big:1},lid:{n:'Líder',c:[6000,5500,7000,5000],s:43200,e:5,a:30,h:50,b:'residencia',m:5,big:1},esp:{n:'Batedores',c:[140,160,20,40],s:450,e:2,a:0,h:0,b:'estabulo',m:3},her:{n:'Herói',c:[0,0,0,0],s:7200,e:3,a:40,h:40,b:'heroi',m:1,big:1}};
const VC={prod:{n:'Fartura',d:'Produz 20% mais recursos'},def:{n:'Fortaleza',d:'Defesa 30% maior'},war:{n:'Guerra',d:'Treina tropas 30% mais rápido'}};
const GO=[['Evolua a Fazenda para o nível 2',S=>S.lv.fazenda>=2,60],['Evolua o Bosque e o Barreiro para o nível 2',S=>S.lv.bosque>=2&&S.lv.barreiro>=2,90],['Evolua a Sede para o nível 2',S=>S.lv.sede>=2,120],['Construa o Quartel',S=>S.lv.quartel>=1,150],['Treine 10 lanceiros',S=>S.un.inf>=10,200],['Erga a Muralha',S=>S.lv.muralha>=1,150],['Leve a Sede ao nível 3 e escolha uma vocação',S=>S.voc,250],['Construa o Estábulo',S=>S.lv.estabulo>=1,350],['Tenha 50 soldados sem passar fome',S=>army(S)>=50&&rate(S)[3]>=0,600],['Leve a Sede ao nível 7',S=>S.lv.sede>=7,1200],['Vença uma aldeia bárbara no mapa',S=>S.best>=1,600],['Domine um oásis',S=>owned(S).length>=1,800],['Vença bárbaros de nível 4',S=>S.best>=4,1500],['Domine 3 oásis',S=>owned(S).length>=3,2000],['Vença bárbaros de nível 5',S=>S.best>=5,3000],['Funde ou conquiste uma segunda aldeia',S=>S.G.vs.length>=2,3000],['Conquiste uma aldeia bárbara',S=>!!S.G.took,4000],['Governe 4 aldeias',S=>S.G.vs.length>=4,6000]];
// desafios extras: valem em qualquer ordem e não mexem nos objetivos já cumpridos
const G2=[['Construa o Mercado',S=>S.lv.mercado>=1,200],['Leve Armazém e Celeiro ao nível 4',S=>S.lv.armazem>=4&&S.lv.celeiro>=4,250],['Leve os quatro campos ao nível 4',S=>campos(S,4),300],['Leve o Quartel ao nível 5',S=>S.lv.quartel>=5,400],['Libere os batedores: Quartel 5 e Estábulo 3',S=>canSpy(S),500],['Tenha 20 arqueiros em casa',S=>S.un.arc>=20,300],['Erga a Muralha ao nível 5',S=>S.lv.muralha>=5,500],['Tenha 15 cavaleiros em casa',S=>S.un.cav>=15,500],['Construa a Oficina',S=>S.lv.oficina>=1,600],['Chegue a 50 de população numa aldeia',S=>pop(S)>=50,700],['Ative o Plus',S=>S.G.plus,200],['Leve os quatro campos ao nível 7',S=>campos(S,7),900],['Tenha 150 soldados',S=>army(S)>=150,1200],['Chegue a 80 de população numa aldeia',S=>pop(S)>=80,1500],['Leve os quatro campos ao nível 10',S=>campos(S,10),2500]];
const campos=(S,n)=>(S.cer?['fazenda']:['bosque','barreiro','mina','fazenda']).every(k=>S.lv[k]>=n),canSpy=S=>S.lv.quartel>=5&&S.lv.estabulo>=3,SPYREQ='Batedores exigem Quartel 5 e Estábulo 3 nesta aldeia';
// o prêmio sobe entre 30% e 200%, sorteado por jogador e por objetivo
const premio=(S,v,i)=>Math.round(v*(1.3+hs(i+1,S.G.slot+101,S.map)*1.7)/5)*5;
const desafios=S=>{const l=G2.map((g,i)=>i).filter(i=>!S.G.got.includes(i)),ok=i=>S.G.vs.some(G2[i][1]);return[...l.filter(ok),...l.filter(i=>!ok(i))].slice(0,3).map(i=>({i,ok:ok(i)}))};
// ===== Plus: fila de obras paga com moedas =====
const MOEDAS=1000,PLUS=100,MAXF=10;
const prox=(S,k)=>nextLv(S,k)+S.fila.filter(x=>x===k).length;
function whyFila(S,k){if(S.cer&&SECOS.includes(k))return'Esta aldeia só produz cereal';if(!S.G.plus)return'Ative o Plus para usar a fila';if(k==='mar'){const w=whyMar(S);if(w)return w}if(S.fila.length>=MAXF)return`A fila comporta ${MAXF} obras`;const l=prox(S,k),q=BD[k].q;if(l>MAX)return'Nível máximo';if(q&&prox(S,q[0])-1<q[1])return`Exige ${BD[q[0]].n} nível ${q[1]}`;if(k!=='sede'&&l>prox(S,'sede')+1)return`Exige Sede nível ${l-2}`;return S.G.moedas<1?'Sem moedas':''}
function runFila(S){while(S.q.length<2){let ok=false;for(let i=0;i<S.fila.length;i++){const k=S.fila[i];if(nextLv(S,k)>MAX){S.fila.splice(i--,1);S.G.moedas++;continue}const w=block(S,k);if(!w){S.fila.splice(i,1);build(S,k);ok=true;break}if(w==='Faltam recursos')break}if(!ok)break}}
function filaWait(S,r){if(S.q.length<2)for(const k of S.fila){if(block(S,k)!=='Faltam recursos')continue;return Math.max(.05,...cost(k,nextLv(S,k)).map((c,i)=>c>S.r[i]?(r[i]>0?(c-S.r[i])/r[i]*3600+.05:1e9):0))}return 1e9}
const foge=S=>!!S.G.plus&&S.ev!==false&&home(S)>0;
const home=S=>Object.keys(UN).reduce((n,k)=>n+S.un[k],0),away=(S,u)=>S.mv.reduce((n,m)=>n+(m.a?.[u]||0),0),army=S=>Object.keys(UN).reduce((n,k)=>n+S.un[k]+away(S,k),0),uname=(S,u)=>u==='lid'?(S.tribe==='rom'?'Legado':'Jarl'):UN[u].n,one=(S,u)=>({inf:'lanceiro',arc:'arqueiro',cav:'cavaleiro',ari:'aríete',cat:'catapulta',col:'colonizador',esp:'batedor',her:'herói'})[u]||uname(S,u);
const prodAt=(l,S)=>120*1.32**(l-1)*(S.voc==='prod'?1.2:1);
const pop=S=>BK.reduce((n,k)=>n+S.lv[k],0),eats=S=>Object.keys(UN).reduce((n,k)=>n+(S.un[k]+away(S,k))*UN[k].e,0)*(1-bon(S,'dieta'));
const rate=S=>['bosque','barreiro','mina','fazenda'].map((k,i)=>(S.cer?(i===3?3:0):1)*(prodAt(S.lv[k],S)+(i===3&&S.lv.fazenda2?prodAt(S.lv.fazenda2,S):0))*(1+.25*owned(S).filter(o=>o.r===i).length+(S.bo===i?.2:0))+(S.un.her&&S.G?.hero&&(!S.cer||i===3)?(S.G.hero.at?.recursos||0)*12:0)-(i===3?pop(S)+eats(S):0));
const capAt=l=>Math.round(800*1.2*1.36**(l-1)/10)*10,cap=(S,i)=>capAt(S.lv[i===3?'celeiro':'armazem']);
const nextLv=(S,k)=>S.lv[k]+S.q.filter(q=>q.k===k).length+1;
const cost=(k,l)=>BD[k].c.map(c=>Math.round(c*1.5**(l-1)/5)*5);
const btime=(S,k,l)=>BD[k].s*1.6**(l-1)*.93**(S.lv.sede-1);
const ucost=(S,u)=>UN[u].c.map(c=>Math.round(c*TR[S.tribe].cost*(u==='col'?S.G.vs.length:1)));
const elmoT=(S,u)=>S.un.her&&tem(S.G,UN[u].b==='quartel'?'capitao':UN[u].b==='estabulo'?'ginete':'')?.95:1;
const utime=(S,u)=>elmoT(S,u)*UN[u].s*.92**(S.lv[UN[u].b]-1)*(S.voc==='war'?.7:1)*(1-bon(S,'treino'));
const power=S=>{let a=0,d=0;for(const u in UN){a+=S.un[u]*UN[u].a*TR[S.tribe].atk;d+=S.un[u]*UN[u].h*TR[S.tribe].hp}d=(d+40*S.lv.muralha)*(1+.06*S.lv.muralha)*(S.voc==='def'?1.3:1);return[Math.round(a),Math.round(d)+(S.bicho?10:0)]};
const can=(S,c)=>c.every((n,i)=>S.r[i]>=n),pay=(S,c,m=-1)=>c.forEach((n,i)=>S.r[i]=Math.min(cap(S,i),S.r[i]+m*n));
const temPlanta=S=>(S.W.art?.l||[]).some(a=>{if(a.k!=='planta'||a.v==null||S.t<a.on)return false;const G=vil(S,a.v)?.G;return!!G&&(G===S.G||ally(S.G,G))});
const whyMar=S=>{if(!temPlanta(S))return'Sua aliança precisa de uma Planta da Maravilha';const o=S.G.vs.find(v=>v!==S&&(v.lv.mar||v.q.some(x=>x.k==='mar')||v.fila.includes('mar')));return o?`Sua Maravilha fica em ${o.n}`:''};
function block(S,k){if(S.cer&&SECOS.includes(k))return'Esta aldeia só produz cereal';const l=nextLv(S,k),q=BD[k].q;if(l>MAX)return'Nível máximo';if(k==='mar'){const w=whyMar(S);if(w)return w}if(q&&S.lv[q[0]]<q[1])return`Exige ${BD[q[0]].n} nível ${q[1]}`;
  if(k!=='sede'&&l>S.lv.sede+2)return`Exige Sede nível ${l-2}`;if(S.q.length>1)return'Fila de obras cheia';const c=cost(k,l);
  if(c.some((n,i)=>n>cap(S,i)))return c[3]>cap(S,3)?'Celeiro pequeno demais':'Armazém pequeno demais';return can(S,c)?'':'Faltam recursos'}
function say(S,m){if(S.G.vs.length>1&&!m.includes(S.n))m=S.n+': '+m;S.msg.unshift([S.t,m]);S.msg.length=Math.min(S.msg.length,5)}
function build(S,k){if(block(S,k))return false;const l=nextLv(S,k),c=cost(k,l),t=btime(S,k,l);pay(S,c);S.q.push({k,to:l,left:t,tot:t,c});return true}
function cancel(S,i){const q=S.q[i],later=S.q.slice(i+1).some(o=>o.k===q.k);if(later)i=S.q.length-1;pay(S,S.q[i].c,.8);S.q.splice(i,1)}
const maxTrain=(S,u)=>Math.floor(Math.min(lim(S,u),...ucost(S,u).map((c,i)=>S.r[i]/c)));
function train(S,u,n){n=Math.min(n,maxTrain(S,u));if(n<1||S.lv[UN[u].b]<UN[u].m)return false;pay(S,ucost(S,u).map(c=>c*n));const per=utime(S,u),l=S.tr[UN[u].b],o=l[l.length-1];if(o&&o.u===u&&Math.abs(o.per-per)<1e-6)o.n+=n;else l.push({u,n,left:per,per});return true}
const fee=S=>Math.min(.9,.5+.04*S.lv.mercado);
// ===== partida (G) e aldeias (S): a aldeia ativa enxerga os dados gerais da partida =====
const SZ=21,HM=10,DAY=86400,MN=-7,MX=28,NS=MX-MN; // SZ: área original; MN..MX-1: mapa inteiro
const rnd=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hs=(a,b,s)=>rnd(a*7349+b*91813+s)();
const CLAN=['do Corvo','do Lobo','do Javali','da Serpente','do Urso','do Falcão','da Raposa','do Touro','da Coruja','do Lince','do Cervo','da Víbora','do Abutre','do Machado','da Névoa','do Trovão','da Lua','do Carvalho','da Cinza','do Osso','da Brasa','do Gelo','da Rocha','do Vento','da Sombra','do Escudo','da Tocha','do Rio','da Pedra','do Sino','da Lança','do Pinhal','da Geada','do Areal','da Colina','do Martelo','da Garra','do Poente'];
const VN=['Pedra Alta','Vale Frio','Três Pinheiros','Porto Velho','Monte Claro','Água Funda','Campo Largo','Torre Baixa','Lago Escuro','Serra Azul','Ponte Quebrada','Campo do Sol','Rocha Negra','Vale das Lanças','Boa Vista','Penha Branca','Mata Fechada','Barra Longa','Alto do Vento','Curva do Rio','Três Torres','Forte Novo','Areia Vermelha','Fonte Clara','Morro Alto','Encosta Fria','Campo Velho','Toca da Raposa'];
let _w=null;
// semente do mapa: o último dígito é o número de vagas
function homes(map){const n=map%10,f=rnd(map)()*6.283;return Array.from({length:n},(_,i)=>({x:Math.round(10+7.6*Math.cos(f+6.2832*i/n)),y:Math.round(10+7.6*Math.sin(f+6.2832*i/n))}))}
function world(seed){
  if(_w&&_w.seed===seed)return _w;
  const val=(x,y,s,k)=>{x/=k;y/=k;const X=Math.floor(x),Y=Math.floor(y),f=t=>t*t*(3-2*t),u=f(x-X),v=f(y-Y),h=(a,b)=>hs(X+a,Y+b,seed+s);return(h(0,0)*(1-u)+h(1,0)*u)*(1-v)+(h(0,1)*(1-u)+h(1,1)*u)*v};
  const ter=(x,y)=>y+val(x,y,1,4)*4<5?'neve':val(x,y,2,3.5)>.56?'floresta':'campo';
  const r=rnd(seed),sites=[],H=homes(seed),C={x:10,y:10},D=(a,x,y)=>Math.hypot(a.x-x,a.y-y),RO=['da Mata','do Barro','do Ferro','do Trigal'];let c=0,q=Math.floor(r()*4);
  const free=(x,y,m)=>H.every(h=>Math.max(Math.abs(x-h.x),Math.abs(y-h.y))>1)&&sites.every(s=>Math.max(Math.abs(s.x-x),Math.abs(s.y-y))>=m);
  const place=(o,p,a,b)=>{for(let i=0;i<9000;i++){const x=Math.floor(r()*SZ),y=Math.floor(r()*SZ),d=D(p,x,y);if(d>=a&&d<=b+i/2500&&free(x,y,i>2500?1:2)&&(p!==C||H.every(h=>D(h,x,y)>3))){sites.push({id:sites.length,x,y,g:ter(x,y),...o});return}}};
  const bar=(l,p,a,b)=>place({t:'bar',l,n:'Clã '+CLAN[c++]},p,a,b),oas=(l,p,a,b)=>{place({t:'oas',l,r:q%4,n:'Oásis '+RO[q%4]},p,a,b);q++};
  for(const h of H){bar(1,h,1.9,4);oas(1,h,1.9,4.5)}for(const h of H){bar(1,h,1.9,4.6);oas(2,h,3,6);bar(2,h,3,5.5)}
  for(let i=0;i<3;i++)bar(5,C,0,4.5);for(let i=0;i<5;i++){bar(4,C,2,7);oas(3,C,1,7);bar(3,C,3,9)}
  // área nova (mapa 35x35): sorteio separado, para nada do que já existia mudar de lugar ou de número
  const r2=rnd(seed+31337),cer=[],fora=(x,y)=>x<0||y<0||x>=SZ||y>=SZ,ter2=(x,y)=>val(x,y,2,3.5)>.56?'floresta':'campo';
  const novo=()=>{for(let i=0;i<20000;i++){const x=MN+Math.floor(r2()*NS),y=MN+Math.floor(r2()*NS);if((x<=-2||y<=-2||x>=SZ+1||y>=SZ+1)&&free(x,y,2)&&cer.every(s=>Math.max(Math.abs(s.x-x),Math.abs(s.y-y))>=2))return{x,y}}return null};
  for(let i=0;i<8;i++){const p=novo();if(p)cer.push(p)}
  for(let i=0;i<20;i++){const p=novo();if(p){sites.push({id:sites.length,...p,g:ter2(p.x,p.y),t:'oas',l:1+i%3,r:i%4,n:'Oásis '+RO[i%4]});}}
  for(let i=0;i<30;i++){const p=novo();if(p){sites.push({id:sites.length,...p,g:ter2(p.x,p.y),t:'bar',l:6+i%5,n:'Clã '+CLAN[c%CLAN.length]+(c>=CLAN.length?' II':'')});c++}}
  return _w={seed,sites,cer,ter:(x,y)=>fora(x,y)?ter2(x,y):ter(x,y)}}
const cereal=(map,x,y)=>world(map).cer.some(p=>p.x===x&&p.y===y),SECOS=['bosque','mina','barreiro'];
const WK=['t','map','st','sq'],GK=['tribe','rep','best','goal','msg','raid','nr','see'],MAXV=4,PROT=5*DAY;
const UK=['inf','arc','cav','ari','cat','lid','her'];let CLI=false;
const acc=(o,ks,t)=>{for(const k of ks)Object.defineProperty(o,k,{get:()=>t[k],set:v=>{t[k]=v}});return o};
function bind(W){W.bg??=W.t;const WP=acc({get W(){return W}},WK,W);for(const G of W.players){Object.setPrototypeOf(G,WP);const P=acc(acc({get G(){return G},get W(){return W}},WK,W),GK,G);G.moedas??=MOEDAS;G.pa??=0;G.pd??=0;G.war??=[];G.paz??=[];G.cartas??=[];G.ext??=false;G.troll??=false;G.plus??=false;G.got??=[];G.vs.forEach(v=>{Object.setPrototypeOf(v,P);v.fila??=[];if(v.un){v.un.esp??=0;v.un.her??=0}if(v.lv){v.lv.prm??=0;v.lv.tes??=0;v.lv.mar??=0;v.lv.fazenda2??=0}v.rotas??=[]});Object.defineProperty(G,'P',{value:P,configurable:true})}W.art??={at:W.t+ART_DIAS*DAY,l:null};return W}
function fill(v){for(const k of BK)v.lv[k]??=0;for(const u in UN)v.un[u]??=0;v.tr??={};for(const b of['quartel','estabulo','oficina','residencia'])v.tr[b]??=[];v.q??=[];v.mv??=[];v.fila??=[];v.rotas??=[];v.h??=0;v.voc??=null;v.df??='def';return v}
const newWorld=(seed,n,speed)=>({v:1,map:seed*10+n,t:0,st:{},sq:1,nid:1,ev:0,speed,start:null,players:[]});
const lv1=()=>Object.fromEntries(BK.map(k=>[k,BD[k].f!==undefined&&k!=='fazenda2'||['sede','armazem','celeiro'].includes(k)?1:0]));
function newPlayer(W,id,name,tribe){const H=homes(W.map),used=W.players.map(p=>p.slot),slot=H.findIndex((_,i)=>!used.includes(i));if(slot<0)return null;
  const G={id,name,tribe,slot,moedas:MOEDAS,plus:false,got:[],goal:0,msg:[],rep:[],best:0,raid:null,nr:W.t+PROT,prot:W.t+PROT,see:{},ally:null,asks:[],tr:{},vs:[fill({id:W.nid++,n:'Aldeia de '+name,first:1,...H[slot],bo:null,r:[320,320,320,260],lv:lv1(),un:{}})]};W.players.push(G);bind(W);return G}
const TB={floresta:0,neve:2,campo:3};
function newVil(G,x,y,o={}){const used=allV(G).map(v=>v.n),nm=VN.filter(n=>!used.includes(n)),id=G.W.nid++,v=fill({id,n:nm[Math.floor(hs(x,y,G.map)*nm.length)]||'Aldeia '+id,x,y,bo:TB[world(G.map).ter(x,y)],r:[200,200,200,200],lv:lv1(),un:{},...o});if(cereal(G.map,x,y)){v.cer=1;v.bo=null;for(const k of SECOS)v.lv[k]=0}Object.setPrototypeOf(v,G.P);G.vs.push(v);return v}
const site=(S,id)=>world(S.map).sites[id],allV=S=>S.W.players.flatMap(p=>p.vs),vil=(S,id)=>allV(S).find(v=>v.id===id),pl=(S,id)=>S.W.players.find(p=>p.id===id);
const dn=t=>Math.floor((t/3600+8)/24)+1,ally=(A,B)=>A.ally===B.id&&B.ally===A.id,truce=(A,B)=>(A.tr?.[B.id]||0)>A.t;
const peace=(S,B)=>{const A=S.G;return A===B?'É sua':ally(A,B)?'Vocês têm um pacto':truce(A,B)?'O pacto acabou há pouco: espere 12 horas':S.t<A.prot?`Você está sob proteção até o dia ${dn(A.prot)}`:S.t<B.prot?`${B.name} está sob proteção até o dia ${dn(B.prot)}`:''};
const owned=S=>Object.keys(S.st||{}).filter(i=>S.st[i].own===S.id).map(i=>site(S,+i));
const live=(S,p)=>!S.st[p.id]?.vil,dist=(S,p)=>Math.hypot(p.x-S.x,p.y-S.y);
const oasMax=S=>S.lv.sede>=9?3:S.lv.sede>=6?2:S.lv.sede>=3?1:0;
const freeTile=(S,x,y)=>x>=MN&&y>=MN&&x<MX&&y<MX&&!world(S.map).sites.some(p=>p.x===x&&p.y===y)&&!(S.W.art?.l||[]).some(a=>a.v==null&&a.x===x&&a.y===y)&&![...allV(S),...homes(S.map)].some(v=>Math.max(Math.abs(v.x-x),Math.abs(v.y-y))<2);
const settling=S=>S.G.vs.reduce((n,v)=>n+v.mv.filter(m=>m.k==='set').length,0);
const cntU=(S,u)=>S.un[u]+away(S,u)+Object.values(S.tr).flat().reduce((n,o)=>n+(o.u===u?o.n:0),0);
function lim(S,u){if(u==='her')return 0;if(u==='esp')return canSpy(S)?1e9:0;if(u==='col')return S.G.vs.length+settling(S)>=MAXV?0:Math.max(0,3-S.un.col-Object.values(S.tr).flat().reduce((n,o)=>n+(o.u==='col'?o.n:0),0));
  if(u==='lid')return S.G.vs.length>=MAXV?0:Math.max(0,1-S.G.vs.reduce((n,v)=>n+cntU(v,'lid'),0));return 1e9}
const BA=[0,[5,2,0],[12,7,0],[22,13,6],[38,24,14],[60,38,28],[90,58,42],[125,82,62],[170,112,88],[225,150,120],[295,198,160]],OA=[0,[6,0,4],[14,0,10],[26,0,22]],WL=[0,0,1,3,5,8,8,9,9,10,10],FT=[0,0,0,1,2,3,4,4,5,5,6];
const CARRY={inf:50,arc:40,cav:80,ari:0,cat:0,lid:0,her:60,col:0,esp:0},SPD={her:10,inf:5,arc:5,cav:10,ari:3.5,cat:3,lid:4,col:4,esp:15};
const sum=a=>UK.reduce((n,k)=>n+(a[k]||0),0),vec=(f)=>Object.fromEntries(UK.map(f));
// aldeias bárbaras crescem a partir de quando a regra entrou (W.bg), por até 20 dias de jogo
const cresc=S=>Math.max(0,Math.min(20,(S.t-(S.W.bg??S.t))/DAY));
function base(S,p,saque){const g=(1+.012*Math.min(30,S.t/DAY))*(p.t==='bar'&&!saque?1+.1*cresc(S):1),b=(p.t==='bar'?BA:OA)[p.l];return vec((k,i)=>[k,Math.round((b[i]||0)*g)])}
function guard(S,p){const b=base(S,p),o=S.st[p.id];if(!o?.a)return b;const f=Math.min(1,(S.t-o.t)/((o.sl?3:1.5)*DAY));return vec(k=>{const a=o.a[k]||0;return[k,Math.round(a+Math.max(0,b[k]-a)*f)]})}
function pool(S,p){const m=p.t==='bar'?Math.round(p.l*170*(1+.05*cresc(S))):p.l*120,o=S.st[p.id];return p.t==='bar'&&typeof o?.r==='number'?Math.round(o.r+(m-o.r)*Math.min(1,(S.t-o.t)/DAY)):m}
const back=(S,p,f,tf,max,per)=>{const o=S.st[p.id];return o?.[f]===undefined?max:Math.min(max,o[f]+Math.floor((S.t-o[tf])/per))};
const wallOf=(S,p)=>p.t==='bar'?back(S,p,'wl','wt',Math.min(10,WL[p.l]+Math.floor(cresc(S)/5)),DAY/2):0,fortOf=(S,p)=>p.t==='bar'?back(S,p,'fo','ft',FT[p.l],DAY):0;
const loyOf=(S,p)=>{const o=S.st[p.id];return o?.loy===undefined?100:Math.min(100,o.loy+(S.t-o.lt)/3600)};
const trip=(d,a)=>d/Math.min(...Object.keys(SPD).filter(k=>a[k]).map(k=>SPD[k]))*3600;
const carry=a=>UK.reduce((n,k)=>n+(a[k]||0)*CARRY[k],0);
function gain(S,l){l.forEach((n,i)=>S.r[i]=Math.max(S.r[i],Math.min(cap(S,i),S.r[i]+n)))}
function clash(A,B,g,seed){
  const k=Math.max(1,Math.ceil(Math.max(sum(A.army),sum(B.army))/70)),sm=a=>vec(u=>[u,a[u]?Math.max(1,Math.round(a[u]/k)):0]);
  const lado=(X,i)=>{const o={...X,army:sm(X.army)};if(o.hr){const at=o.hr.at||{};o.hr={...o.hr,m:Math.max(.4,1/k)*(1+.02*(at.forca||0))};o.ax=1+.01*o.hr.l+.002*((i?at.defesa:at.ataque)||0);o.hx=(o.hx||1)*o.ax}return o},s=[lado(A,0),lado(B,1)],b=BT.battle(s,g,seed);while(b.win<0)BT.step(b,1/30);
  const z=[A,B].map((X,i)=>{const l=BT.left(b,i);return vec(u=>[u,X.army[u]?Math.round(X.army[u]*l[u]/s[i].army[u]):0])});
  return{w:b.win,s,k,z,g,seed,a:[A.army,B.army]}}
const FK=['lin','cun','def'];
// cartas do jogo
function carta(G,de,txt,x={}){G.cartas.unshift({id:G.sq++,t:G.t,de,txt,...x});G.cartas.length=Math.min(G.cartas.length,30)}
// reforços de aliados parados numa aldeia: ficam na lista de marchas do dono, que continua alimentando a tropa
const APOIO=['inf','arc','cav','ari','cat','esp','her'];
const apoios=D=>allV(D).flatMap(v=>(v.mv||[]).filter(m=>m.k==='apo'&&m.st&&m.to===D.id).map(m=>({v,m})));
function devolve(m){m.k='back';delete m.st;m.left=m.tot}
function fica(S,D,A,tot){const a=Object.fromEntries(APOIO.filter(k=>A[k]>0).map(k=>[k,A[k]]));if(Object.keys(a).length)S.mv.push({k:'apo',to:D.id,a,st:1,left:0,tot})}
function apoiar(S,D,a){if(!S.lv.prm||!D||D===S||!(D.G===S.G||ally(S.G,D.G))||!a||!Object.keys(a).length)return false;take_(S,a);const t=viagem(S,dist(S,D),a);S.mv.push({k:'apo',to:D.id,a,left:t,tot:t,sent:S.t});return true}
// junta a tropa da casa com os reforços; depois da luta reparte os sobreviventes na mesma proporção
function defensores(D,ev){const sup=apoios(D),gr=[vec(k=>[k,ev?0:D.un[k]]),...sup.map(x=>vec(k=>[k,x.m.a[k]||0]))];return{sup,gr,tot:vec(k=>[k,gr.reduce((n,g)=>n+g[k],0)])}}
function reparte(D,d,sobr,ev){const novo=d.gr.map(()=>({}));for(const k of UK){const t=d.tot[k],s=sobr[k]||0,q=d.gr.map(g=>t?g[k]*s/t:0),n=q.map(Math.floor);let falta=s-n.reduce((a,b)=>a+b,0);for(const i of q.map((x,i)=>i).sort((a,b)=>(q[b]-n[b])-(q[a]-n[a]))){if(falta<1)break;n[i]++;falta--}n.forEach((x,i)=>novo[i][k]=x)}
  if(!ev)for(const k of UK)D.un[k]=novo[0][k];
  d.ajuda=d.sup.map(({v},i)=>({de:v.G.name,vn:v.n,t:v.G.tribe,a:d.gr[i+1],z:novo[i+1]}));
  d.sup.forEach(({v,m},i)=>{const perdeu=UK.reduce((n,k)=>n+(m.a[k]||0)-novo[i+1][k],0);if(perdeu<=0)return;for(const k of UK)if(m.a[k])m.a[k]=novo[i+1][k];say(v,`Seu reforço em ${D.n} perdeu ${perdeu} soldados`);if(!Object.values(m.a).some(n=>n>0))v.mv=v.mv.filter(x=>x!==m)})}
// batedores, como no Travian: só batedores na aldeia barram batedores, e só quem os tem é avisado
function espiaV(S,D,m){const A0=S.G,B0=D.G,n=m.a?.esp||0,volta=q=>{if(q>0)S.mv.push({k:'back',tv:D.id,a:{esp:q},left:m.tot,tot:m.tot})};
  if(S.t<B0.prot||S.t<A0.prot){volta(n);say(S,`Os batedores voltaram de ${D.n}: há proteção de iniciante`);return}
  const sup=apoios(D),def=D.un.esp+sup.reduce((t,x)=>t+(x.m.a.esp||0),0),mortos=n&&def?Math.round(n*Math.min(1,(def*olhos(D)/(n*olhos(S)))**1.5)):0,vivos=n-mortos;
  if(def&&B0!==A0){say(D,`Você foi espionado por ${A0.name}`);carta(B0,'Sentinelas',`${D.n} foi espionada por ${A0.name}, de ${S.n}. Seus batedores derrubaram ${mortos} de ${n} batedores inimigos.`)}
  if(n&&!vivos){say(S,`Nenhum batedor voltou de ${D.n}`);carta(A0,'Sentinelas',`Seus ${n} batedores foram pegos em ${D.n}. Nenhuma informação.`);return}
  const o=S.see['v'+D.id]||{},old={...o,te:o.te??(o.lv?o.t:undefined),tr:o.tr??(o.r?o.t:undefined)},tropas={a:Object.fromEntries(Object.keys(UN).map(k=>[k,D.un[k]+sup.reduce((t,x)=>t+(x.m.a[k]||0),0)])),t:S.t},R={r:D.r.map(Math.floor),p:rate(D),tr:S.t},E={w:D.lv.muralha,lv:{...D.lv},l:Math.floor(loyV(D)),te:S.t};
  S.see['v'+D.id]={...old,...tropas,...(m.md==='ed'?E:m.md==='rt'?R:{...R,...E})};volta(vivos);say(S,mortos?`Espionagem em ${D.n}: ${mortos} batedores não voltaram`:`Os batedores espiaram ${D.n}`)}
function report(S,r){S.rep.unshift({id:S.sq++,t:S.t,vn:S.n,...r});S.rep.length=Math.min(10,S.rep.length);
  if(r.em){const H=S.G.hist??=[];H.unshift({x:r.em.x,y:r.em.y,t:S.t,vn:S.n,who:r.who,def:r.def?1:0,me:r.me?1:0,w:r.w,a:r.a,z:r.z,loot:r.loot,sup:r.sup,tr:r.s&&[r.s[0].tribe,r.s[1].tribe]});H.length=Math.min(80,H.length)}}
function why(S,p,a){if(!S.lv.prm)return SEMPRM;const o=S.st[p.id];if(o?.own){const w=peace(S,vil(S,o.own).G);if(w)return w}if(S.mv.filter(m=>m.k==='go'||m.k==='back'||m.k==='art').length>2)return'Máximo de 3 marchas por vez';
  if(p.t==='oas'){const n=owned(S).length+S.mv.filter(m=>m.k==='go'&&site(S,m.id).t==='oas').length;if(n>=oasMax(S))return n>=3?'Limite de 3 oásis':`Exige Sede nível ${[3,6,9][n]}`;if(a.lid)return'O líder só conquista aldeias'}
  if(a.lid&&S.G.vs.length>=MAXV)return'Limite de 4 aldeias';return sum(a)?'':'Escolha os soldados'}
const take_=(S,a)=>{for(const k in a)if(a[k])S.un[k]-=a[k]};
function whyV(S,D,a){if(!S.lv.prm)return SEMPRM;const w=peace(S,D.G);if(w)return w;if(S.mv.filter(m=>m.k==='go'||m.k==='back'||m.k==='art').length>2)return'Máximo de 3 marchas por vez';
  if(a.lid){if(D.first)return'A primeira aldeia não pode ser conquistada';if(S.G.vs.length>=MAXV)return'Limite de 4 aldeias'}return sum(a)?'':'Escolha os soldados'}
function sendV(S,D,a,f,tg,raid,tg2){if(whyV(S,D,a)||UK.some(k=>(a[k]||0)>S.un[k]))return false;take_(S,a);const t=viagem(S,dist(S,D),a);const l=S.lv.prm,m={k:'go',tv:D.id,a:{...a},f,tg:miras(l).includes(tg)?tg:'',left:t,tot:t,sent:S.t};if(raid)m.raid=1;else if(l>=10&&a.cat>=DOIS){m.two=1;m.tg2=miras(l).includes(tg2)?tg2:''}S.mv.push(m);return true}
function scoutV(S,D,md,n){if(!S.lv.prm||D.G===S.G||S.t<S.G.prot||S.t<D.G.prot||!int(n,1,S.un.esp)||S.mv.some(m=>m.k==='spy'&&m.tv===D.id&&m.md===md))return false;S.un.esp-=n;const t=dist(S,D)/15*3600;S.mv.push({k:'spy',md,tv:D.id,a:{esp:n},left:t,tot:t,sent:S.t});return true}
const loyV=D=>D.loy===undefined?100:Math.min(100,D.loy+(D.t-D.lt)/3600);
const low=(D,k)=>k==='sede'?(D.first?D.lv.sede:1):BD[k].f!==undefined?(D.first?Math.min(3,D.lv[k]):1):0;
const aims=(D,lv)=>BK.filter(k=>k!=='muralha'&&lv[k]>low({first:D.first,lv},k));
function arriveV(S,m){
  const D=vil(S,m.tv),A0=S.G,back=()=>S.mv.push({...m,k:'back',left:m.tot});if(!D){if(m.k==='go'||m.a)back();return}const B0=D.G;
  if(m.k==='spy'){espiaV(S,D,m);return}
  if(peace(S,B0)){back();return}
  const seed=Math.floor(hs(D.id,S.sq,S.map+Math.floor(S.t))*1e9),h=i=>hs(seed,i,7),fx=[],ev=foge(D),dd=defensores(D,ev),me=dd.tot;let r,loot=null,conq=false;if(ev)fx.push('As tropas da aldeia se esconderam antes do ataque (evasão do Plus).');
  if(!m.raid&&D.lv.muralha&&m.a.ari){const w=D.lv.muralha,d=Math.min(w,Math.floor(m.a.ari/(1.5+w*.35)));D.lv.muralha-=d;fx.push(d?`Os aríetes derrubaram a Muralha do nível ${w} para o ${w-d}.`:'Os aríetes não bastaram para abalar a Muralha.')}
  if(!sum(me))r={w:0,z:[m.a,me],a:[m.a,me],g:'campo',s:null};
  else r=clash({tribe:S.tribe,army:m.a,form:m.f,hr:m.a.her&&heroi(A0)},{hr:donoHeroi(D,dd),tribe:D.tribe+'2',army:me,form:D.df,hx:(1+.06*D.lv.muralha)*(D.voc==='def'?1.3:1)*(1+bon(D,'forte'))},world(S.map).ter(D.x,D.y),seed);
  if(m.raid)r=assalto(r);const A={...r.z[0]};xpDefesa(D,dd,r);xp(A0,m.a,r,1,fx);A0.pa+=mortos(r,1);pontosDef(D,dd,mortos(r,0));reparte(D,dd,r.z[1],ev);const sup=dd.ajuda;if(m.raid)fx.push('Foi um assalto: as tropas recuaram antes do fim (a animação mostra o combate inteiro).');
  if(r.w===0){
    if(A.cat&&!m.raid){const alvos=m.two?[[m.tg,Math.ceil(A.cat/2)],[m.tg2,Math.floor(A.cat/2)]]:[[m.tg,A.cat]];alvos.forEach(([tg,q],j)=>{const l=aims(D,D.lv),k=l.includes(tg)?tg:l[Math.floor(h(2+j*5)*l.length)];if(k){const v=D.lv[k],d=Math.min(v-low(D,k),Math.floor(q/(1.5+v*.35)));D.lv[k]-=d;fx.push(d>0?`As catapultas derrubaram ${BD[k].n} do nível ${v} para o ${v-d}.`:`As catapultas não bastaram para abalar ${BD[k].n}.`)}})}
    if(A.lid&&!D.first&&!m.raid){if(D.lv.residencia)fx.push('Enquanto a Residência estiver de pé, a lealdade não cai.');else{const d=25+Math.floor(h(3)*11);D.loy=Math.max(0,loyV(D)-d);D.lt=S.t;fx.push(`A lealdade de ${D.n} caiu ${d} pontos e está em ${Math.floor(D.loy)}.`);if(D.loy<=0&&A0.vs.length<MAXV)conq=true}}
    const av=D.r.map(n=>n*.6),t=av.reduce((a,b)=>a+b),f=Math.min(1,carry(A)/(t||1));loot=av.map(n=>Math.floor(n*f));loot.forEach((n,i)=>D.r[i]-=n)}
  if(!conq&&!m.raid&&r.w===0){const x=artDe(S.W,D.id);if(x)capturar(S,x,A,D.lv.tes===0?'':'a Tesouraria deles continua de pé (mire as catapultas nela)',fx)}
  if(conq){fx.push(`${D.n} agora pertence a ${A0.name}.`);const x=artDe(S.W,D.id);if(x)x.on=S.t+ART_ESPERA}
  const nom=[A0.name,B0.name],o={loot,fx,nom,pvp:1,conq,sup};
  const em={x:D.x,y:D.y};report(S,{...r,...o,em,who:D.first?D.n:`${D.n}, de ${B0.name}`});
  report(D,{...r,...o,em,s:r.s&&[{...r.s[0],tribe:S.tribe+'2'},{...r.s[1],tribe:D.tribe}],who:S.first?A0.name:`${A0.name}, de ${S.n}`,def:true,me:1});
  say(S,`${r.w?'Derrota contra':'Vitória contra'} ${D.n}`);say(D,r.w?`${D.n} resistiu a ${A0.name}`:`${A0.name} venceu em ${D.n}`);
  if(conq){B0.vs=B0.vs.filter(v=>v!==D);const f=B0.vs[0];for(const x of D.mv)if(x.a)f.mv.push({...x,k:'back',st:undefined,left:x.st?x.tot:x.left||x.tot,loot:null});for(const{m:x}of apoios(D))devolve(x);D.mv=[];D.q=[];B0.moedas+=D.fila.length;D.fila=[];if(ev)for(const k in UN)if(k!=='lid')f.un[k]+=D.un[k];for(const b in D.tr)D.tr[b]=[];for(const k in UN)D.un[k]=0;fica(S,D,A,m.tot);D.voc=null;D.loy=50;D.lt=S.t;if(B0.raid?.v===D.id)B0.raid=null;A0.vs.push(D);Object.setPrototypeOf(D,A0.P);A0.took=1;gain(D,loot);return}
  if(sum(A))S.mv.push({k:'back',tv:D.id,a:A,loot,left:m.tot,tot:m.tot})}
function send(S,p,a,f,tg,raid){if(why(S,p,a)||UK.some(k=>(a[k]||0)>S.un[k]))return false;take_(S,a);const t=viagem(S,dist(S,p),a);S.mv.push({k:'go',id:p.id,a:{...a},f,tg:tg||'fo',left:t,tot:t,sent:S.t,...(raid?{raid:1}:{})});return true}
function scout(S,p,md,n){if(!S.lv.prm||!int(n,1,S.un.esp)||S.mv.some(m=>m.k==='spy'&&m.id===p.id&&m.md===md))return false;S.un.esp-=n;const t=dist(S,p)/15*3600/(1+2*bon(S,'bota'));S.mv.push({k:'spy',md,id:p.id,a:{esp:n},left:t,tot:t,sent:S.t});return true}
const SET=500;
function whySet(S,x,y){if(!S.lv.prm)return SEMPRM;if(!freeTile(S,x,y))return'Perto demais de outra aldeia';if(S.G.vs.length+settling(S)>=MAXV)return'Limite de 4 aldeias';if(S.un.col<3)return`Exige 3 colonizadores (você tem ${S.un.col})`;return S.r.some(n=>n<SET)?`Exige ${SET} de cada recurso`:''}
function settle(S,x,y){if(whySet(S,x,y))return false;const a={col:3};take_(S,a);S.r=S.r.map(n=>n-SET);const t=viagem(S,dist(S,{x,y}),a);S.mv.push({k:'set',x,y,a,left:t,tot:t,sent:S.t});return true}
function moveTo(S,v,a){a=Object.fromEntries(Object.keys(a).filter(k=>a[k]>0).map(k=>[k,Math.min(a[k],S.un[k])]));if(!Object.values(a).some(n=>n>0))return false;take_(S,a);const t=viagem(S,dist(S,v),a);S.mv.push({k:'mov',to:v.id,a,left:t,tot:t});return true}
const carCap=S=>S.lv.mercado*500-S.mv.filter(m=>m.k==='car').reduce((n,m)=>n+m.res.reduce((a,b)=>a+b),0);
function cart(S,v,res){const n=res.reduce((a,b)=>a+b);if(n<1||n>carCap(S)||res.some((q,i)=>q>S.r[i]))return false;res.forEach((q,i)=>S.r[i]-=q);const t=dist(S,v)/8*3600;S.mv.push({k:'car',to:v.id,res:[...res],left:t,tot:t});return true}
// rotas de comércio: repetem o envio de recursos a cada intervalo (horas reais de jogo ligado)
const ROTA_H=[1,3,6,12,24],MAXR=5,podeRota=(S,v)=>!!v&&v.id!==S.id&&(v.G===S.G||ally(S.G,v.G));
function runRotas(S){for(let i=0;i<S.rotas.length;i++){const r=S.rotas[i];if(S.t<r.prox-1e-3)continue;const v=vil(S,r.to);if(r.dono!==S.G.id||!podeRota(S,v)){S.rotas.splice(i--,1);say(S,'Uma rota de comércio foi encerrada: o destino não é mais aliado');continue}
  r.falhou=!(S.lv.mercado&&cart(S,v,r.res));while(r.prox<=S.t+1e-3)r.prox+=r.cada}}
function recall(S,i){const m=S.mv[i];if(!m||!(m.k==='apo'&&m.st||cancelavel(S,m)))return false;if(m.k==='set')m.loot=[SET,SET,SET,SET];m.left=m.st?m.tot:Math.max(1,m.tot-m.left);m.k='back';delete m.st;delete m.sent;return true}
function conquer(S,p,A,tot){const l=Math.min(MAX-2,p.l+Math.floor(cresc(S)/5)),lv={bosque:l+1,mina:l+1,barreiro:l+1,fazenda:l+2,sede:l+1,armazem:l+1,celeiro:l+1,quartel:Math.max(0,l-2),muralha:wallOf(S,p)};const v=newVil(S.G,p.x,p.y,{lv:{...lv}});S.st[p.id]={vil:v.id};fica(S,v,A,tot);S.G.took=1;say(S,`${p.n} agora é sua e se chama ${v.n}`);return v}
function arrive(S,m){S.W.ev++;
  if(m.k==='art'){chegaArt(S,m);return}
  if(m.k==='adv'){chegaAventura(S,m);return}
  if(m.tv!==undefined&&m.k!=='back')return arriveV(S,m);
  if(m.k==='apo'){const v=vil(S,m.to);if(!v||!(v.G===S.G||ally(S.G,v.G))){S.mv.push({...m,k:'back',left:m.tot});return}S.mv.push({...m,left:0,st:1});say(S,`Seu reforço chegou em ${v.n}`);say(v,`Chegou reforço de ${S.G.name}`);return}
  if(m.k==='car'){const v=vil(S,m.to);gain(v,m.res);say(S,`Recursos chegaram em ${v.n}`);if(v.G!==S.G)say(v,`${S.G.name} mandou recursos`);return}
  if(m.k==='mov'){const v=vil(S,m.to);if(v?.G!==S.G){S.mv.push({...m,k:'back',left:m.tot});return}S.mv.push({...m,k:'apo',st:1,left:0});say(S,`Reforços chegaram em ${v.n}`);return}
  if(m.k==='set'){if(!freeTile(S,m.x,m.y)||S.G.vs.length>=MAXV){S.mv.push({...m,k:'back',left:m.tot,loot:[SET,SET,SET,SET]});say(S,'O sítio foi ocupado e os colonizadores estão voltando');return}
    const v=newVil(S.G,m.x,m.y,{r:[SET,SET,SET,SET]});say(S,`Nova aldeia fundada: ${v.n}`);return}
  if(m.k==='back'){for(const k in m.a)S.un[k]+=m.a[k];if(m.loot)gain(S,m.loot);say(S,m.loot?`Tropas voltaram com ${m.loot.reduce((a,b)=>a+b)} recursos`:'Tropas voltaram para casa');return}
  const p=site(S,m.id),o=S.st[p.id]||{};
  if(o.vil){if(m.k==='go'||m.k==='spy'&&m.a)S.mv.push({...m,k:'back',left:m.tot});return}
  if(m.k==='spy'){const o=S.see['s'+p.id]||{},old={...o,te:o.te??(o.w!==undefined?o.t:undefined),tr:o.tr??(o.r!==undefined?o.t:undefined)},R={r:pool(S,p),tr:S.t},E={w:wallOf(S,p),f:fortOf(S,p),l:loyOf(S,p),te:S.t};S.see['s'+p.id]={...old,a:guard(S,p),t:S.t,...(m.md==='ed'?E:m.md==='rt'?R:{...R,...E})};say(S,`Os batedores espiaram ${p.n}`);if(m.a)S.mv.push({k:'back',id:p.id,a:m.a,left:m.tot,tot:m.tot});return}
  const ow=o.own&&vil(S,o.own);if(ow&&peace(S,ow.G)){S.mv.push({...m,k:'back',left:m.tot});return}
  const seed=Math.floor(hs(p.id,S.sq,S.map+Math.floor(S.t))*1e9),h=i=>hs(seed,i,7),foe=guard(S,p),fx=[],bar=p.t==='bar';let r,wl=wallOf(S,p),fo=fortOf(S,p),loy=loyOf(S,p);
  if(!m.raid&&wl&&m.a.ari){const d=Math.min(wl,Math.floor(m.a.ari/(1.5+wl*.35)));if(d){fx.push(`Os aríetes derrubaram a muralha do nível ${wl} para o ${wl-d}.`);wl-=d}else fx.push('Os aríetes não bastaram para abalar a muralha.')}
  if(!sum(foe))r={w:0,z:[m.a,foe],a:[m.a,foe],g:p.g,s:null};
  else r=clash({tribe:S.tribe,army:m.a,form:m.f,hr:m.a.her&&heroi(S.G)},{tribe:bar?'bar':ow?ow.tribe+'2':'fera',army:foe,form:bar||ow?FK[Math.floor(h(1)*3)]:'cun',hx:1+.04*wl},p.g,seed);
  if(m.raid)r=assalto(r);let loot=null,own=o.own,sl=o.sl,conq=false;const pl=pool(S,p),A={...r.z[0]};xp(S.G,m.a,r,1,fx);S.G.pa+=mortos(r,1);
  if(r.w===0){
    if(bar){S.best=Math.max(S.best,p.l);
      if(A.cat&&!m.raid){const tg=S.see['s'+p.id]?m.tg:h(2)<.5?'fo':'qu';if(tg==='fo'&&fo){const d=Math.min(fo,Math.floor(A.cat/2));fx.push(d?`As catapultas derrubaram o Fortim do nível ${fo} para o ${fo-d}.`:'É preciso pelo menos 2 catapultas para abalar o Fortim.');fo-=d}else{sl=1;fx.push('As catapultas destruíram o quartel deles. As tropas vão demorar o dobro para voltar.')}}
      if(A.lid&&!m.raid){if(fo)fx.push('Enquanto o Fortim estiver de pé, a lealdade não cai.');else{const d=25+Math.floor(h(3)*11);loy=Math.max(0,loy-d);fx.push(`A lealdade caiu ${d} pontos e está em ${Math.floor(loy)}.`);if(loy<=0&&S.G.vs.length<MAXV)conq=true}}}
    else if(!m.raid&&owned(S).length<oasMax(S)){own=S.id;if(ow)say(ow,`${S.G.name} tomou o ${p.n}`)}
    const f=Math.min(1,carry(A)/(pl*4));loot=Array(4).fill(Math.floor(pl*f))}
  const T=S.t,n={a:r.z[1],t:T,own,sl};if(bar){Object.assign(n,{r:pl-(loot?loot[0]:0),wl,wt:T,fo,ft:T,loy,lt:T});if(r.w===0)S.see['s'+p.id]={a:r.z[1],r:n.r,t:T,w:wl,f:fo,l:loy}}
  S.st[p.id]=n;
  if(conq){const v=conquer(S,p,A,m.tot);gain(v,loot);fx.push(`A aldeia é sua! O exército ficou lá como reforço, e ela agora se chama ${v.n}.`)}
  report(S,{...r,em:{x:p.x,y:p.y},who:p.n,l:p.l,loot,own:!bar&&own===S.id,fx,conq});if(!conq)say(S,`${r.w?'Derrota contra':'Vitória contra'} ${p.n}`);
  if(!conq&&sum(A))S.mv.push({k:'back',id:p.id,a:A,loot,left:m.tot,tot:m.tot})}
function raided(G){G.W.ev++;
  const q=G.raid,S=G.vs.find(v=>v.id===q.v)||G.vs[0],p=site(S,q.id),seed=Math.floor(hs(p.id,G.sq,G.map+Math.floor(G.t))*1e9);G.raid=null;let r;const ev=foge(S),dd=defensores(S,ev),me=dd.tot,fx=[];if(ev)fx.push('Suas tropas se esconderam antes do ataque (evasão do Plus).');
  if(q.a.ari&&S.lv.muralha){S.lv.muralha--;fx.push(`Os aríetes deles derrubaram sua Muralha para o nível ${S.lv.muralha}.`)}
  if(!sum(me))r={w:1,z:[me,q.a],a:[me,q.a],g:'campo',s:null};
  else r=clash({hr:donoHeroi(S,dd),tribe:S.tribe,army:me,form:S.df,hx:(1+.06*S.lv.muralha)*(S.voc==='def'?1.3:1)*(1+bon(S,'forte'))},{tribe:'bar',army:q.a,form:FK[Math.floor(hs(seed,1,2)*2)]},'campo',seed);
  xpRaid(S,dd,r);pontosDef(S,dd,mortos(r,1));reparte(S,dd,r.z[0],ev);const sup=dd.ajuda;let loot=null;
  if(r.w===1){const av=S.r.map(n=>n*.6),t=av.reduce((a,b)=>a+b),f=Math.min(1,carry(r.z[1])/(t||1));loot=av.map(n=>Math.floor(n*f));loot.forEach((n,i)=>S.r[i]-=n)}
  report(S,{...r,em:{x:S.x,y:S.y},who:p.n,l:p.l,loot,def:true,fx,sup});say(S,r.w?`${p.n} saqueou ${S.n}`:`${S.n} resistiu a ${p.n}`)}
function nextEv(v,st){runFila(v);const r=rate(v),semFome=v.W.fomeAte>v.W.t,hungry=!semFome&&r[3]<0&&v.r[3]<=1e-6&&home(v)>0;v._r=r;v._h=hungry;
  if(v.q[0])st=Math.min(st,v.q[0].left);for(const b in v.tr)if(v.tr[b][0])st=Math.min(st,v.tr[b][0].left);if(!CLI)for(const m of v.mv)if(!m.st)st=Math.min(st,m.left);
  if(r[3]<0&&v.r[3]>1e-6)st=Math.min(st,v.r[3]/-r[3]*3600);if(hungry)st=Math.min(st,600-v.h);if(semFome)st=Math.min(st,v.W.fomeAte-v.W.t);if(!CLI)for(const x of v.rotas)st=Math.min(st,Math.max(0,x.prox-v.t));return Math.min(st,filaWait(v,r))}
function tick(S,st){const r=S._r;
  for(let i=0;i<4;i++)S.r[i]=Math.max(0,Math.min(Math.max(cap(S,i),S.r[i]),S.r[i]+r[i]*st/3600));if(S.r[3]<1e-5)S.r[3]=0;
  if(S._h){S.h+=st;if(S.h>=600-1e-3){S.h=0;const u=['cav','inf','arc','cat','ari','col','lid','esp','her'].find(k=>S.un[k]);if(u)S.un[u]--;const m='Soldados desertaram de fome: ',a=(S.G.vs.length>1?S.n+': ':'')+m;if(S.msg[0]?.[1].startsWith(a))S.msg[0]=[S.t,a+(+S.msg[0][1].slice(a.length)+1)];else say(S,m+1)}}else S.h=0;
  delete S._r;delete S._h;
  const q=S.q[0];if(q&&(q.left-=st)<=1e-3){S.q.shift();S.lv[q.k]=Math.min(MAX,S.lv[q.k]+1);say(S,`${BD[q.k].n} chegou ao nível ${S.lv[q.k]}`);if(q.k==='mar'&&S.lv.mar>=MAX&&!CLI&&!S.W.fim)fim(S)}
  for(const b in S.tr){const o=S.tr[b][0];if(o&&(o.left-=st)<=1e-3){S.un[o.u]++;o.n--;o.left=o.per;if(!o.n){S.tr[b].shift();say(S,`Treino concluído: ${uname(S,o.u).toLowerCase()}`)}}}
  if(CLI){for(const m of S.mv)m.left=Math.max(0,m.left-st);return}
  const done=[];for(const m of S.mv)if(!m.st&&(m.left-=st)<=1e-3)done.push(m);if(done.length){S.mv=S.mv.filter(m=>!done.includes(m));for(const m of done)arrive(S,m)}runRotas(S)}
function adv(W,dt){let g=0;const ps=CLI?W.players.filter(p=>p.full):W.players;
  while(dt>1e-6&&!W.fim&&g++<900000){let st=dt;const vs=ps.flatMap(p=>p.vs);for(const v of vs)st=nextEv(v,st);if(!CLI)for(const G of ps){if(G.raid)st=Math.min(st,G.raid.left);st=Math.min(st,Math.max(0,G.nr-W.t))}
    if(!CLI&&!W.art.l){if(W.t>=W.art.at-1e-3)surgir(W);else st=Math.min(st,W.art.at-W.t)}
    if(!CLI&&W.art.l&&!W.art.plantas){const q=W.art.at+PLANTA_DIAS*DAY;if(W.t>=q-1e-3)surgirPlantas(W);else st=Math.min(st,q-W.t)}
    st=Math.max(1e-4,st);dt-=st;W.t+=st;for(const v of vs)tick(v,st);
    for(const G of ps){if(CLI){if(G.raid)G.raid.left=Math.max(0,G.raid.left-st);for(const i of G.inc||[])i.left=Math.max(0,i.left-st);continue}if(G.raid&&(G.raid.left-=st)<=1e-3)raided(G);if(W.t>=G.nr-1e-3)plan(G)}}
  for(const G of ps)for(const v of G.vs)runFila(v)}
// quanto falta (em tempo de jogo) para o próximo combate ou chegada
const nextStop=W=>Math.min(21600,W.art.plantas?1e9:Math.max(1,W.art.at+(W.art.l?PLANTA_DIAS*DAY:0)-W.t),...W.players.flatMap(G=>[G.raid?G.raid.left:1e9,G.nr-W.t,...G.vs.flatMap(v=>v.mv.filter(m=>!m.st).map(m=>m.left)),...G.vs.flatMap(v=>v.rotas.map(r=>r.prox-W.t))]));
// ===== ordens dos jogadores: tudo é conferido aqui, no servidor =====
const has=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k),int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
const troops=(S,a,ks)=>{const o={};for(const k of ks){const n=a?.[k]||0;if(!int(n,0,S.un[k]))return null;if(n)o[k]=n}return o};
const OPS={
up:(S,o)=>!has(BD,o.k)?'Prédio inválido':block(S,o.k)||(build(S,o.k),''),
tr:(S,o)=>o.u==='esp'&&!canSpy(S)?SPYREQ:has(UN,o.u)&&int(o.n,1,50)&&maxTrain(S,o.u)>=o.n&&train(S,o.u,o.n)?'':'Não dá para treinar agora',
cancel:(S,o)=>int(o.i,0,9)&&S.q[o.i]?.k===o.k?(cancel(S,o.i),''):'Essa obra já acabou',
swap(S,o){if(!int(o.g,0,3)||!int(o.t,0,3)||o.g===o.t||![100,500].includes(o.n)||!S.lv.mercado)return'Troca inválida';const q=Math.round(o.n*fee(S));if(S.r[o.g]<o.n||S.r[o.t]+q>cap(S,o.t))return'Faltam recursos ou espaço';S.r[o.g]-=o.n;S.r[o.t]+=q;return''},
voc(S,o){if(S.voc||S.lv.sede<3||!has(VC,o.k))return'Vocação inválida';S.voc=o.k;say(S,'Vocação escolhida: '+VC[o.k].n);return''},
df(S,o){if(!has(BT.F,o.k))return'Formação inválida';S.df=o.k;return''},
goal(S){const g=GO[S.goal];if(!g||!S.G.vs.some(g[1]))return'Objetivo ainda não cumprido';const n=premio(S,g[2],S.goal);S.goal++;for(let i=0;i<4;i++)S.r[i]+=n;return''},
desafio(S,o){const g=int(o.i,0,G2.length-1)&&G2[o.i];if(!g||S.G.got.includes(o.i)||!S.G.vs.some(g[1]))return'Desafio ainda não cumprido';S.G.got.push(o.i);const n=premio(S,g[2],100+o.i);for(let i=0;i<4;i++)S.r[i]+=n;return''},
plus(S){if(S.G.plus)return'O Plus já está ativo';if(S.G.moedas<PLUS)return'Moedas insuficientes';S.G.moedas-=PLUS;S.G.plus=true;say(S,'Plus ativado');return''},
fila(S,o){if(!has(BD,o.k))return'Prédio inválido';const w=whyFila(S,o.k);if(w)return w;S.G.moedas--;S.fila.push(o.k);runFila(S);return''},
unfila(S,o){if(!int(o.i,0,MAXF-1)||S.fila[o.i]!==o.k)return'Essa obra já saiu da fila';S.fila.splice(o.i,1);S.G.moedas++;return''},
evasao(S,o){if(!S.G.plus)return'Ative o Plus';S.ev=!!o.on;return''},
att(S,o){if(!S.lv.prm)return SEMPRM;const a=troops(S,o.a,UK),raid=o.mode==='raid',tg2=typeof o.tg2==='string'?o.tg2.slice(0,12):'';if(!a||!has(BT.F,o.f))return'Ataque inválido';const tg=typeof o.tg==='string'?o.tg.slice(0,12):'';
  if(o.tv!==undefined){const D=vil(S,o.tv);return!D?'Alvo inválido':whyV(S,D,a)||(sendV(S,D,a,o.f,tg,raid,tg2)?'':'Não deu para atacar')}
  const p=int(o.id,0,199)&&site(S,o.id);return!p||!live(S,p)?'Alvo inválido':why(S,p,a)||(send(S,p,a,o.f,tg==='qu'?'qu':'fo',raid)?'':'Não deu para atacar')},
spy(S,o){if(!S.lv.prm)return SEMPRM;const md=o.md==='ed'?'ed':'rt';if(!int(o.n,1,S.un.esp))return'Treine batedores no Estábulo';if(o.tv!==undefined){const D=vil(S,o.tv);if(!D)return'Alvo inválido';if(S.t<S.G.prot||S.t<D.G.prot)return'Não dá para espionar durante a proteção de iniciante';return scoutV(S,D,md,o.n)?'':'Os batedores já estão a caminho'}const p=int(o.id,0,199)&&site(S,o.id);return p&&live(S,p)&&scout(S,p,md,o.n)?'':'Os batedores já estão a caminho'},
rec(S,o){const m=int(o.i,0,99)&&S.mv[o.i];if(!m||m.k!==o.k||Math.abs(m.tot-o.tot)>1)return'Essa marcha já chegou';return recall(S,o.i)?'':'Já passaram os 90 segundos para cancelar'},
drop(S,o){const s=int(o.id,0,199)&&S.st[o.id];if(!s||s.own!==S.id)return'Este oásis não é desta aldeia';S.st[o.id]={a:{},t:S.t};return''},
fund:(S,o)=>!int(o.x,MN,MX-1)||!int(o.y,MN,MX-1)?'Sítio inválido':whySet(S,o.x,o.y)||(settle(S,o.x,o.y),''),
nome(S,o){const n=typeof o.nome==='string'?o.nome.trim().replace(/\s+/g,' '):'';if(!/^[\p{L}\p{N} ._-]{2,24}$/u.test(n))return'Use de 2 a 24 letras, números, espaço, ponto ou traço';S.n=n;return''},
cart(S,o){const v=vil(S,o.to);if(!v||v===S||!(v.G===S.G||ally(S.G,v.G)))return'Só para aldeias suas ou do aliado';return Array.isArray(o.res)&&o.res.length===4&&o.res.every(n=>int(n,0,1e6))&&cart(S,v,o.res)?'':'Não deu para mandar recursos'},
rota(S,o){const v=vil(S,o.to);if(!S.lv.mercado)return'Construa o Mercado';if(!podeRota(S,v))return'Só para aldeias suas ou do aliado';if(S.rotas.length>=MAXR)return`Cada aldeia tem até ${MAXR} rotas`;
  if(!ROTA_H.includes(o.h)||!Array.isArray(o.res)||o.res.length!==4||!o.res.every(n=>int(n,0,1e6)))return'Rota inválida';const n=o.res.reduce((a,b)=>a+b);if(n<1||n>S.lv.mercado*500)return`As carroças levam até ${S.lv.mercado*500}`;
  S.rotas.push({to:v.id,res:[...o.res],h:o.h,cada:o.h*3600*S.W.speed,prox:S.t,dono:S.G.id});runRotas(S);return''},
unrota(S,o){if(!int(o.i,0,MAXR-1)||S.rotas[o.i]?.to!==o.to)return'Essa rota já foi encerrada';S.rotas.splice(o.i,1);return''},
seen(S,o){const r=S.rep.find(r=>r.id===o.id);if(r)r.seen=1;return''},
heroi(S,o){const G=S.G,n=typeof o.nome==='string'?o.nome.trim().replace(/\s+/g,' '):'';if(G.hero&&vivo(G))return'Você já tem um herói';if(!['inf','arc','cav'].includes(o.u)||S.un[o.u]<1)return'Tenha esse soldado em casa';if(!/^[\p{L}\p{N} ._-]{2,18}$/u.test(n))return'Use de 2 a 18 letras, números, espaço, ponto ou traço';S.un[o.u]--;S.un.her=1;G.hero={n,u:o.u,xp:0};say(S,`${n} agora é o seu herói`);return''},
atributo(S,o){const h=S.G.hero;if(!h||!has(ATR,o.k)||![1,5].includes(o.n)||livres(h)<o.n)return'Sem pontos para isso';h.at??={};h.at[o.k]=(h.at[o.k]||0)+o.n;return''},
aventura(S,o){const h=S.G.hero;if(!h||!S.un.her)return'O herói precisa estar em casa nesta aldeia';if(!S.lv.prm)return SEMPRM;aventuras(S.W);const i=h.av.findIndex(a=>a.id===o.id);if(i<0)return'Essa aventura já passou';if(vida(h,S.t)<15)return'O herói está ferido demais. Espere a vida voltar';
  const av=h.av[i],t=viagem(S,av.d,{her:1}),ang=hs(av.id,S.G.slot,S.map)*6.283;if(h.av.length===AV_MAX)h.avT=S.t+AV_H*3600;h.av.splice(i,1);S.un.her=0;S.mv.push({k:'adv',n:av.id,dif:av.dif,a:{her:1},x:S.x+Math.cos(ang)*av.d,y:S.y+Math.sin(ang)*av.d,left:t,tot:t});return''},
item(S,o){const G=S.G,h=G.hero,k=o.k;if(!h||!has(ITENS,k)||ITENS[k][4]||!tem(G,k))return'Você não tem esse item';
  if(k==='balde'){if(vivo(G))return'O herói não está caído';h.hp=100;h.hpT=S.t;S.un.her=1;say(S,`${h.n} voltou à vida com o Balde da vida`)}
  else{if(!vivo(G))return'O herói está caído';
    if(k==='pocao'){const v=vida(h,S.t);if(v>=100)return'A vida já está cheia';h.hp=Math.min(100,v+30);h.hpT=S.t}
    else if(k==='cesta'){const v=G.vs.find(v=>v.un.her);if(!v)return'O herói precisa estar em casa';if([0,1,2,3].every(i=>v.r[i]>=cap(v,i)))return'Armazém e Celeiro já estão cheios';gain(v,[500,500,500,500])}
    else if(k==='pergaminho')h.xp+=60;
    else{if(!Object.values(h.at||{}).some(n=>n>0))return'Não há pontos para devolver';h.at={}}}
  G.inv[k]--;return''},
reviver(S){const G=S.G;if(!G.hero||vivo(G))return'Não há herói para reviver';const c=custoHeroi(G);if(!can(S,c))return c.some((n,i)=>n>cap(S,i))?'Armazém ou Celeiro pequeno demais':'Faltam recursos';pay(S,c);G.hero.hp=100;G.hero.hpT=S.t;const t=UN.her.s*(1-bon(S,'treino'));S.tr.heroi=[{u:'her',n:1,left:t,per:t}];return''},
atacarArt(S,o){if(!S.lv.prm)return SEMPRM;const x=(S.W.art.l||[]).find(a=>a.id===o.id);if(!x||x.v!=null)return'Esse artefato já não está com os guardiões';const a=troops(S,o.a,UK);if(!a||!sum(a)||!has(BT.F,o.f))return'Ataque inválido';if(S.mv.filter(m=>m.k==='go'||m.k==='back'||m.k==='art').length>2)return'Máximo de 3 marchas por vez';take_(S,a);const t=viagem(S,dist(S,x),a);S.mv.push({k:'art',ar:x.id,a,f:o.f,left:t,tot:t,sent:S.t});return''},
apoio(S,o){if(!S.lv.prm)return SEMPRM;const D=vil(S,o.to);return apoiar(S,D,troops(S,o.a,APOIO))?'':'O reforço só vai para suas aldeias ou para um aliado'},
dispensar(S,o){const x=apoios(S).find(x=>x.v.id===o.from);if(!x)return'Esse reforço já saiu';devolve(x.m);say(x.v,`${S.G.name} mandou seu reforço de volta`);return''},
guerra(S,o){const A=S.G,B=pl(S,o.p);if(!B||B===A)return'Jogador inválido';if(ally(A,B))return'Rompa o pacto primeiro';if(A.war.includes(B.id))return'Vocês já estão em guerra';A.war.push(B.id);B.war.push(A.id);A.asks=A.asks.filter(i=>i!==B.id);B.asks=B.asks.filter(i=>i!==A.id);say(A.vs[0],`Você declarou guerra a ${B.name}`);say(B.vs[0],`${A.name} declarou guerra a você`);carta(B,'Arauto',`${A.name} declarou guerra a você.`);return''},
paz(S,o){const A=S.G,B=pl(S,o.p);if(!B||!A.war.includes(B.id))return'Vocês não estão em guerra';if(A.paz.includes(B.id)){for(const[X,Y]of[[A,B],[B,A]]){X.war=X.war.filter(i=>i!==Y.id);X.paz=X.paz.filter(i=>i!==Y.id)}say(A.vs[0],`Paz feita com ${B.name}`);carta(B,'Arauto',`${A.name} aceitou a paz.`)}else if(!B.paz.includes(A.id)){B.paz.push(A.id);carta(B,'Arauto',`${A.name} propôs paz. Responda na aba Grupo.`)}return''},
protecao(S){const A=S.G;if(A.ext)return'Você já usou o dia extra';if(S.t>=A.prot)return'Sua proteção de iniciante já acabou';A.prot+=DAY;A.ext=true;say(S,`Proteção prolongada até o dia ${dn(A.prot)}`);return''},
carta(S,o){const A=S.G,B=pl(S,o.p),txt=typeof o.txt==='string'?o.txt.trim():'';if(!B||B===A)return'Escolha um jogador';if(!txt||txt.length>500)return'A carta precisa ter de 1 a 500 caracteres';if(A.env?.d!==dn(S.t))A.env={d:dn(S.t),n:0};if(A.env.n>=30)return'Limite de 30 cartas por dia';A.env.n++;carta(B,A.name,txt,{deId:A.id});carta(A,A.name,txt,{para:B.name,seen:1});return''},
lidas(S){for(const c of S.G.cartas)c.seen=1;return''},
especial(S){const A=S.G;if(A.troll)return'Você já recebeu esse reforço';if(!A.vs.some(v=>v.un.inf+v.un.arc+v.un.cav>=20))return'Tenha 20 soldados em casa';A.troll=true;S.bicho=['rato','lobo','gato'][Math.floor(hs(A.slot+3,S.id,S.map)*3)];return''},
pact(S,o){const A=S.G,B=pl(S,o.p);if(!B||B===A)return'Jogador inválido';if(A.war.includes(B.id))return'Vocês estão em guerra: façam a paz primeiro';if(A.ally)return'Você já tem um pacto';if(B.ally)return`${B.name} já tem um pacto`;
  if(A.asks.includes(B.id)){A.ally=B.id;B.ally=A.id;A.asks=[];B.asks=[];say(A.vs[0],`Pacto fechado com ${B.name}`);say(B.vs[0],`${A.name} aceitou o pacto`)}else if(!B.asks.includes(A.id)){B.asks.push(A.id);say(B.vs[0],`${A.name} propôs um pacto`)}return''},
unpact(S){const A=S.G,B=pl(S,A.ally);if(!B)return'Você não tem pacto';A.ally=B.ally=null;A.tr[B.id]=B.tr[A.id]=S.t+DAY/2;for(const[X,Y]of[[A,B],[B,A]])for(const v of X.vs)for(const m of v.mv)if(m.k==='apo'&&m.st&&Y.vs.some(z=>z.id===m.to))devolve(m);say(A.vs[0],`Você rompeu o pacto com ${B.name}`);say(B.vs[0],`${A.name} rompeu o pacto. Ataques liberados em 12 horas`);return''}};
function plan(G){G.W.ev++;const h=hs(Math.floor(G.t)+G.slot*977,G.sq,G.map),d=G.t/DAY,S=G.vs[Math.floor(hs(9+G.slot,G.sq,Math.floor(G.t))*G.vs.length)];G.nr=G.t+(30+h*20)*3600;if(G.raid)return;
  const top=Math.min(5,2+Math.floor(d/6)),c=world(G.map).sites.filter(p=>p.t==='bar'&&live(S,p)&&p.l<=top&&p.l>=top-1).sort((a,b)=>dist(S,a)-dist(S,b)).slice(0,6),p=c[Math.floor(hs(3+G.slot,G.sq,Math.floor(G.t))*c.length)];if(!p)return;
  const f=Math.min(1.35,.5+.035*d)*(S.first?1:.6),b=base(S,p,true),t=Math.max(4*3600,dist(S,p)/4*3600),a=vec(k=>[k,Math.ceil(b[k]*f)]);if(p.l>3)a.ari=p.l-2;G.raid={id:p.id,v:S.id,a,left:t,tot:t};say(S,`${p.n} marcha contra ${S.n}`)}
// ===== herói: um soldado nomeado, um por jogador =====
const ATR={forca:['Força','+2% de força do herói e menos dano nas aventuras'],ataque:['Ataque','+0,2% de ataque ao exército que vai com ele'],defesa:['Defesa','+0,2% de defesa ao exército que está com ele'],recursos:['Recursos','+12 de cada recurso por hora na aldeia em que está']},AV_H=8,AV_MAX=3,PTS=4;
const livres=h=>PTS*nivel(h)-Object.values(h.at||{}).reduce((a,b)=>a+b,0);
const vida=(h,t)=>Math.min(100,Math.floor((h.hp??100)+Math.max(0,t-(h.hpT??t))/DAY*20));
// itens do herói: só saem em aventuras. [ícone, nome, o que faz, peso no sorteio, permanente]
const ITENS={pocao:['🧪','Poção de cura','Recupera 30 de vida.',40],balde:['🪣','Balde da vida','Revive o herói caído na hora, sem custo, com a vida cheia.',8],
  cesta:['🧺','Cesta de provisões','+500 de cada recurso na aldeia em que o herói está.',22],pergaminho:['📜','Pergaminho de treino','+60 de experiência.',14],livro:['📘','Livro da sabedoria','Devolve os pontos para distribuir de novo.',6],
  capitao:['⛑️','Elmo do capitão','Treino no Quartel 5% mais rápido na aldeia em que o herói está.',3,1],ginete:['🐎','Elmo do ginete','Treino no Estábulo 5% mais rápido na aldeia em que o herói está.',3,1],
  botas:['🥾','Botas do andarilho','Sozinho, o herói anda 10% mais rápido.',4,1],elmo:['🪖','Elmo de couro','Perde 15% menos vida nas aventuras.',3,1],bolsa:['👜','Bolsa funda','+15% nos recursos achados em aventuras.',3,1]};
const tem=(G,k)=>G.inv?.[k]||0;
function sorteiaItem(r){let n=r*Object.values(ITENS).reduce((a,x)=>a+x[3],0);for(const k in ITENS)if((n-=ITENS[k][3])<0)return k;return'pocao'}
// aventuras: uma nova a cada 8 horas, até 3 esperando
function aventuras(W){let mudou=false;for(const G of W.players){const h=G.hero;if(!h)continue;h.av??=[];h.na??=0;
  const nova=()=>{const n=++h.na,x=i=>hs(G.slot*131+n,i,W.map);h.av.push({id:n,d:2+Math.floor(x(1)*7),dif:x(2)<.3?1:0});mudou=true};
  if(h.avT===undefined){while(h.av.length<AV_MAX)nova();h.avT=W.t+AV_H*3600}
  while(W.t>=h.avT){if(h.av.length<AV_MAX)nova();h.avT+=AV_H*3600}}return mudou}
function chegaAventura(S,m){const G=S.G,h=G.hero;if(!h)return;const x=i=>hs(m.n*977+G.slot,i,S.map),f=h.at?.forca||0,vi=vida(h,S.t),
  dano=Math.round((m.dif?25+x(1)*30:8+x(1)*17)*(1-Math.min(.6,f*.012))*(tem(G,'elmo')?.85:1));
  if(dano>=vi){h.hp=0;h.hpT=S.t;say(S,`${h.n} não voltou da aventura`);carta(G,'Aventura',`${h.n}, o seu herói, caiu na aventura. Você pode revivê-lo numa aldeia.`);return}
  h.hp=vi-dano;h.hpT=S.t;const antes=nivel(h),m3=m.dif?3:1,q=x(2),a={her:1};let xp=(15+Math.floor(x(3)*20))*m3,loot=null,achou;
  if(q<.5){loot=[0,1,2,3].map(i=>Math.round((80+x(4+i)*170)*m3*(tem(G,'bolsa')?1.15:1)/10)*10);achou=`${loot.reduce((p,n)=>p+n)} recursos`}
  else if(q<.75){const u=['inf','arc','cav'][Math.floor(x(8)*3)],n=Math.round((m.dif?8+x(9)*12:3+x(9)*5)*(u==='cav'?.5:1));a[u]=n;achou=`${n} ${UN[u].n.toLowerCase()} que se juntaram a ele`}
  else if(q<.9){const n=m.dif?2:1;G.moedas+=n;achou=`${n} ${n>1?'moedas':'moeda'}`}
  else{xp*=2;achou='um velho mestre, que ensinou o dobro'}
  h.xp+=xp;if(x(10)<(m.dif?.6:.3)){let k=sorteiaItem(x(11));if(ITENS[k][4]&&tem(G,k))k='pocao';(G.inv??={})[k]=tem(G,k)+1;achou+=` e o item ${ITENS[k][1]}`}S.mv.push({k:'back',av:1,a,loot,x:m.x,y:m.y,left:m.tot,tot:m.tot});
  carta(G,'Aventura',`${h.n} achou ${achou}. Ganhou ${xp} de experiência e perdeu ${dano} de vida.${nivel(h)>antes?` Chegou ao nível ${nivel(h)}.`:''}`)}
const heroi=G=>G.hero&&{u:G.hero.u,l:nivel(G.hero),at:{...G.hero.at}},nivel=h=>Math.min(20,Math.floor(Math.sqrt(h.xp/8)));
const vivo=G=>G.vs.some(v=>cntU(v,'her')>0),custoHeroi=G=>[300,320,350,250].map(c=>Math.round(c*(1+.25*nivel(G.hero))/5)*5);
function donoHeroi(D,dd){const i=dd.gr.findIndex(g=>g.her);return i<0?undefined:heroi(i?dd.sup[i-1].v.G:D.G)}
const mortos=(r,i)=>Math.max(0,sum(r.a[i])-sum(r.z[i]));
// placar: inimigos derrubados atacando e defendendo (os reforços dividem os pontos pela tropa que tinham)
function pontosDef(D,dd,perdas){const t=sum(dd.tot);if(!t)return;dd.gr.forEach((g,i)=>{const G=i?dd.sup[i-1].v.G:D.G;G.pd+=Math.round(perdas*sum(g)/t)})}
function xp(G,a,r,inimigo,fx){if(!a.her||!G.hero)return;const antes=nivel(G.hero);G.hero.xp+=mortos(r,inimigo);if(!r.z[1-inimigo].her)fx?.push(`${G.hero.n}, o herói, caiu em combate.`);else if(nivel(G.hero)>antes)fx?.push(`${G.hero.n} chegou ao nível ${nivel(G.hero)}.`)}
function xpGrupo(D,dd,sobr,perdas){dd.gr.forEach((g,i)=>{const G=i?dd.sup[i-1].v.G:D.G;if(g.her&&G.hero){G.hero.xp+=perdas;if(!sobr.her)carta(G,'Sentinelas',`${G.hero.n}, o seu herói, caiu defendendo ${D.n}.`)}})}
const xpDefesa=(D,dd,r)=>xpGrupo(D,dd,r.z[1],mortos(r,0)),xpRaid=(S,dd,r)=>xpGrupo(S,dd,r.z[0],mortos(r,1));
// ===== artefatos, como no Travian =====
const ART_DIAS=7,ART_ESPERA=DAY,ART_TES=[5,10,10],ART_GUARDA=[3,5,6],ART_CAT=[8,17,22],ART_MULT=[1.2,2,3],ART_PISO=[80,150,220],ART_TAM=['pequeno','grande','único'],ART_MAX=2;
const ART={bota:{n:'Botas do Mensageiro',d:f=>`Tropas andam ${String(1+2*f).replace('.',',')}x mais rápido`},dieta:{n:'Caldeirão sem Fundo',d:f=>`Tropas comem ${f*100}% menos trigo`},treino:{n:'Tambor de Guerra',d:f=>`Tropas treinam em ${f*100}% menos tempo`},forte:{n:'Escudo dos Antigos',d:f=>`Defesa ${f*100}% mais resistente`},aguia:{n:'Olhos de Águia',d:()=>'Batedores 3x mais fortes e o Ponto de Reunião mostra os tipos de tropa de todo ataque'},planta:{n:'Planta da Maravilha',d:()=>'Permite à sua aliança construir a Maravilha'}};
const PLANTA_DIAS=7,artF=a=>a.sz===2?.5:.25,artNome=a=>a.k==='planta'?ART[a.k].n:`${ART[a.k].n} (${ART_TAM[a.sz]})`,artDe=(W,v)=>(W.art?.l||[]).find(a=>a.v===v);
// o pequeno vale na aldeia da Tesouraria; o grande e o único, na conta toda. Efeitos iguais não somam
function bon(S,k){let m=0;for(const a of S.W.art?.l||[]){if(a.k!==k||a.v==null||S.t<a.on)continue;if(a.sz){const v=vil(S,a.v);if(!v||v.G!==S.G)continue}else if(a.v!==S.id)continue;m=Math.max(m,artF(a))}return m}
const olhos=S=>bon(S,'aguia')?3:1;
// herói sozinho: 10% mais rápido que a cavalaria se for a pé, 20% se for montado
const soHeroi=a=>a.her>0&&!Object.keys(a).some(k=>k!=='her'&&a[k]>0);
const viagem=(S,d,a)=>(soHeroi(a)&&S.G.hero?d/(SPD.cav*(S.G.hero.u==='cav'?1.2:1.1)*(tem(S.G,'botas')?1.1:1))*3600:trip(d,a))/(1+2*bon(S,'bota'));
const MILI=['inf','arc','cav','ari','cat'];
// os guardiões são medidos pelos 3 maiores exércitos no dia em que os artefatos surgem
const mediaExercitos=W=>{const l=W.players.map(G=>G.vs.reduce((t,v)=>t+MILI.reduce((q,k)=>q+v.un[k]+away(v,k),0),0)).sort((a,b)=>b-a).slice(0,3);return l.reduce((a,b)=>a+b,0)/(l.length||1)};
const guarda=(W,sz)=>{const q=Math.round(Math.max(ART_PISO[sz],mediaExercitos(W)*ART_MULT[sz]));return{inf:Math.round(q*.45),arc:Math.round(q*.35),cav:Math.round(q*.2)}};
const longe=(W,l,x,y,m)=>!world(W.map).sites.some(p=>p.x===x&&p.y===y)&&![...W.players.flatMap(p=>p.vs),...homes(W.map)].some(v=>Math.max(Math.abs(v.x-x),Math.abs(v.y-y))<2)&&!l.some(a=>Math.max(Math.abs(a.x-x),Math.abs(a.y-y))<m);
function sortear(W,l,r,raio){let x=0,y=0;for(let j=0;j<4000;j++){x=Math.floor(r()*SZ);y=Math.floor(r()*SZ);if(Math.hypot(x-10,y-10)<=raio+j/300&&longe(W,l,x,y,j<2000?3:1))break}return{x,y}}
function surgirPlantas(W){const l=W.art.l,r=rnd(W.map+9191);for(let i=0;i<2;i++){const g=guarda(W,1);l.push({id:l.length+1,k:'planta',sz:1,...sortear(W,l,r,5),v:null,on:0,g,a:{...g},t:W.t})}
  W.art.plantas=true;W.ev++;for(const G of W.players)carta(G,'Arauto','As Plantas da Maravilha apareceram. Quem as conquistar poderá erguer a Maravilha.')}
// fim do mundo: quem leva a Maravilha ao nível 10 vence, junto com quem tem pacto
function fim(S){const W=S.W,G=S.G,al=W.players.find(p=>p.id===G.ally),melhor=k=>{const p=[...W.players].sort((a,b)=>b[k]-a[k])[0];return p&&p[k]?{n:p.name,v:p[k]}:null},h=W.players.filter(p=>p.hero).sort((a,b)=>b.hero.xp-a.hero.xp)[0];
  W.fim={t:W.t,aldeia:S.n,dono:G.name,aliado:al&&al.ally===G.id?al.name:null,atacante:melhor('pa'),defensor:melhor('pd'),heroi:h?{n:h.hero.n,dono:h.name,nivel:nivel(h.hero)}:null};W.ev++;
  for(const p of W.players)carta(p,'Arauto',`A Maravilha chegou ao nível ${MAX}. O mundo acabou: ${G.name}${W.fim.aliado?` e ${W.fim.aliado}`:''} venceram.`)}
function surgir(W){const n=W.map%10;
  const tam=[...Array(Math.max(2,Math.round(n*2/3))).fill(0),...Array(Math.max(1,Math.round(n/6))+1).fill(1)],ks=['bota','dieta','treino','forte'],r=rnd(W.map+4242),l=[];
  tam.forEach((sz,i)=>{const g=guarda(W,sz);l.push({id:i+1,k:i===tam.length-1?'aguia':ks[i%ks.length],sz,...sortear(W,l,r,sz?4:7),v:null,on:0,g,a:{...g},t:W.t})});
  W.art.l=l;W.ev++;for(const G of W.players)carta(G,'Arauto','Os artefatos surgiram no mundo. Veja no Mapa onde estão os guardiões.')}
// guardiões feridos se recuperam em 3 dias
const guardiao=(S,x)=>vec(k=>[k,Math.round((x.a[k]||0)+Math.max(0,(x.g[k]||0)-(x.a[k]||0))*Math.min(1,(S.t-x.t)/(3*DAY)))]);
const semTes=(S,x)=>{const G=S.G;return S.lv.tes<ART_TES[x.sz]?`a sua Tesouraria em ${S.n} precisa do nível ${ART_TES[x.sz]}`:artDe(S.W,S.id)?`a Tesouraria de ${S.n} já guarda um artefato`:(S.W.art.l||[]).filter(a=>a.v!=null&&vil(S,a.v)?.G===G).length>=ART_MAX?`cada jogador guarda no máximo ${ART_MAX} artefatos`:''};
function capturar(S,x,A,extra,fx){const w=!A.her?'o seu herói precisa ir no ataque e sobreviver':extra||semTes(S,x);if(w){fx.push(`Você não levou ${artNome(x)}: ${w}.`);return false}
  x.v=S.id;x.on=S.t+ART_ESPERA;delete x.a;delete x.g;fx.push(`${S.G.hero.n} capturou ${artNome(x)}! O poder desperta em 1 dia.`);for(const G of S.W.players)carta(G,'Arauto',`${S.G.name} capturou ${artNome(x)}.`);return true}
function chegaArt(S,m){const x=(S.W.art.l||[]).find(a=>a.id===m.ar),volta=a=>{if(sum(a))S.mv.push({k:'back',ar:m.ar,a,left:m.tot,tot:m.tot})};if(!x||x.v!=null){volta(m.a);return}
  const foe=guardiao(S,x),seed=Math.floor(hs(x.id+900,S.sq,S.map+Math.floor(S.t))*1e9),fx=[],nome=`Guardiões de ${artNome(x)}`;
  let r;if(!sum(foe))r={w:0,z:[m.a,foe],a:[m.a,foe],g:'campo',s:null};else r=clash({tribe:S.tribe,army:m.a,form:m.f,hr:m.a.her&&heroi(S.G)},{tribe:'bar',army:foe,form:FK[Math.floor(hs(seed,1,2)*3)],hx:1+.04*ART_GUARDA[x.sz]},world(S.map).ter(x.x,x.y),seed);
  const A={...r.z[0]};xp(S.G,m.a,r,1,fx);S.G.pa+=mortos(r,1);x.a=r.z[1];x.t=S.t;
  if(r.w===0)capturar(S,x,A,(A.cat||0)>=ART_CAT[x.sz]?'':`faltaram catapultas para derrubar a Tesouraria deles (precisa de ${ART_CAT[x.sz]} sobreviventes)`,fx);
  report(S,{...r,em:{x:x.x,y:x.y},who:nome,loot:null,fx});say(S,`${r.w?'Derrota contra':'Vitória contra'} os ${nome}`);volta(A)}
// ===== dica do momento =====
function tip(S){if(S.G.inc?.some(i=>i.to===S.id))return'Outro jogador está vindo te atacar. Decida logo: treinar e defender, ou tirar tropas e recursos daqui.';const r=rate(S),n=home(S),lo=[0,1,2,3].filter(i=>S.r[i]>=cap(S,i)-1);
  if(S.G.raid?.v===S.id)return n<sum(S.G.raid.a)?'Vem ataque aí e eles são mais que você. Treine o que der, deixe as tropas em casa e gaste os recursos antes que levem.':'Vem ataque aí. Mantenha as tropas em casa até a luta acabar.';
  if(r[3]<0)return'Seu trigo está caindo. Evolua a Fazenda antes de treinar mais gente.';
  if(lo.length>1)return`${RN[lo[0]]} e ${RN[lo[1]].toLowerCase()} estão cheios e se perdendo. Gaste numa obra ou evolua o ${lo.includes(3)&&lo.length<3?'Celeiro':'Armazém'}.`;
  if(lo.length)return`${RN[lo[0]]} no limite: tudo que passar se perde. ${S.lv.mercado?'Troque no Mercado ou gaste numa obra.':'Gaste numa obra.'}`;
  if(!S.q.length)return'Ninguém está construindo. Deixe sempre uma obra andando, e as demoradas para a hora de dormir.';
  if(S.lv.sede<3)return'No começo, evolua os quatro campos de recursos juntos. Produção cedo rende a partida toda.';
  if(!S.voc)return'Toque na Sede e escolha a vocação. Fartura ajuda quem está começando.';
  if(!S.lv.quartel)return'Construa o Quartel. Os bárbaros começam a atacar no dia 5.';
  if(n<15)return'Junte uns 15 soldados antes do primeiro ataque.';
  if(!owned(S).length&&oasMax(S))return'Você já pode dominar um oásis. Comece pelo nível 1 do recurso que mais falta.';
  if(S.lv.muralha<S.lv.sede-3)return'Sua Muralha ficou para trás. Cada nível poupa soldados na defesa.';
  if(S.un.col>=3)return'Seus colonizadores estão prontos. Abra o Mapa e toque num sítio vazio para fundar outra aldeia.';
  if(S.un.lid)return'Leve o líder com escolta forte. Se ele morrer, você perde tudo o que gastou nele.';
  if(S.lv.sede>=7&&!S.lv.residencia)return'Construa a Residência para treinar colonizadores e fundar outra aldeia.';
  return'Nunca mande todo o exército de uma vez. Deixe sempre gente em casa para defender.'}
const GUIDE=[['Moedas e Plus',['Cada jogador tem 1.000 moedas. O Plus custa 100 e vale até o fim da rodada.','Com o Plus, suas tropas se escondem antes de um ataque e voltam depois. Os recursos ainda podem ser saqueados.','A fila do Plus guarda até 10 obras por aldeia, 1 moeda cada. Elas começam sozinhas quando houver vaga e recursos.']],['Primeiros dias',['Evolua Bosque, Barreiro, Mina e Fazenda até o nível 3 antes de gastar com tropas.','Siga o objetivo no quadro branco: o prêmio paga boa parte da próxima obra.','A fila aceita duas obras. Antes de sair, deixe a mais demorada por último.','Construa o Ponto de Reunião: sem ele nenhuma tropa sai da aldeia.','Os bárbaros só atacam a partir do dia 5. Use esse tempo para levantar o Quartel e a Muralha.']],
['Trigo e exército',['Cada soldado come para sempre, até durante a marcha. Antes de treinar, veja quanto trigo sobra por hora.','Lanceiro vence cavaleiro, cavaleiro vence arqueiro e arqueiro vence lanceiro. Misture os três.','Se o trigo acabar, um soldado deserta a cada 10 minutos.']],
['Atacar bem',['Com Quartel 5 e Estábulo 3 você treina batedores no Estábulo. Eles mostram o alvo antes de você arriscar o exército.','Ataque com pelo menos o dobro de soldados. Com vantagem pequena, você vence e perde metade.','Na floresta, flechas e cavalos rendem menos. Em campo aberto, a cavalaria bate mais.','O exército anda na velocidade do mais lento. Leve aríete e catapulta só quando precisar.']],
['Defender',['Perdeu a defesa? Levam até 60% dos recursos. Gaste tudo antes de o ataque chegar.','Tropa fora de casa não defende. Você pode recuar uma marcha que ainda não chegou.','A formação de defesa fica no painel da Muralha.','Deixe batedores em casa: eles barram batedores inimigos e avisam que você foi espionado.']],
['Crescer',['Sede 7 libera a Residência. Três colonizadores fundam uma aldeia num sítio vazio.','Escolha o terreno: floresta dá 20% a mais de madeira, neve de ferro e campo de trigo.','Para conquistar um clã: derrube o Fortim com catapultas e depois ataque várias vezes com o líder até a lealdade zerar.','A lealdade sobe 1 ponto por hora. Conquiste clãs perto de casa, para voltar logo.']],
['Herói',['Toque em um soldado em casa, na aba Aldeia, e dê um nome a ele: é o seu herói. Só há um por jogador.','O herói ganha experiência a cada inimigo derrotado nas lutas em que participa. Cada nível o deixa mais forte e dá +1% de ataque e defesa ao exército que vai com ele, até o nível 20.','Cada nível dá 4 pontos para distribuir em Força, Ataque, Defesa e Recursos.','Sozinho, o herói a pé anda 10% mais rápido que a cavalaria; o herói montado, 20%.','Uma aventura nova aparece a cada 8 horas (até 3 esperando). Ele ganha experiência e prêmios, mas perde vida, que volta 20 por dia. Sem vida, ele cai.','Aventuras podem render itens, guardados no inventário: poção de cura, balde da vida e outros. Não há leilão nem troca.','Se cair, pode ser revivido com o mesmo nome, nível e pontos.']],
['Artefatos',['No dia 7 depois desta atualização surgem artefatos guardados no mapa. Os guardiões são medidos pelos 3 maiores exércitos.','Para capturar: Tesouraria nível 5 (pequeno) ou 10 (grande) e vazia, ataque normal com o herói, catapultas suficientes e vitória.','Pequeno vale na aldeia onde está guardado. O grande vale na conta toda. O poder desperta 1 dia após a captura.','Outro jogador pode roubar: precisa vencer com o herói e derrubar a sua Tesouraria até o nível 0.']],
['Maravilha e fim do mundo',['7 dias depois dos artefatos surgem 2 Plantas da Maravilha, guardadas como artefatos grandes (Tesouraria 10).','Com uma Planta na sua aliança, construa a Maravilha em uma aldeia (Sede 8). Os inimigos podem derrubá-la com catapultas.','Quem levar a Maravilha ao nível 10 vence, junto com o aliado do pacto, e o mundo acaba.']],
['Jogar com o grupo',['Nos primeiros 5 dias ninguém pode atacar outro jogador. Quem está protegido também não ataca.','Um pacto vale entre dois jogadores: vocês não se atacam e podem trocar recursos. Romper leva 12 horas.','Sua primeira aldeia nunca é conquistada, mas pode ser saqueada. As outras podem trocar de dono.','Para conquistar a aldeia de alguém, derrube a Residência com catapultas e ataque com o líder.','Antes de brigar com um jogador, mande batedores: para recursos e tropas ou para defesas e tropas. Se o alvo tiver batedores, você pode perdê-los.']]];



const te = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const token = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async t => hex(await crypto.subtle.digest('SHA-256', te.encode(t)));
async function lock(pass, salt) {
  const k = await crypto.subtle.importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode(salt), iterations: 100000 }, k, 256));
}
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return !d };
const okName = n => typeof n === 'string' && /^[\p{L}\p{N}][\p{L}\p{N} _-]{0,12}[\p{L}\p{N}]$/u.test(n);
const okPass = p => typeof p === 'string' && p.length >= 8 && p.length <= 72;
const okCode = c => typeof c === 'string' && /^[\p{L}\p{N} _-]{4,30}$/u.test(c);
const SESS = 60 * 86400e3, HARD = 10, WAIT = 10 * 60e3;

// trégua combinada pelo grupo: o mundo congela neste intervalo (horário de Boa Vista, UTC-4)
const PAUSA = [Date.parse('2026-12-31T12:00:00-04:00'), Date.parse('2027-01-02T00:00:00-04:00')];
const parado = (de, ate) => Math.max(0, Math.min(ate, PAUSA[1]) - Math.max(de, PAUSA[0]));
// combinado pelo grupo: ninguém deserta de fome antes deste horário
const FOME = Date.parse('2027-01-03T07:00:00-04:00');
const congelado = () => Date.now() >= PAUSA[0] && Date.now() < PAUSA[1];

export class Mundo extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.C = await ctx.storage.get('contas') || { code: null, adm: null, acc: {}, ses: {}, n: 1 };
      const w = await ctx.storage.get('mundo'); this.W = w ? bind(JSON.parse(w)) : null; this.saved = Date.now(); this.bad = new Map();
      // correção única: o Joker prolongou a proteção sem querer (o dia extra volta a ficar disponível)
      for (const G of this.W?.players || []) if (G.name.toLowerCase().includes('joker') && G.ext && !G.extFix) { G.prot -= DAY; G.ext = false; G.extFix = true }
    });
  }
  // avança o mundo até agora
  async run(force) {
    const W = this.W, now = Date.now(); if (!W) return;
    const ev = W.ev;
    // o horário em tempo do mundo (W.t), contando a partir do último avanço
    if (W.start && !W.fomeAte && W.last < FOME) W.fomeAte = W.t + (FOME - W.last - parado(W.last, FOME)) / 1000 * W.speed;
    if (W.start && !W.fim && now > W.last) { const dt = (now - W.last - parado(W.last, now)) / 1000 * W.speed; if (dt > 0) adv(W, dt); W.last = now }
    if (W.start && !W.fim) await this.reforco();
    if (W.start && !W.fim && aventuras(W)) W.ev++;
    if (force || W.ev !== ev || now - this.saved > 600e3) await this.keep();
  }
  // reforço dado pelo dono do jogo: entra uma vez na fila da primeira aldeia; sem o prédio, a leva espera ele existir
  async reforco() {
    const W = this.W, feito = this.C.ref ??= {}; let novo = false;
    // [nome do jogador, marca do lote, tropas]
    for (const [nome, marca, lote] of [['ferbs', '', [['inf', 70], ['arc', 50], ['cav', 40], ['ari', 30]]], ['cdc fumante', 'cdc:', [['inf', 228], ['arc', 78], ['esp', 22]]], ['brutos', 'brutos:', [['inf', 100], ['arc', 100], ['cat', 40]]], ['ferbs', 'ferbs2:', [['inf', 250], ['arc', 200], ['cav', 80]]]]) {
      const G = W.players.find(p => p.name.trim().replace(/\s+/g, ' ').toLowerCase() === nome); if (!G) continue;
      const v = G.vs.find(x => x.first) || G.vs[0];
      for (const [u, n] of lote) {
        const b = UN[u].b; if (feito[marca + u] || !v.lv[b]) continue;
        const per = utime(v, u); (v.tr[b] ??= []).push({ u, n, left: per, per }); feito[marca + u] = 1; novo = true;
      }
    }
    // Residência 5 na aldeia de menor população e 3 colonizadores na fila dela
    for (const nome of ['brutos', 'ferbs']) {
      const G = W.players.find(p => p.name.trim().toLowerCase() === nome); if (!G || feito[nome + ':col']) continue;
      const v = [...G.vs].sort((a, b) => pop(a) - pop(b))[0];
      v.lv.residencia = Math.max(v.lv.residencia, 5);
      const per = utime(v, 'col'); (v.tr.residencia ??= []).push({ u: 'col', n: 3, left: per, per }); feito[nome + ':col'] = 1; novo = true;
    }
    if (novo) { W.ev++; await this.ctx.storage.put('contas', this.C) }
  }
  async keep() {
    const W = this.W, s = JSON.stringify(W); this.saved = Date.now(); await this.ctx.storage.put('mundo', s);
    const d = Math.floor(this.saved / 86400e3); if (W.bk !== d) { W.bk = d; await this.ctx.storage.put('copia' + d % 3, s) }
    if (W.start && !W.fim) { let t = this.saved + Math.max(5, nextStop(W) / W.speed + .5) * 1000; if (t > PAUSA[0] && this.saved < PAUSA[1]) t += PAUSA[1] - Math.max(PAUSA[0], this.saved); await this.ctx.storage.setAlarm(t) }
  }
  async alarm() { await this.run(true) }
  account(name) { const k = name.toLocaleLowerCase('pt-BR'); return Object.values(this.C.acc).find(a => a.name.toLocaleLowerCase('pt-BR') === k) }
  async login(id, extra = {}) {
    const t = token(32), now = Date.now(), S = this.C.ses; for (const h in S) if (S[h].exp < now) delete S[h];
    S[await sha(t)] = { id, exp: now + SESS }; await this.ctx.storage.put('contas', this.C);
    return { body: this.view(id), cookie: `sessao=${t}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESS / 1000}` };
  }
  // o que cada jogador pode ver: tudo dele, e só o que é público dos outros
  view(id) {
    const W = this.W, G = W.players.find(p => p.id === id), adm = this.C.adm === id; if (!G) return { erro: 'Sua conta não está nesta rodada.' };
    const { nr, ...eu } = G, mine = new Set(G.vs.map(v => v.id)), st = {};
    for (const i in W.st) { const o = W.st[i], p = {}; for (const k of ['own', 'vil', 'loy', 'lt']) if (o[k] !== undefined) p[k] = o[k]; if (Object.keys(p).length) st[i] = p }
    const inc = W.players.filter(p => p !== G).flatMap(p => p.vs.flatMap(v => v.mv.filter(m => m.k === 'go' && mine.has(m.tv)).map(m => ({ de: p.name, from: v.id, fn: v.n, to: m.tv, left: m.left, tot: m.tot, ...((G.vs.find(x => x.id === m.tv).lv.prm > Object.values(m.a).reduce((a, b) => a + b, 0) || bon(G.vs.find(x => x.id === m.tv), 'aguia')) ? { ks: Object.keys(m.a).filter(k => m.a[k] > 0) } : {}) }))));
    return {
      eu, inc, adm, aliado: (a => a ? { n: a.name, h: a.hist || [] } : null)(W.players.find(p => p.id === G.ally && p.ally === G.id)), pausa: Date.now() < PAUSA[1] ? { ini: PAUSA[0], fim: PAUSA[1], agora: Date.now() } : null, apoio: W.players.filter(p => p !== G).flatMap(p => p.vs.flatMap(v => v.mv.filter(m => m.k === 'apo' && m.st && mine.has(m.to)).map(m => ({ de: p.name, from: v.id, to: m.to, a: m.a })))), W: {
        t: W.t, fomeAte: W.fomeAte, bg: W.bg, art: W.art, fim: W.fim, map: W.map, speed: W.speed, start: W.start, st, sq: 0, cod: adm ? this.C.code : undefined,
        players: W.players.filter(p => p !== G).map(p => ({ id: p.id, name: p.name, tribe: p.tribe, slot: p.slot, prot: p.prot, pa: p.pa, pd: p.pd, hero: p.hero && { n: p.hero.n, xp: p.hero.xp }, ally: p.ally, war: p.war, pedi: p.asks.includes(id), pediPaz: p.paz.includes(id), vs: p.vs.map(v => ({ id: v.id, n: v.n, x: v.x, y: v.y, first: v.first, bo: v.bo, pop: pop(v) })) }))
      }
    };
  }
  async who(req) {
    const t = /(?:^|;\s*)sessao=([0-9a-f]{64})/.exec(req.headers.get('cookie') || '')?.[1]; if (!t) return null;
    const h = await sha(t), s = this.C.ses[h]; return s && s.exp > Date.now() && this.C.acc[s.id] ? { id: s.id, h } : null;
  }
  blocked(k) { const b = this.bad.get(k); return b && b.n >= HARD && Date.now() - b.t < WAIT }
  miss(k) { const b = this.bad.get(k), now = Date.now(); if (this.bad.size > 5000) this.bad.clear(); this.bad.set(k, b && now - b.t < WAIT ? { n: b.n + 1, t: now } : { n: 1, t: now }) }
  async addAccount(o) {
    const id = 'j' + this.C.n++, salt = token(16); const hash = await lock(o.senha, salt);
    if (this.account(o.nome)) return null;
    if (!newPlayer(this.W, id, o.nome, o.tribo)) return null;
    this.C.acc[id] = { id, name: o.nome, tribe: o.tribo, salt, hash }; return id;
  }
  async fetch(req) {
    const send = (b, st = 200, ck) => new Response(JSON.stringify(b), { status: st, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...(ck ? { 'set-cookie': ck } : {}) } });
    let o; try { const t = await req.text(); if (t.length > 4000) throw 0; o = JSON.parse(t); if (!o || typeof o !== 'object') throw 0 } catch { return send({ erro: 'Pedido inválido' }, 400) }
    const ip = 'ip:' + (req.headers.get('cf-connecting-ip') || '?'), C = this.C;
    await this.run();
    if (o.a === 'info') return send({ criado: !!C.adm, n: this.W ? this.W.map % 10 : 0, jogadores: this.W?.players.length || 0, vagas: this.W ? this.W.map % 10 - this.W.players.length : 0 });
    if (o.a === 'fundar' || o.a === 'criar') {
      if (this.blocked(ip)) return send({ erro: 'Muitas tentativas. Espere 10 minutos.' });
      if (o.a === 'fundar' ? C.adm : !C.adm) return send({ erro: o.a === 'fundar' ? 'Este mundo já tem dono. Recarregue a página.' : 'O mundo ainda não foi criado.' });
      if (!okName(o.nome)) return send({ erro: 'O nome precisa ter de 2 a 14 letras ou números.' });
      if (!okPass(o.senha)) return send({ erro: 'A senha precisa ter pelo menos 8 letras.' });
      if (o.tribo !== 'vik' && o.tribo !== 'rom') return send({ erro: 'Escolha uma tribo.' });
      if (!okCode(o.codigo)) return send({ erro: 'O código precisa ter de 4 a 30 letras ou números.' });
      if (o.a === 'criar') {
        if (o.codigo.toLowerCase() !== C.code.toLowerCase()) { this.miss(ip); return send({ erro: 'Código do grupo errado.' }) }
        if (this.account(o.nome)) return send({ erro: 'Esse nome já existe. Escolha outro.' });
        if (this.W.players.length >= this.W.map % 10) return send({ erro: 'As vagas acabaram.' });
      } else {
        if (!int(o.n, 2, 8) || ![1, 3].includes(o.speed)) return send({ erro: 'Configuração inválida.' });
        C.adm = 'j' + C.n; C.code = o.codigo; this.W = bind(newWorld(Math.floor(Math.random() * 1e7) + 1, o.n, o.speed));
      }
      const id = await this.addAccount(o); if (!id) return send({ erro: 'Não deu para criar a conta. Tente outro nome.' });
      await this.keep(); const r = await this.login(id); return send(r.body, 200, r.cookie);
    }
    if (o.a === 'entrar') {
      const nm = typeof o.nome === 'string' ? o.nome.trim() : '', k = 'n:' + nm.toLowerCase().slice(0, 20); if (this.blocked(ip) || this.blocked(k)) return send({ erro: 'Muitas tentativas. Espere 10 minutos.' });
      const a = this.account(nm), h = okPass(o.senha) ? await lock(o.senha, a?.salt || 'x') : ''; if (!a || !same(h, a.hash)) { this.miss(ip); this.miss(k); return send({ erro: 'Nome ou senha errados.' }, 401) }
      this.bad.delete(k); const r = await this.login(a.id); return send(r.body, 200, r.cookie);
    }
    const me = await this.who(req); if (!me) return send({ erro: 'Entre de novo.' }, 401);
    const W = this.W, G = W.players.find(p => p.id === me.id), adm = C.adm === me.id;
    if (o.a === 'sair') { delete C.ses[me.h]; await this.ctx.storage.put('contas', C); return send({ ok: 1 }, 200, 'sessao=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0') }
    if (o.a === 'op') {
      if (!W.start) return send({ erro: 'A rodada ainda não começou.' });
      if (congelado() && !['seen', 'lidas'].includes(o.op)) return send({ ...this.view(me.id), erro: 'Trégua: o mundo está congelado.' });
      if (W.fim && !['seen', 'lidas', 'carta'].includes(o.op)) return send({ erro: 'O mundo acabou.', ...this.view(me.id) });
      const S = G?.vs.find(v => v.id === o.v); if (!S || !Object.hasOwn(OPS, o.op)) return send({ erro: 'Essa aldeia não é mais sua.', ...this.view(me.id) });
      const erro = OPS[o.op](S, o.o && typeof o.o === 'object' ? o.o : {}); if (!erro) await this.keep(); return send({ ...this.view(me.id), ...(erro ? { erro } : {}) });
    }
    if (o.a === 'tribo' && !W.start && (o.tribo === 'vik' || o.tribo === 'rom')) { G.tribe = C.acc[me.id].tribe = o.tribo; await this.keep(); await this.ctx.storage.put('contas', C) }
    if (['iniciar', 'senha', 'reiniciar'].includes(o.a)) {
      if (!adm) return send({ erro: 'Só o administrador pode fazer isso.' });
      if (o.a === 'iniciar' && !W.start) { W.start = W.last = Date.now(); await this.keep() }
      if (o.a === 'senha') { const a = C.acc[String(o.p)]; if (!a || a.id === me.id) return send({ erro: 'Jogador inválido' }); const p = token(5); a.salt = token(16); a.hash = await lock(p, a.salt); for (const h in C.ses) if (C.ses[h].id === a.id) delete C.ses[h]; await this.ctx.storage.put('contas', C); return send({ ...this.view(me.id), senha: p, nome: a.name }) }
      if (o.a === 'reiniciar') {
        const l = Object.values(C.acc); if (!int(o.n, 2, 8) || ![1, 3].includes(o.speed)) return send({ erro: 'Configuração inválida.' }); if (o.n < l.length) return send({ erro: `Já existem ${l.length} contas. Escolha pelo menos ${l.length} vagas.` });
        await this.ctx.storage.put('anterior', JSON.stringify(W)); this.W = bind(newWorld(Math.floor(Math.random() * 1e7) + 1, o.n, o.speed)); for (const a of l) newPlayer(this.W, a.id, a.name, a.tribe); await this.ctx.storage.deleteAlarm(); await this.keep();
      }
    }
    return send(this.view(me.id));
  }
}

const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/api') {
      if (req.method !== 'POST' || !(req.headers.get('content-type') || '').startsWith('application/json')) return new Response('Não', { status: 405 });
      const og = req.headers.get('origin'); if (og && og !== u.origin) return new Response('Não', { status: 403 });
      return env.MUNDO.get(env.MUNDO.idFromName('mundo')).fetch(req);
    }
    if (u.pathname !== '/') return new Response('Não encontrado', { status: 404 });
    return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'content-security-policy': CSP, 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' } });
  }
};
