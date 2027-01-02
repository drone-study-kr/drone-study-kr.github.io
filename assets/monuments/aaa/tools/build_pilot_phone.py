#!/usr/bin/env python3
"""기자 1편 시범을 파일 하나로 묶는다: 폰에서 열어 원래 재질과 공용 PBR(LOW)을 바꿔 보고 한 장을 그리는 시간을 잰다. 저장소에는 결과 파일을 넣지 않는다.
쓰는 법: python3 assets/monuments/aaa/tools/build_pilot_phone.py 나올파일.html   (npx esbuild 를 쓴다)"""
import base64, json, pathlib, re, subprocess, sys, tempfile
HERE = pathlib.Path(__file__).resolve().parents[1]; ROOT = HERE.parents[2]; out = pathlib.Path(sys.argv[1]); tex = ROOT / 'assets/usan-materials/tex'
with tempfile.TemporaryDirectory() as d:
    subprocess.run([sys.executable, HERE / 'tools/build_standalone.py', f'{d}/g.html'], check=True); s = pathlib.Path(f'{d}/g.html').read_text(encoding='utf-8')
    subprocess.run(['npx', '--yes', 'esbuild@0.25', str(HERE / 'usn-aaa-pbr.js'), '--bundle', '--minify', '--format=iife', '--global-name=USN_PBR', '--define:import.meta.url="https://tex.invalid/m/textures.js"', f'--outfile={d}/p.js'], check=True, stdout=subprocess.DEVNULL); js = pathlib.Path(f'{d}/p.js').read_text(encoding='utf-8')
files = {f'tex/512/{k}-{m}.webp': tex / f'512/{k}-{m}.webp' for k in ('stone', 'sand', 'soil') for m in ('c', 'n', 'orm', 'h')} | {'tex/noise.webp': tex / 'noise.webp'}
pack = json.dumps({k: base64.b64encode(f.read_bytes()).decode() for k, f in files.items()})
pre = '''<script>(function(){var F=%s,real=window.fetch,key=function(u){u=String(u);return u.indexOf('https://tex.invalid/m/')===0?u.slice(22).split('?')[0]:''};
window.Worker=undefined;window.fetch=function(u,o){var k=key(u);if(!k)return real.call(window,u,o);var s=atob(F[k]),a=new Uint8Array(s.length);for(var i=0;i<a.length;i++)a[i]=s.charCodeAt(i);return Promise.resolve(new Response(new Blob([a],{type:'image/webp'})));};
THREE.DefaultLoadingManager.setURLModifier(function(u){var k=key(u);return k?'data:image/webp;base64,'+F[k]:u;});})();</script>
<script>%s</script>
''' % (pack, js.replace('</script', '<\\/script'))
def once(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a); s = s.replace(a, b)
once("import('./aaa/usn-aaa-pbr.js?v=0.1.0')", 'Promise.resolve(window.USN_PBR)'); once("ask:Q.get('um')", "ask:'low',mobile:true"); once('Q=new URLSearchParams(location.search)', "Q=new URLSearchParams('m=giza&view=close&lang=ko')")
i = s.index("<script>\n(function(){\n'use strict';\nvar L5="); s = s[:i] + pre + s[i:]
ui = '''<style>#pb{position:fixed;z-index:9;left:10px;right:10px;top:calc(10px + env(safe-area-inset-top,0px));display:flex;gap:6px}#pb button{flex:1;min-height:44px;border-radius:8px;border:1px solid var(--line);background:rgba(18,21,28,.86)}#pr{position:fixed;z-index:9;left:10px;right:10px;top:calc(62px + env(safe-area-inset-top,0px));margin:0;padding:10px 12px;border-radius:8px;background:rgba(18,21,28,.92);font:13px/1.55 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere}#pr:empty{display:none}</style>
<div id="pb"><button id="p0" aria-pressed="false">전 · 원래</button><button id="p1" aria-pressed="true">후 · PBR</button><button id="pm">이 폰에서 재기</button></div><pre id="pr"></pre>
<script>(function(){var $=function(i){return document.getElementById(i)},G=function(){return window.GALLERY},busy=false,wait=function(n){return new Promise(function(r){setTimeout(r,n)})};
function use(on){var p=G().cur&&G().cur.pbr;if(!p)return false;p.swap(on);$('p0').setAttribute('aria-pressed',!on);$('p1').setAttribute('aria-pressed',!!on);G().shot();return true;}
$('p0').onclick=function(){if(!busy)use(false)};$('p1').onclick=function(){if(!busy)use(true)};
$('pm').onclick=async function(){if(busy)return;if(!G().ready||!G().cur||!G().cur.pbr){$('pr').textContent='기자 대피라미드가 열린 뒤에 눌러 주세요.';return;}busy=true;try{var r=G().renderer,g=r.getContext(),px=new Uint8Array(4),one=function(){var t=performance.now();G().shot();g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);return performance.now()-t;},mid=function(a){a.sort(function(x,y){return x-y});return a[a.length>>1]},R,d;
for(var go=0;go<3;go++){d=r.getPixelRatio();R={};for(var k=0;k<4;k++)for(var v of ['front','close'])for(var on of [false,true]){$('pr').textContent='재는 중 '+(k*4+(v==='close'?2:0)+(on?1:0)+1)+' / 16';G().set({view:v});use(on);for(var i=0;i<4;i++)one();var a=R[v+on]=R[v+on]||[];for(i=0;i<12;i++)a.push(one());await wait(30);}if(r.getPixelRatio()===d)break;}
var x=g.getExtension('WEBGL_debug_renderer_info'),f=function(v){var a=mid(R[v+false]),b=mid(R[v+true]);return '전 '+a.toFixed(1)+' ms → 후 '+b.toFixed(1)+' ms ('+(b/a).toFixed(2)+'배)'};
$('pr').textContent='정면  '+f('front')+'\\n근접  '+f('close')+'\\n33.3 ms 이하면 1초 30장\\nPBR '+G().cur.pbr.tier+' '+G().cur.pbr.mb+' MB · '+innerWidth+'×'+innerHeight+' ×'+r.getPixelRatio()+'\\n'+(x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):'');}catch(e){$('pr').textContent='재지 못했습니다: '+e.message;}busy=false;};})();</script>
'''
i = s.rindex('</body>'); s = s[:i] + ui + s[i:]; s = re.sub(r'<title>.*?</title>', '<title>이집트 기자 PBR 시범 · 폰 측정</title>', s, count=1); s = re.sub(r'<meta name="claude:search"[^>]*>\n', '', s)
out.write_text(s, encoding='utf-8'); print(out, round(out.stat().st_size / 1048576, 1), 'MB')
