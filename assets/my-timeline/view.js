'use strict';

const $=s=>document.querySelector(s);
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const modes=['list','timeline','earth'];
const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
const key='usannote_mytl_v1';
const emptyBook=()=>({title:'',items:[]});
let store={active:0,books:[emptyBook()]},blocked=false;
try{
  const old=JSON.parse(read(key));
  if(old && !old.books && Array.isArray(old.ids)){
    old.active=0;
    old.books=[{title:old.t||'',items:[...new Set(old.ids)].map(eventId=>({eventId}))}];
  }
  if(old){
    if(!old.books[old.active]||!old.books.every(b=>Array.isArray(b.items)&&b.items.every(x=>typeof x.eventId==='string')))throw Error();
    store=old;
  }
}catch{blocked=true}
let data,index,events,shared,mode,lang,expanded,sideways=false,filters={},tour=null,toastTimer;
const book=()=>shared||store.books[store.active];
const t=k=>lexicon[k]?.split('|')[langs.indexOf(lang)]??data.ui[lang][k]??k;
const title=b=>b.title||t(b===shared?'shared':'mine');
const label=e=>e.i18n[lang]||e.i18n.en;
const year=y=>(y<0?'BC ':'AD ')+Math.abs(y).toLocaleString('en-US',{useGrouping:Math.abs(y)>=10000});
const displayYear=e=>e.dates?.[lang]||year(e.startYear);
const era=y=>y<0?'BC':y<500?'AD 1–499':y<1500?'AD 500–1499':y<1800?'AD 1500–1799':'AD 1800–';
const icon='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.6" ry="10"/><path d="M2 12h20M4 6.5q8 3 16 0M4 17.5q8-3 16 0"/></svg>';
let palette,colors;
const dot=e=>colors[data.cat.findIndex(c=>c[0]===e.category)]||palette[0];
const playable=e=>!e.noPin&&Number.isFinite(e.lat)&&Math.abs(e.lat)<=90&&Number.isFinite(e.lng)&&Math.abs(e.lng)<=180;
const playableText=rows=>t('playable').replace('{n}',rows.filter(playable).length).replace('{m}',rows.length);
function normalize(raw,rank){
  return {eventId:raw.id,startYear:raw.hist_year,endYear:raw.endYear??null,lat:raw.y,lng:raw.x,
    category:data.cat.find(c=>c[2].includes(raw.l))[0],workId:raw.l,uncertainty:raw.uncertainty??null,
    i18n:raw.t,experienceMode:raw.experienceMode??null,place:raw.m,noPin:!!raw.np,rank};
}
function visible(unfiltered=false){
  const f=unfiltered?{}:filters;
  return book().items.flatMap(ref=>{
    const e=index.get(ref.eventId);
    if(!e||f.category&&e.category!==f.category||f.work&&e.workId!==f.work||f.era&&era(e.startYear)!==f.era||f.only&&!ref.star)return [];
    return [{...e,ref}];
  }).sort((a,b)=>(a.startYear-b.startYear||a.rank-b.rank)*(f.desc?-1:1));
}
function toast(msg){
  $('#status').textContent=msg;$('#status').hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#status').hidden=true,3500);
}
function save(){
  if(shared)return;
  store.t=book().title; store.ids=book().items.map(r=>r.eventId);
  try{if(blocked)throw Error();localStorage.setItem(key,JSON.stringify(store))}
  catch{toast(t('storage'))}
}
const dialog=$('dialog');
const embedded=window.parent!==window;
function syncBack(){
  if(embedded){try{parent.USN_BACK?.sync()}catch{}}
  else window.USN_BACK?.sync();
}
document.body.classList.toggle('embedded',embedded);
function popup(name,html){
  $('#dt').textContent=t(name);$('#content').innerHTML=html;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;syncBack();
}
function closePopup(){dialog.close();$('#content').replaceChildren();syncBack()}
$('#close').onclick=closePopup;
dialog.oncancel=()=>{closePopup()};
dialog.onclick=e=>{if(e.target===dialog&&e.clientY<dialog.getBoundingClientRect().top)closePopup()};
function button(id,name,cls=''){return `<button id="${id}" class="${cls}">${esc(t(name))}</button>`}
function select(id,name,values,current='',all=true){
  return `<label>${t(name)}<select id="${id}">${(all?['',...values]:values).map(k=>`<option value="${esc(k)}" ${k===current?'selected':''}>${esc(t(k||'all'))}</option>`).join('')}</select></label>`;
}
const workKeys=()=>data.cat.flatMap(c=>c[2]);
function filterMenu(){
  popup('filter',select('period','era',[...new Set(events.map(e=>era(e.startYear)))],filters.era)+
    select('cat','category',data.cat.map(c=>c[0]),filters.category)+select('work','work',workKeys(),filters.work)+
    `<label class="row"><input id="only" type="checkbox" ${filters.only?'checked':''}>${t('only')}</label>`+
    select('order','order',['asc','desc'],filters.desc?'desc':'asc',false)+
    `<div class="row">${button('reset','reset')}${button('apply','apply','primary')}</div>`);
  $('#apply').onclick=()=>{filters={era:$('#period').value,category:$('#cat').value,work:$('#work').value,only:$('#only').checked,desc:$('#order').value==='desc'};refresh()};
  $('#reset').onclick=()=>{filters={};refresh()};
}
function refresh(){closePopup();expanded=null;render()}
function switchBook(i){
  shared=null;store.active=i;filters={};sideways=false;mode='timeline';save();
  const url=new URL(location.href);url.hash='';['ids','view','sort','axis'].forEach(k=>url.searchParams.delete(k));
  history.replaceState(history.state,'',url);refresh();
}
function editName(create=false){
  popup(create?'new':'rename',`<input id="name" maxlength="70" aria-label="${t('mine')}" value="${create?'':esc(title(book()))}">`+button('save','save','primary'));
  $('#name').focus();$('#name').select();
  $('#save').onclick=()=>{
    const v=$('#name').value.trim();if(!v)return $('#name').focus();
    if(create){store.books.push({title:v,items:[]});switchBook(store.books.length-1)}
    else{book().title=v;save();closePopup();header()}
  };
  $('#name').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('#save').click()};
}
function choose(){
  popup('mine',store.books.map((b,i)=>`<button class="item" data-book="${i}">${!shared&&i===store.active?'✓ ':''}${esc(title(b))} · ${b.items.length}</button>`).join('')+
    (shared?button('import','import'):'')+button('new','new','primary'));
  document.querySelectorAll('[data-book]').forEach(b=>b.onclick=()=>switchBook(+b.dataset.book));
  if(shared)$('#import').onclick=importShared;
  $('#new').onclick=()=>editName(true);
}
function importShared(){
  store.books.push({title:t('shared')+' '+store.books.length,items:shared.items.map(r=>({...r}))});switchBook(store.books.length-1);
}
function share(){
  const u=new URL(location.href);u.search='';u.hash=new URLSearchParams({ids:visible().map(e=>e.eventId).join(','),view:mode,lang,sort:filters.desc?'desc':'asc',axis:sideways?'h':'v'});
  const offline=u.protocol==='file:';
  popup('share',`<p>${t('privacy')}</p>${offline?'<small>'+t('offline')+'</small>':''}<textarea readonly rows="4" id="link">${esc(offline?u.hash:u.href)}</textarea>`+button('copy','copy','primary'));
  $('#copy').onclick=async()=>{let f=$('#link');f.select();try{await navigator.clipboard.writeText(f.value)}catch{if(!document.execCommand('copy'))return}$('#copy').textContent=t('copied')};
}
function stats(){
  const rows=visible(true);
  popup('stats',`<b>${playableText(rows)}</b><div>${rows.length?displayYear(rows[0])+' – '+displayYear(rows[rows.length-1]):''}　☆ ${rows.filter(e=>e.ref.star).length}</div>`+
    data.cat.map(([c],i)=>`<div><span style="color:${colors[i]}">●</span>　${t(c)}　${rows.filter(e=>e.category===c).length}</div>`).join(''));
}
function more(){
  popup('more',button('rename','rename')+button('stats','stats')+button('axis',sideways?'vertical':'horizontal')+button('full','full')+button('share','share')+button('clear','clear','danger'));
  $('#rename').onclick=()=>editName();
  $('#stats').onclick=stats;
  $('#axis').onclick=()=>{sideways=!sideways;mode='timeline';refresh()};
  $('#full').onclick=async()=>{
    closePopup();
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
    catch{document.body.classList.toggle('focus')}
  };
  $('#share').onclick=share;
  $('#clear').disabled=!book().items.length;
  $('#clear').onclick=()=>{popup('clear',`<p>${t('confirm')}</p>`+button('confirm','clear','danger'));$('#confirm').onclick=()=>{book().items=[];filters={};save();refresh()}};
}
function addMenu(){
  if(shared)return choose();
  const picked=new Set(), prior=new Set(book().items.map(r=>r.eventId));
  popup('add',`<input type="search" id="search" placeholder="${t('search')}" aria-label="${t('search')}">`+select('from','work',workKeys())+'<div id="results"></div>'+button('commit','add','primary'));
  const update=()=>{$('#commit').textContent=t('add')+' · '+picked.size;$('#commit').disabled=!picked.size};
  function find(){
    const work=$('#from').value,q=$('#search').value.trim().toLowerCase();
    const matches=events.filter(e=>(!work||e.workId===work)&&[label(e)[0],e.place?.[lang],displayYear(e),e.startYear,t(e.workId)].join(' ').toLowerCase().includes(q));
    const results=$('#results');results.scrollTop=0;
    results.innerHTML=matches.map(e=>`<label class="row"><input type="checkbox" value="${esc(e.eventId)}" ${prior.has(e.eventId)?'checked disabled':picked.has(e.eventId)?'checked':''}><span><small>${esc(displayYear(e))} · ${t(e.workId)}</small>${esc(label(e)[0])}</span></label>`).join('')||t('none');
  }
  $('#results').onchange=({target:b})=>{if(b.checked)picked.add(b.value);else picked.delete(b.value);update()};
  $('#from').onchange=$('#search').oninput=find;
  $('#commit').onclick=()=>{for(const eventId of picked)book().items.push({eventId});save();filters={};refresh()};
  find();update();
}
function header(){
  document.title=title(book())+' · Usan Note';
  $('#choose strong').textContent=title(book());$('#choose').title=title(book());
  $('#filter').textContent=t('filter')+' ☷';$('#filter').classList.toggle('active',Object.values(filters).some(Boolean));
  $('#more').textContent=t('more')+' ⋯';
  $('#export').textContent='↓  '+t('export');$('#add').textContent='＋ '+t(shared?'import':'add');
  $('#back').ariaLabel=t('back');$('#close').ariaLabel=t('hideother');
  $('#language').value=lang;$('#language').ariaLabel=t('lang');
  document.documentElement.lang=({'zh-tw':'zh-Hant','zh-cn':'zh-Hans'})[lang]||lang;
  $('nav').innerHTML=modes.map((k,i)=>`<button data-mode="${k}" aria-pressed="${mode===k}">${['☰','▤',icon][i]} ${t(k)}</button>`).join('');
}
function article(e){
  const id=esc(e.eventId), open=expanded===e.eventId, [name,desc]=label(e);
  return `<article data-id="${id}" style="--dot:${dot(e)}"><button class="event" aria-expanded="${open}"><span><b class="${displayYear(e).length>10?'long':''}">${esc(displayYear(e))}</b><i></i>${esc(t(e.category))}</span><strong>${esc(name)}</strong></button>
    <button class="star" aria-label="${t('star')}" aria-pressed="${!!e.ref.star}">${e.ref.star?'★':'☆'}</button>
    ${open?`<div class="detail"><small>${esc(e.place?.[lang]||'')}</small><p>${esc(desc)}</p>
    <div class="row"><button class="work">${t(e.workId)} ↗</button><button class="map primary" ${playable(e)?'':'disabled'}>${playable(e)?t('map'):t('skip')}</button></div>
    <label>${t('memo')}<textarea rows="2" maxlength="2000">${esc(e.ref.memo||'')}</textarea></label>
    <button class="remove danger">${t('remove')}</button></div>`:''}</article>`;
}
function changeMode(next,id){
  if(mode!==next){
    mode=next;
  }
  render(id);
}
function render(id){
  tour?.destroy();tour=null;header();
  const main=$('main'),rows=visible(),missing=book().items.length-visible(true).length;
  main.className=mode+(sideways&&mode==='timeline'?' horizontal':'');
  main.scrollTop=main.scrollLeft=0;
  $('#export').disabled=!rows.length;
  if(!rows.length){
    const empty=!book().items.length;
    main.innerHTML=`<div class="empty">${icon}<h2>${t(empty?'empty':'none')}</h2><p>${empty?t('intro'):''}${missing?t('missing')+' '+missing:''}</p>${button('start',empty?'sample':'reset')}</div>`;
    $('#start').onclick=()=>{if(empty){shared={title:t('sample'),items:['i-fire','a-colosseum','r1453','o3e','d1492','w1b','x10g','i-internet'].filter(id=>index.has(id)).map(eventId=>({eventId}))}}filters={};render()};
    return;
  }
  if(missing)toast(t('missing')+' '+missing);
  if(mode==='earth'){tour=startEarth(rows,id);return}
  main.innerHTML='<section id="events">'+rows.map(article).join('')+'</section>';
}
$('main').addEventListener('click',ev=>{
  const el=ev.target.closest('article'),btn=ev.target.closest('button');if(!el||!btn)return;
  const id=el.dataset.id,ref=book().items.find(r=>r.eventId===id),e=index.get(id);
  if(btn.matches('.event')){
    const old=$('article .detail')?.closest('article');
    const top=el.getBoundingClientRect().top;
    expanded=expanded===id?null:id;
    if(old&&old!==el)old.outerHTML=article({...index.get(old.dataset.id),ref:book().items.find(r=>r.eventId===old.dataset.id)});
    $('main').scrollTop+=el.getBoundingClientRect().top-top;
    const parent=el.parentNode,position=[...parent.children].indexOf(el);
    el.outerHTML=article({...e,ref});
    const item=parent.children[position];item.querySelector('.event').focus({preventScroll:true});
    item.scrollIntoView({block:'nearest',inline:'nearest'});
  }else if(btn.matches('.star')){
    ref.star=!ref.star;save();
    if(filters.only)render();else{btn.textContent=ref.star?'★':'☆';btn.setAttribute('aria-pressed',ref.star)}
  }else if(btn.matches('.remove')){
    book().items=book().items.filter(r=>r!==ref);save();expanded=null;
    if(visible().length)el.remove();else render();
  }else if(btn.matches('.map'))changeMode('earth',id);
  else if(btn.matches('.work'))openWork(e);
});
$('main').oninput=ev=>{
  if(!ev.target.matches('article textarea'))return;
  const id=ev.target.closest('article').dataset.id;
  book().items.find(r=>r.eventId===id).memo=ev.target.value;save();
};
$('nav').onclick=e=>{const k=e.target.closest('[data-mode]')?.dataset.mode;if(k&&k!==mode)changeMode(k)};
$('#choose').onclick=choose;$('#filter').onclick=filterMenu;$('#more').onclick=more;
$('#add').onclick=()=>shared?importShared():addMenu();
$('#export').onclick=()=>exportMenu(visible());
$('#language').onchange=ev=>{
  lang=ev.target.value;header();
  if(tour)tour.translate();else render();
};
$('#back').onclick=()=>{
  if(shared)switchBook(store.active);
  else if(mode!=='timeline'){mode='timeline';render()}
  else if(location.protocol!=='file:')location.assign('../../');
  else choose();
};
function loadRoute(){
  const hash=new URLSearchParams(location.hash.slice(1)),q=new URLSearchParams(location.search);
  const value=k=>hash.get(k)??q.get(k);
  const wanted=(value('lang')||read('usan_lang')||read('usannote_one_earth_v4_lang')||'ko').toLowerCase();
  lang=langs.includes(wanted)?wanted:'ko';
  mode=modes.includes(value('view'))?value('view'):'timeline';
  shared=value('ids')===null?null:{title:'',items:[...new Set(value('ids').split(',').filter(Boolean))].map(eventId=>({eventId}))};
  filters={desc:value('sort')==='desc'};sideways=value('axis')==='h';expanded=null;
}

