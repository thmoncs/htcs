// Endereço e chave pública do Supabase

/* ---------- sincronização entre aparelhos (Supabase) ---------- */
// Cole aqui os dados do seu projeto no Supabase (Project Settings → API):
export const SB_URL='https://jcxdfqreokagtnviqoxp.supabase.co';   // ex.: 'https://abcdxyz.supabase.co'

export const SB_KEY='sb_publishable_K8dPcBKllPHYrYoZsjS4hQ_u-lVPSWi';   // a chave "anon public" ou "publishable"

export const sbOn=()=>!!(SB_URL&&SB_KEY);
