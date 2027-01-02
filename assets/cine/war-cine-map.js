/* 우산노트 · war-cine-map.js v1.5 — 전쟁 지도 하이라이트: 정한 구간에서만 3D 무대(war-cine.js)를 지도 위에 덮는다
   · 순차 공개(USAN_DGATE)의 진행률을 그대로 따라간다. 되감거나 건너뛰어도 같은 그림이고, 소리·자막·핀 일정은 건드리지 않는다
   · 모형과 three.js 는 그 장면이 가까워졌을 때 처음 한 번만 내려받는다
   · 탐험 모드, 음성 해설 중, 60초 미리보기, '동작 줄이기'에서는 끼어들지 않는다. 실패하면 조용히 지도 연출만 남는다 */
(function(){
'use strict';
var doc=document, root=doc.documentElement, BASE=(doc.currentScript&&doc.currentScript.src||'').replace(/[^\/]*$/,'');
if(/[?&]preview=60(?:&|$)/.test(location.search)) return; try{ if(matchMedia('(prefers-reduced-motion: reduce)').matches) return; }catch(e){}
/* 장면(0부터) → [시작 %, 끝 %, 무대, 판, 길이(초)] */
var PLANS={
 'ww2-map':{5:[[75,88,'sea','midway',14]],7:[[24.5,36,'sea','normandy',13]]},
 'crusades-map':{1:[[72,81.5,'siege','jerusalem',14]],6:[[22,35,'siege','acre',14]]},
 'alexander-map':{3:[[58,74,'isle','tyre',14]],5:[[40,57,'field','gaugamela',15]],6:[[14.5,29,'palace','persepolis',13]]}
};
/* 무대를 따로 가진 편: 공용 도우미(war-cine.js) 다음에 이 파일을 이어서 부른다 */
var MORE={'alexander-map':['../usan-world/motion.js?v=1.2','light-air.js?v=1.0','../alexander-fx/alexander-cine.js?v=2.3']};
var slug=(location.pathname.match(/([\w-]+-map)(?:\.html)?$/)||[])[1], PLAN=PLANS[slug]; if(!PLAN) return;
var S={i:-1,w:-1,on:false,busy:false,tok:0,dead:{},cov:false,sig:'',slow:0,n:0,dpr:Math.min(window.devicePixelRatio||1,1.5)}, lay=null, st=null, cv=null, note=null;
var LITE=Math.min(screen.width||999,screen.height||999)<620||(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4;
/* 인물 디테일은 손으로 고른 울트라에서, 가까운 인물에만 */
function ultra(){ return !LITE&&(window.USHELL||{}).gfx==='ultra'; }
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function load(u){ return load[u]||(load[u]=new Promise(function(ok,no){ var s=doc.createElement('script'); s.src=u; s.onload=ok; s.onerror=function(){ load[u]=null; no(new Error(u)); }; doc.head.appendChild(s); })); }
function lib(kind){ return Promise.all([window.THREE?0:load(BASE+'../vendor/three-r170.iife.min.js'),window.USN_FORGE?0:load(BASE+'geo-forge.js?v=1.0')]).then(function(){ return window.USN_WARCINE?0:load(BASE+'war-cine.js?v=1.3'); }).then(function(){ return kind!=='siege'||USN_WARCINE.siege?0:(window.USAN_MOTION?Promise.resolve():load(BASE+'../usan-world/motion.js?v=1.2')).then(function(){ return load(BASE+'war-siege.js?v=1.2'); }); }).then(function(){ return MORE[slug]&&!USN_WARCINE.alx?MORE[slug].reduce(function(q,u){ return q.then(function(){ return load(BASE+u); }); },Promise.resolve()):0; }).then(function(){ return USN_WARCINE.load?USN_WARCINE.load(kind):0; }); }
function cover(b){ if(S.cov===b) return; S.cov=b; var g=window.EXPLORATION_GLOBE; if(window.USAN_STAGE) USAN_STAGE.cover=b; if(g&&g.sg&&g.sg.loop) g.sg.loop(!b); }
/* soft: 장면이 바뀔 때. 보이던 연출은 바로 지우지 않고 크로스페이드와 같은 0.42초 동안 걷어 낸다 */
function clear(soft){ S.tok++; S.busy=false; S.w=-1; S.sig=''; if(S.cov) cover(false); var old=soft&&S.on&&lay&&+lay.style.opacity>.05?lay:null; if(old){ old.style.transition='opacity .42s cubic-bezier(.4,0,.3,1)'; old.getBoundingClientRect(); old.style.opacity='0'; lay=null; } if(st){ var q=st, kill=function(){ try{ q.dispose(); }catch(e){} }; st=null; if(old) setTimeout(function(){ old.remove(); kill(); },480); else kill(); } if(note){ if(!old) note.remove(); else note.leave(); note=null; } if(lay){ lay.remove(); lay=null; } S.on=false; root.classList.remove('dfx-on'); }
function fit(){ if(!st||!lay) return; var w=lay.clientWidth,h=lay.clientHeight; if(w<2||h<2) return; var k=w+'x'+h+'@'+S.dpr; if(S.fit!==k){ S.fit=k; st.size(w,h,S.dpr); S.sig=''; } if(note) note.place(true); }
function prepare(i,k){ if(S.busy||(S.w===k&&st)||S.dead[i+'/'+k]) return; clear(); var me=S.tok, box=doc.getElementById('mapbox'), W=PLAN[i][k]; if(!box) return; S.busy=true; S.w=k;
  lib(W[2]).then(function(){ if(me!==S.tok) return; lay=doc.createElement('div'); lay.className='wcine-lay'; lay.setAttribute('aria-hidden','true'); cv=doc.createElement('canvas'); lay.appendChild(cv); box.appendChild(lay); note=window.USN_NOTE?USN_NOTE(lay):null; /* 장면 안내 글: assets/shell/usn-note.js */ st=USN_WARCINE[W[2]](cv,{preset:W[3],lite:LITE,detail:S.det=ultra()}); S.fit=''; fit(); if(note){ note.el.style.transition='none'; note.place(true); note.place(false); note.el.getBoundingClientRect(); note.el.style.transition=''; } /* 보이기 전에 머리글 아래 자리를 먼저 잡아, 제목 위에서 미끄러져 내려오지 않게 한다 */ st.render(0,14); S.busy=false; })
  .catch(function(e){ if(window.console) console.info('[war-cine]',e&&e.message||e); if(me!==S.tok) return; S.dead[i+'/'+k]=1; clear(); }); }
/* 느린 기기: 해상도를 두 번 낮춰 보고, 그래도 느리면 이 구간은 지도 연출만 쓴다 */
function pace(ms){ S.n++; S.slow+=((ms>70?1:0)-S.slow)*.12; if(S.n>12&&S.slow>.75){ S.n=0; S.slow=0; if(S.dpr>.55){ S.dpr*=.68; S.fit=''; } else if(ms>220){ S.dead[S.i+'/'+S.w]=1; clear(); } } }
var last=0;
function follow(now){ var g=window.USAN_DGATE, d=g&&g.state(), W=d&&PLAN[d.scene]; if(!W||!d.on||root.classList.contains('mv-explore')){ if(st||S.busy) clear(true); S.i=d?d.scene:-1; return; } if(S.i!==d.scene){ clear(true); S.i=d.scene; }
  if(st&&!S.busy&&S.det!==ultra()) clear();
  var p=d.pct, k=-1; for(var j=0;j<W.length;j++) if(p<W[j][1]){ k=j; break; } if(k<0){ if(st) clear(); return; } if((S.w!==k||(!st&&!S.busy))&&p>W[k][0]-26&&(d.playing||p>W[k][0])) prepare(d.scene,k); if(!st||!lay||S.w!==k||S.busy) return;
  var a=W[k][0], b=W[k][1], on=p>=a&&p<b, e=(b-a)*.07, o=on?clamp(Math.min((p-a)/e,(b-p)/e),0,1):0; o=o*o*(3-2*o); if(!on&&!S.on) return;
  if(on){ fit(); var u=clamp((p-a)/(b-a),0,1), sg=u.toFixed(5)+S.fit; if(sg!==S.sig){ S.sig=sg; st.render(u,12+u*W[k][4]); if(d.playing&&last&&now-last<900) pace(now-last); last=now; } if(!lay) return; } else last=0;
  lay.style.opacity=o.toFixed(3); lay.style.visibility=on?'visible':'hidden'; cover(o>=.999); if(on!==S.on){ S.on=on; if(note) note.place(on); root.classList.toggle('dfx-on',on); } }
function loop(t){ requestAnimationFrame(loop); if(doc.hidden||!window.USAN_DGATE) return; try{ follow(t); }catch(e){ if(window.console) console.info('[war-cine]',e&&e.message||e); S.dead[S.i+'/'+S.w]=1; clear(); } }
var css=doc.createElement('style'); css.textContent='.wcine-lay{position:absolute;inset:0;z-index:4;opacity:0;visibility:hidden;pointer-events:none;background:#070b12;overflow:hidden;border-radius:inherit}.wcine-lay canvas{display:block;width:100%;height:100%}@media print{.wcine-lay{display:none}}'; doc.head.appendChild(css);
/* 짧은 구간에서는 공개 일정의 시계를 늦춰 연출이 보일 시간을 준다 */
function slow(i,p,dur){ var w=(PLAN[i]||[]).filter(function(w,k){ return p>=w[0]&&p<w[1]&&!S.dead[i+'/'+k]&&st; })[0]; return w?clamp((w[1]-w[0])/100*dur/w[4],.05,1):1; }
window.USAN_DFX={version:'war-1.1',plan:PLAN,slow:slow,now:function(){ return null; },state:function(){ return {scene:S.i,win:S.w,on:S.on,busy:S.busy,lite:LITE,dpr:S.dpr,dead:Object.keys(S.dead)}; }};
requestAnimationFrame(loop);
})();
