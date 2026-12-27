// Service Worker do htcs. VERSAO, ARQUIVOS e EXTRAS são preenchidos por publicar.mjs; não edite à mão no site.
// Regra única: uma página usa só arquivos da mesma versão. Cada versão tem o próprio cache, que só passa a valer completo e conferido.
const VERSAO="v-cfd209bc3a",ARQUIVOS={
 "v-cfd209bc3a/js/add.js": "c30788ca3b538c55d110c7850d3476d0d1e830d80476fa9a7de7d1dd9a7fdb4d",
 "v-cfd209bc3a/js/app.js": "9b9d8eaea4f6a7f0a1e244710cad21a455300fb672ab45a6c028c3e45adc5f5e",
 "v-cfd209bc3a/js/auth.js": "425280120fd7f08d32b9118cebdc472b5f986a21cd0b29a168e79204f46c2d88",
 "v-cfd209bc3a/js/backup-worker.js": "6a5712c1eb17edce2b7e04c5a5476f04191f12e6cb9e1684c4557b57e7a842bf",
 "v-cfd209bc3a/js/backup.js": "065b757443c02a6b7afe813f0e831bd5d5d0865216afe58aba4879b1d17efb9d",
 "v-cfd209bc3a/js/catalog.js": "39b197fbc4b5a7ca03dfb2bdf4ddf5fda507837d86623ebe50c77e74cb355e9b",
 "v-cfd209bc3a/js/charts.js": "d3eca930cc332dff21b777ff5de7f003e42bb75b10c4c5c330552e3d064baf50",
 "v-cfd209bc3a/js/checksum.js": "a87455dad48933452c3e172f1d3c1bacb4cd6a431ecf7f2887bffb7b76d1076a",
 "v-cfd209bc3a/js/config.js": "f6cba7e5d3d37c83254bcd1764d84d1192ba01e529a3c185d4b879104fd310b8",
 "v-cfd209bc3a/js/copies.js": "1a0b09724a245f3244e37a550134633645fedf3d87af70aafddd66d3a4f7f903",
 "v-cfd209bc3a/js/cover-editor.js": "f2391c584e09004b2b617db7670a00bc0a8dd013ae0487d79cf5995d96a8705a",
 "v-cfd209bc3a/js/covers.js": "3653c83bcd702c0825036474ca47601d6b0e4330debf38c54f80ce46a7e0813e",
 "v-cfd209bc3a/js/data/countries.js": "9d08d325ca3744bdfd8e08f3c22ad7fcac6ab66ec4fd85eb6b617743bf0518d5",
 "v-cfd209bc3a/js/data/genres.js": "8ead9162a1cf7a78bb6f06d052580b020d41b461a056a049f14163be05ad4b3e",
 "v-cfd209bc3a/js/data/globe-map.js": "611b62c1c5e1beecbb12a17dbb4dafe12bd43e274520e473c7d729b1d8ce8c3a",
 "v-cfd209bc3a/js/data/library-seal.js": "a562023a9a5942cc9e7ab5bafd51f24808e07cdb8037dd538a60fe508a17a691",
 "v-cfd209bc3a/js/database.js": "8af09a2f0bf0c4ba2f61c4399311ca885cda466d34a0fcb6d30ef9126d1f06a7",
 "v-cfd209bc3a/js/diag.js": "fb4c3d473370b49510eb1c6d85865783fbac8df644afd07d42d22d334bd27283",
 "v-cfd209bc3a/js/durations.js": "ed692f594821a142abb80f5cc12c5e0cda5c1176579f9bc7d545ff1e46061502",
 "v-cfd209bc3a/js/genres.js": "2ae622f7b3750ae612fcf68c45ed4c21d4a8bdd8495e1d6df6e56c2f3d312102",
 "v-cfd209bc3a/js/gestures.js": "1a164f2f1bc716f7439143e25697dede9a632719233980690deaaa4a4aa3dc6e",
 "v-cfd209bc3a/js/globe-data.js": "4bb7aca28b9cfa00139dcb9cf52fca1148f0d295434ef904e8b8f4edbc6db530",
 "v-cfd209bc3a/js/globe.js": "f3a230f516029d8039378ba40d66cd0412512b59e5c8746d1cc29f6241e23f9d",
 "v-cfd209bc3a/js/import.js": "131a97b3fc0d34a681f73722b45f2d8a24038e81569604a6b9ac501d1167c03c",
 "v-cfd209bc3a/js/layout.js": "85e6cf3d8835acf986f6325e91aa063ddf278237835e4bde46af359297138971",
 "v-cfd209bc3a/js/library.js": "a406106ade581b0f06afc74765871fa120315b03c9606e4f6ef9c252d9420917",
 "v-cfd209bc3a/js/lists.js": "a2443b6cd483631fb6e3773ea30d3eb840a6fa49fa9d48f1e8c89c5ea565d514",
 "v-cfd209bc3a/js/menu.js": "dbf20bac0e5efa2e435ba91fa67fd916d687b5fe7e58f0ae6dec204baaf6efce",
 "v-cfd209bc3a/js/navigation.js": "7a366ead484ebcb91ddaab6ba63039cbeedec990a9b5543dc32a2f31e37b6605",
 "v-cfd209bc3a/js/places.js": "0e81d4ff0af13bd5176b76fe12b88b4760d90fbc447a646994c22aafa9999c63",
 "v-cfd209bc3a/js/plays.js": "b9c62ffb949bd1b768c175ac7f23c56519d60a0d35c9eab5e39d223684091f13",
 "v-cfd209bc3a/js/screens.js": "94cb0cd466fdbf7c833c5cf6418939db21240e06b61a18518ac31034830f21b5",
 "v-cfd209bc3a/js/search.js": "877db2c5babb2964b199979ed5518fbf4a19b2dbc54f579ba6fb5ec33d66c191",
 "v-cfd209bc3a/js/state.js": "7e2a3af5142f9ce2745b63f5a56aa70ac504d81e681fe7de1012385677144ec8",
 "v-cfd209bc3a/js/stats.js": "f349528f6394549f19753a70908d594c4672f5e532ca8ad9c8a9e19c91e3e5df",
 "v-cfd209bc3a/js/sync.js": "a7bb9ed5e618f61cc7029dae98a80cb738b63cf1fa02afe68a4e679f0ee65e84",
 "v-cfd209bc3a/js/syncpanel.js": "4e3ff9ace7c61a8f7f9351e4e01c5318ba4b4eca8c775292f1e60ff69f71566e",
 "v-cfd209bc3a/js/ui.js": "455058279d88d6ab34e30bd7c3e9cd44a01af56c423c3bec5caf53114a736e53",
 "v-cfd209bc3a/js/utils.js": "d1bfbc469b5c4efb73399a7a4a5d6a638c0c5a930b410d2bf3b36edf27493180",
 "v-cfd209bc3a/js/virtual.js": "f3194371733094d0a9cb0b330549fa59f6614f7e8be0beff6468e47ae2458e1c",
 "v-cfd209bc3a/style.css": "6a02986cf81c6fa361cabe8938c5606a16c782fb18d63a158b6db3db43d1c962",
 "index.html": "5dd3ee52e07b40889990029721231ee0a2f069855711ee4cea8bf4a60fa3a3c4"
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
