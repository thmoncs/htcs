// Tela de Estatísticas: quadros, gráficos e relatório
import {timed} from './diag.js';
import {ARTIST_GENRE, GBROAD, TUDO_GENRE, TUDO_NANO} from './data/genres.js';
import {durBusy} from './durations.js';
import {ndMax, noDurHTML} from './durations-manual.js';
import {artistGenres, genreFill, genreOf} from './genres.js';
import {ALL, GC, akn, albKey, artKey, artistsOf, baseTitle, dated, group, lastDated, skn, songKey, tally} from './library.js';
import {printing} from './printmode.js';
import {OPEN, S, state} from './state.js';
import {
  PRESETS, aggregate, dayStats, durMap, firstSeen, minutesOf, monthsWithData, pickR, rBounds, rangeOf, setMinutes, statBlock
} from './stats.js';
import {$, MOL, WDL, dkey, dshort, durTxt, esc, fmtTime, hm, num, pct, pct1, pday, rspan} from './utils.js';

// a tela pronta de cada período fica guardada até os plays (ou os gêneros) mudarem
let rbC=null;

export function bodyHTML(){
  const key=[dkey(new Date()),state.rMode,state.rMonth,state.rYear,state.rFrom,state.rTo,gMetric,durBusy,ndMax,OPEN.nodur,Object.keys(S.car).length].join('|');
  if(rbC?.gc!==GC)rbC={gc:GC,m:new Map()};
  let h=rbC.m.get(key);if(h===undefined)rbC.m.set(key,h=timed('est',reportBody));return h;
}

/* ---------- Estatísticas: gráficos e retrospectiva ---------- */
export let gMetric=state.rankBy,rPreset='30d';
export const setMetric=v=>{gMetric=v}; // as Estatísticas abrem no que está escolhido nas Opções

const kpi=(v,label,sub='')=>`<div class="kpi"><span>${label}</span><b>${v}</b><small>${sub||'&nbsp;'}</small></div>`;

const metricSeg=()=>`<div class="seg seg2">${[['t','Tempo'],['p','Plays']].map(([k,l])=>`<button type="button" data-gm="${k}" class="${gMetric===k?'on':''}">${l}</button>`).join('')}</div>`;

// ---------- no carro (CarPlay e Bluetooth) ----------
function carHTML(a,b){
  const L=Object.values(S.car||{}).filter(o=>o&&o.t>=a&&o.t<=b).map(o=>({t:+o.t,ms:+o.ms||0,n:+o.n||0,cp:o.cp}));if(!L.length)return '';
  const ms=L.reduce((x,o)=>x+o.ms,0),n=L.reduce((x,o)=>x+o.n,0),bt=L.filter(o=>!o.cp).reduce((x,o)=>x+o.ms,0);
  const day=new Map();for(const o of L){const k=dkey(new Date(o.t));day.set(k,(day.get(k)||0)+o.ms)}
  const [bk,top]=[...day].reduce((x,y)=>y[1]>x[1]?y:x),pb=ms?Math.round(bt/ms*100):0;
  // três quadros: fecham uma linha no Mac; no iPhone o primeiro ocupa a linha inteira
  return `<div class="rhd"><h2>No carro</h2></div><div class="nums k4 k3">${kpi(hm(ms/6e4),'tempo',`${num(n)} ${n===1?'play':'plays'}`).replace('class="kpi"','class="kpi w1"')}
    ${kpi(pb+'%','Bluetooth',`${100-pb}% CarPlay`)}${kpi(hm(top/6e4),'maior dia',dshort(pday(bk)))}</div>`;
}

