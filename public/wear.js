// What the torso wears and how its face behaves. Mixed into Sim.
import {V,clamp,VO,VS} from './sim.js';
const gauss=()=>{let u=0;for(let i=0;i<6;i++)u+=Math.random();return(u-3)/.7071/1.0};
const ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// armor grid: covers the chest plus the room a plate needs in front and behind
export const AO=[-21,4,-19.5],AH=.45,AX=94,AY=86,AZ=89;
export const EYES=[[-2.86,55.73,6.35],[2.73,55.73,6.35]];
// highest ammo level each layer stops. 2: handguns up to .44 Magnum and shotguns (NIJ IIIA), 3: common rifles, 4: .30-06 armor piercing (NIJ IV)
const STOPS={soft:2,helmet:2,plate:4},LOSS={soft:200,helmet:300,plate:5200};
export const LEVEL={'22lr':1,pistol:1,'45acp':1,'44mag':2,rifle:3,'545x39':3,'762x39':3,'308':3,'50bmg':5,slug:2,buck:1,bird:0};
export const wear={
 // ---- vest: a shell a little off the smoothed body, cut to shape. R is the soft carrier, G the plate pockets
 buildVest(){const n=AX*AY*AZ,g=new Float32Array(n),b=new Float32Array(n),at=(x,y,z)=>{const p=[x,y,z];let o=0;for(let a=0;a<3;a++){const e=Math.max(VO[a]-p[a],p[a]-VO[a]-VS[a],0);o+=e*e}return this.sG0(p)+Math.sqrt(o)};
  for(let z=0,i=0;z<AZ;z++)for(let y=0;y<AY;y++)for(let x=0;x<AX;x++,i++)g[i]=clamp(at(AO[0]+(x+.5)*AH,AO[1]+(y+.5)*AH,AO[2]+(z+.5)*AH),-3,9);
  const blur=(s,d,st,len,r)=>{for(let i=0;i<n;i++){const c=(i/st|0)%len;let v=0,k=0;for(let q=-r;q<=r;q++){const e=c+q;if(e<0||e>=len)continue;v+=s[i+q*st];k++}d[i]=v/k}};
  const smooth=r=>{blur(g,b,1,AX,r);blur(b,g,AX,AY,r);blur(g,b,AX*AY,AZ,r);g.set(b)};smooth(2);const near=g.slice();smooth(3);smooth(3);const far=g;
  const V8=this.vest=new Uint8Array(n*2),en=d=>clamp(Math.round(127.5+d*42),0,255);
  for(let z=0,i=0;z<AZ;z++)for(let y=0;y<AY;y++)for(let x=0;x<AX;x++,i++){const X=AO[0]+(x+.5)*AH,Y=AO[1]+(y+.5)*AH,Z=AO[2]+(z+.5)*AH,ax=Math.abs(X),G=near[i];
   const side=Y<17?30:14.2-3.4*ss(20,31,Y)+Math.max(0,17+3-Y)*4;       // armholes
   const neck=Math.min(Math.hypot(X/7.0,(Z+1.2)/8.2)*7-6.9,Z>-1?ax-6.7:9); // positive outside the neck opening
   const top=Z>0?33.2+Math.pow(ax/6.6,2)*3.2:38.5+Math.pow(ax/7,2)*1.5; // lower at the throat
   const cut=Math.max(ax-side,7.2-Y,Math.min(Y-top,-neck));
   V8[i*2]=en(Math.max(Math.abs(G-1.0)-.52,cut));
   const px=ax-11.2,py=Math.abs(Y-22.6)-12.4,pc=(ax+Math.max(0,Y-22.6)-19.8)*.72,pl=Math.max(px,py,pc),fz=Z>0?3-Z:Z+3;
   const q=[Math.max(pl+.9,0),Math.max(Math.abs(far[i]-2.35)-1.15+.9,0)];
   V8[i*2+1]=en(Math.max(Math.hypot(q[0],q[1])-.9+Math.min(Math.max(pl+.9,Math.abs(far[i]-2.35)-.25),0),fz))}
  this.vestDirty=true},
 sG0(p){const g=this.G;this.G=this.G0;const r=this.sG(p);this.G=g;return r},
 wearVest(k){if(k&&!this.vest)this.buildVest();this.vk=k;this.mend()},
 wearHelmet(on){this.hk=on;this.mend()},
 mend(){this.holes=[];this.metal=(this.metal||[]).filter(m=>!m.arm)},
 vestPiece(){return this.L[this.ix(this.hc)]||0},headPiece(){return this.L[this.vs.brain[this.vs.brain.length>>1]]||0},
 vestAt(p,c){const q=[0,1,2].map(a=>(p[a]-AO[a])/AH-.5),m=[AX,AY,AZ];for(let a=0;a<3;a++)if(q[a]<0||q[a]>=m[a]-1.001)return 3;const x=q[0]|0,y=q[1]|0,z=q[2]|0,u=q[0]-x,v=q[1]-y,w=q[2]-z,W=this.vest,g=(i,j,k)=>W[(x+i+AX*(y+j+AY*(z+k)))*2+c];
  const l=(a,b,t)=>a+(b-a)*t;return(l(l(l(g(0,0,0),g(1,0,0),u),l(g(0,1,0),g(1,1,0),u),v),l(l(g(0,0,1),g(1,0,1),u),l(g(0,1,1),g(1,1,1),u),v),w)-127.5)/42},
 helmAt(p){const x=p[0],y=p[1]-57.4,z=p[2]-.5,r=[9.3,11.5,11.9],a=Math.hypot(x/r[0],y/r[1],z/r[2]),b=Math.hypot(x/r[0]**2,y/r[1]**2,z/r[2]**2),e=a*(a-1)/Math.max(b,1e-4),cl=54.2+6*ss(1,8,p[2])+1.6*ss(-1,-7,p[2]);return Math.max(Math.abs(e)-.36,cl-p[1])},
 // which layer covers this point of piece i, if any
 cover(p,i){if(this.vk&&i==this.vestPiece()){if(this.vk==2&&this.vestAt(p,1)<0)return'plate';if(this.vestAt(p,0)<0)return'soft'}if(this.hk&&i==this.headPiece()&&p[1]>50&&this.helmAt(p)<0)return'helmet';return null},
 // first layer met along a straight path in piece coordinates
 guard(p,d,i,t0=-9,t1=1.2){if(!this.vk&&!this.hk)return null;for(let t=t0;t<t1;t+=.12){const q=V.add(p,d,t),k=this.cover(q,i);if(k)return{k,p:q,t}}return null},
 // does the armor hold? ceramic is spent where it has already been hit
 holds(g,lv,E){let r=STOPS[g.k];if(g.k=='plate')for(const h of this.holes)if(h.k=='plate'&&V.len(V.sub(h.p,g.p))<5.5)r-=1;return lv<=r||E<350&&lv<5},
 hole(o){this.holes.push(o);if(this.holes.length>16)this.holes.shift()},
 // a pellet or bullet against armor. returns null when it is stopped, else what carries on
 meet(kind,a,h,d,dW){const g=this.guard(h.p,d,h.i);if(!g)return a;const E=.5*a.m*a.v*a.v,ok=this.holds(g,LEVEL[kind]??1,E),t0=this.t+.4/a.v,w=this.toWorld(h.i,g.p);
  const b=(g.k=='plate'?.055:g.k=='helmet'?.045:.108)*Math.sqrt(E),im={t0,w,dW,d,a,p:g.p,s:h.p,i:h.i,k:g.k,E,b,ok};this.imps.push(im);
  if(ok){this.stopped=this.stopped||{k:g.k,b:0};this.stopped.b=Math.max(this.stopped.b,b);return null}
  this.pierced=g.k;const E2=Math.max(E*.12,E-Math.min(LOSS[g.k],g.k=='plate'&&(LEVEL[kind]<5)?1500:1e9));return{...a,v:Math.sqrt(2*E2/a.m),yaw:a.yaw&&a.yaw*.6,vr:(a.vr||1)*.62,cov:1}},
 // the far side: a spent bullet can be caught by the back of the vest
 leave(s,kind){if(!s.exit)return;const L=s.P[s.last],g=this.guard(s.exit,L.d,s.i,-.6,8);if(!g)return;const v=s.v1,E=.5*s.a.m*v*v,lv=LEVEL[kind]??1,ok=lv<=2||v<330||g.k=='plate'&&lv<5&&E<3600;
  this.imps.push({t0:s.t0+L.t+.0002,w:null,d:L.d,a:s.a,p:g.p,s:s.exit,i:s.i,k:g.k,E,b:0,ok,out:1});if(ok){s.caught=1}},
 // how far along its stroke a blade gets before it meets armor
 edge(n,c,dir,s0,s1){let f=1e9;const see=p=>{if(Math.abs(V.dot(n,p)-c)<.4){const s=V.dot(dir,p);if(s>s0&&s<f)f=s}};
  if(this.vk&&!this.vestPiece()){const W=this.vest;for(let z=0;z<AZ;z+=2)for(let y=0;y<AY;y+=1)for(let x=0;x<AX;x+=2){const i=(x+AX*(y+AY*z))*2;if(W[i]<128||this.vk==2&&W[i+1]<128)see([AO[0]+(x+.5)*AH,AO[1]+(y+.5)*AH,AO[2]+(z+.5)*AH])}}
  if(this.hk){const i=this.headPiece();for(let a=0;a<6.28;a+=.05)for(let b=-.4;b<1.57;b+=.04){const p=[9.3*Math.cos(b)*Math.cos(a),57.4+11.5*Math.sin(b),.5+11.9*Math.cos(b)*Math.sin(a)];if(this.helmAt(p)<.1)see(this.toWorld(i,p))}}return f},
 stepImps(){for(let q=this.imps.length-1;q>=0;q--){const m=this.imps[q];if(this.t<m.t0)continue;this.imps.splice(q,1);const n=V.mul(m.d,-1),nw=this.dirWorld(m.i,m.out?m.d:n),w=this.toWorld(m.i,m.p),pr=m.a.r;
   if(!m.ok){this.hole({p:m.p,d:m.d,r:pr*(m.k=='plate'?1.7:1.15)+.12,k:m.k,i:m.i,blood:m.out?1.2:.5,t:this.t});this.fluff(w,nw,m.k,8);this.ev.push(['armor',m.k]);continue}
   this.metal.push({arm:1,i:m.i,p:V.add(m.p,m.d,m.out?.1:-.05),d:m.d,r:pr*(m.a.ex>1.2||m.a.metal==2?1.45:1.05),hl:Math.min(m.a.hl*.3,.16),m:m.a.metal});if(this.metal.length>6)this.metal.shift();
   this.hole({p:m.p,d:m.d,r:-(pr*1.6+.25+Math.sqrt(m.E)*.008),k:m.k,i:m.i,blood:0,t:this.t});this.fluff(w,nw,m.k,6+Math.sqrt(m.E)*.3|0);this.ev.push(['armor',m.k,clamp(m.E/2500,.25,1)]);if(!m.out)this.blunt(m)}},
 // what the body feels behind armor that held
 blunt(m){const b=m.b;if(!m.i&&m.a)this.shove(m.s,m.dW||this.dirWorld(0,m.d),m.a.m*m.a.v);this.wince(m.s,.3+b*.09);this.kick(m.s,m.i,(dd,l)=>V.mul(m.d,b*(m.k=='plate'?95:150)*Math.exp(-l*l/(m.k=='plate'?90:26))),14);
  if(m.k=='helmet'){if(this.alive!==0){this.shake(V.add(m.s,m.d,2),16,m.E/1150)}}
  else{if(!this.dry)this.stain(V.add(m.s,m.d,1.1),.9+b*.75,0,.12+.05*b,.5);if(b>3.1)for(let l=.6;l<4;l+=.4){const p=V.add(m.s,m.d,l),q=this.ix(p);if(q>=0&&this.A[q*4]<128){this.shatter(p,1.1+(b-3)*.6);this.ev.push(['thud',.6]);break}}
   if(this.alive!==0&&b>3.6&&V.len(V.sub(m.s,this.hc))<11)this.vit.stun=Math.max(this.vit.stun,2+b*.5)}
  if(this.alive!==0){this.vit.flinch=1;this.hurt(.25+b*.11)}},
 fluff(w,n,k,c){for(let i=0;i<c;i++)this.spawn(w,V.mul(V.norm([n[0]+gauss()*.5,n[1]+gauss()*.5,n[2]+gauss()*.5]),60+Math.random()*(k=='soft'?260:620)),.03+Math.random()*.09,k=='soft'?1:2);if(k!='soft')for(let i=0;i<5;i++)this.spawn(w,V.mul(n,40+Math.random()*90),.7+Math.random()*1.2,5,.25+Math.random()*.4)},
 // ---- face. angles in radians: lids above and below the eye's axis, jaw opening, brows in cm
 freshFace(){this.holes=[];this.imps=[];this.face={lu:.50,ll:-.46,bi:0,bo:0,jaw:0,gx:0,gy:0,tx:0,ty:0,sac:0,p0:.18,p1:.18,blink:0,nb:2,pain:0,shock:0,gasp:0,ng:2,ok:[1,1]}},
 hurt(k){const f=this.face;if(!f||this.alive===0)return;f.pain=Math.min(1.5,f.pain+k);f.shock=1;if(k>.3&&this.vit.con>.4&&!this.vit.dead&&!(this.vit.cord>41.5))this.ev.push(['gasp',k])},
 mime(dt){const f=this.face,v=this.vit;if(!f)return;const go=(k,x,r)=>{f[k]+=(x-f[k])*(1-Math.exp(-dt*r))};for(const e of[0,1])f.ok[e]=this.sG(EYES[e])<0?1:0;
  if(this.alive===0){go('lu',.50,8);go('ll',-.46,8);for(const k of['bi','bo','jaw','gx','gy'])go(k,0,8);f.p0=f.p1=.18;return}
  const loss=1-this.vol/5000,gone=v.severed||v.brain>.10,con=v.dead||gone&&v.sv2>1.5?0:v.con;v.sv2=gone?(v.sv2||0)+dt:0;
  f.pain=Math.max(Math.min(.55,loss*1.6+(v.heart>.03?.4:0)),f.pain-dt*.16);f.shock=Math.max(0,f.shock-dt*2.6);const aware=ss(.15,.7,con),pain=f.pain*aware,fear=Math.max(this.fear||0,v.apnea&&!gone?.9:0,v.stun>0?.5:0)*aware;
  // squeeze shut on impact, then wide with alarm, then a grimace that lasts as long as it hurts
  const sq=ss(.45,.95,f.shock)*aware,wide=Math.max(ss(0,.5,f.shock)*(1-sq),fear)*aware,grim=clamp(pain,0,1)*(1-wide);
  let lu=.50+.30*wide-.26*grim-.34*sq,ll=-.46-.14*wide+.17*grim+.30*sq,bi=.42*wide+.30*grim-.38*sq,bo=.22*wide-.22*grim-.34*sq,jaw=.15*wide*(.5+.5*Math.min(1,f.pain+fear))+.05*grim+.05*sq;
  if(v.rate>20&&aware>.2)jaw+=.045*ss(20,30,v.rate)*(.5+.5*Math.sin(v.br*6.283));
  const tired=1-aware;lu+=(-.16-lu)*ss(.25,.85,tired);ll+=(-.24-ll)*ss(.5,1,tired);bi*=1-tired;bo+=-.14*ss(.2,.7,tired);jaw+=(.085-jaw)*ss(.4,1,tired);
  if(v.dead){lu=.04;ll=-.40;bi=0;bo=-.05;jaw=.13}
  // the last gasps of a stopped heart
  if(!v.dead&&!gone&&v.con<.2&&v.P<30&&!v.apnea){f.ng-=dt;if(f.ng<0){f.gasp=1;f.ng=4+Math.random()*4}}f.gasp=Math.max(0,f.gasp-dt*1.1);jaw+=.20*Math.sin(Math.PI*f.gasp)*(f.gasp>0?1:0);
  // blinking slows and lengthens as it tires
  if(con>.2){f.nb-=dt;if(f.nb<0){f.blink=1;f.nb=(wide>.4?5:2)+Math.random()*4}}f.blink=Math.max(0,f.blink-dt*(aware>.8?6.5:2.2));const bl=Math.sin(Math.PI*f.blink);lu+=(-.20-lu)*bl;ll+=(-.24-ll)*bl;
  const R=v.dead?1.4:f.shock>.3?26:f.blink>0?40:9;go('lu',lu,R);go('ll',ll,R);go('bi',bi,8);go('bo',bo,8);go('jaw',Math.max(0,jaw),f.gasp>0?7:9);
  // gaze: quick jumps towards what it watches, drifting once it fades
  f.sac-=dt;if(f.sac<0&&!v.dead){f.sac=.12+Math.random()*(aware>.7?.5:1.5);const T=this.look;let x=0,y=0;if(T&&aware>.35){const d=V.sub(this.rotY(V.sub(T,[0,56,-1]),-this.phi(55)),[0,0,7.4]);if(d[2]>2){x=clamp(Math.atan2(d[0],d[2]),-.62,.62);y=clamp(Math.atan2(d[1],Math.hypot(d[0],d[2])),-.42,.36)}else{x=clamp(d[0]*.05,-.6,.6)}}const j=.03+.22*(1-aware);f.tx=x+gauss()*j;f.ty=y+gauss()*j*.7+(v.con<.25?.45:0)}
  if(!v.dead){go('gx',f.tx,aware>.6?32:3);go('gy',f.ty,aware>.6?32:3)}
  // pupils: wide with fear and low oxygen, fixed once dead, uneven after a blow to the head
  const wideP=v.dead?.40:.17+.09*fear+.05*clamp(f.pain,0,1)+.13*ss(.75,.25,v.o2)+.12*ss(45,15,v.P)+.008*Math.sin(v.sway*1.7),un=v.trauma>.25||v.hb>.02?.13:0;go('p0',Math.min(.42,wideP),v.dead?.5:2.4);go('p1',Math.min(.42,wideP+un),v.dead?.5:2.4)}
};
