/* 우산노트 · 대항해시대 전투·문명·교류 연출 추가 구간  v1.0 (2026-12-30)
   discovery-fx.js 의 항해 구간에 더한다. 열쇠 = 장면 번호(0부터)
   a·b 공개 일정의 진행률 구간 / sec 보여 주는 시간(초) [표준, 풀 연출]. 구간이 짧으면 그동안 시계를 늦춘다
   amb 현장음 / kind 'battle' 이면 함포·포탄 소리를 켠다 / ref 이미 공개된 핀의 이름(5개국어)을 이름표로 쓴다
   배와 병력의 수·크기·배치, 말라카 해협의 해안선은 보이도록 단순하게 바꾼 모식 표현이다 */
window.USAN_DFX_EXTRA=(function(){
var POR='#2fd6b0',SPA='#e3b85c';
function day(){ return [{atPct:0,preset:'dawn'},{atPct:22,preset:'day'},{atPct:80,preset:'day'},{atPct:100,preset:'dusk'}]; }
return {
/* 5장면 · 1511 말라카 해전 */
4:[{a:83,b:91.4,sec:[10,13],kind:'battle',amb:'naval',cfg:{
  stage:{bounds:[100.7,1.05,103.1,2.95],land:[[[100.3,4.4],[100.75,3.6],[101.25,3.0],[101.7,2.52],[102.25,2.2],[102.9,1.78],[103.5,1.35],[105,1.3],[105,5],[100.3,5]],[[98.5,4.2],[99.6,3.2],[100.3,2.6],[100.85,2.15],[101.4,2.02],[101.72,1.88],[101.95,1.5],[102.4,1.25],[103.1,.8],[103.6,.4],[103.6,-1],[98.5,-1]]],ground:'grass',relief:.6,sea:.2,sky:[{atPct:0,preset:'day'},{atPct:50,preset:'smoke'},{atPct:100,preset:'dusk'}],
    camera:[{atPct:0,center:[101.6,2.3],zoom:1.9,yaw:26,pitch:32},{atPct:40,center:[101.85,2.08],zoom:2.5,yaw:40,pitch:19},{atPct:76,center:[101.95,2.0],zoom:2.4,yaw:12,pitch:21},{atPct:100,center:[101.95,2.0],zoom:1.7,yaw:0,pitch:34}]},
  effects:[{module:'naval',type:'fleet',id:'por',startPct:0,endPct:44,coords:[[100.95,2.72],[101.35,2.42],[101.7,2.2]],count:6,color:POR,ship:'carrack',formation:'box',size:.55},
   {module:'naval',type:'fleet',id:'mal',startPct:0,endPct:40,coords:[[102.55,1.62],[102.35,1.76],[102.15,1.9]],count:6,color:'#b99aff',ship:'junk',formation:'box',size:.55,losses:.5,lossFromPct:50,lossToPct:92},
   {module:'naval',type:'barrage',startPct:34,endPct:90,from:'por',to:'mal',coords:[],count:80,intensity:1.1}]}}],
/* 6장면 · 1521 막탄 전투 */
5:[{a:69.2,b:71.8,sec:[9,11],kind:'field',amb:'march',cfg:{
  stage:{bounds:[123.965,10.282,124.055,10.338],land:[[[124.0,10.42],[124.2,10.42],[124.2,10.2],[123.985,10.2],[123.992,10.27],[124.0,10.295],[124.002,10.31],[123.997,10.33],[123.994,10.36]]],landSmooth:3,ground:'grass',relief:.5,sea:.12,sky:[{atPct:0,preset:'dawn'},{atPct:50,preset:'day'},{atPct:100,preset:'day'}],
    camera:[{atPct:0,center:[124.012,10.31],zoom:1.7,yaw:-28,pitch:30},{atPct:46,center:[124.01,10.31],zoom:3.0,yaw:-46,pitch:17},{atPct:100,center:[124.006,10.31],zoom:2.1,yaw:-14,pitch:28}]},
  effects:[{module:'naval',type:'fleet',startPct:0,endPct:4,coords:[[123.9815,10.298],[123.9816,10.316]],count:3,color:SPA,ship:'carrack',size:.7},
   {module:'field',type:'army',id:'sp',startPct:0,endPct:36,coords:[[124.0035,10.31],[124.0105,10.31]],count:49,color:SPA,unit:'sword',depth:4,gap:.8,clashPct:42,losses:.35,breakPct:78,fleeTo:[123.999,10.309]},
   {module:'field',type:'army',id:'lp',startPct:0,endPct:42,coords:[[124.034,10.31],[124.0135,10.31]],count:620,color:'#ff8f6b',unit:'spear',depth:10,gap:.56,bend:[.05,.5],clashPct:42,losses:.05},
   {module:'field',type:'volley',startPct:14,endPct:60,from:'lp',to:'sp',coords:[],count:420,kind:'arrow'}],
  pins:[{ref:3,startPct:0,coord:[124.03,10.325],side:'top'}]}}],
/* 7장면 · 포토시 은광 도시 */
6:[{a:15.3,b:19.7,sec:[8,10],kind:'civilization',amb:'naval',quiet:true,cfg:{
  stage:{bounds:[-68.4,-21.4,-63.4,-17.6],land:'all',ground:'desert',relief:.8,snow:false,bloom:.5,sky:[{atPct:0,preset:'dawn'},{atPct:40,preset:'day'},{atPct:74,preset:'dusk'},{atPct:100,preset:'night'}],
    peaks:[{coord:[-65.55,-19.95],height:9,radius:11}],
    camera:[{atPct:0,center:[-65.8,-19.6],zoom:2.4,yaw:-30,pitch:24},{atPct:60,center:[-65.85,-19.5],zoom:2.9,yaw:4,pitch:22},{atPct:100,center:[-66,-19.4],zoom:2.0,yaw:16,pitch:32}]},
  effects:[{module:'civilization',type:'settlement',startPct:0,endPct:78,coords:[[-65.95,-19.3]],count:120,radius:13,color:'#c97a4e'},{module:'civilization',type:'citylights',startPct:58,endPct:92,coords:[[-65.95,-19.3]],count:420,radius:12},
   {module:'naval',type:'cargo',startPct:26,endPct:100,hold:true,coords:[[-65.6,-19.7],[-66.2,-19.2],[-67.2,-18.7],[-68.4,-18.5]],count:20,goods:['silver'],size:.9}],
  pins:[{ref:0,startPct:0,coord:[-65.55,-19.95],side:'right',lift:9}]}}],
/* 8장면 · 말·소·밀이 건너간 길 */
7:[{a:46.6,b:57.4,sec:[9,11],kind:'diffusion',amb:'naval',cfg:{
  stage:{bounds:[-112,2,6,50],ground:'earth',relief:.45,sea:.18,sky:day(),
    camera:[{atPct:0,center:[-20,29],zoom:2.4,yaw:-20,pitch:30},{atPct:52,center:[-62,18],zoom:2.4,yaw:-26,pitch:24},{atPct:100,center:[-97,20.5],zoom:3.0,yaw:-8,pitch:28}]},
  effects:[{module:'naval',type:'fleet',startPct:0,endPct:72,coords:[[-9.5,34],[-19.5,27.5],[-30,22.5],[-45,18],[-58,15.9],[-71.5,17.1],[-78,19],[-86,22.2],[-93.6,20.6]],count:6,color:SPA,ship:'carrack',size:.85},
   {module:'diffusion',type:'procession',startPct:66,endPct:100,coords:[[-96.4,19.3],[-99.1,19.6],[-101.5,21.5],[-104,24]],count:16,figure:'horse',color:'#c8763a',size:1}],
  routes:[{startPct:0,endPct:72,coords:[[-6.6,36.4],[-9.5,34],[-19.5,27.5],[-30,22.5],[-45,18],[-58,15.9],[-71.5,17.1],[-78,19],[-86,22.2],[-95.8,19.4]],color:SPA,style:'sea',width:3}]}}]
};
})();
