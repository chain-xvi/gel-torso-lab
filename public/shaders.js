// GLSL for the gel torso: a small refracting ray tracer over signed-distance volumes.
export const VO=[-24.3,1.4,-14.2], VS=[48.6,66.6,29.7];
export const quadVS=`#version 300 es
out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}`;

// lighting shared by the ray tracer and the droplets
const common=`
uniform vec3 uBgA,uBgB;uniform float uKey,uFlash;uniform vec3 uFlashP;uniform vec3 uL;
float sat(float x){return clamp(x,0.,1.);}
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
uniform highp sampler3D uN;
float vnx(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(uN,(i+f+.5)/64.).r;}
float fbm(vec3 p){return vn(p)*.55+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.17;}
// one rectangular studio softbox, c = direction, u/w = half sizes
float box(vec3 d,vec3 c,vec3 up,float a,float b,float s){vec3 z=normalize(c),x=normalize(cross(up,z)),y=cross(z,x);float k=dot(d,z);if(k<=0.)return 0.;
 vec2 q=abs(vec2(dot(d,x),dot(d,y))/k)-vec2(a,b);return smoothstep(s,0.,max(q.x,q.y));}
vec3 back(vec3 d){float h=d.y;return mix(uBgA,uBgB,smoothstep(-.05,.75,h));}
vec3 env(vec3 d){vec3 c=back(d);
 float k=box(d,uL,vec3(0,1,0),.24,.40,.11);c+=uKey*vec3(1.,.97,.93)*9.*k;
 c+=uKey*vec3(.92,.96,1.)*6.*box(d,vec3(1.,.32,-.55),vec3(0,1,0),.05,.62,.20);
 c+=uKey*vec3(.95,.97,1.)*3.5*box(d,vec3(-1.,.25,-.75),vec3(0,1,0),.04,.65,.18);
 c+=uKey*vec3(1.)*2.2*box(d,vec3(.1,1.,.05),vec3(0,0,1),.6,.35,.15);
 if(d.y<0.)c=mix(c,uBgA*.62,smoothstep(0.,-.25,d.y));
 return c;}
`;

