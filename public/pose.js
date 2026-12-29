// How the body carries itself: balance, recoil, flinching, guarding a wound, going limp. Mixed into Sim.
import {V,clamp,noise,VO,NX,NY,H,LX,LY,LZ,LL} from './sim.js';
const ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const NK=.5,S0=40,S1=49.5,BASE=[0,40.5,-2],EV=[0,9.1/9.5,.8/9.5]; // tilt of the slices; where the neck starts and the skull begins; the spine between
const CHIN=[[0,46.4,8.6],[2.4,46.8,8.2],[-2.4,46.8,8.2],[4,48,6],[-4,48,6],[5,50,2.5],[-5,50,2.5],[0,49.5,9.8]];
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const spin=(d,u,a)=>{const c=Math.cos(a),s=Math.sin(a),k=(u[0]*d[0]+u[1]*d[1]+u[2]*d[2])*(1-c);return[d[0]*c+(u[1]*d[2]-u[2]*d[1])*s+u[0]*k,d[1]*c+(u[2]*d[0]-u[0]*d[2])*s+u[1]*k,d[2]*c+(u[0]*d[1]-u[1]*d[0])*s+u[2]*k]};
const AZ=-1; // the turning axis runs through the spine, x = 0, z = -1
export const pose={
 freshPose(){const s=()=>({x:0,v:0});this.po={lx:s(),lz:s(),tw:s(),hy:s(),hp:s(),hr:s(),sh:s(),side:0,wy:30,guard:0,jolt:0,limp:0,shake:0,look:0,nk:1,tk:1,fx:0,fz:0,tear:0,set:{hp:0,hr:0,hy:0,lx:0,lz:0},gv:-1,wait:0}},
 // what still holds the head up: flesh around the neck and the spine inside it. Counted from the volume itself
 brace(){const P=this.po,G=this.G,G0=this.G0,A=this.A,A0=this.A0;let worst=1,wy=45,fx=0,fz=0,bone=1,trunk=1;
  for(let y=42.6;y<48.2;y+=.675){const j=Math.floor((y-VO[1])/H);let a=0,b=0,c=0,d=0,mx=0,mz=0;for(let k=20;k<98;k+=2)for(let i=74;i<142;i+=2){const q=i+NX*(j+NY*k);if(G0[q]>0)continue;const x=VO[0]+(i+.5)*H,Z=VO[2]+(k+.5)*H;if(y>46&&Z>3.2)continue;b++;const ok=G[q]<0&&!this.L[q];if(ok)a++;else{mx+=x;mz+=Z-AZ}
    if(Math.abs(x)<2.6&&Z<.8&&A0[q*4]<118){d++;if(A[q*4]<128&&ok)c++}}
   const f=a/Math.max(1,b);if(f<worst){worst=f;wy=y;const n=Math.max(1,b-a);fx=mx/n;fz=mz/n}if(d>6)bone=Math.min(bone,c/d)}
  for(let y=9;y<38;y+=2.7){const j=Math.floor((y-VO[1])/H);let a=0,b=0;for(let k=8;k<124;k+=4)for(let i=40;i<176;i+=4){const q=i+NX*(j+NY*k);if(G0[q]>0)continue;b++;if(G[q]<0&&!this.L[q])a++}trunk=Math.min(trunk,a/Math.max(1,b))}
  P.flesh=worst;P.wk=wy;P.bone=bone;P.fx=fx;P.fz=fz;P.trunk=trunk},
 // flesh stretched past its limit by the temporary cavity doesn't spring back
 strain(p,R){const P=this.po;if(p[1]>41&&p[1]<50&&Math.abs(p[0])<8)P.tear=Math.min(1,P.tear+R*R/3600)},
 part(){const P=this.po;if(this.vit.severed||P.off)return;P.off=1;this.cutDir=[1,0,0];const y=clamp(P.wk,42.8,45.6);this.plane(0,[0,1,0],y,[1,0,0],-13,13);this.jets();this.relabel=true;this.ev.push(['slice']);P.fall=.4},
 // the chest turns about the spine, a little more with height
 phi(y){const P=this.po;return P?P.tw.x*ss(6,34,y):0},
 rotY(d,a){const c=Math.cos(a),s=Math.sin(a);return[d[0]*c+d[2]*s,d[1],-d[0]*s+d[2]*c]},
 // The neck is a curved column. Slices through it are tilted so that they pass behind the jaw: everything from there up is
 // skull, face and jaw and only ever moves as one solid piece. Below, each slice takes its share of the head's rotation
 // and sits on the end of the ones under it, so the neck keeps its length.
 // the tops of the shoulders and the chest are not neck, so the level drops off quickly towards them
 lvl(p){const x=Math.max(0,Math.abs(p[0])-5),z=Math.max(0,p[2]-3.5);return p[1]+NK*(p[2]-AZ)-.13*x*x-.8*z*clamp((44-p[1])/3,0,1)},
 share(s){const t=clamp((s-S0)/(S1-S0),0,1);return .5*t+.5*t*t*(3-2*t)},
 column(){const P=this.po,a=P.hp.x+(P.tr||0),b=P.hr.x,c=P.hy.x,o=this.col;if(o&&o.a==a&&o.b==b&&o.c==c)return o;
  const h=[Math.sin(a/2),0,0,Math.cos(a/2)],r=[0,0,Math.sin(b/2),Math.cos(b/2)],y=[0,Math.sin(c/2),0,Math.cos(c/2)],q=qm(y,qm(r,h)),m=Math.hypot(q[0],q[1],q[2]),T=2*Math.atan2(m,q[3]),u=m>1e-7?[q[0]/m,q[1]/m,q[2]/m]:[1,0,0],k=new Float32Array(51);
  let x=[...BASE];for(let i=0;i<=16;i++){k.set(x,i*3);if(i<16)x=V.add(x,spin(EV,u,T*this.share(S0+(i+.5)*(S1-S0)/16)),(S1-S0)/16)}return this.col={a,b,c,u,T,k}},
 knot(C,s){const f=clamp((s-S0)/(S1-S0),0,1)*16,i=Math.min(15,f|0),t=f-i,k=C.k,j=i*3;return[k[j]+(k[j+3]-k[j])*t,k[j+1]+(k[j+4]-k[j+1])*t,k[j+2]+(k[j+5]-k[j+2])*t]},
 bend(p){const s=this.lvl(p);if(s<=S0)return p;const C=this.column(),e=Math.min(s,S1);return V.add(this.knot(C,e),spin(V.sub(p,V.add(BASE,EV,e-S0)),C.u,C.T*this.share(e)))},
 slice(q,C,s){return V.add(V.add(BASE,EV,s-S0),spin(V.sub(q,this.knot(C,s)),C.u,-C.T*this.share(s)))},
 // taken as part of the neck or trunk, never the head
 trunkPt(q,C){if(this.lvl(q)<=S0)return q;let l=S0,r=S1;for(let i=0;i<11;i++){const m=(l+r)/2;if(this.lvl(this.slice(q,C,m))>m)l=m;else r=m}return this.slice(q,C,(l+r)/2)},
 // a hanging head can share space with the shoulders below it: whichever is solid there wins
 unbend(q){const C=this.column();if(q[1]<28||C.T<1e-4)return q;const b=this.trunkPt(q,C),h=this.slice(q,C,S1);return this.lvl(h)>=S1&&Math.hypot(h[0],h[1]-57,h[2]-.5)<16&&(this.lvl(b)>S1-.6||this.sG(h)<this.sG(b))?h:b},
 // the chin comes to rest on the chest, not in it
 chin(){const P=this.po,h=P.hp.x,r=P.hr.x;if(Math.hypot(h,r)<.35||this.pieces.length>1&&this.headPiece())return;const hits=()=>{const C=this.column();for(const p of CHIN){const b=this.trunkPt(this.bend(p),C);if(this.lvl(b)<S0+3&&this.sG(b)<.15)return true}return false};if(!hits())return;let l=.3,u=1;for(let i=0;i<6;i++){const m=(l+u)/2;P.hp.x=h*m;P.hr.x=r*m;if(hits())u=m;else l=m}P.hp.x=h*l;P.hr.x=r*l;if(P.hp.v*h>0)P.hp.v*=-.15;if(P.hr.v*r>0)P.hr.v*=-.15},
 // directions: out to the world, and back. y is the height, s the level along the neck
 out(d,y,s=y){const C=this.column();return this.rotY(spin(d,C.u,C.T*this.share(s)),this.phi(y))},
 back(d,y,s=y){const C=this.column();return spin(this.rotY(d,-this.phi(y)),C.u,-C.T*this.share(s))},
 poseQ(p){const C=this.column(),t=C.T*this.share(this.lvl(p))/2,s=Math.sin(t),a=this.phi(p[1])/2;return qm([0,Math.sin(a),0,Math.cos(a)],[C.u[0]*s,C.u[1]*s,C.u[2]*s,Math.cos(t)])},
 // elastic displacement, smoothly interpolated
 dispAt(p){const x=clamp((p[0]-VO[0])/LL,0,LX-1.001),y=clamp((p[1]-VO[1])/LL,0,LY-1.001),z=clamp((p[2]-VO[2])/LL,0,LZ-1.001),i=x|0,j=y|0,k=z|0,a=x-i,b=y-j,c=z-k,U=this.U,o=[0,0,0];
  for(let q=0;q<8;q++){const w=(q&1?a:1-a)*(q&2?b:1-b)*(q&4?c:1-c),n=(i+(q&1)+LX*(j+(q>>1&1)+LY*(k+(q>>2))))*4;o[0]+=U[n]*w;o[1]+=U[n+1]*w;o[2]+=U[n+2]*w}return o},
 // rest position <-> world position of the main piece
 // the trunk leans from the base like a bent rod: curved up to the shoulders, straight above them, so neck and head ride along unbent
 lean(p){const P=this.po,lx=P.lx.x,lz=P.lz.x,h=p[1]-4;if(h<=0||!lx&&!lz)return p;const T=33,e=Math.min(h,T),b=e*e/(2*T)+(h-e),s=e/T,q=e*e*e/(6*T*T)+(h-e)/2;return[p[0]+lx*b,p[1]-(lx*p[0]+lz*(p[2]-AZ))*s-(lx*lx+lz*lz)*q,p[2]+lz*b]},
 upright(q){let g=q;for(let i=0;i<7;i++){const l=this.lean(g);g=[g[0]+q[0]-l[0],g[1]+q[1]-l[1],g[2]+q[2]-l[2]]}return g},
 posed(p){const u=this.dispAt(p),q=this.lean(this.bend([p[0]+u[0],p[1]+u[1],p[2]+u[2]])),r=this.rotY([q[0],0,q[2]-AZ],this.phi(q[1]));return[r[0],q[1],r[2]+AZ]},
 rest(w){const r=this.rotY([w[0],0,w[2]-AZ],-this.phi(w[1])),q=this.unbend(this.upright([r[0],w[1],r[2]+AZ]));const u=this.dispAt(q);return V.sub(q,this.dispAt(V.sub(q,this.dispAt(V.sub(q,u)))))},
 // the head's place as a matrix, from posed space back to rest
 headMat(){const f=p=>{const q=this.lean(this.bend(p)),r=this.rotY([q[0],0,q[2]-AZ],this.phi(q[1]));return[r[0],q[1],r[2]+AZ]},o=[0,55,1],w=f(o),X=[0,1,2].map(a=>{const e=[...o];e[a]+=4;return V.mul(V.sub(f(e),w),.25)}),[a,b,c]=X,bc=V.cross(b,c),ca=V.cross(c,a),ab=V.cross(a,b),d=1/V.dot(a,bc),R=[V.mul(bc,d),V.mul(ca,d),V.mul(ab,d)];
  return[R[0][0],R[1][0],R[2][0],0,R[0][1],R[1][1],R[2][1],0,R[0][2],R[1][2],R[2][2],0,o[0]-V.dot(R[0],w),o[1]-V.dot(R[1],w),o[2]-V.dot(R[2],w),1]},
 // a push from a bullet, ball or blast. J in N s, applied at rest position p along world direction d
 shove(p,d,J){const P=this.po;if(!P)return;const h=Math.max(0,p[1]-4)/100,k=J*h/4.8;P.lx.v+=d[0]*k*1.5;P.lz.v+=d[2]*k*1.5;P.tw.v+=clamp((d[0]*(p[2]-AZ)-d[2]*p[0])*J*.0042,-4,4);
  if(p[1]>42){const y=(p[1]-46)/100,s=1+1.6*(1-P.nk),c=v=>clamp(v*s,-15,15);P.hp.v+=c(d[2]*J*y*13);P.hr.v+=c(-d[0]*J*y*13);P.hy.v+=c((d[0]*(p[2]-AZ)-d[2]*p[0])*J*.10)}},
 // remember where it hurts, to curl around it
 wince(p,k){const P=this.po;if(!P||this.alive===0)return;P.jolt=Math.min(1.4,P.jolt+k);P.guard=Math.min(1.3,P.guard+k*.8);P.side=clamp(p[0]/9,-1,1);P.wy=p[1];P.wz=p[2]},
 carry(dt){const P=this.po,v=this.vit;if(!P)return;const on=this.alive!==0,con=on&&!v.dead?v.con:0,gone=v.severed||v.brain>.10,t=v.sway,par=v.cord>27?1:0;
  P.jolt*=Math.exp(-dt*3.2);const hurt=Math.min(.55,(1-this.vol/5000)*1.5);P.guard=Math.max(on?hurt:0,P.guard-dt*.045);const tone=on?gone?0:ss(.12,.6,con):0;P.limp+=((on?1-tone:0)-P.limp)*(1-Math.exp(-dt*2.4));
  const N=(f,a,b)=>noise(t*f,a,b)-.5,g=Math.min(1,P.guard)*tone,j=Math.min(1,P.jolt)*tone,weak=tone*(1-ss(.45,.95,con)),L=P.limp;
  // where the head wants to look
  let ly=0,lp=0;if(this.look&&tone>.4){const d=V.sub(this.look,[0,56,0]);if(d[2]>-30){ly=clamp(Math.atan2(d[0],Math.max(d[2],8)),-1,1)*.55;lp=clamp(Math.atan2(d[1],Math.hypot(d[0],d[2])),-.5,.5)*.45}}
  const low=P.wy<40?1:0;
  const T={
   lx:N(.21,1,2)*.030*tone+N(.55,3,3)*.10*weak+P.side*(.055*g*low-.13*j)+L*.05*(P.side||.6),
   lz:N(.17,5,1)*.026*tone+N(.48,8,2)*.09*weak+.095*g*low-.10*j*((P.wz??1)>-2?1:-1.2)+L*.115,
   tw:ly*.38*tone+N(.13,2,9)*.10*tone+P.side*(.13*g*low-.20*j)*(par?.4:1),
   hy:ly*.72*tone+N(.19,7,4)*.16*tone+P.side*(.24*g*low-.30*j)+N(.7,1,8)*.3*weak,
   hp:-lp*tone+N(.23,4,6)*.07*tone+.26*g*low-.24*j+.10*weak+L*.29,
   hr:N(.16,6,6)*.08*tone-P.side*.10*g+L*.13*(P.side||.8),
   sh:.10*tone+1.15*g+1.3*j-.35*L+(v.rate>20?.25*Math.sin(v.br*6.283)*tone:0)};
  // muscle tone holds the pose; without it only the spine and the flesh do
  // the neck and the trunk only push back as hard as what is left of them. Gravity does the rest
  P.wait-=dt;if(P.gv!=this.gver&&P.wait<0&&!this.job&&!this.pieces.some((q,i)=>i&&i==this.headPiece())){P.gv=this.gver;P.wait=.08;this.brace()}
  const spine=clamp(((P.bone??1)-.25)/.6,0,1),flesh=clamp(((P.flesh??1)-.12)/.75,0,1)*(1-P.tear),hold=flesh*(.40+.60*spine);P.nk+=(hold-P.nk)*(1-Math.exp(-dt*9));P.tk+=(clamp(((P.trunk??1)-.2)/.6,0,1)-P.tk)*(1-Math.exp(-dt*6));
  if(!P.off&&(P.flesh??1)*(1-P.tear*.75)<.34)this.part();
  const nk=P.nk,loose=1-nk,dir=Math.hypot(P.hp.x,P.hr.x)>.45?[-P.hr.x,P.hp.x].map(v=>v/Math.hypot(P.hp.x,P.hr.x)):Math.hypot(P.fx,P.fz)>.4?[P.fx,P.fz].map(v=>v/Math.hypot(P.fx,P.fz)):[P.side*.6,.8];
  // which way it goes: towards the side that is gone
  T.hp+=P.set.hp+loose*.42*dir[1];T.hr+=P.set.hr-loose*.42*dir[0];T.hy=T.hy*nk+P.set.hy;T.lx+=P.set.lx;T.lz+=P.set.lz;
  const K={lx:[95,11],lz:[95,11],tw:[80,11],hy:[70,12],hp:[90,13],hr:[90,13],sh:[130,16]},lim={lx:.20,lz:.20,tw:.42,hy:.75,hp:.60+.40*loose,hr:.40+.45*loose,sh:2.4};
  const n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;for(const k in T){const s=P[k],[a,c]=K[k],hd=k[0]=='h',tr=k=='lx'||k=='lz',m=(on?1-.72*L:.55)*(hd?.04+.96*nk*nk:tr?.15+.85*P.tk:1),q=(on?1-.60*L:.42)*(hd?.45+.55*nk:1),drop=(k=='hp'||k=='hr')?46*loose:tr?16*(1-P.tk):0;for(let i=0;i<n;i++){s.v+=((T[k]-s.x)*a*m+Math.sin(s.x)*drop-s.v*c*q)*h;s.x+=s.v*h;if(Math.abs(s.x)>lim[k]){s.x=clamp(s.x,-lim[k],lim[k]);s.v*=-.2}}
   // a weakened joint keeps part of every bend
   if(k=='hr'){const e=Math.hypot(P.hp.x,P.hr.x),M=.95;if(e>M){P.hp.x*=M/e;P.hr.x*=M/e;P.hp.v*=.6;P.hr.v*=.6}}
   if(hd&&loose>.08&&P.set[k]!==undefined){const x=s.x-T[k];if(Math.abs(x)>.05)P.set[k]=clamp(P.set[k]+x*Math.min(1,dt*3.2*loose),-lim[k],lim[k])}}
  this.chin();
  P.tr=P.shake*.013*Math.sin(t*57+1);P.shake=(g*.6+(v.con<.7?0:hurt))*tone;if(P.fall&&this.pieces.length>1){const i=this.headPiece();if(i){const q=this.pieces[i];q.w=[P.hp.v*.8+dir[1]*.9,P.hy.v*.5,P.hr.v*.8-dir[0]*.9];q.v=[-P.hr.v*9+dir[0]*22,8,P.hp.v*9+dir[1]*22];P.fall=0}}if(gone&&v.severed)P.hy.x*=Math.exp(-dt*2)},
 // lay the posture over the elastic motion. Returns nothing: it writes into U
 bear(i,x,y,z,j){const U=this.U,P=this.po;
  const sh=P.sh.x*clamp((y-24)/10,0,1)*clamp((44.5-y)/6,0,1)*clamp((Math.abs(x)-3)/8,0,1);if(sh){U[j+1]+=sh;U[j]-=Math.sign(x)*sh*.22;U[j+2]+=sh*.18}}
};
