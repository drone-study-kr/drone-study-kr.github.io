import sys,collections,traceback,body,heroes,build
c=collections.Counter(); add=body.Rig.add
def f(s,*ps):
    for p in ps:
        if p is None or isinstance(p,(list,tuple)): continue
        st=[x.name for x in traceback.extract_stack()[:-1]]; i=st.index('assemble')+2; c['>'.join(st[i:i+2])]+=len(p.F)
    return add(s,*ps)
body.Rig.add=f
for lv in map(int,sys.argv[2].split(',')):
    c.clear(); A=build.assemble(sys.argv[1],lv); print(lv,len(A['F']),len(A['head']['F'])); print(c.most_common(26))
