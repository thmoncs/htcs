// Service Worker do htcs. VERSAO, ARQUIVOS e EXTRAS são preenchidos por publicar.mjs; não edite à mão no site.
// Regra única: uma página usa só arquivos da mesma versão. Cada versão tem o próprio cache, que só passa a valer completo e conferido.
const VERSAO="v-7489555874",ARQUIVOS={
 "v-7489555874/js/add.js": "144422a2ced5b1ce845ab204ccc109a3508b304e8a28581ced3b5b5566c725e0",
 "v-7489555874/js/app.js": "db8b59d6f4a7f6248d90f299c069e7a280dfed52af8395c59f8d0c833d05bfb6",
 "v-7489555874/js/auth.js": "dd4e575f52535d1c0838452a483bb3ae85246c4c75b476e006b7f63366d42320",
 "v-7489555874/js/backup-worker.js": "6a5712c1eb17edce2b7e04c5a5476f04191f12e6cb9e1684c4557b57e7a842bf",
 "v-7489555874/js/backup.js": "065b757443c02a6b7afe813f0e831bd5d5d0865216afe58aba4879b1d17efb9d",
 "v-7489555874/js/catalog.js": "39b197fbc4b5a7ca03dfb2bdf4ddf5fda507837d86623ebe50c77e74cb355e9b",
 "v-7489555874/js/charts.js": "6823ea9f58358663e26240c2c6d8248e18afff07e65d05bf79f238fafd93e117",
 "v-7489555874/js/checksum.js": "a87455dad48933452c3e172f1d3c1bacb4cd6a431ecf7f2887bffb7b76d1076a",
 "v-7489555874/js/config.js": "f6cba7e5d3d37c83254bcd1764d84d1192ba01e529a3c185d4b879104fd310b8",
 "v-7489555874/js/copies.js": "1a0b09724a245f3244e37a550134633645fedf3d87af70aafddd66d3a4f7f903",
 "v-7489555874/js/cover-editor.js": "f2391c584e09004b2b617db7670a00bc0a8dd013ae0487d79cf5995d96a8705a",
 "v-7489555874/js/covers.js": "3653c83bcd702c0825036474ca47601d6b0e4330debf38c54f80ce46a7e0813e",
 "v-7489555874/js/data/countries.js": "9d08d325ca3744bdfd8e08f3c22ad7fcac6ab66ec4fd85eb6b617743bf0518d5",
 "v-7489555874/js/data/genres.js": "03a550872a45d3002ee9e0cf08bf700b248efbbc2cba97f0839f31b07e91556e",
 "v-7489555874/js/data/globe-map.js": "611b62c1c5e1beecbb12a17dbb4dafe12bd43e274520e473c7d729b1d8ce8c3a",
 "v-7489555874/js/database.js": "8af09a2f0bf0c4ba2f61c4399311ca885cda466d34a0fcb6d30ef9126d1f06a7",
 "v-7489555874/js/diag.js": "fb4c3d473370b49510eb1c6d85865783fbac8df644afd07d42d22d334bd27283",
 "v-7489555874/js/durations-manual.js": "9ce551427816dde677bb0575bbad145974c4fe0d701dcf9b1df828b50e56a077",
 "v-7489555874/js/durations.js": "1334f449c151e60bdf3d61b7b955a8e8a7cdde0c80728fbafea239005f65ee25",
 "v-7489555874/js/genres.js": "2ae622f7b3750ae612fcf68c45ed4c21d4a8bdd8495e1d6df6e56c2f3d312102",
 "v-7489555874/js/gestures.js": "1a164f2f1bc716f7439143e25697dede9a632719233980690deaaa4a4aa3dc6e",
 "v-7489555874/js/globe-data.js": "4bb7aca28b9cfa00139dcb9cf52fca1148f0d295434ef904e8b8f4edbc6db530",
 "v-7489555874/js/globe.js": "f3a230f516029d8039378ba40d66cd0412512b59e5c8746d1cc29f6241e23f9d",
 "v-7489555874/js/import.js": "31d31c9eb9763f4d2bc2d6ac7562cfb4e83f6fc68e66c263574ba1eed6efc655",
 "v-7489555874/js/layout.js": "1ce0d9df12f7ec449ee356f19642df0722990a22da13c4caa4a5ab1e7a32b055",
 "v-7489555874/js/library.js": "f466a8bfc2835bc1e3468524f663f8b0582c3bfdd93357870a9cd1acbc96cf9f",
 "v-7489555874/js/lists.js": "a2443b6cd483631fb6e3773ea30d3eb840a6fa49fa9d48f1e8c89c5ea565d514",
 "v-7489555874/js/menu.js": "dbf20bac0e5efa2e435ba91fa67fd916d687b5fe7e58f0ae6dec204baaf6efce",
 "v-7489555874/js/navigation.js": "7a366ead484ebcb91ddaab6ba63039cbeedec990a9b5543dc32a2f31e37b6605",
 "v-7489555874/js/places.js": "0e81d4ff0af13bd5176b76fe12b88b4760d90fbc447a646994c22aafa9999c63",
 "v-7489555874/js/plays.js": "b9c62ffb949bd1b768c175ac7f23c56519d60a0d35c9eab5e39d223684091f13",
 "v-7489555874/js/printmode.js": "251e9adfdee792030b8f86fb33c2e67f86d5ddc6a792384d9db7f3c924e4e687",
 "v-7489555874/js/screens.js": "f15a14d9a24defbc2e889cbc5b279abfd875e315a4d7f474fa9d260dc4baadd3",
 "v-7489555874/js/search.js": "877db2c5babb2964b199979ed5518fbf4a19b2dbc54f579ba6fb5ec33d66c191",
 "v-7489555874/js/state.js": "1ee541c82436701d9603c42bec4580228b2a0cb2a9355f283e71424aab67a6ca",
 "v-7489555874/js/stats.js": "60ed51865821e38b6f10b397892bc48f048d504900f2fd7e59c59278dd31a891",
 "v-7489555874/js/sync.js": "7e48115f8302942d4ecd738da58f57f26757188466c947cb1d862b68216a59f5",
 "v-7489555874/js/syncpanel.js": "4e3ff9ace7c61a8f7f9351e4e01c5318ba4b4eca8c775292f1e60ff69f71566e",
 "v-7489555874/js/table-model.js": "845a62a264d60e31356a2b8e72e1de102038ac2f95de52a178fa464d82058ca4",
 "v-7489555874/js/table.js": "4e0288fa2c4a7e95c11718e9617ebed9fbc08656804c64616ad96332806c8b4d",
 "v-7489555874/js/ui.js": "455058279d88d6ab34e30bd7c3e9cd44a01af56c423c3bec5caf53114a736e53",
 "v-7489555874/js/utils.js": "d1bfbc469b5c4efb73399a7a4a5d6a638c0c5a930b410d2bf3b36edf27493180",
 "v-7489555874/js/virtual.js": "d068a6b42833e151c1a4531f5566837f7982b570caeb5a801e0031b6ff8ee8aa",
 "v-7489555874/style.css": "9bd6e7b36e1d849df0a5a7861d5d2ed1b566578ed4bff43b3a4b695429d6dd1b",
 "index.html": "4d9a6d304a99d8ddb7af195dfa95fbafa694a5ceb7b91acb02c3c92dd269f4c2"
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
