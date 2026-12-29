// Nomes e classificação dos gêneros

// gênero de um play: o da biblioteca; senão, o que a Apple informou junto com a capa
// nomes dos gêneros da Apple em português
export const GPT={'Alternative':'Alternativa','Brazilian':'Brasileira','Hip-Hop/Rap':'Hip-hop/Rap','R&B/Soul':'R&B','Electronic':'Eletrônica','Dance':'Dance','Rock':'Rock','Pop':'Pop','Singer/Songwriter':'Cantor e compositor','Latin':'Latina','Latino':'Latina','Soundtrack':'Trilha sonora','Classical':'Clássica','Christian & Gospel':'Gospel','Christian':'Gospel','Gospel':'Gospel','Jazz':'Jazz','Reggae':'Reggae','Country':'Country','Blues':'Blues','Folk':'Folk','World':'Música do mundo','Children\'s Music':'Infantil','Indie Pop':'Indie pop','K-Pop':'K-pop','Metal':'Metal','Hard Rock':'Hard rock','Punk':'Punk','House':'House','Techno':'Techno','Funk':'Funk','Soul':'Soul','Samba':'Samba','Sertanejo':'Sertanejo','Pagode':'Pagode','Axé':'Axé','Forró':'Forró','Bossa Nova':'Bossa nova','MPB':'MPB','Funk Brasileiro':'Funk brasileiro','Música Popular Brasileira':'MPB','Instrumental':'Instrumental','Easy Listening':'Easy listening','Vocal':'Vocal','Comedy':'Comédia','Holiday':'Festas','New Age':'New age','Fitness & Workout':'Fitness','Música Mexicana':'Música mexicana','Urbano latino':'Urbano latino','Afrobeats':'Afrobeats','Lo-Fi':'Lo-fi'};

// gênero escolhido à mão para um artista: vale no lugar do da Apple e do Wikidata (nome em minúsculas)
export const ARTIST_GENRE={'frank ocean':'R&B'};

// gêneros largos (para achar o "nanogênero", o mais específico)
export const GBROAD=new Set(['r&b/soul','pop','música pop','pop music','rock','rock music','música rock','hip hop','hip-hop','hip hop music','música hip hop','rap','r&b','rhythm and blues','contemporary r&b','r&b contemporâneo','soul','soul music','música soul','funk','electronic music','música eletrônica','electronic','eletrônica','dance','dance music','jazz','country','country music','sertanejo','música sertaneja','mpb','música popular brasileira','reggae','indie','indie music','alternative rock','rock alternativo','pop rock','singer-songwriter','cantautor','folk','folk music','blues','latin music','música latina','world music','trap','trap music','dance-pop','pop rap','electropop','teen pop','alternative','alternative music','música alternativa','pop latino','latin pop','soundtrack','trilha sonora','classical music','música clássica','gospel','gospel music','música gospel','instrumental','experimental music','música experimental']);

// nomes trocados só na estatística "Tudo" (os dados guardados não mudam)
export const TUDO_GENRE={'Pop':'R&B','R&B':'Soul'};
export const TUDO_NANO={'pop-rap':'under-rap'};
