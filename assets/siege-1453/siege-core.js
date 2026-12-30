/* ═══════════════════════════════════════════════════════════════════
   우산노트 1453 · 1장면 단계별 순차 재생 (검증용 샘플)
   · 0% → 100%: ① 병력·함대 이동 → ② 공성·포격 → ③ 함락, 영토 색 전환
   · 재생 전에는 제목·자막·설명·범례·핀·항로·영토색에서 결과를 감춘다. ROME.scene() 이 읽는 장면 글을 단계별 글로 바꿔 줄 뿐, 원본 DATA 는 건드리지 않는다
   · 품질 2단: 표준(2D 캔버스, 기본) / 풀 연출(siege-full.js, 고를 때만 내려받음)
   · 모든 그림은 진행률 하나로 정해진다. 되감기·건너뛰기·캡처가 언제나 같은 화면을 낸다
   ═══════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
var doc=document, root=doc.documentElement, BASE=(function(){ var s=doc.currentScript&&doc.currentScript.src||''; return s.replace(/[^\/]*$/,''); })();
var RAD=Math.PI/180, SC=0, LSQ='usannote_siege_quality_v1';
var DUR={std:36,full:72}, A2=.335, A3=.797, FALL=.843, GEND=.99;   /* 단계 경계 */
function clamp(v,a,b){ return v<a?a:(v>b?b:v); } function mix(a,b,k){ return a+(b-a)*k; } function ss(a,b,x){ x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); } function hash(a,b){ var x=Math.sin(a*127.1+(b||0)*311.7)*43758.5453; return x-Math.floor(x); }
var S={p:0, playing:false, q:'std', gate:true, step:-1, cam:true, scene:0, started:false, ready:false, full:null, fullBusy:false, tour:false, fps:[], hinted:false, reduce:false, hold:false};
try{ S.reduce=!!matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
try{ if(localStorage.getItem(LSQ)==='full') S.q='full'; }catch(e){}
var qs=new URLSearchParams(location.search); if(qs.get('siege')==='full'||qs.get('siege')==='std') S.q=qs.get('siege');
root.classList.add('sg-pre');

/* ═ 문구 5개국어 ═  st: [시작 진행률, 날짜, 자막] */
var AT=[0,.10,.195,.268,.345,.418,.50,.602,.655,.735,.797,.843,.925];
var L={
ko:{as:'총공격',ph:['병력·함대 이동','공성·포격','함락, 영토 색 전환'],std:'표준',full:'풀 연출',q:'연출 품질',play:'재생',pause:'일시정지',again:'처음부터 다시 보기',skip:'건너뛰고 결과 보기',track:'재생 위치',load:'풀 연출을 불러오는 중',fail:'이 기기에서는 풀 연출을 열 수 없어 표준으로 이어집니다',slow:'화면이 끊기면 [표준]으로 바꿔 보세요',
  title:'1453 콘스탄티노폴리스 — 성벽을 사이에 둔 두 제국',chip:'공방전',tag:'1453',exam:'재생이 끝나면 핵심 정리가 열립니다.',link:'재생이 끝나면 다음 장면을 안내합니다.',pin:'콘스탄티노폴리스',lg:['오스만 제국','비잔티움(동로마)의 수도','오스만 조공·미병합 지역'],
  f:[['수비','약 7,000~8,000명'],['공격','약 6만~10만 명(추정)'],['대포','우르반 대포. 길이 약 9m, 포탄 약 500kg']],
  m:{edi:'에디르네',gal:'갈리폴리',his:'루멜리히사리 1452',con:'콘스탄티노폴리스',army:'오스만 본군',ana:'아나톨리아군',fleet:'오스만 함대',horn:'금각만',bos:'보스포루스',mar:'마르마라해',gt:'갈라타',chain:'쇠사슬',camp:'술탄 본영',urb:'우르반 대포',wall:'테오도시우스 성벽',haul:'4.22 육로 이동',brk:'성벽 붕괴',black:'흑해',aeg:'에게해'},
  st:[['1453년 봄','1453년 봄. 오스만의 군대와 함대가 콘스탄티노폴리스로 향한다.'],['1453년 봄','메흐메트 2세의 군대, 추정 6만~10만 명이 성벽을 향해 행군한다.'],['1453년 봄','함대는 마르마라해를 지나 보스포루스로 들어간다. 해협은 이미 루멜리히사리 요새가 지키고 있다.'],['4월 6일','포위가 시작된다. 성을 지키는 병력은 약 7,000~8,000명.'],['4월','길이 약 9m의 우르반 대포가 불을 뿜는다. 포탄 하나가 약 500kg이다.'],['4월','거대한 돌 포탄이 천 년을 버틴 성벽을 두드린다.'],['4월','포격이 이어진다. 수비군은 무너진 자리를 메우며 버틴다.'],['4월','금각만 입구는 쇠사슬로 막혀 있다. 바다에서도 포격이 오간다.'],['4월 22일','함선 70여 척이 언덕을 넘어, 육로로 금각만에 들어간다.'],['5월','성벽 한가운데가 무너지기 시작한다.'],['5월 29일','새벽, 총공격이 시작된다.'],['5월 29일','포위 53일째, 콘스탄티노폴리스가 함락된다.'],['5월 29일 이후','오스만이 해협의 관문을 쥐면서 지도의 색이 바뀐다.']]},
en:{as:'General assault',ph:['Troops and fleets','Siege and bombardment','The fall'],std:'Standard',full:'Cinematic',q:'Quality',play:'Play',pause:'Pause',again:'Watch again from the start',skip:'Skip to the outcome',track:'Playback position',load:'Loading the cinematic version',fail:'This device cannot open the cinematic version, so Standard continues',slow:'If playback stutters, try [Standard]',
  title:'1453 Constantinople — two empires, one wall',chip:'The siege',tag:'1453',exam:'The key takeaway opens when playback ends.',link:'The next scene is introduced when playback ends.',pin:'Constantinople',lg:['Ottoman Empire','Byzantine capital','Tributary or not yet annexed'],
  f:[['Defenders','about 7,000–8,000'],['Attackers','about 60,000–100,000 (estimate)'],['Cannon','Urban’s great gun: about 9 m long, shot of about 500 kg']],
  m:{edi:'Edirne',gal:'Gallipoli',his:'Rumeli Hisarı 1452',con:'Constantinople',army:'Main army',ana:'Anatolian army',fleet:'Ottoman fleet',horn:'Golden Horn',bos:'Bosphorus',mar:'Sea of Marmara',gt:'Galata',chain:'Chain',camp:'Sultan’s camp',urb:'Urban’s cannon',wall:'Theodosian Walls',haul:'Apr 22 overland',brk:'Breach',black:'Black Sea',aeg:'Aegean'},
  st:[['Spring 1453','Spring 1453. The Ottoman army and fleet set out for Constantinople.'],['Spring 1453','The army of Mehmed II, an estimated 60,000 to 100,000 men, marches on the walls.'],['Spring 1453','The fleet crosses the Sea of Marmara into the Bosphorus, where Rumeli Hisarı already guards the strait.'],['April 6','The siege begins. About 7,000 to 8,000 men hold the city.'],['April','Urban’s cannon, about 9 m long, opens fire. One shot weighs about 500 kg.'],['April','Huge stone balls pound walls that have stood for a thousand years.'],['April','The bombardment goes on. The defenders fill each gap and hold.'],['April','A chain closes the Golden Horn. Guns answer each other across the water.'],['April 22','Some 70 ships cross the hill overland and enter the Golden Horn.'],['May','The middle of the wall begins to give way.'],['May 29','Before dawn, the general assault begins.'],['May 29','On the 53rd day of the siege, Constantinople falls.'],['After May 29','The Ottomans now hold the gate of the straits, and the map changes colour.']]},
ja:{as:'総攻撃',ph:['軍勢と艦隊の移動','攻城と砲撃','陥落、領土の色が変わる'],std:'標準',full:'フル演出',q:'演出の品質',play:'再生',pause:'一時停止',again:'最初からもう一度',skip:'結果まで飛ばす',track:'再生位置',load:'フル演出を読み込み中',fail:'この端末ではフル演出を開けないため、標準で続けます',slow:'動きが重いときは[標準]に切り替えてください',
  title:'1453 コンスタンティノープル — 城壁をはさんだ二つの帝国',chip:'攻防戦',tag:'1453',exam:'再生が終わると要点が開きます。',link:'再生が終わると次の場面を案内します。',pin:'コンスタンティノープル',lg:['オスマン帝国','ビザンツ(東ローマ)の都','貢納国・未併合の地域'],
  f:[['守備','約7,000〜8,000人'],['攻撃','約6万〜10万人(推定)'],['大砲','ウルバン砲。長さ約9m、砲弾約500kg']],
  m:{edi:'エディルネ',gal:'ガリポリ',his:'ルメリ・ヒサル 1452',con:'コンスタンティノープル',army:'オスマン本軍',ana:'アナトリア軍',fleet:'オスマン艦隊',horn:'金角湾',bos:'ボスポラス海峡',mar:'マルマラ海',gt:'ガラタ',chain:'鎖',camp:'スルタン本営',urb:'ウルバン砲',wall:'テオドシウスの城壁',haul:'4.22 陸路で移動',brk:'城壁崩壊',black:'黒海',aeg:'エーゲ海'},
  st:[['1453年春','1453年春。オスマンの軍勢と艦隊がコンスタンティノープルへ向かう。'],['1453年春','メフメト2世の軍、推定6万〜10万人が城壁を目指して進む。'],['1453年春','艦隊はマルマラ海を抜けてボスポラス海峡へ。海峡はすでにルメリ・ヒサル要塞が押さえている。'],['4月6日','包囲が始まる。城を守る兵は約7,000〜8,000人。'],['4月','長さ約9mのウルバン砲が火を噴く。砲弾は一発およそ500kg。'],['4月','巨大な石弾が、千年耐えた城壁を打つ。'],['4月','砲撃は続く。守備側は崩れた箇所をふさいで持ちこたえる。'],['4月','金角湾の入り口は鎖で閉ざされている。海の上でも砲火が交わる。'],['4月22日','70隻あまりの船が丘を越え、陸路で金角湾に入る。'],['5月','城壁の中央が崩れ始める。'],['5月29日','夜明け前、総攻撃が始まる。'],['5月29日','包囲53日目、コンスタンティノープルが陥落する。'],['5月29日以降','オスマンが海峡の門を握り、地図の色が変わる。']]},
'zh-TW':{as:'總攻',ph:['軍隊與艦隊移動','攻城與砲擊','陷落，領土變色'],std:'標準',full:'完整演出',q:'演出品質',play:'播放',pause:'暫停',again:'從頭再看一次',skip:'跳到結果',track:'播放位置',load:'正在載入完整演出',fail:'此裝置無法開啟完整演出，將以標準模式繼續',slow:'若畫面不順，可改用[標準]',
  title:'1453 君士坦丁堡 — 一牆之隔的兩個帝國',chip:'攻防戰',tag:'1453',exam:'播放結束後會顯示重點整理。',link:'播放結束後會介紹下一個場景。',pin:'君士坦丁堡',lg:['鄂圖曼帝國','拜占庭(東羅馬)首都','納貢國與尚未併入地區'],
  f:[['守軍','約7,000～8,000人'],['攻方','約6萬～10萬人(估計)'],['大砲','烏爾班大砲，長約9公尺，砲彈約500公斤']],
  m:{edi:'埃迪爾內',gal:'加里波利',his:'魯梅利堡壘 1452',con:'君士坦丁堡',army:'鄂圖曼主力',ana:'安納托利亞軍',fleet:'鄂圖曼艦隊',horn:'金角灣',bos:'博斯普魯斯',mar:'馬摩拉海',gt:'加拉達',chain:'鐵鍊',camp:'蘇丹本營',urb:'烏爾班大砲',wall:'狄奧多西城牆',haul:'4.22 陸路拖船',brk:'城牆崩塌',black:'黑海',aeg:'愛琴海'},
  st:[['1453年春','1453年春，鄂圖曼的軍隊與艦隊向君士坦丁堡進發。'],['1453年春','穆罕默德二世的大軍估計有6萬至10萬人，向城牆推進。'],['1453年春','艦隊穿過馬摩拉海進入博斯普魯斯，魯梅利堡壘早已扼守海峽。'],['4月6日','圍城開始。守城兵力約7,000至8,000人。'],['4月','長約9公尺的烏爾班大砲開火，一枚砲彈重約500公斤。'],['4月','巨大的石彈轟擊屹立千年的城牆。'],['4月','砲擊持續不斷，守軍一面填補缺口，一面堅守。'],['4月','鐵鍊封住金角灣入口，海面上也砲火交織。'],['4月22日','70餘艘船艦翻越山丘，由陸路進入金角灣。'],['5月','城牆中段開始崩塌。'],['5月29日','黎明前，總攻開始。'],['5月29日','圍城第53天，君士坦丁堡陷落。'],['5月29日之後','鄂圖曼掌握了海峽門戶，地圖的顏色隨之改變。']]},
'zh-CN':{as:'总攻',ph:['军队与舰队移动','攻城与炮击','陷落，领土变色'],std:'标准',full:'完整演出',q:'演出质量',play:'播放',pause:'暂停',again:'从头再看一次',skip:'跳到结果',track:'播放位置',load:'正在加载完整演出',fail:'此设备无法打开完整演出，将以标准模式继续',slow:'如果画面卡顿，可改用[标准]',
  title:'1453 君士坦丁堡 — 一墙之隔的两个帝国',chip:'攻防战',tag:'1453',exam:'播放结束后会显示要点整理。',link:'播放结束后会介绍下一个场景。',pin:'君士坦丁堡',lg:['奥斯曼帝国','拜占庭(东罗马)首都','纳贡国与尚未并入地区'],
  f:[['守军','约7,000～8,000人'],['攻方','约6万～10万人(估计)'],['大炮','乌尔班大炮，长约9米，炮弹约500公斤']],
  m:{edi:'埃迪尔内',gal:'加里波利',his:'鲁梅利堡垒 1452',con:'君士坦丁堡',army:'奥斯曼主力',ana:'安纳托利亚军',fleet:'奥斯曼舰队',horn:'金角湾',bos:'博斯普鲁斯',mar:'马尔马拉海',gt:'加拉达',chain:'铁链',camp:'苏丹本营',urb:'乌尔班大炮',wall:'狄奥多西城墙',haul:'4.22 陆路拖船',brk:'城墙崩塌',black:'黑海',aeg:'爱琴海'},
  st:[['1453年春','1453年春，奥斯曼的军队与舰队向君士坦丁堡进发。'],['1453年春','穆罕默德二世的大军估计有6万至10万人，向城墙推进。'],['1453年春','舰队穿过马尔马拉海进入博斯普鲁斯，鲁梅利堡垒早已扼守海峡。'],['4月6日','围城开始。守城兵力约7,000至8,000人。'],['4月','长约9米的乌尔班大炮开火，一枚炮弹重约500公斤。'],['4月','巨大的石弹轰击屹立千年的城墙。'],['4月','炮击持续不断，守军一面填补缺口，一面坚守。'],['4月','铁链封住金角湾入口，海面上也炮火交织。'],['4月22日','70余艘船舰翻越山丘，由陆路进入金角湾。'],['5月','城墙中段开始崩塌。'],['5月29日','黎明前，总攻开始。'],['5月29日','围城第53天，君士坦丁堡陷落。'],['5月29日之后','奥斯曼掌握了海峡门户，地图的颜色随之改变。']]}};
/* '6만~10만' 같은 범위가 줄 끝에서 갈라지지 않게 한다 */
Object.keys(L).forEach(function(k){ L[k].st.forEach(function(x){ x[1]=x[1].replace(/([^\s])([~〜～–])(?=[^\s])/g,'$1\u2060$2\u2060'); }); });
function T(l){ return L[l||root.getAttribute('lang')||'ko']||L.ko; }
function stepAt(p){ var k=0; for(var i=0;i<AT.length;i++) if(p>=AT[i]) k=i; return k; }
function phaseAt(p){ return p<A2?0:(p<A3?1:2); }

/* ═ 스포일러 문: 장면 글을 지금까지 공개된 만큼만 ═ */
function gate(i,lang,O){
  if(i!==SC||!S.gate||!O) return null;
  var t=T(lang), k=stepAt(S.p), M={}, f; for(f in O) M[f]=O[f];
  var fell=S.p>=FALL, C=t.st[k];
  M.title=fell&&lang==='ko'?O.title:t.title; M.headline=C[0]+' · '+C[1]; M.lede=C[1]; M.chip=t.chip; M.tagYear=t.tag;
  M.points=t.st.slice(0,k).map(function(x){ return x[0]+' — '+x[1]; }); if(!M.points.length) M.points=[t.st[0][1]];
  M.facts=t.f.slice(0,S.p>=A2?3:(S.p>=.268?2:1)); M.exam=t.exam; M.link=t.link; M.quote=null;
  M.legend=[['ott',t.lg[0]],['byz',t.lg[1]]]; if(BUFON()) M.legend.push(['buf',t.lg[2]]); M.labels=[]; M.step=t.pin;
  var P=O.pins[0], n={}; for(f in P) n[f]=P[f]; n.name=C[1]; n.short=t.pin+' 1453'; n.exam=C[1]; n.link=t.exam; n.yearTxt=C[0]; n.people=''; n.place=t.pin; M.pins=[n];
  return M;
}

/* ═ 3D 지구본에 넘기는 무대 정보 ═ */
var ANCH={Turkey:[33,39],Greece:[22.5,39.3],Bulgaria:[25.3,42.7],'North Macedonia':[21.7,41.6],Serbia:[20.9,44],'Bosnia and Herz.':[17.8,44.2],Montenegro:[19.3,42.8],Albania:[20.1,41.1],Kosovo:[20.9,42.6]};
/* 1453년에 아직 병합되지 않은 곳(세르비아 1459 · 코소보 1455 · 보스니아 1463 · 알바니아 1478~79 · 몬테네그로 1496~99): 장면 자료에서 'buf' 로 표시된 곳은 물들이지 않고 빗금으로 둔다 */
function keyOf(n){ var z=window.ROME&&ROME.SCENES&&ROME.SCENES[SC]; return z&&z.regions?z.regions[n]:null; }
function BUFON(){ return keyOf('Serbia')==='buf'; }
var BUF={c0:[.070,.034,.012],c1:[.330,.160,.066],mix:.42,alpha:.66,line:[1.00,.70,.44,.70],bw:1.1};
var CITY=[28.98,41.01];
function uv(lon,lat){ var p=lat*RAD,l=lon*RAD,c=Math.cos(p); return [c*Math.sin(l),Math.sin(p),c*Math.cos(l)]; }
var CU=uv(CITY[0],CITY[1]);
/* 풀 연출은 3D 부감에서 색이 먼저 번지고, 지구본이 이어받는다 */
function W0(){ return S.q==='full'?[.958,.029,1.05]:[.922,.063,1.55]; }
function waveR(){ var w=W0(); return S.p<w[0]?0:mix(0,.30,Math.pow(clamp((S.p-w[0])/w[1],0,1),w[2])); }
var PRE={c0:[.052,.014,.011],c1:[.165,.055,.040],mix:.34,alpha:.70,line:[.86,.42,.34,.50],bw:1.1};
window.USAN_STAGE={ on:function(i){ return i===SC&&S.gate; },
  wave:function(){ return {o:CU,r:waveR(),k:S.p<W0()[0]?0:(S.q==='full'?1.35:.75)*(1-ss(.980,.989,S.p))}; },
  region:function(nm,key){ return key==='ott'?PRE:(key==='buf'?BUF:null); },
  passed:function(nm){ var a=ANCH[nm]; if(!a) return 0; var u=uv(a[0],a[1]), d=Math.hypot(u[0]-CU[0],u[1]-CU[1],u[2]-CU[2]); return ss(-.02,.02,waveR()-d); },
  lane:function(){ return {a:0,h:0}; } };

/* ═ 투영: 3D 지구본 / 2D 지도 ═ */
var box,cv,cx,W=0,H=0,DPR=1,svg,G3;
function is3d(){ return root.classList.contains('globe-on'); }
function proj(lon,lat){ if(is3d()&&G3&&G3.sg) return G3.sg.proj(lon,lat);
  var m=svg.getScreenCTM(); if(!m) return {x:-99,y:-99,f:0}; var x=(lon+150)*3, y=(62-lat)*3, X=m.a*x+m.c*y+m.e, Y=m.b*x+m.d*y+m.f, r=box.getBoundingClientRect();
  if(root.classList.contains('ux-land')) return {x:Y-r.top,y:r.right-X,f:1}; return {x:X-r.left,y:Y-r.top,f:1}; }
/* 화면 비율에 맞춘 카메라: 반폭·반높이(도) → 거리 */
var CAM=[[0,26.2,39.9,5.4,3.6],[.05,26.6,40.2,4.6,3.0],[.12,27.7,40.85,2.35,1.35],[.24,28.0,40.85,1.95,1.05],[A2,28.85,41.0,.80,.52]];
var CAMB=[[.90,28.9,41.0,1.7,1.1],[.925,27.0,40.9,6.0,4.0],[.955,24.2,40.4,12.5,8.2],[.99,21.5,40.0,15,10]];
function camAt(p){ var K=p<.6?CAM:CAMB, i=0; if(S.q==='full') K=p<.6?[[0,26.2,39.9,5.4,3.6],[.055,28.7,40.98,1.15,.75]]:[[.955,28.9,41.0,2.4,1.6],[.972,25.6,40.7,9,6],[.99,21.5,40.0,15,10]]; while(i<K.length-2&&K[i+1][0]<p) i++; var a=K[i],b=K[Math.min(i+1,K.length-1)],k=ss(a[0],b[0],p); return a.map(function(v,j){ return j<3?mix(v,b[j],k):Math.exp(mix(Math.log(v),Math.log(b[j]),k)); }); }
function applyCam(p){ if(!S.cam||!W) return; var c=camAt(p); c[2]+=c[4]*.26*(1-ss(.955,.99,p)); var v=G3&&G3.sg?G3.sg.view():{W:W,H:H,pad:0}, asp=v.W/v.H, hw=c[3]*Math.cos(c[2]*RAD)*RAD, hh=c[4]*RAD, d=1+Math.max(hh,hw/asp)/.268;
  if(is3d()&&G3) G3.still({cam:[c[1],c[2],clamp(d,1.05,4.4)],safe:root.classList.contains('mv2')?0:.12});
  else if(!is3d()&&S.gate){ var w=c[3]*2*3, h=c[4]*2*3, m=svg.getAttribute('preserveAspectRatio')||'', a=W/H; if(w/h<a) w=h*a; else h=w/a; svg.setAttribute('viewBox',[((c[1]+150)*3-w/2).toFixed(3),((62-c[2])*3-h*.47).toFixed(3),w.toFixed(3),h.toFixed(3)].join(' ')); } }

/* ═ 표준 그림 ═ */
var C={ott:'#ff6f61',ottD:'#c23a2e',byz:'#b98cff',gold:'#f0c667',ink:'#f3ecdd',nav:'rgba(8,14,26,.86)',sea:'#0b2136'};
function font(px,w){ cx.font=(w||700)+' '+px+'px "Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",system-ui,sans-serif'; }
function text(s,x,y,px,col,al,w){ font(px,w); cx.textAlign=al||'center'; cx.textBaseline='middle'; cx.lineJoin='round'; cx.lineWidth=px*.30; cx.strokeStyle='rgba(4,8,16,.88)'; cx.strokeText(s,x,y); cx.fillStyle=col||C.ink; cx.fillText(s,x,y); }
function rr(x,y,w,h,r){ cx.beginPath(); cx.moveTo(x+r,y); cx.arcTo(x+w,y,x+w,y+h,r); cx.arcTo(x+w,y+h,x,y+h,r); cx.arcTo(x,y+h,x,y,r); cx.arcTo(x,y,x+w,y,r); cx.closePath(); }
function icon(k,x,y,r,col){ cx.save(); cx.translate(x,y); cx.scale(r/10,r/10); cx.strokeStyle=cx.fillStyle=col; cx.lineWidth=1.5; cx.lineCap=cx.lineJoin='round'; cx.beginPath();
  if(k==='army'){ cx.moveTo(-3.8,-4.6); cx.lineTo(3.0,-4.6); cx.lineTo(3.0,-.2); cx.quadraticCurveTo(2.8,3.4,-.4,5.2); cx.quadraticCurveTo(-3.6,3.4,-3.8,-.2); cx.closePath(); cx.stroke(); cx.beginPath(); cx.moveTo(5.4,5.4); cx.lineTo(5.4,-6.4); cx.stroke(); cx.beginPath(); cx.moveTo(5.4,-7.4); cx.lineTo(6.6,-4.8); cx.lineTo(4.2,-4.8); cx.closePath(); cx.fill(); cx.beginPath(); cx.moveTo(-.4,-2.6); cx.lineTo(-.4,2.6); cx.stroke(); }
  else if(k==='ship'){ cx.moveTo(-6,2.2); cx.lineTo(6.2,2.2); cx.lineTo(4,5.2); cx.lineTo(-4.2,5.2); cx.closePath(); cx.fill(); cx.beginPath(); cx.moveTo(0,1); cx.lineTo(0,-6.6); cx.stroke(); cx.beginPath(); cx.moveTo(-1.2,-6); cx.quadraticCurveTo(-6,-1.6,-5.2,.6); cx.lineTo(-1.2,.6); cx.closePath(); cx.fill(); cx.beginPath(); cx.moveTo(1.4,-4.2); cx.quadraticCurveTo(4.8,-1.6,4.4,.6); cx.lineTo(1.4,.6); cx.closePath(); cx.stroke(); }
  else if(k==='gun'){ cx.save(); cx.rotate(-.35); cx.fillRect(-4.4,-2,9.6,3.4); cx.restore(); cx.beginPath(); cx.arc(-1.6,3,2.7,0,7); cx.stroke(); }
  else if(k==='fort'){ cx.moveTo(-5,5); cx.lineTo(-5,-4); cx.lineTo(-3,-4); cx.lineTo(-3,-2); cx.lineTo(-1,-2); cx.lineTo(-1,-4); cx.lineTo(1,-4); cx.lineTo(1,-2); cx.lineTo(3,-2); cx.lineTo(3,-4); cx.lineTo(5,-4); cx.lineTo(5,5); cx.closePath(); cx.stroke(); }
  cx.restore(); }
function token(k,x,y,r,col,a){ cx.save(); cx.globalAlpha*=a==null?1:a; cx.shadowColor='rgba(0,0,0,.6)'; cx.shadowBlur=r*.7; cx.shadowOffsetY=r*.18; cx.beginPath(); cx.arc(x,y,r,0,7); cx.fillStyle='#0d1626'; cx.fill(); cx.shadowColor='transparent'; cx.lineWidth=Math.max(1.6,r*.15); cx.strokeStyle=col; cx.stroke(); icon(k,x,y,r*.88,col); cx.restore(); }
/* 자라나는 화살표. P: 화면 좌표, k: 0~1 */
function curve(P,n){ var o=[],N=P.length; for(var i=0;i<N-1;i++){ var a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(N-1,i+2)]; for(var j=0;j<n;j++){ var t=j/n,t2=t*t,t3=t2*t; o.push([.5*(2*b[0]+(c[0]-a[0])*t+(2*a[0]-5*b[0]+4*c[0]-d[0])*t2+(3*b[0]-a[0]-3*c[0]+d[0])*t3),.5*(2*b[1]+(c[1]-a[1])*t+(2*a[1]-5*b[1]+4*c[1]-d[1])*t2+(3*b[1]-a[1]-3*c[1]+d[1])*t3)]); } } o.push(P[N-1]); return o; }
function cut(P,k){ var L=[0],i; for(i=1;i<P.length;i++) L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])); var m=L[L.length-1]*k,o=[P[0]]; for(i=1;i<P.length;i++){ if(L[i]<=m) o.push(P[i]); else { var q=(m-L[i-1])/((L[i]-L[i-1])||1); o.push([mix(P[i-1][0],P[i][0],q),mix(P[i-1][1],P[i][1],q)]); break; } } o.len=m; o.tot=L[L.length-1]; return o; }
function arrow(P,k,col,w,dash,head){ if(k<=.004) return null; var Q=cut(P,k), e=Q[Q.length-1], b=Q[Math.max(0,Q.length-4)], a=Math.atan2(e[1]-b[1],e[0]-b[0]); cx.save(); cx.lineCap='round'; cx.lineJoin='round'; function tr(){ cx.beginPath(); Q.forEach(function(p,i){ i?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1]); }); }
  tr(); cx.strokeStyle='rgba(5,10,20,.62)'; cx.lineWidth=w+3.2; cx.stroke(); if(dash) cx.setLineDash(dash); tr(); var g=cx.createLinearGradient(P[0][0],P[0][1],e[0],e[1]); g.addColorStop(0,col+'55'); g.addColorStop(.6,col); cx.strokeStyle=g; cx.lineWidth=w; cx.stroke(); cx.setLineDash([]);
  if(head!==false){ cx.translate(e[0],e[1]); cx.rotate(a); cx.beginPath(); cx.moveTo(w*2.6,0); cx.lineTo(-w*1.5,w*1.9); cx.lineTo(-w*.6,0); cx.lineTo(-w*1.5,-w*1.9); cx.closePath(); cx.fillStyle=col; cx.strokeStyle='rgba(5,10,20,.6)'; cx.lineWidth=1.4; cx.stroke(); cx.fill(); } cx.restore(); e.a=a; return e; }
