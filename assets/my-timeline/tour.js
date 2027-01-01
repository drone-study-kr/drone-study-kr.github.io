'use strict';
function startEarth(rows,id){
  const list=rows.filter(playable).sort((a,b)=>a.startYear-b.startYear||a.rank-b.rank);
  if(!list.length){
    $('main').innerHTML=`<div class="empty">${icon}<h2>${playableText(rows)}</h2><p>${t('skip')}</p></div>`;
    return null;
  }
  const main=$('main');
  main.innerHTML=`<section>
    <div class="sky"><iframe title="My Earth"></iframe>
    <div class="tools row"><span id="count"></span><button id="cc"></button><button id="settings">⚙</button></div>
    <div class="usn-joy"><button type="button" class="usn-home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v4.5h4.5M5.4 9.5A7.5 7.5 0 1 1 4.6 13"/></svg><span></span></button><div class="usn-pinz"><button type="button">+</button><button type="button">−</button></div><div class="usn-stick" id="pan" role="group" tabindex="0"><i class="u"></i><i class="r"></i><i class="d"></i><i class="l"></i><b></b></div></div></div>
    <div id="caption"></div>
    <div class="deck"><input id="seek" type="range" min="0" max="${list.length-1}" step="1">
    <div class="row"><button id="prev"></button><span id="counter"></span><button id="next"></button>
    <button id="play"></button><select id="rate"><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></div></div></section>`;
  let pos=Math.max(0,list.findIndex(e=>e.eventId===id)),playing=list.length>1,cc=true,api=null,frameId,elapsed=0,last=0,pan=[0,0];
  const frame=$('.sky iframe'),seek=$('#seek'),rate=$('#rate');
  const joy=$('.usn-joy'),poseKey='usannote_myearth_camera';
  let pose=null;
  try{pose=JSON.parse(read(poseKey))}catch{}
  let locked=Array.isArray(pose)&&pose.length===3&&pose.every(Number.isFinite)&&Math.abs(pose[1])<=90&&pose[2]>=.45&&pose[2]<=14;
  let prior=locked?pose.join(','):'';
  function remember(){
    if(!api||!locked)return;
    const current=api.pose();
    if(current.join(',')===prior)return;
    prior=current.join(',');
    try{localStorage.setItem(poseKey,JSON.stringify(current))}catch{}
  }
  joy.classList.toggle('active',locked);
  $('#settings').onclick=()=>{
    popup('settings','<label class="row"><input type="checkbox" id="lock">'+t('lock')+'</label>');
    $('#lock').checked=locked;
    $('#lock').onchange=e=>{
      locked=e.target.checked;joy.classList.toggle('active',locked);
      pan=[0,0];prior='';
      if(locked){if(api){api.setPose(api.pose());remember()}}
      else{
        try{localStorage.removeItem(poseKey)}catch{}
        show();
      }
    };
  };
  function controls(){
    $('#play').textContent=playing?'Ⅱ':'▶';
    $('#play').ariaLabel=t(playing?'pause':'play');
    $('#play').disabled=seek.disabled=list.length<=1;
    $('#prev').disabled=pos===0;$('#next').disabled=pos===list.length-1;
    seek.value=pos;seek.setAttribute('aria-valuetext',displayYear(list[pos])+' '+label(list[pos])[0]);
    $('#counter').textContent=(pos+1)+' / '+list.length;
  }
  function caption(){
    const e=list[pos],peers=list.filter(v=>v.startYear===e.startYear&&e!==v);
    $('#caption').innerHTML=`<b>${esc(displayYear(e))}</b>　${esc(t(e.workId))}${e.representative?' · '+t('near'):''}<strong>${esc(label(e)[0])}</strong>`+
      (cc?`<p>${esc(label(e)[1])}</p>${e.ref.memo?'<em>✎ '+esc(e.ref.memo)+'</em>':''}`:'')+
      (peers.length?`<div class="peers">${peers.map(p=>`<button data-pos="${list.indexOf(p)}">${esc(label(p)[0])}</button>`).join('')}</div>`:'');
    $('#caption').scrollTop=0;$('#cc').setAttribute('aria-pressed',cc);controls();
  }
  function go(n){
    pos=Math.min(list.length-1,Math.max(0,n));elapsed=0;show();caption();
  }
  function show(){
    const e=list[pos];
    api?.show(list.filter(p=>p.startYear===e.startYear).map(p=>({id:p.eventId,hist_year:p.startYear,l:p.workId,x:p.lng,y:p.lat,t:p.i18n,m:p.place})),e.eventId,lang,locked);
  }
  function tick(now){
    const delta=last?now-last:0;last=now;
    if(locked)steer();
    if(api&&(pan[0]||pan[1]))api.pan(pan[0]*Math.min(60,delta),pan[1]*Math.min(60,delta));
    if(locked)remember();
    if(api&&playing&&!document.hidden){
      elapsed+=delta*Number(rate.value);
      if(elapsed>=6500){
        if(pos<list.length-1)go(pos+1);
        else{playing=false;controls()}
      }
    }
    frameId=requestAnimationFrame(tick);
  }
  function translate(){
    $('#count').textContent=playableText(rows);$('#cc').textContent=t('sub');
    $('#prev').textContent='◀ '+t('prev');$('#next').textContent=t('next')+' ▶';
    rate.ariaLabel=t('speed');seek.ariaLabel=t('slider');
    $('#pan').ariaLabel=t('pan');$('#settings').ariaLabel=t('settings');
    $('.usn-home span').textContent=t('home');
    $('.usn-pinz button').ariaLabel=t('zin');$('.usn-pinz button+button').ariaLabel=t('zout');
    api?.language(lang);caption();
  }
  $('#prev').onclick=()=>go(pos-1);$('#next').onclick=()=>go(pos+1);
  $('#play').onclick=()=>{if(!playing&&pos===list.length-1)go(0);playing=!playing;controls()};
  seek.oninput=()=>go(+seek.value);
  $('#cc').onclick=()=>{cc=!cc;caption()};
  $('#caption').onclick=({target})=>{if(target.dataset.pos)go(+target.dataset.pos)};
  // The same S30 controls and pointer model as globe-tour.js. Camera changes never reset the clock.
  $('.usn-pinz button').onclick=()=>api?.zoom(1.2);
  $('.usn-pinz button+button').onclick=()=>api?.zoom(1/1.2);
  $('.usn-home').onclick=()=>api?.setPose([list[pos].lng,list[pos].lat,1]);
  const J={id:null,x:0,y:0,keys:{}},st=$('#pan');
    function to(e) { var q = st.getBoundingClientRect(), x = e.clientX - (q.left + q.right) / 2, y = e.clientY - (q.top + q.bottom) / 2, m = Math.hypot(x, y) || 1, k = Math.min(1, m / (q.width * 0.34)); J.x = x / m * k; J.y = y / m * k; }
    st.addEventListener('pointerdown', function (e) { if (J.id !== null || e.button > 0) return; e.preventDefault(); J.id = e.pointerId; try { st.setPointerCapture(J.id); } catch (x) {} to(e); joy.classList.add('on'); });
    st.addEventListener('pointermove', function (e) { if (e.pointerId === J.id) to(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { st.addEventListener(n, function (e) { if (e.pointerId === J.id) J.id = null; }); });
    st.addEventListener('keydown', function (e) { if (/^Arrow/.test(e.key)) { e.preventDefault(); J.keys[e.key] = 1; } }); st.addEventListener('keyup', function (e) { delete J.keys[e.key]; }); st.addEventListener('blur', function () { J.keys = {}; });
    st.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  function steer(){
    const k=J.keys,held=J.id!==null;
    const x=held?J.x:(k.ArrowRight?1:0)-(k.ArrowLeft?1:0);
    const y=held?J.y:(k.ArrowDown?1:0)-(k.ArrowUp?1:0);
    joy.classList.toggle('on',!!(x||y));
    st.querySelector('b').style.transform='translate('+x*13+'px,'+y*13+'px)';
    const m=Math.hypot(x,y);
    const v=m>.14 ? .042*Math.pow(Math.min(1,(m-.14)/.86),1.5)/m:0;
    pan=[x*v,-y*v];
  }
  translate();
  Promise.all(['renderer.txt','atlas.json','relief.json'].map(resource)).then(([renderer,atlas,relief])=>{
    if(!frame.isConnected)return;
    frame.onload=()=>{
      if(!frame.isConnected||!frame.contentWindow.createEarth)return;
      api=frame.contentWindow.createEarth({...atlas,cat:data.cat,ui:data.ui,events:[]},relief,
        id=>go(list.findIndex(e=>e.eventId===id)));
      if(locked&&prior)api.setPose(pose);
      go(pos);last=0;frameId=requestAnimationFrame(tick);
    };
    frame.srcdoc=renderer;
  }).catch(()=>{if(frame.isConnected)toast(t('failed'))});
  return {translate,state:()=>api?.state(),destroy(){remember();frame.onload=null;cancelAnimationFrame(frameId)}};
}
