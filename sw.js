// Service Worker do htcs. VERSAO, ARQUIVOS e EXTRAS são preenchidos por publicar.mjs; não edite à mão no site.
// Regra única: uma página usa só arquivos da mesma versão. Cada versão tem o próprio cache, que só passa a valer completo e conferido.
const VERSAO="v-884ab668e0",ARQUIVOS={
 "v-884ab668e0/js/add.js": "161829b5310b21f5908793b01645d943f4a6c0dcaa75fdb5742d08cb4882bdba",
 "v-884ab668e0/js/app.js": "db8b59d6f4a7f6248d90f299c069e7a280dfed52af8395c59f8d0c833d05bfb6",
 "v-884ab668e0/js/auth.js": "6bf78344582dcbea3f38235355992f7661a277a65e2c7e9925af09ad5255051f",
 "v-884ab668e0/js/backup-worker.js": "6a5712c1eb17edce2b7e04c5a5476f04191f12e6cb9e1684c4557b57e7a842bf",
 "v-884ab668e0/js/backup.js": "065b757443c02a6b7afe813f0e831bd5d5d0865216afe58aba4879b1d17efb9d",
 "v-884ab668e0/js/catalog.js": "8da159cd73052d297a16b903d668f065ff29e4a00ba67a04d1a530f13ed7c20f",
 "v-884ab668e0/js/charts.js": "443c1acccc22c0e2022e47fa944a187b158af299be8ef476309c25e6adde9d5c",
 "v-884ab668e0/js/checksum.js": "a87455dad48933452c3e172f1d3c1bacb4cd6a431ecf7f2887bffb7b76d1076a",
 "v-884ab668e0/js/config.js": "f6cba7e5d3d37c83254bcd1764d84d1192ba01e529a3c185d4b879104fd310b8",
 "v-884ab668e0/js/copies.js": "6ea6a2ffbdd5d46f09cc9ac5d8bad5d465496ca214c9c0a14d495fd3405dbf03",
 "v-884ab668e0/js/cover-editor.js": "f2391c584e09004b2b617db7670a00bc0a8dd013ae0487d79cf5995d96a8705a",
 "v-884ab668e0/js/covers.js": "3653c83bcd702c0825036474ca47601d6b0e4330debf38c54f80ce46a7e0813e",
 "v-884ab668e0/js/data/countries.js": "9d08d325ca3744bdfd8e08f3c22ad7fcac6ab66ec4fd85eb6b617743bf0518d5",
 "v-884ab668e0/js/data/genres.js": "03a550872a45d3002ee9e0cf08bf700b248efbbc2cba97f0839f31b07e91556e",
 "v-884ab668e0/js/data/globe-map.js": "611b62c1c5e1beecbb12a17dbb4dafe12bd43e274520e473c7d729b1d8ce8c3a",
 "v-884ab668e0/js/database.js": "8af09a2f0bf0c4ba2f61c4399311ca885cda466d34a0fcb6d30ef9126d1f06a7",
 "v-884ab668e0/js/diag.js": "fb4c3d473370b49510eb1c6d85865783fbac8df644afd07d42d22d334bd27283",
 "v-884ab668e0/js/durations-manual.js": "9ce551427816dde677bb0575bbad145974c4fe0d701dcf9b1df828b50e56a077",
 "v-884ab668e0/js/durations.js": "1334f449c151e60bdf3d61b7b955a8e8a7cdde0c80728fbafea239005f65ee25",
 "v-884ab668e0/js/genres.js": "2ae622f7b3750ae612fcf68c45ed4c21d4a8bdd8495e1d6df6e56c2f3d312102",
 "v-884ab668e0/js/gestures.js": "1a164f2f1bc716f7439143e25697dede9a632719233980690deaaa4a4aa3dc6e",
 "v-884ab668e0/js/globe-data.js": "4bb7aca28b9cfa00139dcb9cf52fca1148f0d295434ef904e8b8f4edbc6db530",
 "v-884ab668e0/js/globe.js": "884fb8fa2083523dd3e004c02823ad64512dd770655ab7d65a6b2fa24c5ff6d6",
 "v-884ab668e0/js/import.js": "31d31c9eb9763f4d2bc2d6ac7562cfb4e83f6fc68e66c263574ba1eed6efc655",
 "v-884ab668e0/js/layout.js": "4e8c576a952c24bcf426292947ef86bca9e8e29d605277b76efce62e839fce0d",
 "v-884ab668e0/js/library.js": "0ae2fd557c61fa6b9602398736e67855cb022e67cc57ec00c9beb7edf10d5074",
 "v-884ab668e0/js/lists.js": "a2443b6cd483631fb6e3773ea30d3eb840a6fa49fa9d48f1e8c89c5ea565d514",
 "v-884ab668e0/js/menu.js": "2ca5b202392fd2a84583aa044ccd5070c1ca9211c44b8be99f350116364d9424",
 "v-884ab668e0/js/navigation.js": "7a366ead484ebcb91ddaab6ba63039cbeedec990a9b5543dc32a2f31e37b6605",
 "v-884ab668e0/js/places.js": "0e81d4ff0af13bd5176b76fe12b88b4760d90fbc447a646994c22aafa9999c63",
 "v-884ab668e0/js/plays.js": "b9c62ffb949bd1b768c175ac7f23c56519d60a0d35c9eab5e39d223684091f13",
 "v-884ab668e0/js/printmode.js": "05e7372e6ef29f96caffbddd646d7d5356b907344dbcbc99518ab41f7cf10c3e",
 "v-884ab668e0/js/screens.js": "b19c3aa2b9e1f48f69fd3fa0c56e1fcb01236d04d6bd71b50d91f8c6905ecc62",
 "v-884ab668e0/js/search.js": "877db2c5babb2964b199979ed5518fbf4a19b2dbc54f579ba6fb5ec33d66c191",
 "v-884ab668e0/js/state.js": "059e8ed0ecb97d9d300a2ed1a700ad1c1759eefc5747b8f63566909e460c76ed",
 "v-884ab668e0/js/stats.js": "60ed51865821e38b6f10b397892bc48f048d504900f2fd7e59c59278dd31a891",
 "v-884ab668e0/js/sync.js": "7e48115f8302942d4ecd738da58f57f26757188466c947cb1d862b68216a59f5",
 "v-884ab668e0/js/syncpanel.js": "4e3ff9ace7c61a8f7f9351e4e01c5318ba4b4eca8c775292f1e60ff69f71566e",
 "v-884ab668e0/js/table-model.js": "845a62a264d60e31356a2b8e72e1de102038ac2f95de52a178fa464d82058ca4",
 "v-884ab668e0/js/table.js": "f2369c4f2555830e4c8675582b86431b98f80e91a66fae9289c97dc2707a6f75",
 "v-884ab668e0/js/ui.js": "c0f7cb54533dd0dd57c8edda39070d7ca415be94bb5a5308876b69936e7ffded",
 "v-884ab668e0/js/utils.js": "2cab7af82d903cdf5c0da6188790e5b490631eba73a5377bcae739de35a0fba7",
 "v-884ab668e0/js/virtual.js": "d068a6b42833e151c1a4531f5566837f7982b570caeb5a801e0031b6ff8ee8aa",
 "v-884ab668e0/style.css": "056d1553aaba7e4e32b907bf104dcafd934a79e9bcfcaf48c0b8f2b758b2c0c3",
 "index.html": "9d0b9dcbb0cf018d3d1bd7d0ff63f26455e31f8ab7bcc1ed0971095a5bffff97"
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
