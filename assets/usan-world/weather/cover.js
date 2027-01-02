// 덮개 한 조각: 모래 → 물 → 눈 차례로 겉을 바꾼다. 재질을 새로 만들지 않고 three 의 표준 재질 뒤에 붙인다. 그리기 횟수가 늘지 않는다.
// 세계 법선의 위쪽 성분(normal.y)과 하늘이 보이는지(wxRoof)로 어디에 얼마나 쌓일지 정한다
//   wxAmt = (눈, 젖음, 고인 물, 모래)   wxNow = (비, 녹는 정도, 잔물결이 보이는 거리 m, 눈보라 세기)   wxBox = 지붕 그림의 (x, z, 반 변, 켜짐)
const n = v => { const s = String(+(+v).toFixed(5)); return /[.e]/.test(s) ? s : s + '.'; };
export const RINGS = `vec2 wxRing(vec2 p,float t,float dense){vec2 i=floor(p),f=p-i-.5;vec3 h=fract(sin(vec3(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3)),dot(i,vec2(113.5,271.9))))*43758.5453);
 float u=t+h.x,k=fract(u),c=floor(u);if(fract(h.y+c*.618)>dense)return vec2(0.);vec2 d=f-(fract(h.yz+c*vec2(.37,.73))-.5)*.28;float l=length(d),w=l-k*.34;
 return d/max(l,1e-3)*sin(w*46.)*smoothstep(.085,0.,abs(w))*(1.-k)*(1.-k);}
vec2 wxRings(vec2 p,float t,float a){vec2 s=vec2(0.);`;
export const ringsGLSL = layers => RINGS + [[1.7, 1.15, 0, 0], [2.9, 1.5, 7.3, 2.1], [4.6, 1.9, 3.1, 9.7]].slice(0, layers).map(([k, v, x, z], i) => `s+=wxRing(${i % 2 ? 'vec2(p.y,-p.x)' : 'p'}*${n(k)}+vec2(${n(x)},${n(z)}),t*${n(v)},a)${i % 2 ? '.yx*vec2(-1.,1.)' : ''};`).join('') + 'return s;}';

