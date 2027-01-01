/* 우산노트 · alexander-models.js v1.0 — 알렉산드로스 지도에 세우는 유적 다섯
   도형 도구는 assets/fx-modules/landmarks-3d.js, 네 단계 건설(기초 → 골조와 비계 → 지붕 → 완공)과 그리기는 assets/monuments/ 가 맡는다.
   k.st = 1 기초 · 2 기둥과 벽 · 3 지붕과 머리. 알렉산드리아 등대(alexandria-lighthouse)와 이슈타르 문(ishtar-gate)은 이미 있는 모형을 쓴다 */
(function(root){
'use strict';
var LM=root.USANNOTE_LANDMARKS; if(!LM||!LM.register) return;
var R=LM.register, C=LM.palette, mix=LM.mix, rnd=LM.rnd, PI=Math.PI;
var W={sand:[.62,.49,.31],sea:[.055,.155,.235],red:[.46,.13,.10],wood:[.36,.24,.14],stone:[.66,.58,.45],lime:[.80,.72,.58],dark:[.10,.085,.07],tile:[.52,.25,.16],blue:[.12,.22,.40],green:[.24,.31,.19]};
function pm(f){ f(-1); f(1); }
function col(k,x,y,z,h,r,c,seg){ k.lathe([[r*1.55,0],[r*1.55,h*.05],[r*1.12,h*.08],[r,h*.12],[r*.86,h*.88],[r*1.5,h*.95],[r*1.5,h]],x,y,z,c||W.lime,seg||9); }
function house(k,x,y,z,w,h,d,c){ k.box(w,h,d,x,y,z,c); k.box(w*1.08,.010,d*1.08,x,y+h,z,mix(c,C.dark,.3)); k.box(w*.22,h*.5,.004,x,y,z+d/2+.002,W.dark); }

/* 아이가이 궁전: 가운데 안뜰을 기둥으로 두른 두 층 문루 */
R('alx-aigai',function(k){ k.st=1; k.box(1.16,.03,.92,0,0,0,W.green,W.sand).box(1.06,.035,.82,0,.03,0,W.stone,W.lime); k.st=2; var y=.065,i;
  [[0,-.30,.98,.18],[0,.30,.98,.14]].forEach(function(q){ k.box(q[2],.20,q[3],q[0],y,q[1],W.lime,W.stone); }); pm(function(s){ k.box(.16,.20,.46,s*.41,y,0,W.lime,W.stone); });
  for(i=0;i<8;i++){ var x=-.28+i*.08; pm(function(s){ col(k,x,y,s*.185,.17,.013,C.pale); }); } for(i=0;i<4;i++) pm(function(s){ col(k,s*.30,y,-.12+i*.08,.17,.013,C.pale); });
  for(i=0;i<9;i++) if(i<3||i>5) col(k,-.44+i*.11,y,.395,.19,.015,C.pale); k.box(.30,.34,.16,0,y,.32,C.ivory,W.lime); [-.10,-.035,.035,.10].forEach(function(x){ col(k,x,y,.415,.17,.015,C.pale); col(k,x,y+.19,.415,.13,.012,C.gold); }); k.box(.32,.018,.20,0,y+.172,.33,C.gold);
  k.st=3; k.gable(1.02,.09,.22,0,y+.20,-.30,W.tile,W.lime).gable(.36,.08,.18,-.32,y+.20,.30,W.tile,W.lime).gable(.36,.08,.18,.32,y+.20,.30,W.tile,W.lime); pm(function(s){ k.at(s*.41,y+.20,0,PI/2,1,function(){ k.gable(.42,.07,.20,0,0,0,W.tile,W.lime); }); }); k.box(.36,.02,.22,0,y+.34,.32,C.gold); k.gable(.38,.10,.24,0,y+.36,.32,W.tile,C.ivory); k.st=0; });

/* 티레: 섬 성벽과 둑길, 끝에 선 공성탑 둘 */
R('alx-tyre',function(k){ k.st=1; k.box(1.20,.02,1.02,0,0,0,W.sea,mix(W.sea,C.pale,.10)); k.box(1.20,.05,.16,0,0,.44,W.sand,W.sand); k.lathe([[.40,0],[.38,.05],[0,.05]],0,.0,-.20,W.stone,12); for(var i=0;i<14;i++){ var z=.36-i*.038; k.box(.17+.03*rnd(i),.032+.012*rnd(i+3),.05,(rnd(i+9)-.5)*.02,.012,z,i%2?W.stone:mix(W.stone,W.dark,.3)); }
  k.st=2; var n=9; for(i=0;i<n;i++){ var a=i/n*2*PI+.35,b=(i+1)/n*2*PI+.35,r=.335,x0=Math.sin(a)*r,z0=Math.cos(a)*r-.20,x1=Math.sin(b)*r,z1=Math.cos(b)*r-.20,l=Math.hypot(x1-x0,z1-z0); k.at((x0+x1)/2,.05,(z0+z1)/2,Math.atan2(x1-x0,z1-z0),1,function(){ k.box(.035,.17,l,0,0,0,W.lime,W.stone); for(var j=0;j<5;j++) k.box(.035,.022,l*.10,0,.17,(j-2)*l*.2,W.lime); }); k.cyl(.040,.036,.24,x0,.05,z0,W.stone,8); }
  for(i=0;i<22;i++){ a=rnd(i+20)*2*PI; r=.06+.20*Math.sqrt(rnd(i+40)); if(r<.10) continue; house(k,Math.sin(a)*r,.05,Math.cos(a)*r-.20,.055,.05+.07*rnd(i+60),.05,mix(W.lime,W.sand,rnd(i+80))); } k.box(.13,.10,.11,0,.05,-.20,C.ivory);
  pm(function(s){ var x=s*.045; for(var j=0;j<4;j++) k.box(.072-j*.009,.075,.072-j*.009,x,.048+j*.077,.155,j%2?W.wood:mix(W.wood,C.shade,.25)); });
  k.st=3; k.gable(.15,.05,.13,0,.15,-.20,C.gold,C.ivory); for(i=0;i<n;i++){ a=i/n*2*PI+.35; k.cyl(.046,.046,.018,Math.sin(a)*.335,.29,Math.cos(a)*.335-.20,C.gold,8); } pm(function(s){ var x=s*.045; [-1,0,1].forEach(function(q){ k.box(.012,.022,.050,x+q*.018,.356,.155,C.shade); }); k.beam([x,.30,.12],[x*.6,.26,.06],.012,W.wood); });
  [[-.42,.16,.5],[.44,.10,-.6],[.36,.32,.2]].forEach(function(q){ k.at(q[0],.02,q[1],q[2],1,function(){ k.lathe([[.0,0],[.02,.0],[.026,.026],[0,.022]],0,0,0,W.wood,6); k.box(.034,.022,.17,0,.004,0,W.wood,C.shade); k.beam([0,.02,.02],[0,.13,.02],.006,W.wood); k.box(.10,.065,.004,0,.058,.026,C.pale); }); }); k.st=0; });

/* 기원전 331년의 알렉산드리아: 보릿가루로 그은 길, 비어 있는 등대 자리와 도서관 자리 */
R('alx-alexandria',function(k){ k.st=1; k.box(1.20,.02,1.04,0,0,0,W.sea,mix(W.sea,C.pale,.10)); k.box(1.20,.045,.62,0,0,.21,W.sand,mix(W.sand,C.pale,.12)); k.lathe([[.20,0],[.185,.045],[0,.045]],-.16,0,-.37,W.sand,11); k.lathe([[.12,0],[.11,.042],[0,.042]],.02,0,-.40,W.sand,9); var i,y=.046,L=C.pale;
  for(i=0;i<8;i++) k.box(.012,.006,.50,-.49+i*.14,y,.22,L); for(i=0;i<5;i++) k.box(1.02,.006,.012,0,y,-.02+i*.12,L); k.box(1.04,.007,.028,0,y,.22,C.gold);
  /* 두 자리: 말뚝과 새끼줄 */ [[.02,-.40,.11],[.21,.04,.15]].forEach(function(q){ var s=q[2]/2; [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(function(e,j,E){ var f=E[(j+1)%4]; k.beam([q[0]+e[0]*s,.044,q[1]+e[1]*s],[q[0]+e[0]*s,.115,q[1]+e[1]*s],.011,W.wood); k.beam([q[0]+e[0]*s,.098,q[1]+e[1]*s],[q[0]+f[0]*s,.098,q[1]+f[1]*s],.005,C.gold); }); k.box(q[2]*.8,.012,q[2]*.8,q[0],.046,q[1],W.stone); });
  k.st=2; pm(function(s){ k.box(.030,.10,.54,s*.555,y,.22,W.lime,W.stone); }); k.box(1.14,.10,.030,0,y,.49,W.lime,W.stone); [-.555,0,.555].forEach(function(x){ k.box(.07,.15,.07,x,y,.49,W.stone); });
  for(i=0;i<26;i++){ var c=i%7,r=Math.floor(i/7),x=-.42+c*.14,z=.04+r*.12; if(c===4&&r===0||rnd(i+5)<.18) continue; house(k,x+(rnd(i)-.5)*.02,y,z,.075,.04+.07*rnd(i+30),.062,mix(W.lime,W.sand,rnd(i+50))); }
  k.st=3; k.box(.17,.02,.14,-.42,y+.02,.31,W.stone); for(i=0;i<4;i++) pm(function(s){ col(k,-.48+i*.04,y+.03,.31+s*.055,.11,.009,C.pale,7); }); k.gable(.18,.05,.15,-.42,y+.14,.31,C.gold,C.ivory); [-.555,0,.555].forEach(function(x){ k.box(.085,.02,.085,x,y+.15,.49,C.gold); }); [[-.40,-.16,.5],[.46,-.20,-.7]].forEach(function(q){ k.at(q[0],.02,q[1],q[2],1,function(){ k.box(.038,.024,.16,0,0,0,W.wood,C.shade); k.beam([0,.02,0],[0,.12,0],.006,W.wood); k.box(.09,.06,.004,0,.052,.006,C.pale); }); }); k.st=0; });

/* 알렉산드리아 도서관: 기둥 회랑과 두루마리 서가. 실제 모습은 전하지 않아 헬레니즘 회랑 건물로 재현한다 */
R('alx-library',function(k){ k.st=1; k.box(1.12,.03,.86,0,0,0,W.stone,W.lime).box(1.02,.03,.76,0,.03,0,C.shade,C.ivory).box(.92,.03,.66,0,.06,0,W.stone,C.ivory); k.st=2; var y=.09,i; k.box(.84,.34,.38,0,y,-.11,W.lime,W.stone); pm(function(s){ k.box(.16,.30,.52,s*.36,y,.02,C.ivory,W.stone); }); for(i=0;i<10;i++) col(k,-.27+i*.06,y,.20,.30,.017,C.pale); for(i=0;i<8;i++) col(k,-.245+i*.07,y,.135,.30,.014,W.lime);
  for(i=0;i<6;i++) for(var j=0;j<4;j++){ k.box(.060,.046,.010,-.225+i*.09,y+.05+j*.058,.082,W.dark); for(var q=0;q<3;q++) k.cyl(.0075,.0075,.012,-.243+i*.09+q*.018,y+.056+j*.058,.088,q%2?C.gold:C.pale,5); }
  k.st=3; k.box(.66,.030,.34,0,y+.30,.09,C.ivory).box(.68,.016,.36,0,y+.33,.09,C.gold); k.gable(.70,.10,.38,0,y+.346,.09,W.tile,C.ivory); pm(function(s){ k.box(.20,.026,.56,s*.36,y+.30,.02,C.gold); k.at(s*.36,y+.326,.02,PI/2,1,function(){ k.gable(.56,.06,.20,0,0,0,W.tile,C.ivory); }); }); k.box(.88,.024,.40,0,y+.34,-.13,C.gold); k.dome(.13,.10,0,y+.44,-.15,C.ivory,14,4);
  k.lathe([[.030,0],[.026,.05],[.034,.09],[.012,.105],[.020,.135],[0,.155]],-.13,.09,.37,C.gold,8); k.lathe([[.030,0],[.026,.05],[.034,.09],[.012,.105],[.020,.135],[0,.155]],.13,.09,.37,C.gold,8); k.st=0; });

/* 페르세폴리스 아파다나: 높은 기단, 두 갈래 계단, 황소 머리 기둥 */
R('alx-persepolis',function(k){ k.st=1; k.box(1.20,.13,.94,0,0,0,W.stone,W.lime); k.box(1.02,.05,.70,0,.13,-.06,C.shade,C.ivory); for(var i=0;i<7;i++) pm(function(s){ k.box(.060,.018*(i+1),.10,s*(.50-i*.052),0,.52,i%2?C.shade:C.ivory); }); k.box(.22,.13,.10,0,0,.52,C.ivory);
  for(i=0;i<22;i++){ var x=-.52+i*.0495; if(Math.abs(x)<.12) continue; k.box(.018,.058,.008,x,.045,.474,i%3?C.pale:C.gold); k.cyl(.008,.006,.014,x,.103,.476,C.pale,5); }
  k.st=2; var y=.18,h=.52; for(i=0;i<6;i++) for(var j=0;j<4;j++){ var X=-.42+i*.168,Z=.20-j*.165; k.lathe([[.030,0],[.030,.012],[.022,.040],[.0165,.055],[.0140,h*.80],[.022,h*.84],[.017,h*.88],[.026,h*.94]],X,y,Z,(i+j)%2?C.ivory:W.lime,10); } pm(function(s){ k.box(.10,.30,.17,s*.545,.13,.30,C.ivory,W.lime); });
  k.st=3; for(i=0;i<6;i++) for(j=0;j<4;j++){ X=-.42+i*.168; Z=.20-j*.165; k.box(.022,.030,.080,X,y+h*.94,Z,C.gold); pm(function(s){ k.box(.018,.026,.022,X,y+h*.955,Z+s*.046,C.gold); k.beam([X-.008,y+h*1.0,Z+s*.050],[X-.014,y+h*1.05,Z+s*.054],.005,C.pale); k.beam([X+.008,y+h*1.0,Z+s*.050],[X+.014,y+h*1.05,Z+s*.054],.005,C.pale); }); }
  for(j=0;j<4;j++) k.box(.92,.026,.030,0,y+h*1.0,.20-j*.165,W.wood); for(i=0;i<9;i++) k.box(.022,.018,.60,-.42+i*.105,y+h*1.05,-.047,mix(W.wood,C.shade,.2)); k.box(.98,.024,.40,0,y+h*1.085,-.14,W.red,C.gold); pm(function(s){ k.lathe([[.030,0],[.036,.03],[.030,.06],[.038,.066],[.036,.10],[0,.11]],s*.545,.43,.37,C.gold,8); k.box(.055,.075,.05,s*.545,.30,.40,C.gold); }); k.st=0; });
})(window);
