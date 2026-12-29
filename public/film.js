// Blood on the skin. A fine map wrapped around the body holds how thick the film is, and beads of blood run through it.
// The map is unrolled around the spine: u is the angle, v falls with height and with distance from the axis, so shoulders and crown get room too.
import {V,clamp,noise,rnd,VO} from './sim.js';
export const FW=2048,FH=1024;
const TAU=Math.PI*2,V0=17,VS=70,F255=1/255;
const gs=()=>(Math.random()+Math.random()+Math.random()-1.5)*1.2;
export const film={
 freshFilm(){this.fm=this.fm||new Uint8Array(FW*FH*2);this.fm.fill(0);this.fmD=[0,0,FW,FH];this.fr=[FH,0];this.fq=0;this.riv=[]},
 fuv(p){const x=p[0],z=p[2]+1,r=Math.hypot(x,z);return[(Math.atan2(x,z)/TAU+.5)*FW,(.8*p[1]-.6*r+V0)/VS*FH,r]},
 wetAt(p){const[u,v,r]=this.fuv(p),i=u&FW-1,j=v|0;if(j<0||j>=FH)return 0;const k=(i+j*FW)*2;return Math.abs(this.fm[k+1]*.1-r)<1.6?this.fm[k]:0},
 // lay a patch of film, w wide, stretched to l along the direction d. h: thickness, 255 is a millimetre
 lay(p,n,w,h,d,l=w){const[u0,v0,r]=this.fuv(p);if(r<.8)return;const F=this.fm,D=this.fmD;
  let a=d?V.sub(d,V.mul(n,V.dot(d,n))):V.cross(n,Math.abs(n[1])<.9?[0,1,0]:[1,0,0]);const al=V.len(a);if(al<1e-3)return;a=V.mul(a,1/al);const b=V.cross(n,a),x=p[0]/r,z=(p[2]+1)/r;
  // how the map stretches here: moving along a or b on the skin, in map cells
  const M=q=>[(q[0]*z-q[2]*x)/r/TAU*FW,(.8*q[1]-.6*(q[0]*x+q[2]*z))/VS*FH],A=M(a),B=M(b);let det=A[0]*B[1]-A[1]*B[0];if(Math.abs(det)<18)det=det<0?-18:18;
  const m=.35,W=w+m,L=l+m,eu=Math.min(90,Math.abs(A[0])*L+Math.abs(B[0])*W+1),ev=Math.min(60,Math.abs(A[1])*L+Math.abs(B[1])*W+1),j0=Math.max(0,Math.ceil(v0-ev)),j1=Math.min(FH-1,Math.floor(v0+ev)),i0=Math.ceil(u0-eu),i1=Math.floor(u0+eu),R=clamp(r*10,1,255);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const du=i-u0,dv=j-v0,s=(du*B[1]-dv*B[0])/det,t=(dv*A[0]-du*A[1])/det,e=(s/l)**2+(t/w)**2,k=((i&FW-1)+j*FW)*2;
   if(e<1){const g=h*Math.min(1,1.75*Math.sqrt(1-e))*(.8+.2*(1-e));if(g>F[k]||Math.abs(F[k+1]-R)>16){F[k]=g;F[k+1]=R}}else if(!F[k]&&(Math.abs(s)<L&&Math.abs(t)<W))F[k+1]=R}
  if(j1<j0)return;this.fr[0]=Math.min(this.fr[0],j0);this.fr[1]=Math.max(this.fr[1],j1+1);
  const c0=i0<0||i1>=FW?0:i0,c1=i0<0||i1>=FW?FW:i1+1;this.fmD=D?[Math.min(D[0],c0),Math.min(D[1],j0),Math.max(D[2],c1),Math.max(D[3],j1+1)]:[c0,j0,c1,j1+1]},
 // the film drains: thick parts thin out fast, and what is left clings
 seep(dt){this.fq+=dt;if(this.fq<.045)return;const f=this.fq;this.fq=0;const[a,b]=this.fr;if(b<=a)return;const N=6,s=this.fs=((this.fs||0)+1)%N,h=(b-a)/N,j0=a+Math.floor(h*s),j1=Math.min(FH,a+Math.ceil(h*(s+1))),F=this.fm,k=Math.exp(-f*N/.85),q=Math.exp(-f*N/14);let any=false;
  for(let i=j0*FW*2,e=j1*FW*2;i<e;i+=2){const x=F[i];if(x>15){F[i]=15+(x-15)*k;any=true}else if(x>9&&Math.random()>q){F[i]=x-1;any=true}}
  if(any){const D=this.fmD;this.fmD=D?[0,Math.min(D[1],j0),FW,Math.max(D[3],j1)]:[0,j0,FW,j1]}},
 // a bead of m millilitres starts down the skin at p
 bead(p,m,way=null,w=rnd(90)){if(this.riv.length<90&&m>.008)this.riv.push({p:[...p],m,way,at:0,w,d:null,t:0,k:0,h:0,v:2})},
 beads(dt){const R=this.riv;for(let i=R.length-1;i>0;i--){const a=R[i];for(let j=0;j<i;j++){const b=R[j];if(Math.abs(a.p[1]-b.p[1])<.3&&Math.abs(a.p[0]-b.p[0])<.3&&Math.abs(a.p[2]-b.p[2])<.3){if(a.p[1]<b.p[1]){b.p=a.p;b.d=a.d;b.way=a.way;b.at=a.at}b.m=Math.min(3,a.m+b.m);b.v=Math.max(a.v,b.v);R.splice(i,1);break}}}
  for(let i=R.length-1;i>=0;i--){const r=R[i];let left=dt,end=false;r.t+=dt;
   for(let q=0;q<6&&left>0&&!end;q++){
    const o=this.whole(r.p),n=Math.abs(o.e)<.25?o.n:this.grad(r.p),g=this.back([0,-1,0],r.p[1],this.lvl(r.p)),gn=V.dot(g,n),t=V.sub(g,V.mul(n,gn)),sl=V.len(t);
    // under a chin or an arm it gathers until it is heavy enough to let go
    if(gn>.62&&(sl<.62||r.h)){r.h+=dt;if(r.h>.25+.5*r.w%1||r.m>.06){this.fall(r,n,Math.min(r.m,.09));r.m-=.09;r.h=.01;if(r.m<.02)end=true}else{this.lay(r.p,n,.22,150,null)}break}
    let d=sl>.02?V.mul(t,1/sl):[1,0,0];const sd=V.cross(n,d);
    // follow what is already wet, wander a little on dry skin, keep some of the old heading
    const f=V.add(r.p,d,.55),wl=this.wetAt(V.add(f,sd,.28))+.6*this.wetAt(V.add(f,sd,.7)),wr=this.wetAt(V.add(f,sd,-.28))+.6*this.wetAt(V.add(f,sd,-.7)),wm=this.wetAt(f),wet=Math.max(wl,wr,wm)*F255;
    const turn=((noise(r.p[1]*.24+r.w,r.w,3)-.5)*1.25+(noise(r.p[1]*.9,r.w,9)-.5)*.6)*(wm>12?.3:1)+clamp((wl-wr)*.022,-1.1,1.1)*(wm>12?.6:1);d=V.norm(V.add(d,sd,turn));if(r.d)d=V.norm(V.add(V.mul(d,.5),r.d,.5));
    // the first trickle from a wound sets the channel; the rest keep to it, unless the body has moved and it no longer runs downhill
    const W=r.way;if(W){while(r.at<W.length&&V.len(V.sub(W[r.at],r.p))<.3)r.at++;if(r.at<W.length){const j=(r.j??=gs()*.26*Math.sqrt(r.m)+.05*gs()),e=V.sub(V.add(W[r.at],sd,j*(.4+1.2*noise(r.at*.23,r.w,4))),r.p),l=V.len(e);if(l<1.4&&V.dot(e,g)>-.15*l)d=V.norm(V.add(V.mul(e,1/l),d,.06));else W.length=r.at}else if(!W.length||V.len(V.sub(W[W.length-1],r.p))>.42){W.push([...r.p]);r.at=W.length}}
    d=V.norm(V.sub(d,V.mul(n,V.dot(d,n))));
    const w=clamp(.055+.135*Math.cbrt(r.m)+.05*r.m,.07,.38)*(.82+.36*noise(r.p[1]*.6,r.p[0]*.6,r.w)),drag=wet>.03?1:clamp(noise(r.p[0]*1.1+r.w,r.p[1]*1.1,r.p[2]*1.1)*2.1-.40+r.m*1.6,.10,1),want=(1.2+30*Math.sqrt(r.m))*Math.min(1,sl*1.3+.05)*drag*(wet>.03?1.7:.75);
    r.v+=(Math.min(want,38)-r.v)*(1-Math.exp(-left*9));const st=Math.min(r.v*left,.32);left-=st/Math.max(.3,r.v);if(r.v<.3)left=0;
    const p=V.add(r.p,d,st),e=this.sG(p);if(Math.abs(e)>1.3){if(!this.dry)this.fall(r,n,Math.min(r.m,.09));end=true;break}
    r.p=V.add(p,n,-clamp(e,-.5,.5));r.d=d;
    // it ran into another hole
    if(this.whole(r.p).e<-.55){if(r.way)r.way.length=Math.min(r.way.length,r.at);this.stain(r.p,.7,0,.6,.7);end=true;break}r.k+=st;
    if(r.k>.09){const tw=w*(.62+.22*noise(r.p[1]*1.7,r.w,5));this.lay(r.p,n,tw,clamp(45+75*r.m**.6,45,120),d,.16);this.lay(V.add(r.p,d,w*.25),n,w,clamp(85+95*Math.sqrt(r.m),85,190),d,w*1.25);
     r.m-=r.k*tw*(wet>.03?.004:.016);r.k=0}
    if(r.p[1]<3.4){this.foot(r,n);end=true}
    if(r.m<.007||r.t>60)end=true}
   if(end)R.splice(i,1)}},
 fall(r,n,m){const p=this.toWorld(0,V.add(r.p,n,.12));this.spawn(p,[gs()*2,-4,gs()*2],clamp(Math.cbrt(m*.24),.10,.27),0)},
 // reaching the stand: across the top, over the edge, onto the floor
 foot(r,n){if(rnd()<.35)this.ev.push(['drip']);const k=clamp(Math.sqrt(r.m)*2.2,.35,1.1),o=V.norm([n[0],0,n[2]]);this.splat([r.p[0]+o[0]*.6,0,r.p[2]+o[2]*.6],k*rnd(.8,1.5),.42);
  const ex=Math.abs(n[2])>.5?(12.6-Math.abs(r.p[2]))/Math.max(.3,Math.abs(n[2])):(18.6-Math.abs(r.p[0]))/Math.max(.3,Math.abs(n[0]));if(rnd()<.55)for(let e=.6;e<ex;e+=.7)this.splat(V.add(V.add([r.p[0],0,r.p[2]],o,e),[gs()*.15,0,gs()*.15]),k*rnd(.5,.8),.36);this.splat(V.add(V.add([r.p[0],0,r.p[2]],o,ex+rnd(.3,2.2)),[gs()*1.2,0,0]),k*rnd(1.2,2.2),.42)},
 // the skin as it was before anything hit it
 whole(p){const G=this.G;this.G=this.G0;const e=this.sG(p),n=this.grad(p);this.G=G;return{e,n}},
 // what an open wound gives up: it wells, fills the edge of the hole, spills over the lowest side and keeps to the channel it made
 weep(w,f,dt){if(w.i||w.cov)return;const n=w.n;w.q=(w.q||0)+f*dt*(w.art?.5:.9);w.sd=w.sd??rnd(90);w.gt=(w.gt||0)-dt;if(w.gt>0)return;
  const rate=clamp(1.2+f*1.1,1,9),need=clamp(.05+f/rate*.9,.05,.8);if(w.q<need){return}
  w.gt=rnd(.6,1.4)/rate*.6;const lanes=1+(f>12)+(f>30),k=(w.nx=((w.nx||0)+1)%lanes),g=this.back([0,-1,0],w.p[1],this.lvl(w.p)),t=V.sub(g,V.mul(n,V.dot(g,n))),tl=V.len(t),d=tl>.1?V.mul(t,1/tl):[1,0,0],sd=V.cross(n,d),off=(k-(lanes-1)/2)*(.34+.006*f);
  let p=V.add(V.add(w.p,d,.2),sd,off+gs()*.06),m=n,run=0,at=null;for(let q=0;q<30&&run<4;q++){p=V.add(p,d,.18);const o=this.whole(p);if(Math.abs(o.e)>1.6)break;p=V.add(p,o.n,-o.e);if(Math.abs(this.sG(p))<.13){if(!run++){at=p;m=o.n}}else run=0}if(run<4){w.q=0;return}p=at
  this.lay(p,m,.14+.03*Math.sqrt(f),130,d,.3);const Ws=w.ways=w.ways||[];let W=Ws[k]=Ws[k]||[];if(W.length&&V.len(V.sub(W[0],p))>1.2)W=Ws[k]=[];const m0=Math.min(w.q,1.6);w.q=0;if(W.length>12&&rnd()<.06){this.bead(W[rnd(2,W.length-4)|0],Math.min(.22,m0*.4))}this.bead(p,m0,W,w.sd+k*.35)}
};
