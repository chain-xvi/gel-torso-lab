"""Pack the baked fields into public/anatomy.txt: 3-D predictor, raw deflate, base64."""
import numpy as np,zlib,base64,os
gel=np.load('gel.npy'); c=np.load('ch.npz'); NX,NY,NZ=gel.shape
from scipy import ndimage as ni
b=c['bone']; c=dict(c); yy=(np.arange(NY)+.5)*2.25+984; m=yy>1528
zz=-52+(np.arange(NZ)+.5)*2.25
# morphological closing of the skull vault: fills pinholes where the scanned plates overlap
RR=24.; sub=b[:,m,:]; PD=16; pad=np.pad(sub,PD,constant_values=40.); D1=ni.distance_transform_edt(pad>0)*2.25
cl=(RR-ni.distance_transform_edt(D1<=RR)*2.25)[PD:-PD,PD:-PD,PD:-PD]; cl=ni.gaussian_filter(cl,1.1)+.35; w=np.clip((yy[m]-1553)/10,0,1)[None,:,None]
nb=b.copy(); nb[:,m,:]=np.minimum(sub,cl*w+(1-w)*sub); c['bone']=nb
og=c['organ'].copy(); og[:,m,:]=np.maximum(og[:,m,:],(1.4-nb[:,m,:])*w-(1-w)*40); c['organ']=og
bb=c['bone']; yk=(np.arange(NY)+.5)*2.25+984; wk=np.clip((yk-1425)/25,0,1)[None,:,None]
t=bb-3.6; k=3.; h=np.clip(.5+.5*(gel-t)/k,0,1); un=gel*(1-h)+t*h-k*h*(1-h); gel=(gel*(1-wk)+ni.gaussian_filter(np.minimum(un,gel),.7)*wk).astype('f4')
R=12.; Q=lambda d,lo=-R:np.clip(np.round(np.clip(d,lo,R)/R*127)+128,0,255).astype('u1')
def lor(a): # 3D Lorenzo predictor
    p=np.pad(a.astype('i2'),((1,0),)*3)
    pr=p[:-1,1:,1:]+p[1:,:-1,1:]+p[1:,1:,:-1]-p[:-1,:-1,1:]-p[:-1,1:,:-1]-p[1:,:-1,:-1]+p[:-1,:-1,:-1]
    return (a.astype('i2')-pr).astype('u1')
out=b''; sz={}
T=lambda a:a.transpose(2,1,0)
inside=gel<6
for k,a in dict(gel=gel,bone=c['bone'],organ=c['organ'],vessel=c['vessel'],lung=c['lung']).items():
    a=a.copy()
    if k!='gel': a[~inside]=R   # nothing outside the gel
    if k=='lung':a=a[::2,::2,::2]
    q=T(Q(a,-6 if k!='gel' else -R)); b=lor(q).tobytes(); sz[k]=len(zlib.compress(b,9)); out+=b
s=(slice(None,None,2),)*3
from scipy import ndimage as ni
# half-res label: nearest-class labels
lab=(c['olab'][s]|(c['btyp'][s]<<4)|(c['vein'][s]<<6)); 
lab[~inside[s]]=0
b=T(lab).tobytes(); sz['lab']=len(zlib.compress(b,9)); out+=b
# coarse far field, 1/4 res, 1 mm steps
from scipy import ndimage as ni
f=np.where(gel>0,ni.distance_transform_edt(gel>0)*2.25,-ni.distance_transform_edt(gel<=0)*2.25)
g4=ni.uniform_filter(f,4,origin=0)
xs=[np.arange(0,n,4)+1.5 for n in gel.shape]
F=ni.map_coordinates(f,np.stack(np.meshgrid(*xs,indexing='ij')),order=1)
fb=T(np.clip(np.round(F)+128,0,255).astype('u1')).tobytes()
out+=fb; print('far',F.shape,len(fb))
co=zlib.compressobj(9,zlib.DEFLATED,-15); z=co.compress(out)+co.flush()
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','anatomy.txt'),'wb').write(base64.b64encode(z))
print('raw',len(out),'packed',len(z))
