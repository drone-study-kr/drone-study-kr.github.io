/* 환경 반응형 풍화: 습기 · 빗물 자국 · 이끼 · 모래 퇴적 · 수면 옆 염분. 표와 WebGL2 셰이더. WebGPU 판은 weather-tsl.js
     um.climate('coast', { water: 0.2, wind: [1, 0] });          // 장면의 기후. 언제 불러도 곧바로 바뀐다(셰이더를 다시 만들지 않는다)
     um.material('wood', { weather: true });                     // 이 재질은 기후를 탄다. 물질마다 타는 정도는 REACT 표
   climate 를 먼저 부르면 그 뒤에 만드는 재질은 모두 기후를 탄다(weather: false 로 뺀다) */
import { num } from './glsl.js';

/* damp 땅에서 올라오는 습기 · rain 빗물 자국 · moss 이끼 · sand 모래 퇴적 · salt 염분 (모두 0~1)
   ground 땅 높이 · rise 습기가 오르는 높이 · sandH 모래가 쌓이는 높이 · water 수면 높이 · splash 물보라가 닿는 높이 (m, 장면 단위 × unit)
   wind [x, z] 바람이 불어 가는 쪽 · sun [x, z] 해가 있는 쪽(이끼는 그 반대편에 많다) */
export const CLIMATE_BASE = { damp: 0, rain: 0, moss: 0, sand: 0, salt: 0, ground: 0, rise: 1.1, sandH: .9, water: -1000, splash: 1.6, wind: [1, 0], sun: [-.6, .8] };
export const CLIMATES = {
  none: {},
  temperate: { damp: .60, rain: .65, moss: .55, sand: .04 },
  monsoon: { damp: .95, rain: 1, moss: .95, rise: 1.5 },
  coast: { damp: .55, rain: .55, moss: .35, sand: .30, salt: 1 },
  desert: { damp: 0, rain: .12, moss: 0, sand: 1, sandH: 1.3 },
  plain: { damp: .22, rain: .45, moss: .10, sand: .62, sandH: .9 },
};
/* 물질마다 환경을 타는 정도. 재질에 weather: { moss: .3 } 처럼 적으면 그 값만 바뀐다 */
export const REACT = {
  stone: { damp: 1, rain: 1, moss: 1, sand: 1, salt: .30 },
  soil: { damp: 1, rain: 0, moss: .55, sand: .8, salt: 0 },
  sand: { damp: 1, rain: 0, moss: .1, sand: .3, salt: 0 },
  wood: { damp: .8, rain: .8, moss: .55, sand: .8, salt: 1 },
  metal: { damp: .45, rain: .7, moss: .08, sand: .7, salt: .55 },
  cloth: { damp: .5, rain: .5, moss: .05, sand: .5, salt: .4 },
  skin: { damp: 0, rain: 0, moss: 0, sand: 0, salt: 0 },
  water: { damp: 0, rain: 0, moss: 0, sand: 0, salt: 0 },
};
/* 재질의 weather 값을 풀어 { damp, rain, moss, sand, salt } 로. 기후를 타지 않으면 null */
export function react(w, kind, on) {
  if (w === false || w == null && !on) return null;
  const r = { ...REACT[kind], ...(typeof w === 'object' && w ? w : {}) };
  return ['damp', 'rain', 'moss', 'sand', 'salt'].some(k => r[k] > 0) ? r : null;
}
export function climateOf(name, o) {
  const b = typeof name === 'string' ? CLIMATES[name] : name; if (!b) throw new Error('usan-materials: 없는 기후 ' + name);
  const c = { ...CLIMATE_BASE, ...b, ...o }, u = v => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
  return { ...c, wind: u(c.wind), sun: u(c.sun) };
}
/* 셰이더로 보내는 네 묶음(WebGL 과 WebGPU 가 같다) */
export const packClimate = c => [[c.damp, c.rain, c.moss, c.salt], [c.water, c.splash, c.sand, c.sandH], [...c.wind, ...c.sun], [c.ground, c.rise, 0, 0]];

export const DRIPS = 12;      // 창턱 아래로 흐르는 자국의 가장 많은 수
export const WEATHER_PARS = 'uniform vec4 umCa,umCb,umCc,umCd;';