function posAt(P,k){ var Q=cut(P,clamp(k,0,1)); return Q[Q.length-1]; }

/* ① 지구본 위 이동 */
var RT=[ {k:'army',m:'army',o:[-14,-24,'right'],a:.030,b:.285,ll:[[26.56,41.68],[27.10,41.52],[27.70,41.22],[28.20,41.10],[28.74,41.055]]},
         {k:'ship',m:'fleet',o:[-4,27,'center'],a:.060,b:.315,ll:[[26.70,40.42],[27.25,40.62],[28.00,40.80],[28.70,40.90],[28.98,40.93],[29.03,41.00]]},
         {k:'army',m:'ana',o:[-6,-26,'right'],a:.120,b:.315,ll:[[29.95,40.62],[29.55,40.93],[29.20,41.06],[29.03,41.16],[28.86,41.135]]} ];
function place(id,lon,lat,k,col,dx,dy,al,r){ var q=proj(lon,lat); if(!q.f||q.x<-40||q.x>W+40||q.y<-20||q.y>H+20) return; var u=U(); token(k,q.x,q.y,r*u,col); text(T().m[id],q.x+dx*u,q.y+dy*u,12.5*u,col===C.byz?'#dcc6ff':C.ink,al); }
function U(){ return clamp(Math.min(W,H)/560,.80,1.35); }
function drawMove(p,a){ if(a<=.01) return; cx.save(); cx.globalAlpha=a; var t=T(),u=U(), portrait=W<H*.8;
  RT.forEach(function(r,i){ var P=curve(r.ll.map(function(q){ var o=proj(q[0],q[1]); return [o.x,o.y]; }),14), k=ss(0,1,clamp((p-r.a)/(r.b-r.a),0,1)); k=clamp((p-r.a)/(r.b-r.a),0,1); k=k*(1-.18*(1-k)); var col=i===2?'#ff9a7a':C.ott; arrow(P,1,'#ff6f61',1.1*u,[2,7],false&&0); cx.globalAlpha=a; if(p>r.a){ var e=arrow(P,k,col,4.2*u); if(e){ var n=r.k==='army'?3:3; for(var j=n;j>=1;j--){ var b=posAt(P,k-j*.075); if(k-j*.075>0) token(r.k,b[0],b[1],8.5*u,col,.35+.12*(n-j)); } token(r.k,e[0],e[1],13.5*u,col); font(13*u); var tw=cx.measureText(t.m[r.m]).width, al0=k>.5?r.o[2]:'center', lx=e[0]+r.o[0]*u*(k>.5?1:0); lx=al0==='right'?clamp(lx,tw+8,W-8):clamp(lx,tw/2+8,W-tw/2-8); text(t.m[r.m],lx,e[1]+(k>.5?r.o[1]:-25)*u,13*u,'#ffd9d0',k>.5?r.o[2]:'center'); } } });
  place('edi',26.56,41.68,'fort',C.gold,0,-18,'center',8); place('gal',26.70,40.42,'fort',C.gold,0,19,'center',8); if(p>.17&&p<(W<560?.21:.265)) place('his',29.056,41.085,'fort',C.gold,13,-4,'left',7);
  var c=proj(CITY[0]-.02,CITY[1]+.005), pu=(p*DUR.std/1.8)%1; cx.beginPath(); cx.arc(c.x,c.y,(12+20*pu)*u,0,7); cx.strokeStyle='rgba(185,140,255,'+(.6*(1-pu))+')'; cx.lineWidth=2; cx.stroke(); token('fort',c.x,c.y,13*u,C.byz); text(t.m.con,c.x,c.y+29*u,15*u,'#e3d2ff','center',800);
  if(p<.12){ cx.globalAlpha=a*(1-ss(.07,.12,p))*.6; var b1=proj(31.5,42.6),b2=proj(25.2,39.2); text(t.m.black,b1.x,b1.y,13*u,'#8fb4d6'); text(t.m.aeg,b2.x,b2.y,12*u,'#8fb4d6'); } var mm=proj(28.1,40.68); cx.globalAlpha=a*.7*ss(.03,.1,p)*(W<560?1-ss(.15,.19,p):1); text(t.m.mar,mm.x,mm.y,12.5*u,'#8fb4d6'); cx.restore(); }

