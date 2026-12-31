/* 우산노트 단어장 내려받기: Word(.docx) · Excel(.xlsx) · Anki. 단어장(usannote-wordbook.js)이 단추를 누를 때만 부른다
   · 외부 라이브러리를 쓰지 않는다. docx·xlsx 는 XML 몇 개를 압축 없이 묶은 ZIP 이다
   · 파일은 브라우저 안에서 만들어지고 어디로도 보내지 않는다 */
(function(W){
'use strict';
var TB=(function(){var t=[],n,k,c;for(n=0;n<256;n++){c=n;for(k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc(b){var c=0xFFFFFFFF,i;for(i=0;i<b.length;i++)c=TB[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function zip(files,type){
 var E=new TextEncoder(),parts=[],dir=[],at=0,d=new Date(),dt=((d.getFullYear()-1980)<<9|(d.getMonth()+1)<<5|d.getDate())&0xFFFF,tm=d.getHours()<<11|d.getMinutes()<<5|d.getSeconds()>>1;
 function rec(size,f){var b=new Uint8Array(size),v=new DataView(b.buffer),p=0;f(function(n,w){if(w===2)v.setUint16(p,n,true);else v.setUint32(p,n,true);p+=w});return b}
 files.forEach(function(f){var n=E.encode(f[0]),b=E.encode(f[1]),c=crc(b),o=at,
  h=rec(30,function(w){w(0x04034b50,4);w(20,2);w(0x800,2);w(0,2);w(tm,2);w(dt,2);w(c,4);w(b.length,4);w(b.length,4);w(n.length,2);w(0,2)});
  parts.push(h,n,b);at+=h.length+n.length+b.length;
  dir.push(rec(46,function(w){w(0x02014b50,4);w(20,2);w(20,2);w(0x800,2);w(0,2);w(tm,2);w(dt,2);w(c,4);w(b.length,4);w(b.length,4);w(n.length,2);w(0,2);w(0,2);w(0,2);w(0,2);w(0,4);w(o,4)}),n)});
 var size=dir.reduce(function(a,b){return a+b.length},0);
 return new Blob(parts.concat(dir,[rec(22,function(w){w(0x06054b50,4);w(0,2);w(0,2);w(files.length,2);w(files.length,2);w(size,4);w(at,4);w(0,2)})]),{type:type})}
/* XML 에 넣을 수 없는 제어 문자는 뺀다 */
function x(s){return String(s==null?'':s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
var H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',OD='http://schemas.openxmlformats.org/officeDocument/2006/relationships',PK='http://schemas.openxmlformats.org/package/2006/';
function rels(a){return H+'<Relationships xmlns="'+PK+'relationships">'+a.map(function(r,i){return'<Relationship Id="rId'+(i+1)+'" Type="'+OD+'/'+r[0]+'" Target="'+r[1]+'"/>'}).join('')+'</Relationships>'}
function types(a){return H+'<Types xmlns="'+PK+'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+a.map(function(r){return'<Override PartName="'+r[0]+'" ContentType="application/vnd.openxmlformats-officedocument.'+r[1]+'+xml"/>'}).join('')+'</Types>'}

function docx(title,groups,lang){
 var font={'ko-KR':'Malgun Gothic','ja-JP':'Yu Gothic','zh-TW':'Microsoft JhengHei','zh-CN':'Microsoft YaHei'}[lang]||'Malgun Gothic';
 function p(s,st){return'<w:p>'+(st?'<w:pPr><w:pStyle w:val="'+st+'"/></w:pPr>':'')+String(s).split('\n').map(function(l,i){return'<w:r>'+(i?'<w:br/>':'')+'<w:t xml:space="preserve">'+x(l)+'</w:t></w:r>'}).join('')+'</w:p>'}
 function style(id,name,ppr,rpr,def){return'<w:style w:type="paragraph"'+(def?' w:default="1"':'')+' w:styleId="'+id+'"><w:name w:val="'+name+'"/>'+(def?'':'<w:basedOn w:val="Normal"/><w:next w:val="Normal"/>')+'<w:qFormat/><w:pPr>'+ppr+'</w:pPr><w:rPr>'+rpr+'</w:rPr></w:style>'}
 var ns='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"',b=p(title,'Title');
 groups.forEach(function(g){b+=p(g.h,'Heading1');g.a.forEach(function(e){b+=p(e.t,'Heading2');if(e.y)b+=p(e.y,'Date');e.d.forEach(function(l){b+=p(l)})})});
 b+=p('usannote.com','Date');
 return zip([['[Content_Types].xml',types([['/word/document.xml','wordprocessingml.document.main'],['/word/styles.xml','wordprocessingml.styles']])],
  ['_rels/.rels',rels([['officeDocument','word/document.xml']])],['word/_rels/document.xml.rels',rels([['styles','styles.xml']])],
  ['word/styles.xml',H+'<w:styles '+ns+'><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="'+font+'" w:hAnsi="'+font+'" w:eastAsia="'+font+'"/><w:sz w:val="22"/><w:lang w:val="'+(lang==='en-US'?lang:'en-US')+'" w:eastAsia="'+(lang==='en-US'?'ko-KR':lang)+'"/></w:rPr></w:rPrDefault></w:docDefaults>'
   +style('Normal','Normal','<w:spacing w:after="80" w:line="300" w:lineRule="auto"/>','',1)+style('Title','Title','<w:spacing w:after="240"/>','<w:b/><w:sz w:val="36"/>')
   +style('Heading1','heading 1','<w:keepNext/><w:spacing w:before="320" w:after="80"/><w:outlineLvl w:val="0"/>','<w:b/><w:color w:val="805400"/><w:sz w:val="26"/>')
   +style('Heading2','heading 2','<w:keepNext/><w:spacing w:before="200" w:after="20"/><w:outlineLvl w:val="1"/>','<w:b/><w:sz w:val="24"/>')+style('Date','Date','<w:spacing w:after="60"/>','<w:color w:val="5A6675"/><w:sz w:val="20"/>')+'</w:styles>'],
  ['word/document.xml',H+'<w:document '+ns+'><w:body>'+b+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>']],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document')}

function col(n){var s='';for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s}
/* 칸은 모두 글자로 넣는다(=로 시작해도 계산되지 않는다). 한 칸은 32,767자까지다 */
function xlsx(name,rows){
 var ns='xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"',W5=[20,22,20,40,70];
 var body=rows.map(function(r,i){return'<row r="'+(i+1)+'">'+r.map(function(v,j){return v===''||v==null?'':'<c r="'+col(j)+(i+1)+'" t="inlineStr" s="'+(i?1:2)+'"><is><t xml:space="preserve">'+x(String(v).slice(0,32767))+'</t></is></c>'}).join('')+'</row>'}).join('');
 return zip([['[Content_Types].xml',types([['/xl/workbook.xml','spreadsheetml.sheet.main'],['/xl/worksheets/sheet1.xml','spreadsheetml.worksheet'],['/xl/styles.xml','spreadsheetml.styles']])],
  ['_rels/.rels',rels([['officeDocument','xl/workbook.xml']])],['xl/_rels/workbook.xml.rels',rels([['worksheet','worksheets/sheet1.xml'],['styles','styles.xml']])],
  ['xl/workbook.xml',H+'<workbook '+ns+' xmlns:r="'+OD+'"><sheets><sheet name="'+x(name.replace(/[\\\/?*\[\]:]/g,' ').slice(0,31))+'" sheetId="1" r:id="rId1"/></sheets></workbook>'],
  ['xl/styles.xml',H+'<styleSheet '+ns+'><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'],
  ['xl/worksheets/sheet1.xml',H+'<worksheet '+ns+'><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+rows[0].map(function(_,i){return'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+W5[i%5]+'" customWidth="1"/>'}).join('')+'</cols><sheetData>'+body+'</sheetData></worksheet>']],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}

/* Anki 가져오기용 글: 앞면 제목, 뒷면 연도 + 핵심 + 설명, 꼬리표 작품 이름 */
function anki(groups,deck){
 function f(s){return'"'+x(s).replace(/\n/g,'<br>').replace(/\t/g,' ')+'"'}
 var o=['#separator:tab','#html:true','#deck:Usan Note '+deck,'#tags column:3'];
 groups.forEach(function(g){g.a.forEach(function(e){var d=[];if(e.y)d.push(e.y);if(e.s&&!e.d.some(function(l){return l.indexOf(e.s)>=0}))d.push(e.s);e.d.forEach(function(l){d.push(l)});o.push([f(e.t),f(d.join('\n')),f(g.h.replace(/\s+/g,'_'))].join('\t'))})});
 return new Blob([o.join('\n')+'\n'],{type:'text/plain;charset=utf-8'})}
W.USAN_WBX={docx:docx,xlsx:xlsx,anki:anki};
})(window);
