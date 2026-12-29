// Swung tools: bat, hammer, sledgehammer, axe. Mixed into Sim.
// Each is a mass on the end of an arm. It meets the gel, the gel pushes back, and the bone underneath holds until it doesn't.
import {V,clamp,noise,rnd,enc,NX,NY,NZ,VO,H} from './sim.js';
// m: mass that takes part in the blow, kg. v: speed, m/s. L: hand to head, cm. S: how much gel the face has to push, r: face radius, cm. hb: harm to the brain per joule once the skull is open
export const CLUB={
 bat:{name:'Baseball bat',m:.85,v:30,L:58,S:6.5,r:3.3,half:7,wide:1.25,hb:.00012,id:2,snd:'wood'},
 hammer:{name:'Claw hammer',m:.65,v:13,L:36,S:3.4,r:1.35,wide:.8,hb:.0004,id:3,snd:'tock'},
 sledge:{name:'Sledgehammer',m:3.9,v:11,L:78,S:5.1,r:2.9,wide:1.1,hb:.0003,id:4,snd:'tock'},
 axe:{name:'Axe',m:1.9,v:15.5,L:74,S:2.8,r:1.2,half:5,wide:.55,hb:.0003,id:5,snd:'tock'}};
const E=5.6,curve=u=>-(u/E)*(u/E)*1.1,START=-95;
// force in newtons that breaks the bone at a rest position, for a contact about 5 cm2 wide
function site(p){const[x,y,z]=p,ax=Math.abs(x);
 if(y>49.5){if(z>4&&y<57.5)return y>54.3?['Cheekbone',2300]:['Upper jaw',1800];return ax>5.8&&y<60?['Temple',3300]:['Skull',5000]}
 if(y>42)return z>2.4?['Jaw',2700]:['Neck',3700];
 if(y>36.5&&ax<3.2&&z<2.5)return['Neck',3700];
 if(ax>15.5)return y>34?['Shoulder',3500]:['Upper arm',4700];
 if(y>33.5&&z>1)return['Collarbone',1300];
 if(ax<2.8)return z>0?['Breastbone',3300]:['Spine',6300];
 if(z<-4&&y>23&&ax>5)return['Shoulder blade',2800];
 return y<8?['Hip',6000]:['Ribs',1900]}