/* ② 작전도: 풀 연출과 같은 지형 좌표 */
var GEO=null,TM=null,WP=null,BR,SB;
function geo(){ if(GEO) return GEO; var g=window.SIEGE_GEO,x=g.xz; GEO={eu:g.europe.map(x),as:g.asia.map(x),wall:g.wall.map(x),city:g.city.map(x),chain:g.chain.map(x),haul:g.haul.map(x),his:x(g.hisar),gal:g.galata.map(x),hag:x(g.hagia)}; BR=x(g.breach); WP=curve(GEO.wall,8); var L=[0]; for(var i=1;i<WP.length;i++) L.push(L[i-1]+Math.hypot(WP[i][0]-WP[i-1][0],WP[i][1]-WP[i-1][1])); WP.L=L; var bd=1e9; WP.forEach(function(p,i){ var d=Math.hypot(p[0]-BR[0],p[1]-BR[1]); if(d<bd){ bd=d; SB=L[i]; } }); return GEO; }
function wallAt(s,d){ var i=1; while(i<WP.L.length-1&&WP.L[i]<s) i++; var a=WP[i-1],b=WP[i],l=WP.L[i]-WP.L[i-1]||1,k=clamp((s-WP.L[i-1])/l,0,1),tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l; return [mix(a[0],b[0],k)+tz*(d||0),mix(a[1],b[1],k)-tx*(d||0)]; }
/* 땅 그림(기복 음영)은 한 번만 굽는다 */
var TB={x:-112,z:-98,w:224,h:196};
function terrain(){ if(TM) return TM; geo(); var n=440,m=Math.round(n*TB.h/TB.w),c=doc.createElement('canvas'); c.width=n;c.height=m; var g=c.getContext('2d'),I=g.createImageData(n,m),h=new Float32Array(n*m);
  function vn(x,y){ var a=Math.floor(x),b=Math.floor(y),fx=x-a,fy=y-b; fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy); return mix(mix(hash(a,b),hash(a+1,b),fx),mix(hash(a,b+1),hash(a+1,b+1),fx),fy); }
  var hl=[[21,7,2,5],[13,7,1.7,5],[7,-1,2,5],[-4,-6,2.1,5.5],[-2,-14,1.9,4.5],[-15,-15,2.1,5],[-19,11,1.9,6],[16,-20,2.6,7],[29,-30,3.6,9],[12,-36,3.4,10],[-6,-46,3,9],[-62,-7,1.3,9],[70,-10,3.2,10],[62,-40,4,14],[38,-56,4,12]],i,j;
  for(j=0;j<m;j++)for(i=0;i<n;i++){ var x=TB.x+TB.w*i/n,z=TB.z+TB.h*j/m,v=vn(x*.09,z*.09)*2.0+vn(x*.25,z*.25)*.7+vn(x*.7,z*.7)*.22; hl.forEach(function(q){ v+=q[2]*1.3*Math.exp(-((x-q[0])*(x-q[0])+(z-q[1])*(z-q[1]))/(2*q[3]*q[3])); }); h[j*n+i]=v; }
  for(j=0;j<m;j++)for(i=0;i<n;i++){ var k=j*n+i,dx=h[k]-h[j*n+Math.min(n-1,i+1)],dy=h[k]-h[Math.min(m-1,j+1)*n+i],s=clamp(1+(-dx*.8-dy*.8)*2.1,.45,1.75),v0=.80+.05*h[k]; I.data[k*4]=62*s*v0;I.data[k*4+1]=60*s*v0;I.data[k*4+2]=50*s*v0;I.data[k*4+3]=255; } g.putImageData(I,0,0); return TM=c; }