export function renderReport(m){
  const {months,years}=pickR();
  const modes=`<div class="seg">${[['tudo','Tudo'],['ano','Ano'],['mes','Mês'],['livre','Período']].map(([k,l])=>`<button type="button" data-rmode="${k}" aria-pressed="${state.rMode===k}" class="${state.rMode===k?'on':''}">${l}</button>`).join('')}</div>`;
  let ctl='';
  if(state.rMode==='mes')ctl=`<div class="rnav"><button type="button" data-rstep="1" aria-label="Mês anterior">‹</button><select id="rmonth">${months.map(x=>`<option value="${x}" ${x===state.rMonth?'selected':''}>${MOL[+x.slice(5)-1]} de ${x.slice(0,4)}</option>`).join('')}</select><button type="button" data-rstep="-1" aria-label="Próximo mês">›</button></div>`;
  else if(state.rMode==='ano')ctl=`<div class="rnav"><button type="button" data-rstep="1" aria-label="Ano anterior">‹</button><select id="ryear">${years.map(x=>`<option ${x===state.rYear?'selected':''}>${x}</option>`).join('')}</select><button type="button" data-rstep="-1" aria-label="Próximo ano">›</button></div>`;
  else if(state.rMode==='livre'){const lo=lastDated(ALL)?dkey(new Date(lastDated(ALL)[0])):'',hi=dkey(new Date());
    ctl=`<div class="chips">${PRESETS.map(([k,l])=>`<button type="button" data-rp="${k}" class="${rPreset===k?'on':''}">${l}</button>`).join('')}</div>
    <div class="rdates"><label>De <input type="date" id="rfrom" value="${state.rFrom}" min="${lo}" max="${hi}"></label><label>Até <input type="date" id="rto" value="${state.rTo}" min="${lo}" max="${hi}"></label></div>`}
  m.innerHTML=`<div class="card rctl">${modes}${ctl}${metricSeg()}</div><div id="rbody"></div>`;
  $('#rbody').innerHTML=bodyHTML();
}

// quem está digitando uma duração não perde o campo, e o modo print não perde a arrumação: a tela é refeita quando sair
let late=false;
export const typingDur=()=>!!document.activeElement?.matches?.('[data-dur]');
export const lateReport=()=>{if(late&&!typingDur()&&!printing())reRenderReport()};
export const reRenderReport=()=>{rbC=null;late=typingDur()||printing();if(late)return;const rb=$('#rbody');if(rb&&state.tab==='Estatísticas'&&!state.song&&!state.album&&!state.artist)rb.innerHTML=bodyHTML()};

const hbars=(rows,tot)=>{const max=Math.max(1,...rows.map(r=>r[1]));return rows.map(([l,v])=>
  `<div class="hb"><span class="hbl" title="${esc(l)}">${esc(l)}</span><span class="hbt"><i style="width:${Math.max(2,v/max*100)}%"></i></span><span class="mu hbv">${pct1(v,tot)}%</span></div>`).join('')};

