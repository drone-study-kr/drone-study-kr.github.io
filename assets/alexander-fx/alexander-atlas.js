/* 우산노트 · alexander-atlas.js v1.0 — 알렉산드로스 지도의 땅 재질(다크 아틀라스)
   엔진(core-v3)의 땅·영토 셰이더가 만들어질 때 마지막 색 계산 바로 앞에 재질 한 겹을 끼운다. 엔진 파일은 고치지 않는다.
   terrain-pbr.jpg 2048×2048: r·g = 바위 결의 노멀, b = 틈새 그늘과 거칠기. 사방이 이어지며, 확대 배율에 맞춰 두 단계를 섞으므로 어느 거리에서도 결의 크기가 화면에서 같다.
   실제 기복(relief.*.webp)이 센 곳일수록 바위 결이 깊고, 벌판과 모래땅은 옅다. 햇빛을 등진 능선에는 따뜻한 테두리 빛, 먼 땅에는 옅은 공기층이 낀다.
   유적은 색으로 재질을 가린다: 마름돌(줄눈·이 빠진 모서리), 청금석 유약 벽돌(이슈타르 문), 금·청동(주위가 비침), 목재(널과 결), 기와. 땅에 닿는 곳과 처마 밑에는 그늘이 진다.
   셰이더 문장이 바뀌었거나 그림을 못 받으면 아무것도 바꾸지 않는다. core-v3.js 보다 먼저 읽는다. */
