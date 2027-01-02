// Service Worker do htcs. VERSAO, ARQUIVOS e EXTRAS são preenchidos por publicar.mjs; não edite à mão no site.
// Regra única: uma página usa só arquivos da mesma versão. Cada versão tem o próprio cache, que só passa a valer completo e conferido.
const VERSAO="v-def3cb084d",ARQUIVOS={
 "v-def3cb084d/js/add.js": "161829b5310b21f5908793b01645d943f4a6c0dcaa75fdb5742d08cb4882bdba",
 "v-def3cb084d/js/app.js": "db8b59d6f4a7f6248d90f299c069e7a280dfed52af8395c59f8d0c833d05bfb6",
 "v-def3cb084d/js/auth.js": "6bf78344582dcbea3f38235355992f7661a277a65e2c7e9925af09ad5255051f",
 "v-def3cb084d/js/backup-worker.js": "6a5712c1eb17edce2b7e04c5a5476f04191f12e6cb9e1684c4557b57e7a842bf",
 "v-def3cb084d/js/backup.js": "065b757443c02a6b7afe813f0e831bd5d5d0865216afe58aba4879b1d17efb9d",
 "v-def3cb084d/js/catalog.js": "8da159cd73052d297a16b903d668f065ff29e4a00ba67a04d1a530f13ed7c20f",
 "v-def3cb084d/js/charts.js": "443c1acccc22c0e2022e47fa944a187b158af299be8ef476309c25e6adde9d5c",
 "v-def3cb084d/js/checksum.js": "a87455dad48933452c3e172f1d3c1bacb4cd6a431ecf7f2887bffb7b76d1076a",
 "v-def3cb084d/js/config.js": "f6cba7e5d3d37c83254bcd1764d84d1192ba01e529a3c185d4b879104fd310b8",
 "v-def3cb084d/js/copies.js": "6ea6a2ffbdd5d46f09cc9ac5d8bad5d465496ca214c9c0a14d495fd3405dbf03",
 "v-def3cb084d/js/cover-editor.js": "f2391c584e09004b2b617db7670a00bc0a8dd013ae0487d79cf5995d96a8705a",
 "v-def3cb084d/js/covers.js": "3d2d7e119eed75b6a976bc24f90d25ff47dbda830ab7a20ce5def97d58c4329d",
 "v-def3cb084d/js/data/countries.js": "9d08d325ca3744bdfd8e08f3c22ad7fcac6ab66ec4fd85eb6b617743bf0518d5",
 "v-def3cb084d/js/data/genres.js": "03a550872a45d3002ee9e0cf08bf700b248efbbc2cba97f0839f31b07e91556e",
 "v-def3cb084d/js/data/globe-map.js": "611b62c1c5e1beecbb12a17dbb4dafe12bd43e274520e473c7d729b1d8ce8c3a",
 "v-def3cb084d/js/database.js": "8af09a2f0bf0c4ba2f61c4399311ca885cda466d34a0fcb6d30ef9126d1f06a7",
 "v-def3cb084d/js/diag.js": "fb4c3d473370b49510eb1c6d85865783fbac8df644afd07d42d22d334bd27283",
 "v-def3cb084d/js/durations-manual.js": "9ce551427816dde677bb0575bbad145974c4fe0d701dcf9b1df828b50e56a077",
 "v-def3cb084d/js/durations.js": "1334f449c151e60bdf3d61b7b955a8e8a7cdde0c80728fbafea239005f65ee25",
 "v-def3cb084d/js/genres.js": "2ae622f7b3750ae612fcf68c45ed4c21d4a8bdd8495e1d6df6e56c2f3d312102",
 "v-def3cb084d/js/gestures.js": "1a164f2f1bc716f7439143e25697dede9a632719233980690deaaa4a4aa3dc6e",
 "v-def3cb084d/js/globe-data.js": "4bb7aca28b9cfa00139dcb9cf52fca1148f0d295434ef904e8b8f4edbc6db530",
 "v-def3cb084d/js/globe.js": "79ae4974319d5d8ddf520173e3d5c5ce950db92d0017a371ea14e0c2e9cf0fe5",
 "v-def3cb084d/js/import.js": "31d31c9eb9763f4d2bc2d6ac7562cfb4e83f6fc68e66c263574ba1eed6efc655",
 "v-def3cb084d/js/layout.js": "4e8c576a952c24bcf426292947ef86bca9e8e29d605277b76efce62e839fce0d",
 "v-def3cb084d/js/library.js": "0ae2fd557c61fa6b9602398736e67855cb022e67cc57ec00c9beb7edf10d5074",
 "v-def3cb084d/js/lists.js": "a2443b6cd483631fb6e3773ea30d3eb840a6fa49fa9d48f1e8c89c5ea565d514",
 "v-def3cb084d/js/menu.js": "2ca5b202392fd2a84583aa044ccd5070c1ca9211c44b8be99f350116364d9424",
 "v-def3cb084d/js/navigation.js": "c56866b6b0b2b085e8b53d7c00fe96a22032d0d03133a651a95be8d93703fd9c",
 "v-def3cb084d/js/places.js": "0e81d4ff0af13bd5176b76fe12b88b4760d90fbc447a646994c22aafa9999c63",
 "v-def3cb084d/js/plays.js": "b9c62ffb949bd1b768c175ac7f23c56519d60a0d35c9eab5e39d223684091f13",
 "v-def3cb084d/js/printmode.js": "05e7372e6ef29f96caffbddd646d7d5356b907344dbcbc99518ab41f7cf10c3e",
 "v-def3cb084d/js/screens.js": "0f79bbec39f3e2175d4ed1cb901ae65a9c625561db0904b6191fa11da590031a",
 "v-def3cb084d/js/search.js": "877db2c5babb2964b199979ed5518fbf4a19b2dbc54f579ba6fb5ec33d66c191",
 "v-def3cb084d/js/state.js": "059e8ed0ecb97d9d300a2ed1a700ad1c1759eefc5747b8f63566909e460c76ed",
 "v-def3cb084d/js/stats.js": "60ed51865821e38b6f10b397892bc48f048d504900f2fd7e59c59278dd31a891",
 "v-def3cb084d/js/sync.js": "7e48115f8302942d4ecd738da58f57f26757188466c947cb1d862b68216a59f5",
 "v-def3cb084d/js/syncpanel.js": "4e3ff9ace7c61a8f7f9351e4e01c5318ba4b4eca8c775292f1e60ff69f71566e",
 "v-def3cb084d/js/table-model.js": "845a62a264d60e31356a2b8e72e1de102038ac2f95de52a178fa464d82058ca4",
 "v-def3cb084d/js/table.js": "f2369c4f2555830e4c8675582b86431b98f80e91a66fae9289c97dc2707a6f75",
 "v-def3cb084d/js/ui.js": "429f543f07de410fec50c982d00216f281a15f7c615f47f6f5d65538c3221258",
 "v-def3cb084d/js/utils.js": "2cab7af82d903cdf5c0da6188790e5b490631eba73a5377bcae739de35a0fba7",
 "v-def3cb084d/js/virtual.js": "d068a6b42833e151c1a4531f5566837f7982b570caeb5a801e0031b6ff8ee8aa",
 "v-def3cb084d/style.css": "f57570ca2f8ae8e886727ab42b3e53ee202937b1d9ca303ad7c7c6899bdd8c1c",
 "index.html": "92cc17e5e8d5fffd9aa48322abfcb954a86551eb554d030957b763ed41780f23"
},CACHE='htcs-'+VERSAO,EXTRAS=["manifest.webmanifest","icon-180.png?v=3","icon-192.png?v=3","icon-192.png","icon-512.png"];
const url=p=>new URL(p,registration.scope).href;
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');