var TV={x:0,z:0,s:6};
function tx(p){ return [W/2+(p[0]-TV.x)*TV.s, H*TV.cy+(p[1]-TV.z)*TV.s]; }
/* 구도: [진행률, 중심x, 중심z, 반폭, 반높이] */
var TC=[[.33,4,-4,50,34],[.39,-6,-2,40,28],[.45,-22,-5,28,19],[.585,-22,-5,26,18],[.625,28,-7,20,14],[.655,24,-16,20,14],[.72,14,-17,20,14],[.765,-23,-7,22,15],[.80,-21,-7,23,16],[.86,-2,-2,33,24],[.915,4,-4,52,36]];
function tview(p){ var i=0; while(i<TC.length-2&&TC[i+1][0]<p) i++; var a=TC[i],b=TC[i+1],k=ss(a[0],b[0],p); if(!S.cam){ a=b=[0,2,-4,46,34]; k=0; } var hw=mix(a[3],b[3],k),hh=mix(a[4],b[4],k),top=topPad(),bot=botPad(); TV.x=mix(a[1],b[1],k); TV.z=mix(a[2],b[2],k); TV.s=Math.min(W/2/hw,(H-top-bot)/2/hh)*(W<H*.8?1.18:1); TV.cy=(top+(H-top-bot)/2)/H; }
function path(P,close){ cx.beginPath(); P.forEach(function(q,i){ var o=tx(q); i?cx.lineTo(o[0],o[1]):cx.moveTo(o[0],o[1]); }); if(close) cx.closePath(); }
var EUc,ASc,CIc; 
function gunAt(i){ var q=[-23,-17,-12,-7.6,0,7.6,12,17,23][i]; return {s:SB+q,p:wallAt(SB+q,i===4?12.4:11.6),big:i===4}; }
function drawTac(p,a){ if(a<=.01) return; geo(); tview(p); var t=T(),m=t.m,u=U()*1.02,T0=p*DUR.std,s=TV.s; cx.save(); cx.globalAlpha=a;
  if(!EUc){ EUc=curve(GEO.eu.concat([GEO.eu[0]]),5); ASc=curve(GEO.as.concat([GEO.as[0]]),5); }
  var sg=cx.createRadialGradient(W/2,H*.45,0,W/2,H*.45,Math.max(W,H)*.75); sg.addColorStop(0,'#10395a'); sg.addColorStop(1,'#081a2d'); cx.fillStyle=sg; cx.fillRect(0,0,W,H);
  /* 얕은 바다 → 땅 */ cx.lineJoin='round'; [[11,'rgba(64,170,175,.035)'],[9,'rgba(64,170,175,.04)'],[7,'rgba(70,178,180,.045)'],[5.2,'rgba(74,186,186,.05)'],[3.6,'rgba(84,196,192,.06)'],[2.2,'rgba(96,206,200,.08)'],[1.1,'rgba(120,220,210,.12)']].forEach(function(q){ [EUc,ASc].forEach(function(P){ path(P); cx.lineWidth=q[0]*s; cx.strokeStyle=q[1]; cx.stroke(); }); });
  var tm=terrain(),o=tx([TB.x,TB.z]); [EUc,ASc].forEach(function(P){ cx.save(); path(P,true); cx.clip(); cx.fillStyle='#2c2b25'; cx.fillRect(0,0,W,H); cx.imageSmoothingEnabled=true; cx.drawImage(tm,o[0],o[1],TB.w*s,TB.h*s); cx.restore(); path(P); cx.lineWidth=1.5; cx.strokeStyle='rgba(222,205,160,.62)'; cx.stroke(); });
  /* 도시 영토: 자주색 → 틈에서부터 붉은색 */ var R=p<A3+.012?0:mix(0,78,Math.pow(clamp((p-A3-.012)/.080,0,1),1.2)),bq=tx(BR);
  cx.save(); path(GEO.city,true); cx.clip(); cx.fillStyle='rgba(122,70,200,.40)'; cx.fillRect(0,0,W,H); if(R>0){ var g=cx.createRadialGradient(bq[0],bq[1],Math.max(0,(R-7)*s),bq[0],bq[1],R*s); g.addColorStop(0,'rgba(226,62,46,.62)'); g.addColorStop(.72,'rgba(255,122,60,.80)'); g.addColorStop(1,'rgba(255,190,90,0)'); cx.globalCompositeOperation='source-over'; cx.beginPath(); cx.arc(bq[0],bq[1],R*s,0,7); cx.fillStyle='rgba(24,10,16,.55)'; cx.fill(); cx.fillStyle=g; cx.fill(); }
  /* 길과 집 */ cx.globalAlpha=a*.5; for(var i=0;i<150;i++){ var hx=mix(-28,27,hash(i,1)),hz=mix(-27,28,hash(i,2)),q=tx([hx,hz]); cx.fillStyle='rgba(238,222,190,.34)'; cx.fillRect(q[0],q[1],Math.max(1.4,.55*s),Math.max(1.2,.42*s)); } cx.restore(); cx.globalAlpha=a;
  path(GEO.city,true); cx.lineWidth=2; cx.strokeStyle=R>40?'rgba(255,140,110,.85)':'rgba(190,150,255,.80)'; cx.stroke();
  /* 성벽 */ var broke=ss(.735,.785,p), hb=4.2*broke, outer=ss(.60,.63,p)*3.2;
  [[0,Math.max(3,.62*s),hb],[2.4,Math.max(1.8,.34*s),Math.max(hb,outer)]].forEach(function(w,wi){ [[0,SB-w[2]],[SB+w[2],WP.L[WP.L.length-1]]].forEach(function(r){ var P=[]; for(var q=r[0];q<r[1];q+=1.2) P.push(wallAt(q,w[0])); P.push(wallAt(r[1],w[0])); path(P); cx.lineCap='butt'; cx.lineWidth=w[1]+2.4; cx.strokeStyle='rgba(10,8,6,.75)'; cx.stroke(); cx.lineWidth=w[1]; cx.strokeStyle=wi?'#a8977a':'#dcc9a3'; cx.stroke(); }); for(var q2=1.2;q2<WP.L[WP.L.length-1]-.5;q2+=3) if(Math.abs(q2-SB)>w[2]+.6){ var k=tx(wallAt(q2,w[0])),z=Math.max(wi?2.2:3.4,(wi?.55:.95)*s); cx.fillStyle='rgba(10,8,6,.7)'; cx.fillRect(k[0]-z/2-1.2,k[1]-z/2-1.2,z+2.4,z+2.4); cx.fillStyle=wi?'#b9a784':'#ecdcb6'; cx.fillRect(k[0]-z/2,k[1]-z/2,z,z); } });
  if(broke>0) for(i=0;i<26;i++){ var rs=SB+(hash(i,3)-.5)*2*hb,rd=(hash(i,4)-.45)*5*broke,rk=tx(wallAt(rs,rd)); cx.fillStyle=i%3?'#bfae8a':'#8f8068'; var rz=Math.max(2,(.35+.5*hash(i,5))*s*.8); cx.save(); cx.translate(rk[0],rk[1]); cx.rotate(hash(i,6)*3); cx.fillRect(-rz/2,-rz/2,rz,rz*.8); cx.restore(); }
  /* 쇠사슬·배치 */ var c0=tx(GEO.chain[0]),c1=tx(GEO.chain[1]); cx.setLineDash([4,3]); cx.lineWidth=3; cx.strokeStyle='#d9c48c'; cx.beginPath(); cx.moveTo(c0[0],c0[1]); cx.lineTo(c1[0],c1[1]); cx.stroke(); cx.setLineDash([]);
  /* 오스만 진영 */ var asl=ss(A3,A3+.05,p); for(i=0;i<9;i++){ var sq=4+i*6.4; if(sq>WP.L[WP.L.length-1]-3) continue; for(var r0=0;r0<2;r0++){ var near=Math.abs(sq-SB)<12,adv=near?asl:asl*.35,bp=wallAt(sq,(20+r0*7.5)*(1-adv)+(near?-6*r0:5)*adv),gx=near?mix(bp[0],BR[0]+(r0?6:12),adv*.9):bp[0],gz=near?mix(bp[1],BR[1]+(hash(i)-.5)*12,adv*.9):bp[1],k2=tx([gx,gz]),bw=Math.max(15,3.9*s),bh=Math.max(9,2.3*s); cx.save(); cx.translate(k2[0],k2[1]); rr(-bw/2,-bh/2,bw,bh,2.5); cx.fillStyle='rgba(150,34,26,.92)'; cx.fill(); cx.lineWidth=1.4; cx.strokeStyle='#ffb3a6'; cx.stroke(); cx.beginPath(); cx.moveTo(-bw/2,-bh/2); cx.lineTo(bw/2,bh/2); cx.moveTo(bw/2,-bh/2); cx.lineTo(-bw/2,bh/2); cx.lineWidth=1; cx.strokeStyle='rgba(255,190,176,.55)'; cx.stroke(); cx.restore(); } }
  /* 총공격 화살표 */ if(p>A3-.004){ var kA=ss(A3-.004,A3+.05,p); [[-1.4,[4,-2]],[0,[14,4]],[1.4,[2,-12]]].forEach(function(q){ var P=curve([wallAt(SB+q[0]*4,20),wallAt(SB+q[0]*1.8,7),wallAt(SB+q[0]*.7,-1),q[1]].map(tx),12); arrow(P,kA,'#ffb06a',4.4*u); }); }
  /* 포대와 포탄 */ var fire=p>.345&&p<A3+.01, fk=ss(.335,.36,p); for(i=0;i<9;i++){ var gn=gunAt(i),k3=tx(gn.p); if(fire) for(var n=0;n<(gn.big?2:3);n++){ var per=gn.big?4.2:2.5+hash(i,7)*.8,ph=T0/per+hash(i,8)+n/(gn.big?2:3),c4=Math.floor(ph),f=(ph-c4)*per; if(ph*per-f<0) continue; var fl=gn.big?.95:.80, tg=tx(wallAt(gn.s*.72+SB*.28+(hash(c4,i+n)-.5)*6,hash(c4,i)<.5?2.4:0)),mx=(k3[0]+tg[0])/2,my=(k3[1]+tg[1])/2-Math.hypot(tg[0]-k3[0],tg[1]-k3[1])*.62; if(f<fl){ var ff=f/fl; cx.lineCap='round'; for(var j=1;j<=14;j++){ var a1=clamp(ff-j*.05,0,1),a2=clamp(ff-(j-1)*.05,0,1); if(a2<=0) break; var B1=bz(k3,[mx,my],tg,a1),B2=bz(k3,[mx,my],tg,a2); cx.beginPath(); cx.moveTo(B1[0],B1[1]); cx.lineTo(B2[0],B2[1]); cx.lineWidth=(gn.big?5.4:3.6)*u*(1-j/16); cx.strokeStyle='rgba(255,196,104,'+(.95*(1-j/15))+')'; cx.stroke(); } var b0=bz(k3,[mx,my],tg,ff); cx.beginPath(); cx.arc(b0[0],b0[1],(gn.big?5:3.2)*u,0,7); cx.fillStyle='#fff1cf'; cx.fill(); if(f<.16){ cx.beginPath(); cx.arc(k3[0],k3[1],(gn.big?26:15)*u*(f/.16),0,7); cx.fillStyle='rgba(255,200,110,'+(.75*(1-f/.16))+')'; cx.fill(); } } else if(f<fl+.75){ var e=(f-fl)/.75,rq=(gn.big?26:15)*u; cx.beginPath(); cx.arc(tg[0],tg[1],rq*(.25+e*.9),0,7); cx.lineWidth=2.4*(1-e); cx.strokeStyle='rgba(255,178,92,'+(1-e)+')'; cx.stroke(); cx.beginPath(); cx.arc(tg[0],tg[1],rq*.36*(1-e*.4),0,7); cx.fillStyle='rgba(255,226,170,'+(.85*(1-e)*(1-e))+')'; cx.fill(); } }
    cx.globalAlpha=a*fk; token('gun',k3[0],k3[1],(gn.big?15:9.5)*u,gn.big?C.gold:'#ff9a7a'); cx.globalAlpha=a; }
  /* 함대 */ var FL=[[33,-7],[35,-2],[35,3.5],[40,-9],[41,-3.5],[46,-20],[50,-23],[54,-20]], CS=[[21,-5.6],[18,-6.4],[14.6,-7.2]]; FL.forEach(function(q,i){ var k=tx([q[0],q[1]+Math.sin(T0*1.1+i)*.25]); token('ship',k[0],k[1],(i<5?10:9)*u,C.ott); }); CS.forEach(function(q,i){ var k=tx([q[0],q[1]+Math.sin(T0+i)*.2]); token('ship',k[0],k[1],9.5*u,C.byz); });
  if(p>.585&&p<A3) for(i=0;i<6;i++){ var pr=2.3+hash(i,2),p0=T0/pr+hash(i,9),c5=Math.floor(p0),f2=(p0-c5)*pr; if(f2>1.5) continue; var fr=i<4?FL[i]:CS[i-4],to=i<4?CS[c5%3>=0?(c5+i)%3:0]:FL[(c5+i)%4],A0=tx(fr),A1=tx(to),mm=[(A0[0]+A1[0])/2,(A0[1]+A1[1])/2-Math.hypot(A1[0]-A0[0],A1[1]-A0[1])*.38]; if(f2<.9){ var h=f2/.9; for(j=1;j<8;j++){ var u1=clamp(h-j*.05,0,1),u2=clamp(h-(j-1)*.05,0,1); if(u2<=0) break; var D1=bz(A0,mm,A1,u1),D2=bz(A0,mm,A1,u2); cx.beginPath(); cx.moveTo(D1[0],D1[1]); cx.lineTo(D2[0],D2[1]); cx.lineWidth=2.6*u*(1-j/9); cx.strokeStyle=(i<4?'rgba(255,196,104,':'rgba(206,176,255,')+(.9*(1-j/8))+')'; cx.stroke(); } var d0=bz(A0,mm,A1,h); cx.beginPath(); cx.arc(d0[0],d0[1],3*u,0,7); cx.fillStyle='#fff1cf'; cx.fill(); } else { var e2=(f2-.9)/.6; cx.beginPath(); cx.arc(A1[0],A1[1],14*u*(.3+e2),0,7); cx.lineWidth=2.2*(1-e2); cx.strokeStyle='rgba(190,230,240,'+(1-e2)+')'; cx.stroke(); } }
  /* 육로로 넘는 배 */ if(p>.63){ var HP=curve(GEO.haul.map(tx),10),kh=clamp((p-.650)/.075,0,1); arrow(HP,ss(.632,.672,p),'#f0c667',3*u,[7,6]); for(i=0;i<7;i++){ var ks=clamp(kh*1.55-i*.085,0,1); if(ks>0){ var hq=posAt(HP,ks); token('ship',hq[0],hq[1],9.5*u,C.gold); } } }
  /* 지명 */ function lb(id,q,px,col,al,on){ if(on<=.01) return; var k=tx(q); font(px*u); var hw=cx.measureText(m[id]).width/2+10; if(id==='con'){ k[0]=clamp(k[0],hw,W-hw-6); k[1]=clamp(k[1],topPad()+20,H-botPad()-14); } else if(k[0]<hw||k[0]>W-hw||k[1]<topPad()+6||k[1]>H-20) return; cx.globalAlpha=a*on; text(m[id],k[0],k[1],px*u,col||C.ink,al||'center'); cx.globalAlpha=a; }
  var wide=ss(24,34,W/2/s); lb('horn',[5.5,-15.2],12.5,'#9fc4e4','center',p<.63||p>.75?.9:.9*(1-ss(.63,.66,p))); lb('bos',[45,-13],13,'#9fc4e4','center',.9); lb('mar',[4,27],14,'#9fc4e4','center',.9); lb('gt',[19,-14.6],12,C.ink,'center',.9); lb('chain',[27.5,-10.8],11.5,'#e9d6a2','center',ss(.585,.61,p)*(1-ss(.70,.74,p))); lb('con',R>50?[1,2]:[1,2],17,R>40?'#ffe0d6':'#eadcff','center',1); lb('wall',wallAt(SB-15,-6.5),11.5,'#ecdcb6','center',ss(.36,.39,p)*(1-ss(.60,.63,p))); lb('urb',wallAt(SB,17),12.5,C.gold,'center',ss(.35,.38,p)*(1-ss(.60,.62,p))+ss(.755,.77,p)*(1-ss(.79,.80,p))); lb('haul',[24,-27.5],13.5,C.gold,'center',ss(.64,.665,p)*(1-ss(.75,.77,p))); lb('camp',wallAt(SB,36),12,'#ffd9d0','center',.95*wide); lb('brk',[BR[0]+7,BR[1]-7],15,'#ffcf8a','center',ss(.762,.775,p)*(1-ss(.84,.86,p)));
  cx.restore(); }
