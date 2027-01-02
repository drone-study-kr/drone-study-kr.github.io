// 바람에 흔들리는 것. 천을 물리로 풀지 않고 정점 셰이더의 식으로 바로 세운다: CPU 는 매 장 숫자 몇 개만 올린다.
// 세기와 방향은 living/wind.js 의 바람(livWind·livGust)을 그대로 읽는다. 위상 wxRun 은 바람이 지나간 길이(m)라서 센 바람일수록 빨리 펄럭이고, 바람을 바꿔도 튀지 않는다
const n = v => { const s = String(+(+v).toFixed(5)); return /[.e]/.test(s) ? s : s + '.'; };
const HEAD = `uniform float wxRun;uniform vec4 wxAmt;
void wxSway(inout vec3 p,inout vec3 nn){mat4 M=modelMatrix;
#ifdef USE_INSTANCING
M=modelMatrix*instanceMatrix;
#endif
float S=length(M[1].xyz),I=1./(S*S);vec3 O=M[3].xyz,D=vec3(livWind.x,0.,livWind.y),E=vec3(-livWind.y,0.,livWind.x);float g=livGust(dot(O.xz,livWind.xy),livT),sd=O.x*1.7+O.z*2.3;`, TAIL = '}';

export const SWAYS = {
  /* 깃발. 깃대가 모형의 y 축이고 천은 x 0~len 으로 나간 평면. 바람이 부는 쪽으로 스스로 돌아가고, 약하면 깃대로 처진다 */
  flag: ({ len = 2, soft = 1, waves }) => `float L=${n(len)}*S,l=p.x*S,u=clamp(l/L,0.,1.),y=p.y*S;vec3 R=(M*vec4(0.,p.y,0.,1.)).xyz;
 float wetK=1.+wxAmt.y*.9+wxAmt.x*.6,tn=17.*wetK/(g*g+.5),co=inversesqrt(1.+tn*tn),si=tn*co,k=${n(6.2832 / .66)}/L,a=L*(.030+.105*smoothstep(1.,8.,g)/wetK)*${n(soft)},e=smoothstep(0.,.45,u),ph=l*k-wxRun*k*.52+y*.55+sd;
 float h=sin(ph)${waves > 1 ? '+.42*sin(ph*1.83+y*1.4+1.)' : ''},dh=k*(cos(ph)${waves > 1 ? '+.77*cos(ph*1.83+y*1.4+1.)' : ''}),f=(1.-co)*.05*L,fk=14./L;
 float off=a*e*h+f*e*sin(l*fk+sd),dl=a*e*dh+f*e*fk*cos(l*fk+sd),dy=a*e*.55*cos(ph);
 vec3 W=R+D*(l*co)+vec3(0.,-l*si+a*.22*e*cos(ph*.7),0.)+E*off,tl=D*co-vec3(0.,si,0.)+E*dl,ty=vec3(0.,1.,0.)+E*dy;
 p=transpose(mat3(M))*(W-O)*I;nn=normalize(transpose(mat3(M))*cross(tl,ty));`,
  /* 망토. 위쪽(uv.y=1)이 어깨에 붙고 아래로 늘어진다. 등은 모형의 -z 쪽. 바람이 등으로 불면 몸에 감기고 몸을 뚫지 않는다 */
  cloak: ({ len = 1.1, soft = 1, waves }) => `float u=1.-uv.y,l=u*${n(len)}*S;vec3 B=-normalize(M[2].xyz),X=normalize(M[0].xyz);float into=dot(D,B);vec3 Q=normalize(D+B*max(0.,.18-into));
 float wetK=1.+wxAmt.y*.8+wxAmt.x*.5,tn=min(2.4,g*g/(64.*wetK))*mix(.35,1.,smoothstep(-.6,.5,into)),co=inversesqrt(1.+tn*tn),si=tn*co,k=${n(6.2832 / .78)}/(${n(len)}*S),a=${n(len)}*S*(.012+.062*smoothstep(1.,9.,g)/wetK)*${n(soft)}*u,ph=l*k-wxRun*k*.50+(uv.x-.5)*2.6+sd;
 float h=sin(ph)${waves > 1 ? '+.45*sin(ph*1.71+uv.x*5.+2.)' : ''},dh=k*(cos(ph)${waves > 1 ? '+.77*cos(ph*1.71+uv.x*5.+2.)' : ''});vec3 N=normalize(B*co+vec3(0.,si,0.)+Q*.001);
 vec3 mv=Q*(si*l)+vec3(0.,(1.-co)*l,0.)+N*(a*h)+X*(a*.5*sin(ph*.6+1.3));p+=transpose(mat3(M))*mv*I;
 vec3 wn=normalize(mat3(M)*nn),T=normalize(Q*si-vec3(0.,co,0.));float side=dot(wn,B)<0.?-1.:1.;wn=normalize(wn*co+vec3(0.,si*side,0.)-T*(a*dh*side*.8));nn=normalize(transpose(mat3(M))*wn);`,
  /* 돛. 무게 w(가장자리 0, 가운데 1)만큼 dir 쪽으로 배가 부르고 떨린다. depth 는 모형 단위. attr 을 주면 그 정점 속성을 무게로 쓴다 */
  sail: ({ dir = [0, 0, 1], depth = .05, rate = 1, weight = 'sin(3.14159*uv.x)*sin(3.14159*clamp(uv.y,0.,1.))', freq = 6, attr = '' }) => `float w=${attr || weight};vec3 d=vec3(${dir.map(n).join()});float b=clamp(g/9.,0.,1.6),ph=dot(p,vec3(${n(freq)},${n(freq * .8)},${n(freq * .9)}))-wxRun*${n(.55 * rate)}+sd;
 p+=d*w*${n(depth)}*((b-.55)*.9+(.10+.16*b)*sin(ph)+.07*b*sin(ph*2.3+1.));`,
  /* 풀·나뭇가지. axis 를 따라 from~to 에서 휘고, 길이가 늘어나지 않는다. 눈이 쌓이면 눌리고 젖으면 무거워진다 */
  grass: ({ from = 0, to = 1, bend = 1, flutter = .12, press = .55 }) => `float w=clamp((p.y-${n(from)})/${n(to - from)},0.,1.),h=(p.y-${n(from)})*S,th=w*${n(bend)}*(min(1.15,g*.085)+wxAmt.x*${n(press)}+sin(wxRun*1.9+sd*3.+w*2.)*${n(flutter)}*min(1.,g*.16));
 vec3 mv=D*(sin(th)*h)+vec3(0.,(cos(th)-1.)*h,0.)+E*(sin(wxRun*1.31+sd*5.)*${n(flutter * .5)}*w*w*h*min(1.,g*.14));p+=transpose(mat3(M))*mv*I*step(0.,h);`,
};
export function swayPatch(kind, o = {}, waves = 2) {
  const f = SWAYS[kind]; if (!f) throw new Error('weather: 없는 흔들림 ' + kind);
  return { key: 'sway-' + kind + JSON.stringify(o) + waves, pars: (o.attr ? `attribute float ${o.attr};` : '') + HEAD + f({ ...o, waves }) + TAIL, wind: true, sway: true };
}

