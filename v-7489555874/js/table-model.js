// A tabela padrão (Excel): aba Músicas, só com os cabeçalhos, e aba Como preencher. Sem bibliotecas: um .xlsx é um ZIP com alguns XML
// [coluna, obrigatória, o que é, exemplo, largura]. O nome de cada coluna tem de ser um dos que table.js reconhece (COLS)
export const MODELO=[
  ['Música',1,'Nome da música, sem os artistas convidados.','Pink Matter',30],
  ['Artista',1,'Artista principal.','Frank Ocean',24],
  ['Segundo artista',0,'O convidado que aparece logo depois do principal.','André 3000',22],
  ['Outros artistas',0,'Os outros convidados, separados por ponto e vírgula.','Fulano; Beltrano',24],
  ['Álbum',0,'Álbum, single ou projeto. Deixe vazio se não saiu em nenhum.','channel ORANGE',24],
  ['Artista do álbum',0,'Só se for diferente do artista principal, como numa coletânea.','Vários artistas',20],
  ['Faixas do álbum',0,'Quantas faixas o disco tem. Até 3 conta como single.','17',16],
  ['Versão',0,'Demo, Remix, Ao vivo, V2… Vazio para a versão normal.','Demo',16],
  ['Duração',0,'Minutos e segundos.','4:28',11],
  ['Gênero',0,'Gênero da música.','R&B',16],
  ['Plays',0,'Quantas vezes você ouviu. Vazio conta 1.','12',9],
  ['Quando ouvi',0,'Dia e hora em que ouviu. Para mais de uma data, repita a música em outra linha. Vazio: o play conta, mas fica sem data.','31/12/2025 21:30',20],
  ['Capa (link)',0,'Endereço da imagem da capa, começando com https://','https://site.com/capa.jpg',30],
  ['Foto do artista (link)',0,'Endereço da foto do artista principal, começando com https://','https://site.com/foto.jpg',30],
  ['Estilos do artista',0,'Estilos do artista principal, separados por ponto e vírgula.','neo soul; art pop',24],
  ['País do artista',0,'Nome do país ou sigla de 2 letras. É onde ele aparece no globo.','Estados Unidos',18],
  ['Listas',0,'Listas suas em que a música entra, separadas por ponto e vírgula. A que não existir é criada.','Favoritas; Para viagem',24]];

