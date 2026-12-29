// How the body carries itself: balance, recoil, flinching, guarding a wound, going limp. Mixed into Sim.
import {V,clamp,noise,VO,NX,NY,H,LX,LY,LZ,LL} from './sim.js';
const ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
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
 // turn about the spine at a given height: the chest a little, the head a lot
 phi(y){const P=this.po;return P?P.tw.x*ss(8,38,y)+P.hy.x*ss(41,51,y):0},
 rotY(d,a){const c=Math.cos(a),s=Math.sin(a);return[d[0]*c+d[2]*s,d[1],-d[0]*s+d[2]*c]},
 // the neck bends about its root: nod, then tilt
 neck(y){const k=clamp((y-41.5)/9,0,1);return k*k*(3-2*k)},
 nod(d,k,inv){const P=this.po,a=(P.hp.x+(P.tr||0))*k,b=P.hr.x*k,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);if(inv){const x=cb*d[0]+sb*d[1],y=-sb*d[0]+cb*d[1];return[x,ca*y+sa*d[2],-sa*y+ca*d[2]]}const y=ca*d[1]-sa*d[2],w=sa*d[1]+ca*d[2];return[cb*d[0]-sb*y,sb*d[0]+cb*y,w]},
 bend(p){const k=this.neck(p[1]);if(k<=0)return p;const r=this.nod([p[0],p[1]-44.5,p[2]-AZ],k);return[r[0],r[1]+44.5,r[2]+AZ]},
 unbend(q){const P=this.po;if(q[1]<30||Math.abs(P.hp.x)+Math.abs(P.hr.x)+Math.abs(P.tr||0)<1e-4)return q;const d=[q[0],q[1]-44.5,q[2]-AZ],at=k=>{const e=this.nod(d,k,1);return[e[0],e[1]+44.5,e[2]+AZ]};
  const h=at(1);if(h[1]>=50.5&&Math.hypot(h[0],h[1]-57,h[2]-.5)<16)return h;if(q[1]<=41.5)return q;let a=0,b=1;for(let i=0;i<9;i++){const k=(a+b)/2;if(this.neck(at(k)[1])>k)a=k;else b=k}return at((a+b)/2)},
 // directions: out to the world, and back
 out(d,y){return this.rotY(this.nod(d,this.neck(y)),this.phi(y))},
 back(d,y){return this.nod(this.rotY(d,-this.phi(y)),this.neck(y),1)},
 poseQ(y){const k=this.neck(y),P=this.po,q=(a,x,y,z)=>{const s=Math.sin(a/2);return[x*s,y*s,z*s,Math.cos(a/2)]},m=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];return m(q(this.phi(y),0,1,0),m(q(P.hr.x*k,0,0,1),q(P.hp.x*k,1,0,0)))},
 // elastic displacement, smoothly interpolated
 dispAt(p){const x=clamp((p[0]-VO[0])/LL,0,LX-1.001),y=clamp((p[1]-VO[1])/LL,0,LY-1.001),z=clamp((p[2]-VO[2])/LL,0,LZ-1.001),i=x|0,j=y|0,k=z|0,a=x-i,b=y-j,c=z-k,U=this.U,o=[0,0,0];
  for(let q=0;q<8;q++){const w=(q&1?a:1-a)*(q&2?b:1-b)*(q&4?c:1-c),n=(i+(q&1)+LX*(j+(q>>1&1)+LY*(k+(q>>2))))*4;o[0]+=U[n]*w;o[1]+=U[n+1]*w;o[2]+=U[n+2]*w}return o},
 // rest position <-> world position of the main piece
 posed(p){const u=this.dispAt(p),q=this.bend([p[0]+u[0],p[1]+u[1],p[2]+u[2]]),r=this.rotY([q[0],0,q[2]-AZ],this.phi(q[1]));return[r[0],q[1],r[2]+AZ]},
 rest(w){const r=this.rotY([w[0],0,w[2]-AZ],-this.phi(w[1])),q=this.unbend([r[0],w[1],r[2]+AZ]);const u=this.dispAt(q);return V.sub(q,this.dispAt(V.sub(q,this.dispAt(V.sub(q,u)))))},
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
  P.tr=P.shake*.013*Math.sin(t*57+1);P.shake=(g*.6+(v.con<.7?0:hurt))*tone;if(P.fall&&this.pieces.length>1){const i=this.headPiece();if(i){const q=this.pieces[i];q.w=[P.hp.v*.8+dir[1]*.9,P.hy.v*.5,P.hr.v*.8-dir[0]*.9];q.v=[-P.hr.v*9+dir[0]*22,8,P.hp.v*9+dir[1]*22];P.fall=0}}if(gone&&v.severed)P.hy.x*=Math.exp(-dt*2)},
 // lay the posture over the elastic motion. Returns nothing: it writes into U
 bear(i,x,y,z,j){const U=this.U,P=this.po,h=y-4;if(h>0){const lx=P.lx.x,lz=P.lz.x,b=h*h/72,s=h/36;U[j]+=lx*b;U[j+2]+=lz*b;U[j+1]-=(lx*x+lz*(z+1))*s*.9+(lx*lx+lz*lz)*b*h/90}
  const sh=P.sh.x*clamp((y-24)/10,0,1)*clamp((46-y)/7,0,1)*clamp((Math.abs(x)-3)/8,0,1);if(sh){U[j+1]+=sh;U[j]-=Math.sign(x)*sh*.22;U[j+2]+=sh*.18}}
};