// Baixa tudo e confere o SHA-256 de cada arquivo. Um só que falte ou não bata (site publicado pela metade) cancela a instalação e a versão atual continua
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const tinha=await caches.has(CACHE); // a mesma versão pode estar em uso: se esta instalação falhar, o cache dela fica
  try{
    const got=await Promise.all(Object.entries(ARQUIVOS).map(async([p,sum])=>{
      const r=await fetch(url(p),{cache:'no-store'});if(!r.ok)throw new Error(p+' '+r.status);
      const b=await r.arrayBuffer();if(hex(await crypto.subtle.digest('SHA-256',b))!==sum)throw new Error(p+' é de outra versão');
      return [p,new Response(b,{headers:{'Content-Type':r.headers.get('Content-Type')||'text/plain'}})]}));
    const c=await caches.open(CACHE);await Promise.all(got.map(([p,r])=>c.put(url(p),r)));
    await Promise.all(EXTRAS.map(p=>c.add(url(p)).catch(()=>{}))); // ícones: se faltarem, o app abre igual
  }catch(x){if(!tinha)await caches.delete(CACHE);throw x}
})()));
// uma aba ainda aberta pode pedir depois um arquivo da versão dela: ficam os caches da que estava em uso (anotada em htcs-ativa) e das mais recentes, 2 ao todo; os outros deste app saem (musicboxd-v3 é o de antes dos módulos)
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const nota=await caches.open('htcs-ativa'),em='htcs-'+(await (await nota.match(url('ativa')))?.text()||''),ks=(await caches.keys()).filter(k=>k.startsWith('htcs-v-')&&k!==CACHE), // na ordem de criação
    fica=[...ks.filter(k=>k!==em),...ks.filter(k=>k===em)].slice(-2),old=ks.filter(k=>!fica.includes(k));
  await nota.put(url('ativa'),new Response(VERSAO));
  for(const k of [...old,'musicboxd-v3'])await caches.delete(k);await clients.claim()})()));
self.addEventListener('message',e=>{if(e.data==='assumir')skipWaiting()});
self.addEventListener('fetch',e=>{
  const q=e.request,u=new URL(q.url);if(q.method!=='GET'||!q.url.startsWith(registration.scope))return; // nuvem, capas e buscas vão direto à rede
  const home=q.mode==='navigate'&&[url(''),url('index.html')].includes(u.origin+u.pathname);
  const v=u.pathname.match(/\/(v-[0-9a-f]{10})\//)?.[1]||VERSAO; // arquivo de versão só sai do cache dela; o resto, do atual
  e.respondWith((async()=>await caches.match(home?url('index.html'):q,{cacheName:'htcs-'+(home?VERSAO:v)})||fetch(q))());
});