const legacyWorks={h:'korea',k:'korea',v:'civ',a:'alexander',r:'rome',b:'bible',c:'crusades',x:'voyage',m:'money',o:'ww1',t:'ww2'};
const legacyCats={w:'war',e:'eco',s:'soc',t:'sci',c:'cul'};
const workLinks={
  korea:'history-map',civ:'world-civ-map',alexander:'alexander-map',rome:'roman-empire-map',bible:'bible-map',
  crusades:'crusades-map',voyage:'exploration-map',money:'money-power-map',ww1:'ww1-map',ww2:'ww2-map',
  invent:'museum/100-inventions-3d',arch:'museum/world-architecture-3d',naval:'museum/naval-battles-12-3d',
  night:'museum/earth-at-night-3d',migr:'museum/human-migration-3d',lost:'museum/lost-cities-10-3d',
  silkroad:'museum/silkroad-trade-3d',ocean:'museum/first-ocean-crossings-3d'
};
const siteLang=l=>({'zh-tw':'zh-TW','zh-cn':'zh-CN'})[l]||l;
async function resource(name){
  const response=await fetch(name,{cache:'no-cache'});
  if(!response.ok)throw Error(name+' '+response.status);
  return name.endsWith('.txt')?response.text():response.json();
}
function openWork(e){
  if(workLinks[e.workId]&&location.protocol!=='file:'){
    const url=new URL('../../'+workLinks[e.workId]+'.html',location.href);
    url.searchParams.set('lang',siteLang(lang));
    if(e.scene)url.searchParams.set('scene',e.scene);
    window.open(url.href,'_blank','noopener');return;
  }
  // Works without a published standalone page open in the local catalogue.
  popup(e.workId,events.filter(v=>v.workId===e.workId).map(v=>
    '<details><summary>'+esc(displayYear(v))+' · '+esc(label(v)[0])+'</summary><p>'+esc(label(v)[1])+'</p></details>').join(''));
}
function adaptLegacy(legacy,texts){
  return Object.entries(legacy.ev).map(([eventId,[order,g,period,scene,lon=null,lat=null,near=0]],i)=>{
    const i18n={},dates={};
    langs.forEach((l,k)=>{
      const [name,date,description]=texts[k][eventId];
      i18n[l]=[name,description||legacy.eras[period][k]];dates[l]=date;
    });
    // v2 uses fractional years for sorting months. Its displayed date remains authoritative.
    return {eventId,startYear:Math.floor(order),endYear:null,lat,lng:lon===null?null:lon>180?lon-360:lon,
      category:legacyCats[g],workId:legacyWorks[eventId[0]],uncertainty:null,i18n,experienceMode:null,
      rank:data.events.length+i,dates,scene,noPin:lon===null||lat===null,representative:!!near};
  });
}
async function init(){
  const [earth,theme,legacy,...texts]=await Promise.all([
    'one-earth.json','../theme-map.json','events.json',...langs.map(l=>'text-'+siteLang(l)+'.json')
  ].map(resource));
  data=earth;
  const cats=theme.categories;
  palette=[...new Set(Object.values(cats).map(c=>c.color))];
  colors=['war','economy','world_history','science_space','religion_civ'].map(k=>cats[k].color);
  events=data.events.map(normalize).concat(adaptLegacy(legacy,texts)).sort((a,b)=>a.startYear-b.startYear||a.rank-b.rank);
  index=new Map(events.map(e=>[e.eventId,e]));
  if(index.size!==events.length)throw Error('duplicate event ID');
  loadRoute();
  document.documentElement.classList.toggle('dark',read('usan_theme')==='dark');
  render();if(blocked)toast(t('storage'));
  addEventListener('hashchange',()=>{closePopup();loadRoute();render()});
  addEventListener('storage',e=>{
    if(e.key!==key&&e.key!==null)return;
    if(!shared){
      const v=JSON.parse(read(key)||'null');
      if(v?.books){store=v;render()}
      else if(!v){store={active:0,books:[emptyBook()]};render()}
      else location.reload();
    }
  });
}
init().catch(e=>{console.error(e);$('main').textContent=lexicon.failed.split('|')[0]+' / '+lexicon.failed.split('|')[1]});
