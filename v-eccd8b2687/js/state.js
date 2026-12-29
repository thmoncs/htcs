// Estado compartilhado: o diário (S) e o que está aberto na tela (state)

export const S={plays:{},ratings:{},covers:{},cfg:{},artists:{},deleted:{},lib:{},tid:{},cvx:{},genre:{},agen:{},car:{},scm:{},len:{},lest:{},alt:{},geo:{},ban:{},cvm:{},lists:{}}; // ban: página → de qual capa ou foto sai o fundo desfocado
// seções e abas abertas, por nome
export const OPEN={};

// O que mais de um módulo altera mora aqui: módulos ES não deixam escrever numa variável importada.
// O que só um módulo altera continua no próprio módulo.
export const state={
  // ---------- tela aberta ----------
  tab:'Início', // tela da barra de baixo
  sub1:'', // cartão aberto dentro de Buscar: '' (nenhum), listas, add, recentes ou dia
  list:'', // lista aberta
  artist:'', // página do artista (chave)
  album:'', // página do álbum (chave)
  song:'', // página da música (chave)
  limit:60, // quantos itens a lista mostra antes de "Ver mais"
  // ---------- buscas ----------
  term:'', // Buscar
  songQuery:'', // Músicas
  query:'', // Álbuns
  artistQuery:'', // Artistas
  timer:null, // espera a pessoa parar de digitar
  // ---------- preferências ----------
  view:'cards', // cards ou list
  sortBy:'top', // ordem das listas (ver SORTS em screens.js)
  rankBy:'t', // o que faz algo ser mais ouvido: t (tempo) ou p (plays)
  // ---------- Estatísticas ----------
  rMode:'tudo', // tudo, ano, mes ou livre
  rMonth:'', // AAAA-MM
  rYear:'', // AAAA
  rFrom:'', // AAAA-MM-DD, no modo livre
  rTo:'',
  // ---------- dados ----------
  db:null, // banco IndexedDB aberto (null = o navegador não deixou)
  shadow:null, // como cada item estava na última vez que bateu com a nuvem (para saber o que mudou)
  OLDC:{}, // países da antiga aba Mapa (artista → 'BR'). Só leitura: continua guardado como era, no aparelho e na nuvem
  DUR:null, // duração de cada música, guardada até o próximo rebuild()
  libCount:0, // músicas da biblioteca na última importação
  geoRev:0, // aumenta quando muda o lugar de algum artista
  // ---------- momento ----------
  opening:false, // abrindo o diário num aparelho vazio
  autoImp:false, // abriu nas Opções por não ter nada; depois do primeiro download vai para o Início
  CP:null, // janela "Trocar capa": {k: de quem é a capa, own: a de agora, all, l: lista na tela, n: quantas já desenhou}
};
