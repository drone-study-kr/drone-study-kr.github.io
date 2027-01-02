/* 우산노트 · era-reuse.js v1.0.0 (2027-01-02) — 이미 만든 로마·한국사·대항해·몽골 모형을 시대 키트의 꼴로 바꿔 준다
   원래 파일은 고치지 않고 읽기만 한다. 바꾼 모형은 EraKit 의 것과 똑같이 메시 하나·그리기 한 번이고 같은 재질판과 빛을 받는다
   EraReuse.get('turtle').then(function(m){ R.draw([{model:m, …}]) })   목록은 EraReuse.list */
(function(root){
'use strict';
var K=root.EraKit, A=K.base+'../', WOOD=7,STONE=11,PLAST=14,BRICK=10,ROOF=12,IRON=6,FELT=4,LEATH=2,EARTH=15, BRZ=6+32;
/* src: mon = 몽골 편 유적·배 · horse = 몽골 편 기병과 보병 · kor = 한국사 편의 배 · lm = 지도 공용 유적(로마·대항해·세계) · len = 실제 길이나 너비(m) 어림 */
var LIST={
  archer:{src:'horse',parts:['horse','archer'],of:'mongol'}, lancer:{src:'horse',parts:['horse','lancer'],of:'mongol'}, steppefoot:{src:'horse',parts:['foot'],of:'mongol'},
  'quanzhou-ship':{src:'mon',file:'ship',of:'mongol',ship:1}, karakorum:{src:'mon',file:'karakorum',of:'mongol'}, 'samarkand-afrasiab':{src:'mon',file:'afrasiab',of:'mongol'}, 'baghdad-zumurrud':{src:'mon',file:'zumurrud',of:'mongol'}, 'dadu-white-stupa':{src:'mon',file:'stupa',of:'mongol'},
  turtle:{src:'kor',len:30,of:'korea',ship:1}, panok:{src:'kor',len:30,of:'korea',ship:1}, atake:{src:'kor',len:32,of:'korea',ship:1}, seki:{src:'kor',len:22,of:'korea',ship:1},
  sungnyemun:{src:'lm',len:40,of:'korea'}, gyeongbokgung:{src:'lm',len:60,of:'korea'},
  'jupiter-temple':{src:'lm',len:62,of:'rome'}, 'notre-dame':{src:'lm',len:130,of:'world'}, 'cairo-citadel':{src:'lm',len:120,of:'world'}, trebuchet:{src:'lm',len:16,of:'world'}, 'giza-pyramids':{src:'lm',len:800,of:'world'}, brandenburg:{src:'lm',len:65,of:'world'}, 'forbidden-city':{src:'lm',len:110,of:'world'}, 'alx-persepolis':{src:'lm',len:110,of:'world'},
  caravel:{src:'lm',len:23,of:'discovery',ship:1}, 'nao-santa-maria':{src:'lm',len:24,of:'discovery',ship:1}, potosi:{src:'lm',len:400,of:'discovery'}
};
var memo={}, scripts={};
function js(u){ return scripts[u]||(scripts[u]=new Promise(function(ok,no){ var s=document.createElement('script'); s.src=A+u; s.onload=ok; s.onerror=function(){ no(Error('era-reuse: '+u)); }; document.head.appendChild(s); })); }
function buf(u){ return fetch(A+u).then(function(r){ if(!r.ok) throw Error('era-reuse: '+u+' '+r.status); return r.arrayBuffer(); }); }
/* 재질판의 평균 빛깔(선형). 원래 모형의 색을 이 값으로 나누어 같은 색으로 보이게 한다 */
var AVG={2:[.26,.26,.24],4:[.36,.35,.33],6:[.42,.42,.44],38:[.17,.17,.17],7:[.36,.24,.13],10:[.42,.24,.12],11:[.40,.38,.31],12:[.24,.26,.28],14:[.66,.66,.60],15:[.42,.28,.13]};
function guess(r,g,b){ var mx=Math.max(r,g,b), mn=Math.min(r,g,b), s=mx?(mx-mn)/mx:0; if(r>.5&&s>.42&&g>.42*r&&b<.55*g) return BRZ; if(s>.38&&r>g&&g>b&&mx<.68) return WOOD; if(s<.16&&mx<.62) return STONE; return PLAST; }
/* 점 묶음 → 16바이트 꼴. f = {p:[x,y,z…], n:[…](-1~1), c:[r,g,b…](0~1 화면 색), m:[재질…], o:[그늘 0~1…], i:색인} */
function pack(id,f,o){ var n=f.p.length/3, size=0, i, k, x0=[1e9,1e9,1e9], x1=[-1e9,-1e9,-1e9], R=0, s=o.scale||1, oy=o.y||0, B=new ArrayBuffer(n*16), D=new DataView(B);
  for(i=0;i<n;i++) for(k=0;k<3;k++){ var v=f.p[i*3+k]*s+(k===1?oy:0); size=Math.max(size,Math.abs(v)); x0[k]=Math.min(x0[k],v); x1[k]=Math.max(x1[k],v); }
  for(i=0;i<n;i++){ var q=i*16, X=f.p[i*3]*s, Y=f.p[i*3+1]*s+oy, Z=f.p[i*3+2]*s, m=f.m[i], t=f.c?[f.c[i*3],f.c[i*3+1],f.c[i*3+2]]:null; R=Math.max(R,Math.hypot(X,Z)); D.setInt16(q,X/size*32000,true); D.setInt16(q+2,Y/size*32000,true); D.setInt16(q+4,Z/size*32000,true); D.setUint8(q+6,m); D.setUint8(q+7,f.s?f.s[i]:2); for(k=0;k<3;k++) D.setInt8(q+8+k,Math.max(-127,Math.min(127,f.n[i*3+k]*127))); D.setUint8(q+11,0);
    var C=[0,1,2].map(function(k){ return f.mul?f.mul[i*3+k]:Math.pow(t[k],2.2)/AVG[m&47][k]; }), cm=Math.max(C[0],C[1],C[2],2)/2; for(k=0;k<3;k++){ var c=C[k]/cm; D.setUint8(q+12+k,Math.round(Math.sqrt(Math.min(1,Math.max(0,c/2)))*255)); } D.setUint8(q+15,Math.round((f.o?f.o[i]:1)*255)); }
  var I=f.i||Uint32Array.from({length:n},function(_,j){ return j; }); if(n<65536) I=Uint16Array.from(I); return {d:{id:id,lo:0,n:n,i:I.length,size:size,R:R,H:x1[1],y0:x0[1],lo2:x0[1],hi2:x1[1],x:[x0[0],x1[0]],z:[x0[2],x1[2]]},v:B,i:I}; }
/* 몽골 편 기병: 뼈 21개로 움직이는 메시를 한 동작에서 굳힌다. 달리는 기병 무리는 원래대로 USN_MGL.riders 를 쓴다 */
function horse(id,q,o){ return Promise.all([js('mongol-fx/mongol-gl.js?v=1.0'),buf('mongol-fx/'+(o.lod?'cavalry-lo':'cavalry')+'.bin?v=1.0')]).then(function(z){ var B=z[1], G=root.USN_MGL, hn=new DataView(B).getUint32(0,true), L=JSON.parse(new TextDecoder().decode(new Uint8Array(B,4,hn))), at=4+hn, f={p:[],n:[],mul:[],m:[],o:[],i:[]}, M=G.pose(o.clip||0,o.u==null?.15:o.u), C=G.COATS[o.coat||0];
  L.forEach(function(h){ var n=h[2], D=new DataView(B,at,n*20), I=new Uint16Array(B.slice(at+n*20,at+n*20+h[3]*2)), base=f.p.length/3, i, k; at+=n*20+h[3]*2; at+=(4-(at-4-hn)%4)%4; if(q.parts.indexOf(h[0])<0) return;
    for(i=0;i<n;i++){ var e=i*20, x=D.getInt16(e,true)/8000, y=D.getInt16(e+2,true)/8000, zz=D.getInt16(e+4,true)/8000, w=D.getUint8(e+18)/255, a=M[D.getUint8(e+16)], b=M[D.getUint8(e+17)]||a, T=a.map(function(v,j){ return v*(1-w)+b[j]*w; }), nx=D.getInt8(e+8)/127, ny=D.getInt8(e+9)/127, ti=D.getInt8(e+11); f.p.push(T[0]*x+T[2]*y+T[4],T[1]*x+T[3]*y+T[5],zz); f.n.push(T[0]*nx+T[2]*ny,T[1]*nx+T[3]*ny,D.getInt8(e+10)/127);
      for(k=0;k<3;k++){ var c=Math.pow(D.getUint8(e+12+k)/255,2)*2; f.mul.push(ti===1?c*C[k]*1.35:ti===3?c*C[k]*1.35*C[3]:c); } f.m.push(D.getUint8(e+7)+(ti===2?16:0)); f.o.push(D.getUint8(e+15)/255); }
    for(i=0;i<I.length;i++) f.i.push(I[i]+base); }); return pack(id,f,{}); }); }
/* 한국사 편의 배: 판옥선·거북선·안택선·관선 */
function kor(id,q){ return buf('korea-fx/ships.bin?v=1.0').then(function(b){ var hl=new DataView(b).getUint32(0,true), H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,hl))), at=4+hl, out; function pad(n){ return n+(-n&3); }
  H.forEach(function(h){ var p=new Int16Array(b.slice(at,at+h.v*6)), n, c, I; at+=pad(h.v*6); n=new Int8Array(b.slice(at,at+h.v*4)); at+=h.v*4; c=new Uint8Array(b.slice(at,at+h.v*4)); at+=h.v*4; I=new Uint16Array(b.slice(at,at+h.i*2)); at+=pad(h.i*2); if(h.n!==id) return; var f={p:[],n:[],c:[],m:[],o:[],i:I}, i, a=1e9, z=-1e9, lo=1e9, hi=-1e9; for(i=0;i<h.v;i++){ a=Math.min(a,p[i*3]); z=Math.max(z,p[i*3]); lo=Math.min(lo,p[i*3+1]); hi=Math.max(hi,p[i*3+1]); }
    for(i=0;i<h.v;i++){ var r=c[i*4]/255, g=c[i*4+1]/255, u=c[i*4+2]/255, flag=r>.98&&g>.98&&u>.98; f.p.push(p[i*3]/32767,p[i*3+1]/32767,p[i*3+2]/32767); f.n.push(n[i*4]/127,n[i*4+1]/127,n[i*4+2]/127); f.c.push(r,g,u); f.m.push(flag?FELT+16:guess(r,g,u)===BRZ?BRZ:WOOD); f.o.push(.62+.38*Math.min(1,(p[i*3+1]-lo)/(hi-lo)*2.2)); }
    out=pack(id,f,{scale:q.len/((z-a)/32767)}); }); return out; }); }