/* o.water 물 자체(잔물결만) · o.base 모래가 밑동부터 쌓이는 땅 높이 · o.leaf 계절 빛깔을 받는 풀과 잎 · o.porous 물을 먹어 짙어지는 정도 · o.pool 물이 고이는지 · o.cling 눈보라가 바람받이에 들러붙는 정도(펄럭이는 천은 0) · o.hold 눈을 붙잡는 정도(천은 비탈에서 털어 낸다) · o.gloss 젖었을 때 번들거리는 정도(옷감은 낮게) · o.snow/o.sand/o.wet 0 이면 그 덮개를 빼고 만든다 */
export function coverPatch(Q, o = {}) {
  const O = { water: false, waves: .5, base: null, leaf: false, porous: 1, pool: true, cling: 1, gloss: 1, hold: 1, snow: 1, sand: 1, wet: 1, ...o }, far = O.water ? 2.6 : 1;
  const pars = `uniform sampler2D wxRoof;uniform vec4 wxAmt,wxNow,wxBox;uniform vec3 wxSnowC,wxSandC,wxLeaf${Q.env ? '' : ',wxTop,wxLow'};
float wxOpen(vec3 P){vec2 q=(P.xz-wxBox.xy)/wxBox.z;float e=max(abs(q.x),abs(q.y));if(wxBox.w<.5||e>.98)return 1.;float g=texture2D(wxRoof,q*.5+.5).r-P.y;return 1.-smoothstep(.30,1.1,g)*mix(1.,.30,smoothstep(3.5,10.,g));}
${ringsGLSL(Q.rings)}
${Q.env ? '' : `vec3 wxSheen(vec3 nv,vec3 V,float r){float f=1.-clamp(dot(nv,V),0.,1.),f2=f*f,y=inverseTransformDirection(reflect(-V,nv),viewMatrix).y;return mix(wxLow,wxTop,clamp(y*1.15+.06,0.,1.))*(.035+.965*f2*f2*f*(1.-r*.6))*(1.-r)*smoothstep(-.35,.10,y);}`}
void wxCover(inout vec3 c,inout float r,inout float mt,inout vec3 nv,vec3 g0,vec3 P,inout vec3 e,vec3 V){
 vec3 G=inverseTransformDirection(g0,viewMatrix);float dist=length(P-cameraPosition);
 ${O.leaf ? 'c*=wxLeaf;' : ''}
 ${O.water ? `if(dist<240.){vec2 q=P.xz,f=livWind.xy*livT,e=vec2(.008,0.);float am=${n(O.waves)}*(.35+livWind.z*.07)*smoothstep(240.,14.,dist);vec2 q2=q.yx*.127-f.yx*.046;float h2=texture2D(livNoise,q2).g;vec2 dd=vec2(texture2D(livNoise,q2+e.yx).g-h2,texture2D(livNoise,q2+e.xy).g-h2)*${Q.env ? '7.' : '11.'};
 ${Q.env ? 'vec2 q1=q*.043-f*.021;float h1=texture2D(livNoise,q1).r;dd+=vec2(texture2D(livNoise,q1+e.xy).r-h1,texture2D(livNoise,q1+e.yx).r-h1)*9.;' : ''}nv=normalize(nv-(viewMatrix*vec4(dd.x,0.,dd.y,0.)).xyz*am);}
 if(wxNow.x>.01&&dist<wxNow.z*${n(far)}){vec2 w=wxRings(P.xz,livT,wxNow.x)*smoothstep(wxNow.z*${n(far)},wxNow.z*.5,dist);nv=normalize(nv+(viewMatrix*vec4(w.x,0.,w.y,0.)).xyz*.34);}r=mix(r,min(1.,r+.10),wxNow.x);${Q.env ? '' : 'e+=wxSheen(nv,V,r);'}` : `
 if(wxAmt.x+wxAmt.y+wxAmt.w<.002)return;                        /* 맑고 마른 날은 아무 무늬도 읽지 않는다 */
 vec4 a=texture2D(livNoise,P.xz*.071+P.y*.043)${Q.taps > 1 ? ',b=texture2D(livNoise,P.xz*.53+P.y*vec2(.31,.17));' : ',b=a.barg;'}
 float open=wxOpen(P),nz=a.r*.58+b.g*.42,up=G.y,k=0.${Q.env ? '' : ',gl=0.'};
 ${O.sand ? `if(wxAmt.w>.002){                                              /* 모래: 평평한 곳과 바람받이, 밑동부터 */
  float s=wxAmt.w,wind=max(-dot(G.xz,livWind.xy),0.),foot=${O.base == null ? '0.' : `exp(-max(P.y-${n(O.base)},0.)*.75)`},lo=mix(1.22,.34,sqrt(s)),q=up*.78+foot*.55+wind*.22+(nz-.5)*.62-(1.-open)*.9;
  k=smoothstep(lo,lo+.20,q)*${O.hold < 1 ? `mix(${n(O.hold)},1.,smoothstep(.75,.95,up))` : '1.'};float flat_=smoothstep(.85,.98,up),rip=sin(dot(P.xz,livWind.xy)*7.5+(a.g-.5)*24.+b.r*4.)*flat_*smoothstep(46.,10.,dist);
  c=mix(c,wxSandC*(.42+.75*dot(c,vec3(.33))+.25*b.r),s*.38*mix(.55,1.,open));c=mix(c,wxSandC*(.84+.30*b.r)*(1.+.10*rip),k);
  r=mix(r,.95,max(k,s*.7));mt*=1.-max(k,s*.6);nv=normalize(mix(nv,g0,k*.8));}` : ''}
 ${O.wet ? `if(wxAmt.y>.002){                                              /* 비: 스며들어 짙어지고, 겉에 얇은 물막이 생긴다 */
  float w=wxAmt.y*mix(.12,1.,open)*(1.-k*.55),film=w*mix(.45,1.,smoothstep(-.35,.75,up)),soak=w*smoothstep(.12,.75,r)*(1.-mt)*${n(O.porous)};
  ${Q.runnel ? `float side=1.-abs(up);if(side>.35&&dist<40.){vec2 tg=normalize(vec2(-G.z,G.x)+1e-4);float v=texture2D(livNoise,vec2(dot(P.xz,tg)*1.35+a.g*.10,P.y*.060+livT*.050*(.4+wxNow.x))).a;film=clamp(film+(smoothstep(.50,.80,v)-.45)*side*w*.34*smoothstep(40.,18.,dist)*step(.01,wxNow.x),0.,1.);}` : ''}
  film*=${n(O.gloss)}*(.80+.40*b.g);c*=mix(1.,.50,soak);r=mix(r,max(.17,r*.30),min(film,1.));nv=normalize(mix(nv,g0,min(film,1.)*.45*smoothstep(.6,.95,up)));
  ${O.pool ? `float p=wxAmt.z*open*smoothstep(.965,.996,up);p=smoothstep(.0,.10,p*.72-(a.r*.74+b.r*.26))*step(.001,p);
  if(p>.002){float f=smoothstep(wxNow.z,wxNow.z*.3,dist)*p;vec2 w2=f>.01?wxRings(P.xz,livT,wxNow.x)*f:vec2(0.);c*=mix(1.,.56,p);r=mix(r,.035,p);mt*=1.-p;nv=normalize(mix(nv,(viewMatrix*vec4(w2.x*.42,1.,w2.y*.42,0.)).xyz,p));${Q.env ? '' : 'gl=max(gl,p);'}}` : ''}${Q.env ? '' : 'gl=max(gl,film*.85);'}}` : ''}
 ${O.snow ? `if(wxAmt.x>.002){                                              /* 눈: 평평한 곳부터 얼룩지고, 깊어질수록 비탈까지 덮는다 */
  float s=wxAmt.x,lo=mix(1.38,.30,pow(s,.66)),q=up+(nz-.5)*mix(.62,.34,s)-(1.-open)*.95;float t=smoothstep(lo,lo+mix(.10,.20,s),q);
  ${Q.taps > 1 && O.cling ? `float face=-dot(G.xz,livWind.xy);if(face>.35&&wxNow.w>.01){float v=textureLod(livNoise,vec2(dot(P.xz,normalize(vec2(-G.z,G.x)+1e-4))*.21,P.y*.19),1.).r*.6+nz*.4;t=max(t,smoothstep(.60,1.12,face+(v-.5)*1.5)*wxNow.w*smoothstep(.2,.8,s)*${n(.8 * O.cling)}*open*open);}` : ''}      /* 눈보라가 바람받이 벽에 들러붙는다 */
  ${O.hold < 1 ? `t*=mix(${n(O.hold)},1.,smoothstep(.72,.92,up));` : ''}
  float edge=t*(1.-t)*4.*wxNow.y;vec3 sn=wxSnowC*(.93+.10*b.b);
  ${Q.relief ? `{float h=t*.030*smoothstep(30.,8.,dist);vec3 x=dFdx(-vViewPosition),y=dFdy(-vViewPosition),A=cross(y,nv),B=cross(nv,x);float d=dot(x,A);vec3 l=abs(d)*nv-sign(d)*(clamp(dFdx(h),-.02,.02)*A+clamp(dFdy(h),-.02,.02)*B);float m=dot(l,l);if(m>1e-20)nv=l*inversesqrt(m);}` : ''}
  c=mix(c*mix(1.,.62,edge),sn*mix(1.,.90,wxNow.y),t);r=mix(mix(r,.16,edge*.8),mix(.82,.42,wxNow.y),t);mt*=1.-t;nv=normalize(mix(nv,g0,t*.72));${Q.env ? '' : 'gl*=1.-t;'}}` : ''}${Q.env ? '' : 'if(gl>.01)e+=wxSheen(nv,V,r)*gl;'}`}
}`;
  const key = 'cover' + JSON.stringify(O) + [Q.taps, Q.rings, Q.relief, Q.runnel].join('');
  return { key, pars, water: O.water, run: `#if defined(STANDARD)
wxCover(diffuseColor.rgb,roughnessFactor,metalnessFactor,normal,nonPerturbedNormal,wxP,totalEmissiveRadiance,normalize(vViewPosition));
#else
{float wr=.9,wm=0.;wxCover(diffuseColor.rgb,wr,wm,normal,nonPerturbedNormal,wxP,totalEmissiveRadiance,normalize(vViewPosition));}
#endif` };
}
// 눈이 쌓인 만큼 땅을 들어 올린다(발이 눈에 묻혀 보인다). 이음매가 벌어지지 않게 매끈한 땅에만 쓴다
export const liftPatch = m => ({ key: 'lift' + m, pars: 'uniform vec4 wxAmt;', after: `{vec3 wn=normalize(mat3(modelMatrix)*normal);transformed+=(transpose(mat3(modelMatrix))*vec3(0.,${n(m)}*wxAmt.x*smoothstep(.55,.95,wn.y),0.))/max(dot(modelMatrix[1].xyz,modelMatrix[1].xyz),1e-6);}` });
