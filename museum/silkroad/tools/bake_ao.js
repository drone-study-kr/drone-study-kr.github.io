// 실크로드 3D 도시 그늘 굽기 → ../ao.bin. models.js 를 고칠 때마다 다시 돌린다(점의 차례가 바뀌면 그늘이 어긋난다)
// 준비: g++ -O3 -o /tmp/ao ao.cpp -lpthread   쓰는 법: AO=/tmp/ao node bake_ao.js
const fs=require('fs'),cp=require('child_process'),os=require('os'),path=require('path'),D=path.join(__dirname,'..')+path.sep,AO=process.env.AO||'/tmp/ao',TMP=fs.mkdtempSync(path.join(os.tmpdir(),'ao-'));const S=require(D+'models.js');
const idx=[],out=[];for(const id of S.ids)for(const lo of [0,1]){const m=S.city(id,lo),n=m.n,V=new Float32Array(n*3),Q=new Float32Array(n*6),H=S.land[id];
 // 비계·잎은 가리는 물체에서 뺀다
 const T=[];for(let i=0;i<m.ix.length;i+=3){const k=m.a[m.ix[i]*12+7];if(k!==26&&k!==27&&(k!==24||i%2))T.push(m.ix[i],m.ix[i+1],m.ix[i+2])}
 const C=new Float64Array(n*4);for(let i=0;i<m.ix.length;i+=3)for(let j=0;j<3;j++){const v=m.ix[i+j];for(let k=0;k<3;k++)C[v*4+k]+=(m.a[m.ix[i]*12+k]+m.a[m.ix[i+1]*12+k]+m.a[m.ix[i+2]*12+k])/3;C[v*4+3]++}
 // 모서리 점은 면 안쪽으로 조금 옮겨 잰다(맞닿은 다른 조각 속에 묻혀 까매지지 않게)
 for(let i=0;i<n;i++){const a=i*12,c=C[i*4+3]||1;let d=[0,1,2].map(k=>C[i*4+k]/c-m.a[a+k]),l=Math.hypot(...d),f=l?Math.min(.38,1.1/l):0;for(let j=0;j<3;j++){V[i*3+j]=m.a[a+j];Q[i*6+j]=m.a[a+j]+d[j]*f;Q[i*6+3+j]=m.a[a+4+j]}}
 // 단면이 안쪽을 볼 수 있으므로 양쪽 가운데 더 열린 쪽을 쓴다
 const run=(q)=>{const h=Buffer.from(new Uint32Array([n,T.length/3,n]).buffer);fs.writeFileSync(TMP+'/in.bin',Buffer.concat([h,Buffer.from(V.buffer),Buffer.from(new Uint32Array(T).buffer),Buffer.from(q.buffer)]));cp.execFileSync(AO,[TMP+'/in.bin',TMP+'/out.u8',lo?'48':'72',lo?'14':'7']);return fs.readFileSync(TMP+'/out.u8')};
 const a=run(Q);for(let i=0;i<n;i++)for(let j=3;j<6;j++)Q[i*6+j]*=-1;const b=run(Q);const o=Buffer.alloc(n);for(let i=0;i<n;i++)o[i]=m.a[i*12+7]===24?Math.min(255,90+Math.max(a[i],b[i])*.75):Math.max(a[i],b[i]);idx.push([id,lo,n]);out.push(o);console.log(id,lo,n)}
let h=Buffer.from(JSON.stringify(idx));h=Buffer.concat([h,Buffer.alloc((4-h.length%4)%4,32)]);const L=Buffer.alloc(4);L.writeUInt32LE(h.length);fs.writeFileSync(D+'ao.bin',Buffer.concat([L,h,...out]));
