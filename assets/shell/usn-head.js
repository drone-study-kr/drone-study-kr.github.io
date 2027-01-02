/* 우산노트 공용 셸 · 머리 스크립트 v1.9 (2027-01-01)
   페이지 <head> 에서 가장 먼저 동기 실행한다. 엔진보다 먼저 있어야 하는 여덟 가지만 담는다.
   ① USHELL.alt / USHELL.zd  카메라 거리에 사용자 배율(userZoomScale)을 곱한다. 자동 카메라가 정한 기본 거리는 건드리지 않는다
   ② USHELL.cap           화질 단계에 맞춘 DPR 상한 (절약 1.0)
   ③ 절약 단계의 점 입자 절반
   ④ <usn-select>      네이티브 <select> 를 대신하는 요소. 안드로이드 기본 선택 창이 뜨지 않는다
   ⑤ 설치 정보          <link rel="manifest"> 가 없는 페이지(명작관·스페셜 본편)에 /manifest.json 을, 모든 본편에 iOS 홈 화면 정보를, 구조화 데이터가 없는 편에 schema.org 정보를 이어 준다. 화면에는 아무것도 그리지 않고, 브라우저가 스스로 띄우는 설치 배너도 막는다(홈 화면에 추가는 홈의 ⚙ 설정에서만)
   ⑥ 키보드           지도의 Space = 재생·멈춤, Esc = 펼친 ⚙ 접기, 안내 단추의 포커스 테두리. 열린 창의 Esc 는 그 창이 먼저 받는다
   ⑦ 바깥 링크         새 창으로 여는 링크는 누르는 순간 rel="noopener noreferrer" 를 갖춘다(본편 안에 적힌 것까지)
   ⑧ 터치             누를 때 브라우저가 칠하는 강조색을 모든 요소에서 끈다(규격 S32). all:initial 로 되돌린 상자가 있어 * 와 !important 로 적는다 */