function bz(a,b,c,t){ var q=1-t; return [q*q*a[0]+2*q*t*b[0]+t*t*c[0],q*q*a[1]+2*q*t*b[1]+t*t*c[1]]; }

/* ③ 영토 색 전환 */
function drawFall(p,a){ if(a<=.01) return; var u=U(),t=T(),c=proj(CITY[0],CITY[1]),r=waveR(),full=S.q==='full'; cx.save(); cx.globalAlpha=a;
  if(r>0&&p<GEND){ var n=full?150:0,i; for(i=0;i<n;i++){ var th=hash(i,1)*6.283,life=(p*DUR.full*(.5+.5*hash(i,2))+hash(i,3))%1,rd=Math.max(0,r/RAD-hash(i,4)*3.4),lon=CITY[0]+Math.cos(th)*rd/Math.cos(41*RAD),lat=CITY[1]+Math.sin(th)*rd,q=proj(lon,lat); if(!q.f) continue; if(!onOtt(lon,lat)) continue; var y=q.y-life*26*u,sz=(1+2.2*hash(i,5))*u,al=(1-life)*(1-ss(.976,.989,p))*.95; var g=cx.createRadialGradient(q.x,y,0,q.x,y,sz*3.4); g.addColorStop(0,'rgba(255,226,160,'+al+')'); g.addColorStop(.3,'rgba(255,150,60,'+al*.7+')'); g.addColorStop(1,'rgba(255,90,30,0)'); cx.globalCompositeOperation='lighter'; cx.fillStyle=g; cx.fillRect(q.x-sz*3.4,y-sz*3.4,sz*6.8,sz*6.8); } cx.globalCompositeOperation='source-over';
    var pu=(p*DUR[S.q]/1.5)%1; cx.beginPath(); cx.arc(c.x,c.y,(10+34*pu)*u,0,7); cx.lineWidth=2.4*(1-pu); cx.strokeStyle='rgba(255,196,120,'+(1-pu)+')'; cx.stroke(); }
  var on=1-ss(.98,.99,p); cx.globalAlpha=a*on; token('fort',c.x,c.y,12.5*u,C.ott); text(t.m.con+' 1453',c.x,c.y-25*u,15.5*u,'#ffe7df','center',800); cx.restore(); }
