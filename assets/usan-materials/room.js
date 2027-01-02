/* 창 안쪽의 방: 네모 한 장 위에 시선을 따라 방 상자를 셈해 그린다(실내 시차). 그림은 얼룩 한 번만 읽으므로 휴대폰에서도 쓴다.
   창으로 든 하늘빛은 창에서 멀수록 옅어지고, 해가 창을 지나 닿는 자리는 창살 그림자와 함께 바닥과 벽에 떨어진다 */
import { num } from './glsl.js';
export const ROOM = { wall: [.34, .29, .22], floor: [.15, .095, .055], ceil: [.13, .085, .05], bars: [0, 0], bar: .035, glass: 0, lamp: 0, reveal: .3, beams: .95, door: 1 };

export function roomGLSL(T, q, { noise, inject, col }) {
  const o = { ...ROOM, ...q }, m = new T.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 1, envMapIntensity: o.env ?? 1 }), v = c => ({ value: col(T, c) });
  const U = { umN: noise, umRw: v(o.wall), umRf: v(o.floor), umRc: v(o.ceil), umRb: { value: new T.Vector4(o.bars[0], o.bars[1], o.bar, o.reveal) }, umRl: { value: o.lamp } }; m.userData.uniforms = U;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = inject(s.vertexShader, 'common', 'attribute vec4 umRoom,umRoom2;varying vec4 vUmR,vUmS;varying vec3 vUmV,vUmX,vUmY,vUmZ;varying vec2 vUmC;');
    s.vertexShader = inject(s.vertexShader, 'begin_vertex', 'vUmR=umRoom;vUmS=umRoom2;vUmC=position.xy-umRoom.xy;{mat4 umI=modelMatrix;\n#ifdef USE_INSTANCING\numI=modelMatrix*instanceMatrix;\n#endif\nvUmV=position-(inverse(umI)*vec4(cameraPosition,1.)).xyz;vUmX=normalize(mat3(viewMatrix)*umI[0].xyz);vUmY=normalize(mat3(viewMatrix)*umI[1].xyz);vUmZ=normalize(mat3(viewMatrix)*umI[2].xyz);}');
    let f = s.fragmentShader;
    f = inject(f, 'common', `uniform sampler2D umN;uniform vec3 umRw,umRf,umRc;uniform vec4 umRb;uniform float umRl;varying vec4 vUmR,vUmS;varying vec3 vUmV,vUmX,vUmY,vUmZ;varying vec2 vUmC;vec3 umAl,umQ,umM;float umAo;
/* 방 안의 한 점 q 에서 빛 쪽 l 로 나갔을 때 창을 지나는가. 창틀 깊이만큼 바깥 테두리도 본다 */
float umSun(vec3 q,vec3 l){if(l.z<.02)return 0.;vec2 a=q.xy-l.xy*(q.z/l.z),b=a+l.xy*(umRb.w/l.z);float k=.02-q.z*.012;vec2 h=vec2(vUmR.z,vUmR.w*.5),c=vec2(0.,h.y),u=h-abs(a-c),w=h-abs(b-c);float r=smoothstep(-k,k,min(u.x,u.y))*smoothstep(-k,k,min(w.x,w.y));
  if(umRb.x>1.){float s=2.*h.x/umRb.x,d=abs(fract((a.x+h.x)/s+.5)-.5)*s;r*=mix(1.,smoothstep(umRb.z*.5-k,umRb.z*.5+k,d),step(s*.5,a.x+h.x)*step(s*.5,h.x-a.x));}
  if(umRb.y>1.){float s=2.*h.y/umRb.y,d=abs(fract(a.y/s+.5)-.5)*s;r*=mix(1.,smoothstep(umRb.z*.5-k,umRb.z*.5+k,d),step(s*.5,a.y)*step(s*.5,2.*h.y-a.y));}return r;}`);
    f = inject(f, 'map_fragment', `{vec3 p=vec3(vUmR.xy,0.),d=normalize(vUmV);d.z=min(d.z,-.02);d.xy+=vec2(1e-5);float H=vUmS.z-vUmS.y;
 vec3 t=vec3((sign(d.x)*vUmS.x-p.x)/d.x,((d.y>0.?vUmS.z:vUmS.y)-p.y)/d.y,-vUmS.w/d.z);float k=max(0.,min(t.x,min(t.y,t.z)));umQ=p+d*k;bool bk=t.z<=min(t.x,t.y),sd=!bk&&t.x<t.y;
 umM=bk?vec3(0.,0.,1.):sd?vec3(-sign(d.x),0.,0.):vec3(0.,-sign(d.y),0.);vec2 uv=bk?umQ.xy:sd?umQ.zy:umQ.xz;vec3 n=texture2D(umN,uv*.19+vUmC*.37).rgb;
 umAl=(bk||sd)?umRw*(.72+.56*n.r)*mix(1.,.62,smoothstep(.9,.0,umQ.y-vUmS.y)*.7):d.y<0.?umRf*(.6+.8*n.g):umRc*(.7+.6*n.g);
 ${o.beams ? `if(!bk&&!sd&&d.y>0.){float b=abs(fract(umQ.z/${num(o.beams)})-.5);umAl*=mix(.42,1.25,smoothstep(.34,.37,b));}else if(!bk&&!sd){float b=abs(fract(umQ.x/.24)-.5);umAl*=mix(1.,.45,smoothstep(.465,.49,b));}` : ''}
 ${o.door ? `{float e=fract(sin(dot(floor(vUmC*4.+.5),vec2(12.9898,78.233)))*43758.5453),x=umQ.x-(e-.5)*vUmS.x*1.1,y=umQ.y-vUmS.y;if(bk&&e>.3&&abs(x)<.52&&y<2.12)umAl*=(abs(x)>.44||y>2.04)?.55:.10;}` : ''}
 vec3 g=vec3(vUmS.x-abs(umQ.x),min(umQ.y-vUmS.y,vUmS.z-umQ.y),umQ.z+vUmS.w),e=smoothstep(-.12,.75,g+abs(umM)*9.);umAo=e.x*e.y*e.z;
 vec3 c=vec3(0.,vUmR.w*.5,0.)-umQ;float r2=dot(c,c),A=2.*vUmR.z*vUmR.w,E=A*max(0.,dot(umM,c))*max(0.,c.z)/(r2*(3.14159*r2+A))+.030*umAo;diffuseColor.rgb=umAl*min(E,.9)*(.45+.55*umAo)*2.3;}`, 'replace');
    f = inject(f, 'roughnessmap_fragment', o.glass ? 'vec3 umGl=texture2D(umN,(vUmR.xy+vUmC)*.55).rgb;float roughnessFactor=mix(.05,.38,smoothstep(.45,.85,umGl.r*.6+umGl.b*.4));' : 'float roughnessFactor=1.;', 'replace');
    if (o.glass) f = inject(f, 'normal_fragment_maps', 'normal=normalize(normal+((umGl.g-.5)*vUmX+(umGl.b-.5)*vUmY)*.06);', 'replace');
    f = inject(f, 'lights_fragment_end', `reflectedLight.directDiffuse=vec3(0.);${o.glass ? `reflectedLight.indirectSpecular*=${num(o.glass)};reflectedLight.directSpecular*=${num(o.glass)};` : 'reflectedLight.directSpecular=reflectedLight.indirectSpecular=vec3(0.);'}
#if NUM_DIR_LIGHTS>0
 for(int i=0;i<NUM_DIR_LIGHTS;i++){vec3 l=directionalLights[i].direction;l=vec3(dot(l,vUmX),dot(l,vUmY),dot(l,vUmZ));float s=umSun(umQ,l);reflectedLight.directDiffuse+=umAl*directionalLights[i].color*(s*max(0.,dot(umM,l))+.016*max(0.,l.z)*umAo)*.3183;}
#endif
 if(umRl>0.){vec3 a=vec3(-.25*vUmS.x,vUmS.y+1.7,-.55*vUmS.w)-umQ;float z=dot(a,a);totalEmissiveRadiance+=umAl*vec3(1.,.52,.20)*umRl*6.*(max(0.,dot(umM,a)/sqrt(z))*.85+.15)/(.5+z)*umAo;}`);
    s.fragmentShader = f;
  };
  const id = 'um-room|' + JSON.stringify([!!o.glass && o.glass, o.beams, !!o.door]); m.customProgramCacheKey = () => id; return m;
}
