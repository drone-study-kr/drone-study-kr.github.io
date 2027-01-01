// 사용: node measure.js <mode: vitals|gl> <out.json> <runs> <page...>
//  vitals = Slow 4G(1,474.56 kbps · RTT 562.5 ms) + CPU 4x, 그리기 호출만 비움(헤드리스 소프트웨어 GPU 가 CPU 를 빼앗지 않게)
//  gl     = 스로틀 없음(NOOP=1 이면 그리기만 비움 → 자동 화질 하향이 걸리지 않은 값), draw call·삼각형·텍스처를 센다. 장면이 뜬 뒤 ▶ 를 눌러 한 번 더 잰다
const fs=require('fs'),path=require('path');
const {chromium}=require(process.env.PW||'playwright');
const [,,MODE,OUT,RUNS,...PAGES]=process.argv,ORIGIN='https://usannote.com/',SPKI=process.env.SPKI,PORT=process.env.PORT||8443;
const HOOK=fs.readFileSync(path.join(__dirname,'hooks.js'),'utf8').trim().replace(/^\/\/.*\n/,'');
const V=MODE==='vitals',noop=V?process.env.DRAW!=='1':process.env.NOOP==='1',CAP=+process.env.CAP||120000,sleep=t=>new Promise(r=>setTimeout(r,t));
async function one(pg){
  const b=await chromium.launch({channel:'chromium',args:['--no-sandbox','--no-proxy-server','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--ignore-certificate-errors-spki-list='+SPKI,`--host-resolver-rules=MAP usannote.com 127.0.0.1:${PORT}, MAP * ~NOTFOUND`]});
  try{
    const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,locale:'ko-KR',userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36'});
    const p=await c.newPage();await p.addInitScript(`(${HOOK})(${JSON.stringify({noop})})`);
    const s=await c.newCDPSession(p),R=new Map();let last=Date.now(),t0=0,inflight=0;
    await s.send('Network.enable');await s.send('Network.setCacheDisabled',{cacheDisabled:false});
    if(V){await s.send('Network.emulateNetworkConditions',{offline:false,latency:562.5,downloadThroughput:1474.56*1024/8,uploadThroughput:675*1024/8});await s.send('Emulation.setCPUThrottlingRate',{rate:4})}
    s.on('Network.requestWillBeSent',e=>{if(!t0)t0=e.timestamp;if(!/^https:\/\/usannote/.test(e.request.url))return;if(!R.has(e.requestId))inflight++;R.set(e.requestId,{u:e.request.url.replace(ORIGIN,'').slice(0,160),type:e.type,pri:e.request.initialPriority,t:e.timestamp-t0,by:(e.initiator.url||(e.initiator.stack&&e.initiator.stack.callFrames[0]&&e.initiator.stack.callFrames[0].url)||e.initiator.type||'').replace(ORIGIN,'').slice(0,90),n:0,d:0});last=Date.now()});
    s.on('Network.responseReceived',e=>{const r=R.get(e.requestId);if(r){r.s=e.response.status;r.mime=e.response.mimeType;r.cache=e.response.fromDiskCache||e.response.fromPrefetchCache||undefined}});
    s.on('Network.dataReceived',e=>{const r=R.get(e.requestId);if(r){r.d+=e.dataLength;r.n+=e.encodedDataLength;last=Date.now()}});
    s.on('Network.loadingFinished',e=>{const r=R.get(e.requestId);if(r&&!r.e){r.n=Math.max(r.n,e.encodedDataLength);r.e=e.timestamp-t0;inflight--;last=Date.now()}});
    s.on('Network.loadingFailed',e=>{const r=R.get(e.requestId);if(r&&!r.e){r.e=e.timestamp-t0;r.fail=e.errorText;inflight--}});
    const st=Date.now();await p.goto(ORIGIN+pg,{waitUntil:'commit',timeout:CAP});
    let loadAt=0;p.once('load',()=>loadAt=Date.now());
    // p.evaluate 는 '사용자가 눌렀다'는 표시를 남겨 소리 자동 재생을 풀어 준다. 표시를 남기지 않게 CDP 로 직접 본다
    const peek=async()=>(await s.send('Runtime.evaluate',{expression:"({r:__P.ready,l:!!document.getElementById('usLoader'),c:document.readyState})",returnByValue:true,userGesture:false})).result.value;
    // 끝: 로딩 화면이 걷히고(홈은 load 뒤) 5초 지나고, 네트워크가 3초 조용할 때
    let okAt=0,settled=false;while(Date.now()-st<CAP){await sleep(300);const q=await Promise.race([peek().catch(()=>null),sleep(4000)]);if(!q)continue;if(!okAt&&q.c==='complete'&&(q.r||!q.l))okAt=Date.now();if(okAt&&Date.now()-okAt>5000&&Date.now()-last>3000){settled=true;break}}
    await sleep(V?500:3000);
    const rep=await p.evaluate(()=>__P.report());const nav=await p.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {dcl:n.domContentLoadedEventEnd,load:n.loadEventEnd,now:performance.now()}});
    const mem=await p.evaluate(()=>performance.memory?performance.memory.usedJSHeapSize/1048576:0);
    const out={page:pg,mode:MODE,settled,...rep,nav,heapMB:mem,req:[...R.values()]};
    if(!V){
      await p.screenshot({path:OUT.replace('.json','')+'-'+pg.replace(/\W+/g,'_')+'.png',timeout:60000}).catch(()=>{});
      const n0=R.size;const hit=await p.evaluate(()=>{const vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>20&&r.height>20&&r.bottom>0&&r.top<innerHeight&&c.visibility!=='hidden'&&c.opacity>.05};const L=[...document.querySelectorAll('button,[role=button]')].filter(vis);const t=e=>(e.id+' '+e.className+' '+(e.getAttribute('aria-label')||'')+' '+(e.title||'')+' '+e.textContent).slice(0,160);const e=['#gvPlay','#play','#bPlay','#btnPlay','#pp','.play','#bp','[data-act=play]','#playBtn'].map(q=>document.querySelector(q)).find(e=>e&&vis(e))||L.find(e=>/play|재생|▶/i.test(t(e))&&!/속도|speed|목록|이어/i.test(t(e)));if(!e)return null;e.click();return t(e).trim().slice(0,80)}).catch(()=>null);
      out.playBtn=hit;if(hit&&process.env.PLAY!=='0'){await sleep(+process.env.PLAY||25000);out.play=await p.evaluate(()=>__P.report().gl);out.playReq=[...R.values()].slice(n0);await p.screenshot({path:OUT.replace('.json','')+'-'+pg.replace(/\W+/g,'_')+'-play.png',timeout:60000}).catch(()=>{})}
    }
    return out;
  }finally{await b.close()}
}
(async()=>{const all=fs.existsSync(OUT)?JSON.parse(fs.readFileSync(OUT)):[];
  for(const pg of PAGES)for(let i=0;i<+RUNS;i++){const t=Date.now();let r;try{r=await one(pg)}catch(e){r={page:pg,mode:MODE,error:String(e.message).slice(0,300)}}r.run=i;all.push(r);fs.writeFileSync(OUT,JSON.stringify(all));
    const kb=(r.req||[]).reduce((a,x)=>a+x.n,0)/1024;console.log(pg,i,r.error||`set=${r.settled} fcp=${r.fcp|0} lcp=${r.lcp&&r.lcp.t|0}(${r.lcp&&r.lcp.el}) cls=${r.cls.toFixed(3)} ready=${r.ready|0} long=${r.long.length}/${r.long.reduce((a,x)=>a+Math.max(0,x[1]-50),0)} kb=${kb|0} n=${r.req.length} draw=${r.gl.drawMed} tri=${r.gl.triMed} tex=${r.gl.ctx.map(c=>c.texMB|0)} play=${r.playBtn||''}:${r.play?r.play.drawMed+'/'+r.play.triMed:''} ${Date.now()-t}ms`)}
})()
