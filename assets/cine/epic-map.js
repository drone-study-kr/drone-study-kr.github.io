/* 우산노트 · epic-map.js v1.9 — 성경 지도·세계 4대 문명·몽골 제국의 컷신: 정한 구간에서 3D 무대(epic-bible.js · epic-civ.js · epic-mongol.js)를 지도 위에 덮는다
   · 재생(USAN_DGATE)의 진행률을 그대로 따라간다. 되감거나 건너뛰어도 같은 그림이고, 소리·자막·핀 일정은 건드리지 않는다
   · 모형과 three.js 는 그 장면이 가까워졌을 때 처음 한 번만 내려받는다. 컷신이 준비되지 않았으면 재생 시계가 잠깐 기다린다
   · 화질: 울트라 = 2048 재질 · 그림자 · 물 비침 · 전체 인원 · 화면 배율 1.5 / 자동(빠른 PC) = 울트라와 같음 / 표준·자동(휴대폰) = 가벼운 모형 / 절약 = 지도만
   · 탐험 모드, 음성 해설 중, 60초 미리보기, '동작 줄이기'에서는 끼어들지 않는다. 실패하면 조용히 지도만 남는다
   · 배가 나오는 무대는 sea 에 적은 자리가 USAN_SEA 로 재어 바다일 때만 연다 */