/* 배 모형에 딸린 바닷물 받침을 뺀다(물은 부르는 쪽이 그린다) */
function dry(k){ var P=[],N=[],C=[],i,j; for(i=0;i<k.pos.length;i+=9){ var c=k.col.slice(i,i+3); if(c[2]>c[0]*1.45&&c[2]>=c[1]&&Math.max(k.pos[i+1],k.pos[i+4],k.pos[i+7])<.09) continue; for(j=0;j<9;j++){ P.push(k.pos[i+j]); N.push(k.nor[i+j]); C.push(k.col[i+j]); } } k.pos=P; k.nor=N; k.col=C; }
/* 지도 공용 유적: landmarks-3d.js 의 Kit 로 지은 것을 그대로 옮긴다 */
function lm(id,q){ return js('fx-modules/landmarks-3d.js').then(function(){ return js('monuments/monuments-models.js'); }).then(function(){ return /^alx-/.test(id)?js('alexander-fx/alexander-models.js'):0; }).then(function(){ var L=root.USANNOTE_LANDMARKS, k=new L.Kit(), f={p:null,n:null,c:null,m:[],o:[]}, i, a=1e9, z=-1e9, b=1e9, e=-1e9, lo=1e9, hi=-1e9, P; if(!L.builders[id]) throw Error('era-reuse: '+id); k.st=0; L.builders[id].call(null,k); if(q.ship) dry(k); P=k.pos; for(i=0;i<P.length;i+=3){ a=Math.min(a,P[i]); z=Math.max(z,P[i]); lo=Math.min(lo,P[i+1]); hi=Math.max(hi,P[i+1]); b=Math.min(b,P[i+2]); e=Math.max(e,P[i+2]); }
  f.n=k.nor; f.c=k.col; f.p=P.map(function(v,j){ return j%3===0?v-(a+z)/2:j%3===1?v-lo:v-(b+e)/2; }); for(i=0;i<P.length/3;i++){ f.m.push(guess(k.col[i*3],k.col[i*3+1],k.col[i*3+2])); f.o.push((.66+.34*Math.sqrt(Math.min(1,(P[i*3+1]-lo)/Math.min(hi-lo,.5))))*(k.nor[i*3+1]<-.3?.6:1)); } return pack(id,f,{scale:q.len/Math.max(z-a,e-b),y:q.ship?-q.len*.045:0}); }); }
function get(id,o){ var q=LIST[id]; o=o||{}; if(!q) return Promise.reject(Error('era-reuse: '+id)); var key=id+JSON.stringify(o); return memo[key]||(memo[key]=(q.src==='horse'?horse(id,q,o):q.src==='kor'?kor(id,q):q.src==='lm'?lm(id,q):buf('mongol-fx/mon/'+q.file+'.bin?v=1.0').then(function(B){ var m=K.parse(B)[q.file], d=m.d; d.x=d.z=[-d.R,d.R]; return m; })).catch(function(e){ delete memo[key]; throw e; })); }
/* 그릴 때 넘길 spec. 재질 무늬의 크기는 모형 크기를 따른다 */
function spec(id){ var q=LIST[id]; return {kind:q.ship?'ship':q.src==='horse'?'unit':'site',rep:q.src==='horse'?1:q.src==='kor'||q.ship?.4:q.src==='mon'?.36:Math.max(.02,14/q.len)}; }
root.EraReuse={version:'1.0.0',list:LIST,ids:Object.keys(LIST),get:get,spec:spec,pack:pack};
})(window);
