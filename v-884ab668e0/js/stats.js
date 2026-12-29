// Cálculos: durações, contagens, períodos, sequências
import {gMetric, rPreset} from './charts.js';
import {ALL, ALLX, SIDX, akn, albKey, artKey, artistsOf, dated, ficha, lastDated, skn, tally} from './library.js';
import {S, state} from './state.js';
import {MO, MOL, coll, dkey, pday} from './utils.js';

// bloco de números: uma linha cheia opcional (tempo) e as células lado a lado
// no celular vira 2 colunas: com número ímpar de itens, o primeiro ocupa a linha toda; "rc" marca os da coluna da direita (levam o tracinho)
// números em quadros. full: quadros de linha inteira em cima (o Tempo). Sem full e com quantidade ímpar, o 1º quadro ocupa a linha;
// com full e quantidade ímpar, no celular o último ocupa a linha (para não sobrar meia linha vazia)
export const statBlock=(full,cells)=>{const odd=cells.length%2,f=full.length>0;
  return `<dl class="sx" style="--n:${f?cells.length:Math.max(1,cells.length-odd)}">${full.map(([l,v])=>`<div class="full"><dt>${l}</dt><dd>${v}</dd></div>`).join('')}${cells.map(([l,v],i)=>`<div class="${!f&&odd&&!i?'wide':f&&odd&&i===cells.length-1?'mwide':''}"><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl>`};

// primeira e última vez de cada item (ALL vem do mais novo para o mais antigo)
export const tCache=new Map();

export function playTimes(keyFn,id){
  const c=tCache.get(id);if(c&&c.len===ALL.length&&c.top===ALL[0])return c.m;
  const ks=keyFn===artKey?p=>artistsOf(p).map(a=>a.k):keyFn===albKey?p=>[akn(p)]:p=>[skn(p)];
  const m=new Map();for(const {p,l,o:f} of tally(ALL))if(l)for(const k of ks(p)){if(!k)continue;const o=m.get(k);if(o){if(l>o.l)o.l=l;if(f<o.f)o.f=f}else m.set(k,{l,f})}
  tCache.set(id,{len:ALL.length,top:ALL[0],m});return m;
}

// do mais para o menos ouvido, por tempo ou por plays (Opções). A lista já chega por plays, que decide os empates
const ranked=new WeakMap(); // a lista inteira não é ordenada de novo a cada letra da busca
export function byRank(list,kind,key=o=>o.k){
  if(state.rankBy==='p')return list;
  const ix=statIdx(kind),c=ranked.get(list);if(c?.ix===ix)return c.l;
  const ms=x=>ix.get(key(x))?.ms||0,l=[...list].sort((x,y)=>ms(y)-ms(x));ranked.set(list,{ix,l});return l;
}

// sem play (só na biblioteca) fica sempre no fim quando a ordem depende de plays ou datas
export function sortItems(list,{key,name,n,keyFn,id}){
  const kind={s:'song',a:'album',r:'artist'}[id];
  if(state.sortBy==='top')return list; // já vem de byRank
  if(state.sortBy==='low'&&state.rankBy==='t'){ // sem duração conhecida vem depois das que têm, e sem play fica no fim
    const ix=statIdx(kind),r=x=>n(x)===0?2:ix.get(key(x))?.ms>0?0:1;return [...list].sort((x,y)=>r(x)-r(y)||(ix.get(key(x))?.ms||0)-(ix.get(key(y))?.ms||0)||n(x)-n(y)||coll.compare(name(x),name(y)))}
  const T=state.sortBy==='last'||state.sortBy==='new'||state.sortBy==='old'?playTimes(keyFn,id):null;
  const by=(f,dir)=>(x,y)=>{const a=T.get(key(x))?.[f],b=T.get(key(y))?.[f];if(a==null||b==null)return a==null&&b==null?coll.compare(name(x),name(y)):a==null?1:-1;return dir*(a-b)};
  const cmp={low:(x,y)=>(n(x)===0)-(n(y)===0)||n(x)-n(y)||coll.compare(name(x),name(y)),
    az:(x,y)=>coll.compare(name(x),name(y)),za:(x,y)=>coll.compare(name(y),name(x)),
    last:by('l',-1),new:by('f',-1),old:by('f',1)}[state.sortBy];
  return [...list].sort(cmp);
}

// deixa em cada ficha a duração da música em minutos (ficha.mn), para as somas do relatório
export function setMinutes(list){const dm=durMap();for(const r of tally(list))r.f.mn=(dm.get(skn(r.p))||0)/6e4}

export function minutesOf(list){const dm=durMap();let t=0;for(const {p,c} of tally(list))t+=(dm.get(skn(p))||0)*c;return t/6e4}

// data local de um instante. O histórico repete muito as mesmas horas: guarda por quarto de hora, porque criar um Date por play é caro
const QH=new Map();
function when(t){const q=Math.floor(t/9e5);let x=QH.get(q);
  if(!x){const d=new Date(t);QH.set(q,x={h:d.getHours(),w:d.getDay(),y:d.getMonth(),dk:dkey(d),mk:d.getFullYear()*12+d.getMonth()})}return x}

// junta tudo o que os gráficos precisam numa passada só
export function aggregate(list){
  const A={H:Array(24).fill(0),W:Array(7).fill(0),MY:Array(12).fill(0),HW:Array.from({length:7},()=>Array(24).fill(0)),
    day:new Map(),mon:new Map(),min:0,n:list.length,dmin:0,dn:0};
  const T=gMetric==='t';
  for(const p of list){const min=ficha(p).mn;
    A.min+=min;if(!dated(p))continue;A.dmin+=min;A.dn++;
    const d=when(p[0]),v=T?min:1;
    A.H[d.h]+=v;A.W[d.w]+=v;A.MY[d.y]+=v;A.HW[d.w][d.h]+=v;
    let o=A.day.get(d.dk);if(!o)A.day.set(d.dk,o={m:0,n:0});o.m+=min;o.n++;
    A.mon.set(d.mk,(A.mon.get(d.mk)||0)+v);
  }
  return A;
}

export function dayStats(day,first,last){
  const keys=[...day.keys()].sort();
  let best=0,cur=0,prev=null,bestEnd='';
  for(const k of keys){const d=pday(k);cur=prev&&Math.round((d-prev)/864e5)===1?cur+1:1;if(cur>best){best=cur;bestEnd=k}prev=d}
  const span=Math.max(1,Math.round((pday(dkey(last))-pday(dkey(first)))/864e5)+1);
  const endD=bestEnd?pday(bestEnd):null,startD=endD?new Date(endD.getFullYear(),endD.getMonth(),endD.getDate()-best+1):null;
  return {days:keys.length,span,streak:best,streakFrom:startD,streakTo:endD};
}

let fsCache=null,fsLen=-1;

export function firstSeen(){ // primeira vez de cada artista, música e álbum (ALL está do mais novo para o mais antigo)
  if(fsLen===ALL&&fsCache)return fsCache;
  const art=new Map(),so=new Map(),al=new Map();
  const low=(m,k,t)=>{const o=m.get(k);if(o===undefined||t<o)m.set(k,t)};
  for(const {p,o} of tally(ALL)){if(!o)continue;for(const a of artistsOf(p))low(art,a.k,o);low(so,skn(p),o);const ak=akn(p);if(ak)low(al,ak,o)}
  fsCache={art,so,al};fsLen=ALL;return fsCache;
}

export function rangeOf(preset){
  const now=new Date(),y=now.getFullYear(),mo=now.getMonth(),d=now.getDate(),t0=new Date(y,mo,d);let a,b=t0;
  if(preset==='7d')a=new Date(y,mo,d-6);
  else if(preset==='30d')a=new Date(y,mo,d-29);
  else if(preset==='90d')a=new Date(y,mo,d-89);
  else a=new Date(y,mo,d-29);
  return [dkey(a),dkey(b)];
}

export const PRESETS=[['7d','7 dias'],['30d','30 dias'],['90d','90 dias']];

let mwC=null;

export function monthsWithData(){if(mwC?.all===ALL)return mwC.v;const s=new Set();let q=-1;for(const p of ALL){if(!dated(p))break;const x=Math.floor(p[0]/9e5);if(x!==q){q=x;s.add(when(p[0]).dk.slice(0,7))}}mwC={all:ALL,v:[...s].sort().reverse()};return mwC.v}

export function rBounds(){
  const R=rBase();if(state.rMode==='tudo'||!(R.b>R.a)||!lastDated(ALL))return R;
  const n=new Date(),end=new Date(n.getFullYear(),n.getMonth(),n.getDate(),23,59,59,999).getTime(),f=pday(dkey(new Date(lastDated(ALL)[0]))).getTime();
  const nd=(a,b)=>Math.round((pday(dkey(new Date(b)))-pday(dkey(new Date(a))))/864e5)+1;
  // ainda não acabou: vai até hoje e compara com o mesmo pedaço do anterior
  if(R.b>end&&R.a<=end){R.b=end;
    if(state.rMode==='mes'){R.pb=Math.min(R.pb,new Date(R.y,R.mo-1,n.getDate(),23,59,59,999).getTime());const d=new Date(R.pb).getDate();R.prev=(d>1?'1–':'')+d+' '+R.prev}
    else if(state.rMode==='ano')R.pb=Math.min(R.pb,new Date(R.y-1,n.getMonth(),n.getDate(),23,59,59,999).getTime());
    else R.pa=pday(dkey(new Date(R.a-nd(R.a,R.b)*864e5+432e5))).getTime()}
  // o diário começou no meio: conta a partir do primeiro dia
  if(R.a<f&&f<=R.b)R.a=f;
  R.days=nd(R.a,R.b);return R;
}

function rBase(){
  if(state.rMode==='tudo'){const l0=lastDated(ALL),A=new Date(l0?l0[0]:Date.now()),B=new Date(l0?ALL[0][0]:Date.now()),d0=pday(dkey(A)),d1=pday(dkey(B));
    return {a:d0.getTime(),b:new Date(d1.getFullYear(),d1.getMonth(),d1.getDate(),23,59,59,999).getTime(),pa:1,pb:0,title:'Todos os anos',prev:'',days:Math.round((d1-d0)/864e5)+1,unit:'tudo',since:`desde ${MO[A.getMonth()]} ${A.getFullYear()}`}}
  if(state.rMode==='mes'){const y=+state.rMonth.slice(0,4),mo=+state.rMonth.slice(5)-1;
    return {a:new Date(y,mo,1).getTime(),b:new Date(y,mo+1,0,23,59,59,999).getTime(),pa:new Date(y,mo-1,1).getTime(),pb:new Date(y,mo,0,23,59,59,999).getTime(),
      title:`Retrospectiva de ${MOL[mo]} de ${y}`,prev:`${MO[(mo+11)%12]}`,days:new Date(y,mo+1,0).getDate(),unit:'dia',y,mo}}
  if(state.rMode==='ano'){const y=+state.rYear;
    return {a:new Date(y,0,1).getTime(),b:new Date(y,11,31,23,59,59,999).getTime(),pa:new Date(y-1,0,1).getTime(),pb:new Date(y-1,11,31,23,59,59,999).getTime(),
      title:`Retrospectiva de ${y}`,prev:String(y-1),days:Math.round((new Date(y+1,0,1)-new Date(y,0,1))/864e5),unit:'mes',y}}
  const A=pday(state.rFrom),B=pday(state.rTo),span=Math.round((B-A)/864e5)+1;
  const a=new Date(A.getFullYear(),A.getMonth(),A.getDate()).getTime(),b=new Date(B.getFullYear(),B.getMonth(),B.getDate(),23,59,59,999).getTime();
  return {a,b,pa:a-span*864e5,pb:a-1,title:'Retrospectiva do período',prev:'antes',days:span,unit:'livre'};
}

// mês, ano e datas válidos para o que existe no diário
export function pickR(){
  const months=monthsWithData(),years=[...new Set(months.map(x=>x.slice(0,4)))];
  if(!state.rMonth||!months.includes(state.rMonth))state.rMonth=months[0]||'';
  if(!state.rYear||!years.includes(state.rYear))state.rYear=years[0]||'';
  if(rPreset||!state.rFrom||!state.rTo)[state.rFrom,state.rTo]=rangeOf(rPreset);
  return {months,years};
}

// plays e tempo de cada música, álbum ou artista (todas as datas), guardados até o próximo rebuild()
export function statIdx(kind){
  let m=SIDX.get(kind);if(m)return m;
  m=new Map();SIDX.set(kind,m);const dm=durMap();
  const ks=kind==='artist'?p=>artistsOf(p).map(a=>a.k):kind==='song'?p=>[skn(p)]:p=>[akn(p)];
  for(const {p,c} of tally(ALL)){const d=(dm.get(skn(p))||0)*c;for(const k of ks(p)){if(!k)continue;let o=m.get(k);if(!o)m.set(k,o={n:0,ms:0});o.n+=c;o.ms+=d}}
  return m;
}

// maior duração conhecida de cada música (para os plays que vieram sem duração); guardado até o próximo rebuild()
// duração INTEIRA de cada música: todo play conta como se você tivesse ouvido a música toda, mesmo se pulou.
// vem da biblioteca do Apple Music, do maior play com 30 s ou mais, ou do que foi preenchido (Deezer ou à mão, em S.len)
export function durMap(){if(state.DUR)return state.DUR;const m=new Map();
  for(const {p,mx} of tally(ALLX))if(mx){const k=skn(p);m.set(k,Math.max(mx,m.get(k)||0))}
  for(const k in S.len)if(S.len[k]>0)m.set(k,+S.len[k]);
  // estimativa (duração média) só para as que não existem em lugar nenhum
  for(const k in S.lest)if(S.lest[k]>0&&!m.has(k))m.set(k,+S.lest[k]);
  return state.DUR=m}
