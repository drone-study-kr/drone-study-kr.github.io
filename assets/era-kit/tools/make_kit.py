# 시대 공용 키트 굽기 → ../models/<이름>.bin(가까이 보는 메시) · ../models/map.bin(지도용 전부) · 통계는 ../models/stats.json
# 준비: pip install numpy scikit-image fast-simplification · g++ -O3 -o /tmp/ao ../../../museum/silkroad/tools/ao.cpp -lpthread
# 쓰는 법: AO=/tmp/ao python3 make_kit.py [이름 …]     (이름을 주면 그것만 다시 굽고 나머지는 이미 구운 것을 쓴다)
# 한 점 16바이트: 자리 i16×3(÷32000×size) · 재질 u8(0~15, +16 = 편 색, +32 = 녹 없는 쇠붙이) · 차례 u8 / 법선 i8×3 · 무게 u8 / 색 u8×3(= √(c÷2)) · 그늘 u8
import json, struct, time
from kitforge import *
import units, ships, sites
SHIPS=('longship','trireme','baochuan')
LIST=dict(elephant=(units.elephant,.10,.24),longship=(ships.longship,.20,.5),baochuan=(ships.baochuan,.20,.5),trireme=(ships.trireme,.25,.5),gunner_ram=(units.gunner_ram,.2,.5),gunner_match=(units.gunner_match,.2,.5),cannon12=(units.cannon12,.22,.5),janissary=(units.janissary,.2,.5),bombard=(units.bombard,.16,.4),theodosian=(sites.walls,.10,.30),hagia=(sites.hagia,.13,.34),machu=(sites.machu,.14,.4),templo=(sites.templo,.12,.34),parthenon=(sites.parthenon,.22,.40))
AOR=dict(parthenon=.055,machu=.07,templo=.10)
OUTD=os.path.join(HERE,'..','models'); os.makedirs(OUTD,exist_ok=True); CACHE=os.environ.get('KITCACHE','/tmp/kitcache'); os.makedirs(CACHE,exist_ok=True)
def bake(nm,lo):
    fn,mh,ml=LIST[nm][:3]; k=E(lo); fn(k); P,N,T=np.concatenate(k.P),np.concatenate(k.N),np.concatenate(k.T); M,C,S,O=[np.concatenate(x) for x in(k.M,k.C,k.S,k.O)]; W=np.concatenate(k.W)
    f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); ok=ln(f)>1e-9; T,f=T[ok],f[ok]; fl=(f*N[T].sum(1)).sum(1)<0; T[fl]=T[fl][:,[0,2,1]]
    R=np.hypot(P[:,0],P[:,2]).max(); H=P[:,1].max(); size=float(np.abs(P).max()); P,N,T,(M,C,S,O),W=split(P,N,T,[M,C,S,O],W,size*(ml if lo else mh),6)
    key=np.concatenate([np.round(P/size*20000),np.round(N*50),M[:,None],np.round(C*40),S[:,None],O[:,None],np.round(W[:,None]*100)],1).astype(np.int32); _,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); P,N,M,C,S,O,W=[x[first] for x in(P,N,M,C,S,O,W)]; T=inv[T]; T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
    ship=nm in SHIPS; site=LIST[nm][0].__module__=='sites'; g=P[:,1].min(); P2=P+V(0,4000 if ship else -g,0)
    # 켜고 끄는 부품은 서로 그늘을 드리우지 않게 따로 굽는다
    sub=lambda ids:np.isin(S,ids); base=~sub([OPT_A,NOT_A,OPT_B,NOT_B,SAIL_A,OAR]); o=np.zeros(len(P),np.uint8)
    for grp,with_ in((base,None),(sub([OPT_A,SAIL_A]),1),(sub([NOT_A]),1),(sub([OAR,OPT_B]),1),(sub([NOT_B]),1)):
        if not grp.any(): continue
        use=base|grp; idx=np.cumsum(use)-1; t=T[use[T].all(1)]; a=ao(dict(v=P2[use],n=N[use],t=idx[t]),(size*AOR.get(nm,.14) if site else min(size*.25,.9 if not ship else 2.2)),64 if lo else 112,size*3+5000*ship); full=np.zeros(len(P),np.uint8); full[use]=a; o[grp]=full[grp]
    by=P[:,1]; s3=S==3; t0=W.copy()
    if s3.any(): t0[s3]=O[s3]/max(1,O[s3].max()) if O[s3].max()>0 else (by[s3]-by[s3].min())/max(1e-6,np.ptp(by[s3]))
    n=len(P); wide=n>65535; B=np.zeros(n,dtype=[('p','<i2',3),('m','u1'),('s','u1'),('n','i1',3),('t','u1'),('c','u1',3),('o','u1')]); B['p']=np.round(P/size*32000); B['m']=M; B['s']=S; B['n']=np.round(np.clip(N,-1,1)*127); B['t']=np.round(np.clip(t0,0,1)*255); B['c']=np.round(np.clip(C/2,0,1)**.5*255); B['o']=o
    y2=by[S==2] if (S==2).any() else by
    # 꼭짓점 차례를 삼각형이 쓰는 순서로 다시 늘어놓아 읽기를 빠르게 한다
    od=np.argsort(T.min(1),kind='stable'); T=T[od]; u,fi=np.unique(T.ravel(),return_index=True); pm=u[np.argsort(fi)]; re=np.zeros(n,int); re[pm]=np.arange(len(pm)); B=B[pm]; T=re[T]; n=len(pm)
    opt=lambda a:int(np.isin(S[pm],a)[T].all(1).sum()); I=dict(id=nm,lo=lo,n=n,i=int(T.size),w=int(n>65535),size=round(size,4),R=round(float(R),2),H=round(float(H),2),y0=round(float(g),2),lo2=round(float(y2.min()),2),hi2=round(float(y2.max()),2),x=[round(float(P[:,0].min()),2),round(float(P[:,0].max()),2)],z=[round(float(P[:,2].min()),2),round(float(P[:,2].max()),2)],a=opt([OPT_A,SAIL_A]),na=opt([NOT_A]),b=opt([OPT_B,OAR]))
    return I,B.tobytes()+T.astype('<u4' if n>65535 else '<u2').tobytes()