(function(){
'use strict';
var GL=window.WebGL2RenderingContext; if(!GL) return; GL=GL.prototype;
var ME=document.currentScript.src, B=ME.replace(/[^\/]*$/,''), V=(ME.match(/\?v=[^&]+/)||[''])[0], UNIT=15, im=null, ctx=new WeakMap(), patched=new WeakSet(), prog=new WeakMap();
var A1='o=vec4((k*uLit+gw)*al,al);}', A2='o=vec4(gy(k*uLit,0.),1);}';
var FN='uniform sampler2D uAlx;uniform float uAlxK;'+
 /* 결의 단계마다 자리를 땅에 못 박고 네 단계를 부드러운 창으로 겹친다: 확대해도 같은 바위가 같은 자리에 남는다 */
 'vec3 alxAt(vec2 q,float lv){float b=fract(lv),i0=floor(lv);vec3 r=vec3(0);float w=0.;for(int k=0;k<4;k++){float i=i0+float(k),x=sin((float(k)+1.-b)*.785398);x*=x;r+=x*texture(uAlx,q*exp2(-i)*1.+fract(i*vec2(.618034,.754878))).rgb;w+=x;}return r/w;}'+
 'vec3 alxRock(vec3 k,vec2 L,vec3 P,float sl){if(uAlxK<.01)return k;float alt=length(uE)-1.,pp=alt*uTan.y/max(uHf.y,1.)*57.2958;'+
 'vec3 a=alxAt(vec2(L.x*.84,-L.y),log2(pp*620.));vec2 n=(a.xy*2.-1.)*1.20;float ao=clamp(.5+(a.z-.5)*1.35,0.,1.),st=.30+1.35*smoothstep(.02,.42,abs(sl-1.));'+
 'float d=dot(n,normalize(vec2(-.72,.70)));float f=clamp(1.+d*st*uAlxK,.34,2.1)*mix(1.,mix(.58,1.26,ao),clamp(.45+.5*st,0.,1.)*uAlxK);k*=f*mix(vec3(1.),mix(vec3(.90,.97,1.09),vec3(1.10,1.01,.88),clamp(ao*.75+d*.5,0.,1.)),.75*uAlxK);'+
 'vec3 V=normalize(uE-P);float nv=max(dot(P,V),0.),rg=1.-ao*.55;k+=vec3(.95,.70,.44)*pow(max(d,0.),3.)*(1.-rg)*st*.055*uAlxK;k+=vec3(1.,.74,.46)*pow(max(sl-1.12,0.),1.6)*.022*uAlxK*smoothstep(-.1,.6,dot(P,uS));'+
 'float far=max(distance(P,uE)/alt-1.,0.),hz=1.-exp(-far*far*1.1);return mix(k,vec3(.040,.056,.078)+vec3(.030,.018,.006)*pow(max(dot(-V,uS)*.5+.5,0.),4.),hz*.42*uAlxK);}\n';
function patch(t){ if(typeof t!=='string'||t.indexOf('uRel')<0||t.indexOf('uTan')<0) return t; var land=t.indexOf(A2)>0&&t.indexOf('in vec2 vL;')>0, terr=t.indexOf(A1)>0&&t.indexOf('in vec2 vL;')>0; if(!land&&!terr) return t; var i=t.indexOf('void main()'); if(i<0||t.indexOf('alxRock')>0) return t; t=t.slice(0,i)+FN+t.slice(i); return land?t.replace(A2,'k=alxRock(k,vL,N,rl.x);'+A2):t.replace(A1,'k=alxRock(k,vL,P,rl.x);'+A1); }
/* 유적: assets/monuments/monuments-gl.js 의 조각 셰이더에서 매끈한 금빛 칠을 걷어 내고 재질별 조명으로 바꾼다 */
var MB='vec3 col=c*(vec3(.33,.34,.40)', ME1='if(vK<.5&&vA<1.)col+=', MF='if(vK<2.5&&dn>0.){', MG='col*=1.+.16*uHi;';
var MN='float mh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float mn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mh(i),mh(i+vec2(1,0)),f.x),mix(mh(i+vec2(0,1)),mh(i+vec2(1)),f.x),f.y);}float mfb(vec2 p){return mn2(p)*.5+mn2(p*2.1+7.)*.27+mn2(p*4.3+3.)*.15+mn2(p*8.9)*.08;}'+
 /* 벽돌: x = 줄눈까지의 거리(0~1), y = 벽돌마다 다른 값, zw = 모서리 기울기 */ 'vec4 brk(vec2 u,vec2 s){vec2 q=u/s;float r=floor(q.y);q.x+=mod(r,2.)*.5;vec2 i=floor(q),f=fract(q)-.5;vec2 d=(.5-abs(f))*s/min(s.x,s.y);float e=min(d.x,d.y);vec2 g=d.x<d.y?vec2(sign(f.x),0.):vec2(0.,sign(f.y));return vec4(e,mh(i+3.7),g*smoothstep(.20,.05,e));}';
var MC='vec3 col;{float mx=max(c.r,max(c.g,c.b)),mi=min(c.r,min(c.g,c.b)),sa=(mx-mi)/max(mx,.02),gr=c.g/max(c.r,.02);vec3 aN=abs(vN);vec2 u=aN.y>.62?vL.xz:aN.x>aN.z?vec2(vL.z,vL.y):vec2(vL.x,vL.y);vec3 tx=aN.y>.62?vec3(1,0,0):aN.x>aN.z?vec3(0,0,1):vec3(1,0,0),ty=aN.y>.62?vec3(0,0,1):vec3(0,1,0);'+
 'float lap=smoothstep(1.15,1.45,c.b/max(c.r,.02))*step(.10,mx),grn=(1.-lap)*smoothstep(1.02,1.14,c.g/max(c.r,.02)),mt=(1.-lap)*(1.-grn)*smoothstep(.56,.64,sa)*smoothstep(.60,.66,gr)*smoothstep(.42,.52,c.r),tl=(1.-lap)*(1.-grn)*(1.-mt)*smoothstep(.60,.52,gr)*smoothstep(.34,.44,c.r),wd=(1.-lap)*(1.-grn)*(1.-mt)*(1.-tl)*smoothstep(.46,.56,sa)*smoothstep(.56,.44,c.r),st=clamp(1.-lap-grn-mt-tl-wd,0.,1.);if(vK>1.5&&vK<2.5){st=0.;mt=1.;lap=grn=tl=wd=0.;}if(vK>3.5){wd=1.;st=mt=lap=grn=tl=0.;}'+
 'float no=mfb(u*46.),nl=mfb(u*13.+5.);float px=length(fwidth(u));vec2 bs=lap>.5?vec2(.052,.022):vec2(.074,.034);vec4 b=brk(u,bs);float fd=smoothstep(bs.y*.55,bs.y*.16,px);vec3 al=c;float ro=.9,ao=1.;vec3 Nn=N;'+
 'if(st>.02){float j=smoothstep(.02,.13,b.x);al=mix(al,al*mix(vec3(.80,.84,.92),vec3(1.14,1.05,.92),b.y)*(.78+.44*no),st);al*=mix(1.,mix(.46,1.,j),st*fd);Nn-=(tx*b.z+ty*b.w)*-.55*st*fd;al*=mix(1.,mix(.62,1.08,smoothstep(.30,.62,nl)),st*.75);}'+
 'float wtr=lap*smoothstep(.60,.64,c.g/max(c.b,.02))*step(.5,aN.y);lap*=1.-wtr;if(wtr>.02){float wv=mfb(u*vec2(38.,70.));al=mix(al,mix(vec3(.018,.060,.092),vec3(.085,.200,.250),smoothstep(.35,.72,wv)),wtr);Nn+=(tx*(mn2(u*60.)-.5)+ty*(mn2(u*60.+4.)-.5))*.8*wtr;}'+
 'if(lap>.02){float j=smoothstep(.02,.16,b.x);al=mix(al,mix(vec3(.030,.085,.260),vec3(.10,.27,.52),b.y*b.y)*(.70+.6*no)+vec3(.05,.05,.03)*step(.93,b.y),lap*.85);al*=mix(1.,mix(.40,1.,j),lap*fd);ro=mix(ro,.22,lap*j);Nn+=(tx*b.z+ty*b.w)*.45*lap*fd;}'+
 'if(wd>.02){float g=mfb(vec2(u.x*120.,u.y*9.)),pl=abs(fract(u.x/.030)-.5)*2.;al=mix(al,al*(.55+.95*g),wd);al*=mix(1.,.45+.55*smoothstep(1.,.80,pl),wd*fd);}'+
 'if(tl>.02){float rw=fract(u.y/.026),cl=abs(sin(u.x/.018*3.1416));al=mix(al,al*(.62+.42*rw)*(.72+.42*cl)*(.8+.4*no),tl*fd);Nn+=tx*cos(u.x/.018*6.2832)*.35*tl*fd;}'+
 'if(grn>.02)al*=mix(1.,.55+.9*no,grn);'+
 'N=normalize(Nn+(tx*(mn2(u*90.)-.5)+ty*(mn2(u*90.+9.)-.5))*.30*(1.-mt)*fd);float cy=0.;ao*=mix(.42,1.,smoothstep(.036,.17,vL.y))*mix(.55,1.,smoothstep(-.75,.15,vN.y));if(vK>1.5&&vK<2.5)ao=.62;'+
 'float ndl=max(dot(N,K),0.);vec3 sky=mix(vec3(.20,.17,.14),vec3(.27,.32,.42),N.y*.5+.5);col=al*(1.-.88*mt)*(sky*ao+vec3(1.30,1.12,.88)*ndl*mix(.72,1.,ao)+vec3(.10,.14,.22)*max(dot(N,F),0.));'+
 'vec3 R=reflect(-V,normalize(N+vec3(no-.5,nl-.5,no-.5)*.35*mt));float ry=R.y+.18*R.x;vec3 ev=mix(vec3(.16,.105,.055),vec3(.74,.74,.76),smoothstep(-.10,.80,ry))+vec3(1.25,.92,.52)*exp(-pow((ry-.08)*4.2,2.))*.55+vec3(2.1,1.7,1.15)*pow(max(dot(R,K),0.),18.);vec3 mc=mix(vec3(1.,.72,.34),vec3(.86,.58,.28),smoothstep(.35,.65,nl));mc=mix(mc,vec3(.20,.30,.24),smoothstep(.60,.80,nl)*.30);col+=mt*mc*ev*ao*(.55+.6*no);'+
 'col+=wtr*vec3(.55,.62,.66)*pow(max(dot(R,K),0.),14.)*.6+lap*vec3(.95,.90,.80)*pow(max(dot(R,K),0.),26.)*.55*(1.-ro)+lap*vec3(.10,.15,.24)*pow(1.-max(dot(N,V),0.),2.)*.5;}'+
 'vec3 R=reflect(-V,N);float g=0.,rim=pow(1.-max(dot(N,V),0.),3.)*smoothstep(-.2,.7,dot(N,K));col+=vec3(.55,.42,.26)*rim*(.14+.5*uHi);';
function patchM(t){ var a=t.indexOf(MB),b=t.indexOf(ME1),f=t.indexOf(MF),e=t.indexOf(MG); if(a<0||b<a||f<b||e<f) return t; t=t.slice(0,a)+MC+t.slice(b,f)+t.slice(e); return t.replace('void main(){',MN+'void main(){'); }
var ss=GL.shaderSource, at=GL.attachShader, up=GL.useProgram;
GL.shaderSource=function(s,t){ if(typeof t==='string'&&t.indexOf('vClip')>0&&t.indexOf('uHi')>0) return ss.call(this,s,patchM(t)); var p=patch(t); if(p!==t) patched.add(s); return ss.call(this,s,p); };
GL.attachShader=function(p,s){ if(patched.has(s)) prog.set(p,1); return at.call(this,p,s); };
GL.useProgram=function(p){ up.call(this,p); var q=p&&prog.get(p); if(!q) return; if(q===1) prog.set(p,q={a:this.getUniformLocation(p,'uAlx'),k:this.getUniformLocation(p,'uAlxK')}); var x=tex(this); this.uniform1i(q.a,UNIT); this.uniform1f(q.k,x?1:0); };
function tex(g){ var x=ctx.get(g); if(x) return x; if(!im||!im.ready) return null; x=g.createTexture(); var u=g.getParameter(g.ACTIVE_TEXTURE), fy=g.getParameter(g.UNPACK_FLIP_Y_WEBGL), pm=g.getParameter(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL); g.activeTexture(g.TEXTURE0+UNIT); /* 15번 자리는 엔진이 쓰지 않아 한 번만 묶는다 */ g.bindTexture(g.TEXTURE_2D,x); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false); g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,im); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR); var e=g.getExtension('EXT_texture_filter_anisotropic'); if(e) g.texParameterf(g.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,4); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,fy); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,pm); g.activeTexture(u); ctx.set(g,x);
  g.canvas&&g.canvas.addEventListener&&g.canvas.addEventListener('webglcontextlost',function(){ ctx.delete(g); },{once:true}); return x; }
im=new Image(); im.decoding='async'; im.onload=function(){ im.ready=1; (function d(n){ var g=window.EXPLORATION_GLOBE; if(g&&g.sg&&g.sg.dirty) g.sg.dirty(); else if(n<100) setTimeout(d,100,n+1); })(0); }; im.src=B+'terrain-pbr.jpg'+V;
})();