/* 대략의 오스만 영역 안에서만 불티가 난다 */
var OP=[[22.7,44.1],[28.4,43.8],[29.2,41.4],[35,42],[41.4,41.4],[44.6,39.6],[42.4,37.2],[36.2,36.2],[30.6,36.4],[27.4,36.8],[23.6,36.4],[21.2,37.6],[20.4,39.4],[21.0,40.8],[20.7,41.9],[22.4,42.4]];
function onOtt(x,y){ var c=false; for(var i=0,j=OP.length-1;i<OP.length;j=i++) if((OP[i][1]>y)!==(OP[j][1]>y)&&x<(OP[j][0]-OP[i][0])*(y-OP[i][1])/(OP[j][1]-OP[i][1])+OP[i][0]) c=!c; return c; }

/* ═ 화면 조립 ═ */
var ui={},IC={play:'<path d="M8 5.4v13.2L19 12z" fill="currentColor" stroke="none"/>',pause:'<path d="M7.6 5.5h3v13h-3zM13.4 5.5h3v13h-3z" fill="currentColor" stroke="none"/>',again:'<path d="M5 12a7 7 0 1 0 2.2-5.1M5 4.6v4h4"/>',skip:'<path d="M6 6l8 6-8 6zM17.4 6v12"/>'};
function ic(k){ return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+IC[k]+'</svg>'; }
function mk(t,id,c){ var e=doc.createElement(t); if(id) e.id=id; if(c) e.className=c; if(t==='button') e.type='button'; return e; }
function build(){ box=doc.getElementById('mapbox'); svg=doc.getElementById('map'); G3=window.EXPLORATION_GLOBE; cv=mk('canvas','sgCanvas'); cv.setAttribute('aria-hidden','true'); cx=cv.getContext('2d'); ui.fc=mk('canvas','sgFull'); ui.fc.setAttribute('aria-hidden','true'); box.appendChild(cv); box.appendChild(ui.fc);
  var b=ui.bar=mk('div','sgBar'); b.setAttribute('role','group'); b.innerHTML='<button type="button" id="sgPlay"></button><div class="sg-mid"><div class="sg-top"><b id="sgPh"></b><span id="sgDate"></span><span id="sgPct">0%</span></div><div id="sgTrack" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100"><i class="sg-s" style="left:0;width:'+(A2*100)+'%"><u></u></i><i class="sg-s" style="left:'+(A2*100)+'%;width:'+((A3-A2)*100)+'%"><u></u></i><i class="sg-s" style="left:'+(A3*100)+'%;width:'+((1-A3)*100)+'%"><u></u></i><b class="sg-k"></b></div></div><button type="button" id="sgSkip"></button><div id="sgQ" role="radiogroup"><button type="button" role="radio" data-q="std"></button><button type="button" role="radio" data-q="full"></button></div><p id="sgCap"></p>'; box.appendChild(b); ui.msg=mk('div','sgMsg'); ui.msg.setAttribute('role','status'); box.appendChild(ui.msg);
  ['Play','Skip','Ph','Date','Pct','Track','Q','Cap'].forEach(function(k){ ui[k]=doc.getElementById('sg'+k); }); ui.segs=b.querySelectorAll('.sg-s u'); ui.k=b.querySelector('.sg-k');
  ['pointerdown','click','wheel','dblclick','touchstart'].forEach(function(e){ b.addEventListener(e,function(ev){ ev.stopPropagation(); },{passive:true}); });
  ui.Play.addEventListener('click',function(){ toggle(); }); ui.Skip.addEventListener('click',function(){ if(S.p>=1) restart(); else { S.playing=false; seek(1); } });
  ui.Q.addEventListener('click',function(e){ var q=e.target.getAttribute('data-q'); if(q) quality(q); }); ui.Q.addEventListener('keydown',function(e){ if(/Arrow/.test(e.key)){ e.preventDefault(); e.stopPropagation(); quality(S.q==='std'?'full':'std'); ui.Q.querySelector('[data-q="'+S.q+'"]').focus(); } });
  var dn=false; function at(e){ var r=ui.Track.getBoundingClientRect(), land=root.classList.contains('ux-land'); return clamp(land?(e.clientY-r.top)/r.height:(e.clientX-r.left)/r.width,0,1); }
  ui.Track.addEventListener('pointerdown',function(e){ dn=true; S.was=S.playing; S.playing=false; try{ ui.Track.setPointerCapture(e.pointerId); }catch(x){} seek(at(e)); }); ui.Track.addEventListener('pointermove',function(e){ if(dn) seek(at(e)); }); ['pointerup','pointercancel'].forEach(function(t){ ui.Track.addEventListener(t,function(){ if(dn){ dn=false; S.playing=S.was&&S.p<1; paint(); } }); });
  ui.Track.addEventListener('keydown',function(e){ var d={ArrowRight:.02,ArrowLeft:-.02,PageUp:.1,PageDown:-.1}[e.key]; if(e.key==='Home') d=-1; if(e.key==='End') d=1; if(d){ e.preventDefault(); e.stopPropagation(); seek(clamp(S.p+d,0,1)); } if(e.key===' '||e.key==='Enter'){ e.preventDefault(); e.stopPropagation(); toggle(); } });
  /* 하단의 큰 ▶ 도 이 장면에서는 0% → 100% 재생을 맡는다. 끝난 뒤에는 원래의 음성 재생으로 돌아간다 */
  doc.addEventListener('click',function(e){ if(S.scene!==SC||!S.gate||!e.target.closest) return; if(e.target.closest('#gvPlay,#widePlayBtn,#docentBtn,#docentAllBtn')){ e.preventDefault(); e.stopImmediatePropagation(); toggle(); } },true);
  /* 손으로 돌리면 자동 카메라를 놓고, [자동 카메라]를 다시 켜면 따라간다 */
  var gl=doc.getElementById('globeLayer'),px=0,py=0,pd=0; function free(){ if(S.scene===SC&&S.gate&&S.cam){ S.cam=false; } }
  function holdCam(){ if(S.scene===SC&&S.gate){ S.cam=false; } }   /* [2026-12-30] 스크립트 카메라가 손을 이기지 못하게 */
  [gl,svg].forEach(function(n){ if(!n) return; n.addEventListener('pointerdown',function(e){ pd=1;px=e.clientX;py=e.clientY; holdCam(); },true);
    n.addEventListener('touchstart',holdCam,{passive:true,capture:true}); n.addEventListener('pointermove',function(e){ if(pd&&Math.hypot(e.clientX-px,e.clientY-py)>7) free(); },true); n.addEventListener('wheel',free,{passive:true,capture:true}); }); addEventListener('pointerup',function(){ pd=0; },true);
  doc.addEventListener('mv2:cam',function(){ var v=G3&&G3.v2; if(v&&!v.free()) S.cam=true; if(S.full) S.full.user({yaw:0,pit:0,zoom:1}); });
  /* 풀 연출 화면에서 끌면 둘러보기 */ var fd=null; ui.fc.addEventListener('pointerdown',function(e){ fd=[e.clientX,e.clientY]; try{ ui.fc.setPointerCapture(e.pointerId); }catch(x){} e.stopPropagation(); }); ui.fc.addEventListener('pointermove',function(e){ if(!fd||!S.full) return; var q=S.full.user({}), land=root.classList.contains('ux-land'),dx=e.clientX-fd[0],dy=e.clientY-fd[1]; if(land){ var z=dx; dx=dy; dy=-z; } S.full.user({yaw:q.yaw-dx*.004,pit:clamp(q.pit-dy*.003,-.6,.5)}); fd=[e.clientX,e.clientY]; S.dirty=true; if(G3&&G3.v2&&root.classList.contains('mv2')&&!G3.v2.free()) try{ G3.v2.stop(); }catch(x){} }); ['pointerup','pointercancel'].forEach(function(t){ ui.fc.addEventListener(t,function(){ fd=null; }); }); ui.fc.addEventListener('click',function(e){ e.stopPropagation(); }); ui.fc.addEventListener('wheel',function(e){ if(!S.full) return; e.preventDefault(); e.stopPropagation(); S.full.user({zoom:clamp(S.full.user({}).zoom*Math.exp(e.deltaY*.0012),.45,2.4)}); S.dirty=true; },{passive:false});
  doc.addEventListener('exp:scene',function(e){ if(S.self) return; var i=e.detail&&typeof e.detail.i==='number'?e.detail.i:0; S.scene=i; if(i!==SC){ S.playing=false; } else if(S.gate){ S.cam=true; S.step=-1; } sync(); });
  new MutationObserver(function(){ S.step=-1; texts(); S.dirty=true; }).observe(root,{attributes:true,attributeFilter:['lang']});
  if(window.ResizeObserver) new ResizeObserver(function(){ size(); }).observe(box); addEventListener('resize',size);
  S.scene=window.ROME?ROME.cur():0;
  /* [2026-12-30] 탐험 모드 = 영상식 단계 재생 없음(자유 탐험) · 감상·학습에서만 순차 재생 */
  if(root.classList.contains('mv-explore')) S.gate=false;
  texts(); size(); sync(); S.ready=true; requestAnimationFrame(loop);
  /* 모드를 옮기면 즉시 재생·카메라를 멈추고 그 모드의 계약으로 바꾼다 */
  try{ new MutationObserver(function(){
    var ex=root.classList.contains('mv-explore');
    if(ex && S.gate){ S.gate=false; S.playing=false; S.started=true; S.cam=true; sync(); home2(); dropFull(true); }
    else if(!ex && !S.gate && S.p<GEND && !S.done){ S.gate=true; sync(); }
  }).observe(root,{attributes:true,attributeFilter:['class']}); }catch(e){}
}
function size(){ if(!box) return; var w=box.clientWidth,h=box.clientHeight; if(w<8||h<8) return; W=w;H=h; DPR=Math.min(devicePixelRatio||1,2); cv.width=Math.round(w*DPR); cv.height=Math.round(h*DPR); if(S.full) S.full.resize(w,h,DPR); S.dirty=true; pos(); }
/* 재생 바 자리: 머리글·모드 탭·연표 아래 */
function rc(s){ var e=doc.querySelector(s); if(!e) return null; var c=getComputedStyle(e); if(c.display==='none'||c.visibility==='hidden'||+c.opacity<.05) return null; var m=box.getBoundingClientRect(),r=e.getBoundingClientRect(); if(r.height<3||r.right<m.left+20||r.left>m.right-20) return null; return {t:r.top-m.top,b:r.bottom-m.top}; }
function pos(){ if(!ui.bar) return;
  /* 학습 모드(클래식 배치)는 지도가 작으므로 바를 지도 밖, 범례 아래에 둔다 */
  var outb=!root.classList.contains('mv2')&&!root.classList.contains('ux-fs'), lgd=doc.getElementById('legend'); if(outb!==!!ui.out){ ui.out=outb; if(outb&&lgd&&lgd.parentNode) lgd.parentNode.insertBefore(ui.bar,lgd.nextSibling); else box.appendChild(ui.bar); ui.bar.classList.toggle('sg-out',outb); S.dirty=true; }
  var t=8,land=root.classList.contains('ux-land'); if(!land) ['.top','#mvTabs','#timelinePanel','#goldChip'].forEach(function(s){ var r=rc(s); if(r&&r.t<H*.34&&r.b>0&&r.b<H*.5) t=Math.max(t,r.b+8); }); ui.top=t; ui.bar.style.top=t+'px'; root.classList.toggle('sg-nar',(ui.out&&ui.bar.parentNode?ui.bar.parentNode.clientWidth:W)<560); var c=doc.getElementById('gvCap'); ui.capOn=!!c&&!c.hidden&&getComputedStyle(c).display!=='none'; ui.bar.classList.toggle('sg-cap',!ui.capOn); }
