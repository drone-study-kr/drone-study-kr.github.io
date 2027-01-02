// node perf/tools/stardust_same.js
// 별의 먼지: 점 60,000개를 사람 모양으로 채우는 계산. 원본과 배열을 만들지 않는 판의 결과가 비트까지 같은지 본다
const fs=require('fs');const s=fs.readFileSync(require('path').join(__dirname,'../../specials/stardust/engine.js'),'utf8');
const i=s.indexOf('var bodyN=60000'),j=s.indexOf('return cloudVAO(c);})();',i);let body=s.slice(i,j).replace('var bodyN=60000,bodyVAO=(function(){','').trimEnd();
const A="  function sd(p,q){var a=q[0],b=q[1],ab_=add(b,a,-1),pa=add(p,a,-1),h=clamp(dot(pa,ab_)/dot(ab_,ab_),0,1),d=add(pa,ab_,-h);return[Math.hypot(d[0],d[1],d[2]/q[4])-mix(q[2],q[3],h),h];}";
const Bx="var e=sd(p,P[i])[0];";
if(!body.includes(A)||!body.includes(Bx))throw 'no match';
const N="function sd(p,q){var a=q[0],b=q[1],x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=p[0]-a[0],v=p[1]-a[1],w=p[2]-a[2],h=clamp((u*x+v*y+w*z)/(x*x+y*y+z*z),0,1),i=u-x*h,j=v-y*h,k=(w-z*h)/q[4];return Math.sqrt(i*i+j*j+k*k)-mix(q[2],q[3],h);}";
const H='var clamp=function(x,a,b){return x<a?a:x>b?b:x;},dot=function(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];},add=function(a,b,k){return[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];},mix=function(a,b,k){return a+(b-a)*k;};';
const rg='function rng(s){return function(){s=(s+0x6D2B79F5)|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}';
const mk=b=>new Function(H+'\n'+rg+'\nvar bodyN=60000;'+b+'\nreturn c;');
let t=performance.now();const c0=mk(body)();const t0=performance.now()-t;
t=performance.now();const c1=mk(body.replace(A,N).replace(Bx,'var e=sd(p,P[i]);'))();const t1=performance.now()-t;
let diff=0;for(let k=0;k<c0.length;k++)if(!Object.is(c0[k],c1[k]))diff++;
console.log(`원본 ${t0|0}ms → 새 판 ${t1|0}ms, 다른 값 ${diff} / ${c0.length}`);
