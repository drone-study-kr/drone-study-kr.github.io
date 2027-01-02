#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""W04 3D 문화재 밀폐 검사. 어느 쪽에서 보아도 모형의 빈 속이나 뚫린 뒷면이 보이지 않는지 본다.

    python3 scripts/solid_qa.py                         전체 모형(약 4분)
    python3 scripts/solid_qa.py --only petra,giza        이름에 이 말이 든 모형만
    python3 scripts/solid_qa.py --shots 폴더             모형마다 5각도 그림(앞·뒤·왼쪽·오른쪽·위)도 남긴다. 뚫린 곳은 자홍색
    python3 scripts/solid_qa.py --root 다른_폴더         다른 저장소 사본을 잰다(고치기 전과 비교할 때)
    python3 scripts/solid_qa.py --selftest               판정 코드 자가 점검

보는 모형(목록을 따로 적지 않는다. 등록된 것을 모두 읽으므로 새 모형은 저절로 들어온다)
  oe  One Earth 박물관 모형: assets/monuments/aaa 의 유적 전부와 백경·노틸러스호. 근경·중경·원경(LOD 0·1·2) 셋 다
  ob  One Earth 의 짓는 모습: one-earth/construct-sites.js. 공사가 20 · 50 · 85 · 100% 일 때
  lm  지도와 유물 팝업의 모형: assets/fx-modules/landmarks-3d.js · assets/monuments/monuments-models.js · assets/alexander-fx/alexander-models.js
  lb  박물관 로비의 받침 위 모형: museum-lobby/objects.js
  hp  문화재 3편(첨성대·다보탑·석가탑)
재는 법
  면마다 앞뒤가 있다. 앞면은 회색, 뒷면은 자홍색으로 그려, 바깥에서 보이는 뒷면의 화소를 센다. 막힌 모형이면 뒷면은 앞면에 가려 0 이다.
  ① 5각도(앞 · 뒤 180° · 왼쪽 · 오른쪽 · 위)와 둘레 36각도(30°마다 × 높이 12°·35°·62°): 뭉친 뒷면 화소가 SPECK 를 넘으면 🔴
  ② 2.6배로 다가선 16각도: NEAR_LIMIT 를 넘으면 🟡
  ③ THICK 에 적은 모형: 그 덩어리의 그물에 열린 모서리가 0 이고 정한 두께보다 두꺼워야 한다(종이 벽 금지)
  ④ 법선이 비어 새까맣게 나오는 면, 그늘 값 때문에 새까만 받침 옆면: 1개라도 있으면 🔴(막혀 있어도 구멍처럼 보인다)
  일부러 얇게 만든 것(나뭇잎, 돛, 해초, 깃발처럼 양면 재질로 정한 것)은 뒷면으로 세지 않는다. 막힌 척하려고 벽을 양면 재질로 바꾸지 않는다.