(function(){
'use strict';
var doc=document, root=doc.documentElement, BASE=(doc.currentScript&&doc.currentScript.src||'').replace(/[^\/]*$/,'');
if(/[?&]preview=60(?:&|$)/.test(location.search)) return; try{ if(matchMedia('(prefers-reduced-motion: reduce)').matches) return; }catch(e){}
/* 장면(0부터) → [시작 %, 끝 %, 무대, 보여 줄 시간(초), 배가 있는 자리 [경도, 위도]]. 구간은 그 장면을 말하는 자막에 맞춘다 */
var PLANS={
 'bible-map':{ 0:[[12,46,'abraham',14]], 1:[[13,38,'redsea',17],[43,63,'sinai',13]], 2:[[50.5,71,'canaan',15]], 3:[[1.5,24,'temple',17]], 4:[[8,35,'exile',13],[39.2,54.6,'babylon',13]], 5:[[53,81,'galilee',13],[84,96.5,'jerusalem',13]], 6:[[8,31,'voyage',14,[35.15,35.3]]], 7:[[66,79.5,'storm',13,[19.4,35.4]],[93.2,96.8,'rome',13]] },
 'world-civ-map':{ 0:[[7.5,25,'rivers',12]], 1:[[23,55,'ziggurat',15]], 2:[[53,86,'hammurabi',14]], 3:[[13,63,'pyramid',18]], 4:[[15,61,'indus',16]], 5:[[17,61.5,'shang',18]], 6:[[37,58,'phoenicia',12,[33.4,34.3]],[61,87,'caravan',12]], 7:[[8,99,'compare',32]] },
 'mongol-empire-map':{ 0:[[70,97,'kurultai',15]], 2:[[33.5,48.5,'samarkand',13]], 3:[[56,74.5,'karakorum',14]], 5:[[39,53,'baghdad',14]], 6:[[37,49.5,'dadu',14]], 7:[[25.5,43,'yam',15],[63.5,77,'quanzhou',13,[119.6,24.3]]] }
};
var V={three:'../vendor/three-r170.iife.min.js',forge:'geo-forge.js?v=1.0',war:'war-cine.js?v=1.3',mo:'../usan-world/motion.js?v=1.2',air:'light-air.js?v=1.0',kit:'epic-kit.js?v=1.3',arch:'epic-arch.js?v=1.1',bible:'epic-bible.js?v=1.1',civ:'epic-civ.js?v=1.1',mongol:'epic-mongol.js?v=1.0',fig:'?v=1.0'};
/* 빛과 공기(light-air.js): 무대마다 빛줄기 · 접촉 그늘 · 낮은 안개 [높이, 두께, 짙기] · 채움빛 [하늘, 땅, 세기] · 새 떼. 성경 지도와 4대 문명에만 쓴다 */
var DF=['#7f8fc8','#8a5a34'], LOOK={
 abraham:{ray:1.15,mist:[.2,1.6,.32],mistC:'#8a5c4a',fill:DF.concat(.95),birds:{c:[6,17,-58],r:30,h:7,n:26,s:.62}}, redsea:{ray:1.3,rayC:[1,.66,.34],mist:[0,2.2,.34],mistC:'#3c4a58',fill:['#8fb0c8','#5a4a38',.70]}, sinai:{ray:.5,mist:[.4,2.4,.42],mistC:'#3a3452',fill:['#7686c4','#8a4a2c',.55]}, canaan:{ray:.9,mist:[1,3,.30],mistC:'#96704e',fill:DF.concat(.55),birds:{c:[-10,26,-50],r:34,h:8,n:22,s:.6}},
 temple:{ray:1.0,mist:[0,2.0,.22],mistC:'#6a4c48',fill:DF.concat(.85),birds:{c:[14,27,-46],r:30,h:7,n:20,s:.55}}, exile:{ray:.55,rayC:[1,.5,.22],mist:[0,2.4,.46],mistC:'#3a2622',fill:['#6c78b4','#a04a24',.75]}, babylon:{ray:1.0,mist:[0,1.7,.24],mistC:'#4c4256',fill:['#7f8fd0','#a06a38',.50]}, galilee:{ray:.9,mist:[-.4,1.5,.72],mistC:'#3a4862',fill:['#8ea4d8','#4a4038',.85],birds:{c:[-8,13,-46],r:24,h:5,n:12,s:.55}},
 jerusalem:{ray:1.7,mist:[.4,2.6,.44],mistC:'#5e4650',fill:['#8890d0','#8a5638',.95]}, voyage:{ray:1.25,mist:[-.5,1.3,.34],mistC:'#a8764e',fill:DF.concat(.95),birds:{c:[2,16,-22],r:17,h:6,n:14,s:.5}}, storm:{ray:0,mist:[-.5,2.6,.62],mistC:'#3c4c5a',fill:['#9fb4c8','#33444e',.55]}, rome:{ray:1.0,mist:[0,1.8,.30],mistC:'#6e4a3c',fill:DF.concat(.45),birds:{c:[0,27,-52],r:26,h:6,n:20,s:.55}},
 rivers:{ray:1.2,mist:[-.9,1.3,.62],mistC:'#7a5c66',fill:DF.concat(.90),birds:{c:[12,15,-48],r:26,h:6,n:26,s:.6}}, ziggurat:{ray:1.0,mist:[0,1.8,.30],mistC:'#4c4462',fill:DF.concat(.60),birds:{c:[6,29,-36],r:28,h:7,n:20,s:.6}}, hammurabi:{ray:.3,ao:.9,mist:[0,1.1,.10],mistC:'#6a4426',fill:['#7a86b8','#a86a38',.38]}, pyramid:{ray:1.2,mist:[0,2.4,.28],mistC:'#8a6454',fill:DF.concat(.60),birds:{c:[-16,20,-30],r:30,h:7,n:24,s:.62}},
 indus:{ray:.9,mist:[0,1.8,.24],mistC:'#6c4a40',fill:DF.concat(.55),birds:{c:[6,21,-46],r:30,h:7,n:20,s:.6}}, shang:{ray:1.0,mist:[0,1.5,.26],mistC:'#7c583e',fill:['#8490c4','#a46a38',.55]}, phoenicia:{ray:1.35,mist:[-.5,1.3,.34],mistC:'#a8744a',fill:DF.concat(1.0),birds:{c:[4,15,-20],r:16,h:6,n:14,s:.5}}, caravan:{ray:1.15,mist:[.2,1.7,.44],mistC:'#9a6a4a',fill:DF.concat(1.0)}, compare:{ray:0,mist:[-2.2,1.2,.52],mistC:'#1e3350',fill:['#7f92d0','#4a3a30',.50]}
};
function dress(q,k){ var L=LOOK[k], A=window.USN_AIR; if(!L||!A||slug==='mongol-empire-map') return; A.attach(q,L); if(L.birds) A.birds(q,Object.assign({},L.birds,q.lite?{n:Math.ceil(L.birds.n*.5)}:null)); }
var slug=(location.pathname.match(/([\w-]+-map)(?:\.html)?$/)||[])[1], PLAN=PLANS[slug]; if(!PLAN) return;
var S={i:-1,w:-1,on:false,busy:false,tok:0,dead:{},cov:false,sig:'',slow:0,n:0,dpr:Math.min(window.devicePixelRatio||1,1.5),tier:'',figs:{},have:'',t0:0,sea:null}, lay=null, st=null, cv=null, note=null;
var COARSE=false; try{ COARSE=matchMedia('(pointer:coarse)').matches; }catch(e){} var SMALL=Math.min(screen.width||999,screen.height||999)<620;
/* 지금 고른 화질 → full · lite · off */
/* 인물 디테일은 손으로 고른 울트라에서만(assets/usan-world/motion.js 의 three.detail) */
function ultra(){ return (window.USHELL||{}).gfx==='ultra'; }
function tier(){ var U=window.USHELL||{}, g=U.gfx||'auto'; if(g==='ultra') return 'full'; if(g==='eco') return 'off'; if(g==='std') return 'lite'; return U.eco||COARSE||SMALL||(navigator.hardwareConcurrency||8)<=4?'lite':'full'; }
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function load(u){ return load[u]||(load[u]=new Promise(function(ok,no){ var s=doc.createElement('script'); s.src=BASE+u; s.onload=ok; s.onerror=function(){ load[u]=null; no(new Error(u)); }; doc.head.appendChild(s); })); }
function lib(){ return Promise.all([window.THREE?0:load(V.three),window.USN_FORGE?0:load(V.forge)]).then(function(){ return window.USN_WARCINE&&USN_WARCINE.kit?0:load(V.war); }).then(function(){ return window.USAN_MOTION?0:load(V.mo); }).then(function(){ return window.USN_AIR||slug==='mongol-empire-map'?0:load(V.air); }).then(function(){ return load(V.kit); }).then(function(){ return load(V.arch); }).then(function(){ return load(slug==='bible-map'?V.bible:slug==='mongol-empire-map'?V.mongol:V.civ); }); }
function figs(k){ return S.figs[k]||(S.figs[k]=fetch(BASE+'art/figures-'+k+'.bin'+V.fig).then(function(r){ if(!r.ok) throw new Error('figures '+r.status); return r.arrayBuffer(); }).catch(function(e){ S.figs[k]=null; throw e; })); }
function frame(){ return new Promise(function(r){ requestAnimationFrame(function(){ setTimeout(r,0); }); }); }
/* 지도 위 유적이 지어지는 동안(1.4초)에는 무거운 무대 만들기를 미룬다. 유적은 화면에 들어온 뒤 2초 안에 다 서야 한다(규격 M04) */
function calm(me,far){ var t0=performance.now(), q=t0; return new Promise(function(r){ (function look(){ var t=performance.now(), M=window.USAN_MON, L=null; try{ L=M&&M.state&&M.state(); }catch(e){} if((L&&L.list||[]).some(function(m){ return m.on&&m.p<1; })) q=t; /* 카메라가 자리를 잡은 뒤에야 짓기 시작하므로, 조용한 때가 이어져야 넘어간다 */ var rest=!(window.USAN_DGATE&&USAN_DGATE.state().playing); /* 멈춰 있으면 급하지 않다. 그사이 다른 지점으로 옮기면 취소된다 */ if(me!==S.tok||t-t0>(far||rest?8000:5000)||t-q>(rest?2700:far?2000:1700)) return r(); setTimeout(look,180); })(); }); }
function atSea(ll){ var A=window.USAN_SEA; if(!ll||!A) return true; var F=A.field([[ll[0]-1.5,ll[1]-1],[ll[0]+1.5,ll[1]+1]]); if(!F) return true; S.sea=+F.d(ll[0],ll[1]).toFixed(3); return S.sea>.12; }
function cover(b){ if(S.cov===b) return; S.cov=b; var g=window.EXPLORATION_GLOBE; if(window.USAN_STAGE) USAN_STAGE.cover=b; if(g&&g.sg&&g.sg.loop) g.sg.loop(!b); }
/* soft: 장면이 바뀔 때. 보이던 컷신은 바로 지우지 않고 크로스페이드와 같은 0.42초 동안 걷어 낸다 */
function clear(soft){ S.tok++; S.busy=false; S.w=-1; S.sig=''; if(S.cov) cover(false); var old=soft&&S.on&&lay&&+lay.style.opacity>.05?lay:null; if(old){ old.style.transition='opacity .42s cubic-bezier(.4,0,.3,1)'; old.getBoundingClientRect(); old.style.opacity='0'; lay=null; } if(st){ var q=st, kill=function(){ try{ USN_EPIC.dispose(q); }catch(e){} }; st=null; /* 셰이더를 엮는 중이면 끝난 뒤에 치운다 */ if(old) setTimeout(function(){ old.remove(); kill(); },480); else if(q.comp) q.comp.then(kill,kill); else kill(); } if(note){ if(!old) note.remove(); else note.leave(); note=null; } if(lay){ lay.remove(); lay=null; } S.on=false; root.classList.remove('dfx-on'); }
function fit(){ if(!st||!lay) return; var w=lay.clientWidth,h=lay.clientHeight; if(w<2||h<2) return; var k=w+'x'+h+'@'+S.dpr; if(S.fit!==k){ S.fit=k; st.size(w,h,S.dpr); S.sig=''; } if(note) note.place(true); }
function fail(i,k,e){ if(window.console) console.info('[epic]',e&&e.message||e); S.dead[i+'/'+k]=1; clear(); }
function prepare(i,k){ if(S.busy||(S.w===k&&st)||S.dead[i+'/'+k]) return; clear(); var me=S.tok, box=doc.getElementById('mapbox'), W=PLAN[i][k], q=tier(); if(!box||q==='off') return; if(!atSea(W[4])){ S.dead[i+'/'+k]=1; return; } S.busy=true; S.w=k; S.tier=q; S.det=ultra(); S.t0=performance.now(); S.dpr=Math.min(window.devicePixelRatio||1,1.5);
  var f=q==='full'?'hi':'lo'; Promise.all([lib().then(function(){ return USN_EPIC.mongol?USN_EPIC.mongol.prep(W[2],q!=='full'):0; }),figs(f)]).then(function(r){ if(me!==S.tok) return; if(S.have!==f){ USN_EPIC.figures(r[1]); S.have=f; } return calm(me,window.USAN_DGATE&&USAN_DGATE.state().pct<W[0]-2).then(frame).then(function(){ if(me!==S.tok) return; /* 기다리는 사이 다른 지점으로 옮겼으면 쓸모없는 무대를 짓지 않는다(유적 짓기와 겹쳐 느려진다) */ var g0=USAN_DGATE.state(); if(g0.scene!==i||g0.pct>=W[1]||g0.pct<W[0]-26){ clear(); return; }
    lay=doc.createElement('div'); lay.className='wcine-lay epic-lay'; lay.setAttribute('aria-hidden','true'); cv=doc.createElement('canvas'); lay.appendChild(cv); box.appendChild(lay); note=window.USN_NOTE?USN_NOTE(lay):null; /* 장면 안내 글: assets/shell/usn-note.js */
    USN_EPIC.crowd=COARSE||SMALL?.44:.68; USN_EPIC.detail=ultra(); st=USN_EPIC.scenes[W[2]](cv,{lite:q!=='full'}); dress(st,W[2]); var s0=st; S.fit=''; fit(); if(note){ note.el.style.transition='none'; note.place(true); note.place(false); note.el.getBoundingClientRect(); note.el.style.transition=''; } /* 보이기 전에 머리글 아래 자리를 먼저 잡아, 제목 위에서 미끄러져 내려오지 않게 한다 */ return frame().then(function(){ if(me!==S.tok||!s0.R.compileAsync) return; s0.comp=s0.R.compileAsync(s0.scene,s0.cam); return s0.comp.then(function(){ s0.comp=null; }); }).then(function(){ if(me!==S.tok) return; st.render(0,12); S.busy=false; S.ms=Math.round(performance.now()-S.t0); }); }); })
  .catch(function(e){ if(me!==S.tok) return; fail(i,k,e); }); }
/* 느린 기기: 해상도를 낮춰 보고, 그래도 느리면 이 구간은 지도만 쓴다. 울트라를 고른 사람에게는 끝까지 보여 준다 */
function pace(ms){ S.n++; S.slow+=((ms>70?1:0)-S.slow)*.12; if(S.n>12&&S.slow>.75){ S.n=0; S.slow=0; if(S.dpr>.55){ S.dpr*=.68; S.fit=''; } else if(ms>240&&(window.USHELL||{}).gfx!=='ultra') fail(S.i,S.w,'slow'); } }
var last=0;
function follow(now){ var g=window.USAN_DGATE, d=g&&g.state(), W=d&&PLAN[d.scene]; if(!W||!d.on||root.classList.contains('mv-explore')){ if(st||S.busy) clear(true); S.i=d?d.scene:-1; return; } if(S.i!==d.scene){ clear(true); S.i=d.scene; } if((st||S.busy)&&(S.tier!==tier()||S.det!==ultra())) clear();
  var p=d.pct, k=-1; for(var j=0;j<W.length;j++) if(p<W[j][1]){ k=j; break; } if(k<0){ if(st) clear(); return; } if((S.w!==k||(!st&&!S.busy))&&p>W[k][0]-26&&(d.playing||p>W[k][0])) prepare(d.scene,k); if(st&&S.w!==k&&!S.busy){ clear(); return; } /* 멈춘 채 다른 구간으로 옮기면 앞 무대를 걷는다 */ if(!st||!lay||S.w!==k||S.busy) return;
  var a=W[k][0], b=W[k][1], on=p>=a&&p<b, e=Math.min((b-a)*.07,2.2), o=on?clamp(Math.min((p-a)/e,(b-p)/e),0,1):0; o=o*o*(3-2*o); if(!on&&!S.on) return;
  if(on){ fit(); var u=clamp((p-a)/(b-a),0,1), sg=u.toFixed(5)+S.fit; if(sg!==S.sig){ S.sig=sg; st.render(u,12+u*W[k][3]); if(d.playing&&last&&now-last<900) pace(now-last); last=now; } if(!lay) return; } else last=0;
  lay.style.opacity=o.toFixed(3); lay.style.visibility=on?'visible':'hidden'; cover(o>=.999); if(on!==S.on){ S.on=on; if(note) note.place(on); root.classList.toggle('dfx-on',on); } }
function loop(t){ requestAnimationFrame(loop); if(doc.hidden||!window.USAN_DGATE) return; try{ follow(t); }catch(e){ fail(S.i,S.w,e); } }
var css=doc.createElement('style'); css.textContent='.epic-lay{position:absolute;inset:0;z-index:4;opacity:0;visibility:hidden;pointer-events:none;background:#050a16;overflow:hidden;border-radius:inherit}.epic-lay canvas{display:block;width:100%;height:100%}@media print{.epic-lay{display:none}}'; doc.head.appendChild(css);
/* 짧은 구간에서는 재생 시계를 늦춰 컷신이 보일 시간을 주고, 준비 중이면 구간 앞에서 기다린다(최대 12초) */
function slow(i,p,dur){ var W=PLAN[i]||[]; for(var k=0;k<W.length;k++){ var w=W[k]; if(S.dead[i+'/'+k]||p<w[0]-.6||p>=w[1]) continue; if(S.busy&&S.w===k&&performance.now()-S.t0<12000) return .04; if(p>=w[0]&&st) return clamp((w[1]-w[0])/100*dur/w[3],.05,1); } return 1; }
window.USAN_DFX={version:'epic-1.1',plan:PLAN,slow:slow,now:function(){ return null; },state:function(){ return {scene:S.i,win:S.w,on:S.on,busy:S.busy,tier:S.tier,dpr:S.dpr,ms:S.ms,sea:S.sea,name:S.w>=0&&PLAN[S.i]?PLAN[S.i][S.w][2]:null,dead:Object.keys(S.dead)}; }};
requestAnimationFrame(loop);
})();