(function(w,d){
'use strict';
if(w.USHELL) return;
/* ⑧ 터치 */
(function(){ var s=d.createElement('style'); s.id='usn-touch-css'; s.textContent='html,*{-webkit-tap-highlight-color:transparent!important}'; (d.head||d.documentElement).appendChild(s); })();
/* ⑤ 설치 정보 */
w.addEventListener('beforeinstallprompt',function(e){ e.preventDefault(); });
if(w.top===w) d.addEventListener('DOMContentLoaded',function(){
  function add(tag,sel,at){ if(d.querySelector(sel)) return; var e=d.createElement(tag),k; for(k in at) e.setAttribute(k,at[k]); d.head.appendChild(e); }
  add('link','link[rel="manifest"]',{rel:'manifest',href:'/manifest.json'});
  [['mobile-web-app-capable','yes'],['apple-mobile-web-app-capable','yes'],['apple-mobile-web-app-status-bar-style','black'],['apple-mobile-web-app-title','우산노트']].forEach(function(m){ add('meta','meta[name="'+m[0]+'"]',{name:m[0],content:m[1]}); });
  /* 본문에 구조화 데이터가 없는 편(명작관 본편 등)은 그 페이지의 공유 정보로 만들어 넣는다. 화면에는 보이지 않는다 */
  var g=function(k){ var e=d.querySelector('meta[property="'+k+'"],meta[name="'+k+'"]'); return e?e.content:''; }, c=d.querySelector('link[rel="canonical"]'), H='https://usannote.com/';
  if(c&&g('og:title')&&!/noindex/.test(g('robots'))&&!d.querySelector('script[type="application/ld+json"]')){
    var u=c.href, n=g('og:title').replace(/\s*[—|·-]\s*우산노트.*$/,''), up=/\/specials\//.test(u)?['3D 스페셜',H+'specials/']:null, L=['ko','en','ja','zh-Hant','zh-Hans'], org={'@id':H+'#organization'},
      li=[['우산노트',H]].concat(up?[up]:[],[[n,u]]).map(function(x,i){ return {'@type':'ListItem',position:i+1,name:x[0],item:x[1]}; }), j=d.createElement('script');
    j.type='application/ld+json';
    j.textContent=JSON.stringify({'@context':'https://schema.org','@graph':[
      {'@type':['Organization','EducationalOrganization'],'@id':org['@id'],name:'우산노트',alternateName:'Usan Note',url:H,logo:{'@type':'ImageObject',url:H+'icons/icon-512.png',width:512,height:512}},
      {'@type':'WebSite','@id':H+'#website',url:H,name:'우산노트',alternateName:'Usan Note',inLanguage:L,publisher:org},
      {'@type':'LearningResource','@id':u+'#learning',url:u,name:n,description:g('og:description')||g('description'),image:g('og:image'),learningResourceType:'3D 체험',inLanguage:L,isAccessibleForFree:true,isPartOf:{'@id':H+'#website'},provider:org},
      {'@type':'BreadcrumbList','@id':u+'#breadcrumb',itemListElement:li}]});
    d.head.appendChild(j);
  }
});
var U=w.USHELL={v:'1.0', z:1, zt:1, eco:false, auto:true, gfx:'auto', dirty:null, onq:null}, root=d.documentElement;
var ZMIN=.45, ZMAX=2.5;
U.slug=(location.pathname.split('/').pop()||'index').replace(/\.html$/,'')||'index';
U.get=function(k,f){ try{ var v=localStorage.getItem('usannote_'+k); return v===null?f:v; }catch(e){ return f; } };
U.put=function(k,v){ try{ if(v===null) localStorage.removeItem('usannote_'+k); else localStorage.setItem('usannote_'+k,String(v)); }catch(e){} };
U.film=/[?&](clean=1|preview=60)(&|$)/.test(location.search);
U.clampZ=function(v){ v=+v; return isFinite(v)&&v>0?Math.min(U.zmax(),Math.max(ZMIN,v)):1; };
/* 가장 멀리: 보통은 기본 거리의 2.5배. 편이 U.far(구 중심에서 잰 거리를 돌려주는 함수)를 주면 그 거리까지 물러난다(episode.json 의 globe.zoomOut) */
U.zmax=function(){ var f=U.far&&U.far(); return f&&f.to>1&&f.base>1.01?Math.max(ZMAX,(f.to-1)/(f.base-1)):ZMAX; };

/* ① 배율 */
if(!U.film){ U.z=U.zt=U.clampZ(U.get('zoom_v1:'+U.slug,1)); U.auto=U.get('autocam_v1:'+U.slug,'1')!=='0'; }
/* 구 표면에서 카메라까지의 거리 × 배율. dist 는 구 중심에서 잰 값, lo 는 표면을 뚫지 않는 하한 */
U.alt=function(dist,lo){ if(U.z===1) return dist; var d=1+(dist-1)*U.z, f=U.z>ZMAX&&U.far&&U.far(); if(U.z>ZMAX) d=Math.min(d,Math.max(1+(dist-1)*ZMAX,f?f.to:0)); return Math.max(Math.min(dist,lo||1.05),d); };
/* {D:거리} 모양의 구도 */
U.zd=function(p){ if(U.z===1||!p) return p; var o={}; for(var k in p) o[k]=p[k]; o.D=p.D*U.z; return o; };
/* 자동 카메라 OFF: 끈 순간의 구도에 머문다 */
var held={};
U.pose=function(k,v){ if(U.auto){ held={}; return v; } return held[k]||(held[k]=v&&v.slice?v.slice():v); };

/* ② DPR */
U.cap=function(){ return U.eco?1:9; };
try{
  var own=Object.getOwnPropertyDescriptor(w,'devicePixelRatio'), g=own&&own.get;
  if(g&&own.configurable) Object.defineProperty(w,'devicePixelRatio',{configurable:true,enumerable:true,get:function(){ return Math.min(g.call(w),U.cap()); },set:own.set});
}catch(e){}
U.gfx=U.get('gfx_v1','auto'); if(['auto','ultra','std','eco'].indexOf(U.gfx)<0) U.gfx='auto';
if(U.gfx==='eco'&&!U.film) U.eco=true;

/* ③ 점 입자 */
['WebGL2RenderingContext','WebGLRenderingContext'].forEach(function(n){
  var P=w[n]&&w[n].prototype; if(!P||!P.drawArrays) return; var f=P.drawArrays;
  P.drawArrays=function(m,a,c){ return f.call(this,m,a,U.eco&&m===0&&c>600?c>>1:c); };
});

/* ⑥ 키보드 */
if(!U.film){
  d.addEventListener('keydown',function(e){
    if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||root.classList.contains('usn-lock')) return;
    if(e.key==='Escape'){
      if(d.querySelector('.uwb-pop:not([hidden]),dialog[open],.usn-menu,.usn-set,#langPop:not([hidden]),#themePop:not([hidden])')) return;
      Array.prototype.forEach.call(d.querySelectorAll('.usn-morph'),function(b){ var g=b.usnGear; if(g&&g.state()==='open') g.fold(); });
    } else if((e.key===' '||e.key==='Spacebar')&&!e.repeat){
      var a=d.activeElement, p=d.getElementById('gvPlay');
      if(!p||p.disabled||!p.getClientRects().length||(a&&a!==d.body&&a.matches('a[href],button,input,textarea,select,summary,usn-select,[role],[tabindex],[contenteditable]'))) return;
      e.preventDefault(); p.click();
    }
  });
  d.addEventListener('DOMContentLoaded',function(){ if(!d.getElementById('gvPlay')&&!/-map(\.html)?$/.test(location.pathname)) return; var t=d.createElement('style'); t.id='usnHeadFocus'; t.textContent='html:not(#_#_) :is(#gvTutSkip,#gvTutNext):focus-visible{outline:2px solid #fbf7ee!important;outline-offset:2px!important}'; d.head.appendChild(t); });
}

/* ⑦ 바깥 링크 */
['click','auxclick'].forEach(function(t){ d.addEventListener(t,function(e){ var a=e.target&&e.target.closest&&e.target.closest('a[target="_blank"]'); if(a) a.relList.add('noopener','noreferrer'); },true); });

/* ④ 선택 상자 */
var menu=null;
U.closeMenu=function(){ if(!menu) return; var m=menu; menu=null; d.removeEventListener('pointerdown',m.out,true); w.removeEventListener('keydown',m.key,true); w.removeEventListener('resize',U.closeMenu); if(m.el.parentNode) m.el.parentNode.removeChild(m.el); if(m.a&&m.a.setAttribute) m.a.setAttribute('aria-expanded','false'); };
var MCSS='position:fixed;z-index:2147483000;box-sizing:border-box;min-width:148px;max-width:min(300px,calc(100vw - 16px));max-height:min(60vh,360px);overflow:auto;overscroll-behavior:contain;padding:5px;border:1px solid var(--usn-edge,rgba(217,177,84,.38));border-radius:12px;background:var(--usn-panel-s,rgba(10,20,38,.96));box-shadow:0 14px 34px rgba(0,0,0,.55);font:600 14px/1.3 "Pretendard","Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;letter-spacing:0;color:#E9E2D0;-webkit-tap-highlight-color:transparent;';
/* items:[{value,label,lang}] · 한 번 누르면 바로 바뀐다 */
U.menu=function(a,items,cur,pick,label){
  if(menu&&menu.a===a){ U.closeMenu(); return; } U.closeMenu();
  var b=d.createElement('div'); b.className='usn-menu'; b.setAttribute('role','listbox'); if(label) b.setAttribute('aria-label',label); b.style.cssText=MCSS;
  items.forEach(function(it){ var o=d.createElement('div'), on=String(it.value)===String(cur); o.setAttribute('role','option'); o.setAttribute('aria-selected',on?'true':'false'); o.tabIndex=-1; if(it.lang) o.lang=it.lang; o.textContent=it.label;
    o.style.cssText='display:flex;align-items:center;min-height:42px;padding:0 12px;border-radius:8px;cursor:pointer;white-space:nowrap;outline:0;'+(on?'background:var(--usn-soft,rgba(217,177,84,.2));color:var(--usn-accent,#F1D28A);':'');
    o.addEventListener('pointerenter',function(){ if(!on) o.style.background='var(--usn-hair,rgba(217,177,84,.1))'; }); o.addEventListener('pointerleave',function(){ if(!on) o.style.background=''; });
    o.addEventListener('focus',function(){ o.style.boxShadow='inset 0 0 0 2px rgba(241,210,138,.75)'; }); o.addEventListener('blur',function(){ o.style.boxShadow=''; });
    o.addEventListener('click',function(e){ e.stopPropagation(); U.closeMenu(); pick(it.value); }); b.appendChild(o); });
  ['pointerdown','pointerup','click','touchstart','wheel'].forEach(function(t){ b.addEventListener(t,function(e){ e.stopPropagation(); },{passive:true}); });
  d.body.appendChild(b); U.place(b,a);
  var L=b.children, m=menu={a:a,el:b,out:function(e){ if(b.contains(e.target)||a.contains&&a.contains(e.target)) return; U.closeMenu(); },
    key:function(e){ var i=Array.prototype.indexOf.call(L,d.activeElement); if(e.key==='Escape'||e.key==='Tab'){ U.closeMenu(); if(a.focus) a.focus(); } else if(e.key==='ArrowDown') L[Math.min(L.length-1,i+1)].focus(); else if(e.key==='ArrowUp') L[Math.max(0,i-1)].focus(); else if((e.key==='Enter'||e.key===' ')&&i>=0) L[i].click(); else return; e.preventDefault(); e.stopImmediatePropagation(); }};
  d.addEventListener('pointerdown',m.out,true); w.addEventListener('keydown',m.key,true); w.addEventListener('resize',U.closeMenu);
  if(a.setAttribute) a.setAttribute('aria-expanded','true');
  var s=b.querySelector('[aria-selected="true"]')||L[0]; if(s) s.focus({preventScroll:true});
};
/* 누른 것 곁에 둔다. 지도 가로 전체화면(90도로 돌린 화면)에서는 같이 돌린다 */
U.place=function(b,a){
  var r=a.getBoundingClientRect(), W=innerWidth, H=innerHeight, bw=b.offsetWidth, bh=b.offsetHeight, x, y;
  if(root.classList.contains('ux-land')){ b.style.maxHeight=(W-24)+'px'; b.style.maxWidth=(H-24)+'px'; bw=b.offsetWidth; bh=b.offsetHeight;
    var cx=r.left-8-bh/2; if(cx-bh/2<8) cx=Math.min(W-8-bh/2,r.right+8+bh/2); var cy=Math.min(H-8-bw/2,Math.max(8+bw/2,r.bottom-bw/2)); b.style.left=(cx-bw/2)+'px'; b.style.top=(cy-bh/2)+'px'; b.style.transform='rotate(90deg)'; return; }
  x=Math.min(W-bw-8,Math.max(8,r.right-bw)); y=r.bottom+8; if(y+bh>H-8) y=r.top-8-bh>=8?r.top-8-bh:Math.max(8,H-bh-8);
  b.style.left=x+'px'; b.style.top=y+'px';
};
if(w.customElements&&!customElements.get('usn-select')){
  var CSS=':host{display:inline-flex;align-items:center;gap:7px;box-sizing:border-box;cursor:pointer;-webkit-user-select:none;user-select:none;white-space:nowrap;-webkit-tap-highlight-color:transparent;outline:0}:host([hidden]){display:none}:host(:focus-visible){outline:2px solid #E3B85C;outline-offset:2px}span{overflow:hidden;text-overflow:ellipsis}svg{flex:0 0 10px;width:10px;height:7px;opacity:.75}slot{display:none}';
  var Sel=function(){ var self=Reflect.construct(HTMLElement,[],Sel); var s=self.attachShadow({mode:'open'}); s.innerHTML='<style>'+CSS+'</style><span></span><svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><slot></slot>';
    self._v=null; new MutationObserver(function(){ self._sync(); }).observe(self,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['value','label']});
    self.addEventListener('click',function(e){ e.stopPropagation(); self._open(); });
    self.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '||e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); e.stopPropagation(); self._open(); } });
    return self; };
  Sel.prototype=Object.create(HTMLElement.prototype); Sel.prototype.constructor=Sel; Object.setPrototypeOf(Sel,HTMLElement); Sel.formAssociated=true;
  var def=function(k,o){ o.configurable=true; Object.defineProperty(Sel.prototype,k,o); };
  def('options',{get:function(){ return this.querySelectorAll('option'); }});
  def('selectedIndex',{get:function(){ var o=this.options, v=this.value; for(var i=0;i<o.length;i++) if(o[i].value===v) return i; return -1; },set:function(i){ var o=this.options[i]; this._v=o?o.value:null; this._sync(); }});
  def('value',{get:function(){ var o=this.options, i, s=null; if(this._v!==null) for(i=0;i<o.length;i++) if(o[i].value===this._v) return this._v; for(i=0;i<o.length;i++) if(o[i].hasAttribute('selected')){ s=o[i].value; break; } return s!==null?s:(o[0]?o[0].value:''); },set:function(v){ this._v=String(v); this._sync(); }});
  def('disabled',{get:function(){ return this.hasAttribute('disabled'); },set:function(b){ this.toggleAttribute('disabled',!!b); }});
  Sel.prototype.add=function(o){ this.appendChild(o); };
  Sel.prototype.connectedCallback=function(){ if(!this.hasAttribute('tabindex')) this.tabIndex=0; this.setAttribute('role','combobox'); this.setAttribute('aria-haspopup','listbox'); if(!this.hasAttribute('aria-expanded')) this.setAttribute('aria-expanded','false'); this._sync(); };
  Sel.prototype._sync=function(){ var i=this.selectedIndex, o=this.options[i]; this.shadowRoot.querySelector('span').textContent=o?(o.label||o.textContent):''; };
  Sel.prototype._pick=function(v){ if(v===this.value) return; this.value=v; this.dispatchEvent(new Event('input',{bubbles:true})); this.dispatchEvent(new Event('change',{bubbles:true})); };
  Sel.prototype._items=function(){ return Array.prototype.map.call(this.options,function(o){ return {value:o.value,label:o.label||o.textContent,lang:o.lang||''}; }); };
  Sel.prototype._open=function(){ if(this.disabled) return; var t=this; U.menu(t,t._items(),t.value,function(v){ t._pick(v); },t.getAttribute('aria-label')||''); };
  customElements.define('usn-select',Sel);
}
})(window,document);