usan_qa.py 가 이 파일을 불러 --spec 과 자가 점검에 함께 쓴다."""
import argparse, asyncio, base64, functools, glob, http.server, io, json, math, os, sys, threading
sys.dont_write_bytecode = True

SIZE = 900                                 # 재는 화면의 한 변(px)
SPECK = 4                                  # 한 각도에서 봐주는 뭉친 화소. 그래픽 드라이버마다 다른 가장자리 셈 오차다
NEAR_LIMIT = 200                           # 2.6배로 다가섰을 때(화면의 0.025%)
THICK = {'petra': ('cliff', 30)}           # 모형: (재질, 앞뒤 두께의 하한 m). 페트라 절벽은 꽉 찬 암벽 덩어리다
D = math.pi / 180
FIVE = [('앞', 0, 0), ('뒤', 180, 0), ('왼쪽', -90, 0), ('오른쪽', 90, 0), ('위', 0, 90)]
RING = [(a, e) for e in (12, 35, 62) for a in range(0, 360, 30)]
NEAR = [(a, e) for e in (15, 45) for a in range(0, 360, 45)]
STAGE = (.2, .5, .85, 1)                   # 짓는 모습을 보는 때(one-earth/construct-build.js 의 STAGE)
LABS = 'cheomseongdae dabotap seokgatap'.split()
OE, LM = 'assets/monuments/aaa/usn-aaa-core.js', 'assets/fx-modules/landmarks-3d.js'

PAGE = r"""<!DOCTYPE html><meta charset="utf-8"><canvas id="c"></canvas>%(js)s<script type="module">
const S=%(size)d,cv=document.getElementById('c');cv.width=cv.height=S;const gl=cv.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false});
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o},P=gl.createProgram();
gl.attachShader(P,sh(gl.VERTEX_SHADER,`#version 300 es
in vec3 p;in float r;in vec2 t;out vec2 v;uniform mat3 R;uniform vec3 c;uniform float s,k;out vec3 w;flat out float m;void main(){vec3 q=R*(p-c)*s;w=R*p;m=r;v=t;gl_Position=vec4(q.xy,-q.z*.25/k,1.);}`));
gl.attachShader(P,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec3 w;in vec2 v;uniform float T;flat in float m;out vec4 o;void main(){if(T<v.x-.0006||T>=v.y-.0006)discard;vec3 n=normalize(cross(dFdx(w),dFdy(w)));float l=.25+.75*max(0.,dot(n,normalize(vec3(-.4,.6,.7))));o=gl_FrontFacing||m>.5?vec4(vec3(.86,.78,.68)*l,1.):vec4(1.,0.,.85,1.);}`));
gl.linkProgram(P);gl.useProgram(P);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.CULL_FACE);gl.enable(gl.POLYGON_OFFSET_FILL);const U=n=>gl.getUniformLocation(P,n),A=n=>gl.getAttribLocation(P,n);
/* p: 삼각형마다 꼭짓점 셋(바깥에서 볼 때 반시계), two: 이 꼭짓점부터는 양면 재질 */
let M=null;function load(p,two,W,T){if(M){gl.deleteVertexArray(M.v);M.b.forEach(b=>gl.deleteBuffer(b))}const r=new Float32Array(p.length/3);if(two>=0)r.fill(1,two);const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<p.length;i++){const q=i%%3;if(p[i]<lo[q])lo[q]=p[i];if(p[i]>hi[q])hi[q]=p[i]}
 const v=gl.createVertexArray();gl.bindVertexArray(v);if(!W){W=new Float32Array(p.length/3*2);for(let i=1;i<W.length;i+=2)W[i]=9}gl.uniform1f(U('T'),T||0);const b=[[p,'p',3],[r,'r',1],[W,'t',2]].map(([a,n,s])=>{const B=gl.createBuffer(),l=A(n);gl.bindBuffer(gl.ARRAY_BUFFER,B);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,0,0);return B});M={v,b,n:r.length,c:lo.map((x,i)=>(x+hi[i])/2),R:Math.hypot(...lo.map((x,i)=>hi[i]-x))/2||1};return M.n/3}
function draw(az,el,z){const a=Math.cos(az),b=Math.sin(az),c=Math.cos(el),d=Math.sin(el),r=[a,0,-b],u=[-b*d,c,-a*d],t=[b*c,d,a*c];gl.viewport(0,0,S,S);gl.clearColor(0,0,0,0);gl.clear(16640);gl.uniformMatrix3fv(U('R'),false,[r[0],u[0],t[0],r[1],u[1],t[1],r[2],u[2],t[2]]);gl.uniform3fv(U('c'),M.c);gl.uniform1f(U('s'),z/M.R);gl.uniform1f(U('k'),z);gl.bindVertexArray(M.v);for(const [f,x,y] of [[gl.FRONT,0,0],[gl.BACK,-1,-2]]){gl.cullFace(f);gl.polygonOffset(x,y);gl.drawArrays(gl.TRIANGLES,0,M.n)}}
const px=new Uint8Array(S*S*4);window.measure=(az,el,z)=>{draw(az,el,z);gl.readPixels(0,0,S,S,gl.RGBA,gl.UNSIGNED_BYTE,px);const back=k=>px[k+3]&&px[k]>250&&px[k+1]<5;let e=0;for(let y=1;y<S-1;y++)for(let x=1;x<S-1;x++){const k=(y*S+x)*4;if(!back(k))continue;let ok=1;for(let j=-1;j<2&&ok;j++)for(let i=-1;i<2;i++)if(!back(k+(j*S+i)*4)){ok=0;break}e+=ok}return e};
window.shot=(az,el,z)=>{draw(az,el,z);return cv.toDataURL('image/png')};
window.raw=(a,two)=>(window.dark=0,load(new Float32Array(a),two===undefined?-1:two));
const flat=(p,i)=>{const o=new Float32Array(i.length*3);for(let k=0;k<i.length;k++)for(let q=0;q<3;q++)o[k*3+q]=p[i[k]*3+q];return o},cat=(a,b)=>{const o=new Float32Array(a.length+b.length);o.set(a);o.set(b,a.length);return o};
/* 법선이 비어 새까맣게 나오는 면. 막혀 있어도 구멍처럼 보인다 */
const inky=(p,n,w,ix)=>{let c=0;const m=ix?ix.length:p.length/3,v=k=>ix?ix[k]:k;for(let k=0;k<m;k+=3){const a=v(k)*3,b=v(k+1)*3,d=v(k+2)*3,u=[0,1,2].map(q=>p[b+q]-p[a+q]),t=[0,1,2].map(q=>p[d+q]-p[a+q]);if(Math.hypot(u[1]*t[2]-u[2]*t[1],u[2]*t[0]-u[0]*t[2],u[0]*t[1]-u[1]*t[0])<1e-7)continue;for(const i of [v(k),v(k+1),v(k+2)])if(!(Math.hypot(n[i*w],n[i*w+1],n[i*w+2])>0)){c++;break}}return c};window.inky=inky;window.dark=0;
window.oe=async(id,l)=>{const B=await import('/museum-lobby/exhibit-build.js'),w=B.job({id,lods:[l],size:64}).res.lods[l];dark=inky(w.solid.p,w.solid.n,4,w.solid.i)+(w.two?inky(w.two.p,w.two.n,4,w.two.i):0);if(['cut','plinth','brass'].some(m=>USAN_AAA.MATS[m].ao!==0))dark=1e6;let p=flat(w.solid.p,w.solid.i),two=-1;if(w.two){two=p.length/3;p=cat(p,flat(w.two.p,w.two.i))}return load(p,two)};
/* 짓는 모습: t 까지 놓였고 아직 걷히지 않은 곳만. 화소마다 버리는 식은 one-earth/models.js 의 OE_BUILD 와 같다 */
window.ob=async(id,t)=>{const B=await import('/one-earth/construct-build.js'),w=B.job({build:id,lod:1,size:64,res:.3}).res.lods[1];let P=[],W=[],two=-1;dark=0;for(const n of ['solid','two']){const g=w[n];if(!g)continue;if(n==='two'&&g.i.length)two=P.length/3;dark+=inky(g.p,g.n,4,g.i);P=cat(P,flat(g.p,g.i));const a=new Float32Array(g.i.length*2);for(let i=0;i<g.i.length;i++){a[i*2]=g.w[g.i[i]*4]/254;a[i*2+1]=g.w[g.i[i]*4+1]/254}W=cat(W,a)}return load(P,two,W,t)};
window.lm=id=>{dark=0;const k=new USANNOTE_LANDMARKS.Kit();USANNOTE_LANDMARKS.builders[id].call(null,k);return load(new Float32Array(k.pos))};
window.lb=id=>{dark=0;const g=LOBBY_OBJECTS[id]({}).group,a=[],b=[];g.updateMatrixWorld(true);g.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.normal||o.material.transparent)return;const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();dark+=inky(q.attributes.position.array,q.attributes.normal.array,3);q.applyMatrix4(o.matrixWorld);const z=q.attributes.position.array,f=o.matrixWorld.determinant()<0,t=o.material.side===2?b:a;for(let i=0;i<z.length;i+=9){const c=f?[0,1,2,6,7,8,3,4,5]:[0,1,2,3,4,5,6,7,8];for(const j of c)t.push(z[i+j])}});return load(new Float32Array(a.concat(b)),b.length?a.length/3:-1)};
window.list=()=>({oe:[...(window.USAN_AAA?Object.keys(USAN_AAA.sites).filter(k=>!/^c-/.test(k)):[]),'moby-dick','nautilus'],ob:window.USAN_AAA&&USAN_AAA.construct?Object.keys(USAN_AAA.construct):[],lm:window.USANNOTE_LANDMARKS?Object.keys(USANNOTE_LANDMARKS.builders):[],lb:window.LOBBY_OBJECTS?Object.keys(LOBBY_OBJECTS):[]});
/* 덩어리 하나가 꽉 막혔는지: 같은 자리의 꼭짓점을 잇고, 가장 큰 덩어리의 열린 모서리 수와 두께를 잰다 */
window.thick=async(id,l,mat)=>{await import('/museum-lobby/exhibit-build.js');const T=await import('/assets/literary-assets/vendor/three-r188/three.js'),A=window.USAN_AAA,g=new A.Ctx(l,7);g.THREE=T;g.base=true;A.sites[id].build(g,A.util);const b=g.B[mat],key=new Map(),ix=[],pos=[];for(let i=0;i<b.ni;i++){const v=b.i[i]*3,k=[b.p[v],b.p[v+1],b.p[v+2]].map(x=>Math.round(x*1e4)).join();let n=key.get(k);if(n===undefined){key.set(k,n=pos.length/3);pos.push(b.p[v],b.p[v+1],b.p[v+2])}ix.push(n)}
 const par=pos.map((_,i)=>i),find=x=>{while(par[x]!==x)x=par[x]=par[par[x]];return x};for(let i=0;i<ix.length;i+=3){par[find(ix[i])]=find(ix[i+1]);par[find(ix[i+1])]=find(ix[i+2])}const cnt={};for(let i=0;i<ix.length;i+=3){const r=find(ix[i]);cnt[r]=(cnt[r]||0)+1}const top=+Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0][0],E=new Map();let lo=1e9,hi=-1e9;
 for(let i=0;i<ix.length;i+=3){if(find(ix[i])!==top)continue;const t=[ix[i],ix[i+1],ix[i+2]];if(t[0]===t[1]||t[1]===t[2]||t[0]===t[2])continue;for(let j=0;j<3;j++){const a=t[j],c=t[(j+1)%%3],k=a<c?a+'_'+c:c+'_'+a;E.set(k,(E.get(k)||0)+(a<c?1:-1));lo=Math.min(lo,pos[a*3+2]);hi=Math.max(hi,pos[a*3+2])}}let open=0;E.forEach(v=>{if(v)open++});return {open,deep:hi-lo,tris:cnt[top]}};
window.ready=1</script>"""


class Site(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve(root):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Site, directory=os.path.abspath(root)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def faults(r):
    """{five:[앞,뒤,왼,오른,위], ring, at, near, near_at, thick} → ([🔴 글], [🟡 글])"""
    red = ['%s에서 뚫린 면 %dpx' % (FIVE[i][0], v) for i, v in enumerate(r['five']) if v > SPECK]
    if r.get('ring', 0) > SPECK:
        red.append('둘레 %d°, 높이 %d°에서 뚫린 면 %dpx' % (*r['at'], r['ring']))
    if r.get('dark'):
        red.append('받침 옆면이 새까맣게 나옴(cut·plinth·brass 의 ao 는 0)' if r['dark'] >= 1e6 else '새까맣게 나오는 면 %d개(법선이 비어 있음)' % r['dark'])
    for l, t in enumerate(r.get('thick') or []):
        if t['open'] or t['deep'] < r['need']:
            red.append('덩어리가 꽉 차지 않음(단계 %d): 열린 모서리 %d개, 두께 %.1fm(하한 %gm)' % (l, t['open'], t['deep'], r['need']))
    yel = ['다가서면 작은 틈 %dpx(둘레 %d°, 높이 %d°)' % (r['near'], *r['near_at'])] if r.get('near', 0) > NEAR_LIMIT else []
    return red, yel


async def boot(pw, base, chrome='', empty=False):
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'], **({'executable_path': chrome} if chrome else {}))
    ctx = await b.new_context()
    await ctx.route(lambda u: not u.startswith(base) and not u.startswith(('data:', 'blob:')), lambda r: r.abort())
    pg = await ctx.new_page()
    js = '' if empty else ''.join('<script src="/%s"></script>' % f for f in ('assets/vendor/three-r170.iife.min.js', LM, 'assets/monuments/monuments-models.js', 'assets/alexander-fx/alexander-models.js', 'museum-lobby/objects.js'))
    await ctx.route(base + '/__solid', lambda r: r.fulfill(content_type='text/html; charset=utf-8', body=PAGE % dict(js=js, size=SIZE)))
    await pg.goto(base + '/__solid')
    await pg.wait_for_function('window.ready', timeout=120000)
    pg.set_default_timeout(600000)
    if not empty:                          # 유적 목록은 작업자 모듈을 한 번 읽어야 생긴다
        await pg.evaluate("import('/museum-lobby/exhibit-build.js').then(()=>fetch('/one-earth/construct-build.js')).then(r=>r.ok?import('/one-earth/construct-build.js'):0).then(()=>0)")
    return b, ctx, pg


async def look(pg, near=True):
    go = lambda a, e, z: pg.evaluate('([a,e,z])=>measure(a,e,z)', [a * D, e * D, z])
    r = dict(five=[await go(a, e, 1) for _, a, e in FIVE])
    ring = max([(await go(a, e, 1), (a, e)) for a, e in RING])
    r.update(ring=ring[0], at=ring[1])
    if near:
        n = max([(await go(a, e, 2.6), (a, e)) for a, e in NEAR])
        r.update(near=n[0], near_at=n[1])
    return r


async def sheet(pg, out, name, size=420):
    from PIL import Image
    im = Image.new('RGB', (size * 5, size), (24, 28, 36))
    for i, (_, a, e) in enumerate(FIVE):
        q = Image.open(io.BytesIO(base64.b64decode((await pg.evaluate('([a,e])=>shot(a,e,1.25)', [a * D, e * D])).split(',')[1]))).resize((size, size))
        im.paste(q, (i * size, 0), q)
    os.makedirs(out, exist_ok=True)
    im.save(os.path.join(out, name.replace(':', '-') + '.png'))


async def scan(pw, root, chrome='', only='', log=None, near=True, shots=''):
    """{모형: 결과}. 자료가 없는 저장소(자가 점검의 임시 폴더)는 빈 사전"""
    if not os.path.exists(os.path.join(root, OE)):
        return {}
    srv = serve(root)
    base, out = 'http://127.0.0.1:%d' % srv.server_port, {}
    b, ctx, pg = await boot(pw, base, chrome)
    try:
        L = await pg.evaluate('list()')
        todo = [('oe', n, l) for n in L['oe'] for l in (0, 1, 2)] + [('ob', n, t) for n in L['ob'] for t in STAGE] + [('lm', n, None) for n in L['lm']] + [('lb', n, None) for n in L['lb']] + [('hp', n, None) for n in LABS if os.path.exists(os.path.join(root, n + '-3d.html'))]
        words = [w for w in only.split(',') if w]
        for kind, n, l in todo:
            name = '%s:%s%s' % (kind, n, '' if l is None else ':%g' % l)
            if words and not any(w in name for w in words):
                continue
            try:
                if kind == 'hp':           # 문화재 3편은 쪽이 가진 면 목록(점 · 바깥 방향)을 그대로 읽는다
                    p2 = await ctx.new_page()
                    await p2.goto('%s/%s-3d.html' % (base, n), wait_until='domcontentloaded')
                    await p2.wait_for_function('(window.__lab||window.__dabotap||{}).faces', timeout=60000)
                    T = await p2.evaluate("""()=>{const o=[];for(const f of (window.__lab||window.__dabotap).faces){let q=f.pts,x=0,y=0,z=0;q.forEach((a,i)=>{const b=q[(i+1)%q.length];x+=(a[1]-b[1])*(a[2]+b[2]);y+=(a[2]-b[2])*(a[0]+b[0]);z+=(a[0]-b[0])*(a[1]+b[1])});if(x*f.n[0]+y*f.n[1]+z*f.n[2]<0)q=q.slice().reverse();for(let i=2;i<q.length;i++)o.push(...q[0],...q[i-1],...q[i])}return o}""")
                    await p2.close()
                    await pg.evaluate('a=>raw(a)', T)
                elif kind in ('oe', 'ob'):
                    await pg.evaluate('([k,n,l])=>window[k](n,l)', [kind, n, l])
                else:
                    await pg.evaluate('([k,n])=>window[k](n)', [kind, n])
                r = await look(pg, near)
                r['dark'] = await pg.evaluate('window.dark')
                if shots:
                    await sheet(pg, shots, name)
                if kind == 'oe' and n in THICK and l == 0:
                    r['need'] = THICK[n][1]
                    r['thick'] = [await pg.evaluate('([n,l,m])=>thick(n,l,m)', [n, q, THICK[n][0]]) for q in (0, 1, 2)]
            except Exception as e:
                r = dict(five=[0] * 5, error=str(e).split('\n')[0][:200])
            out[name] = r
            if log:
                log(name, r)
    finally:
        await b.close()
        srv.shutdown()
    return out


def cube(skip=(), flip=()):
    """자가 점검용 상자의 삼각형. skip 은 뺄 면, flip 은 뒤집을 면"""
    o = []
    for k, (u, v, w) in enumerate((((0, 0, 1), (1, 0, 0), (0, 1, 0)), ((0, 0, -1), (-1, 0, 0), (0, 1, 0)), ((1, 0, 0), (0, 0, -1), (0, 1, 0)), ((-1, 0, 0), (0, 0, 1), (0, 1, 0)), ((0, 1, 0), (1, 0, 0), (0, 0, -1)), ((0, -1, 0), (1, 0, 0), (0, 0, 1)))):
        if k in skip:
            continue
        q = [[u[i] + a * v[i] + b * w[i] for i in range(3)] for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        q = q[::-1] if k in flip else q
        for t in ((0, 1, 2), (0, 2, 3)):
            for i in t:
                o += q[i]
    return o


async def selftest_async(pw, chrome=''):
    """막힌 상자는 0, 뒷면이 없거나 뒤집힌 상자와 종이 한 장은 잡는다. 어긋난 것의 글 목록(비면 통과)"""
    srv, bad = serve(os.path.dirname(os.path.abspath(__file__))), []
    b, _, pg = await boot(pw, 'http://127.0.0.1:%d' % srv.server_port, chrome, empty=True)
    try:
        for what, tri, hit in (('막힌 상자', cube(), set()), ('뒷면 없는 상자', cube(skip=(1,)), {'뒤'}), ('뒤집힌 윗면', cube(flip=(4,)), {'위'}), ('종이 한 장', cube(skip=(1, 2, 3, 4, 5)), {'뒤'})):
            await pg.evaluate('a=>raw(a)', tri)
            red = faults(await look(pg, False))[0]
            got = {x.split('에서')[0] for x in red if not x.startswith('둘레')}
            if got != hit or bool(red) != bool(hit):
                bad.append('%s: %s' % (what, red or '잡지 못함'))
        n = await pg.evaluate('()=>[inky([0,0,0,1,0,0,0,1,0],[0,0,1,0,0,1,0,0,1],3),inky([0,0,0,1,0,0,0,1,0],[0,0,0,0,0,1,0,0,1],3),inky([0,0,0,1,0,0,2,0,0],[0,0,0,0,0,1,0,0,1],3)]')
        if n != [0, 1, 0]:
            bad.append('새까만 면 세기 %s' % n)
    finally:
        await b.close()
        srv.shutdown()
    ok = dict(five=[0] * 5, ring=0, need=30)
    if not faults(dict(ok, dark=3))[0] or faults(dict(ok, thick=[dict(open=0, deep=40)]))[0] or not faults(dict(ok, thick=[dict(open=9, deep=40)]))[0] or not faults(dict(ok, thick=[dict(open=0, deep=2)]))[0]:
        bad.append('덩어리 두께 판정')
    return bad


async def main():
    from playwright.async_api import async_playwright
    a = argparse.ArgumentParser(description='W04 3D 문화재 밀폐 검사')
    a.add_argument('--root', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    a.add_argument('--only', default='')
    a.add_argument('--shots', default='')
    a.add_argument('--json', default='')
    a.add_argument('--chrome', default=os.environ.get('USAN_QA_CHROME', ''))
    a.add_argument('--selftest', action='store_true')
    args = a.parse_args()
    async with async_playwright() as pw:
        if args.selftest:
            bad = await selftest_async(pw, args.chrome)
            sys.exit('자가 점검 실패: ' + ' / '.join(bad) if bad else print('자가 점검 통과'))

        def log(n, r):
            red, yel = faults(r)
            print('%s %-32s %s' % ('⚪' if r.get('error') else '🔴' if red else '🟡' if yel else '🟢', n, r.get('error') or ' / '.join(red + yel) or '뚫린 면 0'), flush=True)
        R = await scan(pw, args.root, args.chrome, args.only, log, shots=args.shots)
    bad, err = [n for n, r in R.items() if faults(r)[0]], [n for n, r in R.items() if r.get('error')]
    print('모형 %d개 · 뚫림 %d개 · 다가서면 작은 틈 %d개 · 재지 못함 %d개' % (len(R), len(bad), sum(bool(faults(r)[1]) for r in R.values()), len(err)))
    if args.json:
        json.dump(R, open(args.json, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    sys.exit(1 if bad or err or not R else 0)


if __name__ == '__main__':
    asyncio.run(main())
