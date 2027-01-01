/* 우산노트 단어장 내려받기 v2.1 (2027-01-01) — assets/usannote-wordbook.js 가 단어장 창을 열 때 불러온다
   서버 없이 브라우저 안에서만 파일을 만든다: TXT · CSV(UTF-8 BOM) · Word(.docx / .doc) · Excel(.xlsx) · PDF(A4 두 단) · Anki(.tsv) · Markdown(.md)
   쓰는 법: USAN_WB_EXPORT(종류, 자료) → Promise<Blob>
     자료 = { head:제목, langs:[언어 번호], main:언어 번호, html:['ko',…], names:['한국어',…], tx:{wk,ti,yr,co,tx,ln,go:[5개국어]},
              groups:[{ slug, t:[5], items:[{ t:[5], y:[5], s:[5], d:[5] 문단 배열, u:[5] 주소 }] }] }
     글이 없는 언어의 칸은 null 이다. 주소를 넣지 않기로 했으면 u 가 null 이다 */
(function(W,D){
'use strict';
var enc=new TextEncoder();
function esc(s){return String(s==null?'':s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function one(s){return String(s==null?'':s).replace(/\s*[\r\n\t]+\s*/g,' ').trim()}
function each(X,fn){X.groups.forEach(function(g){fn(null,g);g.items.forEach(function(i){fn(i,g)})})}
function langsOf(X,i){return X.langs.filter(function(k){return i.t[k]})}
/* 설명 문단. 핵심 한 줄이 문단 어디에도 없을 때만 앞에 붙인다 */
function body(i,k){var d=(i.d[k]||[]).filter(Boolean),s=i.s[k];return s&&d.join('\n').indexOf(s)<0?[s].concat(d):d}
function link(i,k){return i.u&&i.u[k]||''}
function multi(X){return X.langs.length>1}

/* ── TXT ── */
function txt(X){
 var o=[X.head,''];
 each(X,function(i,g){
  if(!i){o.push('['+g.t[X.main]+']','');return}
  langsOf(X,i).forEach(function(k){if(multi(X))o.push('('+X.names[k]+')');o.push(i.t[k]);if(i.y[k])o.push(i.y[k]);body(i,k).forEach(function(p){o.push(p)});if(link(i,k))o.push(X.tx.go[k]+': '+link(i,k));if(multi(X))o.push('')});
  if(!multi(X))o.push('')});
 o.push('usannote.com');
 return new Blob(['\ufeff'+o.join('\n').replace(/\r?\n/g,'\r\n')],{type:'text/plain;charset=utf-8'})}

/* ── CSV · Excel ── 언어마다 [작품 · 제목 · 연도 · 핵심 · 설명 · 바로 가기] 묶음을 옆으로 놓은 표 */
function rowsOf(X){
 var h=[],o=[],any=false;
 each(X,function(i){if(i&&i.u)any=true});
 X.langs.forEach(function(k){['wk','ti','yr','co','tx'].concat(any?['go']:[]).forEach(function(c){h.push(X.tx[c][X.main]+(multi(X)?' ('+X.names[k]+')':''))})});
 o.push(h);
 each(X,function(i,g){if(!i)return;var r=[];X.langs.forEach(function(k){var on=!!i.t[k];r.push(on?g.t[k]:'',i.t[k],i.y[k],i.s[k],on?(i.d[k]||[]).join('\n'):'');if(any)r.push(on?link(i,k):'')});o.push(r)});
 return{rows:o,wide:any?[20,22,20,40,70,44]:[20,22,20,40,70]}}
function csv(X){
 var q=function(s){s=String(s==null?'':s);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};
 return new Blob(['\ufeff'+rowsOf(X).rows.map(function(r){return r.map(q).join(',')}).join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'})}

/* ── Anki ── 앞면 = 제목, 뒷면 = 연도·뜻·다른 언어. 같은 제목이 둘이면 연도를 붙여 서로 덮어쓰지 않게 한다. # 로 시작하는 줄은 Anki 가 설명 줄로 보고 버리므로 바꿔 적는다. BOM 을 넣으면 첫 줄 지시문이 깨지므로 넣지 않는다 */
function anki(X){
 var n={},o=['#separator:tab','#html:true','#columns:Front\tBack\tTags','#tags column:3'],br=function(s){return esc(s).replace(/\s*\r?\n\s*/g,'<br>').replace(/\t/g,' ')};
 each(X,function(i){if(i){var k=i.t[X.main]?X.main:langsOf(X,i)[0];if(k!=null)n[i.t[k]]=(n[i.t[k]]||0)+1}});
 each(X,function(i,g){if(!i)return;var L=langsOf(X,i),k=i.t[X.main]?X.main:L[0];if(k==null)return;
  var b=[];if(i.y[k])b.push('<b>'+br(i.y[k])+'</b>');body(i,k).forEach(function(p){b.push(br(p))});
  L.forEach(function(m){if(m!==k)b.push(br(X.names[m]+': '+i.t[m]+(i.y[m]?' ('+i.y[m]+')':'')))});
  if(link(i,k))b.push('<a href="'+esc(link(i,k))+'">'+esc(X.tx.go[k])+'</a>');
  o.push([br(i.t[k]).replace(/^#/,'&#35;')+(n[i.t[k]]>1&&i.y[k]?'<br><small>'+br(i.y[k])+'</small>':''),b.join('<br>'),'usannote'+(g.slug?' usannote::'+g.slug:'')].join('\t'))});
 return new Blob([o.join('\n')+'\n'],{type:'text/tab-separated-values;charset=utf-8'})}

/* ── Markdown ── */
function md(X){
 var e=function(s){return one(s).replace(/([\\`*_\[\]<>|#])/g,'\\$1').replace(/^(\d+)([.)])(?=\s)/,'$1\\$2').replace(/^([-+])(?=\s)/,'\\$1')},o=['# '+e(X.head),''];
 each(X,function(i,g){
  if(!i){o.push('## '+e(g.t[X.main]),'');return}
  var L=langsOf(X,i),k0=i.t[X.main]?X.main:L[0];if(k0==null)return;o.push('### '+e(i.t[k0]),'');
  if(multi(X)){o.push('| '+['ln','ti','yr'].map(function(c){return e(X.tx[c][X.main])}).join(' | ')+' |','| --- | --- | --- |');L.forEach(function(k){o.push('| '+e(X.names[k])+' | '+e(i.t[k])+' | '+e(i.y[k])+' |')});o.push('')}
  L.forEach(function(k){if(multi(X))o.push('**'+e(X.names[k])+'**','');else if(i.y[k])o.push('**'+e(i.y[k])+'**','');
   body(i,k).forEach(function(p){String(p).split(/\r?\n/).forEach(function(s){if(s.trim())o.push(e(s),'')})});if(link(i,k))o.push('['+e(X.tx.go[k])+']('+link(i,k)+')','')})});
 o.push('---','','usannote.com');
 return new Blob([o.join('\n')+'\n'],{type:'text/markdown;charset=utf-8'})}

/* ── Word .doc ── 워드가 여는 HTML */
var HTMLF=['Malgun Gothic','Calibri','Yu Gothic','Microsoft JhengHei','Microsoft YaHei'];
function doc(X){
 var o=['<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40" lang="'+X.html[X.main]+'"><head><meta charset="utf-8"><title>'+esc(X.head)+'</title><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml><![endif]--><style>@page{size:595.3pt 841.9pt;margin:51pt}body,h1,h2,h3,p,td,th{font-family:"'+HTMLF[X.main]+'",sans-serif}body{font-size:10.5pt;line-height:150%}h1{font-size:20pt}h2{font-size:14pt;margin:18pt 0 6pt}h3{font-size:12pt;margin:12pt 0 4pt}table{border-collapse:collapse;width:100%}td,th{border:.75pt solid #999;padding:4pt 6pt;vertical-align:top;text-align:left}th{background:#eeeae0}p{margin:0 0 4pt}</style></head><body><h1>'+esc(X.head)+'</h1>'];
 table(X,{
  h2:function(s){o.push('<h2>'+esc(s)+'</h2>')},h3:function(s){o.push('<h3>'+esc(s)+'</h3>')},
  open:function(h){o.push('<table border="1" bordercolor="#999999" cellspacing="0" cellpadding="6" width="100%"><tr>'+h.map(function(s,n){return'<th width="'+[22,20,58][n]+'%">'+esc(s)+'</th>'}).join('')+'</tr>')},
  row:function(c,k){o.push('<tr>'+c.map(function(ps){return'<td valign="top" lang="'+X.html[k]+'" style="font-family:\''+HTMLF[k]+'\',sans-serif">'+ps.map(function(p){var h=esc(p.s).replace(/\r?\n/g,'<br>');return'<p>'+(p.u?'<a href="'+esc(p.u)+'">'+h+'</a>':p.b?'<b>'+h+'</b>':h)+'</p>'}).join('')+'</td>'}).join('')+'</tr>')},
  close:function(){o.push('</table>')}});
 o.push('<p style="margin-top:14pt">usannote.com</p></body></html>');
 return new Blob(['\ufeff'+o.join('')],{type:'application/msword'})}
/* .doc 과 .docx 가 함께 쓰는 표의 차례. 한 언어: 작품마다 표 하나(제목·연도·설명). 다섯 언어: 단어마다 표 하나(언어·제목과 연도·설명) */
function table(X,w){
 var M=X.main,mu=multi(X);
 function row(i,k){var b=body(i,k).map(function(s){return{s:s}});if(link(i,k))b.push({s:X.tx.go[k],u:link(i,k)});if(!b.length)b.push({s:''});
  w.row(mu?[[{s:X.names[k],b:1}],[{s:i.t[k],b:1},{s:i.y[k]||''}],b]:[[{s:i.t[k],b:1}],[{s:i.y[k]||''}],b],k)}
 X.groups.forEach(function(g){w.h2(g.t[M]);
  if(!mu)w.open([X.tx.ti[M],X.tx.yr[M],X.tx.tx[M]]);
  g.items.forEach(function(i){var L=langsOf(X,i);if(!L.length)return;if(mu){w.h3(i.t[L.indexOf(M)>=0?M:L[0]]);w.open([X.tx.ln[M],X.tx.ti[M]+' · '+X.tx.yr[M],X.tx.tx[M]])}L.forEach(function(k){row(i,k)});if(mu)w.close()});
  if(!mu)w.close()})}

/* ── Word .docx ── 압축하지 않은 ZIP 을 직접 쓴다 */
var CT=null;
function crc(b){var c,n,k;if(!CT){CT=[];for(n=0;n<256;n++){c=n;for(k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;CT[n]=c>>>0}}c=-1;for(n=0;n<b.length;n++)c=CT[(c^b[n])&255]^(c>>>8);return(c^-1)>>>0}
function zip(files,type){
 var out=[],dir=[],at=0,t=new Date(),dt=((Math.max(1980,t.getFullYear())-1980)<<9)|((t.getMonth()+1)<<5)|t.getDate(),tm=(t.getHours()<<11)|(t.getMinutes()<<5)|(t.getSeconds()>>1);
 function le(a){var n=0,v,o;a.forEach(function(x){n+=x[1]});v=new DataView(new ArrayBuffer(n));o=0;a.forEach(function(x){x[1]===2?v.setUint16(o,x[0],true):v.setUint32(o,x[0],true);o+=x[1]});return new Uint8Array(v.buffer)}
 files.forEach(function(f){var n=enc.encode(f[0]),b=enc.encode(f[1]),c=crc(b),m=[[20,2],[0x0800,2],[0,2],[tm,2],[dt,2],[c,4],[b.length,4],[b.length,4],[n.length,2],[0,2]];
  dir.push(le([[0x02014b50,4],[20,2]].concat(m,[[0,2],[0,2],[0,2],[0,4],[at,4]])),n);var h=le([[0x04034b50,4]].concat(m));out.push(h,n,b);at+=h.length+n.length+b.length});
 var ds=0;dir.forEach(function(x){ds+=x.length});
 return new Blob(out.concat(dir,[le([[0x06054b50,4],[0,2],[0,2],[files.length,2],[files.length,2],[ds,4],[at,4],[0,2]])]),{type:type})}
function docx(X){
 var NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"',X0='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',rel=[],b=[],LG=['ko-KR','en-US','ja-JP','zh-TW','zh-CN'],COL=[2100,1900,5700];
 function rpr(k,x){return'<w:rPr><w:rFonts w:ascii="'+HTMLF[k]+'" w:hAnsi="'+HTMLF[k]+'" w:eastAsia="'+HTMLF[k===1?0:k]+'"/>'+(x||'')+'<w:lang w:val="'+(k===1?'en-US':LG[k])+'" w:eastAsia="'+LG[k===1?0:k]+'"/></w:rPr>'}
 function run(s,k,x){return'<w:r>'+rpr(k,x)+String(s).split(/\r?\n/).map(function(p,n){return(n?'<w:br/>':'')+'<w:t xml:space="preserve">'+esc(p)+'</w:t>'}).join('')+'</w:r>'}
 function para(s,k,st){return'<w:p><w:pPr><w:pStyle w:val="'+st+'"/></w:pPr>'+run(s,k)+'</w:p>'}
 function cell(ps,k,n,head){return'<w:tc><w:tcPr><w:tcW w:w="'+COL[n]+'" w:type="dxa"/>'+(head?'<w:shd w:val="clear" w:color="auto" w:fill="EEEAE0"/>':'')+'</w:tcPr>'+ps.map(function(p){var r;if(p.u){rel.push(p.u);r='<w:hyperlink r:id="rId'+(rel.length+1)+'">'+run(p.s,k,'<w:color w:val="1F4E9E"/><w:u w:val="single"/>')+'</w:hyperlink>'}else r=run(p.s,k,p.b?'<w:b/>':'');return'<w:p><w:pPr><w:pStyle w:val="Cell"/></w:pPr>'+r+'</w:p>'}).join('')+'</w:tc>'}
 var bd=['top','left','bottom','right','insideH','insideV'].map(function(s){return'<w:'+s+' w:val="single" w:sz="4" w:space="0" w:color="999999"/>'}).join('');
 b.push(para(X.head,X.main,'Title'));
 table(X,{h2:function(s){b.push(para(s,X.main,'Heading1'))},h3:function(s){b.push(para(s,X.main,'Heading2'))},
  open:function(h){b.push('<w:tbl><w:tblPr><w:tblW w:w="9700" w:type="dxa"/><w:tblBorders>'+bd+'</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="110" w:type="dxa"/><w:right w:w="110" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>'+COL.map(function(n){return'<w:gridCol w:w="'+n+'"/>'}).join('')+'</w:tblGrid><w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>'+h.map(function(s,n){return cell([{s:s,b:1}],X.main,n,true)}).join('')+'</w:tr>')},
  row:function(c,k){b.push('<w:tr>'+c.map(function(p,n){return cell(p,k,n)}).join('')+'</w:tr>')},
  close:function(){b.push('</w:tbl><w:p><w:pPr><w:pStyle w:val="Cell"/></w:pPr></w:p>')}});
 b.push(para('usannote.com',1,'Cell'));
 function st(id,n,sz,bf,af,x,base){return'<w:style w:type="paragraph" w:styleId="'+id+'"'+(id==='Normal'?' w:default="1"':'')+'><w:name w:val="'+n+'"/>'+(id==='Normal'?'':'<w:basedOn w:val="Normal"/>')+'<w:qFormat/><w:pPr>'+(x?'<w:keepNext/>':'')+'<w:autoSpaceDE w:val="0"/><w:autoSpaceDN w:val="0"/><w:spacing w:before="'+bf+'" w:after="'+af+'" w:line="300" w:lineRule="auto"/>'+(base!=null?'<w:outlineLvl w:val="'+base+'"/>':'')+'</w:pPr><w:rPr>'+(x?'<w:b/>':'')+'<w:sz w:val="'+sz+'"/><w:szCs w:val="'+sz+'"/></w:rPr></w:style>'}
 var T='application/vnd.openxmlformats-officedocument.wordprocessingml.',P='application/vnd.openxmlformats-package.',O='http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
 return zip([
  ['[Content_Types].xml',X0+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="'+P+'relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="'+T+'document.main+xml"/><Override PartName="/word/styles.xml" ContentType="'+T+'styles+xml"/><Override PartName="/docProps/core.xml" ContentType="'+P+'core-properties+xml"/></Types>'],
  ['_rels/.rels',X0+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+O+'officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>'],
  ['docProps/core.xml',X0+'<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>'+esc(X.head)+'</dc:title><dc:creator>usannote.com</dc:creator></cp:coreProperties>'],
  ['word/document.xml',X0+'<w:document '+NS+'><w:body>'+b.join('')+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1100" w:right="1100" w:bottom="1100" w:left="1100" w:header="600" w:footer="600" w:gutter="0"/></w:sectPr></w:body></w:document>'],
  ['word/styles.xml',X0+'<w:styles '+NS+'>'+st('Normal','Normal',21,0,80)+st('Title','Title',40,0,200,1)+st('Heading1','heading 1',28,320,120,1,0)+st('Heading2','heading 2',24,240,80,1,1)+st('Cell','Table Text',20,20,40)+'</w:styles>'],
  ['word/_rels/document.xml.rels',X0+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+O+'styles" Target="styles.xml"/>'+rel.map(function(u,n){return'<Relationship Id="rId'+(n+2)+'" Type="'+O+'hyperlink" Target="'+esc(u)+'" TargetMode="External"/>'}).join('')+'</Relationships>']
 ],'application/vnd.openxmlformats-officedocument.wordprocessingml.document')}

/* ── Excel .xlsx ── 칸은 모두 글자로 넣는다(= 로 시작해도 계산되지 않는다). 한 칸은 32,767자까지다 */
function xlsx(X){
 var R=rowsOf(X),H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',OD='http://schemas.openxmlformats.org/officeDocument/2006/relationships',PK='http://schemas.openxmlformats.org/package/2006/',ns='xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"',SM='application/vnd.openxmlformats-officedocument.spreadsheetml.';
 function col(n){var s='';for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s}
 function rels(a){return H+'<Relationships xmlns="'+PK+'relationships">'+a.map(function(r,i){return'<Relationship Id="rId'+(i+1)+'" Type="'+OD+'/'+r[0]+'" Target="'+r[1]+'"/>'}).join('')+'</Relationships>'}
 var body=R.rows.map(function(r,i){return'<row r="'+(i+1)+'">'+r.map(function(v,j){return v===''||v==null?'':'<c r="'+col(j)+(i+1)+'" t="inlineStr" s="'+(i?1:2)+'"><is><t xml:space="preserve">'+esc(String(v).slice(0,32767))+'</t></is></c>'}).join('')+'</row>'}).join('');
 return zip([['[Content_Types].xml',H+'<Types xmlns="'+PK+'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+SM+'sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="'+SM+'worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="'+SM+'styles+xml"/></Types>'],
  ['_rels/.rels',rels([['officeDocument','xl/workbook.xml']])],['xl/_rels/workbook.xml.rels',rels([['worksheet','worksheets/sheet1.xml'],['styles','styles.xml']])],
  ['xl/workbook.xml',H+'<workbook '+ns+' xmlns:r="'+OD+'"><sheets><sheet name="'+esc(X.head.replace(/[\\\/?*\[\]:]/g,' ').slice(0,31))+'" sheetId="1" r:id="rId1"/></sheets></workbook>'],
  ['xl/styles.xml',H+'<styleSheet '+ns+'><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'],
  ['xl/worksheets/sheet1.xml',H+'<worksheet '+ns+'><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+R.rows[0].map(function(_,i){return'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+R.wide[i%R.wide.length]+'" customWidth="1"/>'}).join('')+'</cols><sheetData>'+body+'</sheetData></worksheet>']],SM+'sheet')}

/* ── PDF ── A4 두 단. 방문자 기기의 글꼴로 캔버스에 그린 쪽 그림 위에 보이지 않는 글을 겹쳐, 다섯 언어 모두 찾기·복사가 되고 주소는 눌린다 */
var FONT=[z64('eNqFUj1LA0EUnL09oxFRkWC9BAs7QUUsBCWIpUokdVzimYPcXUI+JDaSMo3gD7H2F1iksPAnKFjcH7ATztm9IxqDOrCzb2bfvff2WAgA8xhAQp2cbWweJkcBINbpntdC3cICOtR31Nv14PoSFuLJkO/pi+rqwQvje64dn4YsyiLjN641P+z2ZWzzh6Rc0Kzp7PtHo0Pdb7GvQz1HrSIdercPwwL1M/VNq9np8pxwTs05zKxcW6Orj+rS3jtkWv0X2MppOwqV7JLjL2cCwjrOWDvT1WTMvzADF/9jovo+YadXUtlCCqMf+erbZGlvc+sCWdjdNRlk12qVJCknr1P3MMjhOPMF8uNpHMxSiSwjb3sI1zgrWM5iB4soZnHO+JWOjkqBjhplr94LdBsVvgaNCCUEdm+gDA919KxuZ5P/gU/3cT+X'),z64('eNrtwgEJAAAAAqD6fzpoh2gaAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgBsA/wAQ')],FLEN=624;
function z64(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}
var FF=['"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR","Noto Sans CJK KR",sans-serif','system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif','"Hiragino Sans","Yu Gothic","Noto Sans JP","Noto Sans CJK JP",sans-serif','"PingFang TC","Microsoft JhengHei","Noto Sans TC","Noto Sans CJK TC",sans-serif','"PingFang SC","Microsoft YaHei","Noto Sans SC","Noto Sans CJK SC",sans-serif'];
var NOHEAD='、。，．・：；？！）」』】〉》〕］｝”’…‥ー々％%,.!?:;)]}»›',NOTAIL='（「『【〈《〔［｛“‘([{«‹';
function pdf(X,step){
 var PW=595.28,PH=841.89,MX=42,MT=44,MB=46,GAP=22,CW=(PW-MX*2-GAP)/2,S=2.4,cv=D.createElement('canvas'),c,pages=[],pg=null,col=0,y=0,top=MT;
 cv.width=Math.round(PW*S);cv.height=Math.round(PH*S);c=cv.getContext('2d',{alpha:false});
 function font(sz,b,k){cv.lang=X.html[k];if('lang'in c)c.lang=X.html[k];c.font=(b?'700 ':'400 ')+sz+'px '+FF[k]}
 /* 줄 나누기: 한국어·영어는 낱말, 일본어·중국어는 글자 단위(줄 첫머리에 올 수 없는 부호는 앞줄에 붙인다) */
 function wrap(s,w,k){
  var out=[];String(s).split(/\r?\n/).forEach(function(par){
   var u=k<2?par.match(/\s+|[^\s?&]+|[?&][^\s?&]*/g)||[]:(par.match(/[A-Za-z0-9À-ɏ.,:%–-]+|\s+|[\s\S]/gu)||[]),line='';
   if(k>1)for(var n=1;n<u.length;n++)if(NOHEAD.indexOf(u[n].charAt(0))>=0||NOTAIL.indexOf(u[n-1].slice(-1))>=0){u[n-1]+=u[n];u.splice(n,1);n--}
   u.forEach(function(x){if(c.measureText(line+x.trimEnd()).width<=w){line+=x;return}
    if(line.trim())out.push(line.trimEnd());line='';x=x.trimStart();
    while(c.measureText(x).width>w){var a=Array.from(x),m=a.length;while(m>1&&c.measureText(a.slice(0,m).join('')).width>w)m--;out.push(a.slice(0,m).join(''));x=a.slice(m).join('')}
    line=x});
   if(line.trim())out.push(line.trimEnd())});
  return out}
 function page(){pg={ops:[],links:[]};pages.push(pg);col=0;top=y=MT}
 function next(){if(col===0){col=1;y=top}else page()}
 function put(s,x,b,sz,bold,k,color){pg.ops.push([s,x,b,sz,bold,k,color||'#111'])}
 function x0(){return MX+col*(CW+GAP)}
 /* o: 글 크기 · 굵게 · 줄 간격 · 색 · 위 여백 · 다음과 붙여 둘 높이 · 주소 */
 function block(s,k,o){font(o.sz,o.b,k);var L=wrap(s,CW,k),lh=o.sz*(o.lh||1.55),i;if(!L.length)return;
  y+=y>top?o.mt||0:0;if(y+lh*Math.min(L.length,2)+(o.keep||0)>PH-MB)next();
  for(i=0;i<L.length;i++){if(y+lh>PH-MB)next();put(L[i],x0(),y+lh*.5+o.sz*.36,o.sz,o.b,k,o.c);if(o.u){font(o.sz,o.b,k);pg.links.push([x0(),y,c.measureText(L[i]).width,lh,o.u])}y+=lh}
  if(o.line){pg.ops.push([null,x0(),y+1.500,CW]);y+=4}}
 page();font(17,true,X.main);wrap(X.head,PW-MX*2,X.main).forEach(function(l){put(l,MX,y+18,17,true,X.main);y+=25});pg.ops.push([null,MX,y+2,PW-MX*2,1.2]);y+=14;top=y;
 X.groups.forEach(function(g){block(g.t[X.main],X.main,{sz:11.5,b:true,mt:14,keep:52,line:1});
  g.items.forEach(function(i){langsOf(X,i).forEach(function(k,n){
   block(i.t[k],k,{sz:11,b:true,lh:1.4,mt:n?6:12,keep:30});if(i.y[k])block(i.y[k],k,{sz:9,b:true,c:'#6b4a00',keep:14});
   body(i,k).forEach(function(p){block(p,k,{sz:9,mt:2})});if(link(i,k))block(link(i,k).replace(/^https:\/\//,''),1,{sz:7.5,c:'#1f4e9e',mt:2,u:link(i,k)})})})});
 pages.forEach(function(p,n){var s=(n+1)+' / '+pages.length;font(8,false,1);p.ops.push([s,MX,PH-26,8,false,1,'#555'])});

 /* 쪽마다 그림 하나와 글 층 하나 */
 var parts=[],pos=0,off=[],no=0;
 function raw(x){if(typeof x==='string')x=enc.encode(x);parts.push(x);pos+=x.length}
 function id(){return++no}
 function obj(n,d,st){off[n]=pos;raw(n+' 0 obj\n');if(st){raw('<<'+d+'/Length '+st.length+'>>\nstream\n');raw(st);raw('\nendstream')}else raw(d);raw('\nendobj\n')}
 function hex(s){var h='';for(var i=0;i<s.length;i++)h+=('000'+s.charCodeAt(i).toString(16)).slice(-4);return h.toUpperCase()}
 function f(n){return(Math.round(n*100)/100).toString()}
 raw('%PDF-1.7\n');raw(new Uint8Array([37,226,227,207,211,10]));
 var cat=id(),tree=id(),F0=id(),F1=id(),FD=id(),FT=id(),GM=id(),TU=id(),info=id(),kids=[];
 function draw(p){
  c.setTransform(S,0,0,S,0,0);c.fillStyle='#fff';c.fillRect(0,0,PW,PH);var t='BT 3 Tr\n';
  if(W.UsanWatermark&&W.UsanLogoLive)W.UsanWatermark.stamp(c,W.UsanWatermark.color(),PW-MX,PH-20,10);   /* 오른쪽 아래 공식 서명(규격 S26) */
  p.ops.forEach(function(o){if(o[0]===null){c.fillStyle=o[4]?'#111':'#777';c.fillRect(o[1],o[2],o[3],o[4]||.6);return}
   font(o[3],o[4],o[5]);c.fillStyle=o[6];c.fillText(o[0],o[1],o[2]);var w=c.measureText(o[0]).width;
   t+='/F0 '+f(o[3])+' Tf '+f(w/(o[0].length*o[3])*100)+' Tz 1 0 0 1 '+f(o[1])+' '+f(PH-o[2])+' Tm <'+hex(o[0])+'> Tj\n'});
  t+='ET\n';
  return new Promise(function(ok,no2){cv.toBlob(function(b){b?b.arrayBuffer().then(ok,no2):no2(new Error('canvas'))},'image/jpeg',.9)}).then(function(im){
   var P=id(),I=id(),C=id();kids.push(P);
   obj(I,'/Type/XObject/Subtype/Image/Width '+cv.width+'/Height '+cv.height+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode',new Uint8Array(im));
   obj(C,'',enc.encode('q '+f(PW)+' 0 0 '+f(PH)+' 0 0 cm /I0 Do Q\n'+t));
   obj(P,'<</Type/Page/Parent '+tree+' 0 R/MediaBox[0 0 '+PW+' '+PH+']/Resources<</XObject<</I0 '+I+' 0 R>>/Font<</F0 '+F0+' 0 R>>>>/Contents '+C+' 0 R'+(p.links.length?'/Annots['+p.links.map(function(l){return'<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect['+[l[0],PH-l[1]-l[3],l[0]+l[2],PH-l[1]].map(f).join(' ')+']/A<</S/URI/URI('+l[4].replace(/[()\\]/g,'\\$&')+')>>>>'}).join('')+']':'')+'>>')})}
 var i=0;
 return(function loop(){if(i>=pages.length)return Promise.resolve();if(step)step(i+1,pages.length);return draw(pages[i++]).then(function(){return new Promise(function(r){setTimeout(r,0)})}).then(loop)})().then(function(){
  obj(cat,'<</Type/Catalog/Pages '+tree+' 0 R/Lang('+X.html[X.main]+')/ViewerPreferences<</DisplayDocTitle true>>>>');
  obj(tree,'<</Type/Pages/Count '+kids.length+'/Kids['+kids.map(function(k){return k+' 0 R'}).join(' ')+']>>');
  obj(F0,'<</Type/Font/Subtype/Type0/BaseFont/UsanBlank/Encoding/Identity-H/DescendantFonts['+F1+' 0 R]/ToUnicode '+TU+' 0 R>>');
  obj(F1,'<</Type/Font/Subtype/CIDFontType2/BaseFont/UsanBlank/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor '+FD+' 0 R/DW 1000/CIDToGIDMap '+GM+' 0 R>>');
  obj(FD,'<</Type/FontDescriptor/FontName/UsanBlank/Flags 5/FontBBox[0 -200 1000 800]/ItalicAngle 0/Ascent 800/Descent -200/CapHeight 700/StemV 80/FontFile2 '+FT+' 0 R>>');
  obj(FT,'/Filter/FlateDecode/Length1 '+FLEN,FONT[0]);obj(GM,'/Filter/FlateDecode',FONT[1]);
  obj(TU,'',enc.encode('/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo<</Registry(Adobe)/Ordering(UCS)/Supplement 0>>def\n/CMapName/Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000><FFFF>\nendcodespacerange\n1 beginbfrange\n<0000><FFFF><0000>\nendbfrange\nendcmap\nCMapName currentdict/CMap defineresource pop\nend\nend\n'));
  obj(info,'<</Title<FEFF'+hex(X.head)+'>/Author(usannote.com)>>');
  var x=pos;raw('xref\n0 '+(no+1)+'\n0000000000 65535 f \n');for(var n=1;n<=no;n++)raw(('000000000'+off[n]).slice(-10)+' 00000 n \n');
  raw('trailer\n<</Size '+(no+1)+'/Root '+cat+' 0 R/Info '+info+' 0 R>>\nstartxref\n'+x+'\n%%EOF\n');cv.width=cv.height=1;
  return new Blob(parts,{type:'application/pdf'})})}

var K={txt:txt,csv:csv,anki:anki,md:md,doc:doc,docx:docx,xlsx:xlsx,pdf:pdf};
W.USAN_WB_EXPORT=function(kind,X,step){return new Promise(function(ok){ok(K[kind](X,step))})};
})(window,document);