def write(fn,items):
    b=b''
    for _,x in items: b+=x; b+=b'\0'*((-len(b))%4)
    h=json.dumps([i for i,_ in items],separators=(',',':')).encode(); h+=b' '*((-len(h))%4); open(os.path.join(OUTD,fn),'wb').write(struct.pack('<I',len(h))+h+b); return len(b)+len(h)+4
if __name__=='__main__':
    only=sys.argv[1:]; A={}
    for nm in LIST:
        for lo in(0,1):
            c=os.path.join(CACHE,f'{nm}-{lo}'); t=time.time()
            if (only and nm not in only) and os.path.exists(c): b=open(c,'rb').read(); m=struct.unpack('<I',b[:4])[0]; A[nm,lo]=(json.loads(b[4:4+m]),b[4+m:]); continue
            if only and nm not in only: continue
            I,x=A[nm,lo]=bake(nm,lo); h=json.dumps(I).encode(); open(c,'wb').write(struct.pack('<I',len(h))+h+x); print(nm,'map ' if lo else 'near',I['i']//3,'tris',I['n'],'verts',len(x)//1024,'KB',I['x'],I['y0'],I['H'],I['z'],round(time.time()-t,1),'s',flush=True)
    st={}
    for nm in LIST:
        if (nm,0) in A: kb=write(nm+'.bin',[A[nm,0]]); st[nm]=dict(near=A[nm,0][0],map=A[nm,1][0],bytes=kb)
    mb=write('map.bin',[A[nm,1] for nm in LIST if (nm,1) in A]); json.dump(dict(map_bytes=mb,models=st),open(os.path.join(OUTD,'stats.json'),'w'),separators=(',',':')); print('map.bin',mb//1024,'KB · near',sum(v['bytes'] for v in st.values())//1024,'KB')