/* 연기. 태어난 때부터 지금까지 분 바람의 길이(livRun)만큼 눕는다. 한 줄기에 그리기 한 번 */
export const SMOKE_VERT = `uniform float wxRun;uniform vec4 wxSmoke,wxPuff;attribute vec4 seed;varying vec2 sQ;varying vec3 sA;
void main(){float life=wxPuff.x*(.75+.5*seed.y),q=livT/life+seed.x,c=floor(q),u=q-c,age=u*life;vec2 j=fract(sin(vec2(c*12.9+seed.z*78.2,c*39.3+seed.w*11.1))*43758.5)-.5;
 vec3 o=wxSmoke.xyz+vec3(j.x,0.,j.y)*wxSmoke.w;float e=age-(1.-exp(-age*1.4))/1.4,run=livRun(dot(o.xz,livWind.xy),livT-age,livT)*(e/max(age,.01))*.72;
 vec3 p=o+vec3(livWind.x*run,wxPuff.y*life*.42*(1.-exp(-u*2.4)),livWind.y*run)+vec3(sin(age*1.1+seed.z*20.),.25*sin(age*.9+seed.w*9.),cos(age*.9+seed.w*20.))*.22*u*wxPuff.z;
 float s=wxSmoke.w*.7+wxPuff.z*pow(u,.7)*(.7+.6*seed.z),a=seed.w*6.28+age*.25*(seed.z-.5);sQ=position.xy*2.;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));sA=vec3(smoothstep(0.,.10,u)*(1.-u)*(1.-u)*wxPuff.w,seed.w,u);vec4 v=viewMatrix*vec4(p,1.);v.xy+=r*position.xy*s;gl_Position=projectionMatrix*v;}`;
export const SMOKE_FRAG = `uniform sampler2D livNoise;uniform vec3 wxSmokeC;varying vec2 sQ;varying vec3 sA;
void main(){float r=dot(sQ,sQ);if(r>1.)discard;float k=texture2D(livNoise,sQ*.23+sA.y*5.).r;float a=sA.x*smoothstep(1.,.05,r+(k-.5)*1.1);if(a<.004)discard;gl_FragColor=vec4(wxSmokeC*(.72+.5*k),a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
