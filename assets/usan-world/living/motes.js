// 바람에 실린 것 한 묶음: 땅을 기는 먼지 안개 · 모래 줄기 · 불티. 세 가지를 그리기 한 번으로 끝낸다.
// 자리는 정점 셰이더가 시각으로 바로 구한다(wind.js 의 carry 와 같은 식). 매 장 버퍼를 올리지 않는다
import { KINDS, WIND_GLSL } from './wind.js';
export const MAX_FIRES = 8;
const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;
// 앞에서부터 몇 개만 그려도 세 가지가 고르게 남도록 섞어 둔다. share = { haze, sand, ember } 의 비
export function seeds(n, share, seed = 17) {
  const R = rnd(seed), a = new Float32Array(n * 4), k = new Float32Array(n), names = ['haze', 'sand', 'ember'], tot = names.reduce((s, x) => s + (share[x] || 0), 0) || 1, got = [0, 0, 0];
  for (let i = 0; i < n; i++) { let best = 0, gap = -9; names.forEach((x, j) => { const g = (share[x] || 0) / tot * (i + 1) - got[j]; if (share[x] && g > gap) { gap = g; best = j; } }); got[best]++; k[i] = best; for (let j = 0; j < 4; j++) a[i * 4 + j] = R(); }
  return { seed: a, kind: k, count: { haze: got[0], sand: got[1], ember: got[2] } };
}
export function quads(T, n, share) {
  const s = seeds(n, share), g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('seed', new T.InstancedBufferAttribute(s.seed, 4)); g.setAttribute('kind', new T.InstancedBufferAttribute(s.kind, 1)); g.instanceCount = n; return { geometry: g, count: s.count };
}
const f = v => { const s = String(+v); return /[.e]/.test(s) ? s : s + '.'; }, E = KINDS.ember;
export const MOTE_VERT = `${WIND_GLSL}
attribute vec4 seed;attribute float kind;uniform sampler2D livGroundMap;uniform vec4 livBox,livGroundBox,livFire[${MAX_FIRES}];uniform vec3 livLook,livSun;uniform float livFires,livPx;varying vec2 mQ;varying vec4 mA;varying vec2 mB;
float hh(float n){return fract(sin(n*12.9898+4.1)*43758.5453);}
float ground(vec2 p){return texture2D(livGroundMap,clamp((p-livGroundBox.xy)/livGroundBox.z*.5+.5,.004,.996)).r;}
void main(){mQ=position.xy;vec3 p,v=vec3(0.);float size,len=0.,a=0.,heat=0.;
 if(kind<1.5){float B=livBox.x;bool sand=kind>.5;vec2 o=seed.xy*B;float q=dot(o,livWind.xy),c=sand?${f(KINDS.sand.couple)}:${f(KINDS.haze.couple)};
  vec2 m=o+livWind.xy*livRun(q,0.,livT)*c*(.75+.5*seed.z)+vec2(-livWind.y,livWind.x)*sin(livT*(.5+seed.w)+seed.z*40.)*(sand?.16:.5);
  vec2 r=mod(m-livLook.xz+B*.5,B)-B*.5;p.xz=livLook.xz+r;float g=livGust(dot(p.xz,livWind.xy),livT)/max(livWind.z,.01),act=.22+.78*smoothstep(.85,1.35,g),edge=smoothstep(.5,.36,max(abs(r.x),abs(r.y))/B);
  if(sand){float hop=abs(sin(livT*(3.+4.*seed.w)+seed.z*50.));p.y=ground(p.xz)+.03+hop*.55*seed.w*seed.w;size=.016+.016*seed.w;len=.22+.70*g*seed.z;v=vec3(livWind.x,.10,livWind.y);a=act*edge*.95;}
  else{float h=seed.w*seed.w*1.5;size=1.5+3.6*seed.z;p.y=ground(p.xz)+h+size*.17;len=size*.9;v=vec3(livWind.x,0.,livWind.y);a=(.06+.34*act)*edge;}
 }else{float n=floor(seed.z*livFires);vec4 F=livFire[int(n)];float L=2.6+3.4*seed.w,u=livT/L+seed.x,c=floor(u),age=(u-c)*L,t0=livT-age,s1=hh(c+seed.y*97.),s2=hh(c*1.7+seed.x*61.),s3=hh(c*2.3+seed.w*31.);
  vec2 o=F.xz+vec2(cos(s1*6.283),sin(s1*6.283))*sqrt(s2)*F.w;float q=dot(o,livWind.xy),e=(1.-exp(-${f(E.drag)}*age))/${f(E.drag)};
  float w=(livRun(q,t0,livT)-livGust(q,t0)*e)*${f(E.couple)},up=${f(E.rise * E.cool)}*(1.-exp(-age/${f(E.cool)}))-${f(E.fall)}*age+(1.2+2.2*s3)*e;
  vec2 curl=vec2(sin(age*(2.1+3.*s2)+s1*20.),cos(age*(1.7+2.6*s3)+s2*20.))*.16*age;p=vec3(o.x+livWind.x*w+curl.x,F.y+up,o.y+livWind.y*w+curl.y);float gy=ground(p.xz)+.02;
  float gs=livGust(q,livT)*${f(E.couple)};v=vec3(livWind.x*gs,${f(E.rise)}*exp(-age/${f(E.cool)})-${f(E.fall)},livWind.y*gs);if(p.y<gy){p.y=gy;v=vec3(1.,0.,0.)*.01;}
  heat=exp(-age*(.42+.5*s3));size=.011+.017*s2*s2;len=size*.5+length(v)*.022;a=livFires<.5?0.:smoothstep(0.,.12,age)*smoothstep(L,L*.72,age)*(.72+.28*sin(livT*(9.+17.*s1)+s2*50.));}
 vec4 c=viewMatrix*vec4(p,1.);float d=max(-c.z,.05),px=d/livPx,k=1.;if(size<px*1.25){k=max(size/(px*1.25),.16);size=px*1.25;}
 vec2 dir=(viewMatrix*vec4(v,0.)).xy;float l=length(dir);dir=l>1e-4?dir/l:vec2(1.,0.);
 if(kind<.5)c.xy+=vec2(position.x*(size+len),position.y*size*.62);else c.xy+=dir*position.x*(size+len*min(1.,l/max(length(v),1e-3)))+vec2(-dir.y,dir.x)*position.y*size;
 float near=kind<.5?smoothstep(5.,13.,d):smoothstep(.25,.9,d);mA=vec4(a*k*near,heat,kind,seed.w);mB=vec2(pow(max(dot(normalize(p-cameraPosition),livSun),0.),3.),kind<.5?position.y*size*.62+p.y-ground(p.xz):1.);
 gl_Position=a*near<.002?vec4(0.,0.,-2.,1.):projectionMatrix*c;}`;
export const MOTE_FRAG = `uniform sampler2D livNoise;uniform vec3 livDustC,livDustL;uniform float livMoteOn;varying vec2 mQ;varying vec4 mA;varying vec2 mB;
void main(){float r=length(mQ)*2.;if(r>1.)discard;vec3 c;float a=mA.x*livMoteOn;
 if(mA.z<.5){float n=texture2D(livNoise,mQ*.42+mA.w*7.3).r;a*=smoothstep(1.,.15,r+(n-.5)*.9)*smoothstep(-.02,.5,mB.y);c=mix(livDustC,livDustL,mB.x*.7+.3);gl_FragColor=vec4(c,a);}
 else if(mA.z<1.5){a*=1.-r*r;c=mix(livDustL*.72,livDustL*1.55,mB.x);gl_FragColor=vec4(c,a);}
 else{float core=smoothstep(1.,.0,r);c=mix(vec3(.9,.085,.008),vec3(1.,.36,.065),mA.y)*(.7+2.6*mA.y);gl_FragColor=vec4(c*core*a,0.);}
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 if(mA.z<1.5)gl_FragColor.rgb*=gl_FragColor.a;else gl_FragColor.a=0.;}`;
