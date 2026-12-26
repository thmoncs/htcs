// Lê de volta o backup recém-criado e confere, fora da página, para não travar a tela
import {sumOf} from './checksum.js';
onmessage=async e=>{try{const j=JSON.parse(await e.data.text()),r=await sumOf(j);postMessage({ok:r.sha===j._backup.sha&&JSON.stringify(r.n)===JSON.stringify(j._backup.n),n:r.n})}catch(x){postMessage({ok:false,err:String(x?.message||x)})}};
