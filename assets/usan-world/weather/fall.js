// 하늘에서 내리는 것 한 묶음: 빗줄기와 바닥의 물방울 · 눈송이 · 날리는 모래. 카메라 둘레의 상자를 되풀이하며 그리기 한 번으로 끝낸다.
// wxFall = (비, 눈, 모래, 상자 한 변 m). 알갱이마다 정해진 번호가 그 양보다 작을 때만 보인다
const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;
export function drops(T, count, seed = 29) {
  const R = rnd(seed), a = new Float32Array(count * 4); for (let i = 0; i < a.length; i++) a[i] = R();
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('seed', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = count; return g;
}
export const FALL_VERT = `uniform vec2 wxGo;uniform vec4 wxFall,wxBox;uniform vec3 wxEye;uniform float wxPx,wxBig;uniform sampler2D wxRoof;attribute vec4 seed;varying vec2 fQ;varying vec2 fA;
float roof(vec2 p){vec2 q=(p-wxBox.xy)/wxBox.z;return wxBox.w>.5&&max(abs(q.x),abs(q.y))<.98?texture2D(wxRoof,q*.5+.5).r:-1e4;}
void main(){fQ=position.xy*2.;float B=wxFall.w,pick=seed.w,kind=pick<wxFall.x?0.:pick<wxFall.x+wxFall.y?1.:pick<wxFall.x+wxFall.y+wxFall.z?2.:-1.;if(kind<0.){gl_Position=vec4(0.,0.,-2.,1.);return;}
 float fast=kind<.5?8.5+2.5*seed.x:kind<1.5?.9+.9*seed.y:.25,take=kind<.5?.55:kind<1.5?.85:1.25,H=kind>1.5?6.:B*.62,w=.5+.5*fract(seed.x*7.7);bool splash=kind<.5&&fract(seed.w*91.7)<.22;
 vec2 m=seed.xy*B+wxGo*take*(.8+.4*w);if(kind>.5)m+=vec2(sin(livT*(.6+seed.z)+seed.x*40.),cos(livT*(.5+seed.x)+seed.y*40.))*(kind<1.5?.55:.3);if(splash)m=seed.xy*B+floor(livT*2.6+seed.z)*vec2(3.71,5.13);
 vec2 r=mod(m-wxEye.xz+B*.5,B)-B*.5,xz=wxEye.xz+r;float y=wxEye.y+mod(seed.z*H-livT*fast-wxEye.y+H*.45,H)-H*.45,top=roof(xz);vec3 p=vec3(xz.x,y,xz.y),v=vec3(livWind.x,0.,livWind.y)*livWind.z*take-vec3(0.,fast,0.);
 float size,len,a=smoothstep(.5,.34,max(abs(r.x),abs(r.y))/B);
 if(splash){float u=fract(livT*2.6+seed.z);if(top<-1e3){gl_Position=vec4(0.,0.,-2.,1.);return;}p.y=top+.03+.10*u;size=.02+.07*u;len=0.;a*=(1.-u)*.55;v=vec3(0.,1.,0.);}
 else{if(y<top)a=0.;if(kind<.5){size=.0060;len=.30+.24*seed.x;a*=.50;}else if(kind<1.5){size=.016+.020*seed.y*seed.y;len=livWind.z*.0065;a*=.92;}else{p.y=max(top<-1e3?0.:top,wxEye.y-3.)+seed.z*seed.z*4.;size=.011+.010*seed.y;len=.22+.4*seed.x;a*=.5;}}
 size*=wxBig;vec4 c=viewMatrix*vec4(p,1.);float d=max(-c.z,.05),px=d/wxPx,k=1.;if(size<px*1.3){k=max(size/(px*1.3),.22);size=px*1.3;}
 vec2 e=(viewMatrix*vec4(v,0.)).xy;float l=length(e);e=l>1e-4?e/l:vec2(0.,1.);c.xy+=e*position.y*(size+len)+vec2(e.y,-e.x)*position.x*size;fA=vec2(a*k*smoothstep(.5,1.6,d),kind);gl_Position=fA.x<.003?vec4(0.,0.,-2.,1.):projectionMatrix*c;}`;
export const FALL_FRAG = `uniform vec3 wxFallC[3];varying vec2 fQ;varying vec2 fA;
void main(){float r=dot(fQ,fQ);if(r>1.)discard;vec3 c=fA.y<.5?wxFallC[0]:fA.y<1.5?wxFallC[1]:wxFallC[2];gl_FragColor=vec4(c,fA.x*(1.-r));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