// posture: where a point of the posed body sits in the body at rest
const posture=`uniform float uTw; // turn of the chest about the spine
uniform vec4 uNk; // the head's rotation. Same as in pose.js
float phi(float y){return uTw*smoothstep(6.,34.,y);}
float lvl(vec3 p){float x=max(0.,abs(p.x)-5.),z=max(0.,p.z-3.5);return p.y+.5*(p.z+1.)-.13*x*x-.8*z*clamp((44.-p.y)/3.,0.,1.);}
float share(float s){float t=clamp((s-40.)/9.5,0.,1.);return .5*t+.5*t*t*(3.-2.*t);}
vec3 turn(vec3 d,float a){float c=cos(a),s=sin(a);return vec3(d.x*c+d.z*s,d.y,d.z*c-d.x*s);}
vec3 spin(vec3 d,float a){float c=cos(a);return d*c+cross(uNk.xyz,d)*sin(a)+uNk.xyz*dot(uNk.xyz,d)*(1.-c);}
vec3 dirO(vec3 d,vec3 r){return turn(spin(d,uNk.w*share(lvl(r))),phi(r.y));}vec3 dirI(vec3 d,vec3 r){return spin(turn(d,-phi(r.y)),-uNk.w*share(lvl(r)));}
`;
const bending=`uniform vec2 uLn;uniform vec3 uNc[17]; // lean of the trunk, curve of the neck
const vec3 NB=vec3(0,40.5,-2),NE=vec3(0,.957895,.0842105);
vec3 knot(float s){float f=clamp((s-40.)/9.5,0.,1.)*16.;int i=min(15,int(f));return mix(uNc[i],uNc[i+1],f-float(i));}
vec3 slice(vec3 q,float s){return NB+NE*(s-40.)+spin(q-knot(s),-uNk.w*share(s));}
float rg(vec3 r){vec3 c=(r-vec3(-24.3,1.4,-14.2))/vec3(48.6,66.6,29.7);vec3 o=max(abs(c-.5)-.5,0.)*vec3(48.6,66.6,29.7);return texture(uG,c).r+length(o);}
float sh; // share of the head's rotation at the point just looked up
vec3 lean(vec3 p){float h=max(0.,p.y-4.),e=min(h,33.);float b=e*e/66.+(h-e);return p+vec3(uLn.x*b,-(uLn.x*p.x+uLn.y*(p.z+1.))*e/33.-dot(uLn,uLn)*(e*e*e/6534.+(h-e)*.5),uLn.y*b);}
vec3 untw(vec3 p){sh=0.;vec3 q=turn(p+vec3(0,0,1),-phi(p.y))-vec3(0,0,1);{vec3 w=q;for(int i=0;i<6;i++)q+=w-lean(q);}if(q.y<28.||uNk.w<1e-4)return q;vec3 h=slice(q,49.5);float a=40.;vec3 n=q;if(lvl(q)>40.){float b=49.5;for(int i=0;i<9;i++){float m=(a+b)*.5;if(lvl(slice(q,m))>m)a=m;else b=m;}a=(a+b)*.5;n=slice(q,a);}
 if(lvl(h)>=49.5&&length(h-vec3(0,57,.5))<16.&&(a>48.8||rg(h)<rg(n)))sh=1.;return n;}
`;
export const INV=[48,54,40];
// one slice of the lookup from posed space to rest space, drawn once per frame
export const invFS=`#version 300 es
precision highp float;precision highp int;precision highp sampler3D;uniform sampler3D uU,uG;uniform float uZ;layout(location=0)out vec4 o;const vec3 VO=vec3(-24.3,1.4,-14.2);
${posture}${bending}
vec3 disp(vec3 q){return texture(uU,((q-VO)/2.7+.5)/vec3(19,26,12)).xyz;}
void main(){vec3 p=vec3(-33.6,0.,-28.)+vec3(gl_FragCoord.xy,uZ+.5)*1.4;vec3 q=untw(p);q=q-disp(q-disp(q-disp(q-disp(q))));o=vec4(q-p,sh);}`;
export const sceneFS=(d='')=>`#version 300 es
${d}
precision highp float;precision highp int;precision highp sampler3D;precision highp usampler3D;
in vec2 v;layout(location=0)out vec4 o;
uniform sampler3D uG,uA,uC,uS,uU;uniform usampler3D uLab;uniform sampler2D uCav,uFl;
uniform mat4 uVP;uniform vec3 uRo,uX,uY,uZ;uniform vec2 uRes,uJ;uniform float uTan,uTime;
uniform int uNP,uNC,uNB,uMoving,uSteps;
uniform mat4 uPI[4];uniform vec3 uPlo[4],uPhi[4];
uniform vec4 uCa[4],uCd[4];uniform int uCp[4];
uniform vec4 uBa[10],uBd[10];uniform float uBm[10];
uniform int uBl;uniform mat4 uBlI;uniform vec3 uBlS;
uniform vec3 uSig;uniform float uHaze;uniform vec4 uShow; // bones, organs, vessels, fluid
uniform float uGelOn;
uniform sampler3D uV;uniform int uVest,uHelm,uVPc,uHPc,uNH;uniform vec4 uHo[16],uHd[16];uniform vec2 uHk[16]; // armor, and the marks on it
uniform vec4 uEye,uLid,uBrow;uniform vec2 uEOk;uniform float uJaw; // gaze and pupils; lids and jaw; brows; which eyes are left
${common}
const vec3 VO=vec3(-24.3,1.4,-14.2),VS=vec3(48.6,66.6,29.7);
const float IOR=1.37;
const vec3 BLOOD=vec3(.115,.0035,.0045);
${posture}
vec3 gr=vec3(0,30,-1);uniform highp sampler3D uInv;uniform vec3 uLt,uLh; // the posed body looked up, and the key light as the chest and the head see it
const vec3 IO=vec3(-33.6,0.,-28.),IS=vec3(67.2,75.6,56.);
float dec(float a){return (a*255.-128.)*(1.2/127.);}
float bx(vec3 p,vec3 lo,vec3 hi){vec3 q=max(lo-p,p-hi);return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
vec3 disp(vec3 q){return texture(uU,((q-VO)/2.7+.5)/vec3(19,26,12)).xyz;}
// Posed point to rest point: the lookup for trunk and neck, one matrix for the head. Where the head hangs over the shoulders, whichever is solid wins
uniform mat4 uHM;
float rg(vec3 r){vec3 c=(r-VO)/VS;return texture(uG,c).r+length(max(abs(c-.5)-.5,0.)*VS);}
vec3 home(vec3 p){vec4 a=texture(uInv,(p-IO)/IS);if(a.w<.004)return p+a.xyz;vec3 h=(uHM*vec4(p,1)).xyz;h-=disp(h);if(a.w>.996)return h;vec3 n=p+a.xyz;return lvl(h)>49.4&&rg(h)<rg(n)?h:n;}
// deformed position -> rest position. vd>0 means we are inside a temporary cavity
vec3 warp(vec3 q,int i,out float vd){vd=-9.;
 
#ifdef MULTI
 if(i>0&&uMoving==1)q=q-disp(q-disp(q));
#endif
 
 for(int c=0;c<uNC;c++){if(uCp[c]!=i)continue;
  vec3 r=q-uCa[c].xyz;float s=dot(r,uCd[c].xyz)/uCa[c].w;if(s<-.12||s>1.12)continue;
  vec4 k=texture(uCav,vec2(s*(63./64.)+.5/64.,(float(c)+.5)/4.));if(k.w<.01)continue;
  vec3 ax=uCa[c].xyz+uCd[c].xyz*(s*uCa[c].w)+k.xyz;vec3 w=q-ax;w-=uCd[c].xyz*dot(w,uCd[c].xyz);
  float l=length(w),R=k.w;vd=max(vd,R-l);
  float fall=1./(1.+l*l*.004);float r0=sqrt(max(l*l-R*R*fall,0.));q-=w*(1.-r0/max(l,1e-3));}
 return q;}
// the jaw swings on its hinge below the ears. Between the teeth it opens a gap, the cheeks stretch across it
vec3 jaw(vec3 q,out float gap){gap=-9.;if(uJaw<.004||q.y<41.||q.y>54.5||q.z<-1.)return q;
 vec3 h=q-vec3(0,54.4,.6);float a=uJaw*smoothstep(41.,46.,q.y)*smoothstep(-.6,2.6,h.z);float c=cos(a),s=sin(a);
 vec3 r=vec3(q.x,54.4+c*h.y+s*h.z,.6+c*h.z-s*h.y);float A=r.y-(50.05+max(0.,5.2-r.z)*.75),B=(50.05+max(0.,5.2-q.z)*.75)-q.y;
 if(A<0.)return r;if(B<0.)return q;
 gap=min(min(A,B),min(3.0-abs(q.x),q.z-3.2));return vec3(q.x,q.y+B,mix(q.z,r.z,B/max(A+B,1e-3)));}
// ---- eyes, lids and brows
const vec3 E0=vec3(-2.86,55.73,6.35),E1=vec3(2.73,55.73,6.35);
vec3 gz(vec3 k){float a=uEye.x,b=uEye.y;k=vec3(cos(a)*k.x-sin(a)*k.z,k.y,sin(a)*k.x+cos(a)*k.z);return vec3(k.x,cos(b)*k.y-sin(b)*k.z,sin(b)*k.y+cos(b)*k.z);}
float lids(vec3 k,float up,float lo){float u=k.y*cos(up)-k.z*sin(up),l=k.z*sin(lo)-k.y*cos(lo);float sh=abs(length(k*vec3(.97,1.,1.))-1.37)-.085;
 return max(max(sh,-.25-k.z),-max(u,l)-.0)*.9;}
float brow(vec3 r,float g){float s=abs(r.x);float t=clamp((s-1.1)/4.1,0.,1.);float y=58.05+uBrow.x*(1.-t)*(1.-t)+uBrow.y*t+.95*t*(1.35-t)*1.4-.55*t*t;float w=.34*(1.-.62*t)*smoothstep(-.06,.10,t);
 float d=length(vec2(max(max(1.1+uBrow.z-s,s-5.2),0.),r.y-y))-w;return max(d*.8,abs(g)-.13);}
int fk;float face(vec3 r,float g){fk=0;if(uEye.w<0.||r.z<3.||r.y<53.||r.y>61.)return 9.;float d=9.;
 for(int i=0;i<2;i++){if((i==0?uEOk.x:uEOk.y)<.5)continue;vec3 k=r-(i==0?E0:E1);float b=length(k);if(b>2.2){d=min(d,b-1.6);continue;}
  float e=b-1.19;vec3 c=gz(k)-vec3(0,0,.56);e=min(e,length(c)-.735);if(e<d){d=e;fk=1+i;}float l=lids(k,uLid.x,uLid.y);if(l<d){d=l;fk=3+i;}}
 float w=brow(r,g);if(w<d){d=w;fk=5;}return d;}
// ---- armor
#ifdef WEAR
float helm(vec3 r){vec3 q=r-vec3(0,57.4,.5);const vec3 R=vec3(9.3,11.5,11.9);float a=length(q/R),b=length(q/(R*R));float e=a*(a-1.)/max(b,1e-4);
 float cl=54.2+6.*smoothstep(1.,8.,r.z)+1.6*smoothstep(-1.,-7.,r.z);float rim=.10*smoothstep(.75,.1,cl+.35-r.y+.35);float d=max(abs(e)-.36-rim,cl-r.y);
 vec3 m=abs(r-vec3(0,62.6,11.55))-vec3(1.5,1.15,.35);d=min(d,length(max(m,0.))+min(max(m.x,max(m.y,m.z)),0.)-.12);return d*.86;}
float seg(vec3 p,vec3 a,vec3 b,float w){vec3 e=b-a;float h=clamp(dot(p-a,e)/dot(e,e),0.,1.);return length(p-a-e*h)-w;}
float strap(vec3 r,float g){if(r.y>57.||r.y<43.)return 9.;vec3 q=vec3(abs(r.x),r.yz);vec2 a=vec2(56.,3.2),b=vec2(48.4,6.4);vec2 e=b-a;float h=clamp(dot(q.yz-a,e)/dot(e,e),0.,1.);float s=length(q.yz-a-e*h)-.42;
 float c=max(abs(q.y-46.7-.24*max(0.,8.8-q.z)*.9)-.5,5.6-q.z);return max(min(q.x>3.?s:9.,c),abs(g-.10)-.10)*.9;}
int ak;float wear(vec3 r,int id,float g){ak=0;float d=1e3;
 if(uVest>0&&id==uVPc){vec3 c=(r-vec3(-21,4,-19.5))/(vec3(94,86,89)*.45);vec3 o=max(max(-c,c-1.),0.)*vec3(42.3,38.7,40.05);float O=length(o);
  if(O>.6)d=O+.5;else{vec2 t=(texture(uV,c).rg*255.-127.5)/42.;d=t.x;ak=1;if(uVest==2&&t.y<d){d=t.y;ak=2;}d=d*.9+O;}}
 if(uHelm>0&&id==uHPc&&r.y>42.){float far=length(r-vec3(0,57.,.5))-15.;if(far>1.)return min(d,far+1.);float h=helm(r);if(h<d){d=h;ak=3;}h=strap(r,g);if(h<d){d=h;ak=4;}}
 if(d<1.6)for(int i=0;i<uNH;i++){if(uHo[i].w<=0.)continue;vec3 k=r-uHo[i].xyz;float t=dot(k,uHd[i].xyz);if(abs(t)>4.)continue;float l=length(k-uHd[i].xyz*t);d=max(d,uHo[i].w*(1.+.5*(vn(k*5.+float(i)*7.)-.5))-l);}
 return d;}
#endif
float base(vec3 p){vec3 q=abs(p-vec3(0,1.6,0))-vec3(17.2,.9,11.2);return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.6;}
float cap(vec3 p,int i){vec3 a=p-uBa[i].xyz;float L=uBd[i].w;float h=clamp(dot(a,uBd[i].xyz),-L,L);return length(a-uBd[i].xyz*h)-uBa[i].w*(L>0.?1.-.45*smoothstep(.2,1.,h/L):1.);}
// blade: +x tip, -y cutting edge, wedge section with a flat spine and a bevel
float blade(vec3 p){vec3 q=(uBlI*vec4(p,1)).xyz;float L=uBlS.x,e=uBlS.y,u=q.x/L;q.y+=e*.55*(L>20.?u*u*1.7:0.);
 float tip=sqrt(sat((L-q.x)/(e*3.2)));float top=e-(L>20.?0.:e*.75*(1.-tip)),bot=-e*tip+(1.-tip)*(L>20.?e*.8:e*.1);
 float h=(top+bot)*.5,hh=max((top-bot)*.5,.01);float w=uBlS.z*min(1.,.04+(q.y-bot)/(e*.95));
 vec3 b=vec3(abs(q.x)-L,abs(q.y-h)-hh,abs(q.z)-max(w,.006));return (length(max(b,0.))+min(max(b.x,max(b.y,b.z)),0.))*.8;}
float grip(vec3 p){vec3 q=(uBlI*vec4(p,1)).xyz;float L=uBlS.x,e=uBlS.y;bool k=L>20.;q.y+=k?e*.55*1.7:0.;float hl=k?11.:5.6;vec3 a=q-vec3(-L-hl,0,0);
 float g=length(vec2(max(abs(a.x)-hl+.6,0.),length(a.yz*vec2(.72,1.))-(k?1.25:1.0)+(k?.05:.09)*sin(a.x*(k?5.:3.2))))-.12;g=a.x>-hl-2.&&length(a.yz)<.9?min(g,-.05+abs(a.x)-hl):g;
 vec3 c=q-vec3(-L+.1,0,0);float gd=k?length(vec2(max(length(c.yz)-3.3,0.),max(abs(c.x)-.22,0.)))-.08:length(max(abs(c)-vec3(.3,2.,.7),0.))-.1;return min(g,gd)*.8;}
// swung tools: +x runs down the handle, +y is the way they travel, the face or edge is at y = 0. m: 1 wood, 2 rubber, 0 steel
float rbox(vec3 q,vec3 b,float r){q=abs(q)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float club(vec3 p,out float m){vec3 q=(uBlI*vec4(p,1)).xyz;m=0.;float d,h;
 if(uBl==2){q.y+=3.3;float a=clamp(q.x,-12.5,68.);vec3 e=q-vec3(a,0,0);e.x*=q.x<0.?1.7:1.;d=(length(e)-mix(3.3,1.25,smoothstep(6.,47.,a)))*.7;h=max(abs(q.x-69.)-.55,length(q.yz)-1.9)-.35;m=q.x>45.?2.:1.;return min(d,h);}
 if(uBl==3){d=max(length(q.xz)-1.38+.12*smoothstep(-.35,0.,q.y),abs(q.y+.75)-.75);d=min(d,max(length(q.xz)-.98,abs(q.y+2.8)-2.));d=min(d,rbox(q-vec3(0,-5.4,0),vec3(1.35,1.5,1.2),.3));
  float c=-6.4-q.y,cx=q.x-.075*c*max(c,0.);float cl=max(rbox(vec3(cx,q.y+9.4,q.z),vec3(.62-.06*c,3.4,1.25),.12),.28*smoothstep(1.5,3.,c)*(1.+.12*c)-abs(q.z));d=min(d,cl*.8);
  h=max(length(vec2((q.y+5.4)*.82,q.z))-1.12-.18*smoothstep(12.,26.,q.x),abs(q.x-15.6)-16.);m=h<d?(q.x>13.?2.:1.):0.;return min(d,h)*.9;}
 if(uBl==4){vec2 a=abs(q.xz);d=max(max(a.x,a.y),(a.x+a.y)*.74)-2.9;d=max(d+.35*smoothstep(1.2,0.,min(-q.y,q.y+14.)),abs(q.y+7.)-7.);h=max(length(vec2((q.y+7.)*.85,q.z))-1.55-.2*smoothstep(60.,78.,q.x),abs(q.x-40.)-42.);m=h<d?1.:0.;return min(d,h)*.85;}
 float yb=-q.y+min(0.,-(q.x/5.6)*(q.x/5.6)*1.1);float hx=mix(5.6,2.3,smoothstep(1.,9.5,-q.y)),t=min(.015+.13*max(yb,0.),1.45);d=max(max(abs(q.z)-t,abs(q.x)-hx),max(-yb,-16.-q.y))*.72;
 float cy=q.y+12.8+1.2*sin(q.x*.075);h=max(length(vec2(cy*.72,q.z))-1.15-.35*smoothstep(58.,70.,q.x),abs(q.x-34.)-37.5);m=h<d?1.:0.;return min(d,h*.85);}
float metal(vec3 p){float d=1e3;for(int i=0;i<uNB;i++)d=min(d,cap(p,i));
 if(uBl==1)d=min(d,min(blade(p),grip(p)));else if(uBl>1){float m;d=min(d,club(p,m));}
 return d;}
// x: gel distance, y: nearest solid inside, r: rest position, id: piece
vec2 map(vec3 p,out vec3 r,out int id){vec2 best=vec2(1e3);r=p;id=0;
 
#ifdef MULTI
 for(int i=0;i<uNP;i++){vec3 q=i==0?home(p):(uPI[i]*vec4(p,1)).xyz;
#else
 {const int i=0;vec3 q=home(p);
#endif

  float b=bx(q,uPlo[i]-1.,uPhi[i]+1.);vec2 g;vec3 k=q;float ar=1e3;
  if(b>.4)g=vec2(b+.6);
  else{float vd,gp=-9.;k=warp(q,i,vd);if(i==uHPc)k=jaw(k,gp);vec3 c=(k-VO)/VS;vec4 a=texture(uA,c);
   float bo=bx(k,VO,VO+VS);
   g.x=texture(uG,c).r+max(bo,0.);
   vec3 e=vec3(dec(a.r),dec(a.g),dec(a.b)-.066)+(1.-uShow.xyz)*9.;
   g.y=min(e.x,min(e.y,e.z))+max(bo,0.);
#ifdef WEAR
   ar=wear(k,i,g.x);
#endif
   if(i==uHPc&&uShow.y>.5){float f=face(k,g.x);g.y=min(g.y,f);}
   g=max(g,vec2(max(vd,gp*.85)));
#ifdef MULTI
   if(uNP>1){float ga=g.x;vec3 lc=c;if(abs(ga)<.32){vec2 h=vec2(1,-1)*.16;vec3 n=h.xyy*texture(uG,c+h.xyy/VS).r+h.yyx*texture(uG,c+h.yyx/VS).r+h.yxy*texture(uG,c+h.yxy/VS).r+h.xxx*texture(uG,c+h.xxx/VS).r;lc=(k-normalize(n+1e-6)*(ga+.24)-VO)/VS;}
    if(texture(uLab,lc).r!=uint(i))g=max(g,vec2(max(.11,min(abs(ga),1.))));}
#endif
   }
  g.y=min(g.y,ar);if(min(g.x,g.y)<min(best.x,best.y)){best=g;r=k;id=i;}}
 return best;}
vec3 nGel(vec3 p,float e){vec3 r;int i;vec2 k=vec2(1,-1);
 return normalize(k.xyy*map(p+k.xyy*e,r,i).x+k.yyx*map(p+k.yyx*e,r,i).x+k.yxy*map(p+k.yxy*e,r,i).x+k.xxx*map(p+k.xxx*e,r,i).x+1e-6);}
// blood on the skin, millimetres. Unrolled around the spine as in film.js; the second channel says how far out it lies
uniform highp sampler2D uFm;
float cell(ivec2 c,float R){vec2 t=texelFetch(uFm,ivec2(c.x&2047,clamp(c.y,0,1023)),0).rg;return abs(t.g*25.5-R)<1.6?t.r:0.;}
vec3 wrap(vec3 r){float x=r.x,z=r.z+1.,R=length(vec2(x,z));return vec3((atan(x,z)/6.2831853+.5)*2048.,(.8*r.y-.6*R+17.)/70.*1024.,R);}
bool damp(vec3 r){return texelFetch(uFm,ivec2(wrap(r).xy),0).g>0.;}
// thickness, and its slope across the skin in rest space
float film(vec3 r,out vec3 g){vec3 m=wrap(r);float R=m.z;vec2 q=m.xy-.5,f=fract(q);ivec2 c=ivec2(floor(q)),e=c+ivec2(step(.5,f));
 float gu=mix(cell(ivec2(c.x+2,e.y),R),cell(ivec2(c.x+3,e.y),R),f.x)-mix(cell(ivec2(c.x-2,e.y),R),cell(ivec2(c.x-1,e.y),R),f.x),gv=mix(cell(ivec2(e.x,c.y+1),R),cell(ivec2(e.x,c.y+2),R),f.y)-mix(cell(ivec2(e.x,c.y-1),R),cell(ivec2(e.x,c.y),R),f.y);
 g=gu*.25*325.95/(R*R)*vec3(r.z+1.,0,-r.x)+gv*.5*14.6286*vec3(-.6*r.x/R,.8,-.6*(r.z+1.)/R);
 return mix(mix(cell(c,R),cell(c+ivec2(1,0),R),f.x),mix(cell(c+ivec2(0,1),R),cell(c+ivec2(1,1),R),f.x),f.y);}
vec3 rot(vec3 n,int id){return id==0?dirO(n,gr):normalize(n*mat3(uPI[id]));}
float inner(vec3 r){vec4 a=texture(uA,(r-VO)/VS);return min(dec(a.r)+(1.-uShow.x)*9.,min(dec(a.g)+(1.-uShow.y)*9.,dec(a.b)-.066+(1.-uShow.z)*9.));}
vec3 nIn(vec3 r,float e){vec2 k=vec2(1,-1);return normalize(k.xyy*inner(r+k.xyy*e)+k.yyx*inner(r+k.yyx*e)+k.yxy*inner(r+k.yxy*e)+k.xxx*inner(r+k.xxx*e)+1e-6);}
// coloured light arriving at p from the key light, through whatever gel is in the way
vec3 through(vec3 p,vec3 L,int n,float far){float t0=.3,t1=far;float path=0.,oc=1.;
 vec3 lo=vec3(1e3),hi=vec3(-1e3);
 if(uNP==1){lo=uPlo[0]-2.;hi=uPhi[0]+2.;vec3 a=(lo-p)/L,b=(hi-p)/L;vec3 mi=min(a,b),ma=max(a,b);t0=max(t0,max(mi.x,max(mi.y,mi.z)));t1=min(t1,min(ma.x,min(ma.y,ma.z)));if(t1<=t0)return vec3(1);}
 float ds=(t1-t0)/float(n);float t=t0+ds*(.5+.5*(h13(vec3(gl_FragCoord.xy,uTime*37.))-.5));
 for(int i=0;i<n;i++){vec3 r;int id;vec2 m=map(p+L*t,r,id);path+=ds*sat(.5-m.x/ds);oc=min(oc,sat(.5+m.y/(.013*t+.2)));t+=ds;}
 float g=uGelOn;return exp(-uSig*path*.9*g)*mix(.10,1.,oc)*(1.-.10*g*sat(path));}
vec4 floorCol(vec3 p){ // concrete, rgb + gloss
 float n=fbm(vec3(p.xz*.09,1.)),m=vn(vec3(p.xz*1.7,3.)),f=vn(vec3(p.xz*9.,5.));
 vec3 c=mix(vec3(.50,.49,.47),vec3(.63,.615,.59),n)*(.93+.08*m+.05*f);
 vec2 j=abs(mod(p.xz+60.,120.)-60.);float ln=smoothstep(.28,.1,min(j.x,j.y));c*=1.-.45*ln;
 float sp=smoothstep(.80,.86,vn(vec3(p.xz*4.3,9.)));c*=1.-.10*sp;
 return vec4(c,.35+.3*n);}
vec3 shadeBase(vec3 p,vec3 rd){vec3 e=vec3(.05,0,0);vec3 n=normalize(vec3(base(p+e.xyy)-base(p-e.xyy),base(p+e.yxy)-base(p-e.yxy),base(p+e.yyx)-base(p-e.yyx)));
 float s=vn(p*14.)*.5+vn(p*31.)*.5;n=normalize(n+(s-.5)*.10);
 vec3 a=vec3(.035,.036,.038)*(.8+.5*s);vec3 sh=through(p+n*.2,uL,14,90.);
 vec2 b=abs(abs(p.xz)-vec2(15.4,9.4));float bolt=length(b);
 if(n.y>.6&&bolt<.75){a=vec3(.42,.42,.44);n=normalize(vec3((abs(p.xz)-vec2(15.4,9.4))*sign(p.xz)*.7,1.).xzy);if(bolt<.34)a*=.25;}
 float wt=0.;if(n.y>.5&&uShow.w>.5){float w=texture(uFl,p.xz/240.+.5).r+(vn(vec3(p.xz*2.2,2.))-.5)*.12*step(.02,texture(uFl,p.xz/240.+.5).r);wt=smoothstep(.16,.24,w);a=mix(a,BLOOD*.6,wt);n=normalize(mix(n,vec3(0,1,0),wt*.9));}
 vec3 c=a*(sh*sat(dot(n,uL))*3.2*uKey+back(vec3(0,1,0))*(.5+.5*n.y)*.7);
 float F=.04+.5*pow(1.-sat(dot(n,-rd)),5.);vec3 q=env(reflect(rd,n));return c+min(q,vec3(3.))*F*mix(.45,1.4,wt)*mix(vec3(.4),vec3(1),sh);}
vec3 flash(vec3 p,vec3 n){vec3 d=uFlashP-p;float r=dot(d,d);return vec3(1.,.72,.38)*uFlash*900./(r+60.)*(.35+.65*sat(dot(n,d)/sqrt(r)));}
// floor, plinth and studio backdrop for a ray that has left the gel
vec3 world(vec3 ro,vec3 rd,bool full,out vec3 hp){hp=ro+rd*900.;vec3 sky=back(rd);
 float tb=1e4;{vec3 a=(vec3(-17.9,0,-11.9)-ro)/rd,b=(vec3(17.9,3.2,11.9)-ro)/rd;vec3 mi=min(a,b),ma=max(a,b);float t0=max(max(mi.x,max(mi.y,mi.z)),0.),t1=min(ma.x,min(ma.y,ma.z));
  if(t1>t0){float t=t0;for(int i=0;i<18;i++){float d=base(ro+rd*t);if(d<.02){tb=t;break;}t+=d;if(t>t1)break;}}}
 if(tb<9e3){hp=ro+rd*tb;return shadeBase(hp,rd);}
 if(rd.y>=-.0005)return sky;
 float t=-ro.y/rd.y;vec3 p=ro+rd*t;hp=p;float R=length(p.xz);float fade=smoothstep(110.,330.,R);if(fade>=1.)return mix(sky,back(vec3(0,0,-1)),.5);
 vec4 f=floorCol(p);vec3 n=vec3(0,1,0);
 vec3 sh=R<150.?through(p+vec3(0,.05,0),uL,full?26:14,120.):vec3(1);
 float bo=base(p+vec3(0,.6,0));float ao=sat(.25+bo/7.);vec3 rr;int ii;float md=min(map(p+vec3(0,2.5,0),rr,ii).x,30.);ao*=.55+.45*sat(md/7.);
 vec2 uv=p.xz/240.+.5;float w=0.;vec2 g=vec2(0);
 if(uShow.w>.5&&all(greaterThan(uv,vec2(0)))&&all(lessThan(uv,vec2(1)))){float e=1./1024.;w=texture(uFl,uv).r;float ns=(vn(vec3(p.xz*2.2,2.))-.5)*.10;
  g=vec2(texture(uFl,uv+vec2(e,0)).r-texture(uFl,uv-vec2(e,0)).r,texture(uFl,uv+vec2(0,e)).r-texture(uFl,uv-vec2(0,e)).r);w=w+ns*step(.02,w);}
 float wet=smoothstep(.16,.24,w);
 vec3 a=mix(f.rgb,mix(vec3(.17,.006,.006),BLOOD*.5,smoothstep(.2,.75,w)),wet);
 float edge=wet*(1.-smoothstep(.24,.6,w));vec3 nn=normalize(vec3(-g.x*3.2*edge,1.,-g.y*3.2*edge)+vec3(0.));
 vec3 c=a*(sh*uL.y*2.45*uKey*mix(.30,1.,exp(-R*R/9000.))+back(vec3(0,1,0))*.62*ao)+a*flash(p,n);
 vec3 rf=reflect(rd,wet>.3?nn:n);float F=(wet>.3?.04:.022)+(wet>.3?.96:.45*f.a)*pow(1.-sat(-rd.y),5.);
 vec3 q=wet>.3?env(rf):back(rf);
 if(full&&F>.03&&R<120.){vec3 s=p+rf*.4;float hit=0.;for(int i=0;i<18;i++){vec3 r2;int i2;float d=min(min(map(s,r2,i2).x,base(s)),30.);if(d<.15){hit=1.;break;}s+=rf*d;if(s.y>75.)break;}
  if(hit>.5)q=base(s)<.3?vec3(.04):mix(vec3(.62,.33,.10),vec3(.8),step(uSig.b,.05))*.75;}
 c+=q*F*mix(.55,1.,wet)*mix(vec3(.5),vec3(1.),sh);
 return mix(c,mix(sky,back(vec3(0,0,-1)),.5),fade);}
vec3 lit(vec3 al,float gl,vec3 n,vec3 p,vec3 rd,vec3 key,float ao);
vec3 shadeMetal(vec3 p,vec3 rd){vec3 e=vec3(.02,0,0);vec3 n=normalize(vec3(metal(p+e.xyy)-metal(p-e.xyy),metal(p+e.yxy)-metal(p-e.yxy),metal(p+e.yyx)-metal(p-e.yyx))+1e-7);
 float m=0.,bd=.1;for(int i=0;i<uNB;i++){float d=cap(p,i);if(d<bd){bd=d;m=uBm[i];}}
 if(uBl==1){float gp=grip(p);if(gp<bd&&gp<blade(p)){vec3 r=reflect(rd,n);return vec3(.022,.021,.020)*(3.*uKey*sat(dot(n,uL))+.8*back(n))+min(env(r),vec3(4.))*.035;}n=normalize(n+vec3(vn(p*vec3(3.,40.,3.))-.5)*.05);}
 if(uBl>1){float k;if(club(p,k)<bd){vec3 q=(uBlI*vec4(p,1)).xyz;float bl=uBlS.x*smoothstep(5.5,1.,-q.y+abs(q.x)*.25+3.*vn(q*1.3))*smoothstep(.25,.6,vn(q*2.1+4.));
   if(k>.5){float g=vn(q*vec3(.35,5.,5.));vec3 al=k>1.5?vec3(.035,.034,.033)*(.8+.4*vn(q*9.)):mix(vec3(.40,.22,.085),vec3(.62,.40,.19),g)*(.85+.3*vn(q*vec3(.12,1.4,1.4)));return lit(mix(al,vec3(.16,.004,.003),bl),k>1.5?.35:mix(.8,1.6,bl),n,p,rd,vec3(1),1.);}
   if(bl>.5)return lit(vec3(.17,.004,.003),1.6,n,p,rd,vec3(1),1.);n=normalize(n+(vec3(vn(q*vec3(9.,9.,2.)),vn(q*vec3(9.,9.,2.)+7.),vn(q*6.))-.5)*.06);vec3 r=reflect(rd,n);return vec3(.52,.53,.55)*(min(env(r),vec3(3.))*.62+.10+.5*uKey*sat(dot(n,uL)))+.012;}}
 vec3 tint=m>1.5?vec3(.42,.43,.46):m>.5?vec3(.95,.58,.34):vec3(.80,.82,.85);vec3 r=reflect(rd,n);
 return tint*(min(env(r),vec3(3.5))*.85+.06)+.02;}
const vec3 EL=vec3(-2.86,55.73,6.62),ER=vec3(2.73,55.73,6.62);
vec3 lit(vec3 al,float gl,vec3 n,vec3 p,vec3 rd,vec3 key,float ao){vec3 c=al*(key*sat(dot(n,uL))*3.3*uKey+mix(uBgA*.7,uBgB,.5+.5*n.y)*ao*.62+sat(dot(n,normalize(vec3(1.,.32,-.55))))*.5*uKey*ao)+al*flash(p,n);
 float F=.03+.6*pow(1.-sat(dot(n,-rd)),5.);return c+min(env(reflect(rd,n)),vec3(4.))*F*gl*ao*mix(vec3(.35),vec3(1.),key);}
#ifdef WEAR
vec3 nWear(vec3 r,int id,float g){vec2 k=vec2(1,-1);const float e=.09;return normalize(k.xyy*wear(r+k.xyy*e,id,g)+k.yyx*wear(r+k.yyx*e,id,g)+k.yxy*wear(r+k.yxy*e,id,g)+k.xxx*wear(r+k.xxx*e,id,g)+1e-6);}
#endif
vec3 nFace(vec3 r){vec2 k=vec2(1,-1);const float e=.05;
#define FQ(o) face(r+o,texture(uG,(r+o-VO)/VS).r)
 return normalize(k.xyy*FQ(k.xyy*e)+k.yyx*FQ(k.yyx*e)+k.yxy*FQ(k.yxy*e)+k.xxx*FQ(k.xxx*e)+1e-6);}
#ifdef WEAR
float weave(vec3 r){vec2 u=abs(r.z)>9.&&r.y<44.||r.y>50.?r.xy:r.zy;u*=5.2;return .5+.25*(sin(u.x*6.283)*sign(sin(u.y*3.1416))+sin(u.y*6.283));}
vec3 shadeWear(vec3 p,vec3 r,int id,vec3 rd,float g){wear(r,id,g);int kind=ak;vec3 n0=nWear(r,id,g);vec3 al;float gl=.10;float n1=fbm(r*.8),n2=vn(r*9.);
 const vec3 GRN=vec3(.070,.078,.050);
 if(kind==3){al=mix(GRN,vec3(.095,.088,.058),smoothstep(.45,.6,vn(r*.42+3.)))*(.9+.25*n2);gl=.30;n0=normalize(n0+(vec3(vn(r*16.),vn(r*16.+7.),vn(r*16.+13.))-.5)*.16);
  float cl=54.2+6.*smoothstep(1.,8.,r.z)+1.6*smoothstep(-1.,-7.,r.z);al=mix(al,vec3(.018),smoothstep(.62,.5,r.y-cl));
  if(abs(r.x)<1.65&&abs(r.y-62.6)<1.3&&r.z>10.){al=vec3(.022);gl=.6;}
  vec2 b=vec2(abs(r.z)-4.2,r.y-(58.6+.0*r.z));if(length(b)<.36&&abs(r.x)>5.){al=vec3(.05);gl=.8;}}
 else if(kind==4){al=vec3(.045,.047,.036)*(.75+.5*weave(r));}
 else{al=(kind==2?GRN:vec3(.030,.034,.042))*(.74+.5*weave(r))*(.85+.3*n1);
  if(kind==2){float y=r.y-11.4,f=fract(y/3.7),on=step(0.,y)*step(y,18.4)*step(abs(r.x),10.2);float web=smoothstep(.0,.05,f)*smoothstep(.68,.63,f)*on;al=mix(al,al*1.28+.006,web);float sx=abs(fract(r.x/3.4+.5)-.5)*3.4;al*=1.-.55*web*smoothstep(.17,.05,sx);
   float ed=smoothstep(.09,.0,abs(f-.02))+smoothstep(.06,0.,abs(f-.68));al*=1.-.5*ed*on;n0=normalize(n0+vec3(0,(smoothstep(.1,.0,f)-smoothstep(.58,.68,f)*step(f,.7))*on*.55,0));
   if(r.z>0.&&abs(r.x)<5.4&&r.y>30.6&&r.y<33.6){al=vec3(.028,.030,.024)*(.6+.9*vn(r*22.));}}
  else{float e=abs(fract((r.x+r.y)*.16)-.5);al*=1.-.35*smoothstep(.02,.0,e);e=abs(fract((r.x-r.y)*.16)-.5);al*=1.-.35*smoothstep(.02,.0,e);
   if(r.y>9.5&&r.y<13.5&&abs(r.x)>8.){float q=smoothstep(.12,.0,min(abs(r.y-9.7),abs(r.y-13.3)));al=mix(vec3(.020,.022,.027)*(.7+.6*vn(r*24.)),al*.5,q);}}}
 float ao=1.;for(int i=0;i<uNH;i++){vec3 k=r-uHo[i].xyz;float t=dot(k,uHd[i].xyz);if(abs(t)>3.)continue;vec3 q=k-uHd[i].xyz*t;float l=length(q),R=abs(uHo[i].w),nn=vn(k*4.+float(i)*5.);bool dent=uHo[i].w<0.;
  vec2 dv=normalize(vec2(dot(q,vec3(.6,.2,.77)),q.y+.3*q.x)+1e-4);float fr=.45+1.1*vn(vec3(dv*(2.5+R*5.),float(i)*3.));
  float x=l<R?l/R:1.+(l-R)/(min(R,.75)*fr+.03);vec3 core=kind==3?vec3(.30,.27,.16):kind==2?vec3(.42,.41,.38):vec3(.44,.36,.15);
  if(x<2.6){float a=smoothstep(dent?1.15:2.3,dent?.7:1.2,x);al=mix(al,core*(.35+.9*vn(k*14.)),a*.85);al*=mix(1.,.35,smoothstep(1.,.2,x)*(dent?.8:1.));if(dent){n0=normalize(n0+q/max(l,.05)*-.9*smoothstep(1.2,.5,x)*smoothstep(0.,.3,x));}ao*=mix(1.,.5,smoothstep(1.,0.,x));}
  if(kind==3&&dent)al=mix(al,vec3(.16,.155,.14),smoothstep(2.4,1.2,x)*.5);
  float bu=uHk[i].y;if(bu>.5)al=mix(al,vec3(.012),smoothstep(R+2.6,R+.1,l+(nn-.5)*2.2+(vn(vec3(dv*7.,2.))-.5)*1.4)*.94);
  float w=uHk[i].x;if(w>.02&&uShow.w>.5){float drip=max(0.,-q.y)*smoothstep(1.1,.0,abs(q.x))*.6;float s=smoothstep(w,w*.55,l-drip+(nn-.5)*1.1);al=mix(al,vec3(.060,.004,.004),s*.9);gl=mix(gl,.8,s);}}
 vec3 n=rot(n0,id);if(dot(n,rd)>0.)n=normalize(n-rd*dot(n,rd)*1.05);vec3 key=through(p+n*.35,uL,10,46.);return lit(al,gl,n,p,rd,key,ao*sat(.6+.4*wear(r+n0*1.2,id,g)/1.0));}
#endif
vec3 shadeFace(vec3 p,vec3 r,int id,vec3 rd,float g,bool wetSurf){face(r,g);int k=fk;vec3 n0=nFace(r);vec3 al;float gl=1.,ao=1.;vec3 S=texture(uS,(r-VO)/VS).rga;
 if(k<3){vec3 e=gz(r-(k==1?E0:E1));vec3 q=normalize(e);float an=acos(clamp(q.z,-1.,1.)),th=atan(q.y,q.x),pu=k==1?uEye.z:uEye.w;
  al=vec3(.70,.665,.61);float ve=smoothstep(.60,.70,fbm(vec3(q.xy*8.,q.z*2.)+float(k)*4.));al=mix(al,vec3(.55,.10,.08),ve*(.18+uBrow.w)*smoothstep(.55,1.1,an));al=mix(al,vec3(.62,.32,.26),smoothstep(.8,1.35,an)*.5);
  float iris=smoothstep(.535,.495,an);float ray=vn(vec3(cos(th)*9.,sin(th)*9.,an*5.));vec3 ic=mix(vec3(.050,.085,.10),vec3(.20,.27,.25),ray)*(.7+.6*smoothstep(.2,.45,an));ic=mix(ic,vec3(.17,.10,.035),smoothstep(pu+.13,pu+.02,an)*.7);ic*=mix(1.,.22,smoothstep(.40,.53,an));
  al=mix(al,ic,iris);al=mix(al,vec3(.003),smoothstep(pu+.022,pu-.012,an));
  // shade under the upper lid
  vec3 h=r-(k==1?E0:E1);float u=h.y*cos(uLid.x)-h.z*sin(uLid.x);al*=mix(.42,1.,smoothstep(.0,-.42,u));gl=1.6;n0=normalize(mix(n0,q.z>.0?normalize(r-(k==1?E0:E1)):n0,.5));
  if(uLid.w>.5){al=mix(al,vec3(.42,.42,.40),.30);gl=.5;}}
 else if(k<5){vec3 h=r-(k==3?E0:E1);float u=h.y*cos(uLid.x)-h.z*sin(uLid.x),l=h.z*sin(uLid.y)-h.y*cos(uLid.y);al=mix(vec3(.60,.405,.30),vec3(.52,.30,.235),vn(r*3.))*(.9+.2*vn(r*12.));float ed=max(u,l);al=mix(al,vec3(.42,.17,.14),smoothstep(.16,.03,ed)*.6);if(u>l)al=mix(al,vec3(.02,.014,.011),smoothstep(.115,.05,ed)*(.72+.28*vn(vec3(h.x*9.,1.,1.))));al*=1.-.25*smoothstep(.05,.0,abs(u-.42))*step(l,u);gl=.35;}
 else{float h=vn(vec3(r.x*9.+r.y*7.*sign(r.x),r.y*3.,1.))*.6+vn(vec3(r.x*21.,r.y*9.,4.))*.6;al=mix(vec3(.014,.009,.006),vec3(.075,.048,.030),h);gl=.12;n0=normalize(n0+vec3(vn(r*12.)-.5,vn(r*12.+5.)-.5,0.)*.8);}
 al=mix(al,BLOOD*.8,smoothstep(.2,.6,S.r)*uShow.w*(k<3?.55:.85));vec3 n=rot(n0,id);if(dot(n,rd)>0.)n=normalize(n-rd*dot(n,rd)*1.05);
 float dep=max(-g,0.);vec3 key=exp(-uSig*dep*1.6*uGelOn);
#ifdef WEAR
 if(uHelm>0)key*=through(p+n*.4+vec3(0,.2,.3),uL,8,24.);
#endif
 return lit(al,gl*(wetSurf?1.:.55),n,p,rd,key,ao);}
vec3 shadeIn(vec3 p,vec3 r,int id,vec3 rd,bool wetSurf){gr=r;
 {float g0=texture(uG,(r-VO)/VS).r+max(bx(r,VO,VO+VS),0.);
#ifdef WEAR
  if(wear(r,id,g0)<.05)return shadeWear(p,r,id,rd,g0);
#endif
  if(id==uHPc&&uShow.y>.5&&face(r,g0)<.05)return shadeFace(p,r,id,rd,g0,wetSurf);}
 vec3 c=(r-VO)/VS;vec4 a=texture(uA,c),C=texture(uC,c),S=texture(uS,c);
 vec3 d=vec3(dec(a.r),dec(a.g),dec(a.b)-.066)+(1.-uShow.xyz)*9.;vec3 n0=nIn(r,.21);vec3 al;float gl=.25,sss=.0;
 float n1=fbm(r*1.1),n2=vn(r*5.);
 if(d.x<d.y&&d.x<d.z){vec3 bone=mix(vec3(.50,.40,.265),vec3(.64,.55,.40),n1)*(.86+.2*n2);
  vec3 cart=vec3(.56,.60,.57),teeth=vec3(.80,.76,.66);
  al=mix(mix(bone,cart,smoothstep(.15,.5,C.a)*.75),teeth,smoothstep(.6,.95,C.a));gl=.35;sss=.55;}
 else if(d.y<d.z){al=C.rgb;al*=al*.68;al*=.6+.8*n1;al*=.9+.2*n2;gl=.8;sss=.35;
  vec3 e=r.x<0.?EL:ER;vec3 k=r-e;if(dot(k,k)<1.6){vec3 kk=normalize(k);float an=length(kk.xy);
   al=vec3(.40,.345,.28);float ve=smoothstep(.62,.7,fbm(kk*7.+3.));al=mix(al,vec3(.7,.25,.2),ve*.35*smoothstep(.35,.8,an));
   if(kk.z>0.){float th=atan(kk.y,kk.x);vec3 ir=mix(vec3(.055,.035,.022),vec3(.13,.085,.05),vn(vec3(th*9.,an*7.,1.)));
    al=mix(ir,al,smoothstep(.47,.52,an));al*=mix(1.,.4,smoothstep(.06,0.,abs(an-.48)));al=mix(vec3(.004),al,smoothstep(.17,.20,an));}gl=.8;n0=normalize(mix(n0,kk,.8));sss=0.;}}
 else{al=mix(vec3(.135,.014,.011),vec3(.050,.026,.045),smoothstep(.3,.7,a.a));al*=.75+.5*n2;gl=.7;sss=.3;}
 float st=S.r*uShow.w;al=mix(al,BLOOD*(.7+.8*n1),smoothstep(.12,.55,st+(n2-.5)*.25*step(.02,st))*.93);al=mix(al,vec3(.015),smoothstep(.1,.7,S.a));gl=mix(gl,1.,st);
 vec3 n=rot(n0,id);if(dot(n,rd)>0.)n=normalize(n-rd*dot(n,rd)*1.05);
 // light reaching this point through the gel
 float g=uGelOn;float dep=max(-texture(uG,c).r,0.);float path=0.,oc=1.;float t=.35;
#ifdef MULTI
 vec3 ll=id==0?dirI(uL,r):mat3(uPI[id])*uL;
#else
 vec3 ll=dirI(uL,r);
#endif

 for(int i=0;i<9;i++){vec3 cc=(r+n0*.12+ll*t-VO)/VS;vec4 aa=texture(uA,cc);vec2 m=vec2(texture(uG,cc).r,min(dec(aa.r)+(1.-uShow.x)*9.,min(dec(aa.g)+(1.-uShow.y)*9.,dec(aa.b)+(1.-uShow.z)*9.))+.05);float ds=.55+.42*t;path+=ds*sat(.5-m.x/ds);oc=min(oc,sat(.5+m.y/(.10*t+.10)));t+=ds;if(m.x>4.)break;}
 vec3 key=exp(-uSig*path*.75*g)*mix(.10,1.,oc);
 float ao=sat(.35+.65*(inner(r+n0*.45)/.45))*sat(.45+.55*inner(r+n0*1.3)/1.3);oc=mix(oc,1.,.22*sss);
 vec3 amb=exp(-uSig*dep*.8*g)*(mix(uBgA*.7,uBgB,.5+.5*n.y))*ao;
 float nl=dot(n,uL);float df=mix(sat(nl),sat(nl*.6+.4),sss);
 float bk=sat(dot(n,normalize(vec3(1.,.32,-.55))))*.55;
 vec3 col=al*(key*df*3.3*uKey+amb*.52+bk*uKey*exp(-uSig*dep*g)*ao)+al*flash(p,n);
 vec3 hr=reflect(rd,n);float F=.03+.5*pow(1.-sat(dot(n,-rd)),5.);col+=min(env(hr),vec3(4.))*F*gl*(wetSurf?1.:.22)*mix(.3,1.,oc)*ao;
 return col;}
// running blood: thin parts are a clear red, thick parts go dark, and it bulges and shines like a liquid.
// c0: what the ray had gathered before it, T: what still gets through there, c: everything gathered in the end
vec3 gore(vec3 r,vec3 n,vec3 rd,int id,float occ,vec3 c0,vec3 T,vec3 c){vec3 g;float fh=film(r,g);if(fh<=.012)return c;g*=.17;vec3 rn=normalize(id==0?dirI(n,r):mat3(uPI[id])*n);g-=rn*dot(g,rn);gr=r;if(id==0)g=dirO(g,r);else g=g*mat3(uPI[id]);vec3 fn=normalize(n-g*1.1);if(dot(fn,rd)>-.05)fn=normalize(fn-rd*(dot(fn,rd)+.06));
 float a=1.-exp(-(fh-.012)*5.2);vec3 tr=exp(-fh*vec3(1.5,26.,30.)/max(.35,-dot(n,rd)));float nl=sat(dot(fn,uL)*.8+.2);vec3 bc=mix(vec3(.165,.0052,.004),vec3(.050,.0016,.0016),smoothstep(.06,.45,fh))*(nl*2.6*uKey+back(fn)*.55);
 vec3 br=reflect(rd,fn);float bf=.028+.972*pow(1.-sat(-dot(fn,rd)),5.);vec3 sp=min(env(br),vec3(5.))*bf*occ*smoothstep(.02,.12,fh);return c0+T*(a*bc+sp)+(c-c0)*(1.-a)*tr*(1.-bf*.8);}
void main(){
 vec2 q=((gl_FragCoord.xy+uJ)/uRes*2.-1.)*vec2(uRes.x/uRes.y,1.)*uTan;
 vec3 rd=normalize(uX*q.x+uY*q.y-uZ),ro=uRo,p=ro;vec3 T=vec3(1),col=vec3(0);bool in_=false,done=false;vec3 first=vec3(0);bool got=false;vec3 so=uRo;int bounce=0,kd=0,hi=0;vec3 hr=vec3(0);int bI=-1;vec3 bR=vec3(0),bN=vec3(0),bD=vec3(0),bT=vec3(0),bC=vec3(0);float bO=1.;float tr=0.;bool miss=false;
#ifndef MULTI
 if(uNB==0&&uBl==0){vec3 a=(uPlo[0]-2.-ro)/rd,b=(uPhi[0]+2.-ro)/rd,mi=min(a,b),ma=max(a,b);float t0=max(mi.x,max(mi.y,mi.z)),t1=min(ma.x,min(ma.y,ma.z));
  vec3 a2=(vec3(-17.9,0,-11.9)-ro)/rd,b2=(vec3(17.9,3.3,11.9)-ro)/rd,m2=min(a2,b2),M2=max(a2,b2);float s0=max(m2.x,max(m2.y,m2.z)),s1=min(M2.x,min(M2.y,M2.z));
  bool hB=t1>max(t0,0.),hP=s1>max(s0,0.);if(uNC==0||hB||hP){if(!hB&&!hP)miss=true;else if(uNC==0)p+=rd*max(0.,min(hB?t0:1e5,hP?s0:1e5));}}
#endif

 for(int i=0;i<uSteps&&!miss;i++){
  vec3 r;int id;vec2 m=map(p,r,id);
#ifdef METAL
  float me=metal(p);
#else
  const float me=1e3;
#endif

  if(!in_){
   float bd=base(p);float d=min(min(min(m.x+(1.-uGelOn)*99.,m.y),me),bd);
   if(p.y<0.||(rd.y>0.&&p.y>95.)||length(p-uRo)>520.)break;
   if(d<.028){
    if(me<=d+1e-4){if(!got){first=p;got=true;}kd=1;break;}
    if(bd<=d+1e-4){if(!got){first=p;got=true;}kd=2;break;}
    if(m.y<=m.x||uGelOn<.5){if(!got){first=p;got=true;}kd=3;hr=r;hi=id;break;}
    if(!got){first=p;got=true;}
    vec3 n=nGel(p,.24);vec3 rc=(r-VO)/VS;vec4 S=texture(uS,rc);
    float cut=texture(uC,rc).a>2.?1.:0.;float bump=S.g;
    n=normalize(n+(vec3(vn(r*.55),vn(r*.55+9.),vn(r*.55+17.))-.5)*.05+(vec3(vn(r*2.6),vn(r*2.6+9.),vn(r*2.6+17.))-.5)*(.014+.55*bump)+(vec3(vn(r*9.),vn(r*9.+9.),vn(r*9.+17.))-.5)*(.004+.25*bump));
    if(dot(n,rd)>-.02)n=normalize(n-rd*(dot(n,rd)+.03));
    float cs=sat(-dot(n,rd));float F=.034+.966*pow(1.-cs,5.);vec3 rf=reflect(rd,n);
    vec3 r9;int i9;float occ=sat(.35+map(p+rf*3.,r9,i9).x/3.);
    // fluid film
    float st=S.r*uShow.w;float nz=fbm(r*3.1)-.5;float cv=smoothstep(.34,.50,st+nz*.42*step(.02,st));
    float ch=smoothstep(.15,.7,S.a+nz*.3*step(.02,S.a));
    vec3 re=env(rf);if(rf.y<0.)re=mix(re,uBgA*.5,.3);
    col+=T*F*re*mix(.35,1.,occ)*(1.-ch*.8);T*=1.-F;
    if(cv>0.){vec3 h=vec3(.42,0,0);vec3 gs=vec3(texture(uS,rc+h.xyy/VS).r-texture(uS,rc-h.xyy/VS).r,texture(uS,rc+h.yxy/VS).r-texture(uS,rc-h.yxy/VS).r,texture(uS,rc+h.yyx/VS).r-texture(uS,rc-h.yyx/VS).r);
     gr=r;vec3 bn=normalize(n-rot(gs+1e-5,id)*1.25+(vec3(vn(r*1.9+3.),vn(r*1.9+11.),vn(r*1.9+19.))-.5)*.30);if(dot(bn,rd)>-.05)bn=normalize(bn-rd*(dot(bn,rd)+.06));float nl=sat(dot(bn,uL)*.75+.25);float thk=smoothstep(.4,.95,st);
     vec3 bc=mix(vec3(.125,.0045,.0035),vec3(.040,.0012,.0015),thk)*(nl*2.7*uKey+back(bn)*.6);vec3 br=reflect(rd,bn);float bf=.035+.965*pow(1.-sat(-dot(bn,rd)),5.);bc+=min(env(br),vec3(5.))*bf*(.55+.45*occ);col+=T*cv*.96*bc;T*=1.-cv*.96;}
    if(bounce<1&&uShow.w>.5&&damp(r)){bR=r;bN=n;bD=rd;bT=T;bC=col;bI=id;bO=.5+.5*occ;} // blood here: shaded once, after the walk
    if(ch>0.){col+=T*ch*vec3(.018,.015,.013)*(1.+2.*sat(dot(n,uL)));T*=1.-ch*.96;}
    float lip=id==uHPc&&r.z>4.?exp(-pow(r.x/3.6,2.)-pow((r.y-49.6)/3.2,2.)):0.;rd=refract(rd,n,1./mix(IOR,1.05,min(1.,lip*1.5)));in_=true;p+=rd*.07;bounce++;if(max(T.r,max(T.g,T.b))<.02){done=true;break;}
   }else{float s=max(d*.86,.015);p+=rd*s;tr+=s;}
  }else{
   if(me<.02){kd=1;break;}
   if(m.y<.028){kd=4;hr=r;hi=id;break;}
   if(m.x>.014){
    vec3 n=nGel(p,.24);vec4 S=texture(uS,(r-VO)/VS);n=normalize(n+(vec3(vn(r*2.6),vn(r*2.6+9.),vn(r*2.6+17.))-.5)*(.02+.45*S.g));
    float st=S.r*uShow.w;float cv=smoothstep(.34,.5,st+(fbm(r*3.1)-.5)*.42*step(.02,st))*.9;
    if(cv>0.){col+=T*cv*BLOOD*(.5+1.3*sat(dot(n,uL)*.5+.5)*uKey);T*=1.-cv;}
    if(bounce>6||max(T.r,max(T.g,T.b))<.02)break;
    if(dot(n,rd)<0.)n=-n;vec3 x=refract(rd,-n,IOR);float cs=sat(dot(rd,n));
    if(dot(x,x)<.1){rd=reflect(rd,-n);p+=rd*.09-n*.03;}
    else{float F=.0245+.9755*pow(1.-sat(dot(x,n)),5.);T*=1.-F*.9;rd=x;in_=false;p+=rd*.07;so=p;}
    bounce++;continue;}
   vec3 rc=(r-VO)/VS;vec4 S=texture(uS,rc);float lung=S.b*uShow.y;vec3 Lr=id==0?mix(uLt,uLh,smoothstep(42.,50.,r.y)):uL,L2=vec3(.92,.29,-.5);
   float mx=(S.r+S.g>.02)?.42:lung>.02?.75:1.5;
   float s=clamp(min(min(m.y,me)*(uMoving+uNC>0?.86:.93),max(-m.x*.95,.06)),.05,mx);
   float dep=max(-m.x,0.);
   float g1=max(-texture(uG,rc+Lr*3.2/VS).r,0.),g2=max(-texture(uG,rc+L2*3.2/VS).r,0.);
   float d1=dep*.5+g1*1.5,d2=dep*.5+g2*1.5;
   vec3 lit=uKey*(exp(-(uSig*1.25+.05)*d1)*1.15+vec3(.86,.93,1.)*exp(-(uSig*1.25+.09)*d2)*.62)+back(vec3(0,1,0))*exp(-uSig*dep*1.1)*.30+flash(p,uL)*.4;
   vec3 sg=uSig;vec3 sc=vec3(uHaze);vec3 sa=vec3(1.,.85,.60);
   if(lung>.01){float nn=.55+.9*fbm(r*1.7);float L=lung*nn;sg+=vec3(.012,.10,.085)*L;col+=T*s*L*.17*vec3(.42,.15,.115)*lit;T*=exp(-.17*L*s);}
   if(S.g>.02){float a=vnx(r*vec3(.34,.40,.37)+3.)-.5+.05*(vn(r*2.1)-.5),b=vnx(r.yzx*vec3(.52,.44,.58)+21.)-.5+.04*(vn(r*2.7+5.)-.5);float w=.007+.016*S.g;float sh=max(smoothstep(w,0.,abs(a))*step(.12,S.g),smoothstep(w,0.,abs(b))*step(.28,S.g));float k=(sh*4.2+.07)*S.g;col+=T*(1.-exp(-k*s*1.5))*mix(vec3(.95,.90,.80),BLOOD*4.,sat(S.r*1.6*uShow.w))*lit*.62;T*=exp(-k*s*1.5);}
   if(S.r>.01&&uShow.w>.5){float k=S.r*S.r*(1.2+2.6*vn(r*2.3))*2.2;col+=T*(1.-exp(-k*s))*BLOOD*1.25*lit;T*=exp(-k*s*vec3(.6,1.6,1.6));}
   col+=T*sc*s*sa*lit;T*=exp(-(sg+sc)*s);
   p+=rd*s;if(max(T.r,max(T.g,T.b))<.012){done=true;break;}
  }}
#ifdef METAL
 if(kd==1){col+=T*shadeMetal(p,rd);done=true;}
#endif
 if(kd==2){col+=T*shadeBase(p,rd);done=true;}else if(kd>2){col+=T*shadeIn(p,hr,hi,rd,kd==3);done=true;}
 vec3 hp;if(!done){vec3 w=world(in_?p:so,rd,!got,hp);if(in_)w*=.8;col+=T*w;if(!got)first=hp;}
 vec4 c=uVP*vec4(first,1);gl_FragDepth=clamp(c.z/c.w*.5+.5,0.,.99999);
 if(bI>=0)col=gore(bR,bN,bD,bI,bO,bC,bT,col);
 o=vec4(max(col,0.),1.);}`;

