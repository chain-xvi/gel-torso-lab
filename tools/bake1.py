"""Voxelise the skin surface. Also holds the grid shared by the other steps."""
import json,numpy as np,open3d as o3d,time
from look import load
from scipy import ndimage as ni
H=2.25
NX,NY,NZ=216,296,132
O=np.array([-NX*H/2+H/2, 984.+H/2, -52.+H/2]) # origin of voxel centres in (x, zsrc, -ysrc)
gx,gy,gz=np.meshgrid(np.arange(NX),np.arange(NY),np.arange(NZ),indexing='ij')
def cvt(v): return np.stack([v[...,0],v[...,2],-v[...,1]],-1).astype('f4')
S=json.load(open('sel.json'))
def scene(v):
    s=o3d.t.geometry.RaycastingScene()
    n=len(v)
    s.add_triangles(o3d.core.Tensor(v.reshape(-1,3).copy()),o3d.core.Tensor(np.arange(n*3,dtype='u4').reshape(-1,3)))
    return s
def sd(v,pad=14,signed=True):
    lo=np.maximum(np.floor((v.min((0,1))-pad-O)/H).astype(int),0); hi=np.minimum(np.ceil((v.max((0,1))+pad-O)/H).astype(int)+1,[NX,NY,NZ])
    if (hi<=lo).any(): return None,None
    sl=tuple(slice(a,b) for a,b in zip(lo,hi))
    P=np.stack([gx[sl],gy[sl],gz[sl]],-1).astype('f4')*H+O.astype('f4')
    s=scene(v); T=o3d.core.Tensor(P)
    d=(s.compute_signed_distance(T,nsamples=5) if signed else s.compute_distance(T)).numpy()
    return sl,d
if __name__=='__main__':
    t=time.time()
    V=cvt(load([v[2] for v in S.values() if v[0]=='skin'][0]))
    sl,u=sd(V,40,False); U=np.full((NX,NY,NZ),99,'f4'); U[sl]=u
    sl,s=sd(V,40,True); SG=np.full((NX,NY,NZ),99,'f4'); SG[sl]=s
    np.save('skin_u.npy',U); np.save('skin_s.npy',SG); print(time.time()-t, (SG<0).mean())
