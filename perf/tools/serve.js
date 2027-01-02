// GitHub Pages 흉내 서버: HTTP/2, gzip(텍스트·bin), cache-control 600, Range.
// 사용: node serve.js <root> <port> <key.pem> <cert.pem> [overlayDir]
const http2=require('http2'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const [,,ROOT,PORT,KEY,CERT,OVER]=process.argv;
const T={html:'text/html; charset=utf-8',js:'application/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json; charset=utf-8',svg:'image/svg+xml',txt:'text/plain; charset=utf-8',srt:'application/x-subrip',xml:'application/xml',webmanifest:'application/manifest+json',webp:'image/webp',avif:'image/avif',jpg:'image/jpeg',png:'image/png',ico:'image/vnd.microsoft.icon',mp3:'audio/mp3',m4a:'audio/mp4',ogg:'audio/ogg',mp4:'video/mp4',webm:'video/webm',woff2:'font/woff2',wasm:'application/wasm'};
const NOZ=new Set(['webp','avif','jpg','png','mp3','m4a','ogg','mp4','webm','woff2','pdf']);
const cache=new Map();
function load(p,ext){const st=fs.statSync(p),k=p+st.mtimeMs;let c=cache.get(k);if(!c){const b=fs.readFileSync(p);c={b,z:NOZ.has(ext)?null:zlib.gzipSync(b,{level:6})};cache.set(k,c)}return c}
http2.createSecureServer({key:fs.readFileSync(KEY),cert:fs.readFileSync(CERT),allowHTTP1:true},(q,r)=>{
  let u=decodeURIComponent(q.url.split('?')[0]);if(u.endsWith('/'))u+='index.html';
  const rel=path.normalize(u).replace(/^(\.\.[/\\])+/,'');
  let p=path.join(ROOT,rel);if(OVER&&fs.existsSync(path.join(OVER,rel)))p=path.join(OVER,rel);
  if(!fs.existsSync(p)&&fs.existsSync(p+'.html'))p+='.html';
  if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404,{'content-type':'text/html'});return r.end('404')}
  const ext=path.extname(p).slice(1).toLowerCase(),c=load(p,ext),h={'content-type':T[ext]||'application/octet-stream','cache-control':'max-age=600','accept-ranges':'bytes','access-control-allow-origin':'*'};
  const m=/bytes=(\d*)-(\d*)/.exec(q.headers.range||'');
  if(m){const n=c.b.length,a=m[1]?+m[1]:n-+m[2],b=m[1]&&m[2]?Math.min(+m[2],n-1):n-1;h['content-range']=`bytes ${a}-${b}/${n}`;h['content-length']=b-a+1;r.writeHead(206,h);return r.end(c.b.subarray(a,b+1))}
  const body=c.z&&/gzip/.test(q.headers['accept-encoding']||'')?(h['content-encoding']='gzip',c.z):c.b;
  h['content-length']=body.length;r.writeHead(200,h);r.end(q.method==='HEAD'?undefined:body);
}).listen(+PORT,()=>console.log('up',PORT));
