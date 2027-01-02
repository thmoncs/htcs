// Globo do Início (WebGL): desenho, gestos, miniaturas
import {COUNTRIES_RLE, LAND} from './data/globe-map.js';
import {rest as sb, sess} from './auth.js';
import {sbOn} from './config.js';
import {dbGet} from './database.js';
import {state} from './state.js';
import {getKV, putKV, syncing} from './sync.js';
import {$, canZip, pool, sleep, unzipT, zip} from './utils.js';

/* ===================== MOSAICO DO INÍCIO =====================
   Abre num globo girando devagar; cada quadradinho é um álbum. Aproximando com 2 dedos, os mesmos quadradinhos
   crescem e o mar vai acendendo, até virar a parede de álbuns: um zoom só, sem troca de tela.
   No globo: 1 dedo gira para qualquer lado, com embalo. Parede ampliada: 1 dedo rola; 1 toque numa figura abre o cartão do álbum; tocar no cartão abre a página dele.
   2 toques voltam ao globo. Bordas arredondadas como a tela do iPhone.
   Uso: mosaico.show(totalDeAlbuns, [['Tempo','1A 4M'],['Plays','10'],...]) e mosaico.hide() */
export const mosaico=(()=>{
  const cv=document.createElement('canvas');cv.id='mz';cv.setAttribute('aria-hidden','true');
  const shade=document.createElement('div');shade.id='mzg';
  const nums=document.createElement('div');nums.id='mzn';nums.setAttribute('role','region');nums.setAttribute('aria-label','Resumo do diário');
  const pv=document.createElement('div');pv.id='pv';
  pv.innerHTML='<div id="pvd"></div><div id="pvc" role="button" tabindex="0"><div id="pvb"></div><canvas id="pvf"></canvas><img id="pvi" alt="" hidden><div id="pvt"></div></div>';
  const edge=document.createElement('div');edge.id='mze';
  document.body.append(cv,edge,shade,nums,pv);
  const pvd=pv.firstChild,pvc=pv.lastChild,pvb=pvc.children[0],pvf=pvc.children[1],pvi=pvc.children[2],pvt=pvc.children[3];
  const gl=cv.getContext('webgl',{antialias:false,alpha:false});

  const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS=`#extension GL_EXT_shader_texture_lod : enable
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  uniform vec2 res,view,ctr,finger;uniform vec4 bY,bN,bH;uniform float dpr,zoom,cols,rows,amp,time,deep,lon0,lat0,sub,hin,form,ink;
  uniform sampler2D land,occ,atlas,hires;
  float hash(vec2 p,float k){vec3 q=fract(vec3(p.xyx)*(.1031+k*.0137));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float tile(vec2 id,vec2 l,float size){
    float aa=1./(size*dpr*.8);
    vec2 q=(l-.1)/.8,c=q-.5;
    float box=max(abs(c.x),abs(c.y))-.5;
    float kind=floor(hash(id,1.)*8.),inv=step(.5,hash(id,2.));
    float hi=(255.-40.*floor(hash(id,3.)*3.))/255.,lo=(45.+27.*floor(hash(id,4.)*3.))/255.;
    float bg=mix(lo,hi,inv),fg=mix(hi,0.,inv),f=1.,r=length(c);
    if(kind<1.) f=r-.333;
    else if(kind<2.) f=(1.-q.x-q.y)*.707;
    else if(kind<3.) f=min(min(abs(r-.408)-.032,abs(r-.272)-.032),abs(r-.135)-.032);
    else if(kind<4.) f=length(q-vec2(0.,1.))-1.;
    else if(kind<5.) f=max(abs(c.x),abs(c.y))-.245;
    else if(kind<6.) f=abs(mod(q.y-.108,.235)-.049)-.049;
    else if(kind<7.) f=(abs(c.x)+abs(c.y)-.363)*.707;
    else {f=r-.382;if(c.x>0.)fg=(bg+fg)*.5;}
    return mix(bg,fg,clamp(.5-f/aa,0.,1.))*clamp(.5-box/aa,0.,1.);
  }
  float toneOf(vec2 id){return (.45+.55*hash(id,5.))*(.86+.14*sin(time*1.7+6.28*hash(id,6.)+id.y*.09));}
  /* onde é terra (1) no ponto do mapa; q devolve x: dentro do globo, y: claridade da curva */
  float ground(vec2 mid,out vec2 q){
    float R=165.*min(view.x/390.,view.y/700.);
    vec2 v=vec2(mid.x-view.x*.5,view.y*.5-56.-mid.y)/R;
    float rr=dot(v,v),z=sqrt(max(0.,1.-rr)),la0=radians(lat0);q=vec2(step(rr,1.),z);
    float lat=asin(clamp(z*sin(la0)+v.y*cos(la0),-1.,1.));
    float lon=radians(lon0)+atan(v.x,z*cos(la0)-v.y*sin(la0));
    return q.x*step(.5,texture2D(land,vec2(fract(lon/6.2831853+.5),.5-lat/3.14159265)).r);
  }
  /* escolhe à mão o tamanho da miniatura: sem riscos nas emendas */
  vec3 pick(sampler2D t,vec2 uv,float lod){
  #ifdef GL_EXT_shader_texture_lod
    return texture2DLodEXT(t,uv,max(0.,lod)).rgb;
  #else
    return texture2D(t,uv).rgb;
  #endif
  }
  /* parado: globo de formas geométricas. aproximando: os quadradinhos viram capa um por um, cada um na sua vez ("form", de 0 a 1).
     as capas ficam presas na Terra: girando ou aproximando, cada uma continua no mesmo lugar do mundo.
     "occ", uma casa por quadradinho: r,g = número da miniatura; b = 0 sem imagem, 1 miniatura, 2 imagem nítida; a = 0 fora, 1 mar, 2 terra, +4 tem álbum */
  vec3 wall(vec2 p,float slope){
    float R=165.*min(view.x/390.,view.y/700.)*zoom;
    vec2 v=vec2(p.x-ctr.x,ctr.y-p.y)/R;float rr=dot(v,v);
    if(rr>=1.)return vec3(0.);
    float z=sqrt(1.-rr),la0=radians(lat0),sl=clamp(z*sin(la0)+v.y*cos(la0),-.99999,.99999),cl=sqrt(1.-sl*sl);
    float lon=radians(lon0)+atan(v.x,z*cos(la0)-v.y*sin(la0)),m=.5*log((1.+sl)/(1.-sl)),a=abs(m);
    if(a>=bY.w)return vec3(.022*(.35+.65*z));
    float n=bN.x,y=0.,h=0.;
    if(a>=bY.z){n=bN.w;y=bY.z;h=bH.w;}else if(a>=bY.y){n=bN.z;y=bY.y;h=bH.z;}else if(a>=bY.x){n=bN.y;y=bY.x;h=bH.y;}
    float d=6.2831853/n,ry=(a-y)/d,cxf=fract(lon/6.2831853+.5)*n,row=h+floor(ry),col=min(floor(cxf),n-1.);
    row=m>=0.?rows*.5+row:rows*.5-1.-row;
    vec2 f=vec2(fract(cxf),m>=0.?1.-fract(ry):fract(ry)),l=(f-.08)/.84,e=abs(l-.5)-.5;
    float px=d*cl*R/slope*dpr*.84,pz=px*max(.25,z);
    vec4 o=floor(texture2D(occ,(vec2(col,row)+.5)/vec2(cols,rows))*255.+.5);
    float has=step(3.5,o.a),k=o.a-4.*has;
    vec3 lum=vec3(k>1.5?mix(.27,.15,smoothstep(.3,1.3,deep)):.022);
    if(has>.5&&o.b>.5){
      float q=o.r+256.*o.g;vec3 c;
      if(o.b>1.5)c=pick(hires,(vec2(mod(q,hin),floor(q/hin))+clamp(l,.012,.988))/hin,log2(4096./hin/pz));
      else c=pick(atlas,(vec2(mod(q,128.),floor(q/128.))+clamp(l,.02,.98))/128.,log2(32./pz));
      lum=mix(vec3(dot(c,vec3(.299,.587,.114))),c,ink); /* preto e branco; a cor fica só na janelinha */
    }
    else if(k>1.5)lum=vec3(tile(vec2(col,row),f,d*cl*R/slope)*(.3+.45*(.45+.55*hash(vec2(col,row),5.)))+26./255.); /* terra ainda sem capa: a mesma figura do globo, nunca um vazio cinza */
    lum*=.35+.65*z;
    /* quadradinho minúsculo na tela: sem o vão preto em volta, que escurecia tudo */
    return lum*mix(1.,clamp(.5-max(e.x,e.y)*pz,0.,1.),smoothstep(3.,8.,pz));
  }
  vec3 scene(vec2 p,float slope){
    vec3 far=vec3(0.);float w=1.;
    if(form<1.){
      vec2 wp=vec2(view.x*.5,view.y*.5-56.)+(p-ctr)/zoom,g=wp/sub,id=floor(g),q;
      float h=.8*hash(id,9.);w=smoothstep(h,h+.2,form);
      if(w<1.){
        float on=ground((id+.5)*sub,q),shade=.35+.65*q.y,tone=toneOf(id);
        far=vec3(tile(id,fract(g),sub*zoom/slope)*mix(.085*q.x,.3+.45*tone,on)*shade+mix(5./255.*q.x,26./255.*shade,on));
        if(w<=0.)return far;
      }
    }
    return mix(far,wall(p,slope),w);
  }
  void main(){
    vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/dpr;
    /* bordas arredondadas, como a tela do iPhone */
    vec2 e=abs(p-view*.5)-(view*.5-57.);
    float edge=1.-smoothstep(-6.,4.,length(max(e,0.))+min(max(e.x,e.y),0.)-52.);
    float slope=1.;
    vec2 d=p-finger;float u=length(d)/70.;
    if(amp>0.&&u<1.){float k=1.-1./(1.+.55*amp),w=1.-u*u;p=finger+d*(1.-k*w*w);slope=1.-k*w*(1.-5.*u*u);}
    vec3 col=scene(p,slope);
    gl_FragColor=vec4(col*edge,1.);
  }`;
  let U={},perm=null,permKey='',permTag=null,permRev=-1,landAt=null;
  let occTx=null,atTx=null,hiTx=null;
  const texp=(mn,mg)=>{for(const [p,v] of [[gl.TEXTURE_MIN_FILTER,mn],[gl.TEXTURE_MAG_FILTER,mg],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v)};
  const onTex=(n,tx,f)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,tx);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);f();gl.activeTexture(gl.TEXTURE0)};
  function setup(){
    occTx=gl.createTexture();permKey='';
    onTex(1,occTx,()=>{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));texp(gl.NEAREST,gl.NEAREST)});
    atTx=hiTx=null;gl.getExtension('EXT_shader_texture_lod');
    const pr=gl.createProgram();
    for(const [t,src] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s));gl.attachShader(pr,s)}
    gl.linkProgram(pr);gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const a=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    for(const n of ['res','view','ctr','finger','bY','bN','bH','dpr','zoom','cols','rows','amp','time','deep','lon0','lat0','sub','hin','form','ink','land','occ','atlas','hires'])U[n]=gl.getUniformLocation(pr,n);
    // mapa da terra (branco = terra), embutido aqui: não baixa nada
    const tx=gl.createTexture(),put=src=>{gl.bindTexture(gl.TEXTURE_2D,tx);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)};
    const im=new Image();im.onload=()=>{put(im);permKey='';
      const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,512,256);const d=g.getImageData(0,0,512,256).data;landAt=(la,lo)=>d[(Math.max(0,Math.min(255,Math.floor((.5-la/180)*256)))*512+Math.floor(((lo/360+.5)%1+1)%1*512)%512)*4]>127};im.src=LAND;
  }
  if(gl){setup();cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',setup)}

  let on=false,count=1,W=1,H=1,dpr=1,cell=4,cols=1,rows=1,geo=4,dirty=true,z=1,amp=0,target=0,deep=0,spin=-70,tilt=-8,vs=0,vt=0,rest=0,home=false,fx=0,fy=0,raf=0,last=0,drawn='',form=0;
  // deep é o zoom inteiro, do globo (0) até a figura grande (far()). A parede e o globo crescem juntos, na mesma medida
  const far=()=>Math.max(2.2,Math.log(78/cell));
  // o dedo sempre gira o globo, de longe ou de perto
  const turn=(a,b)=>{spin=((spin+a)%360+360)%360;tilt=Math.max(-75,Math.min(75,tilt+b))};
  const GR=()=>165*Math.min(W/390,H/700); // raio do globo, em pontos da tela
  let ox=0,oy=0; // o globo desliza um pouco quando o cartão não cabe
  let midY=0; // meio do espaço livre: do alto visível até os números. No Safari a tela (lvh) é maior do que a parte à vista
  const X0=()=>W/2+ox,Y0=()=>midY+oy;
  function clamp(){deep=Math.min(far(),Math.max(0,deep));z=Math.exp(deep)}
  function layout(){
    W=cv.clientWidth||innerWidth;H=cv.clientHeight||innerHeight;dpr=Math.min(3,devicePixelRatio||1);if(W*H*dpr*dpr>5.5e6)dpr=Math.sqrt(5.5e6/W/H);
    // mudar o tamanho apaga o desenho (a tela pisca preto): só quando mudou de verdade
    const w=Math.round(W*dpr),h=Math.round(H*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    const nt=nums.getBoundingClientRect().top;midY=nt>0?nt/2-cv.getBoundingClientRect().top:H/2-56;
    geo=4.2*Math.min(W/390,H/700);cell=(G?G.d[0]:.019)*GR();dirty=true;clamp();
  }
  // desenha atrás da tela de entrada até o globo estar no lugar, para ele não aparecer montando. No máximo 2,5 s
  let warm=false;
  async function prepare(){
    if(!on||!gl||document.hidden)return;
    warm=true;dirty=true;try{for(let i=0;i<50&&(dirty||early||!perm);i++)await sleep(50)}finally{warm=false}
  }
  function draw(t){
    raf=on?requestAnimationFrame(draw):0;
    if(!gl||document.hidden||$('#lock')&&!warm)return; // atrás da tela de código não desenha (poupa bateria), a não ser para deixar o globo pronto antes de ela sair
    const moving=Math.abs(amp-target)>.005||pts.size||home||C?.go||vd||vs||vt||(form>0&&form<1);
    if(!moving&&t-last<33)return; // parado: menos quadros, poupa bateria
    const dt=Math.min(50,t-last||16);last=t;
    // girou com o dedo: continua no embalo e vai freando; um segundo depois volta a girar sozinho
    if(!pts.size&&(vs||vt)){turn(vs*dt,vt*dt);const k=Math.exp(-dt/520);vs*=k;vt*=k;if(Math.abs(vs)+Math.abs(vt)<.002/z)vs=vt=0;rest=0}
    else if(pts.size)rest=0;else rest+=dt;
    if(rest>1000&&deep<.08&&!matchMedia('(prefers-reduced-motion:reduce)').matches)spin=(spin+dt*.003*(1-deep/.08)*Math.min(1,(rest-1000)/1200))%360; // vai parando de girar conforme aproxima
    // soltou os dedos: o zoom continua um pouquinho e vai freando
    if(vd&&pts.size<2){zoomAt(zx,zy,Math.exp(vd*dt),1);vd*=Math.exp(-dt/170);if(Math.abs(vd)<.00004||deep<=0||deep>=far())vd=0}
    if(home){deep-=dt*.0052*Math.min(1,(deep+.03)/.9)*Math.min(1,(ho+=dt)/260);tilt+=(-8-tilt)*Math.min(1,dt/500);if(deep<.004){deep=0;home=false}clamp()}
    amp+=(target-amp)*Math.min(1,dt/120);if(amp<.005&&!target)amp=0;
    card(t);ensure();thumbs(t,moving);
    // as formas só dão lugar às capas depois que cada álbum já tem o seu lugar
    const x01=Math.max(0,Math.min(1,(deep-.07)/.26)),goal=perm?x01*x01*(3-2*x01):0,df=dt/420;
    form=form<goal?Math.min(goal,form+df):Math.max(goal,form-df);
    const now=[ox,oy,z,W,H,amp,spin,tilt,form].join();if(deep>.3&&!dirty&&now===drawn)return;drawn=now;dirty=false;
    gl.viewport(0,0,cv.width,cv.height);
    gl.uniform2f(U.res,cv.width,cv.height);gl.uniform2f(U.view,W,H);gl.uniform2f(U.ctr,X0(),Y0());gl.uniform2f(U.finger,fx,fy);if(G){gl.uniform4f(U.bY,...G.y);gl.uniform4f(U.bN,...G.n);gl.uniform4f(U.bH,...G.h)}
    gl.uniform1f(U.dpr,dpr);gl.uniform1f(U.zoom,z);gl.uniform1f(U.cols,cols);gl.uniform1f(U.rows,rows);
    gl.uniform1f(U.amp,amp);
    gl.uniform1f(U.deep,deep);gl.uniform1f(U.lon0,spin);gl.uniform1f(U.lat0,tilt);
    gl.uniform1i(U.land,0);gl.uniform1i(U.occ,1);gl.uniform1i(U.atlas,2);gl.uniform1i(U.hires,3);gl.uniform1f(U.hin,HN);gl.uniform1f(U.form,form);gl.uniform1f(U.sub,geo);gl.uniform1f(U.time,(t/1000)%3600);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  /* ---------- cada álbum no lugar de onde é o artista ---------- */
  // a Terra inteira é dividida em quadradinhos, tantos quantos são os álbuns com capa. Cada álbum ganha UM lugar fixo, dentro do país
  // do artista. País cheio: a terra livre mais perto. Nada vai para a água, nada se repete e nada sai do lugar ao girar o globo
  const CTY=(()=>{const b=atob(COUNTRIES_RLE),g=new Uint8Array(259200);let p=0;for(let i=0;i<b.length;i+=2){const n=b.charCodeAt(i+1);g.fill(b.charCodeAt(i),p,p+n);p+=n}return g})();
  const cty=(la,lo)=>CTY[Math.max(0,Math.min(359,Math.floor((90-la)*2)))*720+Math.floor((((lo+180)%360+360)%360)*2)%720];
  const at=id=>perm&&id<perm.length?perm[id]:-1; // -1: quadradinho sem álbum
  let kind=null,cellOf=null,elig=null,spare=null,keys=null,arrT=-1e9,stale=false,pcOf=new Map(),nCov=0,holes=0;
  function ensure(){
    if(!api.place||!landAt||!thOK||early&&!api.tag().length)return;
    const tag=api.tag(),rev=api.rev?.();
    if(!perm){waitA||=last;if(api.ready&&!api.ready()&&last-waitA<5000)return;return arrange(tag,rev)} // espera os lugares, que são calculados aos poucos
    if(permTag!==tag){ // a lista mudou (play novo, capa nova): cada álbum continua onde está
      const ix=new Map();tag.forEach((o,i)=>ix.set(o.k,i));
      if(early){ // o diário chegou: dá nome a cada álbum do pacote
        tag.forEach((o,i)=>{const h='#'+hs(o.k),t=TH.get(h);ix.set(h,i);if(t){TH.delete(h);TH.set(o.k,t)}});for(const k of [...TH.keys()])if(k[0]==='#')TH.delete(k);
        for(const id in keys){const i=ix.get(keys[id]);if(i!==undefined)keys[id]=tag[i].k}
        pcOf=null;early=false;if(holes)remenda=last||1}
      permTag=tag;stale=true;cellOf=new Int32Array(count).fill(-1);
      const el=new Uint8Array(count);for(let id=0;id<perm.length;id++){const i=keys[id]===undefined?-1:ix.get(keys[id])??-1;perm[id]=i;if(i>=0&&i<count){cellOf[i]=id;el[i]=1}else perm[id]=-1}
      elig=el;spare=null;permKey=''}
    if(permKey===''){permKey='ok';paint()}
    // o pacote veio com lugares vazios: completa assim que o diário chega, sem esperar a vez (e sem o dedo na tela)
    if(remenda&&!early&&!pts.size&&!vd&&!C&&(!api.ready||api.ready()||last-remenda>5000)){remenda=0;return arrange(tag,rev)}
    // com o globo parado, de tempos em tempos: entra quem ganhou capa ou país
    if((deep<.02&&last-arrT>gapA||holes&&!vd&&!C&&last-arrT>gapA/3)&&!pts.size){const n=api.nCov?.()||0;if(stale||permRev!==rev||n!==nCov)arrange(tag,rev);else arrT=last}
  }
  /* quadradinhos da Terra: quatro faixas de cada lado do equador; dentro da faixa são quadrados perfeitos e alinhados */
  let G=null;
  const merc=la=>Math.atanh(Math.sin(la*Math.PI/180)),unm=m=>Math.asin(Math.tanh(m))*180/Math.PI;
  function grid(n0){
    const n=[n0,...[.656,.4,.2].map(k=>Math.max(8,Math.round(n0*k)))],d=n.map(x=>2*Math.PI/x),y=[],h=[0];let at=0;
    [49,66.4,78.5,86].forEach((la,b)=>{const r=Math.max(1,Math.round((merc(la)-at)/d[b]));at+=r*d[b];y.push(at);h.push(h[b]+r)});
    return {n,d,y,h:h.slice(0,4),H:h[4]};
  }
  const bandOf=r=>r>=G.h[3]?3:r>=G.h[2]?2:r>=G.h[1]?1:0;
  // número do quadradinho num lugar do mundo, e o meio de cada quadradinho
  function cellAt(la,lo){const m=merc(la),a=Math.abs(m);if(a>=G.y[3])return -1;const b=a>=G.y[2]?3:a>=G.y[1]?2:a>=G.y[0]?1:0,r=G.h[b]+Math.floor((a-(b?G.y[b-1]:0))/G.d[b]);
    return (m>=0?G.H+r:G.H-1-r)*G.n[0]+Math.min(G.n[b]-1,Math.floor((((lo/360+.5)%1+1)%1)*G.n[b]))}
  function posOf(id){const row=Math.floor(id/G.n[0]),c=id%G.n[0],r=row>=G.H?row-G.H:G.H-1-row,b=bandOf(r),m=(b?G.y[b-1]:0)+(r-G.h[b]+.5)*G.d[b];
    return {la:unm(row>=G.H?m:-m),lo:(c+.5)/G.n[b]*360-180,b}}
  // quanto mais demora para arrumar, mais espera até a próxima vez (mínimo 25 s): capas novas chegando não podem travar a tela
  let gapA=25000,waitA=0;
  function arrange(tag,rev){const t=performance.now();arrange0(tag,rev);const d=performance.now()-t;gapA=Math.min(18e4,Math.max(25000,d*600))}
  function arrange0(tag,rev){
    permTag=tag;permRev=rev;stale=false;arrT=last;thBg=0;permKey='ok';nCov=api.nCov?.()||0;
    // só entra quem tem capa (quem ainda não tem ficaria como um buraco); sem capa nenhuma, entram todos.
    // cabem 16 mil miniaturas: ficam com elas os mais ouvidos que têm capa e lugar conhecido
    let L=[];elig=new Uint8Array(count);spare=null;for(let i=0;i<count&&L.length<MAXT-200;i++){const u=api.cover(i);if(u&&!thFail.has(thURL(u))&&api.place(i))L.push(i)}
    if(!L.length)for(let i=0;i<count&&L.length<MAXT-200;i++)L.push(i);
    const old=new Map();if(perm&&G)for(let id=0;id<perm.length;id++)if(perm[id]>=0&&keys[id]!==undefined)old.set(keys[id],id);
    let N,own,land;
    const scan=n0=>{G=grid(n0);cols=n0;rows=G.H*2;N=cols*rows;kind=new Uint8Array(N);own=new Uint8Array(N);land=0;
      for(let row=0;row<rows;row++){const nb=G.n[bandOf(row>=G.H?row-G.H:G.H-1-row)],la=posOf(row*cols).la;
        for(let c=0;c<nb;c++){const lo=(c+.5)/nb*360-180,id=row*cols+c;if(landAt(la,lo)){kind[id]=2;own[id]=cty(la,lo);land++}else kind[id]=1}}};
    // a terra não pode ter mais quadradinhos do que álbuns, senão sobra lugar vago
    const g0=old.size>200?G.n[0]:0;let n0=g0,same=false;if(g0){scan(g0);same=land<=L.length&&L.length<land*1.12}
    if(!same){n0=Math.max(16,Math.min(460,Math.ceil(Math.sqrt(L.length)*3.6)));scan(n0)}
    for(let t=0;t<40&&land>L.length&&n0>16;t++){n0=Math.max(16,Math.min(n0-1,Math.floor(n0*Math.sqrt(L.length/land))));scan(n0)}
    cell=G.d[0]*GR();
    const out=new Int32Array(N).fill(-1);cellOf=new Int32Array(count).fill(-1);keys=[];const was=pcOf;pcOf=new Map();
    const put=(id,i)=>{out[id]=i;cellOf[i]=id;elig[i]=1;keys[id]=tag[i]?.k};
    // as casas de cada país, embaralhadas sempre do mesmo jeito
    const where=i=>{const g=api.place(i);return g?cty(g[0],g[1])||-1:0};
    if(same)for(const i of L){const k=tag[i]?.k,id=old.get(k);if(id!==undefined&&(!was||was.get(k)===where(i)))put(id,i)}
    for(const i of L)pcOf.set(tag[i]?.k,where(i));
    const free=new Map();for(let id=0;id<N;id++)if(own[id]&&out[id]<0){let l=free.get(own[id]);if(!l)free.set(own[id],l=[]);l.push(id)}
    for(const [c,l] of free){let sd=c*7919+13;for(let i=l.length-1;i>0;i--){sd=sd*16807%2147483647;const j=sd%(i+1),t=l[i];l[i]=l[j];l[j]=t}}
    const rnd=(i,k)=>{const v=Math.sin(i*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)},wait=new Map(),PS=new Map(),ps=id=>{let p=PS.get(id);if(!p)PS.set(id,p=posOf(id));return p};
    const lost=[];
    for(const i of L){
      if(cellOf[i]>=0)continue;
      const g=api.place(i);if(!g){lost.push(i);continue}
      const c=cty(g[0],g[1]),l=free.get(c);
      if(!l?.length){const k=c||-1-i;let w=wait.get(k);if(!w)wait.set(k,w=[]);w.push(i);continue}
      if(api.vague(g)){put(l.pop(),i);continue} // só se sabe o país: um lugar qualquer dele
      const rr=9*Math.pow(rnd(i,1),1.6),an=6.283*rnd(i,2),la=g[0]+rr*Math.sin(an),lo=g[1]+rr*Math.cos(an),cl=Math.cos(la/57.3);let bi=0,bd=1e9; // em volta da cidade
      for(let k=0;k<l.length;k++){const p=ps(l[k]),dx=(p.lo-lo)*cl,dy=p.la-la,d=dx*dx+dy*dy;if(d<bd){bd=d;bi=k}}
      put(l[bi],i);l[bi]=l[l.length-1];l.pop();
    }
    // quem não coube vai para a terra livre mais perto do país dele. Nenhum álbum aparece duas vezes
    const side=(id,f)=>{const row=Math.floor(id/cols),c=id%cols,nb=r=>G.n[bandOf(r>=G.H?r-G.H:G.H-1-r)],n=nb(row);f(row*cols+(c+1)%n);f(row*cols+(c+n-1)%n);
      for(const r of [row-1,row+1])if(r>=0&&r<rows){const m=nb(r);f(r*cols+(m===n?c:Math.min(m-1,Math.floor((c+.5)/n*m))))}};
    const grow=has=>{const lab=new Int32Array(N),q=[],l=[],seen=new Set();
      for(let id=0;id<N;id++)if(own[id]&&has.has(own[id])){lab[id]=own[id];q.push(id);seen.add(own[id])}
      for(const [c,w] of has)if(!seen.has(c)){const g=api.place(w[0]),id=cellAt(g[0],g[1]);if(id>=0&&!lab[id]){lab[id]=c;q.push(id)}}
      for(let n=0;n<q.length;n++){const id=q[n];if(kind[id]===2&&out[id]<0)l.push(id,lab[id]);side(id,k=>{if(!lab[k]&&kind[k]){lab[k]=lab[id];q.push(k)}})}
      return l};
    for(let t=0;t<60&&wait.size;t++){const l=grow(wait);let n=0;
      for(let k=0;k<l.length;k+=2){const w=wait.get(l[k+1]);if(w?.length){put(l[k],w.shift());n++}}
      for(const [c,w] of wait)if(!w.length)wait.delete(c);
      if(!n)break}
    const left=[...wait.values()].flat().concat(lost);for(let id=0;id<N&&left.length;id++)if(kind[id]===2&&out[id]<0)put(id,left.shift());
    // para achar depressa o que está à vista: a direção de cada álbum a partir do centro da Terra
    holes=0;for(let id=0;id<N;id++)if(kind[id]===2&&out[id]<0)holes++;
    perm=out;clamp();paint();
  }
  const VX=new Map();
  const dirOf=id=>{if(VX.g!==G){VX.clear();VX.g=G}let v=VX.get(id);if(!v){const p=posOf(id),a=p.la*Math.PI/180,o=p.lo*Math.PI/180;VX.set(id,v=[Math.cos(a)*Math.cos(o),Math.cos(a)*Math.sin(o),Math.sin(a),G.d[p.b]*Math.cos(a)])}return v};
  // onde um lugar do mundo aparece na tela (z: 1 no meio do globo, 0 na beirada) e o contrário
  function toScreen(v){const S=spin*Math.PI/180,T=tilt*Math.PI/180,a=v[0]*Math.cos(S)+v[1]*Math.sin(S),b=v[1]*Math.cos(S)-v[0]*Math.sin(S),r=GR()*z;
    return [X0()+b*r,Y0()-(Math.cos(T)*v[2]-Math.sin(T)*a)*r,Math.sin(T)*v[2]+Math.cos(T)*a]}
  function toEarth(x,y,lim=1){let u=(x-X0())/(GR()*z),v=(Y0()-y)/(GR()*z);const d=Math.hypot(u,v);if(d>=1&&lim===1)return null;if(d>lim){u*=lim/d;v*=lim/d}
    const T=tilt*Math.PI/180,w=Math.sqrt(Math.max(0,1-u*u-v*v));
    return [Math.asin(Math.max(-1,Math.min(1,w*Math.sin(T)+v*Math.cos(T))))*180/Math.PI,spin+Math.atan2(u,w*Math.cos(T)-v*Math.sin(T))*180/Math.PI]}
  /* ---------- miniaturas ---------- */
  // uma folha só com até 16.384 miniaturas de 32×32 em cores; fica guardada no aparelho, então só baixa uma vez.
  // baixa primeiro as que estão à vista, do meio para fora; depois as mais ouvidas, aos poucos
  const TH=new Map(),TP=[],MAXT=16384;let thOK=false,thQ=[],thN=0,thBg=0,thT=0,thTag=null,slot=null,atNew=false,occNew=false,atT=0,saveT=0,thGood=0,thBad=0;
  const thURL=u=>/mzstatic\.com/.test(u)?u.replace(/\/\d+x\d+(bb|cc|sr)?/,'/40x40$1'):/dzcdn\.net|deezer\.com/.test(u)?u.replace(/\/\d+x\d+-/,'/56x56-'):/sndcdn\.com/.test(u)?u.replace('-t500x500.','-large.'):u;
  const page=n=>TP[n>>8]||=new Uint16Array(262144); // 256 miniaturas por página, 2 bytes por ponto
  const putThumb=n=>gl.texSubImage2D(gl.TEXTURE_2D,0,n%128*32,(n>>7)*32,32,32,gl.RGB,gl.UNSIGNED_SHORT_5_6_5,page(n).subarray((n&255)*1024,((n&255)+1)*1024));
  function atlasUp(){ // cria a folha na placa de vídeo (e refaz, se ela foi perdida)
    atTx=gl.createTexture();onTex(2,atTx,()=>{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,4096,4096,0,gl.RGB,gl.UNSIGNED_SHORT_5_6_5,null);
      for(const t of TH.values())if(t.ok)putThumb(t.n);gl.generateMipmap(gl.TEXTURE_2D);texp(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR)});
  }
  const hs=t=>{let h=5381;for(let i=0;i<t.length;i++)h=h*33^t.charCodeAt(i);return (h>>>0).toString(36)};
  let lin='',rev=0,clOK=false,clBusy=false,clT=0,clErr=0;const upPg=new Set(); // família e versão das miniaturas; páginas que ainda não subiram
  async function thLoad(){
    try{const x=await dbGet('td-ix');if(x){lin=x.lin;rev=x.rev;for(const g of x.up||[])upPg.add(g);for(let g=0;g*256<x.ix.length;g++){const b=await dbGet('td-'+g);if(!(b instanceof Uint16Array)||b.length!==262144)continue;TP[g]=b;
      for(let n=g*256;n<Math.min(x.ix.length,(g+1)*256);n++)if(x.ix[n])TH.set(x.ix[n][0],{n,h:x.ix[n][1],up:x.ix[n][2]?x.ix[n][1]:'',ok:true})}}}catch(e){}
    thOK=true;slot=null;permKey='';if(atTx&&gl)atTx=null;
  }
  const thDirty=new Set(),thIx=()=>{const ix=[];for(const [k,t] of TH)if(t.ok)ix[t.n]=[k,t.h,t.up===t.h?1:0];return Array.from(ix,x=>x||0)};
  function thSave(){ // no aparelho: só as páginas que mudaram
    if(!state.db||!thDirty.size)return;
    try{const s=state.db.transaction('kv','readwrite').objectStore('kv');for(const g of thDirty)if(TP[g]&&!loP.has(g))s.put(TP[g],'td-'+g);s.put({lin,rev,ix:thIx(),up:[...upPg]},'td-ix');thDirty.clear()}catch(e){}
  }
  // cada página (256 miniaturas) vira uma imagem só de uns 100 KB
  const pcv=document.createElement('canvas');pcv.width=4096;pcv.height=64;const pcx=pcv.getContext('2d',{willReadFrequently:true});
  const spot=(n,f)=>{const X=n%128*32,Y=(n>>7&1)*32,o=(n&255)*1024;for(let y=0;y<32;y++)for(let x=0;x<32;x++)f(o+y*32+x,((Y+y)*4096+X+x)*4)};
  function drawPage(g,gray){const im=pcx.createImageData(4096,64),d=im.data,b=TP[g];for(let n=0;n<256;n++)spot(n,(a,q)=>{const v=b[a];let r=(v>>11)*255/31,e=(v>>5&63)*255/63,l=(v&31)*255/31;if(gray)r=e=l=.299*r+.587*e+.114*l;d[q]=r;d[q+1]=e;d[q+2]=l;d[q+3]=255});pcx.putImageData(im,0,0)}
  function packPage(g){drawPage(g);return pcv.toDataURL('image/jpeg',.8).split(',')[1]}
  /* pacote do globo: todas as capas em cinza (16×16), o lugar de cada uma e os números. Um pedido só, bem menor que o diário */
  let early=false,pkd=false,pkN,pkL='',pkG=0,remenda=0,pkT=-1e9,items=[];const loP=new Set(),loQ=new Set(); // loP: folhas que ainda só têm a versão pequena
  const u8s=a=>{let o='';for(let i=0;i<a.length;i+=8192)o+=String.fromCharCode.apply(null,a.subarray(i,i+8192));return btoa(o)};
  async function packOpen(alive){
    if(perm||!gl||!sess)return false;
    const p=await getKV('mz','pack');if(!p||p.ver!==1)return false;
    const im=new Image();im.src='data:image/jpeg;base64,'+p.img;await im.decode();
    for(let i=0;i<150&&(!thOK||!landAt);i++)await sleep(20);
    if(!alive()||perm||TH.size>300||!landAt)return false;
    const t=new Uint32Array(Uint8Array.from(atob(p.tab),c=>c.charCodeAt(0)).buffer),n=t.length/3,L=[];
    lin=p.lin;rev=p.rev;TH.clear();TP.length=0;upPg.clear();thSlots=n;loP.clear();
    for(let g=0;g*256<n;g++){pcx.drawImage(im,0,g*32,2048,32,0,0,4096,64);TP[g]=readPage();loP.add(g)}
    G=grid(p.n0);cols=p.n0;rows=G.H*2;const N=cols*rows;kind=new Uint8Array(N);perm=new Int32Array(N).fill(-1);keys=[];
    for(let row=0;row<rows;row++){const nb=G.n[bandOf(row>=G.H?row-G.H:G.H-1-row)],la=posOf(row*cols).la;for(let c=0;c<nb;c++)kind[row*cols+c]=landAt(la,(c+.5)/nb*360-180)?2:1}
    for(let k=0;k<n;k++){if(!t[k*3+1])continue;const h='#'+t[k*3+1].toString(36),u=t[k*3+2].toString(36);TH.set(h,{n:k,h:u,up:u,ok:true,lo:true});if(t[k*3]){perm[t[k*3]-1]=L.length;keys[t[k*3]-1]=h;L.push({k:h,id:t[k*3]-1})}}
    early=pkd=true;pkN=L.length;pkL=p.lin;pkG=p.n0;holes=0;for(let id=0;id<N;id++)if(kind[id]===2&&perm[id]<0)holes++;permTag=L;permKey='';slot=null;elig=new Uint8Array(L.length).fill(1);arrT=last;
    api.show(L.length,p.items);cellOf=new Int32Array(count).fill(-1);L.forEach((x,i)=>{cellOf[i]=x.id});cell=G.d[0]*GR();
    document.body.classList.add('mz');clamp();atlasUp();paint();permKey='ok';return true;
  }
  // refaz o pacote quando há bastante capa nova e nada mais para subir
  async function packSave(){
    if(!clOK||clBusy||clErr>2||!sess||early||remenda||!perm||!slot||syncing||last-pkT<40000)return;
    // m: quantas capas o pacote guardado tem no mapa. Os antigos não dizem: valem zero e são refeitos
    if(pkN===undefined){let x;try{x=await getKV('mz','packi')}catch(e){return}pkN=x?.m||0;pkG=x?.n0||0;pkL=x?.lin||lin}
    // vale o que está no mapa, não o que foi baixado: senão um globo com buracos era dado como completo e nunca mais refeito
    const subiu=t=>t?.ok&&t.up===t.h;let c=0,falta=0;for(let i=0;i<count;i++)if(cellOf[i]>=0)subiu(TH.get(permTag[i]?.k))?c++:falta++;
    if(!(pkN?c-pkN>=(upPg.size?2500:120)||c<pkN*.8&&!falta||(pkG!==G.n[0]||pkL!==lin)&&!upPg.size:c>=(upPg.size?1500:200)))return;
    clBusy=true;pkT=last;
    try{
      for(const g of [...loP])await fullPage(g); // sempre a partir das capas inteiras
      const n=thSlots||Math.max(...[...TH.values()].map(t=>t.n))+1,pg=Math.ceil(n/256),cv2=document.createElement('canvas');cv2.width=2048;cv2.height=pg*32;const x2=cv2.getContext('2d');
      for(let g=0;g<pg;g++){if(!TP[g])continue;drawPage(g,true);x2.drawImage(pcv,0,0,4096,64,0,g*32,2048,32)}
      const t=new Uint32Array(n*3);for(const [k,x] of TH)if(subiu(x)&&x.n<n){t[x.n*3+1]=parseInt(hs(k),36);t[x.n*3+2]=parseInt(x.h,36)}
      for(let i=0;i<count;i++)if(cellOf[i]>=0&&slot[i]>=0&&slot[i]<n&&t[slot[i]*3+1])t[slot[i]*3]=cellOf[i]+1;
      const n0=G.n[0];await putKV('mz',[['pack',{ver:1,lin,rev,n0,c,items,img:cv2.toDataURL('image/jpeg',.6).split(',')[1],tab:u8s(new Uint8Array(t.buffer))}],['packi',{c,m:c,n0,lin}]]);
      pkN=c;pkG=n0;pkL=lin;
    }catch(e){console.warn('pacote',e)}finally{clBusy=false}
  }
  // troca a versão pequena de uma folha pela inteira (as capas que chegaram depois ficam)
  async function fullPage(g){
    if(!loP.has(g)||loQ.has(g))return;loQ.add(g);
    try{const p=await getKV('mz',lin+'-'+g);
      if(!p){for(const [k,t] of TH)if(t.n>>8===g&&t.lo)TH.delete(k);loP.delete(g);thBg=0;return} // a folha nunca chegou à nuvem: baixa essas capas de novo
      const old=TP[g];await openPage(g,p);const b=TP[g];
      for(const t of TH.values())if(t.n>>8===g){if(t.lo)t.lo=false;else if(t.ok){const o=(t.n&255)*1024;b.set(old.subarray(o,o+1024),o)}}
      loP.delete(g);if(atTx)onTex(2,atTx,()=>{for(let n=g*256;n<(g+1)*256;n++)putThumb(n)});atNew=true}
    finally{loQ.delete(g)}
  }
  async function openPage(g,b64){
    const im=new Image();im.src='data:image/jpeg;base64,'+b64;await im.decode();pcx.drawImage(im,0,0);TP[g]=readPage();
  }
  function readPage(){const d=pcx.getImageData(0,0,4096,64).data,b=new Uint16Array(262144);for(let n=0;n<256;n++)spot(n,(a,q)=>{b[a]=(d[q]>>3)<<11|(d[q+1]>>2)<<5|d[q+2]>>3});return b}
  // abre as miniaturas que já estão na conta; sem elas (ou se este aparelho tem bem mais), sobe as daqui
  async function cloud(){
    if(clBusy||clOK||!sess||!canZip)return;clBusy=true;let outra=false;
    try{
      while(!thOK)await sleep(50);
      if(pkd){for(let i=0;i<100&&(i<25||early);i++)await sleep(200)} // abriu pelo pacote: confere o resto depois, sem atrapalhar
      const c=await getKV('mz','ix');
      if(pkd){pkd=false;
        if(!c||c.lin!==lin&&early){clErr=9;clOK=true;return}
        if(c.lin!==lin){outra=true;loP.clear()}else{ // as miniaturas da conta são de outra família: o pacote ficou velho, abre as de lá
        const by=[],ix=JSON.parse(await unzipT(c.z));thSlots=Math.max(thSlots,ix.length);
        ix.forEach((x,n)=>{if(!x||!thIdx.has(x[0]))return;const o=TH.get(x[0]);if(o&&o.n===n&&o.h===x[1])return;if(o&&o.ok&&!o.lo&&o.up!==o.h)return;const t={n,h:x[1],up:x[1],ok:false,wait:true,lo:true};TH.set(x[0],t);(by[n>>8]||=[]).push([x[0],t])});
        // capas do pacote que não estão na conta: só existem aqui pequenas e em cinza. Baixa de novo
        for(const [k,t] of TH)if(t.lo&&ix[t.n]?.[0]!==k)TH.delete(k);thBg=0;
        rev=clRev=c.rev;clLin=lin;
        await pool(4,Object.keys(by).map(Number),async g=>{try{if(loP.has(g))await fullPage(g);else{loP.add(g);TP[g]||=new Uint16Array(262144);await fullPage(g)}
          if(!loP.has(g))for(const [k,t] of by[g]){if(TH.get(k)!==t)continue;t.ok=true;const i=thIdx.get(k);if(i!==undefined)thNew.push([i,t.n])}}catch(e){}finally{for(const [,t] of by[g])t.wait=false}});
        clOK=true;return}}
      if(c&&(outra||!(c.lin===lin&&c.rev<=rev)&&c.n>=TH.size-300)){
        const ix=JSON.parse(await unzipT(c.z));lin=c.lin;rev=c.rev;TH.clear();TP.length=0;thSlots=ix.length;upPg.clear();slot=null;permKey='';
        const by=[];ix.forEach((x,n)=>{if(x){const t={n,h:x[1],up:x[1],ok:false,wait:true};TH.set(x[0],t);(by[n>>8]||=[]).push([x[0],t])}});
        clOK=true;pump();
        await pool(10,Object.keys(by).map(Number),async g=>{
          try{const p=await getKV('mz',c.lin+'-'+g);if(!p)throw 0;await openPage(g,p);thDirty.add(g);
            for(const [k,t] of by[g]){t.wait=false;t.ok=true;if(atTx)onTex(2,atTx,()=>putThumb(t.n));const i=thIdx.get(k);if(i!==undefined)thNew.push([i,t.n])}}
          catch(e){for(const [k,t] of by[g])t.wait=false} // essa página não veio: baixa as capas de novo
          await sleep(0)});
      }else if(!c||c.lin!==lin){const old=c?.lin;lin=Math.random().toString(36).slice(2,8);rev=0;for(const t of TH.values())t.up='';TP.forEach((p,g)=>upPg.add(g));clOld=old||'';clRev=c?.rev||0;clLin=old||'';clOK=true}
      else clOK=true;
      if(c&&c.lin===lin){clRev=c.rev;clLin=lin}
    }catch(e){console.warn('miniaturas',e);clOK=true;clErr=9}finally{clBusy=false;pump()}
  }
  let clOld='',clRev=0,clLin='';
  async function cloudSave(){
    if(!clOK||clBusy||clErr>2||!sess||!upPg.size||syncing)return;clBusy=true;
    try{
      const c=await getKV('mz','ix');
      if((c?.rev||0)!==clRev||(c?.lin||'')!==clLin){clErr=9;return} // outro aparelho mexeu: nesta sessão, só lê
      const g=[...upPg].filter(x=>TP[x]).slice(0,14);
      await pool(2,g,async x=>{const l=[...TH.values()].filter(t=>t.ok&&t.n>>8===x).map(t=>[t,t.h]),_=await fullPage(x);if(loP.has(x))return;const p=packPage(x);upPg.delete(x);try{await putKV('mz',[[lin+'-'+x,p]]);for(const [t,h] of l)t.up=h}catch(e){upPg.add(x);throw e}});
      // só entram na lista as que já subiram
      const ix=thIx().map(x=>x&&x[2]?[x[0],x[1]]:0);
      rev=clRev+1;await putKV('mz',[['ix',{lin,rev,n:ix.filter(Boolean).length,z:await zip(JSON.stringify(ix))}]]);clRev=rev;clLin=lin;clErr=0;thDirty.add(g[0]||0);
      if(clOld&&!upPg.size){const o=clOld;clOld='';if(o!==lin&&/^[a-z0-9]{3,}$/.test(o))sb('kv?store=eq.mz&k=like.'+o+'-*',{method:'DELETE'}).catch(e=>console.warn('miniaturas antigas',e))} // só as páginas da família antiga (família-número): 'ix', 'pack' e 'packi' não têm hífen
    }catch(e){clErr++;console.warn('miniaturas',e)}finally{clBusy=false}
  }
  const tcv=document.createElement('canvas');tcv.width=tcv.height=32;const tcx=tcv.getContext('2d',{willReadFrequently:true});
  let thSlots=0;const thFail=new Set();
  let thNew=[];
  function thGet(k,u){ // baixa uma miniatura
    thN++;load(u,im=>{thN--;
      if(!im){thBad++;thFail.add(u);return pump()}
      try{tcx.drawImage(im,0,0,32,32);const d=tcx.getImageData(0,0,32,32).data;
        let t=TH.get(k);if(!t){if(!thSlots)for(const x of TH.values())thSlots=Math.max(thSlots,x.n+1);if(thSlots<MAXT)t={n:thSlots++};else{ // folha cheia: usa a casa de quem não está no mapa
          if(!spare)spare=[...TH.keys()].filter(x=>{const i=thIdx.get(x);return i===undefined||!elig?.[i]});
          const old=spare.pop(),e=TH.get(old);if(!e)return pump();TH.delete(old);const i=thIdx.get(old);if(i!==undefined)slot[i]=-1;t={n:e.n}}
          TH.set(k,t)}t.wait=false;
        const pg=page(t.n),o=(t.n&255)*1024;for(let i=0;i<1024;i++)pg[o+i]=(d[i*4]>>3)<<11|(d[i*4+1]>>2)<<5|d[i*4+2]>>3;
        t.h=hs(u);t.ok=true;t.lo=false;thGood++;thDirty.add(t.n>>8);upPg.add(t.n>>8);if(atTx)onTex(2,atTx,()=>putThumb(t.n));
        const i=thIdx.get(k);if(i!==undefined)thNew.push([i,t.n])}
      catch(e){thBad++;thFail.add(u)}
      pump()});
  }
  let thIdx=new Map();
  // imagens nítidas, só das que estão à vista de perto. No celular 256 de 256 pontos; no computador 1.024 de 128
  let HN=32;const HI=new Map(),hiFree=[],hiFail=new Set();let hiN=0,hiQ=[],hiNew=[],hcv=null,hcx=null;
  function hiUp(){HN=W<600?16:32;HI.clear();hiFree.length=0;hiNew=[];for(let n=HN*HN-1;n>=0;n--)hiFree.push(n);hcv=document.createElement('canvas');hcv.width=hcv.height=4096/HN;hcx=hcv.getContext('2d');
    if(hiTx)gl.deleteTexture(hiTx);hiTx=gl.createTexture();onTex(3,hiTx,()=>{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,4096,4096,0,gl.RGB,gl.UNSIGNED_SHORT_5_6_5,null);gl.generateMipmap(gl.TEXTURE_2D);texp(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR)})}
  const hiURL=u=>{const p=HN===16?250:150;return /mzstatic\.com/.test(u)?u.replace(/\/\d+x\d+(bb|cc|sr)?/,`/${p}x${p}$1`):/dzcdn\.net|deezer\.com/.test(u)?u.replace(/\/\d+x\d+-/,`/${p}x${p}-`):/sndcdn\.com/.test(u)?u.replace('-t500x500.','-t300x300.'):u};
  function hiGet(i){
    const u=api.cover(i);if(!u||HI.has(i)||hiFail.has(u)||!hiFree.length)return;
    const n=hiFree.pop(),tx=hiTx,h={n,ok:false,i,u,k:permTag[i].k};HI.set(i,h);hiN++;
    load(hiURL(u),im=>{hiN--;if(hiTx!==tx||HI.get(h.i)!==h)return;
      if(im)try{const q=4096/HN;hcx.drawImage(im,0,0,q,q);onTex(3,hiTx,()=>gl.texSubImage2D(gl.TEXTURE_2D,0,n%HN*q,Math.floor(n/HN)*q,gl.RGB,gl.UNSIGNED_SHORT_5_6_5,hcv));hiNew.push(h);return}catch(e){}
      HI.delete(h.i);hiFree.push(n);hiFail.add(u)});
  }
  function hiDrop(i){const h=HI.get(i);if(!h?.ok)return;HI.delete(i);hiFree.push(h.n);mark(i)}
  // imagem de outro site que o navegador deixe copiar para o mapa. Se o site das capas não deixar, pede a cópia a um serviço de imagens (weserv)
  const hostBad={},hostOK={};
  function load(u,done){
    let host='';try{host=new URL(u).host.split('.').slice(-2).join('.')}catch(e){return done(null)}
    const go=(src,direct)=>{const im=new Image();im.crossOrigin='anonymous';im.decoding='async';let end=false;
      const fin=ok=>{if(end)return;end=true;clearTimeout(tm);im.onload=im.onerror=null;
        if(ok){if(direct)hostOK[host]=1;return done(im)}
        if(direct&&!hostOK[host]&&(hostBad[host]=(hostBad[host]||0)+1))return go(prox(u),false);done(null)};
      const tm=setTimeout(()=>fin(false),15000);im.onload=()=>fin(true);im.onerror=()=>fin(false);im.src=src};
    const prox=x=>'https://images.weserv.nl/?output=jpg&url='+encodeURIComponent(x);
    if(hostBad[host]>5&&!hostOK[host])go(prox(u),false);else go(u,true);
  }
  // escreve no mapa como está um álbum agora
  const px4=new Uint8Array(4);
  function texel(i,id,m,o){const h=HI.get(i),n=slot[i],k=kind[id]+4;if(h?.ok){m[o]=h.n&255;m[o+1]=h.n>>8;m[o+2]=2}else if(n>=0){m[o]=n&255;m[o+1]=n>>8;m[o+2]=1}else m[o]=m[o+1]=m[o+2]=0;m[o+3]=k}
  function mark(i){const id=cellOf?cellOf[i]:-1;if(!(id>=0)||!slot)return;texel(i,id,px4,0);onTex(1,occTx,()=>gl.texSubImage2D(gl.TEXTURE_2D,0,id%cols,Math.floor(id/cols),1,1,gl.RGBA,gl.UNSIGNED_BYTE,px4));dirty=true}
  // qual miniatura é de cada álbum da lista
  function slots(){if(slot&&thTag===permTag)return;thTag=permTag;let hiOld=null;slot=new Int32Array(count).fill(-1);thIdx=new Map();thBg=0;thNew=[];
    if(HI.size){const l=[...HI.values()];HI.clear();hiOld=l}
    (permTag||[]).forEach((o,i)=>{if(i>=count)return;thIdx.set(o.k,i);const t=TH.get(o.k);if(t?.ok)slot[i]=t.n});
    if(hiOld)for(const h of hiOld){const i=thIdx.get(h.k);if(i!==undefined&&api.cover(i)===h.u){h.i=i;HI.set(i,h)}else hiFree.push(h.n)}}
  function paint(){
    slots();const N=perm.length,m=new Uint8Array(N*4);
    for(let id=0;id<N;id++){const i=perm[id],o=id*4;if(i<0)m[o+3]=kind[id];else texel(i,id,m,o)}
    onTex(1,occTx,()=>{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,cols,rows,0,gl.RGBA,gl.UNSIGNED_BYTE,m);texp(gl.NEAREST,gl.NEAREST)});dirty=true;
  }
  const need=i=>{const u=api.cover(i);if(!u)return '';const x=thURL(u),t=TH.get(permTag[i].k);return t?.wait||t?.ok&&t.h===hs(x)||thFail.has(x)?'':x};
  function pump(){
    if(!on||!thOK||(!clOK&&sbOn())||!permTag||document.hidden||!navigator.onLine)return;
    while(thN<32&&thQ.length){const i=thQ.shift(),u=need(i);if(u)thGet(permTag[i].k,u)}
    // sem nada à vista para baixar: as mais ouvidas, com calma
    while(thN<12&&!thQ.length&&thBg<count){const i=thBg++,u=elig&&!elig[i]?'':need(i);if(u)thGet(permTag[i].k,u)}
  }
  // o que está à vista, do meio para fora
  function inView(f){const l=[],mx=W/2,my=midY;
    for(let i=0;i<count;i++){const id=cellOf[i];if(!(id>=0))continue;const p=toScreen(dirOf(id));if(p[2]>.06&&p[0]>-20&&p[0]<W+20&&p[1]>-20&&p[1]<H+20&&f(i))l.push([(p[0]-mx)*(p[0]-mx)+(p[1]-my)*(p[1]-my),i])}
    return l.sort((p,q)=>p[0]-q[0]).map(p=>p[1])}
  let mipT=0,askAt='';
  function thumbs(t,moving){
    if(!atTx&&thOK){atlasUp();slot=null;permKey=''}
    if(t-thT<300)return;thT=t;
    if(!perm||deep<.13){thQ=[];pump()}
    else{
      slots();const s=cell*z;
      if(!moving||!thQ.length){thQ=inView(i=>slot[i]<0);if(s<14)thQ.sort((a,b)=>a-b);thQ=thQ.slice(0,1500)}pump();
      if(loP.size&&!early&&s>=11){const q=new Set(inView(i=>slot[i]>=0&&loP.has(slot[i]>>8)).map(i=>slot[i]>>8));for(const g of q)if(loQ.size<6)fullPage(g).catch(()=>{})}
      // de perto: imagens nítidas
      if(s>=30&&W*H/s/s<HN*HN*.92||s>=60){
        if(!hiTx)hiUp();
        const v=inView(()=>true),vs1=new Set(v);
        if(hiFree.length<v.length)for(const i of [...HI.keys()])if(!vs1.has(i))hiDrop(i);
        for(const i of v){if(hiN>=16)break;hiGet(i)}
        // parou aqui: procura a capa das que ainda não têm
        const at1=spin+'|'+tilt+'|'+z;if(!moving&&!C&&at1!==askAt){askAt=at1;let n=0;for(const i of v)if(n<40&&!api.cover(i)&&api.want(i))n++}
      }
    }
    // com o dedo na tela não mexe na placa de vídeo; as novas entram todas juntas, meio segundo depois
    if(!pts.size&&!vd&&t-mipT>(moving?1200:500)){mipT=t;
      if((thNew.length||atNew)&&atTx){atNew=false;onTex(2,atTx,()=>gl.generateMipmap(gl.TEXTURE_2D));slots();const l=thNew;thNew=[];for(const [i,n] of l)slot[i]=n;if(l.length>400&&perm&&kind)paint();else for(const [i] of l)mark(i)}
      if(hiNew.length&&hiTx){onTex(3,hiTx,()=>gl.generateMipmap(gl.TEXTURE_2D));const l=hiNew;hiNew=[];for(const h of l)if(HI.get(h.i)===h){h.ok=true;mark(h.i)}}
      if(t-saveT>8000){saveT=t;thSave();if(t-clT>12000){clT=t;cloudSave().then(packSave)}}}
  }
  const small=u=>/mzstatic\.com/.test(u)?u.replace(/\/\d+x\d+(bb|cc|sr)?/,'/200x200$1'):/dzcdn\.net|deezer\.com/.test(u)?u.replace(/\/\d+x\d+-/,'/250x250-'):/sndcdn\.com/.test(u)?u.replace('-t500x500.','-t300x300.'):u;
  /* ---------- cartão do álbum ---------- */
  let C=null,tapTm; // C: cartão aberto {de, para, câmera, p de 0 a 1}
  // qual figura está neste ponto da tela (só com a parede ampliada o bastante para o dedo acertar)
  function hit(x,y){
    if(deep<1.2||!perm)return null;const e=toEarth(x,y);if(!e)return null;
    const id=cellAt(e[0],e[1]);if(id<0||at(id)<0)return null;
    const v=dirOf(id),p=toScreen(v),s=v[3]*GR()*z;if(s<15)return null;
    return {i:at(id),x:p[0],y:p[1],s:s*.8,id};
  }
  // copia a figura exatamente como está na parede
  function figure(h){
    const c=posOf(h.id);gl.viewport(0,0,cv.width,cv.height);
    gl.uniform2f(U.ctr,W/2,H/2);gl.uniform1f(U.lon0,c.lo);gl.uniform1f(U.lat0,c.la);gl.uniform1f(U.zoom,77.5/(dirOf(h.id)[3]*GR()));gl.uniform1f(U.amp,0);gl.uniform1f(U.deep,9);gl.uniform1f(U.ink,1);gl.uniform1f(U.form,1);gl.drawArrays(gl.TRIANGLES,0,3);gl.uniform1f(U.ink,0);
    pvf.width=pvf.height=Math.round(62*dpr);
    pvf.getContext('2d').drawImage(cv,Math.round((W/2-31)*dpr),Math.round((H/2-31)*dpr),pvf.width,pvf.height,0,0,pvf.width,pvf.height);last=0;dirty=true;
  }
  function open(h,html,label){
    pvt.innerHTML=html;pvc.setAttribute('aria-label',label);pv.classList.add('on');figure(h);
    const u=api.capsOn?.()&&api.cover?.(h.i);pvi.hidden=true;if(u){pvi.onload=()=>{pvi.hidden=false};pvi.onerror=()=>{if(pvi.getAttribute('src')!==u)pvi.src=u};pvi.removeAttribute('src');pvi.src=small(u);if(pvi.complete&&pvi.naturalWidth)pvi.hidden=false}
    const ch=pvc.offsetHeight,floor=nums.getBoundingClientRect().top-12,lim=(v,a,b)=>Math.max(a,Math.min(b,v));
    // se o cartão não cabe em volta da figura, a parede desliza só o necessário
    const x=lim(h.x,96,W-96),y=lim(h.y,64+47,floor-ch+47);
    vs=vt=0;target=0;C={h,x0:h.x,y0:h.y,x,y,ch,p:0,to:1,go:1,t:0,done:null};place(0);
  }
  function close(done){if(!C||C.to===0)return;C.to=0;C.go=1;C.t=0;C.done=done||null}
  function card(t){
    if(!C?.go)return;
    if(!C.t){C.t=t;C.from=C.p}
    const k=Math.min(1,(t-C.t)/(C.to?360:230));C.p=C.from+(C.to-C.from)*k;place(C.p);
    if(k===1){C.go=0;if(!C.to){const d=C.done;ox=oy=0;C=null;pv.classList.remove('on');nums.style.opacity='';d?.()}}
  }
  function place(p){
    const e=1-Math.pow(1-p,3),x=C.x0+(C.x-C.x0)*e,y=C.y0+(C.y-C.y0)*e,q=1-e;
    ox=x-C.x0;oy=y-C.y0; // o globo acompanha a figura
    pvd.style.opacity=.8*e;nums.style.opacity=1-.6*e;
    pvc.style.transform=`translate(${x-84}px,${y-47}px)`;
    pvc.style.clipPath=`inset(${16*q}px ${53*q}px ${(C.ch-78)*q}px ${53*q}px round ${2+14*e}px)`;
    pvb.style.opacity=Math.min(1,p*6);
    pvf.style.transform=pvi.style.transform=`scale(${(C.h.s+(62-C.h.s)*e)/62})`;
    const w=Math.max(0,Math.min(1,(p-.3)/.5));pvt.style.opacity=w;pvt.style.transform=`translateY(${6*(1-w)}px)`;
  }
  function wipe(){if(!C)return;ox=oy=0;C=null;pv.classList.remove('on');nums.style.opacity=''}
  pv.addEventListener('click',e=>{e.stopPropagation();if(pvc.contains(e.target))api.onOpen?.(C?.h.i);else close()});
  addEventListener('keydown',e=>{if(!C)return;if(e.key==='Escape')close();if(e.key==='Enter')api.onOpen?.(C.h.i)});
  /* ---------- dedos ---------- */
  const pts=new Map();let gap=0,mid=null,moved=0,lastTap=0,lastMove=0;
  const two=()=>{const [a,b]=[...pts.values()];return {d:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
  let vd=0,zx=0,zy=0,ho=0; // velocidade do zoom e onde os dedos estavam
  let aP=null,aT=-1e9,aN=0;
  function zoomAt(x,y,f,keep){ // o lugar do mundo que está debaixo dos dedos continua debaixo deles
    if(!keep)vd=0;const t=performance.now();
    if(t-aT>350||aN!==pts.size&&pts.size)aP=toEarth(x,y,.86);aT=t;aN=pts.size;
    home=false;deep+=Math.log(f||1);clamp();
    const r=GR()*z;let u=(x-X0())/r,v=(Y0()-y)/r;const d=Math.hypot(u,v);if(d>.86){if(f<1&&pts.size<2)return;u*=.86/d;v*=.86/d}
    const la=aP[0]*Math.PI/180,cl=Math.cos(la);let dl=Math.asin(Math.max(-1,Math.min(1,u/Math.max(.02,cl))));if(Math.cos((aP[1]-spin)*Math.PI/180)<0)dl=(dl<0?-Math.PI:Math.PI)-dl;
    const A=Math.sin(la),B=cl*Math.cos(dl);
    const T=(Math.acos(Math.max(-1,Math.min(1,v/Math.hypot(A,B))))-Math.atan2(B,A))*180/Math.PI;
    spin=((aP[1]-dl*180/Math.PI)%360+360)%360;tilt=Math.max(-75,Math.min(75,T));
  }
  cv.addEventListener('pointerdown',e=>{
    try{cv.setPointerCapture(e.pointerId)}catch(x){}
    clearTimeout(tapTm);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});home=false;vd=vs=vt=0;
    if(pts.size===1){moved=0;if(deep<.05){fx=e.clientX;fy=e.clientY;target=1}}
    else if(pts.size===2){target=0;mid=two();gap=mid.d;moved=99}
  });
  cv.addEventListener('pointermove',e=>{
    const p=pts.get(e.pointerId);if(!p)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y,dt=Math.max(8,e.timeStamp-lastMove);lastMove=e.timeStamp;
    p.x=e.clientX;p.y=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
    if(pts.size>=2){const m=two();const f=m.d/(gap||m.d),v0=vd;zoomAt(m.x,m.y,f);vd=v0*.6+Math.log(f)/dt*.4*(pts.size>1?2:1);zx=m.x;zy=m.y;mid=m;gap=m.d}
    else{fx=p.x;fy=p.y;if(moved<6)return;target=0;
      const g=57.3/(165*Math.min(W/390,H/700)*Math.exp(deep)),a=-dx*g/Math.max(.35,Math.cos(tilt/57.3)),b=dy*g; // a terra acompanha o dedo
      turn(a,b);vs=vs*.5+a/dt*.5;vt=vt*.5+b/dt*.5}

  });
  const up=e=>{
    if(!pts.delete(e.pointerId))return;
    if(pts.size>1){mid=two();gap=mid.d} // tirou o 3º dedo: segue daqui, sem pulo
    if(!pts.size){target=0;
      if(e.timeStamp-lastMove>80)vd=vs=vt=0;
      if(moved<8){if(e.timeStamp-lastTap<300){vs=vt=0;home=true;ho=0;vd=0}
        else if(e.type==='pointerup'){const x=e.clientX,y=e.clientY;tapTm=setTimeout(()=>{const h=on&&!pts.size&&!C&&hit(x,y);if(h)api.onTap?.(h)},280)} // espera para saber se vem o 2º toque
        lastTap=e.timeStamp}}
  };
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,Math.exp(-e.deltaY/300))},{passive:false});
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('resize',()=>{if(on){wipe();layout();fit()}});

  // números compridos em tela estreita: a letra encolhe só o necessário para nada encostar nem sair da tela
  function fit(){
    const b=[...nums.querySelectorAll('b')];let s=15;
    const tight=()=>{const k=[...nums.children].map(e=>e.getBoundingClientRect()),w=k.reduce((a,r)=>a+r.width,0);return w+7*(k.length-1)>nums.clientWidth-28};
    b.forEach(e=>{e.style.fontSize=''});
    while(s>10&&tight()){s-=.5;b.forEach(e=>{e.style.fontSize=s+'px'})}
  }
  const api={open,close,hit,thLoad,cloud,packOpen,prepare,
    show(n,its){items=its;
      const changed=Math.max(1,n)!==count||!on;count=Math.max(1,n);
      if(!on){if(api.keep)api.keep=false;else{deep=vd=vs=vt=0;tilt=-8;home=false}} // o Início abre no globo; voltando de um álbum, no mesmo ponto da parede
      nums.innerHTML=items.map(([l,v])=>`<div><span>${l}</span><b>${v}</b></div>`).join('');
      on=true;document.body.classList.add('mzv');
      if(changed){wipe();layout()}
      fit();
      if(!raf)raf=requestAnimationFrame(draw);
    },
    hide(){on=false;clearTimeout(tapTm);wipe();pts.clear();target=amp=0;document.body.classList.remove('mz','mzv')},
    els:[cv,edge,shade,nums],fresh(){askAt=''}
  };
  return api;
})();
