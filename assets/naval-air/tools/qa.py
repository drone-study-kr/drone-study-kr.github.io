"""naval-air 검사: 방향(heading = tangent)과 육지 침범. 저장소 맨 위에서  python3 assets/naval-air/tools/qa.py [ww1|ww2]
· 방향: 배와 비행기마다 60시각, 셰이더가 쓰는 방향 표와 길의 실제 접선의 차이(도)
· 육지: 배마다 60시각(보이는 동안), 중심과 선체 7점이 해안선 도형 안에 드는지. 중심은 규격 M01, 7점은 참고"""
import sys, threading, functools, http.server, subprocess, json
from playwright.sync_api import sync_playwright
ROOT = subprocess.check_output(['git', 'rev-parse', '--show-toplevel'], text=True).strip()
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def handle(self):
        try: super().handle()
        except (ConnectionResetError, BrokenPipeError): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
JS = r'''()=>{const RAD=Math.PI/180,K=USN_NAVAIR.K,ez=USAN_STEADY.ease,out={ships:0,planes:0,samples:0,land:0,hull:0,hullN:0,head:[],kinds:{},bad:[],hb:[]};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nm=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l);},ad=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
for(const S of __NALOG){const R=S.rows,PN=R[0].length,at=(r,s)=>{const x=Math.min(1,Math.max(0,s))*(PN-1),i=Math.min(Math.floor(x),PN-2),h=x-i,a=R[r][i],b=R[r][i+1];return nm([0,1,2].map(j=>a[j]*(1-h)+b[j]*h));};
 const inr=(r,lo,la)=>{let c=false;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)if((r[i+1]>la)!==(r[j+1]>la)&&lo<(r[j]-r[i])*(la-r[i+1])/(r[j+1]-r[i+1])+r[i])c=!c;return c;};/* 고리는 [x,y,x,y…] */
 const onland=P=>{const la=Math.asin(P[1])/RAD,l0=Math.atan2(P[0],P[2])/RAD;for(const q of S.polys)for(const lo of [l0,l0-360,l0+360]){const b=q.b;if(lo<b[0]||lo>b[2]||la<b[1]||la>b[3])continue;if(inr(q.r,lo,la)&&!(q.h||[]).some(h=>inr(h,lo,la)))return true;}return false;};
 const LL=(a,b)=>[Math.cos(b*RAD)*Math.sin(a*RAD),Math.sin(b*RAD),Math.cos(b*RAD)*Math.cos(a*RAD)];out.control=[[2.35,48.85],[-1.5,52.5],[10.5,51.5],[-25,45],[3,56.5],[-30,35]].map(q=>onland(LL(q[0],q[1])));if(out.control.join()!=='true,true,true,false,false,false')out.bad.push('CONTROL');
 for(const o of S.uno){const k=K[o.na],air=!!k.era,rw=R[o.row],mv=Math.abs(o.s1-o.s0)>1e-5,G=mv?Math.sign(o.s1-o.s0):o.face<0?-1:1;out[air?'planes':'ships']++;out.kinds[o.na]=(out.kinds[o.na]||0)+1;
  for(let n=0;n<=60;n++){const t=o.w[0]+(o.w[3]-o.w[0])*n/60;if(t<=o.w[0]||t>=o.w[3]-.05)continue;const q=Math.min(1,Math.max(0,(t-o.t0)/(o.t1-o.t0))),s=o.s0+(o.s1-o.s0)*ez(q);if(!o.hold&&(s<=.012||s>=.975)||o.fade&&s>o.fade)continue;
   const P0=at(o.row,s),d=sub(at(o.row,Math.min(1,s+.008)),at(o.row,Math.max(0,s-.008))),e=nm(cr([0,1,0],P0)),Tg=nm(d);const hz=o.size*.5*k.s,eh=Math.min(.05,Math.max(.006,hz*(air?.6:.8)/(rw.len||1))),T=nm(sub(at(o.row,Math.min(1,s+eh)),at(o.row,Math.max(0,s-eh))));let TL=Tg;if(rw.B){const m=PN-1,x=Math.min(1,Math.max(0,s))*m,i=Math.min(Math.max(Math.floor(x),1),m-1),h=Math.min(1,Math.max(0,x-i)),cl=v=>Math.max(-31,Math.min(31,v)),b=cl(rw.B[i])*(1-h)+cl(rw.B[i+1])*h;TL=nm(ad(e.map(v=>v*Math.cos(b)),cr(P0,e),Math.sin(b)));}if(mv&&s>.004&&s<.996){const er=Math.acos(Math.max(-1,Math.min(1,dot(T,Tg))))/RAD;out.head.push(er);if(er>25){const u=o.na+'/'+(o.act||'')+'/row'+o.row+'/'+(Math.atan2(P0[0],P0[2])/RAD).toFixed(1)+','+(Math.asin(P0[1])/RAD).toFixed(1);out.hbk=out.hbk||{};const z=out.hbk[u]=out.hbk[u]||[0,0,9,0];z[0]++;z[1]=Math.max(z[1],+er.toFixed(0));z[2]=Math.min(z[2],+s.toFixed(3));z[3]=Math.max(z[3],+s.toFixed(3));}}
   if(!air){const P=nm(ad(P0,cr(P0,TL),o.lat||0)),hl=o.size*.5*k.s*1.42*1.94;out.samples++;if(onland(P)){out.land++;out.bad.push([o.na,o.act||'',+(Math.atan2(P[0],P[2])/RAD).toFixed(2),+(Math.asin(P[1])/RAD).toFixed(2),+t.toFixed(1)]);}let hh=0,mx=0;for(const f of [-.46,-.3,-.15,0,.15,.3,.46]){out.hullN++;if(onland(nm(ad(P,T,f*hl*G))))hh++;}if(hh){out.hull+=hh;const u=o.na+'/'+(o.act||'')+'/'+(Math.atan2(P[0],P[2])/RAD).toFixed(0)+','+(Math.asin(P[1])/RAD).toFixed(0);out.touch=out.touch||{};out.touch[u]=(out.touch[u]||0)+1;}}}}}
const h=out.head.sort((a,b)=>a-b);out.head={n:h.length,median:+h[h.length>>1].toFixed(2),p99:+h[Math.floor(h.length*.99)].toFixed(2),max:+h[h.length-1].toFixed(2),over25:h.filter(x=>x>25).length};out.bad=out.bad.slice(0,20);delete out.hb;return out;}'''
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'])
    for f in (sys.argv[1:] or ['ww2', 'ww1']):
        p = b.new_page(); p.add_init_script('window.__NALOG=[];window.__SEALOG=[]'); p.goto(f'http://127.0.0.1:{srv.server_port}/{f}-3d.html?t=1&clean=1&h=360'); p.wait_for_function('window.__READY===true||window.__SHADER_ERROR', timeout=240000); print(f, json.dumps(p.evaluate(JS), ensure_ascii=False)); p.close()
