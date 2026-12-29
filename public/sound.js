// Every sound is worked out from scratch as a waveform the first time it is needed, then played through a room.
const TAU=Math.PI*2,rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),noise=()=>Math.random()*2-1;
const buf=(s,sr)=>new Float32Array(Math.ceil(s*sr));
// noise through a resonant band whose centre and width move with time
function band(o,sr,t0,len,f,q,env,g){let l=0,b=0;const n=Math.floor(len*sr),i0=Math.floor(t0*sr);for(let i=0;i<n&&i0+i<o.length;i++){const t=i/sr,F=2*Math.sin(Math.PI*Math.min(.24,f(t)/sr)),h=noise()-l-b/q;b+=F*h;l+=F*b;if(i0+i>=0)o[i0+i]+=b*env(t)*g*Math.min(1,(n-i)/240)}}
function low(o,sr,t0,len,f,env,g){let a=0,b=0;const n=Math.floor(len*sr),i0=Math.floor(t0*sr);for(let i=0;i<n&&i0+i<o.length;i++){const t=i/sr,k=1-Math.exp(-TAU*Math.min(f(t),sr*.45)/sr);a+=k*(noise()-a);b+=k*(a-b);o[i0+i]+=b*env(t)*g*Math.min(1,(n-i)/240)}}
function tone(o,sr,t0,len,f,env,g,ph=0){let p=ph;const n=Math.floor(len*sr),i0=Math.floor(t0*sr);for(let i=0;i<n&&i0+i<o.length;i++){const t=i/sr;p+=TAU*f(t)/sr;o[i0+i]+=Math.sin(p)*env(t)*g*Math.min(1,(n-i)/240)}}
const ex=(T,A=.0006)=>t=>Math.min(1,t/A)*Math.exp(-t/T);
// a struck object: a handful of ringing modes
function ring(o,sr,t0,modes,T,g){for(const[f,a,k=1]of modes)tone(o,sr,t0,T*k*6,()=>f,ex(T*k,.0002),a*g,rnd(TAU))}
// shock front: a jump, then a fall below ambient pressure and back
function blastWave(o,sr,t0,T,g){const n=Math.floor(T*9*sr),i0=Math.floor(t0*sr);for(let i=0;i<n&&i0+i<o.length;i++){const x=i/sr/T;o[i0+i]+=(1-x)*Math.exp(-x)*g}}
// tissue sliding on tissue: a bed of noise whose pitch wanders, with small bubbles popping in it
function wet(o,sr,t0,len,n,g){let f=rnd(420,700),e=0;const N=Math.floor(len*sr),i0=Math.floor(t0*sr),w=[rnd(TAU),rnd(TAU),rnd(TAU)];let l=0,b=0;for(let i=0;i<N&&i0+i<o.length;i++){const t=i/sr,F0=f*(1+.45*Math.sin(t*61+w[0])+.25*Math.sin(t*143+w[1])),F=2*Math.sin(Math.PI*F0/sr),h=noise()-l-b/2.2;b+=F*h;l+=F*b;const m=.35+.65*Math.abs(Math.sin(t*47+w[2])*Math.sin(t*19+w[0]));o[i0+i]+=b*m*g*.55*Math.min(1,t/.012)*Math.pow(1-i/N,1.3)}
 for(let k=0;k<n;k++){const t=t0+len*.9*Math.pow(Math.random(),1.4),q=rnd(260,1100),T=rnd(.004,.010);tone(o,sr,t,T*5,x=>q*(1+x*rnd(14,30)),x=>Math.min(1,x/.002)*Math.exp(-x/T),g*rnd(.05,.22))}}
