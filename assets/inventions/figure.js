/* 인류 100대 발명품 — 설명 패널 그림 + [사진만 | 함께 | 글만] 전환 v1 (2026-12-31)
   · 단어장(usannote-wordbook.js)이 패널을 그릴 때마다 보내는 'uwb:draw' 신호를 받아 제목 아래에 붙는다
   · 그림 목록·출처·라이선스는 credits.json 한 곳. 사진으로 바꾸려면 img/<id>.webp 를 갈고 그 항목을 kind:"photo" 로 고친다
     (photo 는 author·license·source 가 모두 있어야 나온다. 없으면 그림 칸을 비운다)
   · 고른 보기는 localStorage 에 남는다. '글만'에서는 그림을 내려받지 않는다 */
(function(){
'use strict';
var D=document,SLUG='100-inventions-3d',KEY='usannote_invent_view_v1',BASE=new URL('.',D.currentScript.src).href,V='?v=1';
var MODE=['photo','both','text'],LT=['ko','en','ja','zh-Hant','zh-Hans'];
var T={
 photo:['사진만','Picture only','画像のみ','只看圖片','只看图片'],
 both:['함께','Both','両方','圖文並列','图文并列'],
 text:['글만','Text only','文章のみ','只看文字','只看文字'],
 group:['보기 방식','View','表示方法','顯示方式','显示方式'],
 own:['우산노트가 그린 일러스트 (실물 사진 아님)','Illustration by Usan Note, not a photograph','Usan Note 制作のイラスト（実物の写真ではありません）','Usan Note 繪製的插圖（非實物照片）','Usan Note 绘制的插图（非实物照片）'],
 photoBy:['사진','Photo','写真','照片','照片']
};
function el(t,c,x){var e=D.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(t==='button')e.type='button';return e}
var mode='both';
try{var s=localStorage.getItem(KEY);if(MODE.indexOf(s)>=0)mode=s}catch(e){}
var DB=null,wait=null;
function load(){return wait=wait||fetch(BASE+'credits.json'+V).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(j){return DB=j.items}).catch(function(){wait=null;return null})}
function http(u){return typeof u==='string'&&/^https:\/\//.test(u)}
function fill(fig,id,l,L){
 var c=DB&&DB[id],photo=c&&c.kind==='photo';
 if(!c||photo&&!(c.author&&c.license&&http(c.source))){fig.hidden=true;return}
 var box=el('div','uwbf-box'),im=el('img'),cap=el('figcaption');
 im.loading='lazy';im.decoding='async';im.width=c.w;im.height=c.h;im.alt=l.t;
 im.onerror=function(){fig.hidden=true};
 im.src=BASE+c.src+V;box.appendChild(im);fig.appendChild(box);
 if(photo){
  cap.appendChild(D.createTextNode(T.photoBy[L]+': '+c.author+' · '));
  var a=el('a',null,c.license);a.href=http(c.licenseUrl)?c.licenseUrl:c.source;var b=el('a',null,'Wikimedia Commons');b.href=c.source;
  [a,b].forEach(function(x){x.target='_blank';x.rel='noopener noreferrer'});cap.appendChild(a);cap.appendChild(D.createTextNode(' · '));cap.appendChild(b);
 }else cap.textContent=T.own[L];
 fig.appendChild(cap)}
addEventListener('uwb:draw',function(e){
 var d=e.detail;if(!d||d.p!==SLUG)return;
 var now=d.now,hd=now.querySelector('.uwb-hd');if(!hd)return;
 var bar=el('div','uwbf-bar'),fig=el('figure','uwbf');
 bar.setAttribute('role','group');bar.setAttribute('aria-label',T.group[d.ui]);bar.lang=LT[d.ui];
 MODE.forEach(function(m){var b=el('button',null,T[m][d.ui]);b.setAttribute('data-m',m);
  b.addEventListener('click',function(){mode=m;try{localStorage.setItem(KEY,m)}catch(x){}show()});bar.appendChild(b)});
 function show(){now.setAttribute('data-fig',mode);[].forEach.call(bar.children,function(b){b.setAttribute('aria-pressed',b.getAttribute('data-m')===mode?'true':'false')})}
 show();hd.after(bar,fig);
 if(DB)fill(fig,d.id,d.l,d.lang);else load().then(function(){if(fig.isConnected)fill(fig,d.id,d.l,d.lang)})
});
})();
