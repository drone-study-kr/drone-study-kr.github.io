/* 우산노트 · war-cine-film.js v1.3 — 영상 보기(ww2-3d · crusades-3d)에 3D 무대(war-cine.js)를 장면으로 끼워 넣는다
   · 영상 엔진의 시각 t 하나로만 그림이 정해진다. 되감기·건너뛰기·한 장씩 녹화해도 같은 그림이다
   · 무대는 자막·연도보다 아래, 지도와 말보다 위에 놓인다. 소리와 해설 일정은 건드리지 않는다
   · 모형과 three.js 는 그 장면이 가까워졌을 때 처음 한 번만 내려받는다. 느리거나 실패하면 지도 연출만 남는다 */
(function(){
'use strict';
var doc=document, BASE=(doc.currentScript&&doc.currentScript.src||'').replace(/[^\/]*$/,'');
function clamp(v,a,b){ return v<a?a:(v>b?b:v); } function sm(x){ x=clamp(x,0,1); return x*x*(3-2*x); }
function load(u){ return load[u]||(load[u]=new Promise(function(ok,no){ var s=doc.createElement('script'); s.src=u; s.onload=ok; s.onerror=function(){ load[u]=null; no(new Error(u)); }; doc.head.appendChild(s); })); }
function lib(kind){ return Promise.all([window.THREE?0:load(BASE+'../vendor/three-r170.iife.min.js'),window.USN_FORGE?0:load(BASE+'geo-forge.js?v=1.0')]).then(function(){ return window.USN_WARCINE?0:load(BASE+'war-cine.js?v=1.3'); }).then(function(){ return kind!=='siege'||USN_WARCINE.siege?0:load(BASE+'war-siege.js?v=1.0'); }).then(function(){ return USN_WARCINE.load?USN_WARCINE.load(kind):0; }); }
var LITE=Math.min(screen.width||999,screen.height||999)<620||(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4, Q=/[?&]film=(full|off)/.exec(location.search); if(Q&&Q[1]==='full') LITE=false;
/* L: [{a,b 시각, kind, preset, p:[시작,끝], clock:[시작,끝], cam:[[..],[..]] 또는 없음}] · isPlaying(): 재생 중인지 */
window.USN_FILM=function(gl,L,H,isPlaying,redraw){ var FULL=Q&&Q[1]==='full', st=null, cv=null, at=-1, busy=-1, dead={}, tok=0, sig='', last=0, slow=0, n=0, h=Math.min(H,LITE?540:900), tx=null, pr=null, uA=null, cur=0, late=-1, warm=0, off=(Q&&Q[1]==='off')||(!Q&&matchMedia('(prefers-reduced-motion: reduce)').matches);
  function prog(){ function c(t,s){ var x=gl.createShader(t); gl.shaderSource(x,s); gl.compileShader(x); return x; } pr=gl.createProgram(); gl.attachShader(pr,c(gl.VERTEX_SHADER,'#version 300 es\nout vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}')); gl.attachShader(pr,c(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;in vec2 u;uniform sampler2D x;uniform float a;out vec4 o;void main(){vec3 c=texture(x,u).rgb;float e=smoothstep(.70,1.,u.y)*.34+smoothstep(.22,0.,u.y)*.12;o=vec4(c*(1.-e)*a,a);}')); gl.linkProgram(pr); uA=gl.getUniformLocation(pr,'a'); tx=gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,tx); [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(function(q){ gl.texParameteri(gl.TEXTURE_2D,q[0],q[1]); }); }
  function drop(){ tok++; busy=-1; at=-1; sig=''; if(st){ try{ st.dispose(); }catch(e){} st=null; } cv=null; }
  function make(i){ if(busy===i||at===i||dead[i]) return Promise.resolve(); drop(); busy=i; var me=tok; return lib(L[i].kind).then(function(){ if(me!==tok) return; var W=L[i]; cv=doc.createElement('canvas'); st=USN_WARCINE[W.kind](cv,{preset:W.preset,lite:LITE}); st.size(Math.round(h*16/9),h,1); draw(i,W.a); at=i; busy=-1; sig=''; late=isPlaying()&&cur>W.a?cur:-1; if(!isPlaying()) redraw(); }).catch(function(e){ if(window.console) console.info('[war-film]',e&&e.message||e); dead[i]=1; if(me===tok) drop(); }); }
  function draw(i,t){ var W=L[i],u=clamp((t-W.a)/(W.b-W.a),0,1),c=null; if(W.cam){ var k=u*u*(3-2*u)*.5+u*.5; c=W.cam[0].map(function(v,j){ return v+(W.cam[1][j]-v)*k; }); } st.render(W.p[0]+(W.p[1]-W.p[0])*u,W.clock[0]+(W.clock[1]-W.clock[0])*u,c?{cam:c}:undefined); }
  function find(t){ for(var i=0;i<L.length;i++) if(t<L[i].b) return i; return -1; }
  function alpha(t){ if(off) return 0; var i=find(t); if(i<0||t<=L[i].a||at!==i) return 0; var e=L[i].fade||.7; return sm((t-L[i].a)/e)*sm((L[i].b-t)/e)*(late>=0&&t>=late?sm((t-late)/.6):1); }
  function pace(ms){ if(FULL) return; n++; slow+=((ms>75?1:0)-slow)*.12; if(n>12&&slow>.75){ n=0; slow=0; if(h>380){ h=Math.round(h*.7); st.size(Math.round(h*16/9),h,1); sig=''; } else if(ms>240){ dead[at]=1; drop(); } } }
  return { list:L, alpha:alpha, on:function(t){ return alpha(t)>0; },
    /* 그림 한 장 앞에서 부른다: 가까워지면 미리 세운다 */
    tick:function(t){ cur=t; if(off) return; if(!warm&&isPlaying()&&t<(L[L.length-1]||{b:0}).b){ warm=1; setTimeout(function(){ lib(L[0].kind).catch(function(){}); },6000); } var i=find(t); if(i<0){ if(st) drop(); return; } var W=L[i]; if(at!==i&&busy!==i&&t>W.a-(isPlaying()?16:.01)) make(i); else if((at===i||busy===i)&&t<W.a-60) drop(); },
    ready:function(t){ if(off) return Promise.resolve(false); var i=find(t); if(i<0||t<L[i].a) return Promise.resolve(false); if(at===i) return Promise.resolve(true); return new Promise(function(ok){ make(i); (function w(){ if(at===i||dead[i]) ok(at===i); else setTimeout(w,40); })(); }); },
    draw:function(t){ var a=alpha(t); if(a<.002){ last=0; return; } if(!pr) prog(); var s=t.toFixed(4)+h; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,tx); if(s!==sig){ sig=s; draw(at,t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv); var now=performance.now(); if(isPlaying()&&last&&now-last<900) pace(now-last); last=now; if(!st) return; }
      gl.useProgram(pr); gl.uniform1i(gl.getUniformLocation(pr,'x'),0); gl.uniform1f(uA,a); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES,0,3); } };
};
})();