// droplets, gel crumbs, bone chips, sparks: sphere impostors stretched along their velocity
export const partVS=`#version 300 es
precision highp float;layout(location=0)in vec4 aP;layout(location=1)in vec4 aV;uniform mat4 uVP;uniform vec3 uX,uY,uZ,uRo;
out vec2 q;flat out vec4 P;flat out float K;flat out vec3 S,A;flat out float ln;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
 float r=aP.w;vec3 w=normalize(uRo-aP.xyz);vec3 vv=aV.xyz;vec3 a=vv-w*dot(vv,w);float l=length(a);vec3 ax=l>1e-4?a/l:uX;vec3 b=cross(w,ax);float st=1.+l;
 K=aV.w;P=aP;q=c*1.35;S=b;A=ax;ln=st;vec3 p=aP.xyz+(ax*c.x*st+b*c.y/sqrt(st))*r*1.35;gl_Position=uVP*vec4(p,1);}`;
export const partFS=`#version 300 es
precision highp float;in vec2 q;flat in vec4 P;flat in float K;flat in vec3 S,A;flat in float ln;uniform vec3 uRo;uniform mat4 uVP;uniform vec3 uSig;layout(location=0)out vec4 o;${common}
void main(){vec3 w=normalize(uRo-P.xyz);float R=1.;vec2 u=q;float th=atan(u.y,u.x);
 if(K>.5&&K<2.5)R=.72+.5*vn(vec3(cos(th)*1.6,sin(th)*1.6,P.w*40.+K));
 if(K>2.5){float f=1.-length(q)/1.35;if(f<=0.)discard;if(K>4.5){float g=f*f*.5;o=vec4(vec3(.16,.15,.14)*g,g);}else{float n=vn(vec3(q*2.2,P.w*60.+P.x*3.))*.8+vn(vec3(q*5.,P.y*4.))*.5;float g=smoothstep(.25,1.,f*.75+n*.45)*f;o=vec4(mix(vec3(.9,.16,.02),vec3(1.,.62,.24),g)*g*1.5*(K-2.5),g*.25);}gl_FragDepth=gl_FragCoord.z;return;}
 float d=length(u)/R;if(d>1.)discard;float z=sqrt(1.-d*d);vec3 n=normalize(A*u.x/R+S*u.y/R+w*z);
 if(K>.5)n=normalize(n+(vec3(vn(n*3.+P.w*9.),vn(n*3.+5.),vn(n*3.+11.))-.5)*1.1);
 vec3 rd=-w;vec3 rf=reflect(rd,n);float F=.03+.97*pow(1.-sat(dot(n,w)),5.);vec3 c;float nl=sat(dot(n,uL)*.7+.3);
 if(K<.5){c=vec3(.085,.0025,.0025)*(nl*2.3*uKey+back(n)*.6)+vec3(.34,.012,.01)*pow(1.-z,2.)*.55*uKey;}
 else if(K<1.5){vec3 t=exp(-uSig*(P.w*5.+.6));c=t*back(refract(rd,n,.73))*.62+t*nl*.35*uKey;}
 else c=vec3(.80,.72,.57)*(nl*2.2*uKey+back(n)*.5);
 c+=min(env(rf),vec3(5.))*F*(K>1.5?.3:1.);vec3 p=P.xyz+n*P.w*.9;vec4 k=uVP*vec4(p,1);gl_FragDepth=k.z/k.w*.5+.5;o=vec4(c,1);}`;
