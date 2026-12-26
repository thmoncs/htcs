// Conferência do backup: resumo SHA-256 de todos os dados, em pedaços. Usado na página e no worker
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const sha=async t=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)));
export const PIECE=5000;
// percorre um store em pedaços de texto JSON ('"chave":valor,…'), dando tempo para a tela respirar
export async function* pieces(o){let out=[];for(const k in o){out.push(JSON.stringify(k)+':'+JSON.stringify(o[k]));if(out.length===PIECE){yield out.join(',');out=[];await new Promise(r=>setTimeout(r,0))}}if(out.length)yield out.join(',')}
export class Sum{
  constructor(){this.h=[]}
  async add(name,text){this.h.push(sha(name+'\n'+text));if(this.h.length>40)this.h=[Promise.resolve(await sha((await Promise.all(this.h)).join('')))]}
  async end(){return sha((await Promise.all(this.h)).join(''))}
}
// resumo e contagem de um backup já lido
export async function sumOf(j){const s=new Sum(),n={};
  for(const st of Object.keys(j)){if(st==='_backup')continue;n[st]=Object.keys(j[st]||{}).length;for await(const t of pieces(j[st]))await s.add(st,t)}
  return {sha:await s.end(),n}}