export const club={
 // where the tool is at arc position s. x runs from the head to the hand, y is the way it travels
 clubAt(C,s){const a=Math.min(s,C.s0)/C.c.L,c=Math.cos(a),n=Math.sin(a),x=V.add(V.mul(C.h,c),C.d,-n),y=V.add(V.mul(C.d,c),C.h,n);return{x,y,o:V.add(V.add(V.add(C.w,C.h,C.c.L),x,-C.c.L),y,Math.max(0,s-C.s0))}},
 swing(k,hit,d,h){const c=CLUB[k],C={k,c,w:hit.w,h,d,s:START,s0:1e3,st:0,x:0,v:0,pk:0,F:0,J:0,t:0,blood:0};
  const pts=[];if(c.half)for(let u=-(k=='bat'?13:E);u<=(k=='bat'?24:E);u+=k=='bat'?2.4:1.1)pts.push([u,k=='axe'?curve(u):0]);else pts.push([0,0],[c.r*.9,-.05],[-c.r*.9,-.05]);
  // walk the swing until some part of the head touches the body or what it wears
  let f=null;for(let s=-30;s<6&&!f;s+=.4){const A=this.clubAt(C,s);for(const[u,e]of pts){const q=V.add(V.add(A.o,A.x,u),A.y,e);for(let i=0;i<this.pieces.length;i++){const p=this.toLocal(i,q),j=this.ix(p);const g=(this.vk||this.hk)&&this.cover(p,i);if(g||j>=0&&this.L[j]==i&&this.sG(p)<0){f={s,u,e,p,i,g,q};break}}if(f)break}}
  f=f||{s:0,u:0,e:0,p:hit.p,i:hit.i,g:null,q:hit.w};C.s0=f.s;C.f=f;const A=this.clubAt(C,f.s);this.toWorld(f.i,f.p);C.dl=V.norm(this.dirLocal(f.i,A.y));C.hl=V.norm(this.dirLocal(f.i,A.x));C.dw=A.y;this.club=C;this.ev.push(['swing',{bat:.6,hammer:.45,sledge:1,axe:.8}[k],+(Math.log(5)/.8*-START/(c.v*100)/.70).toFixed(2)])},
 meetClub(C){const{f,c}=C,d=C.dl;C.st=1;C.v=c.v*100;C.E=.5*c.m*c.v*c.v;let t=0;if(f.g)for(;t<4&&!(this.ix(V.add(f.p,d,t))>=0&&this.sG(V.add(f.p,d,t))<0);t+=.1);C.gap=t;C.s1=V.add(f.p,d,t);C.hard=f.g=='plate'||f.g=='helmet';C.cut=C.k=='axe'&&!f.g;
  // first bone straight ahead, looking across the width of the face
  let tb=99,bp=null;for(const u of c.half?[-4,-2,0,2,4]:[-c.r*.6,0,c.r*.6])for(let l=0;l<7&&l<tb;l+=.12){const p=V.add(V.add(C.s1,C.hl,u),d,l),q=this.ix(p);if(q>=0&&this.L[q]==f.i&&this.A[q*4]<126){tb=l;bp=p;break}}
  C.tb=tb;C.bp=bp;C.site=bp?site(bp):null;C.lim=bp?C.site[1]*c.wide*(f.g=='soft'?1.35:1):1e9;
  this.ev.push([f.g?'armor':C.cut?'stab':'hitflesh',f.g||.9,clamp(C.E/300,.3,1)]);if(C.hard||tb<1.4)this.ev.push([c.snd,clamp(C.E/250,.4,1)])},
 stepClub(dt){const C=this.club;if(!C)return;const c=C.c;C.t+=dt;
  if(C.st==0){const f=clamp((C.s-START)/(C.s0-START),0,1);C.s+=c.v*100*(.2+.8*f)*dt;if(C.s>=C.s0){const over=(C.s-C.s0)/(c.v*100);C.s=C.s0;this.meetClub(C);dt=Math.min(dt,over)}else return}
  if(C.st==1){const v0=C.v,n=Math.max(1,Math.ceil(dt/4e-5)),h=dt/n;let F=0;for(let i=0;i<n&&C.st==1;i++){
    if(C.cut){if(!C.nx||C.x>C.nx){C.nx=C.x+.1;let g=0,b=0;for(let u=-5.2;u<=5.3;u+=.7){const q=this.ix(this.edgeAt(C,u,C.x));if(q<0||this.L[q]!=C.f.i||this.G[q]>0)continue;this.A[q*4]<128?b++:g++}C.R=(g*150+b*1450)*.7+C.x*45;C.bn=Math.max(C.bn||0,b)}F=C.R}
    else{const x=Math.max(0,C.x-C.gap);const Sx=c.S+(C.f.g=='soft'?3.5:0);F=Sx*(45*Math.pow(x,1.5)+14*C.v/100);if(C.hard)F+=9000*C.x;else if(C.f.g)F+=c.S*30*Math.min(C.x,1.5);
     // bone: stiff, then gone
     const y=x-C.tb*.7;if(y>0&&!C.hard){if(!C.broke){const B=15000*y;if(B>C.lim){C.broke=1;C.Eb=.5*c.m*(C.v/100)**2;F+=C.lim;this.ev.push(['bone',clamp(.5+C.lim/6000,.5,1)])}else F+=B}else F+=C.lim*(C.s1[1]>49.5?.85:.32)}}
    C.F=Math.max(C.F,F);C.v-=F/c.m*100*h;C.x+=Math.max(0,C.v)*h;if(C.v<=0||C.x>(C.cut?13:9)){C.v=0;C.st=2;C.t=0}}
   C.pk=C.x;const dJ=c.m*(v0-C.v)/100;C.J+=dJ;const i=C.f.i,w=V.add(C.s1,C.dl,.6),s2=c.half&&!C.cut?50:C.k=='sledge'?34:16,g=C.cut?11:23*(s2<40?1.5:1);if(i){const P=this.pieces[i];P.v=V.add(P.v,C.dw,Math.min(dJ*1e5/P.m,c.v*90));P.w=V.add(P.w,[rnd(-1,1),rnd(-1,1),rnd(-1,1)],dJ*.5)}this.kick(w,i,(e,l)=>V.mul(C.dl,dJ*g*Math.exp(-l*l/s2)),13);
   if(C.cut&&(C.x>(C.cx||0)+.8||C.st==2)){C.cx=C.x;this.chop(C)}
   C.s=C.s0+(C.hard?Math.min(C.x,.35):C.x);if(C.st==2)this.landed(C);return}
  if(C.st==2){if(!C.cut){const r=C.hard?.1:Math.min(C.x,(C.dn||0)*.75+.15);C.x=r+(C.x-r)*Math.exp(-dt*20);C.s=C.s0+(C.hard?Math.min(C.x,.35):C.x)}if(C.t>(C.cut?.5:.14)){C.st=3;C.v=C.cut?25:60;C.t=0;if(C.cut)this.drawn(C)}return}
  C.v+=(C.cut&&C.s>C.s0-1?160:900)*dt;C.s-=C.v*dt;if(C.x>0)C.x=Math.max(0,C.s-C.s0);if(C.s<START*.8)this.club=null},
 edgeAt(C,u,X){return V.add(V.add(C.s1,C.hl,u-C.f.u),C.dl,X+curve(u)-C.f.e)},
 // the wedge an axe leaves
 chop(C){const X=C.x,p=V.add(V.add(C.s1,C.hl,-C.f.u),C.dl,-C.f.e),h=C.hl,d=C.dl,n=V.cross(h,d),m=V.add(p,d,X/2),R=[0,1,2].map(a=>Math.abs(h[a])*6.2+Math.abs(d[a])*(X/2+1.6)+Math.abs(n[a])*1.2);
  this.box(V.sub(m,R),V.add(m,R),(i,x,y,z)=>{if(this.L[i]!=C.f.i)return;const q=[x-p[0],y-p[1],z-p[2]],u=V.dot(q,h),l=V.dot(q,d);if(Math.abs(u)>E+.4)return;const e=X+curve(u)-l;if(e<-.5||l<-1.6)return;const t=Math.abs(V.dot(q,n)+(noise(x*.8,y*.8,z*.8)-.5)*.10),c=Math.min(.13+.068*Math.max(0,e)-t,E-Math.abs(u),e);if(c<-.5)return;if(c>this.G[i])this.G[i]=c;const k=enc(c);for(let j=0;j<3;j++)if(k>this.A[i*4+j])this.A[i*4+j]=k})},
 // press a patch of the body inwards for good: every layer under it moves along, less and less with depth
 dent(i,p,d,R,D,tb,ax,len){const deep=tb+1+Math.abs(D)*3.2,c=V.add(p,d,deep/2-1),r=R+(len||0),lo=[],hi=[],N=[NX,NY,NZ];for(let a=0;a<3;a++){const e=Math.abs(d[a])*(deep/2+1.5)+r*Math.sqrt(Math.max(0,1-d[a]*d[a]))+.3;lo.push(clamp(Math.floor((c[a]-e-VO[a])/H),1,N[a]-3));hi.push(clamp(Math.ceil((c[a]+e-VO[a])/H),2,N[a]-2))}
  const m=[0,1,2].map(a=>hi[a]-lo[a]),P=[0,1,2].map(a=>Math.max(0,lo[a]-Math.ceil(Math.abs(D)/H*1.3)-2)),Q=[0,1,2].map(a=>Math.min(N[a],hi[a]+Math.ceil(Math.abs(D)/H*1.3)+2)),w=[0,1,2].map(a=>Q[a]-P[a]),g=new Float32Array(w[0]*w[1]*w[2]),b=new Uint8Array(g.length*3),{G,A,L}=this;
  for(let z=0,k=0;z<w[2];z++)for(let y=0;y<w[1];y++)for(let x=0,j=P[0]+NX*(P[1]+y+NY*(P[2]+z));x<w[0];x++,j++,k++){g[k]=G[j];b[k*3]=A[j*4];b[k*3+1]=A[j*4+1];b[k*3+2]=A[j*4+2]}
  const wx=w[0],wxy=w[0]*w[1],[dx,dy,dz]=d,ux=len?ax[0]:0,uy=len?ax[1]:0,uz=len?ax[2]:0,R2=R*R;
  for(let z=lo[2];z<hi[2];z++)for(let y=lo[1];y<hi[1];y++){const Y=VO[1]+(y+.5)*H,Z=VO[2]+(z+.5)*H,qy=Y-p[1],qz=Z-p[2];for(let x=lo[0],j=x+NX*(y+NY*z);x<hi[0];x++,j++){const X=VO[0]+(x+.5)*H,qx=X-p[0],l=qx*dx+qy*dy+qz*dz;if(l>deep||l<-3+Math.min(0,D)*1.2)continue;let ex=qx-dx*l,ey=qy-dy*l,ez=qz-dz*l;
   if(len){const u=clamp(ex*ux+ey*uy+ez*uz,-len,len);ex-=ux*u;ey-=uy*u;ez-=uz*u}const f=(ex*ex+ey*ey+ez*ez)/R2;if(f>=1||L[j]!=i)continue;
   const s=D*Math.pow(1-f,1.6)*(l<tb+1?1:1-(l-tb-1)/(Math.abs(D)*3.2))*(1+.5*(noise(X*.7,Y*.7,Z*.7)-.5));if(Math.abs(s)<.02)continue;
   const u=clamp(x-dx*s/H-P[0],0,w[0]-1.01),v=clamp(y-dy*s/H-P[1],0,w[1]-1.01),t=clamp(z-dz*s/H-P[2],0,w[2]-1.01),a0=u|0,b0=v|0,c0=t|0,fu=u-a0,fv=v-b0,ft=t-c0,k=a0+wx*b0+wxy*c0;
   let o=0,o0=0,o1=0,o2=0;for(let n=0;n<8;n++){const W=(n&1?fu:1-fu)*(n&2?fv:1-fv)*(n&4?ft:1-ft),m=k+(n&1)+(n&2?wx:0)+(n&4?wxy:0),m3=m*3;o+=g[m]*W;o0+=b[m3]*W;o1+=b[m3+1]*W;o2+=b[m3+2]*W}
   G[j]=Math.max(G[j]>0&&D>0?G[j]:-9,o);A[j*4]=o0;A[j*4+1]=o1;A[j*4+2]=o2}}
  this.touch('G',lo,hi);this.touch('A',lo,hi)},
 // a bullet through bone: the harder it hits, the further the bone breaks up. A long bone shatters along its shaft
 snap(i,p,E,rb){if(E<40)return;const long=Math.abs(p[0])>14.5&&p[1]<37,head=p[1]>50,R=clamp((.8+Math.sqrt(E)*.052)*(head?.55:1)+rb,1,long?5.2:3.8),ry=long?1.45:1,lo=[p[0]-R,p[1]-R*ry,p[2]-R],hi=[p[0]+R,p[1]+R*ry,p[2]+R],w=(long?.34:.22)*clamp(Math.sqrt(E)/45,.5,1.15);
  this.box(lo,hi,(j,x,y,z)=>{if(this.L[j]!=i||this.A[j*4]>=150)return;const f=Math.hypot(x-p[0],(y-p[1])/ry,z-p[2])/R;if(f<1)this.frac(j,x,y,z,f,w)});if(!this.dry&&E>300)this.stain(p,R*.55,0,.6,.8)},
 // the brain can't be squeezed, so a cavity inside the closed skull loads all of it at once.
 // E: joules left inside. Cracks run out over the vault from both holes; past a point the far side opens
 inSkull(p){return Math.hypot(p[0]/7,(p[1]-58)/7.6,(p[2]-.5)/8.8)<1},
 crackLine(i,u,t,len,w,rip){const C=[0,57.5,.3],{A,A0,G,L}=this;let s=0,n=0,on=0,r1=0,w0=0,gap=0;while(s<len&&n++<140){let r=0;for(let q=13.5;q>4;q-=.12){const j=this.ix(V.add(C,u,q));if(j>=0&&A0[j*4]<126){r=q;break}}const gone=!r||r1&&r<r1-1.4;if(gone){if(++gap>12)return;r=r1||9.5}else{r1=r;on=1;gap=0}const p=V.add(C,u,r);if(p[1]<50.5||p[1]<57&&p[2]>5.5)return;const k=Math.max(.165,w*(1-.4*s/len));if(!gone&&!this.dry&&n%3==0)this.stain(p,.62,0,.42*(1-.6*s/len),.3);
   if(!gone)this.box(V.add(p,[-1,-1,-1]),V.add(p,[1,1,1]),(j,x,y,z)=>{if(L[j]!=i)return;const q=[x-C[0],y-C[1],z-C[2]],l=V.dot(q,u);if(l>r+.7||l<r-1.1)return;const e=V.len(V.add(q,u,-l)),c=enc(k-e);if(c>A[j*4])A[j*4]=c;if(rip&&s<rip){const g=k*1.1-e;if(g>G[j]){G[j]=g;const o=enc(g);A[j*4+1]=Math.max(A[j*4+1],o);A[j*4+2]=Math.max(A[j*4+2],o)}}});
   const d=.19,jag=n%5==0?rnd(-.4,.4)-w0*.8:0;if(n%5==0)w0=w0*.2+jag;t=V.add(t,V.cross(u,t),(noise(p[0]*.5+len,p[1]*.5,p[2]*.5)-.5)*.09+jag);u=V.norm(V.add(u,t,d/r));t=V.norm(V.add(t,u,-V.dot(t,u)));if(on)s+=d}},
 burst(i,E,ent,exit,d){if(E<90)return;const C=[0,57.5,.3],far=exit||V.add(ent,d,14),n=clamp(2+E/110|0,2,13),v=this.vit;
  for(const[p,m]of[[ent,Math.ceil(n*.45)],[far,exit?n-Math.ceil(n*.45):Math.floor(n*.3)]]){const u=V.norm(V.sub(p,C)),a=V.norm(V.cross(u,[.3,.1,.95])),b=V.cross(u,a),h=rnd(6.28);for(let k=0;k<m;k++){const f=h+(k+rnd(-.25,.25))/m*6.283;const t=V.add(V.mul(a,Math.cos(f)),b,Math.sin(f)),L=clamp(rnd(2.5,5)+E*rnd(.006,.014),2.5,18),w=clamp(.19+E*.00004,.19,.30),z=E>600&&k%2==0?clamp(E/500,1,5):0;this.late.push(()=>this.crackLine(i,u,t,L,w,z))}}
  this.ev.push(['bone',1]);if(E<650||!exit)return;
  // blown open: a ragged hole in the bone and scalp, plates around it lifted outwards
  const R=clamp(1.1+(E-650)/520,1.1,5.2),x=exit,n0=V.norm(V.sub(x,C)),q=V.add(x,n0,-.6);
  this.box(V.add(q,[-R*1.5,-R*1.5,-R*1.5]),V.add(q,[R*1.5,R*1.5,R*1.5]),(j,X,Y,Z)=>{if(this.L[j]!=i)return;const w=[X-q[0],Y-q[1],Z-q[2]],l=V.dot(w,n0),e=V.len(V.add(w,n0,-l));if(l<-R*.9)return;const c=R*(.55+.75*noise(X*.55+E,Y*.55,Z*.55))+(noise(X*1.7,Y*1.7,Z*1.7)-.5)*.9-Math.hypot(e,Math.min(0,l)*1.1);if(c>this.G[j])this.G[j]=c;const o=enc(c),k=j*4;for(let a=0;a<3;a++)if(o>this.A[k+a])this.A[k+a]=o});
  this.late.unshift(()=>this.dent(i,V.add(x,n0,-.2),V.mul(n0,-1),R*1.9,-clamp(R*.22,.25,.9),1,n0,0));if(!this.dry)this.stain(q,R*1.5,0,.8,.8);
  const w=this.toWorld(i,x),dw=this.dirWorld(i,n0);this.spray(w,dw,30+R*26,80,750,.55,.16);this.gelbits(w,dw,14+R*16|0,520);for(let k=0;k<4+R*5;k++)this.spawn(w,V.mul(V.norm(V.add(dw,[rnd(-.6,.6),rnd(-.6,.6),rnd(-.6,.6)])),rnd(120,700)),rnd(.12,.42),2);const k=this.wound(i,V.add(q,n0,.2),n0,6+R*4,400);if(k)k.k=400;this.leak(5+R*3,500);if(this.alive!==0){v.hb+=clamp((E-650)/6000,0,.4);v.trauma=1.6}},
 // skin caught between a hard face and bone splits
 rip(i,p,d,ax,len,dep,w){const n=V.cross(ax,d),r=len/2+1;this.box(V.add(p,[-r,-r,-r]),V.add(p,[r,r,r]),(j,x,y,z)=>{if(this.L[j]!=i)return;const q=[x-p[0],y-p[1],z-p[2]],u=V.dot(q,ax),l=V.dot(q,d);if(l<-1.4||l>dep)return;const k=1-(2*u/len)**2;if(k<=0)return;const t=Math.abs(V.dot(q,n)+(noise(u*1.1+p[0],p[1],3)-.5)*.9+(noise(u*3.1,p[0],p[1])-.5)*.3),c=w*k*(1-.6*Math.max(0,l)/dep)-t;if(c<-.4)return;if(c>this.G[j])this.G[j]=c;const e=enc(c);if(e>this.A[j*4+1])this.A[j*4+1]=e;if(e>this.A[j*4+2])this.A[j*4+2]=e})},
 landed(C){const{c,f}=C,i=f.i,d=C.dl,s=C.s1,on=this.alive!==0,back=V.mul(d,-1),g=f.g,E0=C.E,v=this.vit,head=s[1]>49.5||s[1]>44&&s[2]>2.4,through=g=='helmet'?.30:g=='plate'?.10:g=='soft'?.8:1,w=this.toWorld(i,s);let broke=C.broke;
  if(C.hard){const F=C.F*(g=='helmet'?.16:.07);if(C.bp&&F>C.lim)broke=C.Eb=E0*.12;this.hole({p:f.p,d,r:-(C.k=='bat'?.7:1),k:g,i,blood:0,t:this.t})}else if(g&&C.k=='axe')this.hole({p:f.p,d,r:.45,k:g,i,blood:.2,t:this.t});
  if(!i){this.shove(s,C.dw,C.J*1.15);this.wince(s,.4+.6*through)}if(on&&!i){this.hurt(.35+.6*through);v.flinch=1}this.relabel=true;
  C.dn=0;if(!C.cut){const eb=broke?C.Eb||0:0,R=c.r+(c.half?1.2:.5),bare=C.tb<1.7;
   if(broke){const D=clamp((C.k=='bat'?.35:.5)+eb*(C.k=='hammer'?.016:.0036),.3,C.k=='bat'?1.5:2)*(g?.4:1);C.dn=D;this.shatter(C.bp,clamp(1.9+Math.sqrt(eb)*(c.half?.20:.20),2,5));this.dent(i,s,d,R*(C.k=='hammer'?1.35:1.6),D,C.tb,C.hl,c.half&&C.k=='bat'?3.2:0);this.stain(C.bp,R+1.4,0,.62,.8);
    if(['Skull','Temple'].includes(C.site[0])){const u=V.norm(V.sub(C.bp,[0,57.5,.3])),e=V.norm(V.cross(u,[.3,.1,.95])),q=V.cross(u,e),m=clamp(1+eb/70|0,1,5),h=rnd(6.28);for(let k=0;k<m;k++){const z=h+(k+rnd(-.2,.2))/m*6.283;this.crackLine(i,u,V.add(V.mul(e,Math.cos(z)),q,Math.sin(z)),clamp(3+eb*rnd(.015,.035),3,14),.2,0)}}}
   if(!g&&bare&&C.F>1500){const len=C.k=='bat'?rnd(3.4,5.4):C.k=='sledge'?rnd(4,5.4):rnd(2,3),ax=V.norm(V.add(C.hl,V.cross(C.hl,d),rnd(-.7,.7)));this.rip(i,s,d,ax,len,C.tb+C.dn+.5,C.k=='hammer'?.22:.26);if(C.k=='sledge')this.rip(i,s,d,V.norm(V.cross(ax,d)),len*.7,C.tb+C.dn,.2);if(!this.dry){const b=head?1.6:.8;this.wound(i,V.add(s,back,.2),back,b*(1+len*.25),260);this.leak(b*.8,260);this.spray(w,V.mul(C.dw,-1),16,60,360,.9,.12);C.blood=.6}}
   if(!this.dry)this.stain(V.add(s,d,.5),R+.9,0,.36*through,.7);this.stain(V.add(s,d,.4),R+.4,1,.35*through,.8);
   if(on&&!i){if(head){this.shake(V.add(s,d,1),15,Math.min(1.7,(E0/120+(broke?.35:0))*through*1.25));if(broke&&s[1]>52&&['Skull','Temple'].includes(C.site[0]))v.hb+=Math.min(.12,eb*c.hb)}
    else{const E1=E0*through,q=V.add(C.bp||s,d,1.4);if(broke&&E1>110&&this.lungAt(q)){v.hole??=[0,0];v.hole[q[0]>0?1:0]=1;this.leak(1.5,900)}if(broke&&C.site[0]=='Neck'&&eb>90)v.cord=Math.max(v.cord||0,s[1]);
     if(!C.bp&&E1>150&&s[1]<24){const o=V.add(s,d,3.5);this.leak(clamp(E1/90,1,4),1400);this.stain(o,3.2,0,.6,.8)}if(V.len(V.sub(s,this.hc))<9&&E1>35&&rnd()<.3)v.stun=Math.max(v.stun,6)}}}
  else{ // a cut, and everything the edge went through
   let r=0,art=0,hb=null;for(let u=-5;u<=5;u+=.9)for(let l=.6;l<C.x;l+=.8){const p=this.edgeAt(C,u,l),q=this.vessel(p,.3);r=Math.max(r,q);if(this.dry)continue;if(rnd()<.35)this.stain(p,1.2,0,.6,.8);if(on&&!i){if(this.lungAt(p)){v.hole??=[0,0];v.hole[p[0]>0?1:0]=1}const y=this.cordAt(p,.6);if(y)v.cord=Math.max(v.cord||0,y);if(!hb&&this.nearHeart(p,.5))hb=p}}
   for(const u of[-3.6,-1.2,1.2,3.6])for(let l=0;l<C.x;l+=.2){const p=this.edgeAt(C,u,l),q=this.ix(p);if(q>=0&&this.A0[q*4]<120){this.shatter(p,1.5);(C.hitb=C.hitb||new Set()).add(site(p)[0]);break}}
   C.r=r;if(on&&!i){if(hb){v.hk='axe';this.heartHit(.3,hb,i,[{p:V.add(s,back,.2),n:back}])}if(head)this.shake(V.add(s,d,1),15,.9)}if(C.hitb){this.ev.push(['bone',.9]);broke=1}C.blood=this.dry?0:.9;this.leak(this.dry?0:4,400);this.leak(this.dry?0:Sim_hole(r),r>.3?1500:300)}
  const what=C.cut?C.hitb&&[...C.hitb].sort((a,b)=>(b=='Neck'||b=='Skull')-(a=='Neck'||a=='Skull')).slice(0,2).join(', '):broke&&C.site[0];
  this.last={name:c.name,club:[['Speed',c.v+' m/s'],['Energy',Math.round(E0)+' J'],['Peak force',(C.F/1000).toFixed(1)+' kN'],...(C.hard?[['Stopped by',g=='plate'?'plate':'helmet']]:[[C.cut?'Cut':'Pushed in',C.pk.toFixed(1)+' cm']]),['Broke',what||'nothing']]}},
 // pulling the axe out lets it bleed
 drawn(C){if(this.dry)return;const i=C.f.i,b=V.mul(C.dl,-1),w=this.toWorld(i,C.s1),r=C.r||0;for(const u of[-3,0,3]){const p=this.edgeAt(C,u,.1);if(this.sG(V.add(p,C.dl,1.2))>.4)continue;const k=u?0:Sim_hole(r)*.5;this.wound(i,V.add(p,b,.15),b,Math.min(38,3+k),r>.3?1500:320,!u&&r>.3)}this.spray(w,V.mul(C.dw,-1),50,40,320,.6,.2);this.relabel=true}
};
const Sim_hole=r=>150*r*r;
