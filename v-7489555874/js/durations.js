// Busca automática das durações que faltam
import {reRenderReport, typingDur} from './charts.js';
import {deezer, itunes, scLoad} from './catalog.js';
import {gs} from './gestures.js';
import {ALL, baseTitle, group, rebuild, skn, songKey} from './library.js';
import {sw} from './navigation.js';
import {render} from './screens.js';
import {S, state} from './state.js';
import {durMap} from './stats.js';
import {save, softRender} from './sync.js';
import {$, fmtTime, lzName, msg, num} from './utils.js';

// Mesma música? 2: mesmo nome sem contar a versão; 1: um dos dois só tem algo a mais entre parênteses ou depois de " - "; 0: outra ("Goodbye Forever" não é "Go")
const head=x=>lzName(String(x||'').split(/\s*[([]|\s+[-–—]\s/)[0]);
export function sameTitle(a,b){const x=lzName(baseTitle(a||'')),y=lzName(baseTitle(b||''));return !x||!y?0:x===y?2:head(a)===y||x===head(b)?1:0}
const best=(l,f,tr,ok)=>[2,1].map(n=>l.find(x=>sameTitle(x[f],tr)===n&&ok(x))).find(Boolean);

// duração de uma música pelo Deezer: só aceita mesmo nome e mesmo artista
async function dzDuration(ar,tr){
  const want=lzName(baseTitle(tr)),wa=lzName(String(ar).split(/\s*(?:,|&|\bfeat\.?|\bft\.|\bx\b|\be\b)\s*/i)[0]),all=lzName(ar);
  if(!want)return 0;
  const clean=x=>String(x).replace(/"/g,'');
  for(const q of [`artist:"${clean(ar)}" track:"${clean(baseTitle(tr))}"`,`${clean(ar)} ${clean(baseTitle(tr))}`]){
    let j;try{j=await deezer('search',{q,limit:10})}catch(e){durErr=true;return 0}
    const hit=best(j?.data||[],'title',tr,x=>{const a=lzName(x.artist?.name);return a&&x.duration>0&&(all.includes(a)||a.includes(wa))});
    if(hit)return hit.duration*1000;
  }
  return 0;
}

// duração pelo catálogo da Apple (Brasil e EUA); sem artista conhecido, aceita o primeiro com o mesmo nome
async function itDuration(ar,tr){
  const want=lzName(baseTitle(tr)),noArt=!ar||/^artista desconhecido$/i.test(ar),all=lzName(ar);
  if(!want)return 0;
  for(const country of ['BR','US']){
    let r;try{r=await itunes('search',{term:(noArt?'':ar+' ')+baseTitle(tr),entity:'song',media:'music',country,limit:15})}catch(e){durErr=true;return 0}
    const hit=best(r,'trackName',tr,x=>{const a=lzName(x.artistName);return x.trackTimeMillis>0&&(noArt||(a&&(all.includes(a)||a.includes(all))))});
    if(hit)return hit.trackTimeMillis;
  }
  return 0;
}

// faixa do SoundCloud: pega a duração pelo player (o link está no próprio registro do play)
async function scDuration(k){
  for(const [key,p] of Object.entries(S.plays)){
    if(skn(p)!==k)continue;
    const m=key.match(/^(?:c\|\d+\||u\|)(https:\/\/(?:www\.)?soundcloud\.com\/[^|]+)$/);if(!m)continue;
    try{const d=(await scLoad(m[1])).duration;if(d>0)return d}catch(e){}
  }
  return 0;
}

// preenche sozinho as músicas sem duração (pela ordem de mais ouvidas)
export let durBusy=false;

// roda sozinho: ao abrir o app e depois de importar. Quem quiser preenche à mão (durations-manual.js).
// estimativa conferida termina em 1 ms; as antigas são procuradas mais uma vez, porque podem ter vindo de uma falha de internet
let durErr=false;

export async function autoDurations(say=false){
  if(durBusy||!navigator.onLine)return;
  const dm=durMap(),list=group(ALL.filter(p=>{const k=skn(p),v=dm.get(k);return !v||(S.lest[k]===v&&!S.len[k]&&v%1000!==1)}),songKey).sort((a,b)=>b.n-a.n);
  if(!list.length)return;
  const tell=t=>{if(say)msg(t)},vals=[...dm.values()].sort((a,b)=>a-b),med=Math.floor((vals.length?vals[vals.length>>1]:210000)/1000)*1000+1;
  durBusy=true;let ok=0,est=0,i=0,bad=0;if(state.tab==='Estatísticas')typingDur()?reRenderReport():render();
  try{
    for(const o of list){i++;tell(`Buscando durações… ${num(i)} de ${num(list.length)} (${num(ok)} encontradas). Pode deixar a página aberta.`);
      const bt=$('[data-autodur]');if(bt)bt.textContent=`Buscando… ${num(i)} de ${num(list.length)}`;
      durErr=false;const ms=await dzDuration(o.p[1],o.p[2])||await itDuration(o.p[1],o.p[2])||await scDuration(o.k);
      if(S.len[o.k])continue; // você preencheu enquanto a busca rodava: vale a sua
      if(ms){S.len[o.k]=ms;ok++;bad=0}
      else if(durErr||!navigator.onLine){if(++bad>=6)break;continue} // falhou a busca: fica para a próxima vez
      else{S.lest[o.k]=med;est++;bad=0} // não existe em lugar nenhum: duração média das suas músicas
      if((ok+est)%25===0)await save('len','lest');
    }
    if(ok||est){rebuild();await save('len','lest');softRender()}
    tell(bad>=6?'A busca de durações falhou agora. O app tenta de novo na próxima vez que abrir.':`Durações completas: ${num(ok)} ${ok===1?'achada':'achadas'}${est?` e ${num(est)} com a duração média (${fmtTime(med)}), porque não existem em nenhum catálogo`:''}.`);
  }finally{durBusy=false;if(state.tab==='Estatísticas'&&!sw&&!gs)softRender()}
}