function reportBody(){
  const R=rBounds();
  if(!(R.b>R.a))return '<div class="card">A data final vem antes da inicial.</div>';
  const head=`<div class="rhd"><h2>${R.title}</h2><p class="mu">${rspan(new Date(R.a),new Date(R.b))} · ${num(R.days)} ${R.days===1?'dia':'dias'}</p></div>`;
  const ps=state.rMode==='tudo'?ALL:ALL.filter(p=>p[0]>=R.a&&p[0]<=R.b); // em Tudo entram também os sem data
  if(!ps.length)return head+'<div class="card">Nenhum play nesse período.</div>';
  setMinutes(ps);const rows=tally(ps),A=aggregate(ps),tot=gMetric==='t'?A.min:A.n;
  const pv=ALL.filter(p=>p[0]>=R.pa&&p[0]<=R.pb);
  const delta=(cur,old)=>{if(!old)return '';const d=Math.round((cur-old)/old*100);return `${d>=0?'▲':'▼'} ${num(Math.abs(d))}%`};
  const S2=dayStats(A.day,new Date(R.a),new Date(R.b));
  // tempo por música, artista e álbum no período
  const time=new Map(),add=(k,v)=>time.set(k,(time.get(k)||0)+v);
  for(const {f,p,c} of rows){const v=f.mn*c;add('s'+skn(p),v);for(const a of artistsOf(p))add('a'+a.k,v);const ak=akn(p);if(ak)add('l'+ak,v)}
  const songs=group(ps,songKey),arts=group(ps,artKey),albs=group(ps,albKey);
  const fs=firstSeen(),isNew=(m,k)=>{const f=m.get(k);return f>=R.a&&f<=R.b};
  const newSongs=songs.filter(o=>isNew(fs.so,o.k)),newArts=arts.filter(o=>isNew(fs.art,o.k)),newAlbs=albs.filter(o=>isNew(fs.al,o.k));
  const news=(n,w)=>n?`${num(n)} ${w}${n===1?'':'s'}`:`nenhum${w==='nova'?'a':''} ${w}`;
  const card=(t,body,extra='')=>`<div class="card"><h2 style="margin-top:0">${t}${extra?` <span class="mu" style="font-weight:400;font-size:13px">${extra}</span>`:''}</h2>${body}</div>`;

  // ----- gêneros (Apple) e nanogêneros (Wikidata, pelos artistas) -----
  const gt=new Map(),tudo=state.rMode==='tudo';let known=0;const needG=[];
  for(const {f,p,c} of rows){const g0=genreOf(p),g=tudo&&TUDO_GENRE[g0]||g0,v=gMetric==='t'?f.mn*c:c;if(g&&(v||tot)){gt.set(g,(gt.get(g)||0)+v);known+=v}else needG.push(p[3]?akn(p):skn(p))}
  if(needG.length)genreFill(needG);
  const gRows=[...gt].sort((a,b)=>b[1]-a[1]).slice(0,6);
  const topA=arts.slice(0,40),needA=topA.filter(o=>!(o.k in S.agen)).map(o=>o.name);
  if(needA.length)artistGenres(needA);
  const nt=new Map();
  for(const o of topA){const fix=ARTIST_GENRE[o.k],gs=fix?[fix]:S.agen[o.k]||[],t=gMetric==='t'?(time.get('a'+o.k)||0):o.n;for(const g of gs)nt.set(g,(nt.get(g)||0)+t)}
  const nRows=[...nt].sort((a,b)=>b[1]-a[1]);
  const nano=nRows.filter(([g])=>!GBROAD.has(g.toLowerCase())).map(([g,v])=>[tudo&&TUDO_NANO[g.toLowerCase()]||g,v]);
  const genreCard=!tot?'':card('Gêneros que lideraram',
    (gRows.length?`<div class="gbig"><b>${esc(gRows[0][0])}</b><span class="mu">${pct(gRows[0][1],known)}% do que tem gênero</span></div>${hbars(gRows,known)}`
      :'<p class="mu">Descobrindo os gêneros…</p>')+
    '')+card('Nanogênero mais escutado',`${nano.length?`<div class="gbig"><b>${esc(nano[0][0])}</b></div>
      <div class="chips nchips">${nano.slice(1,9).map(([g])=>`<span>${esc(g)}</span>`).join('')}</div>`
      :(needA.length?'<p class="mu">Descobrindo os nanogêneros dos seus artistas…</p>':'<p class="mu">Nenhum nanogênero encontrado para os artistas desse período.</p>')}</div>`);

  // ----- ritmo -----
  const totD=gMetric==='t'?A.dmin:A.dn; // o ritmo só vale para o que tem data
  const pkH=A.H.indexOf(Math.max(...A.H)),pkW=A.W.indexOf(Math.max(...A.W));
  const part=[[0,6,'madrugada'],[6,12,'manhã'],[12,18,'tarde'],[18,24,'noite']].map(([a,b,l])=>[l,A.H.slice(a,b).reduce((s,v)=>s+v,0)]).sort((a,b)=>b[1]-a[1]);
  const wkEnd=A.W[0]+A.W[6];
  const ritmo=!totD?'<div class="rhd"><h2>Ritmo</h2></div><div class="card"><p class="mu">Os plays desse período ainda estão sem duração. Toque em Plays para ver o ritmo.</p></div>':`<div class="rhd"><h2>Ritmo</h2></div><div class="nums k4 k3">
      ${kpi(`${pkH}h–${(pkH+1)%24}h`,'horário de pico',`${pct(A.H[pkH],totD)}% do total`)}
      ${kpi(part[0][0],'parte do dia',`${pct(part[0][1],totD)}% do total`)}
      ${kpi(WDL[pkW],'dia favorito',`${pct(A.W[pkW],totD)}% do total`)}
      ${kpi(`${pct(wkEnd,totD)}%`,'fim de semana',`${pct(totD-wkEnd,totD)}% nos dias úteis`)}
      ${kpi(gMetric==='t'?num(A.n):durTxt(Math.round(A.min)),gMetric==='t'?'plays':'ouvindo música',R.since||`em ${num(R.days)} ${R.days===1?'dia':'dias'}`)}
      ${kpi(`${num(S2.streak)} ${S2.streak===1?'dia':'dias'}`,'maior sequência',S2.streakFrom?rspan(S2.streakFrom,S2.streakTo).replace(/20(\d\d)(?=.*–.*20\d\d)|(–.*)20(\d\d)$/g,(m,a,b,c,o,all)=>(all.match(/20\d\d/g)||[]).length<2?m:a||b+c):'')}</div>`;

  // em "Tudo" não existe novo nem velho: mostra a média de plays
  const all=R.unit==='tudo',T=gMetric==='t',nP=v=>`${num(v)} ${v===1?'play':'plays'}`,r1=v=>Math.round(v*10)/10;
  const avg=(l,w,id)=>{const n=l.length||1;return `${T?hm(l.reduce((x,o)=>x+(time.get(id+o.k)||0),0)/n):nP(r1(l.reduce((x,o)=>x+o.n,0)/n))} por ${w}`};
  const old=T&&pv.length?minutesOf(pv):pv.length,cur=T?A.min:A.n;
  return head+
    `<div class="nums k4 k3">
      ${kpi(T?durTxt(Math.round(A.min)):num(A.n),T?'tempo':'plays',old?`${delta(cur,old)} vs ${R.prev}`:all?R.since:R.unit==='livre'?'no período':`nenhum em ${R.prev}`)}
      ${kpi(T?hm(A.dmin/R.days):nP(r1(A.dn/R.days)),'média por dia',`${T?hm(A.dmin/(S2.days||1)):nP(r1(A.dn/(S2.days||1)))} por dia ativo`)}
      ${R.days>999?kpi(num(S2.days),'dias com música',`${pct(S2.days,R.days)}% dos dias`):kpi(`${num(S2.days)} de ${num(R.days)}`,'dias com música',`${pct(S2.days,R.days)}% do período`)}
      ${kpi(num(songs.length),'músicas',all?avg(songs,'música','s'):news(newSongs.length,'nova'))}
      ${kpi(num(arts.length),'artistas',all?avg(arts,'artista','a'):news(newArts.length,'novo'))}
      ${kpi(num(albs.length),'álbuns',all?avg(albs,'álbum','l'):news(newAlbs.length,'novo'))}</div>
    ${genreCard}
    ${ritmo}${carHTML(R.a,R.b)}${statsHTML(ps,ps,false)}`;
}

