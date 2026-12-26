// Busca tolerante a acento, número no lugar de letra e erro de digitação
import {norm} from './utils.js';

// ---------- busca que acha nomes diferentes: sem acento, com números no lugar de letras (CA7RIEL, A$AP, P!nk) e com erro de digitação ----------
const FX={'ø':'o','æ':'ae','œ':'oe','ł':'l','ß':'ss','ð':'d','đ':'d','ı':'i'},LEET={'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','8':'b','9':'g','$':'s','!':'i','@':'a','€':'e','¥':'y','|':' '};

const plain=t=>String(t).normalize('NFKD').replace(/\p{M}+/gu,'').toLowerCase().replace(/[øæœłßðđı]/g,c=>FX[c]).replace(/['\u2019]/g,'');

const words=t=>t.replace(/[^\p{L}\p{N}]+/gu,' ').trim();

const FC=new Map();

// jeitos de escrever um nome: "ca7riel" → "ca7riel", "catriel" (7 = t) e "cariel" (sem o número)
export function forms(t){
  let f=FC.get(t);if(f)return f;
  const p=plain(t);f=[words(p)];
  if(/[0-9$!@€¥]/.test(p)){
    const mix=fn=>words(p.split(/([\s|]+)/).map(w=>/\p{L}/u.test(w)&&/[0-9$!@€¥]/.test(w)||/^[$¥€]+$/.test(w)?fn(w):w).join(''));
    for(const x of [mix(w=>w.replace(/[0-9$!@€¥]/g,c=>LEET[c]||c)),mix(w=>w.replace(/[0-9$!@€¥]/g,''))])if(x&&!f.includes(x))f.push(x)}
  if(FC.size>150000)FC.clear();FC.set(t,f);return f;
}

function query1(q){let w=words(plain(q)).split(' ').filter(Boolean);const k=w.filter(x=>!/^(e|and|y)$/.test(x));if(k.length)w=k;return {raw:norm(q),w,j:w.join('')}}

// a partir do começo de cada palavra, tudo junto: "acdc" acha "AC/DC"
function starts(f){const w=f.split(' ');return w.map((_,i)=>w.slice(i,i+6))}

function hitName(Q,t){
  if(!Q.raw||norm(t).includes(Q.raw))return true;
  if(!Q.w.length)return false;
  return forms(t).some(f=>Q.w.every(x=>f.includes(x))||Q.j.length>2&&starts(f).some(w=>w.join('').startsWith(Q.j)));
}

// quantas letras erradas entre o que você digitou e o nome (trocada, faltando, sobrando ou invertida)
function missName(Q,t,max){
  const q=Q.j,n=q.length;let best=max+1;
  for(const f of forms(t))for(const w of starts(f)){
    const x=w.join('').slice(0,n+max),ends=new Set();let e=0;for(const y of w)ends.add(e+=y.length);
    let a=null,b=Array.from({length:n+1},(_,i)=>i);
    for(let i=1;i<=x.length;i++){const c=[i];let lo=i;
      for(let j=1;j<=n;j++){let v=Math.min(b[j]+1,c[j-1]+1,b[j-1]+(x[i-1]===q[j-1]?0:1));
        if(a&&i>1&&j>1&&x[i-1]===q[j-2]&&x[i-2]===q[j-1])v=Math.min(v,a[j-2]+1);
        c[j]=v;if(v<lo)lo=v}
      if((i>=n||ends.has(i))&&c[n]<best)best=c[n];
      if(lo>max)break;a=b;b=c}
    if(best<=1)return best}
  return best;
}

// primeiro o que bate; se achou pouco, completa com os parecidos (os mais próximos primeiro)
export function find(list,q,textOf){
  const Q=query1(q);if(!Q.raw)return {hit:list,near:[]};
  const raw=[],more=[],rest=[];for(const o of list){const t=textOf(o);(norm(t).includes(Q.raw)?raw:hitName(Q,t)?more:rest).push(o)}
  const hit=raw.concat(more); // o que está escrito igualzinho vem primeiro
  const n=Q.j.length,max=n<4?0:n<7?1:2;let near=[];
  if(max&&hit.length<5)near=rest.map(o=>[missName(Q,textOf(o),max),o]).filter(x=>x[0]<=max).sort((a,b)=>a[0]-b[0]).slice(0,20).map(x=>x[1]);
  return {hit,near};
}
