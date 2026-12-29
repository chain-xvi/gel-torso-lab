// Physics for the gel torso. Lengths in cm, time in seconds, unless a comment says otherwise.
import {VO,VS} from './shaders.js';
export const NX=216,NY=296,NZ=132,H=.225,SX=108,SY=148,SZ=66,LX=19,LY=26,LZ=12,LL=2.7;
const XY=NX*NY,N3=XY*NZ,sXY=SX*SY,PI=Math.PI;
export const clamp=(x,a,b)=>x<a?a:x>b?b:x;
export const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const gauss=()=>(Math.random()+Math.random()+Math.random()-1.5)*1.155;
export const V={add:(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len:a=>Math.hypot(a[0],a[1],a[2]),norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]}};
const jit=(d,s)=>V.norm([d[0]+gauss()*s,d[1]+gauss()*s,d[2]+gauss()*s]);
const hash=(x,y,z)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(z|0,2147483647^0x5bd1e995);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export function noise(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let a=x-i,b=y-j,c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);const m=(p,q,t)=>p+(q-p)*t;
 return m(m(m(hash(i,j,k),hash(i+1,j,k),a),m(hash(i,j+1,k),hash(i+1,j+1,k),a),b),m(m(hash(i,j,k+1),hash(i+1,j,k+1),a),m(hash(i,j+1,k+1),hash(i+1,j+1,k+1),a),b),c)}
// distance to the nearest Voronoi cell wall: the fracture pattern used for bone
const JT=new Float32Array(32768*3);for(let i=0;i<32768;i++){JT[i*3]=hash(i&31,i>>5&31,i>>10);JT[i*3+1]=hash((i>>5&31)+31,i>>10,i&31);JT[i*3+2]=hash(i>>10,(i&31)+17,i>>5&31)}
function crack(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let d1=9,d2=9;for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const q=((i+a&31)+((j+b&31)<<5)+((k+c&31)<<10))*3,u=i+a+JT[q]-x,v=j+b+JT[q+1]-y,w=k+c+JT[q+2]-z,d=u*u+v*v+w*w;if(d<d1){d2=d1;d1=d}else if(d<d2)d2=d}return Math.sqrt(d2)-Math.sqrt(d1)}
export const dec=a=>(a-128)*(1.2/127),enc=d=>clamp(Math.round(d*(127/1.2))+128,0,255);

// m kg, v m/s, r and hl cm (radius, half length), cd drag, ex expansion, yaw cm travelled before tumbling, yl cm it takes to turn side-on,
// lobes: [centre, width, amount] of each turn, fitted to a published wound profile,
// flip: goes on base-first after tumbling, frag: breaks up, Y strength of the gel it feels, k cavity size, n pellets, rip extra tearing
export const AMMO={
 '22lr':{name:'.22 LR',m:.0026,v:342,r:.285,hl:.5,cd:.25,ex:1,yaw:9,yl:5,ya:1.6,flip:.40,metal:2,k:.62,Y:1e6},
 pistol:{name:'9 mm +P hollow point',m:.008,v:375,r:.45,hl:.42,cd:.70,ex:1.6,metal:1,k:.72,Y:2e5},
 '45acp':{name:'.45 ACP hollow point',m:.0149,v:265,r:.573,hl:.45,cd:.56,ex:1.55,metal:1,k:.74,Y:4e5},
 '44mag':{name:'.44 Magnum hollow point',m:.0156,v:430,r:.545,hl:.55,cd:.52,ex:1.6,metal:1,k:.68,Y:6e5},
 rifle:{name:'5.56 mm rifle',m:.004,v:930,r:.285,hl:.85,cd:.10,ex:1,yaw:9.5,frag:1,metal:1,k:.50},
 '545x39':{name:'5.45 x 39 mm (AK-74)',m:.00343,v:935,r:.28,hl:1.05,cd:.0752,ex:1,yaw:5,lobes:[[9.54,4.94,.509],[38,9.58,.996]],flip:.7,metal:1,k:.739,Y:2.83e6},
 '762x39':{name:'7.62 x 39 mm (AK-47)',m:.0078,v:713,r:.395,hl:1.1,cd:.0413,ex:1,yaw:19,lobes:[[25.7,4.35,.562],[38.5,3.89,.904]],flip:.608,metal:1,k:.594,Y:2.64e6},
 '308':{name:'.308 / 7.62 NATO',m:.0096,v:853,r:.391,hl:1.25,cd:.0414,ex:1,yaw:15,lobes:[[29,9.94,1]],flip:.7,metal:1,k:.618,Y:3e6},
 '50bmg':{name:'.50 BMG',m:.042,v:890,r:.65,hl:2.4,cd:.10,ex:1,yaw:15,yl:10,flip:.35,metal:1,k:.50,cap:12.5,rip:.17},
 slug:{name:'12 ga slug',m:.028,v:460,r:.93,hl:.5,cd:.58,ex:1.37,metal:2,k:.44,Y:9e5},
 buck:{name:'12 ga 00 buckshot',m:.0035,v:400,r:.42,hl:0,cd:.47,ex:1,metal:2,k:.55,Y:1.5e6,n:9,sp:.045},
 bird:{name:'12 ga birdshot, no. 7.5',m:.000082,v:390,r:.12,hl:0,cd:.45,ex:1,metal:2,k:.9,Y:2e6,n:40,sp:.075}};