// controles da aba Estatísticas (os da retrospectiva redesenham só a parte dela)
const redoReport=()=>{const r=$('#rep');if(r)renderReport(r)};

function statsHTML(plays,all=plays,nums=true){
  // sem duração (registro manual): usa a da mesma música vinda de outro registro
  const dur=durMap();
  let ms=0,unknown=0;
  for(const {p,c} of tally(plays)){const d=dur.get(skn(p));if(d)ms+=d*c;else unknown+=c}
  const min=Math.round(ms/6e4);
  return (nums?statBlock([],[['Tempo',durTxt(min)],['Plays',num(plays.length)],['Músicas',num(group(all,songKey).length)],['Álbuns',num(group(all,albKey).length)],['Artistas',num(group(all,artKey).length)]]):'')
  +(unknown?`<p class="mu">${num(unknown)} ${unknown>1?'plays sem duração ficaram':'play sem duração ficou'} fora do tempo. O app busca sozinho.</p>`:'')+noDurHTML(plays,dur);
}

// estatísticas do artista (com D: seis quadros), do álbum (quatro quadros) e da música (cinco: Tempo, Plays e Duração em cima; primeira e última vez embaixo)
// seis quadros iguais: 3 por linha no Mac, 2 por linha no iPhone
export function itemStats(plays,nSongs,D,len){
  const dm=durMap();let ms=0,unknown=0;
  for(const {p,c} of tally(plays)){const d=dm.get(skn(p));if(d)ms+=d*c;else unknown+=c}
  const min=Math.round(ms/6e4);
  const box=(l,v)=>`<div><dt>${l}</dt><dd>${v}</dd></div>`;
  const song=len!==undefined,ult=plays.find(dated); // os plays vêm do mais novo para o mais antigo
  const first=box('Primeira vez',lastDated(plays)?dshort(new Date(lastDated(plays)[0])):'—'),mus=len===undefined?box('Músicas',num(nSongs)):box('Duração',len?fmtTime(len):'—');
  // menos de um dia: horas e minutos (8H 55MIN)
  const h=Math.floor(min/60),tempo=!ms?'—':min>=1440?durTxt(min):[h&&h+'H',(min%60||!h)&&min%60+'MIN'].filter(Boolean).join(' ');
  return `<dl class="sx fx${D?'':song?' f5':' f4'}">${box('Tempo',tempo)}${box('Plays',num(plays.length))}${D?first+mus+box('Álbuns',num(D.album.length))+box('Singles',num(D.single.length)):mus+first+(song?box('Última vez',ult?dshort(new Date(ult[0])):'—'):'')}</dl>`
  +(unknown?`<p class="mu">${num(unknown)} ${unknown>1?'plays sem duração ficaram':'play sem duração ficou'} fora do tempo. O app busca sozinho.</p>`:'');
}