function topPad(){ return ui.out?Math.max(0,(ui.top||8)-8):(ui.top||8)+(ui.bar?ui.bar.offsetHeight:60)+6; }
function botPad(){ return root.classList.contains('mv-watch')?130:(root.classList.contains('mv2')?40:54); }
function texts(){ var t=T(); if(!ui.bar) return; ui.bar.setAttribute('aria-label',t.title); var b=ui.Q.children; b[0].textContent=t.std; b[1].textContent=t.full; ui.Q.setAttribute('aria-label',t.q); ui.Track.setAttribute('aria-label',t.track); paint(); }
function paint(){ if(!ui.bar) return; var t=T(),k=stepAt(S.p),ph=phaseAt(S.p),pc=Math.round(S.p*100); var a=S.p>=1?'again':(S.playing?'pause':'play'); if(ui.Play.getAttribute('data-i')!==a){ ui.Play.setAttribute('data-i',a); ui.Play.innerHTML=ic(a); } ui.Play.setAttribute('aria-label',t[a]); ui.Play.title=t[a];
  if(!ui.Skip.firstChild) ui.Skip.innerHTML=ic('skip'); ui.Skip.style.display=S.p>=1?'none':''; ui.Skip.setAttribute('aria-label',t.skip); ui.Skip.title=t.skip;
  var lab='①②③'.charAt(ph)+' '+(ph===2&&S.p<FALL?t.as:t.ph[ph]); if(ui.Ph.textContent!==lab) ui.Ph.textContent=lab; if(ui.Date.textContent!==t.st[k][0]) ui.Date.textContent=t.st[k][0]; ui.Pct.textContent=pc+'%'; if(ui.Cap.textContent!==t.st[k][1]) ui.Cap.textContent=t.st[k][1];
  [[0,A2],[A2,A3],[A3,1]].forEach(function(r,i){ ui.segs[i].style.width=(clamp((S.p-r[0])/(r[1]-r[0]),0,1)*100).toFixed(2)+'%'; }); ui.k.style.left=(S.p*100).toFixed(2)+'%'; ui.Track.setAttribute('aria-valuenow',pc); ui.Track.setAttribute('aria-valuetext',pc+'% · '+lab);
  Array.prototype.forEach.call(ui.Q.children,function(b){ var on=b.getAttribute('data-q')===S.q; b.setAttribute('aria-checked',on?'true':'false'); b.tabIndex=on?0:-1; });
  var g=doc.getElementById('gvPlay'); if(g&&S.scene===SC&&S.gate){ var w=S.playing?'true':'false'; if(g.getAttribute('aria-pressed')!==w) g.setAttribute('aria-pressed',w); } }