export const blobVS=`#version 300 es
layout(location=0)in vec4 a;flat out float k;void main(){gl_Position=vec4(a.xy/120.,0,1);gl_PointSize=max(1.5,a.z*1024./120.);k=a.w;}`;
export const blobFS=`#version 300 es
precision highp float;flat in float k;out vec4 o;void main(){float d=length(gl_PointCoord*2.-1.);if(d>1.)discard;float h=1.-d*d;o=vec4(k*h*h,0,0,1);}`;
export const accFS=`#version 300 es
precision highp float;in vec2 v;uniform sampler2D t;uniform float a;out vec4 o;void main(){vec3 c=texture(t,v).rgb;o=vec4(min(c,vec3(9.)),a);}`;
export const postFS=`#version 300 es
precision highp float;in vec2 v;uniform sampler2D t;uniform vec2 uPx;uniform float uSeed,uExp;out vec4 o;
vec3 tm(vec3 c){c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));return mix(c,c*c*(3.-2.*c),.28);}
vec3 s(vec2 p){return tm(texture(t,p).rgb);}float l(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){vec3 m=s(v);float a=l(s(v+uPx*vec2(-.75,-.75))),b=l(s(v+uPx*vec2(.75,-.75))),c=l(s(v+uPx*vec2(-.75,.75))),d=l(s(v+uPx*vec2(.75,.75))),e=l(m);
 float lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));
 if(hi-lo>.05){vec2 r=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float k=1./(min(abs(r.x),abs(r.y))+max((a+b+c+d)*.03,.008));r=clamp(r*k,-6.,6.)*uPx;
  vec3 A=.5*(s(v+r*(1./3.-.5))+s(v+r*(2./3.-.5)));vec3 B=A*.5+.25*(s(v-r*.5)+s(v+r*.5));float q=l(B);m=(q<lo||q>hi)?A:B;}
 vec2 u=v-.5;m*=1.-dot(u,u)*.32;float g=fract(sin(dot(gl_FragCoord.xy+uSeed,vec2(12.9898,78.233)))*43758.5453);m+=(g-.5)*.012;o=vec4(m,1);}`;
