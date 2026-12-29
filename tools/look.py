"""STL loader (binary and ASCII)."""
import json,numpy as np
def load(p):
    b=open('bp/'+p,'rb').read(); n=int.from_bytes(b[80:84],'little')
    if len(b)!=84+50*n: 
        import re
        v=np.array(re.findall(rb'vertex\s+(\S+)\s+(\S+)\s+(\S+)',b),dtype=float).astype('f4'); return v.reshape(-1,3,3)
    return np.frombuffer(b,dtype=np.dtype([('n','<f4',3),('v','<f4',(3,3)),('a','<u2')]),offset=84)['v']
if __name__=='__main__':
    S=json.load(open('sel.json'))
    for k,(c,n,p) in S.items():
        v=load(p); 
        if c in('bone','skin','ear','eye','liver','heart','lung','brain','nose','kidney','art') and ('rib' not in n): print(c,n,len(v),v.min((0,1)).round(0),v.max((0,1)).round(0))
