// 페이지에 먼저 넣는 계측 코드. window.__P 에 결과를 모은다.
(opt=>{
  const P=window.__P={lcp:null,cls:0,shifts:[],long:[],fcp:null,ready:null,raf:0,errs:[]};
  const obs=(t,f)=>{try{new PerformanceObserver(l=>l.getEntries().forEach(f)).observe({type:t,buffered:true})}catch(e){}};
  const desc=e=>{if(!e)return '';try{return (e.tagName+(e.id?'#'+e.id:'')+(e.className&&e.className.baseVal===undefined&&e.className?'.'+String(e.className).trim().split(/\s+/).slice(0,2).join('.'):'')).slice(0,80)}catch(_){return ''}};
  obs('largest-contentful-paint',e=>{P.lcp={t:e.startTime,size:e.size,url:(e.url||'').slice(0,140),el:desc(e.element),txt:e.element?(e.element.textContent||'').trim().slice(0,40):''};(P.lcps=P.lcps||[]).push([Math.round(e.startTime),e.size,P.lcp.el])});
  obs('paint',e=>{if(e.name==='first-contentful-paint')P.fcp=e.startTime});
  obs('longtask',e=>P.long.push([Math.round(e.startTime),Math.round(e.duration)]));
  let s=0,s0=0,s1=0;
  obs('layout-shift',e=>{if(e.hadRecentInput)return;if(e.startTime-s1<1000&&e.startTime-s0<5000)s+=e.value;else{s=e.value;s0=e.startTime}s1=e.startTime;P.cls=Math.max(P.cls,s);if(e.value>.002)P.shifts.push([Math.round(e.startTime),+e.value.toFixed(4),(e.sources||[]).slice(0,3).map(x=>desc(x.node)).join(' | ')])});
  addEventListener('error',e=>P.errs.push(String(e.message||(e.target&&(e.target.src||e.target.href))).slice(0,160)),true);
  // 로딩 화면(#usLoader)이 걷히기 시작하는 때 = 작품이 보이는 때
  let seen=false;const iv=setInterval(()=>{const el=document.getElementById('usLoader');if(el)seen=true;if(seen&&(!el||el.classList.contains('usl-out'))){P.ready=performance.now();clearInterval(iv)}},50);
  const raf=window.requestAnimationFrame;(function f(){P.raf++;raf(f)})();
  // ── WebGL ──
  const G=P.gl={ctx:[],frame:{d:0,t:0},frames:[],peak:{d:0,t:0},programs:0,shaderMs:0};
  const B={6408:4,6407:3,6409:1,6410:2,6406:1,33321:1,33323:2,32849:3,32856:4,35905:3,35907:4,33325:2,33327:4,34843:6,34842:8,33326:4,33328:8,34837:12,34836:16,35898:4,35901:4,32857:4,33189:2,33190:4,36012:4,35056:4,36013:8,34041:4,6402:4,33319:2,6403:1,33322:2,36168:1,33330:1,33336:2,36220:4,36756:1,36757:2,32854:2,32855:2,36194:2,36208:16,36226:8,33334:4,33340:8};
  const BPP={33776:.5,33777:.5,33778:1,33779:1,37492:.5,37496:1,37808:1,36492:1,37493:.5,37497:1,35916:.5,35917:.5,35918:1,35919:1};
  const ty=(f,t)=>{const c={6408:4,6407:3,6409:1,6410:2,6406:1,6403:1,33319:2,6402:1}[f];if(!c)return B[f]||4;if(t===5126)return c*4;if(t===5131||t===36193)return c*2;if(t===5125)return c*4;if(t===33635||t===32819||t===32820)return 2;return c===3?4:c};
  const wrap=(C)=>{if(!C)return;const p=C.prototype;
    const st=g=>g.__s||(g.__s=(()=>{const o={tex:new Map(),rb:new Map(),buf:new Map(),unit:0,bound:{},rbound:null,bb:{},w:0,cv:g.canvas,peakTex:0};G.ctx.push(o);return o})());
    const key=(g,t)=>{const S=st(g);if(t>=34069&&t<=34074)t=34067;return S.unit+':'+t};
    const cur=(g,t)=>{const S=st(g),x=S.bound[key(g,t)];if(!x)return null;let r=S.tex.get(x);if(!r)S.tex.set(x,r={f:{},mip:false,st:0});return r};
    const ov=(n,f)=>{const o=p[n];if(o)p[n]=function(...a){f(this,a);return o.apply(this,a)}};
    ov('activeTexture',(g,a)=>{st(g).unit=a[0]});ov('bindTexture',(g,a)=>{st(g).bound[key(g,a[0])]=a[1]});ov('deleteTexture',(g,a)=>{st(g).tex.delete(a[0])});
    ov('bindRenderbuffer',(g,a)=>{st(g).rbound=a[1]});ov('deleteRenderbuffer',(g,a)=>{st(g).rb.delete(a[0])});
    ov('renderbufferStorage',(g,a)=>{const S=st(g);S.rb.set(S.rbound,a[2]*a[3]*(B[a[1]]||4))});
    ov('renderbufferStorageMultisample',(g,a)=>{const S=st(g);S.rb.set(S.rbound,Math.max(1,a[1])*a[3]*a[4]*(B[a[2]]||4))});
    ov('texImage2D',(g,a)=>{const r=cur(g,a[0]);if(!r)return;let w,h,fm,t,src='';if(a.length>=9||(a.length>=8&&typeof a[3]==='number')){w=a[3];h=a[4];fm=a[6];t=a[7];src=a[8]?'data':'rt'}else{const s=a[5];if(!s)return;w=s.videoWidth||s.naturalWidth||s.width||0;h=s.videoHeight||s.naturalHeight||s.height||0;fm=a[3];t=a[4];src=(s.constructor&&s.constructor.name)||'img';if(s.src)r.src=String(s.src).slice(0,110)}r.f[a[0]+':'+a[1]]=w*h*(a[2]>10000?(B[a[2]]||ty(fm,t)):ty(fm,t));if(a[1]===0){r.w=w;r.h=h;r.kind=src;r.fmt=a[2]}});
    ov('texSubImage2D',(g,a)=>{const r=cur(g,a[0]);if(!r)return;const s=a[a.length-1];if(s&&typeof s==='object'&&a.length<=7){r.kind=(s.constructor&&s.constructor.name)||r.kind;if(s.src)r.src=String(s.src).slice(0,110)}else if(s&&r.kind==='rt')r.kind='data'});
    ov('texStorage2D',(g,a)=>{const r=cur(g,a[0]);if(!r)return;let n=0;for(let i=0;i<a[1];i++)n+=Math.max(1,a[3]>>i)*Math.max(1,a[4]>>i);r.st=n*(BPP[a[2]]||B[a[2]]||4)*(a[0]===34067?6:1);r.w=a[3];r.h=a[4];r.kind='rt';r.fmt=a[2];r.lv=a[1]});
    ov('texStorage3D',(g,a)=>{const r=cur(g,a[0]);if(!r)return;let n=0;for(let i=0;i<a[1];i++)n+=Math.max(1,a[3]>>i)*Math.max(1,a[4]>>i);r.st=n*a[5]*(BPP[a[2]]||B[a[2]]||4);r.w=a[3];r.h=a[4];r.d=a[5];r.kind='3d'});
    ov('texImage3D',(g,a)=>{const r=cur(g,a[0]);if(!r)return;r.f['3:'+a[1]]=a[3]*a[4]*a[5]*(B[a[2]]||4);r.w=a[3];r.h=a[4];r.d=a[5];r.kind='3d'});
    ov('compressedTexImage2D',(g,a)=>{const r=cur(g,a[0]);if(!r)return;r.f[a[0]+':'+a[1]]=a[3]*a[4]*(BPP[a[2]]||1);if(a[1]===0){r.w=a[3];r.h=a[4];r.kind='compressed'}});
    ov('generateMipmap',(g,a)=>{const r=cur(g,a[0]);if(r)r.mip=true});
    ov('bindBuffer',(g,a)=>{st(g).bb[a[0]]=a[1]});ov('deleteBuffer',(g,a)=>{st(g).buf.delete(a[0])});
    ov('bufferData',(g,a)=>{const S=st(g);S.buf.set(S.bb[a[0]],typeof a[1]==='number'?a[1]:a[1]?a[1].byteLength:0)});
    ov('linkProgram',()=>{G.programs++});
    const tri=(m,n)=>m===4?n/3:(m===5||m===6)?Math.max(0,n-2):0;
    const dr=(n,c,i)=>{const o=p[n];if(!o)return;p[n]=function(...a){const k=i<0?1:a[i];G.frame.d++;G.frame.t+=tri(a[0],a[c])*k;if(opt.noop)return;return o.apply(this,a)}};
    dr('drawArrays',2,-1);dr('drawElements',1,-1);dr('drawArraysInstanced',2,3);dr('drawElementsInstanced',1,4);dr('drawRangeElements',3,-1);
  };
  wrap(window.WebGLRenderingContext);wrap(window.WebGL2RenderingContext);
  (function f(){const x=G.frame;if(x.d){G.frames.push([x.d,Math.round(x.t)]);if(G.frames.length>600)G.frames.shift();if(x.t>G.peak.t)G.peak.t=Math.round(x.t);if(x.d>G.peak.d)G.peak.d=x.d}G.frame={d:0,t:0};raf(f)})();
  const ext=window.WebGLRenderingContext&&WebGLRenderingContext.prototype.getExtension;
  P.report=()=>{const med=a=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[a.length>>1]:0};const last=G.frames.slice(-60);
    return {lcp:P.lcp,lcps:P.lcps,cls:P.cls,shifts:P.shifts.sort((a,b)=>b[1]-a[1]).slice(0,6),long:P.long,fcp:P.fcp,ready:P.ready,raf:P.raf,errs:P.errs.slice(0,8),
     gl:{contexts:G.ctx.length,programs:G.programs,drawMed:med(last.map(x=>x[0])),triMed:med(last.map(x=>x[1])),drawMax:Math.max(0,...last.map(x=>x[0])),triMax:Math.max(0,...last.map(x=>x[1])),peak:G.peak,framesSeen:G.frames.length,
      ctx:G.ctx.map(S=>{const tx=[...S.tex.values()].map(r=>{let b=r.st||Object.values(r.f).reduce((a,c)=>a+c,0);if(!r.st&&r.mip&&Object.keys(r.f).length<=6)b=Math.round(b*4/3);return {w:r.w,h:r.h,d:r.d,b,kind:r.kind,src:r.src,fmt:r.fmt,mip:r.mip||r.lv>1}});
        return {canvas:[S.cv&&S.cv.width,S.cv&&S.cv.height,desc(S.cv)],nTex:tx.length,texMB:tx.reduce((a,t)=>a+t.b,0)/1048576,rtMB:tx.filter(t=>t.kind==='rt').reduce((a,t)=>a+t.b,0)/1048576,rbMB:[...S.rb.values()].reduce((a,c)=>a+c,0)/1048576,bufMB:[...S.buf.values()].reduce((a,c)=>a+c,0)/1048576,top:tx.sort((a,b)=>b.b-a.b).slice(0,12)}})}}};
})