/* um 을 고치는 GLSL. o: tier 등급 값, sand 모래 그림이 몇 번째 층인지(없으면 -1)·읽는 법, drips 창턱 수, terrain 땅인지, object 모형을 따라다니는지, localY 모형 자리로 물높이를 셈할지 */
export function weatherGLSL(w, o) {
  const lo = o.tier.taps < 3, has = k => w[k] > 0;
  return `{vec3 W=vUmG,Nw=${o.object ? 'inverseTransformDirection(normalize(vNormal),viewMatrix)' : 'normalize(vUmD)'};float gY=W.y-${w.ground != null ? num(w.ground) : 'umCd.x'},up=Nw.y,wl=1.-abs(up),sky=max(0.,up),big=umN1.r,mid=umN2.r,fin=umN2.g,wet=0.,run=0.;
 vec2 hn=Nw.xz/max(.3,length(Nw.xz));float crev=clamp((1.-um.ao)*1.1+(.5-um.h)*.8,0.,1.);
 float sea=${o.localY ? 'vUmP.y' : 'W.y'}-${w.water != null ? num(w.water) : 'umCb.x'};
 ${has('damp') ? `/* 습기: 벽은 모세관처럼 아래에서 올라오고, 땅은 낮고 우묵한 곳부터 젖는다 */
 {float D=umCa.x*${num(w.damp)};
  ${o.terrain ? `float low=1.-smoothstep(.30,.62,big*.62+mid*.38);wet=clamp(D*1.35*low*smoothstep(.80,.97,up),0.,1.);wet=max(wet,(1.-smoothstep(0.,umCb.y*.7,sea+(fin-.5)*.5))*min(1.,D*3.));float pool=smoothstep(.34,.66,wet-um.h*.62)*smoothstep(.95,.992,up);
  um.c*=mix(vec3(1.),vec3(.46,.44,.42),wet);um.r=mix(um.r,mix(.52,.055,pool),wet);um.g*=1.-.90*pool;um.ao=mix(um.ao,1.,pool*.7);`
      : `float R=max(.001,umCd.y*D*(.45+1.1*big)),y=gY+(fin-.5)*R*.55+(mid-.5)*R*.45;wet=(1.-smoothstep(R*.45,R,y))*min(1.,D*2.2);
  float tide=smoothstep(R*.70,R*.98,y)*(1.-smoothstep(R*1.02,R*1.30,y))*min(1.,D*1.6);
  um.c*=mix(vec3(1.),vec3(.47,.45,.43),wet*.95);um.r=mix(um.r,max(.34,um.r*.58),wet*.85);um.c=mix(um.c,vec3(dot(um.c,vec3(.3,.6,.1)))*1.35+.06,tide*.55*smoothstep(.30,.62,fin*.6+um.h*.4));`}}` : ''}
 ${has('rain') ? `/* 빗물 자국: 벽을 타고 흘러 세로로 길고, 창턱 끝에서 짙게 시작한다 */
 {float K=umCa.y*${num(w.rain)},k=smoothstep(.40,.60,abs(hn.x));
  ${lo ? 'vec4 s=texture2D(umN,vec2(k>.5?W.z:W.x,W.y*.055)*.62);' : 'vec4 s=mix(texture2D(umN,vec2(W.x,W.y*.055)*.62),texture2D(umN,vec2(W.z,W.y*.055)*.62),k);'}
  run=smoothstep(.50,.76,s.b*.66+s.g*.34+(mid-.5)*.30)*wl;
  ${o.drips ? `for(int i=0;i<${o.drips};i++){vec4 d=umDr[i];vec2 v=vec2(abs(vUmL.x-d.x),d.y-vUmL.y);if(v.y<0.||v.y>d.w||v.x>d.z+.35)continue;float end=exp(-pow((v.x-d.z)/(.07+v.y*.045),2.))*1.35,in_=(1.-smoothstep(d.z-.05,d.z+.10,v.x))*.62;run=max(run,(end+in_)*(1.-smoothstep(d.w*.30,d.w,v.y))*smoothstep(.12,.55,s.b*.5+s.r*.5)*wl);}` : ''}
  um.c*=1.-K*run*vec3(.50,.54,.60);um.r=min(1.,um.r+.05*run*K);
  float pale=smoothstep(.64,.80,s.r*.7+s.g*.3)*wl*K*(1.-um.m);um.c=mix(um.c,um.c*1.30+vec3(.022,.021,.019),pale*.38);run*=K;}` : ''}
 ${has('moss') ? `/* 이끼: 그늘진 쪽, 젖은 곳, 윗면, 틈에서 자란다. 두께가 있어 가장자리가 도톰하다 */
 {float M=umCa.z*${num(w.moss)},sh=.5-.5*dot(hn,umCc.zw),foot=${o.terrain ? '0.' : 'exp(-max(0.,gY)*.55)'},e=sh*wl*.26+wet*(.10+.28*mid)+foot*.14+sky*.20+crev*.52+run*.12+(big-.5)*.46+(fin-.5)*.40+(mid-.5)*.30;
  float m=smoothstep(.60,.90,e+M*.30)*min(1.,M*2.2);float tone=clamp(mid*.7+fin*.6-.25,0.,1.);
  float li=smoothstep(.62,.70,umN2.b*.72+fin*.28)*(1.-m)*min(1.,M*1.2)*(1.-wet);um.c=mix(um.c,mix(vec3(.30,.285,.215),vec3(.33,.235,.085),step(.55,big)),li*.42);
  um.c=mix(um.c,mix(vec3(.030,.040,.016),vec3(.112,.118,.046),tone)*(.50+1.0*um.h),m*(.70+.22*fin));um.r=mix(um.r,.97,m);um.m*=1.-m;um.g*=1.-.55*m;um.ao=mix(um.ao,min(1.,um.ao+.15),m);
  ${lo ? '' : 'float th=m*(.004+.005*fin),px=length(dFdx(W))+length(dFdy(W));um.g+=clamp(vec2(dFdx(th),dFdy(th)),-.22*px,.22*px);'}}` : ''}
 ${has('sand') ? `/* 모래: 바람을 맞는 벽의 발치에 높이 쌓이고, 윗면과 줄눈에 앉는다 */
 {float S=umCb.z*${num(w.sand)},ww=clamp(-dot(hn,umCc.xy),0.,1.);
  ${o.terrain ? `float sn=S*smoothstep(.36,.60,big*.55+mid*.45+(up-.94)*3.+(.5-um.h)*.22)*(1.-wet*.8);`
      : `float H=max(.001,umCb.w*S*(.26+1.0*ww)*(.40+1.2*big)),y=gY+(fin-.5)*H*.50+(um.h-.5)*H*.35;float sn=1.-smoothstep(H*.52,H,y);
  sn=max(sn,smoothstep(.60,.96,up+(fin-.5)*.34+(mid-.5)*.34+crev*.22)*min(1.,S*1.25));sn=max(sn,crev*crev*(1.-smoothstep(H*.8,H*2.8,gY))*.85);
  float film=(1.-smoothstep(H*.6,H*3.2,gY))*S*.34*(.5+mid);um.c=mix(um.c,umDust*(.75+.5*um.h),film*(1.-wet*.7));um.m*=1.-film;sn*=min(1.,S*2.)*(1.-wet*.55);`}
  if(sn>.01){vec3 sc=umDust*(.80+.42*mid);float sr=.94;vec2 sg=vec2(0.);
   ${o.sand ? `{Um t;t.c=vec3(0.);t.h=t.r=t.ao=t.m=0.;t.g=vec2(0.);vec3 Gx=dFdx(W),Gy=dFdy(W);if(up>.5)${o.sand('W.xz', 'Gx.xz', 'Gy.xz')}else if(abs(Nw.x)>abs(Nw.z))${o.sand('W.zy', 'Gx.zy', 'Gy.zy')}else ${o.sand('W.xy', 'Gx.xy', 'Gy.xy')}sc=t.c/vec3(.531,.380,.2092)*umDust*(.86+.30*mid);sr=t.r;sg=t.g;}` : ''}
   float ph=dot(W.xz,umCc.xy)*34.+(mid-.5)*10.+(big-.5)*34.,fw=fwidth(ph),th=.0045*sin(ph)*smoothstep(.72,.95,up)*clamp(1.6-fw,0.,1.);
   um.c=mix(um.c,sc*(1.+.10*sin(ph)*smoothstep(.72,.95,up)*clamp(1.6-fw,0.,1.)),sn);um.r=mix(um.r,sr,sn);um.m*=1.-sn;um.ao=mix(um.ao,1.,sn*.6);um.g=mix(um.g,sg+vec2(dFdx(th),dFdy(th)),sn*.92);${lo ? '' : 'float hp=sn*.014,px=length(dFdx(W))+length(dFdy(W));um.g+=clamp(vec2(dFdx(hp),dFdy(hp)),-.20*px,.20*px);'}}}` : ''}
 ${has('salt') ? `/* 염분: 물에 잠기는 곳은 검게 젖고 물때가 끼며, 물보라가 마르는 띠에는 소금이 결을 따라 허옇게 앉고 나무가 바랜다 */
 {float K=umCa.w*${num(w.salt)},hh=sea+(fin-.5)*.34+(big-.5)*umCb.y*.45;if(K>0.&&hh<umCb.y*1.6){
  float sub=(1.-smoothstep(-.06,.20,sea+(fin-.5)*.16))*min(1.,K*1.5),band=smoothstep(.02,.34,sea+(fin-.5)*.16)*(1.-smoothstep(umCb.y*.40,umCb.y*1.15,hh))*K;
  float l=dot(um.c,vec3(.3,.6,.1));um.c=mix(um.c,vec3(l*1.55+.045)*vec3(1.,.985,.94),band*.72*(1.-um.m));
  float cr=band*smoothstep(.46,.74,um.h*.34+fin*.34+mid*.22+crev*.28+(1.-smoothstep(.1,umCb.y*.8,sea))*.10);um.c=mix(um.c,vec3(.62,.61,.575)*(.72+.45*um.h),cr*.88);um.r=mix(um.r,.93,cr);um.g*=1.-.35*cr;
  float ru=band*um.m;um.c=mix(um.c,vec3(.150,.058,.024)*(.6+.8*mid),ru*.85);um.r=mix(um.r,.9,ru);um.m*=1.-ru*.9;
  um.c*=mix(1.,.34,sub);um.r=mix(um.r,.20,sub*.85);um.c=mix(um.c,mix(vec3(.018,.026,.010),vec3(.050,.056,.020),mid),sub*smoothstep(.30,.62,fin*.5+um.h*.3+mid*.3)*.72);}}` : ''}
 }`;
}
