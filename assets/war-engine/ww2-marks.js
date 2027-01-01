/* 우산노트 · ww2-marks.js v1.0 (2027-01-01) — 2차 세계대전 지도(ww2-map.html)의 유적과 병기 모형 재질
   assets/monuments/monuments-gl.js 의 조각 셰이더가 만들어질 때, 완공 뒤 덮이던 한 가지 금빛 칠을 걷어 내고 재질별 조명을 넣는다. 공용 파일은 고치지 않으므로 다른 지도는 그대로다.
   색으로 재질을 가린다: 마름돌(개선문 · 브란덴부르크 문 · 독립문 · 포대 콘크리트), 벽돌과 기와(스파스카야 탑), 금 · 청동, 목재 갑판, 강철(항공모함: 판 이음 · 흘러내린 녹 · 비친 하늘), 물.
   돌 · 금속 · 목재 계산식은 알렉산드로스 지도의 alexander-atlas.js 에서 가져왔고 강철을 더했다. 셰이더 문장이 바뀌었으면 아무것도 바꾸지 않는다. monuments.js 보다 먼저 읽는다 */
(function(){
'use strict';
var GL=window.WebGL2RenderingContext; if(!GL) return; GL=GL.prototype;
var MB='vec3 col=c*(vec3(.33,.34,.40)', ME1='if(vK<.5&&vA<1.)col+=', MF='if(vK<2.5&&dn>0.){', MG='col*=1.+.16*uHi;';
var MN='float mh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float mn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mh(i),mh(i+vec2(1,0)),f.x),mix(mh(i+vec2(0,1)),mh(i+vec2(1)),f.x),f.y);}float mfb(vec2 p){return mn2(p)*.5+mn2(p*2.1+7.)*.27+mn2(p*4.3+3.)*.15+mn2(p*8.9)*.08;}'+
 'vec4 brk(vec2 u,vec2 s){vec2 q=u/s;float r=floor(q.y);q.x+=mod(r,2.)*.5;vec2 i=floor(q),f=fract(q)-.5;vec2 d=(.5-abs(f))*s/min(s.x,s.y);float e=min(d.x,d.y);vec2 g=d.x<d.y?vec2(sign(f.x),0.):vec2(0.,sign(f.y));return vec4(e,mh(i+3.7),g*smoothstep(.20,.05,e));}';
var MC='vec3 col;{float mx=max(c.r,max(c.g,c.b)),mi=min(c.r,min(c.g,c.b)),sa=(mx-mi)/max(mx,.02),gr=c.g/max(c.r,.02);vec3 aN=abs(vN);vec2 u=aN.y>.62?vL.xz:aN.x>aN.z?vec2(vL.z,vL.y):vec2(vL.x,vL.y);vec3 tx=aN.y>.62?vec3(1,0,0):aN.x>aN.z?vec3(0,0,1):vec3(1,0,0),ty=aN.y>.62?vec3(0,0,1):vec3(0,1,0);'+
 'float flatTop=step(.62,aN.y)*step(vK,1.5);float lap=smoothstep(1.15,1.45,c.b/max(c.r,.02))*step(.10,mx),grn=(1.-lap)*smoothstep(1.02,1.14,c.g/max(c.r,.02)),mt=(1.-lap)*(1.-grn)*smoothstep(.56,.64,sa)*smoothstep(.60,.66,gr)*smoothstep(.42,.52,c.r)*(1.-flatTop),tl=(1.-lap)*(1.-grn)*(1.-mt)*smoothstep(.60,.52,gr)*smoothstep(.34,.44,c.r),wd=max((1.-lap)*(1.-grn)*(1.-mt)*(1.-tl)*smoothstep(.46,.56,sa)*smoothstep(.56,.44,c.r),(1.-lap)*flatTop*smoothstep(.46,.56,sa)*smoothstep(.60,.66,gr)*smoothstep(.42,.52,c.r)*smoothstep(.76,.66,c.r)),stl=(1.-lap)*(1.-grn)*(1.-mt)*(1.-tl)*(1.-wd)*smoothstep(1.03,1.09,c.b/max(c.r,.02))*smoothstep(.34,.24,sa)*step(.05,mx),st=clamp(1.-lap-grn-mt-tl-wd-stl,0.,1.);if(vK>1.5&&vK<2.5){st=stl=0.;mt=1.;lap=grn=tl=wd=0.;}if(vK>3.5){wd=1.;st=stl=mt=lap=grn=tl=0.;}'+
 'float no=mfb(u*46.),nl=mfb(u*13.+5.);float px=length(fwidth(u));vec2 bs=lap>.5?vec2(.052,.022):vec2(.074,.034);vec4 b=brk(u,bs);float fd=smoothstep(bs.y*.55,bs.y*.16,px);vec3 al=mix(c,vec3(.66,.61,.50),flatTop*smoothstep(.50,.62,sa)*smoothstep(.60,.66,gr)*smoothstep(.66,.76,c.r));float ro=.9,ao=1.;vec3 Nn=N;'+
 'if(st>.02){float j=smoothstep(.02,.13,b.x);al=mix(al,al*mix(vec3(.80,.84,.92),vec3(1.14,1.05,.92),b.y)*(.78+.44*no),st);al*=mix(1.,mix(.46,1.,j),st*fd);Nn-=(tx*b.z+ty*b.w)*-.55*st*fd;al*=mix(1.,mix(.62,1.08,smoothstep(.30,.62,nl)),st*.75);}'+
 'float wtr=lap*smoothstep(.60,.64,c.g/max(c.b,.02))*step(.5,aN.y);lap*=1.-wtr;if(wtr>.02){float wv=mfb(u*vec2(38.,70.));al=mix(al,mix(vec3(.018,.060,.092),vec3(.085,.200,.250),smoothstep(.35,.72,wv)),wtr);Nn+=(tx*(mn2(u*60.)-.5)+ty*(mn2(u*60.+4.)-.5))*.8*wtr;}'+
 'if(lap>.02){float j=smoothstep(.02,.16,b.x);al=mix(al,al*(.62+.55*b.y)*(.60+.75*no),lap*.85);al*=mix(1.,mix(.40,1.,j),lap*fd);ro=mix(ro,.22,lap*j);Nn+=(tx*b.z+ty*b.w)*.45*lap*fd;}'+
 'if(wd>.02){float g=mfb(vec2(u.x*120.,u.y*9.)),pl=abs(fract(u.x/.030)-.5)*2.;al=mix(al,al*(.55+.95*g),wd);al*=mix(1.,.45+.55*smoothstep(1.,.80,pl),wd*fd);}'+
 'if(tl>.02){float rw=fract(u.y/.026),cl=abs(sin(u.x/.018*3.1416));al=mix(al,al*(.62+.42*rw)*(.72+.42*cl)*(.8+.4*no),tl*fd);Nn+=tx*cos(u.x/.018*6.2832)*.35*tl*fd;}'+
 'if(stl>.02){vec4 p=brk(u,vec2(.115,.050));float j=smoothstep(.01,.06,p.x),rn=smoothstep(.56,.74,mfb(vec2(u.x*70.,u.y*7.)+3.));al=mix(al,al*(.74+.5*no)*mix(.9,1.1,p.y),stl);al=mix(al,vec3(.21,.105,.055)*(.6+.8*no),stl*rn*.42);al*=mix(1.,mix(.52,1.,j),stl*fd);Nn+=(tx*p.z+ty*p.w)*.35*stl*fd+(tx*(nl-.5)+ty*(no-.5))*.30*stl;}'+
 'if(grn>.02)al*=mix(1.,.55+.9*no,grn);'+
 'N=normalize(Nn+(tx*(mn2(u*90.)-.5)+ty*(mn2(u*90.+9.)-.5))*.30*(1.-mt)*fd);float cy=0.;ao*=mix(.42,1.,smoothstep(.036,.17,vL.y))*mix(.55,1.,smoothstep(-.75,.15,vN.y));if(vK>1.5&&vK<2.5)ao=.62;'+
 'float ndl=max(dot(N,K),0.);vec3 sky=mix(vec3(.20,.17,.14),vec3(.27,.32,.42),N.y*.5+.5);col=al*(1.-.88*mt)*(sky*ao+vec3(1.30,1.12,.88)*ndl*mix(.72,1.,ao)+vec3(.10,.14,.22)*max(dot(N,F),0.));'+
 'vec3 R=reflect(-V,normalize(N+vec3(no-.5,nl-.5,no-.5)*.35*mt));float ry=R.y+.18*R.x;vec3 ev=mix(vec3(.16,.105,.055),vec3(.74,.74,.76),smoothstep(-.10,.80,ry))+vec3(1.25,.92,.52)*exp(-pow((ry-.08)*4.2,2.))*.55+vec3(2.1,1.7,1.15)*pow(max(dot(R,K),0.),18.);vec3 mc=mix(vec3(1.,.72,.34),vec3(.86,.58,.28),smoothstep(.35,.65,nl));mc=mix(mc,vec3(.20,.30,.24),smoothstep(.60,.80,nl)*.30);col+=mt*mc*ev*ao*(.55+.6*no);'+
 '{vec3 R2=reflect(-V,normalize(N+vec3(no-.5,nl-.5,no-.5)*.25));float fr=.06+.5*pow(1.-max(dot(N,V),0.),4.);col+=stl*ao*(mix(vec3(.10,.10,.11),vec3(.50,.56,.64),smoothstep(-.2,.8,R2.y))*fr+vec3(1.2,1.1,.95)*pow(max(dot(R2,K),0.),22.)*.42);}'+
 'col+=wtr*vec3(.55,.62,.66)*pow(max(dot(R,K),0.),14.)*.6+lap*vec3(.95,.90,.80)*pow(max(dot(R,K),0.),26.)*.55*(1.-ro)+lap*vec3(.10,.15,.24)*pow(1.-max(dot(N,V),0.),2.)*.5;}'+
 'vec3 R=reflect(-V,N);float g=0.,rim=pow(1.-max(dot(N,V),0.),3.)*smoothstep(-.2,.7,dot(N,K));col+=vec3(.55,.42,.26)*rim*(.14+.5*uHi);';
function patchM(t){ var a=t.indexOf(MB),b=t.indexOf(ME1),f=t.indexOf(MF),e=t.indexOf(MG); if(a<0||b<a||f<b||e<f) return t; t=t.slice(0,a)+MC+t.slice(b,f)+t.slice(e); return t.replace('void main(){',MN+'void main(){'); }
var ss=GL.shaderSource; GL.shaderSource=function(s,t){ return ss.call(this,s,typeof t==='string'&&t.indexOf('vClip')>0&&t.indexOf('uHi')>0?patchM(t):t); };
window.USN_WW2_MARKS={version:'1.0'};
})();