function say(s,ms){ ui.msg.textContent=s; ui.msg.classList.toggle('on',!!s); clearTimeout(ui.mt); if(ms) ui.mt=setTimeout(function(){ ui.msg.classList.remove('on'); },ms); }
/* 탐험 모드 오른쪽 열: 지금까지 공개된 일 */
function log(){ var h=doc.getElementById('mvStops'); if(!h) return; var o=doc.getElementById('sgLog'); if(!o){ o=mk('ol','sgLog'); h.appendChild(o); } o.textContent=''; T().st.slice(0,stepAt(S.p)+1).forEach(function(x,i,a){ var l=mk('li'),b=mk('b'); b.textContent=x[0]; l.appendChild(b); l.appendChild(doc.createTextNode(x[1])); if(i===a.length-1) l.className='on'; o.appendChild(l); }); o.scrollTop=1e5; }
/* 장면 글 새로 그리기(단계가 바뀔 때만) */
function refresh(){ S.self=true; log(); try{ ROME.setI18n({}); ['headline','tagNm'].forEach(function(id){ var e=doc.getElementById(id); if(e){ var s=ROME.scene(SC); e.textContent=id==='headline'?s.headline:s.tagYear; } }); var lg=doc.getElementById('legend'); if(lg&&S.gate){ var li=lg.querySelectorAll('.li'),z=ROME.scene(SC).legend; if(li.length!==z.length){ li.forEach(function(e){ e.remove(); }); z.forEach(function(l,i){ var s=doc.createElement('span'); s.className='li '+l[0]; s.style.setProperty('--fc','var(--'+l[0]+')'); s.innerHTML='<i class="sw"></i>'; s.appendChild(doc.createTextNode(l[1])); lg.insertBefore(s,lg.lastElementChild); }); } } doc.dispatchEvent(new CustomEvent('rome:scene',{detail:{i:SC}})); }catch(e){ if(window.console) console.warn('[siege] refresh',e); } S.self=false; capFix(); setTimeout(capFix,45); }
/* 지도 자막은 짧은 문장 뒤에 다음 글을 이어 붙인다. 단계 재생 중에는 지금 문장만 둔다 */
function capFix(){ if(!S.gate||S.scene!==SC) return; var c=doc.getElementById('gvCap'),m=doc.getElementById('gvCapMain'); if(!c||!m) return; var s=T(c.getAttribute('lang')).st[stepAt(S.p)][1]; if(m.textContent!==s) m.textContent=s; }
/* 문을 열면 V2.1 원래 장면(핀·항로·범선·범례·설명·자동 카메라)이 그대로 돌아온다 */
function sync(){ var on=S.scene===SC, pre=on&&S.gate; root.classList.toggle('sg-pre',pre); root.classList.toggle('sg-on',on); if(!on||0) dropFull(!on); paint(); S.dirty=true; }
/* 2D 지도: 단계 재생용 확대 카메라를 풀고 장면 본래의 지도 범위로 되돌린다 */
function home2(){ if(is3d()||S.scene!==SC) return; var s=ROME.SCENES[SC]; svg.setAttribute('viewBox',(root.classList.contains('ux-fs')&&ROME.fsVB?ROME.fsVB(s):s.vb).join(' ')); }
function open(){ if(!S.gate) return; S.gate=false; sync(); var g=doc.getElementById('gvPlay'); if(g) g.setAttribute('aria-pressed','false'); refresh(); legendBack(); home2(); S.self=true; doc.dispatchEvent(new CustomEvent('exp:scene',{detail:{i:SC}})); S.self=false; terr2(); }
function close(){ if(S.gate) return; S.gate=true; S.step=-1; S.cam=true; sync(); if(G3&&G3.sg&&is3d()) G3.sg.rebuild(); }
function legendBack(){ var lg=doc.getElementById('legend'); if(!lg) return; Array.prototype.forEach.call(lg.querySelectorAll('.li'),function(e){ e.remove(); }); ROME.scene(SC).legend.forEach(function(l){ var s=doc.createElement('span'); s.className='li '+l[0]; s.style.setProperty('--fc','var(--'+l[0]+')'); s.innerHTML='<i class="sw"></i>'; s.appendChild(doc.createTextNode(l[1])); lg.insertBefore(s,lg.lastElementChild); }); }
/* 2D 지도 영토 */
function terr2(){ var pre=S.scene===SC&&S.gate; Array.prototype.forEach.call(svg.querySelectorAll('[data-region]'),function(e){ var n=e.getAttribute('data-region'); e.classList.toggle('sg-r',pre); var o=!!ANCH[n]&&keyOf(n)!=='buf'; e.classList.toggle('sg-o',pre&&o); e.classList.toggle('sg-p',pre&&o&&USAN_STAGE.passed(n)>.5); }); }
function rate(){ var r=1; try{ r=parseFloat(localStorage.getItem('docent_rate'))||1; }catch(e){} return clamp(r,.5,2); }
function seek(p){ S.p=clamp(p,0,1); S.started=true; if(S.p<GEND) close(); else open(); S.dirty=true; tick(); }
function toggle(){ if(S.p>=1){ restart(); return; } S.playing=!S.playing; S.started=true; S.hold=false; paint(); }
function restart(){ S.p=0; close(); S.cam=true; S.playing=true; S.dirty=true; tick(); }
/* ═ 품질 ═ */
function quality(q){ if(q===S.q||S.fullBusy) return; S.q=q; try{ localStorage.setItem(LSQ,q); }catch(e){} if(q==='std') dropFull(true); S.dirty=true; tick(); }
function lib(){ return lib.p||(lib.p=new Promise(function(ok,no){ if(window.SIEGE_FULL) return ok(); var s=doc.createElement('script'); s.src=BASE+'siege-full.js?v=1.1'; s.onload=ok; s.onerror=function(){ lib.p=null; no(new Error('load')); }; doc.head.appendChild(s); })); }
function needFull(){ if(S.full||S.fullBusy) return; S.fullBusy=true; say(T().load); lib().then(function(){ return new Promise(function(r){ setTimeout(r,60); }); }).then(function(){ var o={reduce:S.reduce}; if(window.SIEGE_OPT) for(var k in window.SIEGE_OPT) o[k]=window.SIEGE_OPT[k]; if(S.q!=='full') throw 0; S.full=SIEGE_FULL.create(ui.fc,o); S.full.resize(W,H,o.dpr||DPR); S.fullBusy=false; say(''); S.last=0; S.dirty=true; ui.fc.addEventListener('webglcontextlost',lost); }).catch(function(e){ S.fullBusy=false; if(e===0){ say(''); return; } if(window.console) console.warn('[siege] full',e); S.q='std'; say(T().fail,5000); newFull(); paint(); S.dirty=true; }); }
function lost(e){ e.preventDefault(); if(!S.full) return; S.full=null; S.q='std'; say(T().fail,5000); newFull(); paint(); }
function newFull(){ var n=ui.fc.cloneNode(false); ui.fc.replaceWith(n); ui.fc=n; n.style.opacity=0; n.style.display='none'; }
function dropFull(hard){ if(!hard||!S.full) return; ui.fc.removeEventListener('webglcontextlost',lost); try{ S.full.dispose(); }catch(e){} S.full=null; newFull(); if(G3&&G3.sg) G3.sg.loop(true); }

/* ═ 한 장 그리기 ═ */
function tick(){ var on=S.scene===SC; if(!on||!W) return; var p=S.p,k=stepAt(p); if(S.gate&&k!==S.step){ S.step=k; refresh(); if(G3&&G3.sg&&is3d()&&k===0) G3.sg.rebuild(); } paint(); if(p>=GEND){ if(S.gate) open(); cx.setTransform(1,0,0,1,0,0); cx.clearRect(0,0,cv.width,cv.height); ui.fc.style.display='none'; return; }
  var full=S.q==='full', fa=full?ss(.050,.066,p)*(1-ss(.962,.974,p)):0;
  if(full&&p<.97) needFull();
  applyCam(p); if(!is3d()) terr2(); cx.setTransform(DPR,0,0,DPR,0,0); cx.clearRect(0,0,W,H);
  if(full){ drawMove(Math.min(p*2.2,.12),1-ss(.045,.062,p)); drawFall(p,ss(.962,.974,p)); }
  else { drawMove(p,1-ss(A2-.022,A2,p)); drawTac(p,ss(A2-.022,A2,p)*(1-ss(.905,.925,p))); drawFall(p,ss(.912,.93,p)); }
  if(S.full&&fa>0){ ui.fc.style.display='block'; ui.fc.style.opacity=fa.toFixed(3); S.full.render(p); if(G3&&G3.sg) G3.sg.loop(fa<.999); } else { ui.fc.style.display='none'; if(G3&&G3.sg) G3.sg.loop(true); }
  S.dirty=false; }
/* 첫 방문 안내는 조금 늦게 열린다. 본 적이 없으면 열렸다 닫힐 때까지(최대 8초) 0%에서 기다린다 */
var tutT=0,tutSeen=false;
function tut(){ var on=root.classList.contains('ux-spot-on'),done=true; if(on) tutSeen=true; try{ done=localStorage.getItem('usannote_map_tut_v1')==='1'; }catch(e){} if(on) return true; if(done||tutSeen) return false; if(!tutT) tutT=Date.now(); return Date.now()-tutT<8000; }
function loop(ts){ requestAnimationFrame(loop); if(doc.hidden){ S.last=0; return; } var dt=S.last?Math.min(120,ts-S.last):0; S.last=ts; if(S.freeze||S.scene!==SC) return; if(ts-(S.pt||0)>400){ S.pt=ts; pos(); capFix(); if(!S.started&&!S.reduce&&!tut()&&!root.classList.contains('mv-explore')){ S.started=true; S.playing=true; } }
  if(S.playing&&!S.fullBusy){ if(dt&&S.full&&S.p>.07&&S.p<.95){ S.fps.push(dt); if(S.fps.length>90){ var m=S.fps.reduce(function(a,b){ return a+b; },0)/S.fps.length; S.fps=[]; if(m>62&&!S.hinted){ S.hinted=true; say(T().slow,6000); } } } S.p=Math.min(1,S.p+dt/1000*rate()/DUR[S.q]); if(S.p>=1) S.playing=false; tick(); }
  /* 멈춰 있어도 화면 모드의 지점 순회가 카메라를 데려가지 못하게 붙들어 둔다 */
  else if(S.gate&&S.cam&&!S.dirty&&is3d()&&ui.fc.style.display==='none'){ applyCam(S.p); }
  else if(S.dirty||(S.gate&&S.p<GEND&&!S.full&&S.p<A2&&!S.cam)) tick(); }
window.SIEGE1453={ version:'1.1', leg:function(k,l){ return k==='buf'?T(l).lg[2]:''; }, gate:gate, seek:function(p){ S.playing=false; seek(p); }, play:function(){ if(!S.playing) toggle(); }, pause:function(){ S.playing=false; paint(); }, quality:quality, state:function(){ return {p:S.p,playing:S.playing,q:S.q,gate:S.gate,cam:S.cam,full:!!S.full,busy:S.fullBusy,step:S.step,info:S.full?{troops:S.full.troops,tris:S.full.tris(),parts:S.full.parts()}:null}; }, _s:S, redraw:function(){ S.dirty=true; tick(); } };
var n=0; (function wait(){ if(window.ROME&&window.EXPLORATION_GLOBE&&doc.getElementById('gvCap')){ build(); return; } if(n++<600) setTimeout(wait,25); else if(window.ROME&&doc.getElementById('mapbox')) build(); })();
})();
