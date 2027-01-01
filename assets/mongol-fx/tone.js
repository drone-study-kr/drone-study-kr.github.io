/* 우산노트 · mongol-fx/tone.js v1.0 (2027-01-01) — 몽골 제국 편의 지도 색조. core-v3.js 바로 앞에 둔다(셰이더를 엮기 전에 값을 넣어야 한다). 엔진은 고치지 않는다
   짙은 유약처럼 눌러 칠한 영토 위로 8192px 실측 음영(assets/3d-lite/relief/mongol.*.webp, Natural Earth, 퍼블릭 도메인)이 산맥을 드러낸다 */
(function(){
'use strict';
/* 낭독 MP3 가 아직 빈 자리표시인 동안에는 재생기에 주소를 넘기지 않는다(빈 파일을 청하면 416 오류가 난다). 완성 파일이 올라오면 mongol-fx.js 의 확인을 거쳐 저절로 풀린다 */
var VOICE=window.USN_MONGOL_VOICE={ok:false}, sd=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'src'); if(sd&&sd.set) Object.defineProperty(HTMLMediaElement.prototype,'src',{configurable:true,enumerable:true,get:sd.get,set:function(v){ if(!VOICE.ok&&/\/audio\/mongol-empire\//.test(String(v))) return; sd.set.call(this,v); }});
function tune(G){ var q0=G.quiet; if(!q0||!G.ATLAS||!G.ATLAS.quiet) return;
  Object.assign(G.ATLAS.quiet,{sat:.80,tone:.40,relief:2.15,rock:.55,line:.50,ivory:.55});
  /* 전 지구 고도 자료는 저해상도라 가까이에서 계단이 보인다. 이 편은 8192px 지역 음영이 있으므로 그 몫을 줄인다 */
  function fine(t){ return String(t).replace(/float near=mix\([\d.]+,1\.,smoothstep\([\d.]+,[\d.]+,length\(uE\)-1\.\)\);/,'float near=mix(.06,.70,smoothstep(.70,1.90,length(uE)-1.));').replace('mix(1.,sh*oc,uEK)','mix(1.,sh*mix(1.,oc,near),uEK)'); }
  var s0=G.shaders; if(s0) G.shaders=function(){ var S=s0.apply(this,arguments); try{ S.land[1]=fine(S.land[1]); }catch(e){} return S; };
  G.quiet=function(src){
    var o=q0(src);
    function rp(a,b){ if(o.indexOf(a)<0){ if(window.console) console.info('[mongol-fx] shader text moved: '+a.slice(0,40)); return; } o=o.replace(a,b); }
    o=fine(o);
    rp('float nr=smoothstep(.62,.10,length(uE)-1.);','{float al2=length(uE)-1.,fq=clamp(1.1/al2,1.4,14.),sl=clamp(abs(rl.x-1.)*1.6,0.,1.);float a1=fbm(P*210.*fq)-.48,a2=vn(P*900.*fq)-.5,a3=vn(P*2300.*fq)-.5;'
      +'k*=clamp(1.+a1*(.50+.75*sl)+a2*(.17+.42*sl)+a3*(.12+.16*sl),.45,1.8);}float nr=0.;');   /* 암반·초원의 잔결: 비탈일수록 거칠다. 크기는 화면 배율을 따라간다 */
    return o; };
}
var cur=window.USAN_GFX; if(cur){ tune(cur); return; }
Object.defineProperty(window,'USAN_GFX',{configurable:true,enumerable:true,get:function(){ return cur; },set:function(v){ cur=v; try{ tune(v); }catch(e){} }});
})();