/* ---------- eventos ---------- */
export function initCharts(){
  document.addEventListener('click',e=>{
    const gm=e.target.closest('[data-gm]');if(gm){gMetric=gm.dataset.gm;return redoReport()}
    const rp=e.target.closest('[data-rp]');if(rp){rPreset=rp.dataset.rp;[state.rFrom,state.rTo]=rangeOf(rPreset);return redoReport()}
    const rm=e.target.closest('[data-rmode]');if(rm){state.rMode=rm.dataset.rmode;return redoReport()}
    const rs=e.target.closest('[data-rstep]');if(rs){const st=+rs.dataset.rstep;
      if(state.rMode==='mes'){const ms=monthsWithData(),i=ms.indexOf(state.rMonth)+st;if(ms[i])state.rMonth=ms[i]}
      else{const ys=[...new Set(monthsWithData().map(x=>x.slice(0,4)))],i=ys.indexOf(state.rYear)+st;if(ys[i])state.rYear=ys[i]}
      return redoReport()}
  });
  document.addEventListener('change',e=>{
    if(e.target.id==='rmonth'){state.rMonth=e.target.value;redoReport()}
    if(e.target.id==='ryear'){state.rYear=e.target.value;redoReport()}
    if(e.target.id==='rfrom'||e.target.id==='rto'){
      const f=$('#rfrom')?.value,t=$('#rto')?.value;if(f)state.rFrom=f;if(t)state.rTo=t;rPreset='';
      document.querySelectorAll('[data-rp]').forEach(b=>b.classList.remove('on'));
      const rb=$('#rbody');if(rb)rb.innerHTML=bodyHTML()}
  });
  // tocar ou passar o mouse numa barra ou quadradinho mostra o valor em cima do gráfico
  {const tip=e=>{const b=e.target.closest?.('[data-tip]');if(!b)return;const c=b.closest('.chart');if(!c)return;
     c.querySelectorAll('.sel').forEach(x=>x.classList.remove('sel'));b.classList.add('sel');const t=c.querySelector('.ctip');if(t)t.textContent=b.dataset.tip};
   document.addEventListener('pointerover',tip);document.addEventListener('click',tip);}
}
