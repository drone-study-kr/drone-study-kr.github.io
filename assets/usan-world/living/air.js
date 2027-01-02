// 3단 대기 원근. 근경(땅 먼지) · 중경(해무·골안개) · 원경(하늘빛 공기)을 층마다 거리·높이·색을 따로 두고 먼 쪽부터 겹친다.
// 후처리 화면을 쓰지 않는다: 재질의 안개 자리에서 셈하므로 휴대폰에서도 그리는 횟수가 늘지 않는다
import { mix } from './util.js';
/* range  [근경 시작, 근·중 경계, 중·원 경계, 원경 끝] m
   amount [근, 중, 원] 그 층을 끝까지 지났을 때 땅 높이에서 덮이는 몫(0~1)
   height [근, 중, 원] 공기가 1/e 로 옅어지는 높이 m
   color  [근, 중, 원] 선형 RGB(톤 매핑 전. 하늘의 지평선 색과 같은 단위) · glow 해 쪽의 산란색 · base 공기가 깔리는 높이 · drift 중경 무늬가 흩어지는 정도(0~1) */
export const AIR = { range: [4, 34, 130, 420], amount: [.10, .38, .62], height: [5, 11, 70], color: [[.62, .40, .24], [.74, .50, .33], [.70, .55, .48]], glow: [.55, .26, .08], base: 0, drift: .55 };
// three 의 안개 색 하나만 있을 때의 기본값: 가까이는 따뜻하게, 멀리는 하늘 쪽으로
export function airFrom(fog, sky = [.50, .52, .60]) { if (!fog) return {}; const c = [fog.color.r, fog.color.g, fog.color.b]; return { color: [c.map(v => v * 1.02), c, c.map((v, i) => mix(v, sky[i], .45))] }; }
// 덮이는 몫 → 길이당 세기
export const density = a => a.amount.map((v, i) => -Math.log(1 - Math.min(.97, v)) / (a.range[i + 1] - a.range[i]));
// 확인용 셈: 셰이더와 같은 식. 눈 높이 ya, 물체 높이 yb, 거리 d 일 때 층마다 덮이는 몫
export function veil(a, d, ya, yb) { const D = density(a), h = (p, q, H) => { p = Math.max(0, p) / H; q = Math.max(0, q) / H; return Math.abs(q - p) < 1e-3 ? Math.exp(-p) : (Math.exp(-p) - Math.exp(-q)) / (q - p); }; return D.map((k, i) => 1 - Math.exp(-k * Math.max(0, Math.min(d, a.range[i + 1]) - a.range[i]) * h(ya - a.base, yb - a.base, a.height[i]))); }

export const AIR_GLSL = (layers, drift) => `uniform vec4 livAirR,livAirH,livAirD;uniform vec3 livAir0,livAir1,livAir2,livGlow;uniform vec2 livFlow;uniform float livAirOn;
float livMean(float a,float b,float H){a=max(a,0.)/H;b=max(b,0.)/H;float d=b-a;return abs(d)<1e-3?exp(-a):(exp(-a)-exp(-b))/d;}
vec3 livAir(vec3 c,vec3 W){vec3 V=W-cameraPosition;float d=length(V),ya=cameraPosition.y-livAirH.w,yb=W.y-livAirH.w,s=max(dot(V/max(d,1e-3),livSun),0.),s2=s*s,g=s2*s2*.55+s2*.12;
 float bank=1.;${drift ? `if(livAirD.w>0.&&d>livAirR.y){vec2 q=(W.xz-livFlow)*.0105,qx=dFdx(W.xz)*.0105,qy=dFdy(W.xz)*.0105;bank=mix(1.,smoothstep(.22,.80,textureGrad(livNoise,q,qx,qy).r*.62+textureGrad(livNoise,q*2.7+.3,qx*2.7,qy*2.7).g*.38)*1.75,livAirD.w);}` : ''}
 float t2=livAirD.z*max(0.,min(d,livAirR.w)-livAirR.z)*livMean(ya,yb,livAirH.z),t1=livAirD.y*max(0.,min(d,livAirR.z)-livAirR.y)*livMean(ya,yb,livAirH.y)*bank;
 c=mix(livAir2+livGlow*g,c,exp(-t2*livAirOn));c=mix(livAir1+livGlow*g*.8,c,exp(-t1*livAirOn));
 ${layers > 2 ? `float t0=livAirD.x*max(0.,min(d,livAirR.y)-livAirR.x)*livMean(ya,yb,livAirH.x);c=mix(livAir0+livGlow*g*.5,c,exp(-t0*livAirOn));` : ''}return c;}`;
export const airPatch = (layers, drift) => ({ key: 'air' + layers + drift, pars: AIR_GLSL(layers, drift), light: 'gl_FragColor.rgb=livAir(gl_FragColor.rgb,livW);' });

// 먼 산: 종이처럼 평평한 배경 산에 골과 능선을 새기고 발치를 안개에 담근다. livEdge(0 발치 ~ 1 마루)로 마루를 거칠게 자른다
export const RIDGE_FRAG = `float livSpur(vec2 q){float w=texture2D(livNoise,q*vec2(.0021,.0034)).r;return texture2D(livNoise,vec2(q.x*.0066+w*.34,q.y*.0019)).g*.62+texture2D(livNoise,vec2(q.x*.0190+w*.55,q.y*.0062+.4)).g*.30+texture2D(livNoise,vec2(q.x*.055,q.y*.026)).r*.08;}
vec3 livRidge(vec3 W,vec3 base){
 vec2 q=vec2(W.x+W.z*.4,W.y);float a=livSpur(q-vec2(2.4,0.)),b=livSpur(q+vec2(2.4,0.)),c=livSpur(q+vec2(0.,3.)),m=(a+b)*.5;
 return base*clamp(.92+(b-a)*6.+(m-c)*3.+(m-.5)*1.2,.42,1.8);}
float livCrest(vec3 W){vec2 q=vec2(W.x*.031+W.z*.01,.37);return 1.-(texture2D(livNoise,q).r*.10+texture2D(livNoise,q*vec2(3.3,1.)).g*.045);}`;