// roll off the top end, as air and distance do
function dull(o,sr,f,n=2){const k=1-Math.exp(-TAU*f/sr);for(let q=0;q<n;q++){let a=0;for(let i=0;i<o.length;i++){a+=k*(o[i]-a);o[i]=a}}return o}
// a slap: broadband at first, the high part gone within a few milliseconds
function slap(o,sr,f,T,g){band(o,sr,0,T*8,t=>f*(.55+.9*Math.exp(-t/(T*.5))),.8,ex(T,.0005),g);low(o,sr,0,T*6,t=>f*2.4*Math.exp(-t/(T*.6))+f*.6,ex(T*.8,.0005),g*1.6)}
function clicks(o,sr,t0,len,n,g){for(let k=0;k<n;k++){const t=t0+len*Math.random(),f=rnd(900,3200);ring(o,sr,t,[[f,1],[f*rnd(1.5,1.9),.5],[f*2.7,.25]],rnd(.0015,.005),g*rnd(.35,1));band(o,sr,t,.006,()=>f*1.6,1.2,ex(.0012),g*.8)}}
function finish(o,peak,drive=1){let m=0;for(let i=0;i<o.length;i++){o[i]=Math.tanh(o[i]*drive);m=Math.max(m,Math.abs(o[i]))}const k=peak/(m||1),e=Math.min(400,o.length);for(let i=0;i<o.length;i++)o[i]*=k*(i>o.length-e?(o.length-i)/e:1);return o}
export function bake(kind,a,sr){let o;const z=a||{};
 switch(kind){
 case'gun':{ // x: 0 for a .22, 1 for a .50
  const x=z.x,o2=o=buf(.55+.75*x,sr);if(z.v>345)band(o2,sr,0,.012,()=>5200-1800*x,.7,ex(.0016+.001*x,.0001),1.1);
  blastWave(o2,sr,.0004,.00028+.0022*x*x+.0004*x,2.6);blastWave(o2,sr,.0021+.002*x,.0004+.003*x*x,-.7);
  low(o2,sr,.0003,.5+.6*x,t=>7500*Math.exp(-t/(.018+.045*x))+260+500*x,ex(.020+.080*x,.0003),6.5+1.5*x);band(o2,sr,.0005,.22+.2*x,t=>(1500-900*x)*Math.exp(-t*2.2)+180,.75,ex(.017+.045*x,.0004),2.2);low(o2,sr,.004,.55+.7*x,t=>1100*Math.exp(-t/(.05+.1*x))+170-60*x,ex(.045+.16*x,.003),2.4+5*x);
  tone(o2,sr,.001,.5+.7*x,t=>(125-72*x)*Math.exp(-t*5)+34,ex(.035+.16*x,.002),.12+.95*x*x);
  if(z.auto){clicks(o2,sr,.038+.01*x,.004,2,.10);ring(o2,sr,.062,[[1750,.05],[3300,.04],[5200,.03]],.006,.7)}return finish(o2,1,1.25)}
 case'boom':o=buf(1.6,sr);blastWave(o,sr,0,.0022,3);low(o,sr,.0003,1.5,t=>6500*Math.exp(-t/.07)+130,ex(.16,.0004),7);tone(o,sr,.001,1.2,t=>62*Math.exp(-t*3)+26,ex(.24,.002),1.8);low(o,sr,.03,1.4,()=>240,ex(.3,.02),6);return finish(o,1,1.4);
 case'flesh':{const e=z.x??.5;o=buf(.42,sr);slap(o,sr,760-260*e,.012+.012*e,3.2);tone(o,sr,0,.25,t=>(175-45*e)*Math.exp(-t*7)+60,ex(.018+.022*e,.0015),.32+.25*e);wet(o,sr,.008,.13+.12*e,6+10*e|0,1.7);return finish(o,.8,1.15)}
 case'bone':o=buf(.25,sr);clicks(o,sr,0,.03+.05*(z.x??.5),4+8*(z.x??.5)|0,.8);low(o,sr,0,.06,()=>900,ex(.009),1.4);return finish(o,.7);
 case'soft':{const e=z.x??.5;o=buf(.35,sr);slap(o,sr,980-240*e,.010+.007*e,3.4);tone(o,sr,0,.22,t=>(150-30*e)*Math.exp(-t*6)+55,ex(.020+.014*e,.001),.42);band(o,sr,.002,.05,()=>2300,1,ex(.007),.8);return finish(o,.85,1.2)}
 case'plate':o=buf(.5,sr);ring(o,sr,0,[[1130,.8],[1870,.7],[2790,.55],[4210,.4],[6050,.25]],.011,1);band(o,sr,0,.05,()=>4300,.8,ex(.006,.0002),2);clicks(o,sr,.004,.05,9,.22);tone(o,sr,0,.2,()=>84,ex(.018,.001),.45);return finish(o,.9,1.2);
 case'helmet':o=buf(.45,sr);ring(o,sr,0,[[395,1],[742,.75],[1210,.6],[1980,.4],[3150,.2]],.020,1);band(o,sr,0,.03,()=>3000,.8,ex(.004,.0002),1.6);tone(o,sr,0,.2,()=>118,ex(.03,.001),.7);return finish(o,.9,1.1);
 case'wood':o=buf(.4,sr);ring(o,sr,0,[[172,.9,1.6],[538,1,1.1],[1140,.7],[1870,.45,.7],[2700,.25,.5]],.012,1);band(o,sr,0,.03,()=>2600,.8,ex(.003,.0002),1.5);return finish(o,.8,1.2);
 case'tock':o=buf(.4,sr);ring(o,sr,0,[[820,.5,1.2],[2140,.9],[3480,.6,.8],[5100,.4,.6]],.011,1);band(o,sr,0,.02,()=>3800,.8,ex(.0022,.0002),1.4);tone(o,sr,0,.12,()=>140,ex(.02,.001),.6);return finish(o,.75,1.1);
 case'metal':o=buf(.9,sr);ring(o,sr,0,[[612,.6,1.5],[1489,.8],[2571,.6,.8],[3960,.45,.6],[5630,.3,.5]],.065,1);band(o,sr,0,.02,()=>3500,.8,ex(.003,.0002),1);return finish(o,.6);
 case'case':{o=buf(1.3,sr);let t=.02,g=1;const big=z.x>.45,base=big?2650:3700;for(let k=0;k<5;k++){const d=rnd(.94,1.06);ring(o,sr,t,[[base*d,.5],[base*1.63*d,.7,.8],[base*2.41*d,.5,.6],[base*3.3*d,.25,.4]],.020+.012*(big?1:0),g);band(o,sr,t,.006,()=>5200,1,ex(.001),g*.5);t+=.20*Math.pow(.66,k)*rnd(.85,1.2)+.02;g*=rnd(.45,.7)}return finish(o,.5)}
 case'hull':o=buf(.8,sr);{let t=.02,g=1;for(let k=0;k<4;k++){ring(o,sr,t,[[920,.7],[1640,.5],[2900,.2]],.006,g);low(o,sr,t,.02,()=>1800,ex(.004),g*2);t+=.17*Math.pow(.62,k)+.02;g*=.5}}return finish(o,.45);
 case'swing':{const x=z.x??.5,L=z.len||.24+.16*x,f=1150-820*x,q=t=>Math.PI*Math.pow(Math.min(1,t/L),z.len?1.9:1);o=buf(L,sr);band(o,sr,0,L,t=>f*(.45+.75*Math.sin(q(t))**2),1.5,t=>Math.sin(q(t))**3,1);band(o,sr,0,L,t=>f*2.1,3,t=>Math.sin(q(t))**5,.25);dull(o,sr,f*2.4,1);return finish(o,.45)}
 case'slice':o=buf(.5,sr);band(o,sr,0,.22,t=>3100-6500*t,1.3,t=>Math.min(1,t/.008)*Math.exp(-t/.05),1.2);low(o,sr,.004,.16,()=>900,ex(.030,.002),2);wet(o,sr,.02,.32,12,2.4);dull(o,sr,6500,1);return finish(o,.75);
 case'stab':o=buf(.4,sr);slap(o,sr,900,.009,2.6);tone(o,sr,0,.12,()=>120,ex(.014,.001),.28);wet(o,sr,.012,.20,9,2);return finish(o,.7);
 case'drip':{o=buf(.12,sr);const f=rnd(620,1150);tone(o,sr,.002,.06,t=>f*(1+t*rnd(7,13)),ex(.010,.0008),1);low(o,sr,0,.02,()=>2600,ex(.0025),1.2);return finish(o,.5)}
 case'in':{const L=z.len||1.1,h=z.x||0;o=buf(L,sr);const e=t=>Math.sin(Math.PI*Math.pow(t/L,.8))**1.4;band(o,sr,0,L,t=>950+450*t/L+350*h,1.1,e,1);band(o,sr,0,L,()=>2400,1.4,e,.22);if(h>.3)band(o,sr,0,L,()=>620,3.5,e,.5*h);dull(o,sr,2300);return finish(o,.5)}
 case'out':{const L=z.len||1.3,h=z.x||0;o=buf(L,sr);const e=t=>Math.min(1,t/.05)*Math.pow(1-t/L,1.3);band(o,sr,0,L,t=>980-330*t/L+250*h,1.2,e,1);band(o,sr,0,L,()=>1700,1.2,e,.2);if(h>.3)band(o,sr,0,L,t=>440-90*t/L,4,t=>e(t)*(.7+.3*Math.sin(t*TAU*23)),.8*h);dull(o,sr,1900);return finish(o,.5)}
 case'gasp':{const L=.42;o=buf(L,sr);band(o,sr,0,L,t=>1300+2600*t,1,t=>Math.min(1,t/.03)*Math.pow(1-t/L,.7),1.2);band(o,sr,0,L,t=>620+500*t,3,t=>Math.min(1,t/.03)*(1-t/L),.8);dull(o,sr,2900);return finish(o,.6)}
 case'fire':o=buf(1.2,sr);low(o,sr,0,1.2,()=>620,t=>.8+.2*Math.sin(t*31),2.5);band(o,sr,0,1.2,()=>2600,.7,()=>1,.35);return finish(o,.5)}
}
// a bare concrete room: a few hard early echoes, then a tail that loses its top end
export function room(sr){const L=Math.floor(1.5*sr),c=[new Float32Array(L),new Float32Array(L)];c.forEach((o,k)=>{for(const[t,g]of[[.011,.5],[.017,.42],[.026,.38],[.034,.30],[.047,.26],[.061,.2],[.079,.16]])o[Math.floor((t+k*.0013*(1+t*20))*sr)]+=g*(k?-1:1)*.9;let a=0;for(let i=Math.floor(.02*sr);i<L;i++){const t=i/sr,f=1-Math.exp(-TAU*(4800*Math.exp(-t*3.2)+420)/sr);a+=f*(noise()-a);o[i]+=a*Math.exp(-t/.23)*.16*Math.min(1,(t-.02)/.03)}});return c}
export class Sound{
 constructor(){this.on=false;this.b={}}
 wake(){if(this.ac){if(this.ac.state=='suspended')this.ac.resume();return}try{const c=this.ac=new AudioContext(),out=c.createDynamicsCompressor();out.threshold.value=-9;out.ratio.value=8;out.attack.value=.002;out.release.value=.18;out.connect(c.destination);this.dry=c.createGain();this.dry.connect(out);const r=c.createConvolver(),n=room(c.sampleRate),ir=c.createBuffer(2,n[0].length,c.sampleRate);n.forEach((x,k)=>ir.copyToChannel(x,k));r.normalize=false;r.buffer=ir;this.wet=c.createGain();this.wet.gain.value=.55;this.wet.connect(r).connect(out);if(this.first)this.warm(this.first)}catch(e){this.ac=null}}
 // bake the common ones ahead, one at a time, while nothing else is happening
 warm(l){const go=()=>{const q=l.shift();if(!q||!this.ac)return;this.get(q[0],q[1],q[2]||1);setTimeout(go,60)};setTimeout(go,120)}
 // a few takes of each sound, so repeats don't sound copied
 get(k,a,n=1){const id=k+(a?JSON.stringify(a):''),l=this.b[id]=this.b[id]||[];if(l.length<n){const d=bake(k,a,this.ac.sampleRate),q=this.ac.createBuffer(1,d.length,this.ac.sampleRate);q.copyToChannel(d,0);l.push(q);return q}return l[Math.random()*l.length|0]}
 play(k,a,g=1,{rate=1,wet=.35,delay=0,pan=0,n=2,loop=false}={}){if(!this.ac||this.ac.state!='running')return;const c=this.ac,s=c.createBufferSource(),v=c.createGain();s.buffer=this.get(k,a,n);s.playbackRate.value=rate*(loop?1:.97+Math.random()*.06);s.loop=loop;v.gain.value=g;let o=s.connect(v);if(pan&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;o=v.connect(p)}o.connect(this.dry);if(wet){const w=c.createGain();w.gain.value=wet;o.connect(w).connect(this.wet)}s.start(c.currentTime+delay);return{s,v}}
}
