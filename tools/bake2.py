"""Bake bones, organs, vessels and lungs, then grow the fine vessel network."""
from bake1 import *
from scipy.spatial import cKDTree
U=np.load('skin_u.npy')
lab,n=ni.label(U>1.5); out=lab==lab[0,-1,0]
out=ni.binary_dilation(out,iterations=1)&(np.load('skin_s.npy')>0)|out
inn=ni.distance_transform_edt(~out)*H
d=np.where(out,U,-np.maximum(np.where(inn<9,U,0),inn-H*.5))
def smax(a,b,k): h=np.clip(.5+.5*(a-b)/k,0,1); return b*(1-h)+a*h+k*h*(1-h)
X=gx*H+O[0]; Y=gy*H+O[1]; Z=gz*H+O[2]
ax=np.abs(X); zc=1196+ (ax-190)*.25
dA=np.maximum(152-ax,Y-zc)
d=smax(d,-dA,7.); d=smax(d,1000-Y,5.)
gel=ni.gaussian_filter(d,.55).astype('f4'); np.save('gel.npy',gel)
t=time.time()
BIG=40
ch={k:np.full((NX,NY,NZ),BIG,'f4') for k in('bone','organ','vessel','lung')}
olab=np.zeros((NX,NY,NZ),'u1'); btyp=np.zeros((NX,NY,NZ),'u1'); vein=np.zeros((NX,NY,NZ),'u1')
OL={'gum':1,'eye':2,'nerve':3,'brain':4,'heart':5,'liver':6,'stomach':7,'spleen':8,'kidney':9,'colon':10,'gut':11,'panc':12,'gall':13,'airway':14,'esoph':15}
for k,(c,nm,p) in S.items():
    if c in('skin','ear','nose'): continue
    v=cvt(load(p)); sl,s=sd(v,12)
    if sl is None: continue
    if c in('bone','cart','teeth'):
        A=ch['bone'][sl]; m=s<A; A[m]=s[m]; btyp[sl][m]={'bone':0,'cart':1,'teeth':2}[c]
    elif c in('art','vein'):
        s=s-.45; A=ch['vessel'][sl]; m=s<A; A[m]=s[m]; vein[sl][m]=(c=='vein')
    elif c=='lung':
        A=ch['lung'][sl]; np.minimum(A,s,out=A)
    else:
        A=ch['organ'][sl]; m=s<A; A[m]=s[m]; olab[sl][m]=OL[c]
print('parts',time.time()-t)
# --- fine vessel network by space colonisation just under the gel surface
rng=np.random.default_rng(7)
def samp(F,P): 
    q=((P-O)/H).T; return ni.map_coordinates(F,q,order=1,mode='nearest')
solid=np.minimum(ch['bone'],ch['organ'])
def grow(roots,n,seed,dlo,dhi,step=3.2,kill=8,infl=70,iters=520):
    rng=np.random.default_rng(seed)
    m=(gel<-dlo)&(gel>-dhi)&(solid>1.5)&(Y>1010)&(ch['vessel']>3)
    idx=np.argwhere(m); w=np.where(idx[:,1]*H+O[1]>1430,2.2,1.); A=idx[rng.choice(len(idx),n,False,w/w.sum())]*H+O+rng.uniform(-1,1,(n,3))
    N=[np.array(r,float) for r in roots]; par=[-1]*len(N); alive=np.ones(n,bool)
    near=np.full(n,1e9); who=np.zeros(n,int); start=0
    for it in range(iters):
        T=cKDTree(np.array(N[start:])); dd,ii=T.query(A); u=dd<near; near[u]=dd[u]; who[u]=ii[u]+start
        alive&=near>kill; act=alive&(near<infl if it>60 else near<300)
        if not act.any(): break
        start=len(N); dirs={}
        Nn=np.array(N); vec=A[act]-Nn[who[act]]; vec/=np.linalg.norm(vec,axis=1)[:,None]
        ids=who[act]; acc=np.zeros((len(N),3)); np.add.at(acc,ids,vec)
        for j in np.unique(ids):
            g=acc[j]; g=g/ (np.linalg.norm(g)+1e-6)
            if par[j]>=0: 
                q=N[j]-N[par[j]]; g=g+.55*q/np.linalg.norm(q)
            g=g+rng.normal(0,.28,3); g/=np.linalg.norm(g); p=N[j]+g*step
            for _ in range(2):
                b=samp(solid,p[None])[0]
                if b<1.3:
                    e=1.5; G=np.array([samp(solid,(p+e*a)[None])[0]-samp(solid,(p-e*a)[None])[0] for a in np.eye(3)]); G/=np.linalg.norm(G)+1e-6; p=p+G*(1.5-b)
            if samp(gel,p[None])[0]>-2.2: continue
            N.append(p); par.append(j)
        if len(N)==start: break
    N=np.array(N); par=np.array(par); fl=np.zeros(len(N)); 
    kids=np.zeros(len(N)); 
    for i in range(len(N)-1,-1,-1):
        if kids[i]==0: fl[i]=1
        if par[i]>=0: fl[par[i]]+=fl[i]; kids[par[i]]+=1
    r=np.clip(.5*fl**.29,.72,2.2)
    print('grow',len(N),it,r.max()); return N,par,r
def splat(N,par,r,isv):
    F=ch['vessel']
    for i in range(len(N)):
        if par[i]<0: continue
        a,b=N[par[i]],N[i]; ra,rb=min(r[par[i]],r[i]*1.25),r[i]; pad=9
        lo=np.maximum(np.floor((np.minimum(a,b)-pad-O)/H).astype(int),0); hi=np.minimum(np.ceil((np.maximum(a,b)+pad-O)/H).astype(int)+1,[NX,NY,NZ])
        if (hi<=lo).any(): continue
        sl=tuple(slice(p,q) for p,q in zip(lo,hi)); px=X[sl]-a[0];py=Y[sl]-a[1];pz=Z[sl]-a[2]; ab=b-a
        h=np.clip((px*ab[0]+py*ab[1]+pz*ab[2])/(ab@ab),0,1); q=np.sqrt((px-ab[0]*h)**2+(py-ab[1]*h)**2+(pz-ab[2]*h)**2)-(ra+(rb-ra)*h)
        A=F[sl]; m=q<A; A[m]=q[m]; vein[sl][m]=isv
rt=[(-15,1386,110),(16,1386,105),(-82,1352,98),(87,1350,93),(-18,1010,100),(18,1010,100)]
a=grow(rt,620,1,4,16); rv=[(x*1.35,y-3,z+7) for x,y,z in rt]; b=grow(rv,260,2,3.2,11)
splat(*a,0); splat(*b,1)
np.savez('ch.npz',**ch,olab=olab,btyp=btyp,vein=vein)