import {wear} from './wear.js';
import {pose} from './pose.js';
import {club} from './club.js';
export {VO,VS};
export class Sim{
 async load(buf,progress){ // undo the 3-D predictor, then build the working volumes
  const f=new Uint8Array(buf);let o=0;const tick=()=>new Promise(r=>setTimeout(r));
  const un=(nx,ny,nz)=>{const a=f.subarray(o,o+=nx*ny*nz),s=nx*ny;for(let z=0,i=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++,i++){
    const X=x>0,Y=y>0,Z=z>0;a[i]=a[i]+(X?a[i-1]:0)+(Y?a[i-nx]:0)+(Z?a[i-s]:0)-(X&&Y?a[i-1-nx]:0)-(X&&Z?a[i-1-s]:0)-(Y&&Z?a[i-nx-s]:0)+(X&&Y&&Z?a[i-1-nx-s]:0)}return a};
  const g=un(NX,NY,NZ);progress(.2);await tick();const b=un(NX,NY,NZ);progress(.35);await tick();const og=un(NX,NY,NZ);progress(.5);await tick();const vs=un(NX,NY,NZ);progress(.65);await tick();
  const lu=un(SX,SY,SZ),lab=f.subarray(o,o+=SX*SY*SZ),far=f.subarray(o,o+=54*74*33);
  const G=this.G0=new Float32Array(N3),A=this.A0=new Uint8Array(N3*4);
  const fs=(x,y,z)=>{x=clamp((x-1.5)/4,0,52.999);y=clamp((y-1.5)/4,0,72.999);z=clamp((z-1.5)/4,0,31.999);const i=x|0,j=y|0,k=z|0,a=x-i,q=y-j,c=z-k,p=i+54*(j+74*k),F=far,m=(u,v,t)=>u+(v-u)*t;
   return(m(m(m(F[p],F[p+1],a),m(F[p+54],F[p+55],a),q),m(m(F[p+3996],F[p+3997],a),m(F[p+4050],F[p+4051],a),q),c)-128)*.1};
  for(let z=0,i=0;z<NZ;z++)for(let y=0;y<NY;y++)for(let x=0;x<NX;x++,i++){let d=dec(g[i]);if(g[i]<8)d=Math.min(-1.15,fs(x,y,z));else if(g[i]>250)d=Math.max(1.15,fs(x,y,z)-.2);G[i]=d;
   const j=i*4;A[j]=d>-.05?Math.max(b[i],enc(d+.10)):b[i];A[j+1]=d>-.05?Math.max(og[i],enc(d+.10)):og[i];A[j+2]=d>-.05?Math.max(vs[i],enc(d+.12)):vs[i]}
  for(const ex of[-2.86,2.73])this.eye(ex,55.73,6.62,A,lab);
  this.vs={brain:[],heart:[],lung:[]};{const all={brain:[],heart:[],lung:[]};for(let z=0,i=0;z<SZ;z++)for(let y=0;y<SY;y++)for(let x=0;x<SX;x++,i++){const j=Math.min(x*2,NX-1)+NX*(Math.min(y*2,NY-1)+NY*Math.min(z*2,NZ-1)),l=lab[i]&15;if(A[j*4+1]<120&&(l==4||l==5))(l==4?all.brain:all.heart).push(j);else if(dec(lu[i])<-.3)all.lung.push(j)}
   for(const k in all){const n=Math.min(260,all[k].length);for(let i=0;i<n;i++)this.vs[k].push(all[k][Math.floor((i+.5)/n*all[k].length)])}}
  {const c=[0,0,0];for(const q of this.vs.heart){const p=this.pos(q);for(let a=0;a<3;a++)c[a]+=p[a]/this.vs.heart.length}this.hc=c}
  this.findCord();
  // light blur removes 8-bit steps from the gel surface so reflections stay clean
  {const T=new Float32Array(N3);for(const[st,src,dst]of[[1,G,T],[NX,T,G]])for(let i=0;i<N3;i++)dst[i]=i>=st&&i<N3-st?src[i]*.5+(src[i-st]+src[i+st])*.25:src[i];
   for(let i=0;i<N3;i++)T[i]=i>=XY&&i<N3-XY?G[i]*.5+(G[i-XY]+G[i+XY])*.25:G[i];G.set(T)}
  progress(.85);await tick();
  const col=[[120,95,85],[206,150,140],[250,246,240],[225,205,150],[222,188,176],[136,44,38],[98,36,30],[150,76,62],[96,42,46],[108,48,38],[146,72,58],[150,70,58],[170,124,84],[84,92,50],[196,176,150],[160,98,84]];
  const C=this.C=new Uint8Array(SX*SY*SZ*4),S=this.S0=new Uint8Array(SX*SY*SZ*4);
  for(let i=0;i<lab.length;i++){const l=lab[i],c=col[l&15],bt=l>>4&3;C[i*4]=c[0];C[i*4+1]=c[1];C[i*4+2]=c[2];C[i*4+3]=bt*127;S[i*4+2]=clamp((dec(lu[i])*-255/.45)+110,0,255)}
  for(let z=0,i=0;z<NZ;z++)for(let y=0;y<NY;y++)for(let x=0;x<NX;x++,i++)A[i*4+3]=(lab[(x>>1)+SX*((y>>1)+SY*(z>>1))]>>6&1)*255;
  this.G=new Float32Array(N3);this.A=new Uint8Array(N3*4);this.S=new Uint8Array(S.length);this.L=new Uint8Array(N3);this.mark=new Uint8Array(N3);
  this.U=new Float32Array(LX*LY*LZ*4);this.cavTex=new Float32Array(64*4*4);
  this.dirty={};this.ev=[];this.reset();progress(1)}
 eye(cx,cy,cz,A,lab){const p=[cx,cy,cz],a=p.map((v,i)=>Math.floor((v-2-VO[i])/H)),b=p.map((v,i)=>Math.ceil((v+2-VO[i])/H));for(let z=a[2];z<b[2];z++)for(let y=a[1];y<b[1];y++)for(let x=a[0];x<b[0];x++){const u=VO[0]+(x+.5)*H-cx,v=VO[1]+(y+.5)*H-cy,w=VO[2]+(z+.5)*H-cz,l=Math.hypot(u,v,w);if(l<2.0){const i=x+NX*(y+NY*z);A[i*4+1]=255}}}
 reset(){this.G.set(this.G0);this.A.set(this.A0);this.S.set(this.S0);this.L.fill(0);this.t=0;
  for(const k of'GASL')this.touch(k,[0,0,0],k=='S'?[SX,SY,SZ]:[NX,NY,NZ]);
  this.pieces=[{lo:[VO[0]+.8,VO[1]+1.4,VO[2]+1.6],hi:[VO[0]+VS[0]-.8,VO[1]+VS[1]-.8,VO[2]+VS[2]-1.8]}];
  this.cav=[];this.shots=[];this.metal=[];this.blade=null;this.ball=null;this.club=null;this.late=[];this.wounds=[];this.riv=[];this.blobs=[];this.flash=0;this.flashP=[0,30,0];this.torch=null;this.grab=null;this.relabel=false;this.job=null;this.fluidLost=0;
  this.pn=0;this.pm=this.pm||12000;this.pp=this.pp||new Float32Array(this.pm*4);this.pv=this.pv||new Float32Array(this.pm*4);this.age=this.age||new Float32Array(this.pm);
  this.vol=5000;this.leaks=[];this.flow=0;this.lost=0;this.pool=0;this.vcut=[];this.vit={P:93,hr:72,ph:0,br:0,con:1,trauma:0,anoxia:0,brain:0,heart:0,lung:0,severed:false,dead:false,cord:0,o2:1,air:0,rate:15,col:[0,0],hole:[0,0],cause:'',flinch:0,droop:0,sway:0,hb:0,hh:0,stun:0,rh:'sinus',bleed:0,hp:null};this.freshFace();this.freshPose();this.clearFloor=true;this.lattice();if(this.ug)this.u.set(this.ug);else this.settle();this.last=null}
 touch(k,lo,hi){if(k=='G')this.gver=(this.gver||0)+1;if(k=='G'&&this.lk){const d=this.nd;this.nd=d?[d[0].map((v,i)=>Math.min(v,lo[i])),d[1].map((v,i)=>Math.max(v,hi[i]))]:[[...lo],[...hi]]}
  const m=k=='S'?[SX,SY,SZ]:[NX,NY,NZ],d=this.dirty[k];lo=lo.map((v,i)=>clamp(Math.floor(v),0,m[i]));hi=hi.map((v,i)=>clamp(Math.ceil(v),0,m[i]));if(hi.some((v,i)=>v<=lo[i]))return;
  this.dirty[k]=d?[d[0].map((v,i)=>Math.min(v,lo[i])),d[1].map((v,i)=>Math.max(v,hi[i]))]:[lo,hi]}
 // --- sampling -------------------------------------------------------------
 sG(p){const x=clamp((p[0]-VO[0])/H-.5,0,NX-1.001),y=clamp((p[1]-VO[1])/H-.5,0,NY-1.001),z=clamp((p[2]-VO[2])/H-.5,0,NZ-1.001),i=x|0,j=y|0,k=z|0,a=x-i,b=y-j,c=z-k,q=i+NX*(j+NY*k),G=this.G;
  const e=(1-c)*((1-b)*(G[q]*(1-a)+G[q+1]*a)+b*(G[q+NX]*(1-a)+G[q+NX+1]*a))+c*((1-b)*(G[q+XY]*(1-a)+G[q+XY+1]*a)+b*(G[q+XY+NX]*(1-a)+G[q+XY+NX+1]*a));
  const o=Math.max(VO[0]-p[0],p[0]-VO[0]-VS[0],VO[1]-p[1],p[1]-VO[1]-VS[1],VO[2]-p[2],p[2]-VO[2]-VS[2],0);return e+o}
 ix(p){const x=Math.floor((p[0]-VO[0])/H),y=Math.floor((p[1]-VO[1])/H),z=Math.floor((p[2]-VO[2])/H);return x<0||y<0||z<0||x>=NX||y>=NY||z>=NZ?-1:x+NX*(y+NY*z)}
 grad(p,e=.3){return V.norm([this.sG([p[0]+e,p[1],p[2]])-this.sG([p[0]-e,p[1],p[2]]),this.sG([p[0],p[1]+e,p[2]])-this.sG([p[0],p[1]-e,p[2]]),this.sG([p[0],p[1],p[2]+e])-this.sG([p[0],p[1],p[2]-e])])}
 toLocal(i,p){if(!i)return this.rest(p);const P=this.pieces[i],d=V.sub(p,P.x),R=P.R;return[R[0]*d[0]+R[3]*d[1]+R[6]*d[2]+P.c[0],R[1]*d[0]+R[4]*d[1]+R[7]*d[2]+P.c[1],R[2]*d[0]+R[5]*d[1]+R[8]*d[2]+P.c[2]]}
 dirLocal(i,d){if(!i)return this.back(d,this.wy??30);const R=this.pieces[i].R;return[R[0]*d[0]+R[3]*d[1]+R[6]*d[2],R[1]*d[0]+R[4]*d[1]+R[7]*d[2],R[2]*d[0]+R[5]*d[1]+R[8]*d[2]]}
 dirWorld(i,d){if(!i)return this.out(d,this.wy??30);const R=this.pieces[i].R;return[R[0]*d[0]+R[1]*d[1]+R[2]*d[2],R[3]*d[0]+R[4]*d[1]+R[5]*d[2],R[6]*d[0]+R[7]*d[1]+R[8]*d[2]]}
 toWorld(i,p){if(!i){this.wy=p[1];return this.posed(p)}const P=this.pieces[i];return V.add(P.x,this.dirWorld(i,V.sub(p,P.c)))}
 solid(i,p){const q=this.ix(p);if(q<0||this.L[q]!=i)return 1;const g=this.sG(p),b=dec(this.A[q*4]);return Math.min(g,b)}
 ray(ro,rd,max=400){let best=null;for(let i=0;i<this.pieces.length;i++){const o=i?this.toLocal(i,ro):ro,d=i?this.dirLocal(i,rd):rd,P=this.pieces[i],M=i?1:9;let t0=0,t1=max;for(let a=0;a<3;a++){let u=(P.lo[a]-M-o[a])/d[a],v=(P.hi[a]+M-o[a])/d[a];if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v)}
   for(let t=t0;t<t1;){const p=V.add(o,d,t);const q=i?p:this.rest(p),g=this.sG(q);const k=this.ix(q);if(g<.02||(k>=0&&this.A[k*4]<127)){if(k>=0&&this.L[k]==i){if(!best||t<best.t)best={t,i,p:q,w:V.add(ro,rd,t),d};break}}t+=Math.max(.08,Math.min(g*(i?.8:.6),k>=0&&this.L[k]!=i?.3:9))}}if(best&&!best.i){this.wy=best.p[1];best.d=this.dirLocal(0,rd)}return best}
 // --- editing the volume ---------------------------------------------------
 box(lo,hi,fn){const a=[0,1,2].map(i=>clamp(Math.floor((lo[i]-VO[i])/H-.5),0,[NX,NY,NZ][i]-1)),b=[0,1,2].map(i=>clamp(Math.ceil((hi[i]-VO[i])/H-.5)+1,0,[NX,NY,NZ][i]));
  for(let z=a[2];z<b[2];z++)for(let y=a[1];y<b[1];y++){let i=a[0]+NX*(y+NY*z);for(let x=a[0];x<b[0];x++,i++)fn(i,VO[0]+(x+.5)*H,VO[1]+(y+.5)*H,VO[2]+(z+.5)*H)}
  this.touch('G',a,b);this.touch('A',a,b);return[a,b]}
 stain(p,r,ch,amt,ns=.6){const h=H*2,a=[0,1,2].map(i=>clamp(Math.floor((p[i]-r-VO[i])/h),0,[SX,SY,SZ][i]-1)),b=[0,1,2].map(i=>clamp(Math.ceil((p[i]+r-VO[i])/h)+1,0,[SX,SY,SZ][i])),S=this.S;
  for(let z=a[2];z<b[2];z++)for(let y=a[1];y<b[1];y++)for(let x=a[0];x<b[0];x++){const u=VO[0]+(x+.5)*h-p[0],v=VO[1]+(y+.5)*h-p[1],w=VO[2]+(z+.5)*h-p[2],d=Math.sqrt(u*u+v*v+w*w)/r;if(d>=1)continue;
   const n=1-ns+ns*2*noise(x*.55,y*.55,z*.55),i=(x+SX*(y+SY*z))*4+ch;S[i]=Math.min(255,Math.max(S[i],amt*255*(1-d*d)*n))}this.touch('S',a,b)}
 seg(a,b,ra,rb,R,opt={}){ // carve a ragged channel from a to b
  const m=Math.max(ra,rb)*1.6+.7,lo=[0,1,2].map(i=>Math.min(a[i],b[i])-m),hi=[0,1,2].map(i=>Math.max(a[i],b[i])+m),d=V.sub(b,a),l2=V.dot(d,d)||1,G=this.G,A=this.A;const sb=opt.bone||0;
  const M=Math.max(m,sb),M2=M*M,bl=lo.map((v,i)=>v+m-M),bh=hi.map((v,i)=>v-m+M);
  this.box(sb?bl:lo,sb?bh:hi,(i,x,y,z)=>{const u=x-a[0],v=y-a[1],w=z-a[2],h=clamp((u*d[0]+v*d[1]+w*d[2])/l2,0,1),ex=u-d[0]*h,ey=v-d[1]*h,ez=w-d[2]*h,e2=ex*ex+ey*ey+ez*ez;if(e2>M2)return;const e=Math.sqrt(e2),r=(ra+(rb-ra)*h);
   const j=i*4,ub=r*1.55+.11-e;if(e<m&&ub>-1.2&&(ub>G[i]||enc(ub)>A[j+1]||enc(ub)>A[j+2])){const n=(noise(x*1.5,y*1.5,z*1.5)-.5)*r*1.1+(noise(x*3.4,y*3.4,z*3.4)-.5)*.22;const c=r+n-e;if(c>G[i])G[i]=c;const ec=enc(c);if(ec>A[j+1])A[j+1]=ec;if(ec>A[j+2])A[j+2]=ec;const bc=enc(Math.min(c,ra*.8+n-e+.1));if(bc>A[j])A[j]=bc}
   if(sb&&e<sb&&A[i*4]<150)this.frac(i,x,y,z,e/sb)});}
 frac(i,x,y,z,f,wd=.15){const j=(noise(x*1.9,y*1.9,z*1.9)-.5)*.35;const k=crack(x*.40+3+j*.4,y*.40+j*.4,z*.40)*1.25;const w=wd*(1-f*f);const c=enc((w-k)*1.0);if(c>this.A[i*4])this.A[i*4]=c}
 shatter(p,r){this.box(V.add(p,[-r,-r,-r]),V.add(p,[r,r,r]),(i,x,y,z)=>{const e=Math.hypot(x-p[0],y-p[1],z-p[2]);if(e<r&&this.A[i*4]<150)this.frac(i,x,y,z,e/r,.17)})}
 // --- soft body: a damped elastic lattice ------------------------------------
 lattice(){const n=LX*LY*LZ;this.u=new Float32Array(n*3);this.v=new Float32Array(n*3);this.f=new Float32Array(n*3);this.act=new Uint8Array(n);this.own=new Uint8Array(n);this.free=new Uint8Array(n);this.U.fill(0);this.lk=null;this.nd=null;
  this.off=[[1,0,0],[0,1,0],[0,0,1],[1,1,0],[1,-1,0],[1,0,1],[1,0,-1],[0,1,1],[0,1,-1]];this.net()}
 net(){const n=LX*LY*LZ,p=[0,0,0],w=[0,0,0],D=this.nd,all=!D;this.nd=null;const lo=[0,0,0],hi=[LX-1,LY-1,LZ-1];
  if(D)for(let a=0;a<3;a++){lo[a]=clamp(Math.floor(D[0][a]*H/LL)-1,0,hi[a]);hi[a]=clamp(Math.ceil(D[1][a]*H/LL)+1,0,hi[a])}
  if(!this.lk){this.lk=new Float32Array(n*9)}const lk=this.lk;
  for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){const i=x+LX*(y+LY*z);p[0]=VO[0]+x*LL;p[1]=VO[1]+y*LL;p[2]=VO[2]+z*LL;let a=0;if(this.sG(p)<.5)a=1;else for(const o of this.off){for(const s of[-.45,.45]){for(let q=0;q<3;q++)w[q]=p[q]+o[q]*s*LL;if(this.sG(w)<-.05){a=1;break}}if(a)break}this.act[i]=a;if(!a)this.v.fill(0,i*3,i*3+3)}
  for(let i=0;i<n;i++){const X=clamp(Math.round(i%LX*LL/H),0,NX-1),Y=clamp(Math.round((i/LX|0)%LY*LL/H),0,NY-1),Z=clamp(Math.round((i/(LX*LY)|0)*LL/H),0,NZ-1);let l=this.L[X+NX*(Y+NY*Z)];if(this.pieces.length>1&&this.act[i]){p[0]=VO[0]+i%LX*LL;p[1]=VO[1]+(i/LX|0)%LY*LL;p[2]=VO[2]+(i/(LX*LY)|0)*LL;const g=this.sG(p);if(g>-.1){const d=this.grad(p,.3),k=this.ix(V.add(p,d,-(g+.35)));if(k>=0)l=this.L[k]}}this.own[i]=l;if(this.own[i]&&this.ug&&!this.free[i]){this.free[i]=1;for(let q=0;q<3;q++)this.u[i*3+q]-=this.ug[i*3+q]}}
  for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){const i=x+LX*(y+LY*z);for(let q=0;q<9;q++){const o=this.off[q],X=x+o[0],Y=y+o[1],Z=z+o[2],e=i*9+q;lk[e]=0;if(!this.act[i]||X<0||Y<0||Z<0||X>=LX||Y>=LY||Z>=LZ||!this.act[X+LX*(Y+LY*Z)])continue;
     let hole=0,bone=0,tip=false;for(let t=0;t<=10;t++){for(let c=0;c<3;c++)w[c]=VO[c]+((c==0?x:c==1?y:z)+o[c]*t*.1)*LL;const g=this.sG(w);if(t==0||t==10){if(g>0)tip=true;continue}if(g>.1)hole++;if(!bone){const k=this.ix(w);if(k>=0&&this.A[k*4]<128)bone=1}}
     if(hole&&!(tip&&hole<8))continue;lk[e]=bone?2.6:1}}
  const LK=[],ks=[];for(let i=0;i<n;i++)if(this.act[i])for(let q=0;q<9;q++){const s=lk[i*9+q];if(!s)continue;const o=this.off[q],j=i+o[0]+LX*(o[1]+LY*o[2]);if(!this.act[j]||this.own[i]!=this.own[j])continue;LK.push(i*3,j*3,q);ks.push(s)}
  this.LK=new Int32Array(LK);this.ks=new Float32Array(ks);this.dir=this.off.map(o=>V.norm(o));this.ext=[];
  for(let i=0;i<n;i++)if(!this.act[i]){const x=i%LX,y=(i/LX|0)%LY,z=i/(LX*LY)|0,q=[];for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const X=x+a,Y=y+b,Z=z+c;if(X<0||Y<0||Z<0||X>=LX||Y>=LY||Z>=LZ)continue;const j=X+LX*(Y+LY*Z);if(this.act[j])q.push(j)}if(q.length)this.ext.push([i,q])}
  this.fix=new Uint8Array(n);for(let i=0;i<n;i++)if((i/LX|0)%LY<2&&!this.own[i])this.fix[i]=1;
  const dg=new Uint8Array(n);for(let k=0;k<LK.length;k+=3){dg[LK[k]/3]=1;dg[LK[k+1]/3]=1}{const seen=new Uint8Array(n),nb=Array.from({length:n},()=>[]);for(let k=0;k<LK.length;k+=3){const a=LK[k]/3,b=LK[k+1]/3;nb[a].push(b);nb[b].push(a)}const st=[];for(let i=0;i<n;i++)if(this.fix[i]&&this.act[i]){seen[i]=1;st.push(i)}while(st.length)for(const b of nb[st.pop()])if(!seen[b]){seen[b]=1;st.push(b)}for(let i=0;i<n;i++)if(!this.own[i]&&!seen[i])dg[i]=0}
  for(let i=0;i<n;i++)if(this.act[i]&&!dg[i]){this.fix[i]=1;for(let q=0;q<3;q++){this.v[i*3+q]=0;this.u[i*3+q]=this.ug&&!this.free[i]?this.ug[i*3+q]:0}}}
 settle(){this.ug=new Float32Array(this.u.length);this.cg=1;for(let k=0;k<2600;k++){this.soft(.0009,k<2300?.985:.95)}this.ug.set(this.u);this.v.fill(0)}
 soft(dt,damp=1){const{u,v,f,LK,ks,dir}=this;f.fill(0);const KA=25000,KB=8200,CD=9;
  for(let k=0,m=0;m<ks.length;m++,k+=3){const i=LK[k],j=LK[k+1],e=dir[LK[k+2]],s=ks[m],x=u[j]-u[i],y=u[j+1]-u[i+1],z=u[j+2]-u[i+2],d=(x*e[0]+y*e[1]+z*e[2])*KA*s,kb=KB*s;
   const a=d*e[0]+kb*x+CD*(v[j]-v[i]),b=d*e[1]+kb*y+CD*(v[j+1]-v[i+1]),c=d*e[2]+kb*z+CD*(v[j+2]-v[i+2]);f[i]+=a;f[i+1]+=b;f[i+2]+=c;f[j]-=a;f[j+1]-=b;f[j+2]-=c}
  if(this.grab&&!this.grab.i)for(const[n,w]of this.grab.n)for(let a=0;a<3;a++)f[n*3+a]+=((this.grab.to[a]+this.ug[n*3+a]-u[n*3+a])*9000-v[n*3+a]*60)*w;
  const q=(1-1.7*dt)*damp;let mx=0;const ug=this.ug;const P=this.pieces.length>1;for(let n=0,i=0;n<this.act.length;n++,i+=3){if(!this.act[n]||this.fix[n])continue;if(!this.own[n])f[i+1]-=981;for(let a=0;a<3;a++){v[i+a]=clamp((v[i+a]+f[i+a]*dt)*q,-900,900);const g=this.free[n]?0:ug[i+a];u[i+a]=clamp(u[i+a]+v[i+a]*dt,g-9,g+9);const s=Math.abs(v[i+a]);if(s>mx)mx=s}}
  if(P)for(let p=1;p<this.pieces.length;p++){const s=[0,0,0],w=[0,0,0];let c=0;for(let n=0;n<this.act.length;n++)if(this.act[n]&&this.own[n]==p){c++;for(let a=0;a<3;a++){s[a]+=u[n*3+a];w[a]+=v[n*3+a]}}if(c)for(let n=0;n<this.act.length;n++)if(this.act[n]&&this.own[n]==p)for(let a=0;a<3;a++){u[n*3+a]=(u[n*3+a]-s[a]/c)*(1-6*dt);v[n*3+a]-=w[a]/c}}
  this.motion=mx}
 kick(p,i,fn,r){const k=Math.ceil(r/LL),c=[0,1,2].map(a=>Math.round((p[a]-VO[a])/LL));for(let z=c[2]-k;z<=c[2]+k;z++)for(let y=c[1]-k;y<=c[1]+k;y++)for(let x=c[0]-k;x<=c[0]+k;x++){if(x<0||y<0||z<0||x>=LX||y>=LY||z>=LZ)continue;const n=x+LX*(y+LY*z);if(!this.act[n]||this.own[n]!=i||this.fix[n])continue;
   const d=[VO[0]+x*LL-p[0],VO[1]+y*LL-p[1],VO[2]+z*LL-p[2]],l=V.len(d);if(l>r)continue;const w=fn(d,l);this.v[n*3]+=w[0];this.v[n*3+1]+=w[1];this.v[n*3+2]+=w[2]}}
 // --- finding pieces that have been cut free -----------------------------------
 *split(){this.relabel=false;const{G,A,L}=this,row=this.row=this.row||new Int32Array(NY*NZ+1);let rs=this.rs=this.rs||new Int32Array(900000),par=this.par=this.par||new Int32Array(300000),nr=0;const find=a=>{while(par[a]!=a){par[a]=par[par[a]];a=par[a]}return a};
  const sol=i=>G[i]<-.02||(A[i*4]<124&&G[i]<.9);
  for(let z=0,r=0;z<NZ;z++)for(let y=0;y<NY;y++,r++){row[r]=nr;const i=NX*(y+NY*z);let x=0;while(x<NX){let g=G[i+x];if(!(g<-.02||(g<.9&&A[(i+x)*4]<124))){x+=g>1?Math.max(1,(g/H|0)-1):1;continue}const l=L[i+x],s=x;while(x<NX&&L[i+x]==l&&((g=G[i+x])<-.02||(g<.9&&A[(i+x)*4]<124)))x++;par[nr]=nr;rs[nr*3]=s;rs[nr*3+1]=x;rs[nr*3+2]=l;nr++}
    const me=row[r],end=nr;for(const q of[y?r-1:-1,z?r-NY:-1]){if(q<0)continue;let b=row[q],be=q==r-1?me:row[q+1];for(let a=me;a<end;a++){while(b<be&&rs[b*3+1]<=rs[a*3])b++;for(let c=b;c<be&&rs[c*3]<rs[a*3+1];c++)if(rs[c*3+2]==rs[a*3+2]){const u=find(a),w=find(c);if(u!=w)par[u]=w}}}}
  row[NY*NZ]=nr;yield;const comp=new Map();
  for(let z=0,r=0;z<NZ;z++)for(let y=0;y<NY;y++,r++)for(let a=row[r];a<row[r+1];a++){const k=find(a);let c=comp.get(k);if(!c)comp.set(k,c={k,n:0,l:rs[a*3+2],lo:[1e3,1e3,1e3],hi:[0,0,0],s:[0,0,0],foot:false});const s=rs[a*3],e=rs[a*3+1],n=e-s;c.n+=n;c.s[0]+=(s+e-1)/2*n;c.s[1]+=y*n;c.s[2]+=z*n;if(y<11)c.foot=true;
    c.lo[0]=Math.min(c.lo[0],s);c.hi[0]=Math.max(c.hi[0],e);c.lo[1]=Math.min(c.lo[1],y);c.hi[1]=Math.max(c.hi[1],y+1);c.lo[2]=Math.min(c.lo[2],z);c.hi[2]=Math.max(c.hi[2],z+1)}
  yield;const cs=[...comp.values()].sort((a,b)=>b.n-a.n),seen={},cm=(c,k)=>c[k].map((v,i)=>VO[i]+v*H),fresh=[],drop=new Set();
  for(const c of cs){if(c.l==0?c.foot&&!seen[0]:!seen[c.l]){seen[c.l]=c;c.to=c.l;continue}
   if(c.n>1500&&this.pieces.length+fresh.length<4){c.to=this.pieces.length+fresh.length;fresh.push(c)}else{drop.add(c.k);c.to=c.l}}
  if(!fresh.length&&!drop.size){for(const l in seen)Object.assign(this.pieces[l],{lo:cm(seen[l],'lo'),hi:cm(seen[l],'hi')});yield;this.net();return 0}
  for(const c of cs)if(drop.has(c.k)&&c.n>3){const p=c.s.map((v,i)=>VO[i]+(v/c.n+.5)*H),r=clamp(Math.cbrt(c.n)*H*.55,.12,1.6);this.spawn(this.toWorld(c.l,p),[gauss()*50,rnd(20,90),gauss()*50],r,1)}
  let front=[];const mk=this.mark,all=[];let b0,b1;
  if(fresh.length){ // surface voxels near the cut, from which labels flow into the air gap
   b0=[0,1,2].map(q=>Math.max(1,Math.min(...fresh.map(c=>c.lo[q]))-8));b1=[0,1,2].map(q=>Math.min([NX,NY,NZ][q]-1,Math.max(...fresh.map(c=>c.hi[q]))+8));for(let z=b0[2];z<b1[2];z++)for(let y=b0[1];y<b1[1];y++){const r=y+NY*z;for(let a=row[r];a<row[r+1];a++){if(drop.has(find(a)))continue;const i=NX*(y+NY*z);for(let x=Math.max(b0[0],rs[a*3]);x<Math.min(b1[0],rs[a*3+1]);x++){const j=i+x;if(G[j]>-.45&&(G[j-1]>=-.02||G[j+1]>=-.02||G[j-NX]>=-.02||G[j+NX]>=-.02||G[j-XY]>=-.02||G[j+XY]>=-.02))front.push(j)}}}
  }
  yield;
  const news=new Set(fresh.map(c=>c.k));
  for(let z=0,r=0;z<NZ;z++)for(let y=0;y<NY;y++,r++)for(let a=row[r];a<row[r+1];a++){const k=find(a),s=rs[a*3],e=rs[a*3+1],i=NX*(y+NY*z);if(drop.has(k)){for(let x=s-1;x<=e;x++){const j=i+x;G[j]=Math.max(G[j],.16);A[j*4]=Math.max(A[j*4],146)}continue}
    const to=comp.get(k).to;if(news.has(k))for(let x=s;x<e;x++)L[i+x]=to}
  if(fresh.length){
   for(let it=0;it<2;it++){const nx=[];for(const j of front){const l=L[j];for(const o of[1,-1,NX,-NX,XY,-XY]){const k=j+o;if(k<0||k>=N3||mk[k]||sol(k))continue;mk[k]=1;all.push(k);L[k]=l;nx.push(k)}}front=nx}for(const k of all)mk[k]=0;this.touch('L',b0,b1)}
  for(const c of cs)if(drop.has(c.k)){const lo=c.lo.map(v=>v-1),hi=c.hi.map(v=>v+1);this.touch('G',lo,hi);this.touch('A',lo,hi)}
  for(const l in seen)Object.assign(this.pieces[l],{lo:cm(seen[l],'lo'),hi:cm(seen[l],'hi')});
  for(const c of fresh)this.freed=true;for(const c of fresh){const p=c.s.map((v,i)=>VO[i]+(v/c.n+.5)*H),lo=cm(c,'lo'),hi=cm(c,'hi'),m=c.n*H**3*1.05,d=V.sub(hi,lo),I=[d[1]*d[1]+d[2]*d[2],d[0]*d[0]+d[2]*d[2],d[0]*d[0]+d[1]*d[1]].map(v=>v*m/14),par=this.pieces[c.l];
   const P={lo,hi,c:p,m,I,x:this.toWorld(c.l,p),q:c.l?[...par.q]:this.poseQ(p[1]),v:c.l?[...par.v]:[0,0,0],w:c.l?[...par.w]:[0,0,0],pts:[],still:0};this.pieces.push(P);this.rotm(P)}
  if(!seen[0]&&this.pieces.length)this.pieces[0].lo=this.pieces[0].hi=[0,-90,0];
  for(let p=1;p<this.pieces.length;p++)this.hull(p);yield;this.net();if(fresh.length&&this.cutDir)for(const c of fresh){const P=this.pieces[c.to];P.v=V.add(P.v,this.cutDir,30);}
  return fresh.length}
 hull(p){const P=this.pieces[p],pt=[];let n=0;const a=P.lo.map((v,i)=>Math.round((v-VO[i])/H)),b=P.hi.map((v,i)=>Math.round((v-VO[i])/H));for(let z=a[2];z<b[2];z+=2)for(let y=a[1];y<b[1];y+=2)for(let x=a[0];x<b[0];x+=2){const i=x+NX*(y+NY*z);if(this.L[i]!=p||Math.abs(this.G[i])>.24)continue;n++;const q=[VO[0]+(x+.5)*H,VO[1]+(y+.5)*H,VO[2]+(z+.5)*H];if(pt.length<150)pt.push(q);else{const k=rnd(n)|0;if(k<150)pt[k]=q}}P.pts=pt}
 rotm(P){const[x,y,z,w]=P.q;P.R=[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]}
 rigid(dt){for(let i=1;i<this.pieces.length;i++){const P=this.pieces[i];if(P.pts.length<6){P.still=1;continue}P.v[1]-=981*dt;if(this.grab&&this.grab.i==i){const w=this.toWorld(i,this.grab.p),r=V.sub(w,P.x),F=V.add(V.mul(V.sub(this.grab.w,w),130),V.add(P.v,V.cross(P.w,r)),-14);P.v=V.add(P.v,F,dt);P.w=V.add(P.w,V.cross(r,F),dt/220)}
   P.v=V.mul(P.v,1-.15*dt);P.w=V.mul(P.w,1-.8*dt);P.x=V.add(P.x,P.v,dt);const[a,b,c]=P.w,[x,y,z,w]=P.q,h=dt/2;P.q=[x+h*(a*w+b*z-c*y),y+h*(b*w+c*x-a*z),z+h*(c*w+a*y-b*x),w-h*(a*x+b*y+c*z)];const l=Math.hypot(...P.q);P.q=P.q.map(v=>v/l);this.rotm(P);
   let push=[0,0,0],np=0,deep=0;const iv=1/P.m,hit=[];for(const s of P.pts){const w=this.toWorld(i,s);let n=null,d=0,mu=.45;if(w[1]<0){n=[0,1,0];d=-w[1];if(d>deep)deep=d}else if(w[1]<3.1&&Math.abs(w[0])<17.8&&Math.abs(w[2])<11.8){const e=[17.8-Math.abs(w[0]),3.1-w[1],11.8-Math.abs(w[2])],k=e[1]<=e[0]&&e[1]<=e[2]?1:e[0]<e[2]?0:2;n=[0,0,0];n[k]=k==1?1:Math.sign(w[k]);d=e[k]}
     else{const q=this.ix(w);if(q>=0&&this.L[q]==0){const g=this.sG(w);if(g<-.03){n=this.grad(w,.35);d=Math.min(-g,.8);mu=.10}}
      if(!n)for(let o=1;o<this.pieces.length;o++){if(o==i||V.len(V.sub(this.pieces[o].x,w))>32)continue;const l=this.toLocal(o,w),k=this.ix(l);if(k>=0&&this.L[k]==o){const g=this.sG(l);if(g<-.03){n=this.dirWorld(o,this.grad(l,.35));d=Math.min(-g,.6);mu=.3;break}}}}
     if(n)hit.push([w,n,d,mu])}
   if(hit.length){const k=1/Math.min(hit.length,6);for(const[w,n,d,mu]of hit){const r=V.sub(w,P.x),vr=V.add(P.v,V.cross(P.w,r)),vn=V.dot(vr,n);push=V.add(push,n,d);np++;if(vn<0){const Il=this.dirLocal(i,V.cross(r,n)),Iw=this.dirWorld(i,[Il[0]/P.I[0],Il[1]/P.I[1],Il[2]/P.I[2]]),K=iv+V.dot(V.cross(Iw,r),n),bias=vn<-60?1.18:1,J=-vn*bias/K*Math.max(k,.3);
       const T=V.sub(vr,V.mul(n,vn)),tl=V.len(T),ft=tl>1e-3?Math.min(mu*J,tl/K*.3)/tl:0,F=V.sub(V.mul(n,J),V.mul(T,ft));P.v=V.add(P.v,F,iv);const tq=this.dirLocal(i,V.cross(r,F)),dw=this.dirWorld(i,[tq[0]/P.I[0],tq[1]/P.I[1],tq[2]/P.I[2]]);P.w=V.add(P.w,dw);if(vn<-120){this.ev.push(['thud',Math.min(1,-vn/500)]);this.kick(s0(this,i,w),i,()=>V.mul(this.dirLocal(i,n),-vn*.25),9);if(rnd()<.3)this.splat(w,rnd(.4,1.1),.5)}}}
    P.x=V.add(P.x,push,.35/np);if(deep>.3)P.x[1]+=Math.max(0,deep-.25-push[1]*.35/np)}
   if(V.len(P.v)+V.len(P.w)*6<5&&hit.length>2){P.v=V.mul(P.v,.9);P.w=V.mul(P.w,.86);P.still+=dt}else P.still=0}}
 // --- fluid ------------------------------------------------------------------
 spawn(p,v,r,k,life=0){let i=this.pn;if(i>=this.pm)i=rnd(this.pm)|0;else this.pn++;const j=i*4;this.pp[j]=p[0];this.pp[j+1]=p[1];this.pp[j+2]=p[2];this.pp[j+3]=r;this.pv[j]=v[0];this.pv[j+1]=v[1];this.pv[j+2]=v[2];this.pv[j+3]=k;this.age[i]=life}
 spray(p,d,n,v0,v1,sp,rm=.22){if(this.dry)return;const B=this.more();n=n*Math.sqrt(B)|0;for(let i=0;i<n;i++){const u=Math.random();this.spawn(V.add(p,[gauss()*.3,gauss()*.3,gauss()*.3]),V.mul(jit(d,sp),v0+(v1-v0)*Math.random()**2),.035+rm*u*u,0)}this.vol=Math.max(0,this.vol-n*.012);this.lost+=n*.012*this.more()}
 // --- blood loss, in mL per second at normal pressure. Flow through a hole grows with the vessel's cross-section, and no wound
 // can lose more than the heart pumps: about 5 L a minute at rest, 8 at its hardest
 vessel(p,r){let m=0;const h=r+.35,e=h/Math.max(2,Math.ceil(h/.7))-1e-6;for(let z=-h;z<=h;z+=e)for(let y=-h;y<=h;y+=e)for(let x=-h;x<=h;x+=e){if(x*x+y*y+z*z>h*h*1.05)continue;const i=this.ix([p[0]+x,p[1]+y,p[2]+z]);if(i>=0)m=Math.max(m,(128-this.A0[i*4+2])*(1.2/127))}return m}
 leak(f,k){if(!this.dry&&f>.05)this.leaks.push({f,k})}
 drain(dt){if(this.dry||!this.leaks.length)return;let s=0;for(const l of this.leaks){l.f*=Math.exp(-dt/l.k);s+=l.f}const p=Math.max(this.pressure()/100,.03),F=this.fast;this.flow=Math.min(s*(F?4:1),133*(F?1.6:1))*p;const o=Math.min(this.vol,this.flow*dt);this.vol-=o;this.lost+=o*.6*this.more()}
 // how much more blood than real to show, and the share that leaves the body (the rest pools inside)
 more(){const g=this.gore||2.5;return g<2?1:g<4?2:4}
 static hole(r){return 150*r*r} static clot(r){return r>.3?1500:r>.18?420:150}
 pressure(){return this.alive===0?100*Math.pow(Math.max(0,this.vol/5000),1.6):this.vit.P/.93}
 beat(){const f=this.alive===0?(this.t*1.2)%1:this.vit.ph%1;if(this.alive!==0&&this.vit.rh=='vf')return .12+.16*noise(this.t*11,3,8);return f<.12?f/.12:Math.exp(-(f-.12)*2.6)}
 pos(q){return[VO[0]+(q%NX+.5)*H,VO[1]+((q/NX|0)%NY+.5)*H,VO[2]+((q/XY|0)+.5)*H]}
 // how much a blow at p (rest space) with reach r shakes the brain
 shake(p,r,k){let d=99;for(const q of this.vs.brain)d=Math.min(d,V.len(V.sub(this.pos(q),p)));if(d<r)this.vit.trauma=Math.min(1.6,this.vit.trauma+k*(1-d/r));this.vit.flinch=Math.min(1,this.vit.flinch+.5)}
 // the spinal cord runs in the canal, the gap in the scan just behind the vertebral bodies
 findCord(){const pts=[];for(let y=3;y<49;y+=.45){const v=[];for(let z=-10;z<2;z+=.225){let s=0;for(const x of[-.45,0,.45]){const i=this.ix([x,y,z]);s+=i<0?-1.2:(128-this.A0[i*4])*(1.2/127)}v.push(s/3)}
   // the vertebral body is the front-most thick run of bone; the canal is the gap behind it
   let k=v.length-1,at=-1;while(k>0){if(v[k]<=-.25){k--;continue}let e=k;while(k>0&&v[k]>-.25)k--;if(e-k>=5){at=k;break}}if(at<2)continue;let g=at,n=0;while(g>0&&v[g]<=-.25&&n<9){g--;n++}if(n>=2)pts.push([y,-10+.225*(at-Math.min(n,7)/2)])}
  this.cord=[];for(let y=3;y<49;y+=.45){const w=pts.filter(p=>Math.abs(p[0]-y)<2.6).map(p=>p[1]).sort((a,b)=>a-b);if(w.length>2)this.cord.push([0,y,w[w.length>>1]])}}
 cordAt(p,r){let y=0;for(const c of this.cord)if(V.len(V.sub(c,p))<r)y=Math.max(y,c[1]);return y}
 lungAt(p){const q=this.ix(p);return q>=0&&this.S0[(((q%NX)>>1)+SX*(((q/NX|0)%NY>>1)+SY*((q/XY|0)>>1)))*4+2]>128}
 nearHeart(p,r){for(const q of this.vs.heart)if(V.len(V.sub(this.pos(q),p))<r)return true;return false}
 // the heart itself is hit: a = share of its pumping lost, p = where, out = wounds it now empties through
 heartHit(a,p,i,outs){const v=this.vit;if(this.alive===0||v.dead)return;v.hh+=a;v.hp=v.hp||[...p];v.flinch=1;this.leak(v.hk=='knife'?35:100,1500);if(this.dry)return;const f=(v.nh=(v.nh||0)+1)>1?.12:1,kn=v.hk=='knife';for(const o of outs||[]){if(!o)continue;const n=o.n;this.wound(i,o.p,n,(kn?14:30)*f,900,!kn);this.spray(this.toWorld(i,V.add(o.p,n,.4)),this.dirWorld(i,n),16*f|0,60,320,.3,.12)}}
 state(){const v=this.vit;return v.dead?'Dead':v.con<.22?'Unconscious':v.con<.78?'Fading':'Alive'}
 vitals(dt){const v=this.vit,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
  for(const k of['brain','heart','lung']){let n=0;for(const q of this.vs[k])if(this.G[q]>-.02||(k!='lung'&&this.A[q*4+1]>=128))n++;v[k]=n/Math.max(1,this.vs[k].length)+(k=='brain'?v.hb:k=='heart'?v.hh:0)}
  const maj=a=>{const c=[0,0,0,0];for(const q of a)c[this.L[q]]++;return c.indexOf(Math.max(...c))};v.severed=maj(this.vs.brain)!=maj(this.vs.heart);
  // a hole in the chest lets air in around the lung and it collapses, one side at a time
  const F=this.fast?5:1,n=[0,0],m=[0,0];for(const q of this.vs.lung){const s=q%NX>NX/2?1:0;m[s]++;if(this.G[q]>-.02)n[s]++}v.hole??=[0,0];v.col??=[0,0];v.o2??=1;v.cord??=0;for(const s of[0,1]){if(n[s]>2)v.hole[s]=1;if(v.hole[s])v.col[s]+=(1-v.col[s])*(1-Math.exp(-dt*F/50))}
  if(((v.ck=(v.ck||0)+1)&7)==0){const top=maj(this.vs.brain);for(const c of this.cord){let cut=0;for(const x of[-.3,.1]){const i=this.ix([x,c[1],c[2]]);if(i>=0&&(this.G[i]>0||this.L[i]!=top))cut++}if(cut>1)v.cord=Math.max(v.cord,c[1])}}
  const air=Math.max(v.lung,.5*(Math.max(n[0]/m[0],v.col[0]*.85)+Math.max(n[1]/m[1],v.col[1]*.85))),apnea=v.cord>41.5||v.severed||v.brain>.10,ex=(1-ss(.45,.92,air))*(apnea?0:1);v.air=air;v.apnea=apnea;
  v.o2+=(ex-v.o2)*(1-Math.exp(-dt*F/(ex<v.o2?95:12)));
  const shock=v.cord>27?.62:1; // no nerve signal to the vessels below: they relax, pressure drops and the pulse stays slow
  const loss=1-this.vol/5000,vf=1-ss(.14,.56,loss),hf=(1-clamp(v.heart*3.6,0,1))*(v.stun>0?.45:1),off=v.still;if(v.severed&&!v.sv){v.sv=1;this.leak(70,1500);let n=0;for(const w of this.wounds)if(w.p[1]>20&&n++<3)w.b=Math.max(w.b||0,24),w.art=1,w.k=1500}
  if(v.dead&&!v.still){v.dt=(v.dt||0)+dt;if(!(v.severed||v.brain>.10)||v.heart>.03||v.dt>(this.fast?15:150)||loss>.52||v.o2<.08){v.still=true;this.ev.push(['flat'])}}
  const goal=off?0:93*vf*hf*shock*ss(.04,.16,v.o2);v.P+=(goal-v.P)*(1-Math.exp(-dt/(goal<v.P?(v.heart>.03?1.3:2.2):4)));
  const hr=off||v.rh=='vf'?0:v.dead?Math.max(24,64-(v.dt||0)*(this.fast?2.4:.26)):v.rh=='vt'?188:v.con<.05?34+40*vf:(shock<1?54:72)+(shock<1?20:74)*ss(.06,.34,loss)+(shock<1?0:26)*v.flinch+(shock<1?0:30)*ss(.15,.5,air)-30*ss(.40,.56,loss);v.hr+=(hr-v.hr)*(1-Math.exp(-dt/(off||v.rh!='sinus'?.5:1.6)));if(off&&v.hr<3)v.hr=0;v.ph+=v.hr/60*dt;
  v.trauma=Math.max(0,v.trauma-dt*.085);v.stun=Math.max(0,v.stun-dt);
  v.rh=v.still?'flat':v.heart>.22?'vf':v.heart>.03||v.stun>0?'vt':'sinus';
  if(v.hp&&!this.dry&&v.bleed<46&&this.vol>1200){v.bt=(v.bt||0)+dt;while(v.bt>.12){v.bt-=.12;v.bleed++;const s=1+v.bleed*.10;this.stain([v.hp[0]+gauss()*s,v.hp[1]-v.bleed*.07+gauss()*s*.8,v.hp[2]+gauss()*s*.7],rnd(1.1,2.3),0,.62,.6)}}v.flinch*=Math.exp(-dt*.9);
  const ox=ss(.28,.62,v.o2),want=v.severed||v.brain>.10?0:clamp((v.P-34)/(shock<1?20:36),0,1)*ox*(1-clamp(v.brain*7,0,1))*(v.trauma>.3?0:1);
  v.con+=clamp(want-v.con,-dt*(v.severed||v.brain>.10||v.trauma>.3?5:.088),dt*.10);v.con=clamp(v.con,0,1);
  const gone=v.severed||v.brain>.10;v.anoxia=gone||v.P<30||v.o2<.12?v.anoxia+dt:Math.max(0,v.anoxia-dt*.5);
  if(!v.dead&&v.anoxia>(gone?2.2:this.fast?20:240)){v.dead=true;v.cause=v.severed?'head severed':v.brain>.10?'brain destroyed':v.heart>.03?v.hk=='shot'?'shot through the heart':v.hk=='knife'?'stabbed in the heart':'heart destroyed':v.cord>41.5?'stopped breathing':v.o2<.2?'lungs collapsed':'blood loss'}
  const rate=v.dead||apnea?0:v.con<.22?8:v.con<.78?27:15+17*ss(.12,.5,air)+8*ss(.1,.3,loss);v.rate=rate;v.br+=rate/60*dt;v.amp=(v.amp??1)+((v.dead||apnea?0:v.con<.22?.55:v.con<.78?.75:1)-(v.amp??1))*(1-Math.exp(-dt*1.2));
  v.droop+=((v.con<.22||v.dead?1:v.con<.78?.28*(1-v.con)/.5:0)-v.droop)*(1-Math.exp(-dt*(v.con<.22?1.7:.8)));v.sway+=dt*(v.dead?0:1)}
 // breathing, pulse and head carriage, laid over the elastic motion of the torso
 body(){const U=this.U,v=this.vit;let mx=0;const on=this.alive!==0,b=on?(.5-.5*Math.cos(v.br*2*PI))*(v.amp??1):0,h=on?this.beat()*.05*clamp(v.P/93,0,1):0,al=on?clamp(v.con*1.3,0,1):0,_=0;
  for(let i=0,n=this.act.length;i<n;i++){const j=i*4;if(!this.own[i]&&!this.free[i]){const x=VO[0]+i%LX*LL,y=VO[1]+(i/LX|0)%LY*LL,z=VO[2]+(i/(LX*LY)|0)*LL;let c=clamp((y-12)/12,0,1)*clamp((48-y)/8,0,1);if(c>0){U[j]+=x*.017*b*c;U[j+1]+=.22*b*c*clamp((y-28)/14,0,1);U[j+2]+=(z>0?z*.048:z*.012)*b*c;const q=Math.exp(-((x-3)**2+(y-34)**2+(z-3)**2)/42)*h*6;U[j]+=(x-3)*.05*q;U[j+2]+=(z-1)*.05*q}
    this.bear(i,x,y,z,j)}
   mx=Math.max(mx,Math.abs(U[j]),Math.abs(U[j+1]),Math.abs(U[j+2]))}this.mxU=mx}
 splat(p,r,a){this.blobs.push(p[0],p[2],r,a)}
 fluid(dt){const{pp,pv,age}=this;for(let i=0;i<this.pn;i++){const j=i*4,k=pv[j+3],r=pp[j+3];let dead=false;
   if(k>2.5){age[i]-=dt;if(age[i]<=0)dead=true;const g=k>4.5?-20:-160;pv[j+1]-=g*dt;for(let a=0;a<3;a++){pv[j+a]*=1-3*dt;pp[j+a]+=pv[j+a]*dt}pp[j+3]*=1+(k>4.5?2.4:-1.5)*dt}
   else{const dr=1-Math.min(.9,(k<.5?.035/r:.02/r)*dt*(1+Math.hypot(pv[j],pv[j+1],pv[j+2])*.004));if(age[i]>=0){pv[j+1]-=981*dt;for(let a=0;a<3;a++){pv[j+a]*=dr;pp[j+a]+=pv[j+a]*dt}
     const x=pp[j],y=pp[j+1],z=pp[j+2];
     if(y<r*.6||(y<3.1+r*.5&&Math.abs(x)<17.7&&Math.abs(z)<11.7)){if(k<.5){const s=Math.hypot(pv[j],pv[j+2]);this.splat([x,0,z],clamp(r*(2.3+Math.abs(pv[j+1])*.0035)*(.86+.14*(this.gore||2.5)),.22,3.6),clamp(.34+r*1.6,0,.9));if(s>90&&y<1.5)for(let q=0;q<2;q++)this.splat([x+pv[j]/s*rnd(.5,2.6),0,z+pv[j+2]/s*rnd(.5,2.6)],clamp(r*1.5,.18,.8),.5);dead=true}
      else{pv[j+1]=Math.abs(pv[j+1])*.28;pv[j]*=.7;pv[j+2]*=.7;pp[j+1]=(y<2?0:3.1)+r*.6;if(Math.abs(pv[j+1])<14){age[i]=-1;if(!this.dry&&k<1.5&&y<2)this.splat([x,0,z],r*1.3,.35)}}}
     else if(x>-28&&x<28&&y<70&&z>-22&&z<23&&k<.5){const p=this.rest([x,y,z]);const g=this.sG(p),q=this.ix(p);if(g<0&&q>=0&&!this.L[q]){const n=this.grad(p),vn=pv[j]*n[0]+pv[j+1]*n[1]+pv[j+2]*n[2];if(vn<0){this.stain(p,Math.max(.5,r*3.2),0,.62,.3);if(r>.13&&this.riv.length<18+18*(this.gore||2.5)&&rnd()<.35)this.riv.push({p:V.add(p,n,-g),a:r*22,s:rnd(3,8),w:rnd(9)});dead=true}}}
     if(x*x+z*z>240*240)dead=true}}
   if(dead){const e=--this.pn;if(e!=i){for(let a=0;a<4;a++){pp[j+a]=pp[e*4+a];pv[j+a]=pv[e*4+a]}age[i]=age[e];i--}}}
  for(let i=this.riv.length-1;i>=0;i--){const r=this.riv[i],n=this.grad(r.p),g=n[1];let d=[n[0]*g,-1+g*g,n[2]*g];const l=V.len(d);if(l<.35){r.o=r.o||V.norm([gauss(),0,gauss()+.35]);const q=V.dot(r.o,n);d=V.add(d,V.sub(r.o,V.mul(n,q)),.4)}const wob=(noise(r.p[1]*.33,r.w,1)-.5)*1.5+(noise(r.p[1]*1.3,r.w,7)-.5)*.5,sd=V.cross(n,d);d=V.norm(V.add(d,sd,wob));const st=r.s*Math.min(1,l+.35)*dt;r.p=V.add(r.p,d,st);const e=this.sG(r.p);r.p=V.add(r.p,n,-clamp(e,-.5,.5));r.a-=st*.5+dt*.12;r.k=(r.k||0)+st;if(r.k>.14){r.k=0;this.stain(r.p,r.r=r.r||rnd(.36,.56),0,.86,.12)}
   if(r.p[1]<3.5){if(rnd()<.5)this.ev.push(['drip']);const o=[n[0],0,n[2]],q=[r.p[0]+o[0]*.8,0,r.p[2]+o[2]*.8];this.splat(q,rnd(1.,2.2),.45);const ex=Math.abs(n[2])>.5?(12.6-Math.abs(r.p[2]))/Math.max(.3,Math.abs(n[2])):(18.6-Math.abs(r.p[0]))/Math.max(.3,Math.abs(n[0]));for(let e=.8;e<ex;e+=1.1)this.splat(V.add(r.p,o,e),rnd(.6,1.2),.34);for(let e=0;e<3;e++)this.splat(V.add(V.add(r.p,o,ex+rnd(.4,2.6)),[gauss()*1.4,0,0]),rnd(1.,2.8),.42);r.a=0}
   if(r.a<=0||Math.abs(e)>1.5){if(r.own)r.own.st--;if(Math.abs(e)>1.5&&!this.dry)this.spawn(this.toWorld(0,r.p),[0,-6,0],rnd(.12,.2),0);this.riv.splice(i,1)}}
  const G=this.more(),Pf=Math.max(this.pressure()/100,.02),beat=this.beat(),live=this.alive===0||!this.vit.still;
  for(let i=this.wounds.length-1;i>=0;i--){const w=this.wounds[i];if(!this.pieces[w.i])w.i=0;if(this.dry||this.vol<=0){this.wounds.length=0;break}w.b*=Math.exp(-dt/(live?w.k:6));const at=this.ix(w.p);if(at>=0)w.i=this.L[at]||w.i;
   const f=w.b*Pf*G;if(w.b<.12){this.wounds.splice(i,1);continue}
   if(w.art&&!w.cov&&f>1.2){w.acc=(w.acc||0)+dt*Math.min(90,14+f*2.6)*(w.i?.4:Math.max(0,beat*1.7-.25));while(w.acc>1){w.acc--;const p=this.toWorld(w.i,w.p),n=this.dirWorld(w.i,w.n),v=(45+175*Math.min(1,w.b/34))*(.35+.75*beat)*Math.sqrt(Pf);this.spawn(V.add(p,n,.3),V.add(V.mul(jit(V.norm(V.add(n,[0,.12,0])),.10),v*rnd(.8,1.1)),[0,0,0]),rnd(.07,.17),0)}}
   else if(f>5){w.acc=(w.acc||0)+dt*Math.min(9,f*.35);while(w.acc>1){w.acc--;const p=this.toWorld(w.i,w.p),n=this.dirWorld(w.i,w.n);this.spawn(V.add(p,n,.4),V.mul(jit(n,.3),rnd(4,16)),rnd(.10,.2),0)}}
   // streams down the skin
   w.wait=(w.wait||0)-dt;w.st=w.st||0;const most=f<.25?0:Math.min(5,1+f/7|0);if(!w.i&&w.wait<0&&w.st<most&&this.riv.length<44){w.wait=f>4?rnd(.12,.35):rnd(.5,1.4);w.st++;w.sd=w.sd??rnd(90);this.riv.push({own:w,p:V.add(w.p,[gauss()*(.12+.05*Math.min(8,f)),-.25,gauss()*.15]),a:9+f*9,s:clamp(3.2+f*.8,3,15)*rnd(.85,1.15),w:w.sd+w.st*.7,r:clamp(.27+.045*Math.sqrt(f)*rnd(.8,1.4),.26,.62)})}}}
 spread(){while(this.lost-this.pool>3){this.pool+=3;const s=1.5+1.02*Math.sqrt(this.pool),a=rnd(2*PI),q=[Math.cos(a),Math.abs(Math.sin(a))],e=Math.min(4.6,1.6+s*.16),r=Math.max(0,s*(.80+.45*noise(q[0]*1.6+7,q[1]*1.6,2+(this.vt||0)))-e*.55)*(Math.random()<.65?rnd(.72,1):Math.sqrt(Math.random())),x=(this.lx||0)*.8+Math.cos(a)*r*1.2,z=14.5+Math.abs(Math.sin(a))*r*1.25;this.splat([x,0,z],e*rnd(.85,1.15),.5);if(rnd()<.3)this.splat([(this.lx||0)*.8+gauss()*s*.4,0,13+rnd(1)],rnd(1.2,2.2),.4)}}
 wound(i,p,n,b,k,art){if(!this.dry&&this.wounds.length<34){const w={i,p,n,b,k,art};this.wounds.push(w);return w}}
 // --- projectiles ---------------------------------------------------------------
 fire(kind,hit,dirW){const b=AMMO[kind],a={...b,wq:Math.pow(b.n||1,-.85),v:b.v*(1+gauss()*.018),cd:b.cd*(1+gauss()*.09),yaw:b.yaw&&b.yaw*(b.vr=Math.max(.5,1+gauss()*.25)),vr:b.vr},n=a.n||1,res=[];this.stopped=this.pierced=null;for(let s=0;s<n;s++){const d=n>1?jit(dirW,a.sp||.045):jit(dirW,.004);let h=hit;if(n>1){h=this.ray(V.add(hit.w,dirW,-70),d,150);if(!h)continue}const a2=this.vk||this.hk?this.meet(kind,a,h,V.norm(this.dirLocal(h.i,d)),d):a;if(!a2)continue;const sh=this.track(a2,h,d,s);if(sh&&(this.vk||this.hk))this.leave(sh,kind);res.push(sh)}
  const m=res.filter(Boolean);{let J=0;for(const s of m)J+=s.a.m*(s.a.v-s.v1*(s.exit?1:0));if(J){this.shove(hit.p,dirW,J);this.wince(hit.p,.35+Math.min(.6,J*.05))}}this.hurt(m.length?.7:0);if(!m.length&&this.stopped){this.last={name:a.name,v0:Math.round(a.v),E:.5*a.m*a.v*a.v*n,m,n,arm:this.stopped,t0:this.t};this.ev.push(['shot',kind]);return}if(!m.length)return;const E=m.reduce((x,r)=>x+r.E0,0);this.last={name:a.name,v0:Math.round(a.v),E,m,n,arm:this.stopped,pierced:this.pierced};this.ev.push(['shot',kind]);return m[0]}
 // how far side-on a tumbling bullet is after a given distance: one or two turns, then on base first
 lobe(a,x){x/=a.vr||1;let y=0,e=0;for(const[c,w,h]of a.lobes){y=Math.max(y,h*Math.exp(-(((x-c)/(x<c?w:w*1.15))**2)));e=c}return clamp(Math.max(y,x>e?a.flip:0),0,1)}
 track(a,hit,dW,s){const i=hit.i;let d=V.norm(this.dirLocal(i,dW)),p=V.add(hit.p,d,-.3),v=a.v;const ds=.4,P=[],bone0=0;let t=0,dep=0,inn=false,ex=1,yaw=0,left=0,bones=[],ent=null,exit=null,E=.5*a.m*v*v;const E0=E,Ar=PI*(a.r/100)**2;let n0=null,gap=0,hitB=0,dep0=0;
  for(let k=0;k<420;k++){const g=this.sG(p),q=this.ix(p),mine=q>=0&&this.L[q]==i,B=mine&&this.A[q*4]<128,G=mine&&g<0;let F=0;
   if(G||B){gap=0;if(!ent){ent=p;n0=V.norm(V.sub(this.grad(p,1.1),V.mul(d,.6)))}dep+=ds;ex=Math.min(a.ex,ex+(a.ex-1)*ds/2.2+(B?.1:0));if(B&&a.yaw&&!hitB){hitB=1;dep0=Math.min(4,Math.max(0,a.yaw-dep))}if(a.yaw){const y=(dep-a.yaw+dep0)/(a.yl||5);yaw=a.lobes?this.lobe(a,dep+dep0):a.flip?(y<1?clamp(y,0,1):Math.max(a.flip,1-(y-1)/2.4)):Math.max(yaw,clamp(y,0,1))}const lung=this.S0[(((q%NX)>>1)+SX*(((q/NX|0)%NY>>1)+SY*((q/XY|0)>>1)))*4+2]>128&&!B?.38:1;const A=lung*(a.yaw?Ar*(1+yaw*(a.ya||3.4)):Ar*ex*ex),cd=a.yaw?a.cd+yaw*.62:a.cd;F=B?.5*1900*(cd*1.5+.10)*A*v*v+9e7*A:.5*1040*cd*A*v*v+(a.Y||9e5)*A; // bone is denser and far stronger than gel
     if(B){d=jit(d,a.m<.005?.05:.022);if(!bones.length||P.length-bones[bones.length-1]>2)bones.push(P.length)}else d=jit(d,.003+.006*yaw)}
   else if(ent){gap+=ds;if(!exit&&gap>.7)exit=V.add(p,d,-gap)}
   const dE=F*ds/100;P.push({p,d,v,t,dE:dE/ds,B,G:G||B});E-=dE;t+=ds/100/Math.max(v,30);if(E<.5*a.m*32*32){break}v=Math.sqrt(2*E/a.m);p=V.add(p,d,ds);if(ent&&gap>14)break;if(!ent&&k>30)return null}
  if(!ent)return null;const st=P[0].p,en=P[P.length-1].p;let last=P.length-1;while(last>2&&!P[last].G)last--;const A=P[0].p,Bp=P[last].p,ch=V.sub(Bp,A),len=Math.max(V.len(ch),1),cd=V.mul(ch,1/len);
  const R=new Float32Array(64),off=new Float32Array(192),tm=new Float32Array(64);let pk=0;for(let k=0;k<64;k++){const f=k/63*last,j=Math.min(last,Math.round(f));let e=0,w=0;for(let q=-4;q<=4;q++){const b=P[j+q];if(b){e+=b.dE;w++}}const g=-this.sG(P[j].p);let r=a.k*Math.sqrt(Math.max(0,e/w));r=Math.min(r,a.cap||8.2);const edge=clamp(k/9,0,1),ed2=clamp((63-k)/(exit?7:14),0,1);r*=(.42+.58*Math.sin(edge*PI/2))*(exit?.45+.55*ed2:Math.sqrt(ed2));if(!P[j].G)r*=.3;R[k]=r;if(r>pk)pk=r;const o=V.sub(P[j].p,V.add(A,cd,len*k/63));off.set(o,k*3);tm[k]=P[j].t}
  const frags=[];if(a.frag){const j=P.findIndex((q,x)=>x>4&&q.G&&q.v>720&&q.v<a.v*.93);if(j>0)for(let n=0;n<11;n++){const st=P[Math.min(last,j+(rnd(12)|0))],dd=jit(st.d,.38),L=rnd(2.2,7.5);frags.push({k:P.indexOf(st),a:st.p,b:V.add(st.p,dd,L),r:rnd(.07,.16)})}}
  const now=this.t+.40/ a.v;const sh={n0,frags,a,i,P,k:0,t0:now,ent,exit,bones,R,last,len,dW,from:V.add(hit.w,dW,-40),s,E0,E1:exit?.5*a.m*P[P.length-1].v**2:0,v1:exit?P[P.length-1].v:0,depth:dep,peak:pk*2,through:!!exit,trace:P.slice(0,last+1).map(q=>q.dE)};
  if(this.cav.length<4&&(s<4))this.cav.push({i,a:A,d:cd,len,R,off,tm,t0:now,T:.00115*Math.max(pk,1.2)+.0012,pk});this.shots.push(sh);return sh}
 stepShots(){for(let q=this.shots.length-1;q>=0;q--){const s=this.shots[q],e=this.t-s.t0;if(e<0)continue;while(s.k<s.P.length&&s.P[s.k].t<=e&&this.bud<3){const k=s.k++,c=s.P[k],b=s.P[k+1];if(!b)break;const R=s.R[clamp(Math.round(k/s.last*63),0,63)];
     if(this.alive!==0&&c.G){if(!s.lg&&this.lungAt(c.p)){s.lg=1;this.vit.hole??=[0,0];this.vit.hole[c.p[0]>0?1:0]=1}const y=this.cordAt(c.p,.5+s.a.r+R*.10);if(y)this.vit.cord=Math.max(this.vit.cord||0,y)}
     if(c.G&&c.p[1]>50&&this.inSkull(c.p))s.Es=(s.Es||0)+c.dE*.4;
     if(c.B&&s.bones.includes(k)&&!(s.nb>2)){s.nb=(s.nb||0)+1;this.snap(s.i,c.p,.5*s.a.m*c.v*c.v,s.a.r)}
     if(k%3==0&&c.G&&R>1.2)this.strain(c.p,R);
     if(k%3==0&&c.G&&R>1.2&&this.alive!==0){this.shake(c.p,R*1.15+.6,R*.16);const v=this.vit,near=a=>a.some(q=>V.len(V.sub(this.pos(q),c.p))<1.1);if(near(this.vs.brain))v.hb+=R*.011;if(near(this.vs.heart)){v.hh+=R*.016;v.hp=v.hp||[...c.p];v.hk='shot';s.heart=(s.heart||0)+R*.016}}
     if(c.G||b.G){const wide=clamp(k*.4/2.2,0,1),big=Math.max(0,R-5.6),r=s.a.r*(c.B?1.05:.72+(s.a.ex-1)*.62*wide)+.018*R+big*(s.a.frag?.62:.30)+(s.a.rip||0)*R*.55;
      const st=R>6?4:2;if(k%st==0){const b2=s.P[k+st]||s.P[k+2]||b;if(R>6)this.bud++;this.seg(c.p,b2.p,r,r,R,{bone:s.bones.some(x=>Math.abs(x-k)<3)?clamp(1+R*.42,1.2,4.2):0})}
      if(k%3==0){if(!this.dry)this.stain(c.p,r*1.35+.35,0,.8,.7);this.stain(c.p,Math.max(.8,R*.5),1,.5+.4*clamp(R/7,0,1),.55)}
      if(k%7==0)this.kick(c.p,s.i,(d,l)=>V.add(V.mul(V.norm(d),R*22*Math.exp(-l/6)),c.d,(s.a.m*c.dE*160)*Math.exp(-l/5)),14);
      for(const fr of s.frags)if(fr.k==k&&this.solid(s.i,fr.a)<0){this.seg(fr.a,fr.b,fr.r,fr.r*.4,0);const md=V.mul(V.add(fr.a,fr.b),.5);this.stain(md,1.1,1,.6,.6);if(!this.dry)this.stain(fr.a,.9,0,.5,.6)}
     if(c.B&&s.bones.includes(k))for(let n=0;n<5+R*2;n++)this.spawn(this.toWorld(s.i,c.p),V.mul(jit(this.dirWorld(s.i,c.d),.6),rnd(80,620)),rnd(.05,.2),2)}
     {const vq=this.ix(c.p);if(vq>=0){const vd=(this.A0[vq*4+2]-128)*(1.2/127);if(vd<.12+s.a.r)s.vr=Math.max(s.vr||0,this.vessel(c.p,s.a.r+R*.07));if(vd<.12)s.ves=Math.min(260,(s.ves||0)+(vd<-.25?70:12))}}
     if(c.p===s.ent||(!s.did&&c.G)){s.did=1;const n=s.n0;if(!s.s)this.ev.push(['flesh',clamp(R/8,.15,1)]);if(s.bones.length&&!s.s)this.ev.push(['bone',clamp(s.a.r+R/12,.2,1)]);const w=this.toWorld(s.i,c.p),nw=this.dirWorld(s.i,n);this.spray(V.add(w,nw,.5),nw,(5+R*1.5)*s.a.wq*(s.a.cov?.15:1)|0,40,420,.5,.07);this.gelbits(w,nw,3+R|0,240);s.w0=this.wound(s.i,V.add(c.p,n,.1),n,.4*s.a.wq,60);if(s.w0&&s.a.cov)s.w0.cov=1;this.relabel=true}
     if(s.exit&&!s.out&&k>=s.last){s.out=1;const w=this.toWorld(s.i,s.exit),d=this.dirWorld(s.i,c.d);this.spray(w,d,(16+R*9)*s.a.wq*(s.caught?.08:1)|0,90,900,.34,.10);this.gelbits(w,d,8+R*3|0,700);s.w1=this.wound(s.i,s.exit,c.d,.6*s.a.wq,60);if(s.w1&&s.caught)s.w1.cov=1}}
   if(s.k>=s.P.length-1){const z=s.P[s.P.length-1];this.relabel=true;if(s.Es)this.burst(s.i,s.Es,s.ent,s.exit,s.P[s.last].d);if(s.heart)this.heartHit(0,s.P[s.last].p,s.i,[{p:V.add(s.ent,s.n0,.2),n:s.n0},s.exit&&{p:s.exit,n:s.P[s.last].d}].map(o=>o));{const r=s.vr||0,ooze=.5+.045*s.a.r*s.last*.4+.055*Math.max(...s.R)**2,f=Sim.hole(r)*(s.a.n>9?.3:1);this.leak(s.a.n>9?ooze*.12:ooze,130);this.leak(f,Sim.clot(r));const run=(w,g)=>{if(w){w.b=Math.max(w.b,Math.min(60,(ooze+f*.75)*g)*(s.a.n>9?.2:1));w.k=f>1?Sim.clot(r):130;w.art=r>.24}};run(s.w0,.5);run(s.w1,.7)}if(!s.exit){this.metal.push({i:s.i,p:z.p,d:z.d,r:s.a.r*(s.a.ex>1.3?1.35:1),hl:s.a.hl*.6,m:s.a.metal});if(this.metal.length>6)this.metal.shift()}this.shots.splice(q,1)}}}
 gelbits(p,d,n,v){for(let i=0;i<n;i++)this.spawn(p,V.mul(jit(d,.45),rnd(v*.2,v)),rnd(.06,.34)*rnd(.5,1.2),1)}
 // --- blade, knife, ball, charge, torch -----------------------------------------
 slash(n,c,dir,axis,s0,s1){if(this.vk||this.hk){const f=this.edge(n,c,dir,s0,s1);if(f<s1){s1=Math.max(s0+1,f);this.cutStop=1}}this.blade={kind:'cut',n,c,dir,axis,s0,s1,s:s0,p:s0,v:(s1-s0)/.034,L:46};this.cutDir=dir;this.ev.push(['swing'])}
 jets(){const c=this.vcut.sort((a,b)=>a.d-b.d),o=[];this.vcut=[];for(const s of c){if(o.length>7)break;if(o.some(q=>V.len(V.sub(q.p,s.p))<1.1))continue;o.push(s);const big=clamp((122-s.d)/24,.25,1),vr=Math.max(.1,(128-s.d)*(1.2/127));this.leak(Sim.hole(vr),Sim.clot(vr));this.wound(s.i,V.add(s.p,s.n,.3),s.n,Math.min(45,.4+Sim.hole(vr)),Sim.clot(vr),vr>.2);this.wound(s.i,V.add(s.p,s.n,-.3),V.mul(s.n,-1),.5+3*big,30);this.spray(this.toWorld(s.i,V.add(s.p,s.n,.4)),this.dirWorld(s.i,V.norm(V.add(s.n,this.cutDir,.5))),9*big|0,60,300,.35,.12);this.stain(s.p,1.7,0,.85,.4)}}
 stab(hit,rd,up){const g=this.guard(hit.p,V.norm(this.dirLocal(hit.i,rd)),hit.i);let mx=13;if(g){const d=V.norm(this.dirLocal(hit.i,rd));if(g.k!='soft'){this.hole({p:g.p,d,r:-.35,k:g.k,i:hit.i,blood:0,t:this.t});this.ev.push(['clank',1]);this.hurt(.2);this.kick(hit.p,hit.i,(q,l)=>V.mul(d,90*Math.exp(-l/6)),12);return}mx=5.5;this.hole({p:g.p,d,r:.55,k:'soft',i:hit.i,blood:.8,t:this.t})}this.hurt(.7);this.shove(hit.p,rd,9);this.wince(hit.p,.7);this.blade={kind:'stab',hit,dir:rd,n:V.norm(V.cross(rd,up)),up,s:-14,p:0,max:mx,v:900,hold:.16,L:13}}
 stepBlade(dt){const B=this.blade;if(!B)return;if(B.kind=='cut'){B.s+=B.v*dt;const to=Math.min(B.s,B.s1);let any=0;
   for(let i=0;i<this.pieces.length;i++){if(!i){const y=clamp(Math.abs(B.n[1])>.2?B.c/B.n[1]:34,6,64),f=-this.phi(y),n=this.rotY(B.n,f),d=this.rotY(B.dir,f),A=[0,0,-1],u=this.dispAt([0,y,0]),dc=V.dot(n,A)-V.dot(B.n,A)-V.dot(n,u),ds=V.dot(d,A)-V.dot(B.dir,A)-V.dot(d,u);any+=this.plane(0,n,B.c+dc,d,B.p+ds,to+ds);continue}const P=this.pieces[i],n=this.dirLocal(i,B.n),d=this.dirLocal(i,B.dir),o=this.toLocal(i,[0,0,0]),c=B.c-V.dot(B.n,this.toWorld(i,[0,0,0]))+0,s=V.dot(B.dir,this.toWorld(i,[0,0,0]));any+=this.plane(i,n,c,d,B.p-s,to-s)}
   if(any){B.hit=(B.hit||0)+any;if(!B.snd){B.snd=1;this.ev.push(['slice']);this.hurt(.9)}}B.p=to;if(B.s>B.s1+30){this.blade=null}if(B.p>=B.s1&&!B.done){B.done=1;if(B.hit||this.cutStop){this.shove([0,clamp(Math.abs(B.n[1])>.2?B.c/B.n[1]:34,6,60),0],B.dir,B.hit?6:14);this.wince([0,34,6],.8)}if(this.cutStop){this.cutStop=0;this.ev.push(['armor','soft',1]);this.hurt(.4)}this.jets();if(this.alive!==0){let a=0,b=0;for(const q of this.vs.heart){const p=this.pos(q),s=V.dot(B.dir,p);if(s<B.s0||s>B.s1)continue;V.dot(B.n,p)>B.c?a++:b++}if(a>8&&b>8)this.heartHit(.7,this.hc,0,[])}if(B.hit)this.relabel=true}}
  else{if(B.hold>0){B.s=Math.min(B.max,B.s+B.v*dt);if(B.s>0){const h=B.hit,a=V.add(h.p,h.d,B.p),b=V.add(h.p,h.d,B.s);if(B.s>B.p+.2){const u=this.dirLocal(h.i,B.up),w=this.dirLocal(h.i,B.n);const lo=[0,1,2].map(i=>Math.min(a[i],b[i])-2),hi=[0,1,2].map(i=>Math.max(a[i],b[i])+2);
      this.box(lo,hi,(i,x,y,z)=>{if(this.L[i]!=h.i)return;const q=[x-h.p[0],y-h.p[1],z-h.p[2]],l=V.dot(q,h.d);if(l<-1||l>B.s)return;const f=Math.abs(V.dot(q,u)),t=Math.abs(V.dot(q,w)),wd=1.35*Math.min(1,(B.max+.3-l)/3.5),c=Math.min(.16*(1-.5*f/1.35)-t,wd-f);if(c>-.5){if(c>this.G[i])this.G[i]=c;const e=enc(c);for(let j=0;j<3;j++)if(e>this.A[i*4+j])this.A[i*4+j]=e}});
      if(!B.snd){B.snd=1;this.ev.push(['stab']);const nn=V.mul(h.d,-1);const kw=this.wound(h.i,V.add(h.p,nn,.15),nn,1.6,130);for(let l=.5;l<B.max;l+=.5){const p=V.add(h.p,h.d,l);if(this.lungAt(p)){this.vit.hole??=[0,0];this.vit.hole[p[0]>0?1:0]=1}const y=this.cordAt(p,.75);if(y)this.vit.cord=Math.max(this.vit.cord||0,y)}let r=0;for(let l=.5;l<B.max;l+=.7)r=Math.max(r,this.vessel(V.add(h.p,h.d,l),.25));this.leak(2.5,130);this.leak(Sim.hole(r),Sim.clot(r));if(kw){kw.b=Math.min(40,1.6+Sim.hole(r)*.55);kw.k=r>.15?Sim.clot(r):130;kw.art=r>.3}this.kick(h.p,h.i,(d,l)=>V.mul(h.d,120*Math.exp(-l/5)),12)}if(this.alive!==0&&!B.heart&&this.nearHeart(V.add(h.p,h.d,B.s),1.1)){B.heart=1;this.vit.hk='knife';const n=V.mul(h.d,-1);this.heartHit(.16,V.add(h.p,h.d,B.s),h.i,[{p:V.add(h.p,n,.2),n}])}if(!this.dry)for(let l=B.p;l<B.s;l+=.9)this.stain(V.add(h.p,h.d,l),.95,0,.62,.7);B.p=B.s}}if(B.s>=B.max)B.hold-=dt}
   else{B.s-=B.v*.22*dt;if(B.s<2&&!B.w){B.w=1;this.relabel=true;const w=B.hit.w;this.spray(w,V.mul(B.dir,-1),60,40,260,.45,.2)}if(B.s<-26)this.blade=null}}}
 plane(i,n,c,d,s0,s1){const a=Math.abs(n[0])>Math.abs(n[1])?(Math.abs(n[0])>Math.abs(n[2])?0:2):(Math.abs(n[1])>Math.abs(n[2])?1:2),b=(a+1)%3,e=(a+2)%3,D=[NX,NY,NZ],S=[1,NX,XY],P=this.pieces[i];let cnt=0;const lo=[1e3,1e3,1e3],hi=[0,0,0],w=Math.ceil(.75/Math.abs(n[a])/H),x=[0,0,0];
  const B0=Math.max(0,Math.floor((P.lo[b]-VO[b])/H)-2),B1=Math.min(D[b],Math.ceil((P.hi[b]-VO[b])/H)+2),E0=Math.max(0,Math.floor((P.lo[e]-VO[e])/H)-2),E1=Math.min(D[e],Math.ceil((P.hi[e]-VO[e])/H)+2),{G,A,L}=this;
  for(let v=E0;v<E1;v++)for(let u=B0;u<B1;u++){x[b]=VO[b]+(u+.5)*H;x[e]=VO[e]+(v+.5)*H;x[a]=(c-n[b]*x[b]-n[e]*x[e])/n[a];const s=V.dot(x,d);if(s<s0-.4||s>s1+.1)continue;const m=Math.round((x[a]-VO[a])/H-.5);
   for(let k=Math.max(0,m-w);k<=Math.min(D[a]-1,m+w);k++){const j=k*S[a]+u*S[b]+v*S[e];if(L[j]!=i||G[j]>.4)continue;const pd=Math.abs((VO[a]+(k+.5)*H-x[a])*n[a]),q=.165+.13*Math.exp(Math.min(0,this.G0[j])/.9)-pd;if(q>G[j]){G[j]=q;cnt++;if(k<lo[a])lo[a]=k;if(k>hi[a])hi[a]=k;if(u<lo[b])lo[b]=u;if(u>hi[b])hi[b]=u;if(v<lo[e])lo[e]=v;if(v>hi[e])hi[e]=v}const en=enc(q),j4=j*4;
     const juicy=A[j4+2]<136||A[j4+1]<128||A[j4]<128;if(en>A[j4])A[j4]=en;if(en>A[j4+1])A[j4+1]=en;if(en>A[j4+2])A[j4+2]=en;
     if(k==m&&!this.dry&&this.A0[j4+2]<119){const p=[0,0,0];p[a]=x[a];p[b]=x[b];p[e]=x[e];this.vcut.push({i,p,n:n[1]<0?V.mul(n,-1):[...n],d:this.A0[j4+2]})}
     if(k==m&&juicy&&!this.dry&&Math.random()<.05*(this.gore||2.5)){const p=[0,0,0];p[a]=x[a];p[b]=x[b];p[e]=x[e];this.stain(p,rnd(.6,1.3),0,.72,.5);if(rnd()<.35)this.spawn(this.toWorld(i,p),V.add(V.mul(this.dirWorld(i,d),rnd(60,420)),[gauss()*50,rnd(120),gauss()*50]),rnd(.05,.2),0);if(rnd()<.02)this.wound(i,p,n[1]<0?V.mul(n,-1):[...n],26,2)}}}
  if(cnt){const h=hi.map(q=>q+1);this.touch('G',lo,h);this.touch('A',lo,h)}return cnt}
 throwBall(hit,dW){const g=this.guard(hit.p,V.norm(this.dirLocal(hit.i,dW)),hit.i);this.ball={x:V.add(hit.w,dW,-26),v:V.mul(dW,1500),r:4.2,m:2400,hit:hit.p,i:hit.i,t:0,pk:0,arm:g&&g.k};this.ev.push(['swing'])}
 stepBall(dt){const b=this.ball;if(!b)return;b.t+=dt;b.v[1]-=981*dt;b.x=V.add(b.x,b.v,dt);let on=false;
  for(let i=0;i<this.pieces.length;i++){const p=this.toLocal(i,b.x),g=this.sG(p)-b.r;if(g>=0||g<-9)continue;const k=this.ix(V.add(p,this.grad(p,1),-b.r));if(k>=0&&this.L[k]!=i)continue;on=true;const n=this.dirWorld(i,this.grad(p,1.2)),vn=V.dot(b.v,n),F=(-g)*9.5e6*(1-.0*g)-vn*(vn<0?2400*50:2400*10),a=Math.max(0,F)/b.m;const w=V.add(p,this.grad(p,1.2),-b.r*.6);
   b.v=V.add(b.v,n,Math.min(a*dt,Math.abs(vn)*.5+60));b.pk=Math.max(b.pk,-g);const L=this.dirLocal(i,V.mul(n,-1));if(i)this.pieces[i].v=V.add(this.pieces[i].v,n,-a*dt*b.m/this.pieces[i].m);this.kick(w,i,(d,l)=>V.mul(L,a*dt*.55*Math.exp(-l*l/50)),12);
   if(!b.hitd&&-g>1.1){b.hitd=1;if(this.alive!==0){this.hurt(b.arm?.5:.9);this.shake(w,11,b.arm=='helmet'?.75:2.4);if(!i&&!(b.arm=='plate')&&V.len(V.sub(w,this.hc))<15){this.vit.stun=6;this.vit.flinch=1}}if(!i){this.shove(w,V.norm(b.v),30);this.wince(w,.9)}this.ev.push([b.arm&&b.arm!='soft'?'clank':'thud',1]);if(!b.arm||b.arm=='soft')this.shatter(w,b.arm?2.4:4.6);this.relabel=true;if(!this.dry)this.stain(V.add(w,L,.5),2.6,0,.42,.9);this.stain(V.add(w,L,.4),3.2,1,.45,.8)}
   b.cav={i,a:V.add(p,this.dirLocal(i,V.norm(b.v)),0),r:b.r}}
  if(!on)b.cav=null;if(b.x[1]<b.r){b.x[1]=b.r;if(b.v[1]<-80)this.ev.push(['clank',Math.min(1,-b.v[1]/600)]);b.v[1]=Math.abs(b.v[1])*.32;b.v[0]*=.94;b.v[2]*=.94;b.v=V.mul(b.v,1-2*dt)}if(b.x[1]<3.2+b.r&&b.x[1]>3&&Math.abs(b.x[0])<18&&Math.abs(b.x[2])<12&&b.v[1]<0){b.v[1]*=-.35;b.x[1]=3.2+b.r}if(b.t>9||V.len(b.x)>300)this.ball=null}
 blast(hit){const n=this.grad(hit.p),p=V.add(hit.p,n,.3);const g=this.guard(hit.p,V.mul(n,-1),hit.i);this.bl={i:hit.i,p,n,w:g?this.toWorld(hit.i,V.add(g.p,n,.4)):hit.w,t0:this.t+.0004,k:0,arm:g&&g.k};this.hurt(1);this.shove(hit.p,V.mul(this.dirWorld(hit.i,n),-1),g?14:22);this.wince(hit.p,1.1);if(g)this.hole({p:g.p,d:V.mul(n,-1),r:g.k=='soft'?2.6:-3.4,k:g.k,i:hit.i,blood:g.k=='soft'?1.5:0,t:this.t,burn:1});const R=new Float32Array(64),r=g?g.k=='soft'?4.6:1.6:8.4;for(let k=0;k<64;k++){const z=k/63*2-1;R[k]=r*Math.sqrt(Math.max(0,1-z*z))}
  if(this.cav.length<4)this.cav.push({i:hit.i,a:V.add(p,n,-r),d:n,len:2*r,R,off:new Float32Array(192),tm:new Float32Array(64),t0:this.bl.t0,T:.013,pk:r});this.ev.push(['boom']);this.last={name:'Contact charge, 5 g',charge:1}}
 stepBlast(){const B=this.bl;if(!B)return;const e=this.t-B.t0;if(e<0)return;if(!B.k){B.k=1;this.flash=1;this.flashP=V.add(B.w,this.dirWorld(B.i,B.n),2);const nw=this.dirWorld(B.i,B.n);
    for(let i=0;i<46;i++)this.spawn(V.add(B.w,jit(nw,.8),rnd(1.5)),V.mul(jit(nw,.8),rnd(200,2300)),rnd(.9,2.6),3.3,rnd(.006,.03));for(let i=0;i<34;i++)this.spawn(V.add(B.w,nw,rnd(3)),V.mul(jit(nw,.9),rnd(60,520)),rnd(1.2,2.8),5,rnd(.25,.9));
    this.kick(B.p,B.i,(d,l)=>V.mul(V.norm(V.sub(d,B.n)),520*Math.exp(-l/8)),24);for(let i=1;i<this.pieces.length;i++){const P=this.pieces[i],d=V.sub(P.x,B.w),l=V.len(d);P.v=V.add(P.v,V.norm(d),42000/(l*l+60)*4e3/Math.max(P.m,900)/3);P.w=V.add(P.w,[gauss(),gauss(),gauss()],7)}}
  if(B.k==1&&e>.0022&&B.arm&&B.arm!='soft'){this.bl=null;this.blunt({s:B.p,d:V.mul(B.n,-1),i:B.i,k:B.arm,b:4.6,E:2600});return}
  if(B.k==1&&e>.0022){B.k=2;if(this.alive!==0){this.shake(B.p,30,B.arm?.8:1.7);if(!B.i&&this.nearHeart(B.p,B.arm?3.4:8))this.heartHit(.8,this.hc,0,[{p:V.add(B.p,B.n,-2),n:B.n}])}const R=B.arm?2.6:5.4,p=B.p;this.box(V.add(p,[-R*1.6,-R*1.6,-R*1.6]),V.add(p,[R*1.6,R*1.6,R*1.6]),(i,x,y,z)=>{if(this.L[i]!=B.i)return;const l=Math.hypot(x-p[0],y-p[1],z-p[2]);if(l>R*1.6||this.G[i]>1.2)return;const c=l>R*1.27+1.2?-9:R*(.55+.72*noise(x*.33+3,y*.33,z*.33))+(noise(x*1.3,y*1.3,z*1.3)-.5)*1.5+(noise(x*3.1,y*3.1,z*3.1)-.5)*.4-l,j=i*4;if(c>this.G[i])this.G[i]=c;const o=enc(c);if(o>this.A[j+1])this.A[j+1]=o;if(o>this.A[j+2])this.A[j+2]=o;const bc=c<-3?0:enc(c-1.5+(noise(x*.9,y*.9,z*.9)-.5)*2.4);if(bc>this.A[j])this.A[j]=bc;if(this.A[j]<150)this.frac(i,x,y,z,clamp(l/(R*1.55),0,1))});
   this.stain(p,R*1.9,1,1,.5);if(!this.dry)this.stain(p,R*1.45,0,.85,.8);this.stain(p,R*1.15,3,.55,.9);const nw=this.dirWorld(B.i,B.n);this.spray(B.w,nw,150,60,900,.75,.16);this.gelbits(B.w,nw,110,900);for(let i=0;i<46;i++)this.spawn(B.w,V.mul(jit(nw,.7),rnd(100,900)),rnd(.06,.36),2);const w=this.wound(B.i,V.add(p,B.n,-3),B.n,9,300);{const r=this.vessel(p,5);this.leak(18,300);this.leak(Sim.hole(r)*1.5,Sim.clot(r));if(w){w.b=Math.min(50,9+Sim.hole(r)*.8);w.art=r>.3}}this.relabel=true;this.bl=null}}
 stepTorch(dt){const T=this.torch;if(!T||!T.hit)return;if(this.face)this.face.pain=Math.min(1.3,this.face.pain+dt*1.2);if((this.vk||this.hk)&&this.guard(T.hit.p,V.norm(this.dirLocal(T.hit.i,T.dir)),T.hit.i)){for(let i=0;i<2;i++)this.spawn(V.add(T.hit.w,T.dir,-rnd(2,7)),V.add(V.mul(jit(T.dir,.2),rnd(160,300)),[0,rnd(60),0]),rnd(.5,1.4),3+rnd(.15,.5),rnd(.06,.16));return}T.acc=(T.acc||0)+dt;let n=0;while(T.acc>.02&&n++<3){T.acc-=.02;const h=T.hit,nw=this.dirWorld(h.i,this.grad(h.p));for(let i=0;i<3;i++)this.spawn(V.add(h.w,T.dir,-rnd(1,7)),V.add(V.mul(jit(T.dir,.10),rnd(160,330)),[0,rnd(40),0]),rnd(.5,1.5),3+rnd(.15,.5),rnd(.06,.18));if(rnd()<.18)this.spawn(V.add(h.w,nw,1),[gauss()*8,rnd(30,60),gauss()*8],rnd(.7,1.4),5,rnd(.5,1.2));
    if(rnd()<.6){const r=1.5;const c=V.add(h.p,h.d,rnd(-.2,.1));this.box(V.add(c,[-2,-2,-2]),V.add(c,[2,2,2]),(i,x,y,z)=>{const l=Math.hypot(x-c[0],y-c[1],z-c[2]),e=r*(.6+.8*noise(x*1.1,y*1.1,z*1.1))-l;if(this.L[i]==h.i&&e>-.7&&this.G[i]<e+.4){this.G[i]=Math.max(this.G[i],Math.min(e,this.G[i]+.24));const o=enc(Math.min(e,this.G[i])),j=i*4;if(o>this.A[j+1])this.A[j+1]=o;if(o>this.A[j+2])this.A[j+2]=o}});this.stain(c,1.9,3,.62,.6);this.relabelSoon=this.t+.6;if(rnd()<.4)this.spawn(V.add(h.w,nw,.4),[gauss()*10,-5,gauss()*10],rnd(.1,.24),1)}}}
 // --- main step ----------------------------------------------------------------------
 step(dt){if(dt<=0)return;const cap=.0009,real=Math.min(dt,.25);let n=Math.ceil(dt/cap);if(n>16){n=16;dt=n*cap}const h=dt/n;this.bud=0;
  for(let i=0;i<n;i++){this.t+=h;if(this.shots.length)this.stepShots();if(this.imps.length)this.stepImps();if(this.bl)this.stepBlast();if(this.blade)this.stepBlade(h);if(this.ball)this.stepBall(h);if(this.club)this.stepClub(h);this.soft(h);if(this.pieces.length>1&&i%2==0)this.rigid(h*2>dt?h:h*2)}
  for(let q=0;q<2&&this.late.length;q++){this.late.shift()();this.relabel=true}
  this.drain(real);if(this.alive!==0)this.vitals(real);this.mime(real);this.carry(real);if(this.torch)this.stepTorch(dt);if(this.relabelSoon&&this.t>this.relabelSoon){this.relabelSoon=0;this.relabel=true}this.fluid(dt);if(!this.dry)this.spread();this.flash*=Math.exp(-dt/.006);if(this.flash<.002)this.flash=0;
  for(let i=this.cav.length-1;i>=0;i--)if(this.t-this.cav[i].t0>this.cav[i].T*9)this.cav.splice(i,1);
  if(!this.job&&this.relabel&&!this.late.length&&!this.shots.length&&!this.bl)this.job=this.split();if(this.job&&this.job.next().done)this.job=null;
  const U=this.U,u=this.u,G=this.ug;for(let i=0,m=this.act.length;i<m;i++){const k=this.free[i]?0:1;U[i*4]=u[i*3]-G[i*3]*k;U[i*4+1]=u[i*3+1]-G[i*3+1]*k;U[i*4+2]=u[i*3+2]-G[i*3+2]*k}this.body();for(const[i,q]of this.ext){let a=0,b=0,c=0;for(const j of q){a+=U[j*4];b+=U[j*4+1];c+=U[j*4+2]}const k=1/q.length;U[i*4]=a*k;U[i*4+1]=b*k;U[i*4+2]=c*k}}
 // temporary cavity radius along each track right now -> texture for the shader
 cavities(){const o=[];for(const c of this.cav){let big=0;const n=o.length*256;for(let k=0;k<64;k++){const e=this.t-c.t0-c.tm[k];let f=0;if(e>0){const x=e/c.T,ph=Math.pow(x,.62)*PI/1.35;f=Math.abs(Math.sin(ph))*Math.exp(-x*.42)}const r=c.R[k]*f;if(r>big)big=r;const j=n+k*4;this.cavTex[j]=c.off[k*3];this.cavTex[j+1]=c.off[k*3+1];this.cavTex[j+2]=c.off[k*3+2];this.cavTex[j+3]=r}if(big>.03)o.push({i:c.i,a:c.a,d:c.d,len:c.len,big})}
  if(this.ball&&this.ball.cav&&o.length<4){const b=this.ball,c=b.cav,d=this.dirLocal(c.i,V.norm(b.v)),n=o.length*256;for(let k=0;k<64;k++){const z=k/63*2-1,j=n+k*4;this.cavTex[j]=this.cavTex[j+1]=this.cavTex[j+2]=0;this.cavTex[j+3]=b.r*Math.sqrt(Math.max(0,1-z*z))*.995}o.push({i:c.i,a:V.add(c.a,d,-b.r),d,len:2*b.r,big:b.r})}
  if(this.club&&this.club.st&&this.club.x>.05&&!this.club.cut&&!this.club.hard&&o.length<4){const C=this.club,f=C.f,c=C.c,n=o.length*256,bat=C.k=='bat',L=bat?18:C.x+5,r=c.r,a=bat?V.add(V.add(V.add(f.p,C.hl,-9-f.u),C.dl,C.x-r),C.hl,0):V.add(f.p,C.dl,-5);for(let k=0;k<64;k++){const j=n+k*4,z=k/63;this.cavTex[j]=this.cavTex[j+1]=this.cavTex[j+2]=0;this.cavTex[j+3]=bat?r*Math.sqrt(Math.max(0,1-(Math.max(0,.18-z,z-.82)/.18)**2)):r*(z>.985?.8:1)}o.push({i:f.i,a,d:bat?C.hl:C.dl,len:L,big:r})}
  this.cavNow=o.reduce((m,c)=>Math.max(m,c.big),0);return o}
 bodies(){const o=[];for(const m of this.imps)if(m.w&&m.ok&&this.t<m.t0)o.push({p:V.add(m.w,m.dW,-(m.t0-this.t)*m.a.v*100),d:m.dW,r:m.a.r,hl:m.a.hl,m:m.a.metal});for(const s of this.shots){const e=this.t-s.t0;let p,d;if(e<0){p=V.add(V.add(this.toWorld(s.i,s.P[0].p),s.dW,e*s.a.v*100),[0,0,0]);d=s.dW}else{const k=Math.min(s.k,s.P.length-1),c=s.P[k];p=this.toWorld(s.i,V.add(c.p,c.d,-clamp((c.t-e)*c.v*100,0,.4)));d=this.dirWorld(s.i,c.d);if(s.a.yaw)d=V.norm(V.add(d,[0,1,0],1.6*Math.sin(Math.min(k*.05,2.2))))}o.push({p,d,r:s.a.r,hl:s.a.hl,m:s.a.metal})}
  if(this.ball)o.push({p:this.ball.x,d:[1,0,0],r:this.ball.r,hl:0,m:0});for(const m of this.metal)if(o.length<10)o.push({p:this.toWorld(m.i,m.p),d:this.dirWorld(m.i,m.d),r:m.r,hl:m.hl,m:m.m});return o.slice(0,10)}
 busy(){return(this.alive!==0&&(!this.vit.dead||this.vit.hr>0||this.vit.droop<.985))||this.job||this.relabel||this.shots.length||this.cav.length||this.blade||this.ball||this.club||this.late.length||this.bl||this.riv.length||this.wounds.length||this.torch||this.grab||this.motion>.25||this.flash||this.pieces.some((p,i)=>i&&p.still<.4)||this.live()}
 live(){for(let i=0;i<this.pn;i++)if(this.age[i]>=0)return true;return false}
}
Object.assign(Sim.prototype,wear,pose,club);
function s0(S,i,w){return S.toLocal(i,w)}
