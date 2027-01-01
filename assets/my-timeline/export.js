
function exportMenu(rows){
  let poster=false,land=false,dark=document.documentElement.classList.contains('dark'),tone=0,page=0;
  const pair=(a,b)=>`<div class="row">${button(a,a)}${button(b,b)}</div>`;
  popup('export',pair('paper','poster')+
    `<div id="preview" tabindex="0" role="button" aria-label="${t('zoom')}"></div>
    <div class="row" id="pages"><button id="before">◀</button><span style="text-align:center"></span><button id="after">▶</button></div>
    <details><summary>${t('design')}</summary><div class="row">${palette.map((v,i)=>`<button class="swatch" data-color="${i}" aria-label="${t('color')} ${i+1}" style="--sw:${v}"></button>`).join('')}</div>
    ${pair('portrait','land')+pair('light','dark')}</details>${pair('png','pdf')}`);
  const per=()=>poster?(land?36:32):(land?12:18);
  const count=()=>Math.ceil(rows.length/per());
  function paint(n,scale){
    const w=land?1680:1188,h=land?1188:1680;
    const c=document.createElement('canvas');c.width=w*scale;c.height=h*scale;
    const x=c.getContext('2d');x.scale(scale,scale);
    const ink=dark?'#fcf7ee':'#152841',bg=dark?'#101f32':'#fbf9f2',accent=palette[tone],muted=dark?'#c5d4e7':'#445269';
    function rect(color,a,b,width,height){x.fillStyle=color;x.fillRect(a,b,width,height)}
    function line(str,a,b,size,color,max,family='sans-serif',weight=600){
      x.fillStyle=color;x.font=weight+' '+size+'px '+family;x.fillText(str,a,b,max);
    }
    function wrap(str,a,b,size,max){
      x.font='600 '+size+'px sans-serif';
      let left='',rest=Array.from(str);
      while(rest.length&&x.measureText(left+rest[0]).width<max)left+=rest.shift();
      line(left,a,b-(rest.length?size*.46:0),size,ink,max);
      if(rest.length)line(rest.join(''),a,b+size*.7,size,ink,max);
    }
    rect(bg,0,0,w,h);rect(accent,0,0,w,poster?202:166);
    line('U S A N   N O T E',62,56,22,'#fff',w-120,'Georgia');
    line(title(book()),60,poster?146:126,poster?58:46,'#fff',w-120);
    const subset=rows.slice(n*per(),(n+1)*per());
    const cols=poster&&land&&subset.length>10?2:1;
    const slots=Math.max(land?5:7,Math.ceil(subset.length/cols));
    const top=poster?234:196,dy=(h-top-95)/slots,cw=(w-96)/cols;
    subset.forEach((e,i)=>{
      const a=54+Math.floor(i/slots)*cw,b=top+(i%slots+.5)*dy;
      const roomy=dy>=104,small=cols===2;
      const headingY=roomy?b-12:b+8;
      if(poster){
        rect(dark?'#48576a':'#d2d3cf',a+5,b-dy/2,2,dy);
        x.fillStyle=dot(e);x.beginPath();x.arc(a+6,b,8,0,7);x.fill();
      }else rect(dark?'#394b62':'#d7d7d0',a,b+dy/2-1,cw-12,1);
      const yearWidth=small?142:184,offset=small?178:222;
      line(displayYear(e),a+26,headingY,small?20:roomy?30:24,dark?'#f1d392':accent,yearWidth,'Georgia');
      if(roomy){
        line(t(e.category),a+26,b+24,small?17:20,muted,yearWidth);
        line(t(e.workId)+'   /   '+(e.place?.[lang]||displayYear(e)),a+offset,b+26,small?18:22,muted,cw-offset-45,'sans-serif',400);
      }else if(!poster)line(t(e.category),a+offset,b+7,20,muted,156);
      if(roomy)line(label(e)[0],a+offset,headingY,small?23:Math.min(38,Math.floor(dy*.25)),ink,cw-offset-45);
      else wrap(label(e)[0],a+offset+(poster?0:178),b+8,poster?(small?18:19):26,cw-offset-(poster?42:212));
    });
    if(!dark)rect('#172b41',w-292,h-77,292,77);
    UsanWatermark.stamp(x,accent,w-38,h-26,23);
    line((n+1)+' / '+count(),54,h-40,22,muted,118,'Georgia');
    return c;
  }
  function update(){
    for(const [id,val] of Object.entries({paper:!poster,poster,land,portrait:!land,dark,light:!dark}))$('#'+id).setAttribute('aria-pressed',val);
    document.querySelectorAll('.swatch').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.color===tone));
    page=Math.min(count()-1,page);$('#preview').replaceChildren(paint(page,1));
    $('#pages').style.display=count()===1?'none':'flex';$('#pages span').textContent=(page+1)+' / '+count();
    $('#before').disabled=!page;$('#after').disabled=page===count()-1;
    $('#png').textContent=t('png')+(count()>1?' ('+(page+1)+'/'+count()+')':'');
  }
  $('#before').onclick=()=>{page--;update()};$('#after').onclick=()=>{page++;update()};
  $('#preview').onclick=()=>$('#preview').classList.toggle('large');
  $('#preview').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('#preview').click()}};
  $('#poster').onclick=()=>{poster=true;update()};$('#paper').onclick=()=>{poster=false;update()};
  $('#land').onclick=()=>{land=true;update()};$('#portrait').onclick=()=>{land=false;update()};
  $('#dark').onclick=()=>{dark=true;update()};$('#light').onclick=()=>{dark=false;update()};
  document.querySelectorAll('.swatch').forEach(b=>b.onclick=()=>{tone=+b.dataset.color;update()});
  $('#png').onclick=()=>paint(page,poster?2.946:2).toBlob(blob=>{
    const a=document.createElement('a');a.download='UsanNote-'+(poster?'A3':'List')+'-'+(page+1)+'.png';
    a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  });
  $('#pdf').onclick=()=>{
    const print=$('#print'),style=document.createElement('style');
    style.textContent='@page{size:'+(poster?'A3':'A4')+(land?' landscape':' portrait')+';margin:0} @media print{#print canvas{height:'+(poster?(land?296:419):(land?209:296))+'mm}}';
    document.head.append(style);print.replaceChildren();
    const scale=count()>15 ? .75:count()>4?1:2;
    for(let n=0;n<count();n++)print.append(paint(n,scale));
    window.addEventListener('afterprint',()=>{print.replaceChildren();style.remove()},{once:true});
    window.print();
  };
  update();
}
