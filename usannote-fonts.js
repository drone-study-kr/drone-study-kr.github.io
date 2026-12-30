/* USANNOTE · font package (SIL OFL): Hahmlet, Pretendard — 3d-lite
   한국어: 그 편에 나오는 글자만 담은 작은 글꼴 · 다른 언어: 라틴+기호만 (원본에도 한자·가나는 없어 기기 글꼴을 쓴다)
   대본의 한글이 바뀌면(h 값이 다르면) 자동으로 원본 전체 글꼴을 쓴다. 이때 build/ 를 다시 돌리면 다시 작아진다 */
(function(){
var M={bible:{h:3178879803,f:[["Hahmlet",500,"hahmlet-500-bible.a6c0d03c.woff2"],["Hahmlet",600,"hahmlet-600-bible.9b8f5452.woff2"],["Pretendard",500,"pretendard-500-bible.30c8bf2a.woff2"],["Pretendard",600,"pretendard-600-bible.a6740660.woff2"]]},
crusades:{h:2874939832,f:[["Hahmlet",500,"hahmlet-500-crusades.f0a86787.woff2"],["Hahmlet",600,"hahmlet-600-crusades.fa2ec6ba.woff2"],["Pretendard",500,"pretendard-500-crusades.6946d3f8.woff2"],["Pretendard",600,"pretendard-600-crusades.a06d35b6.woff2"]]},
discovery:{h:1177706719,f:[["Hahmlet",500,"hahmlet-500-discovery.a6c0d03c.woff2"],["Hahmlet",600,"hahmlet-600-discovery.df7e7e6b.woff2"],["Pretendard",500,"pretendard-500-discovery.4a5135d3.woff2"],["Pretendard",600,"pretendard-600-discovery.974dd34f.woff2"]]},
korea:{h:254886611,f:[["Hahmlet",500,"hahmlet-500-korea.a6c0d03c.woff2"],["Hahmlet",600,"hahmlet-600-korea.71cfe0b7.woff2"],["Pretendard",500,"pretendard-500-korea.c250113e.woff2"],["Pretendard",600,"pretendard-600-korea.e1ac5552.woff2"]]},
moneypower:{h:1503004613,f:[["Hahmlet",500,"hahmlet-500-moneypower.a6c0d03c.woff2"],["Hahmlet",600,"hahmlet-600-moneypower.982f6d52.woff2"],["Pretendard",500,"pretendard-500-moneypower.bb45c36b.woff2"],["Pretendard",600,"pretendard-600-moneypower.c4be3d48.woff2"]]},
roman:{h:2857516484,f:[["Hahmlet",500,"hahmlet-500-roman.94832a85.woff2"],["Hahmlet",600,"hahmlet-600-roman.e0e93f43.woff2"],["Pretendard",500,"pretendard-500-roman.09ab0b20.woff2"],["Pretendard",600,"pretendard-600-roman.89f43327.woff2"]]},
worldciv:{h:2383526713,f:[["Hahmlet",500,"hahmlet-500-worldciv.a6c0d03c.woff2"],["Hahmlet",600,"hahmlet-600-worldciv.e43c6341.woff2"],["Pretendard",500,"pretendard-500-worldciv.6d593628.woff2"],["Pretendard",600,"pretendard-600-worldciv.91e1546d.woff2"]]},
ww1:{h:3481924288,f:[["Hahmlet",500,"hahmlet-500-ww1.a6c0d03c.woff2"],["Hahmlet",600,"hahmlet-600-ww1.ab32423a.woff2"],["Pretendard",500,"pretendard-500-ww1.fa9c2d0f.woff2"],["Pretendard",600,"pretendard-600-ww1.ea4b4fd4.woff2"]]},
ww2:{h:2199411225,f:[["Hahmlet",500,"hahmlet-500-ww2.a6c0d03c.woff2"],["Hahmlet",600,"hahmlet-600-ww2.dfed4cdd.woff2"],["Pretendard",500,"pretendard-500-ww2.ea49f046.woff2"],["Pretendard",600,"pretendard-600-ww2.91b4f61d.woff2"]]}};
var Z=[["Hahmlet",500,"hahmlet-500-intl.a6c0d03c.woff2"],["Hahmlet",600,"hahmlet-600-intl.481ccb89.woff2"],["Pretendard",500,"pretendard-500-intl.3ccf394a.woff2"],["Pretendard",600,"pretendard-600-intl.484c16ce.woff2"]],A=[["Hahmlet",500,"hahmlet-500-full.e7d5016e.woff2"],["Hahmlet",600,"hahmlet-600-full.9815b4d6.woff2"],["Pretendard",500,"pretendard-500-full.c90c17c7.woff2"],["Pretendard",600,"pretendard-600-full.a6646062.woff2"]];
var D=document,S=D.currentScript,B=new URL('assets/3d-lite/fonts/',S&&S.src||location.href).href,U=window.U3DLang,q=/[?&]lang=(en|ja|zh-cn|zh-tw)\b/i.exec(location.search),c=U&&U.cur||(q?q[1].toLowerCase():'ko');
var e=D.querySelector('script[data-film]'),k=e&&e.getAttribute('data-film'),m=M[k],P=!k?A:c!=='ko'?Z:m?m.f:A;
function H(x){var s=JSON.stringify(x).replace(/[^\uac00-\ud7a3]+/g,''),h=2166136261,i;for(i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)>>>0;return h;}
P.forEach(function(f){var l=D.createElement('link');l.rel='preload';l.as='font';l.type='font/woff2';l.crossOrigin='anonymous';l.href=B+f[2];D.head.appendChild(l);});
if(U&&U.load&&k&&k!=='discovery'){var o=U.load;U.load=function(t){return o(t).then(function(x){if(c==='ko'){if(!m||H(x)!==m.h){P=A;console.info('[3d-lite] 대본 글자가 바뀌어 전체 글꼴을 씁니다:',k);}}else if(x&&x.lang!==c)P=m?m.f:A;return x;});};}
Object.defineProperty(window,'__FONTS',{configurable:true,get:function(){return P.map(function(f){return{family:f[0],weight:f[1],src:B+f[2]};});}});
})();