const x=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
let CT=null;
function crc(b){
  CT||=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n});
  let c=-1;for(const v of b)c=CT[(c^v)&255]^(c>>>8);return (c^-1)>>>0;
}
// ZIP sem compressão: são poucos KB
function zipOf(files){
  const out=[],cd=[];let off=0;
  const head=(sig,n,b,c,extra)=>{const h=new DataView(new ArrayBuffer(extra?46:30));let p=0;const u2=v=>{h.setUint16(p,v,true);p+=2},u4=v=>{h.setUint32(p,v,true);p+=4};
    u4(sig);if(extra)u2(20);u2(20);u2(0x800);u2(0);u2(0);u2(0x5a21);u4(c);u4(b.length);u4(b.length);u2(n.length);u2(0);if(extra){u2(0);u2(0);u2(0);u4(0);u4(off)}return new Uint8Array(h.buffer)};
  for(const [name,t] of files){const e=new TextEncoder(),n=e.encode(name),b=e.encode(t),c=crc(b);
    cd.push(head(0x02014b50,n,b,c,true),n);const h=head(0x04034b50,n,b,c);out.push(h,n,b);off+=h.length+n.length+b.length}
  const size=cd.reduce((a,b)=>a+b.length,0),z=new DataView(new ArrayBuffer(22));
  z.setUint32(0,0x06054b50,true);z.setUint16(8,files.length,true);z.setUint16(10,files.length,true);z.setUint32(12,size,true);z.setUint32(16,off,true);
  return new Blob([...out,...cd,z.buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
// make(cell,sheet) devolve o XML das duas abas: a da tabela, com o nome dado, e Como preencher
function livro(nome,make){
  const N='xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships',H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const col=i=>String.fromCharCode(65+i),cell=(r,i,t,s)=>t===''?`<c r="${col(i)}${r}" s="${s}"/>`:`<c r="${col(i)}${r}" t="inlineStr" s="${s}"><is><t xml:space="preserve">${x(t)}</t></is></c>`;
  const sheet=(widths,rows,st)=>`${H}<worksheet ${N}><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" style="${st}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.map((r,j)=>`<row r="${j+1}">${r.join('')}</row>`).join('')}</sheetData></worksheet>`;
  // estilos: 0 normal, 1 texto (para o Excel não trocar 4:28 por hora nem mexer nas datas), 2 cabeçalho, 3 cabeçalho obrigatório, 4 texto que quebra a linha
  const styles=`${H}<styleSheet ${N}><fonts count="2"><font><sz val="12"/><name val="Calibri"/></font><font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF3A3A3A"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F6B4F"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="5"><xf/><xf numFmtId="49" applyNumberFormat="1"/><xf numFmtId="49" fontId="1" fillId="2" applyNumberFormat="1" applyFont="1" applyFill="1"/><xf numFmtId="49" fontId="1" fillId="3" applyNumberFormat="1" applyFont="1" applyFill="1"/><xf numFmtId="49" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const [aba1,aba2]=make(cell,sheet);
  const rel=(id,t,to)=>`<Relationship Id="${id}" Type="${R}/${t}" Target="${to}"/>`,RS='xmlns="http://schemas.openxmlformats.org/package/2006/relationships"',CTP='application/vnd.openxmlformats-officedocument.spreadsheetml.';
  return zipOf([
    ['[Content_Types].xml',`${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CTP}sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${CTP}worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="${CTP}worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${CTP}styles+xml"/></Types>`],
    ['_rels/.rels',`${H}<Relationships ${RS}>${rel('rId1','officeDocument','xl/workbook.xml')}</Relationships>`],
    ['xl/workbook.xml',`${H}<workbook ${N} xmlns:r="${R}"><sheets><sheet name="${x(nome)}" sheetId="1" r:id="rId1"/><sheet name="Como preencher" sheetId="2" r:id="rId2"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels',`${H}<Relationships ${RS}>${rel('rId1','worksheet','worksheets/sheet1.xml')}${rel('rId2','worksheet','worksheets/sheet2.xml')}${rel('rId3','styles','styles.xml')}</Relationships>`],
    ['xl/worksheets/sheet1.xml',aba1],
    ['xl/worksheets/sheet2.xml',aba2],
    ['xl/styles.xml',styles]]);
}
export const modelo=()=>livro('Músicas',(cell,sheet)=>{
  const help=[['Coluna','Obrigatória?','O que colocar','Exemplo'].map((t,i)=>cell(1,i,t,2)),...MODELO.map(([n,q,d,e],j)=>[n,q?'Sim':'Não',d,e].map((t,i)=>cell(j+2,i,t,4)))];
  return [sheet(MODELO.map(m=>m[4]),[MODELO.map(([n,q],i)=>cell(1,i,n,q?3:2))],1),sheet([24,14,70,28],help,4)];
});
// músicas sem duração, para preencher: list = [[música, artista, álbum]…]. A coluna Duração é texto, senão o Excel troca 4:28 por hora
export const tabelaDur=list=>livro('Durações',(cell,sheet)=>[
  sheet([36,28,30,12],[['Música','Artista','Álbum','Duração'].map((t,i)=>cell(1,i,t,i===3?3:2)),...list.map((l,j)=>[...l,''].map((t,i)=>cell(j+2,i,t,1)))],1),
  sheet([24,80],[['Coluna','O que colocar'],['Duração','Minutos e segundos, como 4:28. Pode deixar vazio o que não souber.'],['Música, Artista e Álbum','Não mude: é por eles que o app acha a música.']].map((l,j)=>l.map((t,i)=>cell(j+1,i,t,j?4:2))),4)]);
