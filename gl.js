import { MODEL } from './mesh.js?v=d591861d';
import { GOTHIC_FLAMES, DRAGON_FLAMES } from './lanterns.js?v=d591861d';
import { PLACES, AIR } from './places.js?v=d591861d';
/* The table, drawn with WebGL2: a camera, lit cards that bend, soft shadows, drifting mist, particles, spell effects and bloom. */
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const DEG = Math.PI / 180;
const LAMPS = [{ x: -318, m: 'gothic', r: 0.3, s: 0.98, fl: GOTHIC_FLAMES }, { x: 318, m: 'dragon', r: 0.4, s: 1, fl: DRAGON_FLAMES }];
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const persp = (f, asp, n, fr) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, (2 * fr * n) / (n - fr), 0]); };
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const NOISE = `uniform sampler2D uN; float fb(vec2 p){return texture(uN,p).r*.55+texture(uN,p*2.03+.17).g*.3+texture(uN,p*4.1+.5).r*.15;}`;
/* The light on everything: sky, sun (shaped by what it falls through), the hearth, the two lanterns, and up to four lights thrown by spells.
   Raised cards, blades and dice stand in the way: a ray goes from the point to each light and is tested against them. */
const LIGHT = `uniform vec3 uSunC,uSunD,uAmb,uLamp,uHeC;uniform vec4 uHe,uGb,uOc[18],uPL[4];uniform vec3 uPC[4];uniform float uTime;uniform int uOn,uPn;uniform sampler2D uGt;
float trc(vec3 p,vec3 D,float far,float w){float s=1.,ld=length(D);for(int i=0;i<6;i++){if(i>=uOn)break;vec4 C=uOc[i*3],X=uOc[i*3+1],Z=uOc[i*3+2];vec3 e=C.xyz-p;float t,d;
 if(Z.w<.5){t=dot(e,D)/(ld*ld);d=length(e-D*t)-X.w;}else{vec3 N=cross(X.xyz,Z.xyz);float k=dot(D,N);if(abs(k)<1e-4)continue;t=dot(e,N)/k;vec3 h=D*t-e;vec2 q=abs(vec2(dot(h,X.xyz),dot(h,Z.xyz)))-vec2(X.w,Z.w);d=length(max(q,0.))+min(max(q.x,q.y),0.);}
 float r=t*ld;if(r<2.5||t>far)continue;float pe=1.2+r*w;s*=1.-C.w*(1.-smoothstep(-pe*.6,pe,d));}return s;}
float gobo(vec3 p){float k=uGb.x,g=1.;vec2 sl=uSunD.xz/max(uSunD.y,.34);vec2 q=p.xz-sl*(p.y-150.);
 if(k<1.5||k>4.5){vec2 w=vec2(sin(uTime*.55+q.y*.006),cos(uTime*.45+q.x*.007))*5.;vec3 a=textureLod(uGt,(q+w)/760.+.5,1.7).rgb,b=textureLod(uGt,vec2(q.y,-q.x+w.x*2.)/980.+.2,2.9).rgb;g=k<1.5?a.g*(.35+.65*b.g):a.r*(.3+.7*b.r);}
 else if(k<2.5){q=mat2(.95,-.31,.31,.95)*q;vec2 c=vec2(mod(q.x+165.,330.)-165.,q.y+30.);float top=length(vec2(c.x,min(c.y+90.,0.)))-104.;float d=max(max(abs(c.x)-104.,c.y-165.),top);vec2 m=abs(fract(c/vec2(69.3,85.)+.5)-.5)*vec2(69.3,85.);float mu=smoothstep(3.,8.,34.6-m.x)*smoothstep(3.,8.,42.5-m.y);g=smoothstep(9.,-7.,d)*mu;}
 else if(k<3.5){g=smoothstep(.3,.62,texture(uN,q*.00052+vec2(uTime*.006,uTime*.002)).r*.75+texture(uN,q*.0014+uTime*.004).g*.25);}
 else if(k<4.5){q=mat2(.97,.24,-.24,.97)*q;float x=mod(q.x+180.,360.)-180.;float d=q.y<-40.?length(vec2(x,q.y+40.))-128.:abs(x)-128.;g=smoothstep(26.,-22.,d);}
 return mix(1.,g*1.45+.1,uGb.y);}
vec3 pts(vec3 p,vec3 n){vec3 l=vec3(0.);for(int i=0;i<4;i++){if(i>=uPn)break;vec3 L=uPL[i].xyz-p;float d=length(L);l+=uPC[i]*(.3+.7*max(dot(n,L/d),0.))/(1.+d*d*uPL[i].w)*(i<2&&uOn>0?trc(p,L,1.,.05):1.);}return l;}
float cage(vec3 L,float n,float o){float a=atan(L.z,L.x)*.15915*n+o;return mix(1.,.66+.4*smoothstep(.1,.24,abs(fract(a)-.5)),smoothstep(26.,60.,length(L.xz))*smoothstep(330.,120.,length(L.xz)));}
vec3 lit(vec3 p,vec3 n){vec3 l=uAmb+uSunC*max(dot(n,uSunD),0.)*gobo(p)*(uOn>0?trc(p,uSunD,1e9,.10):1.);
 for(int i=0;i<2;i++){vec3 L=vec3(i==0?-318.:318.,30.,0.)-p;float d=length(L);l+=uLamp*(.92+.08*sin(uTime*(7.+float(i)*2.3)+sin(uTime*13.)))*(.35+.65*max(dot(n,L/d),0.))*(1./(1.+d*d*.000016))*(n.y>.8?cage(L,i==0?6.:9.,uTime*.004):1.)*(uOn>0&&uLamp.r>.05?trc(p,L,1.,.07):1.);}
 if(uHeC.r>.01){vec3 L=uHe.xyz-p;float d=length(L);l+=uHeC*(.86+.1*sin(uTime*9.+sin(uTime*5.3)*2.)+.05*sin(uTime*23.))*(.25+.75*max(dot(n,L/d)+.25,0.))/(1.+d*d*.0000042)*(uOn>0?trc(p,L,1.,.12):1.);}
 return l+pts(p,n);}`;
/* what a polished thing sees around it: the painting of the place, blurred */
const ENV = `uniform sampler2D uEnv;uniform vec3 uEnC;vec3 env(vec3 r,float b){return textureLod(uEnv,vec2(.5+atan(r.x,-r.z)*.24,clamp(.6-r.y*.62,.02,.98)),b).rgb*uEnC;}`;
const GY = -150, WX = 1560, WH = 1830, WZ = -1250, WS = 400; // the ground, and the painting's half width, height and distance
const WORLD = `uniform sampler2D uA,uB;uniform float uMix,uTime,uNight,uDusk,uIA,uIB,uIn;uniform vec3 uTint,uFog,uCam;${NOISE}
vec3 pic(sampler2D t,vec2 u,float ia){float s=${(WX * 2 / WH).toFixed(4)}/ia;u=(u-.5)*(s>1.?vec2(1.,1./s):vec2(s,1.))+.5;return texture(t,clamp(u,.003,.997)).rgb;}
/* past its edges the painting goes on, mirrored, so no camera ever sees where it stops */
vec3 world(vec2 u,float stars){u.x=1.-abs(mod(u.x,2.)-1.);u.y=abs(u.y);float w=smoothstep(.6,.78,u.y);u.x+=w*(texture(uN,vec2(u.x*1.3,u.y*4.+uTime*.02)).r-.5)*.01;
 vec3 c=mix(pic(uA,u,uIA),pic(uB,u,uIB),uMix);float l=dot(c,vec3(.3,.59,.11));float warm=smoothstep(.12,.4,c.r-c.b)*smoothstep(.3,.62,u.y)*smoothstep(.25,.6,l);
 vec3 night=mix(vec3(l),c,.25)*vec3(.34,.5,.9)*.62;night+=smoothstep(.62,.95,l)*vec3(.5,.62,.85)*.7;night=mix(night,c*vec3(1.25,.92,.6)*(.95+.12*sin(uTime*6.+u.x*40.)),warm*.85);
 night=mix(night,mix(vec3(l),c,.8)*vec3(.62,.56,.6)+c*warm*.5,uIn);vec3 dusk=c*vec3(1.16,.86,.72)+vec3(.09,.035,.015)*(1.-u.y);c=mix(c*uTint,dusk,uDusk);c=mix(c,night,uNight);
 vec2 sc=vec2(u.x*1.7,u.y)*120.;vec2 id=floor(sc);float h=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5);c+=stars*(1.-uIn)*step(.985,h)*smoothstep(.42,.0,length(fract(sc)-.5))*(.5+.5*sin(uTime*2.+h*90.))*uNight*smoothstep(.36,.0,u.y)*smoothstep(.5,.2,l)*vec3(.8,.9,1.);return c;}`.replace(NOISE, NOISE);
const FIXED = (t) => t.replace(/\bGY\b/g, `(${GY.toFixed(1)})`).replace(/\bWX\b/g, `(${WX.toFixed(1)})`).replace(/\bWH\b/g, `(${WH.toFixed(1)})`).replace(/\bWS\b/g, WS.toFixed(1)).replace(/\bWZ\b/g, `(${WZ.toFixed(1)})`);
const VS_FULL = `#version 300 es
in vec2 a;out vec2 v;void main(){v=a+.5;gl_Position=vec4(a*2.,0,1);}`;
const HEAD = `#version 300 es
precision highp float;`;

const SH = {
  /* the painting stands far behind the table; its light follows the hour */
  wall: [`#version 300 es
in vec2 a;out vec2 v;out vec3 p;uniform mat4 uVP;void main(){v=vec2(a.x*4.+.5,(a.y+.5)*2.);p=vec3(a.x*8.*WX,GY-WS+v.y*WH,WZ);gl_Position=uVP*vec4(p,1);}`, `${HEAD}in vec2 v;in vec3 p;out vec4 o;${WORLD}
void main(){vec3 c=world(vec2(v.x,1.-v.y),1.);float m=fb(vec2(p.x*.0009+uTime*.006,p.y*.0022-uTime*.002));float h=smoothstep(520.,0.,p.y-GY);float fa=clamp(h*h*(.35+m*1.1)*(.7+uNight*.25)*(1.-uIn*.75),0.,.96);fa=mix(fa,.97,smoothstep(mix(170.,70.,uIn),0.,p.y-GY+m*60.-30.));c=mix(c,uFog*(.8+m*.24),fa);o=vec4(c,1);}`],
  /* the ground: a stone terrace, then the lake with the painting mirrored in it (or more stone, or a sea of mist) */
  ground: [`#version 300 es
in vec2 a;out vec3 p;uniform mat4 uVP;void main(){p=vec3(a.x*8.*WX,GY,mix(WZ,1500.,a.y+.5));gl_Position=uVP*vec4(p,1);}`, `${HEAD}in vec3 p;out vec4 o;uniform float uKind;uniform ivec2 uFl;uniform sampler2D uFw;${WORLD}${LIGHT}
vec2 hh(vec2 q){return fract(sin(vec2(dot(q,vec2(127.1,311.7)),dot(q,vec2(269.5,183.3))))*43758.5);}
void main(){vec3 V=normalize(p-uCam);vec2 q=p.xz;float nn=fb(q*.0011);
 /* the floor of the place; while the place changes, the new floor spreads in patches */
 int fl=fb(q*.0021+.13)<uMix*1.5-.25?uFl.y:uFl.x;float gr=texture(uN,q*.006).a,bl=fb(q*.0035),gls=0.,ao=1.;vec3 st;vec3 N=vec3(0.,1.,0.);
 if(fl==2||fl==4){float w=fl==2?74.:92.;float r=floor(q.y/w);vec2 h=hh(vec2(r,4.));float x=q.x+h.x*900.;float c=floor(x/620.);vec2 h2=hh(vec2(c,r));vec2 e=vec2(fract(x/620.)*620.,fract(q.y/w)*w);float j=smoothstep(1.,4.5,min(min(e.x,620.-e.x),min(e.y,w-e.y)));vec3 t=texture(uFw,vec2(fract(x/1240.+h2.x),.08+fract(h2.y*7.3)*.7+e.y/w*.12)).rgb;st=t*(fl==2?vec3(1.02,.82,.66):vec3(1.1,1.12,1.15))*(.62+.5*h2.x);gls=(fl==2?.34:.12)*(.5+t.r);st*=mix(.14,1.,j);N=normalize(vec3((t.r-.3)*.3,1.,(j-1.)*.5));float nl=min(abs(e.x-14.),abs(e.x-606.));st*=1.-.7*smoothstep(3.4,2.,length(vec2(nl,min(abs(e.y-14.),abs(e.y-w+14.)))));
  if(fl==4){float d=smoothstep(.42,.72,fb(q*.0017+.4)+.18*fb(q*.012));st=mix(st,vec3(.74,.73,.69)*(.7+.3*gr),d*.82);gls*=1.-d;}
  else{vec2 a=abs(q-vec2(0.,20.));vec2 rr=vec2(570.,400.)-a;float d=min(rr.x,rr.y);if(d>0.){float wv=.8+.25*sin(q.x*1.3)*sin(q.y*1.3);vec3 rg=vec3(.33,.045,.04);float b1=smoothstep(3.,0.,abs(d-26.)-9.),b2=smoothstep(2.,0.,abs(d-60.)-2.);vec2 z=vec2(a.x+a.y,a.x-a.y)/46.;float dm=smoothstep(.36,.3,max(abs(fract(z.x)-.5),abs(fract(z.y)-.5)));float dg=step(.5,fract(dot(floor(z),vec2(.5))));rg=mix(rg,mix(vec3(.05,.07,.16),vec3(.5,.3,.09),dg),dm*step(70.,d)*.85);rg=mix(rg,vec3(.55,.36,.12),max(b1*step(.4,fract((a.x-a.y)/19.)),b2));st=rg*wv*(.75+.5*bl);gls=0.;N=vec3(0.,1.,0.);}else if(d>-9.&&rr.x<4.){st*=.7;if(fract(q.y/7.)<.55)st=vec3(.5,.42,.3);}else st*=mix(.55,1.,smoothstep(0.,-24.,d));}}
 else if(fl==1){float wt=smoothstep(.53,.6,fb(q*.0013+.31)+.06*gr);float rt=smoothstep(.035,.0,abs(texture(uN,q*vec2(.0012,.0021)).r-.52))*(1.-wt);st=mix(vec3(.075,.062,.042),vec3(.15,.125,.075),bl)*(.6+.6*gr);st=mix(st,vec3(.07,.13,.05)*(.5+gr),smoothstep(.45,.68,fb(q*.0024))*.9);
  vec2 lc=q/27.;vec2 id=floor(lc);vec2 h=hh(id);vec2 o=(fract(lc)-.5-(h-.5)*.5);float an=h.x*6.28;o=mat2(cos(an),-sin(an),sin(an),cos(an))*o;float lf=smoothstep(.06,.0,length(o*vec2(1.,2.1))-.26)*step(.55,h.y);vec3 lcx=mix(vec3(.3,.12,.03),vec3(.36,.24,.07),hh(id+7.).x);st=mix(st,lcx*(.6+.7*gr)*(1.-.4*smoothstep(.03,0.,abs(o.y))),lf*(1.-wt)*.9);
  st=mix(st,vec3(.16,.11,.07)*(.6+.8*gr),rt);N=normalize(vec3((bl-.5)*.7,1.,(gr-.5)*.3)+vec3(rt*.4,0.,0.));st=mix(st,vec3(.012,.02,.022),wt);gls=wt*1.;N=mix(N,vec3(0.,1.,0.),wt);}
 else if(fl==3){vec2 k=mat2(.7071,-.7071,.7071,.7071)*q/168.;vec2 id=floor(k),f=(fract(k)-.5)*168.;vec2 h=hh(id);float e=84.-max(abs(f.x),abs(f.y));float ck=mod(id.x+id.y,2.);float ve=smoothstep(.03,.0,abs(texture(uN,q*.0016+h).r-.5))*.5;st=mix(vec3(.19,.095,.065),vec3(.1,.095,.1),ck)*(.75+.5*bl+.2*h.x)+ve*vec3(.13,.1,.09);float jn=smoothstep(1.,3.5,e);float in1=smoothstep(1.6,.6,abs(e-15.));st=mix(st,vec3(.5,.32,.12),in1*.75);st*=mix(.2,1.,jn);gls=.62*jn*(.55+.45*bl);N=normalize(vec3((h.x-.5)*.03,1.,(h.y-.5)*.03));}
 else if(fl==7){float r=fb(q*.0018+.2),r2=fb(q*.0071);st=mix(vec3(.13,.14,.165),vec3(.27,.28,.31),r2)*(.7+.4*gr);float cr=smoothstep(.02,.0,abs(texture(uN,q*.0014).g-.5));st*=1.-.65*cr;N=normalize(vec3((r2-.5)*1.1,1.,(bl-.5)*1.1));float sn=smoothstep(.4,.56,r+.24*(r2-.5)+.1*bl);st=mix(st,vec3(.5,.55,.63)*(.82+.16*gr),sn);N=normalize(mix(N,vec3((r-.5)*.4,1.,(bl-.5)*.4),sn));gls=.08*(1.-sn);}
 else{float H=fl==5?170.:118.,W=fl==5?230.:150.;float row=floor(q.y/H);float off=hh(vec2(row,3.)).x*170.;float cw=W+hh(vec2(row,9.)).y*70.;vec2 cell=vec2(floor((q.x+off)/cw),row);vec2 f=vec2(fract((q.x+off)/cw)*cw,fract(q.y/H)*H);vec2 wob=(vec2(fb(q*.004),fb(q*.004+.3))-.5)*(fl==5?5.:16.);vec2 ed=min(f+wob,vec2(cw,H)-f-wob);float e=min(ed.x,ed.y);float j=smoothstep(2.,8.,e);vec2 h=hh(cell);bl=fb(q*.0035+h);
  st=mix(vec3(.17,.17,.18),vec3(.36,.34,.31),h.x*.55+bl*.55)*(.75+.35*gr);if(fl==5){st=mix(vec3(.2,.145,.075),vec3(.42,.32,.17),h.x*.5+bl*.6)*(.75+.35*gr);float ca=smoothstep(2.2,.8,abs(e-20.));vec2 c2=(f-vec2(cw,H)*.5)/34.;float gl=smoothstep(.12,.04,abs(length(c2)-1.))+smoothstep(.1,.03,abs(c2.x))*step(length(c2),1.);st*=1.-.5*max(ca,gl*step(.62,h.y));st+=gl*step(.62,h.y)*vec3(.5,.34,.1)*(.35+.3*sin(uTime*1.3+h.x*9.));gls=.3*(1.-bl*.5);}
  if(fl==6){st*=vec3(1.05,.94,.84);vec2 s1=mat2(.8,.6,-.6,.8)*q,s2=mat2(.5,-.87,.87,.5)*q;float sw=max(smoothstep(.73,.8,texture(uN,s1*vec2(.0015,.03)).b),smoothstep(.73,.8,texture(uN,s2*vec2(.0017,.034)+.3).b))*smoothstep(.36,.55,fb(q*.0019+.7));st=mix(st,vec3(.5,.37,.14)*(.6+.6*gr),sw*.9);}
  if(fl==0)st=mix(st,vec3(.12,.17,.07)*(.7+gr*.6),smoothstep(.52,.75,fb(q*.0022+.2))*.75);vec3 jn=fl==0?mix(vec3(.05,.055,.045),vec3(.1,.15,.055),bl):vec3(.045,.036,.03);st=mix(jn,st,j);gls*=j;N=normalize(vec3((bl-.5)*.5+(h.x-.5)*.12,1.,(gr-.5)*.12+(h.y-.5)*.12));if(fl==0)gls=.12*j*bl;}
 vec3 l=uAmb*.95+uSunC*max(dot(N,uSunD),0.)*gobo(p);for(int i=0;i<2;i++){vec3 L=vec3(i==0?-420.:420.,60.,0.)-p;float d=length(L);l+=uLamp*(.9+.1*sin(uTime*(7.+float(i)*2.3)))*max(dot(N,L/d),0.)*(1.2/(1.+d*d*.000012));}
 if(uHeC.r>.01){vec3 L=uHe.xyz-p;float d=length(L);l+=uHeC*(.86+.1*sin(uTime*9.+sin(uTime*5.3)*2.))*(.2+.8*max(dot(N,L/d),0.))*1.5/(1.+d*d*.0000042);}l+=pts(p,N)*.8;
 vec2 sd=q-uSunD.xz/max(uSunD.y,.35)*-110.;vec2 bx=abs(sd)-vec2(340.,266.);float sh=length(max(bx,0.))+min(max(bx.x,bx.y),0.);float un=length(max(abs(q)-vec2(330.,260.),0.));float ds=mix(.42,1.,smoothstep(-60.,90.,sh))*mix(.55,1.,smoothstep(0.,130.,un));l*=ds;vec3 c=st*l;
 /* polished, wet or waxed: the painting and the fires stand on their heads in it */
 if(gls>.02){vec3 r=reflect(V,normalize(vec3(N.x*.35+(gr-.5)*.02*(1.-gls),1.,N.z*.35)));float t=(WZ-p.z)/min(r.z,-.08);vec3 hp=p+r*t;vec2 u=vec2(hp.x/(2.*WX)+.5,1.-(hp.y-GY+WS)/WH);u.y=max(u.y,.03);float fr=.10+.9*pow(1.-max(-V.y,0.),3.);c=mix(c,world(u,0.)*ds,clamp(gls*fr*1.1,0.,.85));vec3 hl=normalize(uHe.xyz-p);c+=uHeC*pow(max(dot(r,hl),0.),40.)*gls*.8*ds;for(int i=0;i<2;i++){vec3 L=normalize(vec3(i==0?-318.:318.,34.,0.)-p);c+=uLamp*pow(max(dot(r,L),0.),60.)*gls*.8;}c+=uSunC*pow(max(dot(r,uSunD),0.),70.)*gls*.5*ds*gobo(p);}
 /* beyond the terrace */
 float edge=(uKind>.5&&uKind<1.5)?1e4:0.;vec2 tb=abs(q-vec2(0.,180.))-vec2(840.+edge,640.+edge)+(nn-.5)*120.;float d=length(max(tb,0.))+min(max(tb.x,tb.y),0.);d+=(fb(q*.004)-.5)*60.;
 if(d>-30.){vec3 w;if(uKind>1.5){float m=fb(q*.0008+vec2(uTime*.006,0.))*.6+fb(q*.002-vec2(uTime*.009,.2))*.5;w=uFog*(.62+m*.55);}else{vec2 rp=(vec2(texture(uN,q*vec2(.0022,.0052)+uTime*vec2(.006,.011)).r,texture(uN,q*vec2(.0031,.0067)-uTime*vec2(.008,.007)).g)-.5);vec3 r=normalize(vec3(V.x+rp.x*.22,-V.y+rp.y*.1,V.z));float t=(WZ-p.z)/min(r.z,-.08);vec3 hp=p+r*t;vec2 u=vec2(hp.x/(2.*WX)+.5,1.-(hp.y-GY+WS)/WH);u.y=max(u.y,.03);u.x=abs(fract(u.x*.5+.0)*2.-0.);u.x=u.x>1.?2.-u.x:u.x;vec3 rf=world(u,0.);float fr=.42+.5*pow(1.-max(-V.y,0.),3.);w=rf*fr+vec3(.012,.03,.036)*(1.+uAmb);w+=uSunC*pow(max(dot(normalize(vec3(rp.x*.9,1.,rp.y*.9)),normalize(uSunD-V)),0.),90.)*.5;float foam=smoothstep(26.,0.,abs(d-6.+rp.x*30.));w+=foam*.05*(uAmb+uSunC);}
  float cut=smoothstep(-2.,4.,d);c*=mix(.35,1.,smoothstep(0.,-22.,d));c=mix(c,w,cut);}
 float far=smoothstep(mix(-420.,-800.,uIn),WZ,p.z),side=smoothstep(760.,1700.,abs(p.x));float m=fb(q*vec2(.0009,.0014)+vec2(uTime*.007,-uTime*.003));c=mix(c,uFog*.92,clamp(far*far*(.5+m)+(m*1.3-.45)*(.35+uNight*.5)*(1.-uIn*.85)*smoothstep(330.,620.,length(q*vec2(1.,1.15)))+side*.4,0.,.96));float m2=fb(vec2(p.x*.0009+uTime*.006,GY*.0022-uTime*.002));c=mix(c,uFog*(.8+m2*.24),.97*smoothstep(WZ+620.,WZ+60.,p.z+m*120.-60.));o=vec4(c,1);}`],
  /* solid things */
  mesh: [`#version 300 es
in vec3 p,n;in vec4 c;out vec3 P,N;out vec4 C;uniform mat4 uVP,uM;void main(){vec4 w=uM*vec4(p,1);P=w.xyz;N=mat3(uM)*n;C=c;gl_Position=uVP*w;}`, `${HEAD}in vec3 P,N;in vec4 C;out vec4 o;uniform vec3 uCam,uTintC,uGlow;uniform vec4 uFire;uniform float uAl,uWood,uHeat,uRough;uniform sampler2D uWd;${NOISE}${LIGHT}${ENV}
void main(){vec3 n=normalize(N),V=normalize(uCam-P);if(dot(n,V)<0.)n=-n;vec3 c=C.rgb*uTintC;if(uWood>.5){vec2 w=P.y<-26.?vec2(P.y*.0016+.4,(P.x+P.z)*.0017+.31):abs(n.x)>.6?vec2(P.z*.00137+.5,P.y*.0017+.44):vec2(P.x*.00137+.5,P.y*.0017+.585);vec3 t=texture(uWd,w).rgb;c=t*.92*(.45+1.1*dot(C.rgb,vec3(1.4)));}if(uFire.w>0.){float h=texture(uN,P.xy*.021+P.z*.017).r,h2=texture(uN,P.zy*.05+P.x*.03).g;c*=.72+.56*h;n=normalize(n+vec3(h-.5,h2-.5,h-h2)*.28);}
if(uRough>0.){float h=texture(uN,P.xy*.011+P.z*.009).r,h2=texture(uN,P.zy*.034+P.x*.02).g,h3=texture(uN,P.xz*.05+P.y*.012).b;c*=.42+.62*h+.5*h2;n=normalize(n+vec3(h2-.5,h3-.5,h-h3)*.55*uRough);c*=mix(.4,1.,smoothstep(-152.,-96.,P.y));if(uRough>1.5)c=mix(c,vec3(.56,.61,.7)*(.8+.3*h3),smoothstep(.35,.7,n.y+.3*(h-.5)));}
 vec3 l=lit(P,n);bool glass=uFire.x>.5&&uFire.w==0.;l=min(l,vec3(uFire.w>0.?1.5:glass?.45:9.));vec3 k=c*l;vec3 R=reflect(-V,n);
 if(uFire.w>0.){vec3 F=uFire.xyz-P;float d=length(F);k+=c*vec3(1.6,.95,.42)*uFire.w*(.18+.82*max(dot(n,F/d),0.))*1.05/(1.+d*d*.009);float s=smoothstep(-.15,.5,R.y+.25*sin(R.x*5.+R.z*3.));k+=mix(vec3(.16,.09,.05),uAmb*.95+uSunC*.22,s)*c*1.15*(1.-C.a);k+=(c*.8+.05)*uSunC*pow(max(dot(R,uSunD),0.),50.)*1.1;k=k/(1.+max(k-.45,0.)*.55);}
float mt=(1.-uWood)*(1.-min(uRough,1.));k+=c*uSunC*pow(max(dot(R,uSunD),0.),26.)*.9*(1.-uWood*.8)*(1.-min(uRough,1.)*.85);if(!glass)k+=env(R,1.5)*(c*1.15+.03)*mt*(.35+.65*pow(1.-max(dot(n,V),0.),3.));k+=c*(.25+.75*max(R.y,0.))*uAmb*.35*mt;for(int i=0;i<2;i++){vec3 L=normalize(vec3(i==0?-318.:318.,40.,0.)-P);k+=c*uLamp*pow(max(dot(R,L),0.),18.)*.3*mt;}
 float fr=pow(1.-max(dot(n,V),0.),2.5);if(uHeat>0.){float m=fb(n.xy*.35+n.zz*.2+uTime*.12);k=mix(uGlow*.6,uGlow*2.2+.5,smoothstep(.3,.75,m))*uHeat;}else k+=uGlow*(glass?C.rgb*C.rgb*2.2:vec3(1.))*(fr*(glass?.6:1.6)+.12+C.a*.6);k+=c*C.a*(uHeat>0.||glass?0.:.9)*(uFire.w>0.?.12+uFire.w*.42:.4+uLamp.r*.5);o=vec4(k*uAl,uAl*(uHeat>0.?.6:1.));}`],
  /* oak planks */
  table: [`#version 300 es
in vec2 a;out vec3 p;out vec2 u;uniform mat4 uVP;uniform vec4 uR;void main(){p=vec3(uR.x+a.x*uR.z,0.,uR.y+a.y*uR.w);u=a;gl_Position=uVP*vec4(p,1);}`, `${HEAD}in vec3 p;in vec2 u;out vec4 o;uniform vec3 uFog,uCam;uniform vec4 uR,uRs;uniform sampler2D uWd,uRl,uRf;${NOISE}${LIGHT}
void main(){vec2 e=(.5-abs(u))*uR.zw;float r=16.;vec2 q=r-min(e,r);float d=r-length(q);if(min(e.x,e.y)>r)d=min(e.x,e.y);float al=smoothstep(0.,1.4,d);
 vec2 v=u+.5;vec3 t=texture(uWd,v,-.5).rgb,m=texture(uRl,v,-.3).rgb;vec3 c=mix(vec3(dot(t,vec3(.3,.59,.11))),t,.9)*.86;vec3 n=normalize(vec3((m.x-.5)*1.5,1.,(m.y-.5)*1.5));float gl=m.z;
 /* a pale inlay and a rounded edge */
 float in1=smoothstep(8.3,7.9,d)*smoothstep(5.,5.4,d),ln=smoothstep(.5,.15,abs(d-8.3))+smoothstep(.5,.15,abs(d-5.));float w=dot(t,vec3(.4));c=mix(c,vec3(.62,.40,.17)*(.45+w*2.6),in1*.85);c*=1.-.6*min(ln,1.);
 vec2 od=e.x<e.y?vec2(sign(u.x),0.):vec2(0.,sign(u.y));if(e.x<r&&e.y<r)od=normalize(q+1e-4)*sign(u);n=normalize(n+vec3(od.x,0.,od.y)*smoothstep(3.6,0.,d)*1.1);
 vec3 l=lit(p,n);vec3 V=normalize(uCam-p);vec3 b=c;c*=l;
 /* wax polish: the sun, the two lanterns and the sky shine in it */
 float k=max(gl,0.);vec3 H=normalize(V+uSunD);c+=uSunC*(b*.7+.05)*pow(max(dot(n,H),0.),mix(14.,46.,k))*k*.95;
 for(int i=0;i<2;i++){vec3 L=vec3(i==0?-318.:318.,34.,0.)-p;float D=length(L);c+=uLamp*(b*1.2+.03)*pow(max(dot(n,normalize(L/D+V)),0.),30.)*k*1.1/(1.+D*D*.00003);}
 float fr=pow(1.-max(dot(n,V),0.),4.);c+=mix(uFog,uSunC,.3)*(.022+.42*fr)*(.25+.75*k)*.5*(1.-uRs.z*.8);
 /* what stands on or above the table, seen again in the wax */
 if(uRs.z>0.){vec2 su=gl_FragCoord.xy*uRs.xy+vec2(n.x,-n.z)*.022;vec3 rf=textureLod(uRf,su,mix(3.4,1.3,k)).rgb*.7+textureLod(uRf,su,4.2).rgb*.3;c+=rf*(.17+.75*pow(1.-max(V.y,0.),3.))*(.3+.9*k)*uRs.z*smoothstep(0.,5.,d);}o=vec4(c,1.)*al;}`],
  mat: [`#version 300 es
in vec2 a;out vec3 p;out vec2 v;uniform mat4 uVP;uniform vec4 uR;void main(){p=vec3(uR.x+a.x*uR.z,.4,uR.y+a.y*uR.w);v=a+.5;gl_Position=uVP*vec4(p,1);}`, `${HEAD}in vec3 p;in vec2 v;out vec4 o;uniform sampler2D uT,uRf;uniform float uAct,uStep;uniform vec4 uR,uRs;${NOISE}${LIGHT}
void main(){vec4 t=texture(uT,v,-.6);vec3 n=normalize(vec3((texture(uN,p.xz*.03).r-.5)*.12,1.,(texture(uN,p.zx*.03).g-.5)*.12));vec3 c=t.rgb/max(t.a,.001);float L=dot(c,vec3(.33));vec3 l=lit(p,n);c=c*l*1.25+c*smoothstep(.35,.7,L)*.35;
 if(uRs.z>0.)c+=textureLod(uRf,gl_FragCoord.xy*uRs.xy+vec2(n.x,-n.z)*.03,3.6).rgb*.10*uRs.z;
 vec2 e=(.5-abs(v-.5))*uR.zw;float rim=smoothstep(6.,1.5,min(e.x,e.y));c+=uAct*rim*vec3(1.,.72,.25)*(.55+.25*sin(uTime*2.+p.x*.02));
 if(uStep>=0.){vec2 q=(v-.5)*uR.zw-vec2(263.,-40.+uStep*22.+7.);float b=smoothstep(52.,44.,abs(q.x))*smoothstep(11.5,9.,abs(q.y));c+=b*vec3(1.,.7,.25)*.17*(1.+.2*sin(uTime*3.));}
 o=vec4(c,1.)*t.a;}`],
  shadow: [`#version 300 es
in vec2 a;out vec2 q;uniform mat4 uVP;uniform vec3 uP;uniform vec2 uS;uniform vec3 uK;void main(){q=a*(uS+uK.x*2.4);float c=cos(uK.y),s=sin(uK.y);gl_Position=uVP*vec4(uP+vec3(q.x*c+q.y*s,0.,-q.x*s+q.y*c),1);}`, `${HEAD}in vec2 q;out vec4 o;uniform vec2 uS;uniform vec3 uK;void main(){vec2 d=abs(q)-uS*.5+3.;float s=length(max(d,0.))+min(max(d.x,d.y),0.)-3.;float b=uK.x;o=vec4(0,0,0,uK.z*(1.-smoothstep(-b,b,s)));}`],
  card: [`#version 300 es
in vec2 g;layout(location=1) in vec2 cc;out vec2 v;out vec3 p,n;uniform mat4 uVP,uM;uniform float uBend,uTime,uWob,uSh;void main(){v=g+.5;float x=g.x,z=g.y;float y=uBend*(.25-x*x)*1.2+uWob*sin(uTime*9.+z*7.+x*3.)*.012;float dy=-uBend*2.4*x+uWob*cos(uTime*9.+z*7.+x*3.)*.036;vec4 w=uM*vec4(x,y,z,1);p=w.xyz;n=normalize(mat3(uM)*vec3(-dy*.0137,.0137,-uWob*cos(uTime*9.+z*7.+x*3.)*.084*.0098));if(uSh>0.){vec2 h=fract(sin(vec2(dot(cc,vec2(127.1,311.7)),dot(cc,vec2(269.5,183.3))))*43758.5);vec3 ce=(uM*vec4(cc.x,0.,cc.y,1.)).xyz,o=p-ce;float t=uSh,A=(h.x-.5)*16.*t,B=(h.y-.3)*13.*t;float ca=cos(A),sa=sin(A),cb=cos(B),sb=sin(B);o=vec3(o.x*ca-o.y*sa,o.x*sa+o.y*ca,o.z);o=vec3(o.x,o.y*cb-o.z*sb,o.y*sb+o.z*cb);n=vec3(n.x*ca-n.y*sa,n.x*sa+n.y*ca,n.z);n=vec3(n.x,n.y*cb-n.z*sb,n.y*sb+n.z*cb);vec3 ou=(uM*vec4(cc.x,0.,cc.y,0.)).xyz;p=ce+o*(1.-t*.35)+ou*t*(1.4+h.y*1.6)+vec3(h.x-.5,0.,h.y-.5)*70.*t+vec3(0.,(150.+190.*h.x)*t-330.*t*t,0.);p.y=max(p.y,1.+h.y*2.);w=vec4(p,1.);}gl_Position=uVP*w;}`, `${HEAD}in vec2 v;in vec3 p,n;out vec4 o;uniform sampler2D uT,uB;uniform vec4 uFx,uFy;uniform vec3 uGlow,uCam,uBurn,uTintC;uniform float uSelf,uMir;${NOISE}${LIGHT}${ENV}
/* uFx: dissolve, flash, grey, sheen  uFy: hidden, poison, prone, alpha */
void main(){bool f=gl_FrontFacing!=(uMir>.5);vec2 u=v;vec2 q=abs(u-.5)*vec2(63.,88.);vec2 d=q-vec2(31.5,44.)+2.7;float sd=length(max(d,0.))+min(max(d.x,d.y),0.)-2.7;float aa=max(fwidth(sd),.02);float al=1.-smoothstep(-aa,aa*.4,sd);if(al<.004)discard;
 vec3 N=normalize(n);if(!f)N=-N;vec3 V=normalize(uCam-p);vec3 c=f?texture(uT,u,-.6).rgb:texture(uB,vec2(1.-u.x,u.y)).rgb;
 float gr=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(gr)*.62,uFx.z);vec3 l=lit(p,N);vec3 pl=pts(p,N);l-=pl;float txt=smoothstep(.5,.9,gr)*step(.5,u.y);vec3 base=c;l=mix(l,vec3(dot(l,vec3(.333))),.3);l=min(max(l,vec3(.5)),vec3(1.12));c=c*mix(l,vec3(1.05),uSelf);c+=base*txt*.3;c+=(base+.03)*min(pl,vec3(2.2))*.85*(1.-uSelf*.7);{vec3 R=reflect(-V,N);float fr=pow(1.-max(dot(N,V),0.),4.);c+=env(R,2.6)*(.035+.5*fr)*(1.-uSelf*.55);}
 vec3 H=normalize(V+uSunD);c+=uSunC*pow(max(dot(N,H),0.),60.)*.35*(1.-uSelf*.6);
 float sw=fract(uFx.w);if(uFx.w>0.){float b=u.x*.8+u.y*.45-sw*1.9+.35;c+=vec3(1.,.93,.72)*exp(-b*b*90.)*.75;}
 if(uFy.x>0.){float m=fb(u*vec2(.55,.75)+vec2(uTime*.03,-uTime*.02));float k=smoothstep(.3,.75,m+uFy.x*.12)*uFy.x;c=mix(c,vec3(.62,.72,.82)*l*1.1,k*.62*(.55+.45*smoothstep(.9,.35,u.y)));}
 if(uFy.y>0.){float m=fb(u*.8+vec2(0.,-uTime*.05));c=mix(c,vec3(.25,.85,.2)*(.3+m),smoothstep(.45,.75,m)*.5*uFy.y*(1.-smoothstep(.6,.8,u.y)));}
 if(uFy.z>0.)c*=1.-.3*uFy.z;
 c=mix(c,vec3(1.,.96,.85)*1.6,uFx.y);c*=uTintC;
 float ed=smoothstep(-2.4,-.2,sd);c+=uGlow*ed*1.3;
 float a=al*uFy.w;if(uFx.x>0.){float m=fb(u*vec2(.8,1.1)+.3)*.8+length(u-.5)*.25;float t=uFx.x*1.15-.05;if(m<t)discard;float b=smoothstep(t+.09,t,m);c=mix(c,uBurn*2.6,b);}
 o=vec4(c*a,a);}`],
  /* halo behind a card that can be used or aimed at */
  halo: [`#version 300 es
in vec2 g;out vec2 q;uniform mat4 uVP,uM;void main(){q=g*vec2(63.+36.,88.+36.);gl_Position=uVP*uM*vec4(q.x/63.,-.006,q.y/88.,1);}`, `${HEAD}in vec2 q;out vec4 o;uniform vec3 uC;uniform float uTime,uA;${NOISE}void main(){vec2 d=abs(q)-vec2(31.5,44.)+3.;float s=length(max(d,0.))+min(max(d.x,d.y),0.)-3.;float n=fb(q*.006+vec2(uTime*.05,-uTime*.07));float a=exp(-max(s,0.)*.3)*(.55+n*.9)*smoothstep(18.,8.,s);a*=uA*(.85+.15*sin(uTime*4.));o=vec4(uC*min(a,1.)*.95,a*.25);}`],
  fog: [`#version 300 es
in vec2 a;out vec3 p;uniform mat4 uVP;uniform vec4 uR;uniform float uY;void main(){p=vec3(uR.x+a.x*uR.z,uY,uR.y+a.y*uR.w);gl_Position=uVP*vec4(p,1);}`, `${HEAD}in vec3 p;out vec4 o;uniform float uTime,uD,uY,uClear;uniform vec3 uFog;uniform vec4 uR;uniform vec4 uH[2];uniform vec2 uWell;${NOISE}
void main(){vec2 q=p.xz;float t=uTime;vec2 w=q*vec2(.00062,.0009)+vec2(t*.0045,uY*.031);vec2 wp=vec2(texture(uN,w*.7+t*.002).r,texture(uN,w*.7+.4-t*.0017).g)-.5;float a=fb(w*1.15+wp*.32);float b=fb(q*vec2(.0014,.002)+vec2(-t*.007,t*.004)+wp*.2+uY*.05);float n=smoothstep(.34,.74,a*.72+b*.36);
 float edge=smoothstep(130.,330.,abs(q.x))*.75+smoothstep(170.,285.,abs(q.y))*.6;float k=n*uD*mix(1.,clamp(edge+.12,0.,1.),uClear);
 for(int i=0;i<2;i++){vec2 d=(q-uH[i].xy)/vec2(40.,52.);float r=length(d);float ag=atan(d.y,d.x)+r*2.2-t*.35;float sw=fb(vec2(cos(ag),sin(ag))*r*.16+vec2(t*.012,-t*.009)+float(i)*.4);k+=uWell[i]*smoothstep(1.15,.25,r)*smoothstep(.28,.62,sw)*.95;k+=uH[i].z*smoothstep(uH[i].w,uH[i].w*.35,length(q-uH[i].xy))*smoothstep(.2,.6,sw);}
 vec2 e=(.5-abs((q-uR.xy)/uR.zw));k*=smoothstep(0.,.16,e.x)*smoothstep(0.,.16,e.y);k=clamp(k,0.,.94);o=vec4(uFog*k,k);}`],
  /* every spell and impact effect: one quad, many shapes */
  fx: [`#version 300 es
in vec2 a;out vec2 q;uniform mat4 uVP;uniform vec3 uP,uX,uY;void main(){q=a*2.;gl_Position=uVP*vec4(uP+uX*a.x+uY*a.y,1);}`, `${HEAD}in vec2 q;out vec4 o;uniform float uT,uSeed,uTime,uA;uniform int uK;uniform vec3 uC,uC2;${NOISE}
float arc(vec2 p,float r,float w){return smoothstep(w,0.,abs(length(p)-r));}
void main(){float t=uT,r=length(q),an=atan(q.y,q.x);vec4 c=vec4(0);float fade=1.-t;
 if(uK==0){float R=mix(.08,.95,1.-pow(1.-t,3.));float n=fb(vec2(an*.16+uSeed,r*.4-t*.3));float w=mix(.22,.05,t);float a=smoothstep(w,0.,abs(r-R))*(.4+n)*fade;c=vec4(mix(uC,uC2,smoothstep(0.,w,abs(r-R)))*a*1.8,a*.2);}
 else if(uK==1){float a=exp(-r*r*5.)*fade;c=vec4(uC*a*1.7,a*.15);}
 else if(uK==2){float rot=uTime*.25;float a=0.;vec2 p=q;a+=arc(p,.86,.012)+arc(p,.8,.008)+arc(p,.48,.01);float ray=abs(fract((an+rot)/6.2831*16.)-.5);a+=smoothstep(.12,.02,ray)*smoothstep(.5,.54,r)*smoothstep(.79,.62,r)*.9;float tk=abs(fract((an-rot*.6)/6.2831*48.)-.5);a+=smoothstep(.1,.04,tk)*step(.81,r)*step(r,.85);float rev=smoothstep(0.,.35,t)*1.05;float sweep=step(fract(an/6.2831+.25),rev);a*=sweep*smoothstep(1.,.65,t);a+=exp(-r*r*7.)*.35*smoothstep(1.,.5,t);c=vec4(mix(uC,uC2,.3+.3*sin(an*3.+uTime))*a*1.6,a*.2);}
 else if(uK==3){vec2 p=vec2(q.x,q.y*.5+.5);float n=fb(vec2(p.x*.45+uSeed,-p.y*.0+p.y*.5+uTime*.55+uSeed));float n2=fb(vec2(p.x*.9-uSeed,p.y*.8+uTime*.9));float h=1.-p.y;h=p.y;float y=1.-h;float w=(1.-abs(q.x))*smoothstep(0.,.3,t)*smoothstep(1.,.55,t);float f=w*1.25-(1.-y)*0.-pow(1.-y,1.)*.0;f=w*(1.35-(1.-y)*0.)+n*.9+n2*.5-1.15-(q.y<-1.?1.:0.);float up=(1.-q.y)*.5;f=w*1.3+n*.85+n2*.45-.86-up*.85;float a=smoothstep(.0,.35,f);vec3 k=mix(uC2,uC,smoothstep(.1,.5,f));k=mix(k,vec3(1.,.93,.7),smoothstep(.5,1.05,f));a*=smoothstep(.0,.16,up+.1*n2-.04)*smoothstep(1.,.8,abs(q.x));c=vec4(k*a*1.45,a*.5);}
 else if(uK==4){float n=fb(q*.35+vec2(uSeed,uSeed*1.7)+t*.06);float a=smoothstep(1.,.15,r+(1.-n)*.55-.1)*fade*smoothstep(0.,.12,t);c=vec4(uC*a*.75,a*.75);}
 else if(uK==5){float R=1.05;vec2 p=q+vec2(0.,.62);float rr=length(p);float A=atan(p.x,p.y);float head=mix(-1.05,1.3,1.-pow(1.-clamp(t*1.7,0.,1.),2.));float tail=smoothstep(1.35,0.,head-A)*step(A,head);float wd=.17*sin(clamp((A+1.)/2.,0.,1.)*3.1416)+.01;float a=smoothstep(wd,0.,abs(rr-R))*tail*smoothstep(1.,.45,t);float core=smoothstep(wd*.25,0.,abs(rr-R))*tail*smoothstep(1.,.45,t);c=vec4((uC*a+vec3(1.)*core*.9)*2.,a*.2);}
 else if(uK==6){float n=fb(vec2(q.x*.35+uSeed,q.y*.18+uTime*.7));float n2=texture(uN,vec2(q.x*.8+uSeed,uTime*.15+q.y*.05)).b;float w=smoothstep(0.,.14,t)*smoothstep(1.,.5,t);float b=exp(-pow(q.x/(.42*w+.02),2.)*2.);float a=b*(.55+n*.9+n2*.35)*w*smoothstep(1.,.86,q.y)*smoothstep(-1.,-.6,q.y);c=vec4((mix(uC2,uC,b)*a+vec3(1.,.98,.9)*pow(b,6.)*w*.8)*1.8,a*.25);}
 else if(uK==7){float a=0.;for(int i=0;i<3;i++){float x=q.x+float(i-1)*.36+q.y*.28+sin(q.y*2.+float(i))*.05;float rv=smoothstep(0.,.22,t*1.4-(q.y*.5+.5)*.35);float w=.085*(1.-q.y*q.y)*rv;a+=smoothstep(w,w*.15,abs(x))*step(.001,w);}a*=smoothstep(1.,.35,t);c=vec4((uC*a+vec3(1.)*smoothstep(.75,1.,a)*.6)*1.9,a*.3);}
 else if(uK==8){float n=fb(q*.3+vec2(uSeed+cos(an)*.05,t*.25+uSeed));float n2=fb(q*.75-vec2(t*.12,uSeed));float R=smoothstep(0.,.6,t)*.9+.12;float a=smoothstep(R,R*.25,r)*smoothstep(.28,.68,n*.7+n2*.45)*smoothstep(1.,.35,t);c=vec4(uC*a,a);}
 else if(uK==9){float s=max(0.,1.-abs(q.x)*abs(q.y)*60.)*max(0.,1.-r);float a=(pow(s,3.)+exp(-r*r*40.))*sin(clamp(t,0.,1.)*3.1416);c=vec4(uC*a*2.,a*.2);}
 else if(uK==10){float tr=smoothstep(-1.,.8,q.x)*step(q.x,.95);float w=mix(.02,.3,1.-smoothstep(-.2,.9,q.x)*.0-.75);float body=smoothstep(.09,.03,abs(q.y))*step(-.35,q.x)*step(q.x,.72);float head=step(.68,q.x)*step(abs(q.y),(.96-q.x)*.75);float fl=step(q.x,-.22)*step(-.42,q.x)*step(abs(q.y),.26-abs(q.x+.32)*.6);vec3 k=vec3(.16,.12,.1)*body+vec3(.75,.78,.8)*head+uC2*fl;float g=exp(-q.y*q.y*26.)*tr*smoothstep(-1.,.3,q.x)*.5;c=vec4(k+uC*g,clamp(body+head+fl,0.,1.)+g*.15);}
 else if(uK==11){float e=smoothstep(.78,.97,r)*smoothstep(1.,.975,r);vec2 h=q*9.;h.y*=1.1547;h.x+=mod(floor(h.y),2.)*.5;float hx=smoothstep(.42,.5,max(abs(fract(h.x)-.5),abs(fract(h.y)-.5)));float n=fb(q*.3+uTime*.05);float a=(e*1.3+hx*.3*smoothstep(1.,.6,r)*(.4+n)+.1)*step(r,1.)*smoothstep(0.,.12,t)*smoothstep(1.,.6,t);c=vec4(uC*a*1.6,a*.25);}
 else if(uK==12){float k=0.;for(int i=0;i<9;i++){float f=float(i)*2.399+uSeed*7.;float L=.5+.5*fract(sin(f*9.)*43.);float d=abs(sin(an-f))*r;k+=step(0.,cos(an-f))*smoothstep(max(.055*(1.-r/L),.0004),0.,d)*step(r,L*min(.4+t,1.));}float a=clamp(k,0.,1.)*pow(1.-t,1.6)+exp(-r*r*14.)*pow(1.-t,3.);c=vec4((uC*a+vec3(1.)*pow(a,3.)*.45)*1.35,a*.2);}
 else if(uK==13){float rays=fb(vec2(an*.9+uSeed,uTime*.02))*fb(vec2(an*1.7-uTime*.015,.3));float fo=smoothstep(1.,.0,r);float a=fo*fo*(smoothstep(.12,.42,rays)*.55+.16*fo)*sin(clamp(t,0.,1.)*3.1416);c=vec4(uC*a*.62,a*.03);}
 else if(uK==14){float spk=abs(fract(an/6.2831*9.+uSeed)-.5);float a=smoothstep(.035/max(r,.05),0.,spk)*.5;float rg=abs(fract(r*4.6+.12*cos(an*18.))-.5);a+=smoothstep(.08,.02,rg)*.7;a*=smoothstep(.98,.8,r)*smoothstep(0.,.15,t)*smoothstep(1.,.6,t);c=vec4(uC*a,a*.8);}
 else if(uK==15){float a=smoothstep(1.,.72,r)*.0;float R=.72;a+=smoothstep(.1,0.,abs(r-R))*.5+smoothstep(.02,0.,abs(r-R));float g=fract(an/6.2831+uTime*.12);a*=.5+.8*pow(g,2.);a+=smoothstep(R,.2,r)*.06;c=vec4(uC*a*1.5,a*.2)*min(1.,t*8.)*min(1.,(1.-t)*8.);}
 else if(uK==16){float h=(1.-q.y)*.5/(.86+.05*sin(uTime*6.3+uSeed*5.)+.04*sin(uTime*11.7+uSeed));float n=fb(vec2(uSeed*.37,h*.22-uTime*.55))-.5,n2=fb(vec2(uSeed*.7+.4,h*.5-uTime*.9))-.5;float x=q.x+(n*.75+n2*.35)*h*h;float w=.6*pow(clamp(h*1.02,0.,1.),.55)*pow(clamp(1.-h,0.,1.),.95)*1.75+.001;float d=abs(x)/w,in1=step(h,1.);float body=smoothstep(1.,.45,d)*in1,core=smoothstep(.62,.1,d)*smoothstep(.02,.2,h)*smoothstep(.86,.35,h);float bl=smoothstep(.26,.02,h)*body;
  vec3 k=mix(uC2,uC,smoothstep(.0,.75,body));k=mix(k,vec3(1.,.93,.66)*1.5,core);k=mix(k,vec3(.16,.3,.95)*.8,bl*.75);float gw=exp(-dot(vec2(x*1.5,(h-.42)*1.9),vec2(x*1.5,(h-.42)*1.9))*3.2)*.34*smoothstep(1.,.6,abs(q.x))*smoothstep(1.,.7,abs(q.y));c=vec4(k*body*1.3+vec3(1.,.5,.14)*gw*.7,body*(.75-.45*bl));}
 else if(uK==17){float n=fb(vec2(q.x*.22+uSeed-uTime*.008,q.y*.16+uSeed*.7+uTime*.006)),n2=texture(uN,vec2(q.x*.08+uTime*.01,q.y*.5+uSeed)).g;float a=pow(max(1.-abs(q.y),0.),1.4)*smoothstep(-1.,-.72,q.x)*smoothstep(1.,-.1,q.x)*(.35+.6*n+.45*n2);c=vec4(uC*a,0.);}
 else if(uK==18){float ed=fb(q*.21+uSeed),e2=fb(q*.47+uSeed*1.7);float cr=min(abs(ed-.5)*1.1,abs(e2-.5)*2.1);float sp=smoothstep(1.,.15,r/(.35+.75*smoothstep(0.,.12,t))+.35*(ed-.5));float a=smoothstep(.05,.006,cr)*sp*smoothstep(1.,.6,t);float hot=exp(-t*4.5);c=vec4(mix(uC2*.3,uC,hot)*a*hot*2.6,a*.85);}
 else if(uK==19){vec2 p=q;p.x+=sin(q.y*3.-uTime*3.+uSeed)*.16*(1.-q.y*.5);float n=fb(vec2(p.x*.5+uSeed,p.y*.3+uTime*.35));float b=smoothstep(.5+.2*n,0.,abs(p.x))*smoothstep(-1.,-.1,-q.y+.1)*smoothstep(1.,.2,-q.y)*.0+smoothstep(.42,.0,length(vec2(p.x*1.25,(p.y+.35)*.95)))+smoothstep(.26*(1.-clamp(p.y,0.,1.)),0.,abs(p.x))*smoothstep(-.3,.1,p.y)*smoothstep(1.,.1,p.y)*.7;float a=b*(.5+n*.8)*smoothstep(0.,.2,t)*smoothstep(1.,.45,t);c=vec4(mix(uC2,uC,a)*a*1.25,a*.15);}
 o=c*uA;}`],
  part: [`#version 300 es
in vec2 a;in vec4 iP,iC,iX;out vec2 q;out vec4 c;out float k;uniform mat4 uVP;uniform vec3 uCX,uCY;void main(){float s=sin(iX.x),d=cos(iX.x);vec2 r=vec2(a.x*d-a.y*s,a.x*s+a.y*d)*vec2(iX.z,1.);q=a*2.;c=iC;k=iX.y;gl_Position=uVP*vec4(iP.xyz+(uCX*r.x+uCY*r.y)*iP.w,1);}`, `${HEAD}in vec2 q;in vec4 c;in float k;out vec4 o;${NOISE}void main(){float r=length(q);float a;if(k<.5)a=exp(-r*r*6.)+smoothstep(.35,.0,r)*.6;else if(k<1.5){a=smoothstep(1.,.1,r)*fb(q*.22+c.rg*3.)*1.3;}else if(k<2.5)a=smoothstep(1.,.0,abs(q.y)*8.)*smoothstep(1.,.2,abs(q.x));else{vec2 p=abs(q);a=step(p.x*.9+p.y*1.2+.25*sin(q.x*9.),.8);}
 a*=smoothstep(1.,.85,r)*c.a;o=vec4(c.rgb*a,k>.5&&k<1.5||k>2.5?a:a*.1);}`],
  /* two lanterns that light the table at night */
  lamp: [`#version 300 es
in vec2 a;out vec2 v;uniform mat4 uVP;uniform vec3 uP,uX,uY;void main(){v=a+.5;gl_Position=uVP*vec4(uP+uX*a.x+uY*a.y,1);}`, `${HEAD}in vec2 v;out vec4 o;uniform sampler2D uT;uniform vec3 uL;uniform float uF;void main(){vec4 t=texture(uT,v);float g=smoothstep(.55,1.,t.r)*smoothstep(.2,.6,t.g);vec3 c=t.rgb*uL+g*t.rgb*uF*2.2;o=vec4(c*t.a,t.a);}`],
  die: [`#version 300 es
in vec3 p,n;in vec2 u;out vec2 v;out vec3 N,P;uniform mat4 uVP,uM;void main(){vec4 w=uM*vec4(p,1);P=w.xyz;N=normalize(mat3(uM)*n);v=u;gl_Position=uVP*w;}`, `${HEAD}in vec2 v;in vec3 N,P;out vec4 o;uniform sampler2D uT;uniform vec3 uCam,uC;uniform float uHot;${NOISE}${LIGHT}${ENV}void main(){vec3 V=normalize(uCam-P);float f=dot(N,V);if(f<0.)discard;vec4 t=texture(uT,v);float m=fb(v*1.3);vec3 c=mix(uC*(.45+m*.9),vec3(1.,.93,.7),t.r);vec3 l=max(lit(P,N),vec3(.35));c*=l;vec3 H=normalize(V+normalize(vec3(.3,1.,.4)));c+=pow(max(dot(N,H),0.),40.)*.7;c+=pow(1.-f,3.)*uC*1.2;c+=env(refract(-V,N,.68),1.)*(uC*1.5+.04)*.9;c+=env(reflect(-V,N),.6)*(.10+.9*pow(1.-f,3.))*.9;c+=t.g*vec3(.9,.65,.25)*.55;c+=t.r*uHot*vec3(1.,.7,.3)*1.4;o=vec4(c,1);}`],
  copy: [VS_FULL, `${HEAD}in vec2 v;out vec4 o;uniform sampler2D uT;void main(){o=texture(uT,v);}`],
  veil: [VS_FULL, `${HEAD}in vec2 v;out vec4 o;uniform float uA;void main(){float r=length(v-.5);o=vec4(.012,.014,.022,1.)*uA*(.72+r*.5);}`],
  down: [VS_FULL, `${HEAD}in vec2 v;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;uniform float uTh;void main(){vec3 c=(texture(uT,v+uPx*vec2(-1,-1)).rgb+texture(uT,v+uPx*vec2(1,-1)).rgb+texture(uT,v+uPx*vec2(-1,1)).rgb+texture(uT,v+uPx*vec2(1,1)).rgb)*.25;float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh,uTh+.55,l)*step(.001,uTh)+step(uTh,.001);o=vec4(min(c,vec3(8.)),1);}`],
  up: [VS_FULL, `${HEAD}in vec2 v;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;uniform float uG;void main(){vec3 c=texture(uT,v).rgb*4.;c+=texture(uT,v+uPx*vec2(-1,0)).rgb*2.+texture(uT,v+uPx*vec2(1,0)).rgb*2.+texture(uT,v+uPx*vec2(0,-1)).rgb*2.+texture(uT,v+uPx*vec2(0,1)).rgb*2.;c+=texture(uT,v+uPx).rgb+texture(uT,v-uPx).rgb+texture(uT,v+uPx*vec2(1,-1)).rgb+texture(uT,v+uPx*vec2(-1,1)).rgb;o=vec4(c/16.*uG,1);}`],
  post: [VS_FULL, `${HEAD}in vec2 v;out vec4 o;uniform sampler2D uT,uBl;uniform float uTime,uBloom,uFlash,uHurt,uAb;uniform vec4 uWarp;uniform float uAsp,uSh;uniform vec2 uPx;uniform vec3 uTintP;void main(){vec2 u=v;if(uWarp.w>0.){vec2 d=(v-uWarp.xy)*vec2(uAsp,1.);float r=length(d);float k=smoothstep(.09,0.,abs(r-uWarp.z))*uWarp.w;u-=normalize(d+1e-5)*k*.018*vec2(1./uAsp,1.);}
 vec3 c=texture(uT,u).rgb;{vec3 m=(texture(uT,u+vec2(uPx.x,0.)).rgb+texture(uT,u-vec2(uPx.x,0.)).rgb+texture(uT,u+vec2(0.,uPx.y)).rgb+texture(uT,u-vec2(0.,uPx.y)).rgb)*.25;c=max(c+clamp(c-m,-.12,.12)*uSh,0.);}if(uAb>.002){vec2 d=(u-.5)*uAb*.022;c.r=mix(c.r,texture(uT,u+d).r,.85);c.b=mix(c.b,texture(uT,u-d).b,.85);}c+=texture(uBl,u).rgb*uBloom;c=c*uTintP;c=c*(1.+c*.12)/(1.+c*.22);c=mix(c,vec3(1.,.97,.9),uFlash);float vg=length((v-.5)*vec2(1.05,1.));c*=1.-smoothstep(.45,.95,vg)*.55;c+=uHurt*vec3(.75,.03,.0)*smoothstep(.3,.8,vg);c+=(fract(sin(dot(v*999.+uTime,vec2(12.9,78.2)))*43758.5)-.5)*.018;o=vec4(c,1);}`],
};

/* light and colour through the day */
const HOURS = [ // dawn, day, dusk, night
  { sun: [1.02, 0.62, 0.42], dir: [-0.78, 0.42, -0.36], amb: [0.5, 0.44, 0.44], lamp: 0.35, tint: [1.12, 0.95, 0.84], fog: [0.92, 0.77, 0.63], fogD: 0.42, night: 0, dusk: 0.12, post: [1.04, 0.98, 0.96] },
  { sun: [0.98, 0.9, 0.72], dir: [-0.18, 0.92, 0.22], amb: [0.5, 0.52, 0.56], lamp: 0, tint: [1.06, 1.04, 0.98], fog: [0.86, 0.88, 0.88], fogD: 0.16, night: 0, dusk: 0, post: [1.02, 1.01, 0.98] },
  { sun: [0.95, 0.56, 0.3], dir: [0.82, 0.38, -0.3], amb: [0.42, 0.36, 0.38], lamp: 0.55, tint: [1.1, 0.87, 0.74], fog: [0.7, 0.5, 0.39], fogD: 0.4, night: 0.12, dusk: 0.9, post: [1.04, 0.98, 0.93] },
  { sun: [0.2, 0.32, 0.62], dir: [0.3, 0.8, -0.5], amb: [0.18, 0.23, 0.36], lamp: 1.15, tint: [1, 1, 1], fog: [0.3, 0.4, 0.55], fogD: 0.95, night: 1, dusk: 0, post: [0.96, 0.99, 1.08] },
];
export function hour(t) { const x = ((t % 1) + 1) % 1 * 4, i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f), a = HOURS[i], b = HOURS[(i + 1) % 4], o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, j) => lerp(v, b[k][j], s)) : lerp(a[k], b[k], s); o.dir = norm(o.dir); return o; }

export class Stage {
  constructor(cv) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('nogl');
    this.hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
    this.an = gl.getExtension('EXT_texture_filter_anisotropic'); this.aniso = this.an ? Math.min(16, gl.getParameter(this.an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1; this.wide = !!gl.getExtension('EXT_color_buffer_float');
    this.pr = {}; this.k = 0; for (const k in SH) this.pr[k] = this.program(...SH[k]);
    const quad = new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]); this.qb = this.buf(quad);
    this.quad = this.vao((g) => { g.bindBuffer(g.ARRAY_BUFFER, this.qb); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); });
    const nx = 12, nz = 4, g2 = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const P = (a, b) => [a / nx - 0.5, b / nz - 0.5]; g2.push(...P(i, j), ...P(i, j + 1), ...P(i + 1, j), ...P(i + 1, j), ...P(i, j + 1), ...P(i + 1, j + 1)); } this.gridN = g2.length / 2; const gb = this.buf(new Float32Array(g2));
    this.grid = this.vao((g) => { g.bindBuffer(g.ARRAY_BUFFER, gb); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); });
    this.MAXP = 2600; this.pd = new Float32Array(this.MAXP * 12); this.pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.pb); gl.bufferData(gl.ARRAY_BUFFER, this.pd.byteLength, gl.DYNAMIC_DRAW);
    this.pv = this.vao((g) => { g.bindBuffer(g.ARRAY_BUFFER, this.qb); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.bindBuffer(g.ARRAY_BUFFER, this.pb); for (let i = 0; i < 3; i++) { g.enableVertexAttribArray(1 + i); g.vertexAttribPointer(1 + i, 4, g.FLOAT, false, 48, i * 16); g.vertexAttribDivisor(1 + i, 1); } });
    const s2 = []; for (let j = 0; j < 11; j++) for (let i = 0; i < 8; i++) { const P = (a, b) => [a / 8 - 0.5, b / 11 - 0.5], c = P(i + 0.5, j + 0.5); for (const q of [P(i, j), P(i, j + 1), P(i + 1, j), P(i + 1, j), P(i, j + 1), P(i + 1, j + 1)]) s2.push(...q, ...c); } this.shN = s2.length / 4; const sb = this.buf(new Float32Array(s2));
    this.shg = this.vao((g) => { g.bindBuffer(g.ARRAY_BUFFER, sb); for (const i of [0, 1]) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 2, g.FLOAT, false, 16, i * 8); } });
    this.models = {}; for (const k in MODEL) { const d = MODEL[k](), b = this.buf(new Float32Array(d)); this.models[k] = { n: d.length / 10, v: this.vao((g) => { g.bindBuffer(g.ARRAY_BUFFER, b); for (const [i, z, o] of [[0, 3, 0], [1, 3, 12], [2, 4, 24]]) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, z, g.FLOAT, false, 40, o); } }) }; }
    this.solids = []; this.rocks = []; this.cam = { el: 47, yaw: 0, x: 0, z: 0, D: 1100, f: 29, k: 0 }; this.vel = { el: 0, yaw: 0, x: 0, z: 0, D: 0, f: 0, k: 0 }; this.goal = { ...this.cam }; this.camTime = 0.5; this.fits = new Map(); this.kind = 0;
    this.die = this.makeDie(); this.noise = this.makeNoise(); this.gobT = this.makeShade(); this.blank = this.tex(null, 1);
    this.parts = []; this.fx = []; this.q = 1; this.lite = false; this.tod = 0.02; this.time = 0; this.shake = 0; this.flash = 0; this.hurt = 0; this.warp = [0.5, 0.5, 0, 0]; this.bg = [null, null]; this.bgA = [1.6, 1.6]; this.bgMix = 0; this.fogBoost = 0; this.well = [0, 0]; this.wellB = [0, 0]; this.look = [0, 0]; this.pl = [PLACES.square, PLACES.square]; this.env = [this.blank, this.blank]; this.kick = 0; this.par = [0, 0]; this.ab = 0; this.airT = []; this.rt = true;
    this.resize();
  }
  buf(d) { const g = this.gl, b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, d, g.STATIC_DRAW); return b; }
  vao(f) { const g = this.gl, v = g.createVertexArray(); g.bindVertexArray(v); f(g); g.bindVertexArray(null); return v; }
  program(v, f) {
    f = FIXED(f); v = FIXED(v); const once = (t) => { const seen = new Set(); return t.replace(/uniform (\w+) ([\w,\[\]]+);/g, (m, ty, ns) => { const k = ns.split(',').filter((n) => !seen.has(n) && seen.add(n)); return k.length ? `uniform ${ty} ${k.join(',')};` : ''; }); }; f = once(f); if ((f.match(/float fb\(/g) || []).length > 1) { const i = f.indexOf('float fb('), j = f.indexOf('float fb(', i + 5); f = f.slice(0, j) + f.slice(f.indexOf(';}', j) + 2); }
    const g = this.gl, p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o) + s.slice(0, 80)); g.attachShader(p, o); }
    ['a', 'g', 'p'].forEach((n) => g.bindAttribLocation(p, 0, n)); g.bindAttribLocation(p, 1, 'iP'); g.bindAttribLocation(p, 2, 'iC'); g.bindAttribLocation(p, 3, 'iX'); if (/in vec4 c;/.test(v)) { g.bindAttribLocation(p, 1, 'n'); g.bindAttribLocation(p, 2, 'c'); } else if (/in vec3 p,n;/.test(v)) { g.bindAttribLocation(p, 1, 'n'); g.bindAttribLocation(p, 2, 'u'); }
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const a = g.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = [g.getUniformLocation(p, a.name), a.type, a.size]; }
    return { p, u };
  }
  use(k, vals) { const g = this.gl, P = this.pr[k]; g.useProgram(P.p); this.cur = P; this.unit = 0; this.set(this.common); if (vals) this.set(vals); return P; }
  set(vals) {
    const g = this.gl, U = this.cur.u; for (const k in vals) {
      const u = U[k]; if (!u) continue; const v = vals[k];
      switch (u[1]) { case g.FLOAT: g.uniform1f(u[0], v); break; case g.INT: g.uniform1i(u[0], v); break; case g.INT_VEC2: g.uniform2iv(u[0], v); break; case g.FLOAT_VEC2: g.uniform2fv(u[0], v); break; case g.FLOAT_VEC3: g.uniform3fv(u[0], v); break; case g.FLOAT_VEC4: g.uniform4fv(u[0], v); break; case g.FLOAT_MAT4: g.uniformMatrix4fv(u[0], false, v); break; case g.SAMPLER_2D: { const n = k === 'uN' ? 7 : k === 'uB' || k === 'uBl' ? 1 : k === 'uRl' ? 2 : k === 'uFw' ? 3 : k === 'uRf' ? 4 : k === 'uEnv' ? 5 : k === 'uGt' ? 6 : 0; g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, v || this.blank); g.uniform1i(u[0], n); } }
    }
  }
  tex(src, plain) {
    const g = this.gl, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    if (src) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([20, 20, 24, 255]));
    if (plain) { g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); } else { g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); if (this.an) g.texParameterf(g.TEXTURE_2D, this.an.TEXTURE_MAX_ANISOTROPY_EXT, this.aniso); }
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t;
  }
  retex(t, src) { const g = this.gl; g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); g.generateMipmap(g.TEXTURE_2D); }
  drop(t) { if (t) this.gl.deleteTexture(t); }
  makeNoise() {
    const n = 256, d = new Uint8Array(n * n * 4); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const layer = (freqs) => { const o = new Float32Array(n * n); let amp = 1, tot = 0; for (const f of freqs) { const g = new Float32Array(f * f).map(R); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const fx = (x / n) * f, fy = (y / n) * f, x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty), G = (a, b) => g[(b % f) * f + (a % f)]; o[y * n + x] += amp * lerp(lerp(G(x0, y0), G(x0 + 1, y0), sx), lerp(G(x0, y0 + 1), G(x0 + 1, y0 + 1), sx), sy); } tot += amp; amp *= 0.55; } let lo = 9, hi = -9; for (const v of o) { lo = Math.min(lo, v); hi = Math.max(hi, v); } return o.map((v) => (v - lo) / (hi - lo)); };
    const a = layer([4, 8, 16, 32, 64]), b = layer([6, 12, 24, 48, 96]), c = layer([32, 64, 128]); for (let i = 0; i < n * n; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 2] = c[i] * 255; d[i * 4 + 3] = R() * 255; }
    const g = this.gl, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, n, n, 0, g.RGBA, g.UNSIGNED_BYTE, d); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); return t;
  }
  /** The shadow of a tree: bare branches in red, the same with its leaves in green. */
  makeShade() {
    const c = document.createElement('canvas'), n = c.width = c.height = 512, x = c.getContext('2d'); let s = 41; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.lineCap = 'round'; const tips = [];
    const grow = (px, py, a, len, w, k) => { let q = [px, py]; for (let i = 0; i < 5; i++) { a += (R() - 0.5) * 0.34; const z = [q[0] + Math.cos(a) * len * 0.2, q[1] + Math.sin(a) * len * 0.2]; x.strokeStyle = '#000'; x.lineWidth = Math.max(1.1, w * (1 - i * 0.14)); x.beginPath(); x.moveTo(...q); x.lineTo(...z); x.stroke(); q = z; if (k && i) grow(q[0], q[1], a + (R() < 0.5 ? -1 : 1) * (0.45 + R() * 0.6), len * (0.5 + R() * 0.25), w * 0.5, k - 1); if (k < 2) tips.push(q); } };
    grow(-20, 90, 0.35, 460, 17, 3); grow(530, 330, 2.9, 420, 14, 3); grow(200, 540, -1.4, 330, 11, 3); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#f0f'; for (const [a, b] of tips) for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(a + (R() - 0.5) * 38, b + (R() - 0.5) * 38, 8 + R() * 9, 4 + R() * 4, R() * 3.1, 0, 6.3); x.fill(); }
    const t = this.tex(c), g = this.gl; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.MIRRORED_REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.MIRRORED_REPEAT); return t;
  }
  makeDie() {
    const f = (1 + Math.sqrt(5)) / 2, V = [[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f], [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]].map(norm);
    const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const num = [20, 8, 14, 2, 16, 10, 18, 5, 17, 4, 13, 3, 19, 7, 1, 12, 15, 11, 6, 9], k = document.createElement('canvas'); k.width = 1280; k.height = 1024; const c = k.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 1280, 1024); const d = []; this.dieN = {};
    F.forEach((t, i) => {
      const cx = (i % 5) * 256, cy = (i >> 2 < 0 ? 0 : Math.floor(i / 5)) * 256, P = [[128, 18], [18 + 14, 208], [238 - 14, 208]]; c.strokeStyle = '#0f0'; c.lineWidth = 9; c.beginPath(); P.forEach(([x, y], j) => (j ? c.lineTo(cx + x, cy + y) : c.moveTo(cx + x, cy + y))); c.closePath(); c.stroke(); c.fillStyle = '#f00'; c.font = '700 84px Cardo'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(num[i], cx + 128, cy + 148); if (num[i] === 6 || num[i] === 9) c.fillRect(cx + 108, cy + 184, 40, 6);
      const [a, b, e] = t.map((x) => V[x]), n = norm(a.map((x, j) => x + b[j] + e[j])), up = norm(a.map((x, j) => x - n[j] * dot(a, n))); this.dieN[num[i]] = [n, up]; [a, b, e].forEach((v, j) => d.push(...v, ...n, (cx + P[j][0]) / 1280, (cy + P[j][1]) / 1024));
    });
    this.dieT = this.tex(k); const b = this.buf(new Float32Array(d));
    return this.vao((g) => { g.bindBuffer(g.ARRAY_BUFFER, b); for (const [i, s, o] of [[0, 3, 0], [1, 3, 12], [2, 2, 24]]) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, s, g.FLOAT, false, 32, o); } });
  }

  /* -------------------------------------------------- buffers */
  resize() {
    const g = this.gl, dpr = Math.min(window.devicePixelRatio || 1, 2), r = this.r = Math.max(dpr * this.q, Math.min(dpr, 1) * 0.85), w = Math.max(2, Math.round(this.cv.clientWidth * r)), h = Math.max(2, Math.round(this.cv.clientHeight * r));
    if (w === this.w && h === this.h && this.lite === this.wasLite) return; this.wasLite = this.lite; this.w = this.cv.width = w; this.h = this.cv.height = h; for (const f of this.fbs || []) { g.deleteFramebuffer(f.f); f.t && g.deleteTexture(f.t); f.r && g.deleteRenderbuffer(f.r); f.d && g.deleteRenderbuffer(f.d); }
    const AL = [this.hdr ? g.RGBA16F : g.RGBA8, g.RGBA, this.hdr ? g.HALF_FLOAT : g.UNSIGNED_BYTE], MAIN = this.wide ? [g.R11F_G11F_B10F, g.RGB, g.HALF_FLOAT] : AL, mk = (W, H, ms, dp, [fmt, lay, typ] = MAIN) => { const f = g.createFramebuffer(), o = { f, w: W, h: H }; g.bindFramebuffer(g.FRAMEBUFFER, f); if (dp) { o.d = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, o.d); if (ms) g.renderbufferStorageMultisample(g.RENDERBUFFER, ms, g.DEPTH_COMPONENT24, W, H); else g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT24, W, H); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, o.d); } if (ms) { o.r = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, o.r); g.renderbufferStorageMultisample(g.RENDERBUFFER, ms, fmt, W, H); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, o.r); } else { o.t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, o.t); g.texImage2D(g.TEXTURE_2D, 0, fmt, W, H, 0, lay, typ, null); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, o.t, 0); } return o; };
    const ms = Math.min(this.lite || w * h > 5.5e6 ? 2 : 4, g.getInternalformatParameter(g.RENDERBUFFER, MAIN[0], g.SAMPLES)[0] || 0); this.ms = ms > 1 ? mk(w, h, ms, 1) : null; const part = (k, f) => mk(Math.max(2, Math.round(Math.min(w, (w / r) * k))), Math.max(2, Math.round(Math.min(h, (h / r) * k))), 0, 0, f); this.far = part(this.lite ? 0.6 : 1); this.fog1 = part(0.4, AL); this.fog2 = part(0.4, AL); /* the view and the mist are soft: they need fewer dots */ this.sc = mk(w, h, 0, 1); this.rf = this.lite ? null : part(0.5); if (this.rf) { g.bindTexture(g.TEXTURE_2D, this.rf.t); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); this.rf.d = g.createRenderbuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.rf.f); g.bindRenderbuffer(g.RENDERBUFFER, this.rf.d); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT24, this.rf.w, this.rf.h); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, this.rf.d); } /* the world upside down, for the waxed table */ this.bl = []; let bw = w >> 1, bh = h >> 1; for (let i = 0; i < 5 && bw > 8 && bh > 8; i++) { this.bl.push(mk(bw, bh)); bw >>= 1; bh >>= 1; } this.fbs = [this.ms, this.sc, this.rf, this.far, this.fog1, this.fog2, ...this.bl].filter(Boolean); g.bindFramebuffer(g.FRAMEBUFFER, null);
  }

  /* -------------------------------------------------- camera */
  camera() {
    const c = this.cam, asp = this.w / this.h, fov = c.f * DEG * (1 - 0.055 * this.kick), el = (c.el + this.par[1] * 1.3) * DEG, sh = this.shake, s = () => (Math.random() - 0.5) * sh, yaw = c.yaw + Math.sin(this.time * 0.13) * 0.006 + this.par[0] * 0.03, tgt = [c.x + s(), s(), c.z + s()], D = c.D;
    const eye = [tgt[0] + Math.sin(yaw) * Math.cos(el) * D, tgt[1] + Math.sin(el) * D, tgt[2] + Math.cos(yaw) * Math.cos(el) * D], z = norm(eye.map((v, i) => v - tgt[i])), x = norm([Math.cos(yaw), 0, -Math.sin(yaw)]), y = cross(z, x);
    const V = new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
    this.eye = eye; this.cx = x; this.cy = y; this.cz = z; this.el = el; this.D = D; this.fov = fov; this.asp = asp; this.VP = mul(persp(fov, asp, 20, 9000), V); this.k = c.k; if (c.k) for (let i = 0; i < 4; i++) this.VP[i * 4 + 1] -= c.k * this.VP[i * 4 + 3];
  }
  /** Glide toward the goal without a jerk at either end. */
  glide(dt) { const t = this.camTime, w = 2 / t, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x ** 3); for (const k in this.cam) { const d = this.cam[k] - this.goal[k], m = (this.vel[k] + w * d) * dt; this.vel[k] = (this.vel[k] - w * m) * e; this.cam[k] = this.goal[k] + (d + m) * e; } }
  /** The closest camera that shows a box of the table. pad: share of the screen kept free [top, bottom, sides]; the bottom is where the hand is. */
  fit(box, el, yaw = 0, pad = [0.03, 0.18, 0.02], f = 29, k = 0) {
    const key = [box, el, yaw, pad, f, k, (this.w / this.h).toFixed(3)].join(); let r = this.fits.get(key); if (r) return r;
    const [x0, x1, z0, z1] = box, asp = this.w / this.h, E = el * DEG, T = Math.tan((f / 2) * DEG), P = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]], X = [Math.cos(yaw), 0, -Math.sin(yaw)], Zv = [Math.sin(yaw) * Math.cos(E), Math.sin(E), Math.cos(yaw) * Math.cos(E)], Y = cross(Zv, X), top = 1 - pad[0] * 2, bot = -1 + pad[1] * 2, sd = 1 - pad[2] * 2; let lo = 150, hi = 5000, tx = (x0 + x1) / 2, tz = (z0 + z1) / 2;
    for (let i = 0; i < 26; i++) { const D = (lo + hi) / 2; let b; for (let j = 0; j < 9; j++) { b = [9, -9, 9, -9]; for (const [px, pz] of P) { const v = [px - tx, 0, pz - tz], d = D - dot(v, Zv), nx = dot(v, X) / (d * T * asp), ny = dot(v, Y) / (d * T) - k; b = [Math.min(b[0], nx), Math.max(b[1], nx), Math.min(b[2], ny), Math.max(b[3], ny)]; } tz -= (((b[2] + b[3]) / 2 - (top + bot) / 2) * D * T) / Math.sin(E) * 0.8; tx += ((b[0] + b[1]) / 2) * D * T * asp * 0.8; } if (b[1] - b[0] > sd * 2 || b[3] - b[2] > top - bot) lo = D; else hi = D; }
    r = { el, yaw, x: tx, z: tz, D: hi, f, k }; if (this.fits.size > 200) this.fits.clear(); this.fits.set(key, r); return r;
  }
  project(p) { const m = this.VP, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * 0.5 + 0.5) * this.cv.clientWidth, (0.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * 0.5) * this.cv.clientHeight, w]; }
  ray(sx, sy) { const nx = (sx / this.cv.clientWidth) * 2 - 1, ny = 1 - (sy / this.cv.clientHeight) * 2 + this.k, t = Math.tan(this.fov / 2); return norm([0, 1, 2].map((i) => this.cx[i] * nx * t * this.asp + this.cy[i] * ny * t - this.cz[i])); }
  ground(sx, sy, y = 0) { const r = this.ray(sx, sy), k = (y - this.eye[1]) / r[1]; return [this.eye[0] + r[0] * k, y, this.eye[2] + r[2] * k]; }
  /** A point in front of the camera under a screen position (for cards held in the hand). */
  front(sx, sy, dist) { const r = this.ray(sx, sy), k = dist / -dot(r, this.cz); return this.eye.map((v, i) => v + r[i] * k); }
  facing() { return 90 * DEG - this.el; }

  /* -------------------------------------------------- effects */
  addFx(kind, pos, size, o = {}) { const f = { kind, pos, size, t: 0, dur: 0.6, orient: 'cam', rot: 0, c: [1, 0.8, 0.4], c2: [1, 0.4, 0.1], a: 1, seed: Math.random() * 9, delay: 0, over: 0, ...o }; this.fx.push(f); return f; }
  emit(n, f) { n = Math.round(n * (this.lite ? 0.5 : 1)); for (let i = 0; i < n && this.parts.length < this.MAXP; i++) this.parts.push({ p: [0, 0, 0], v: [0, 0, 0], g: 0, drag: 1, size: 4, grow: 0, c: [1, 1, 1], a: 1, life: 1, t: 0, rot: Math.random() * 6.3, spin: 0, k: 0, st: 1, turb: 0, ...f(i) }); }
  step(dt) {
    this.time += dt; for (let i = this.fx.length - 1; i >= 0; i--) { const f = this.fx[i]; if (f.delay > 0) { f.delay -= dt; continue; } f.t += dt / f.dur; if (f.follow) f.pos = f.follow(); if (f.t >= 1) this.fx.splice(i, 1); }
    let j = 0; for (const p of this.parts) { p.t += dt; if (p.t >= p.life) continue; const d = Math.pow(p.drag, dt * 60); for (let i = 0; i < 3; i++) { p.v[i] *= d; p.p[i] += p.v[i] * dt; } p.v[1] -= p.g * dt; if (p.turb) { p.v[0] += Math.sin(this.time * 3 + p.rot * 5 + p.p[2] * 0.03) * p.turb * dt; p.v[2] += Math.cos(this.time * 2.6 + p.rot * 7 + p.p[0] * 0.03) * p.turb * dt; } p.rot += p.spin * dt; p.size += p.grow * dt; if (p.p[1] < 0.5 && p.g > 0) { p.p[1] = 0.5; p.v[1] *= -0.35; } this.parts[j++] = p; } this.parts.length = j;
    j = 0; for (const r of this.rocks) { r.t += dt; if (r.t > r.life) continue; r.v[1] -= 520 * dt; for (let i = 0; i < 3; i++) { r.p[i] += r.v[i] * dt; r.r[i] += r.w[i] * dt; } if (r.p[1] < 2 && Math.abs(r.p[0]) < 365 && Math.abs(r.p[2]) < 290) { r.p[1] = 2; r.v[1] *= -0.38; r.v[0] *= 0.6; r.v[2] *= 0.6; r.w = r.w.map((x) => x * 0.6); } r.s = r.s0 * Math.min(1, (r.life - r.t) * 4); this.rocks[j++] = r; } this.rocks.length = j;
    this.shake *= Math.pow(0.86, dt * 60); this.kick *= Math.pow(0.88, dt * 60); this.ab *= Math.pow(0.87, dt * 60); this.breathe(dt); this.flash *= Math.pow(0.85, dt * 60); this.hurt *= Math.pow(0.95, dt * 60); if (this.warp[3] > 0) { this.warp[2] += dt * 0.9; this.warp[3] = Math.max(0, this.warp[3] - dt * 1.8); } for (const i of [0, 1]) this.wellB[i] *= Math.pow(0.97, dt * 60);
  }
  /** What drifts through the air of this place. */
  breathe(dt) {
    const P = this.pl[this.bgMix > 0.5 ? 1 : 0]; P.air.forEach(([k, n], i) => { const T = this.airT; T[i] = (T[i] || 0) + dt * n * (this.lite ? 0.5 : 1); while (T[i] > 1) { T[i]--; if (this.parts.length < 900) this.parts.push({ g: 0, drag: 0.995, grow: 0, a: 1, t: 0, rot: Math.random() * 6.3, spin: 0, k: 0, st: 1, turb: 0, ...AIR[k](), t: 0 }); } });
  }
  /** The place now: halfway between two while it changes. Things that can't be mixed fade out, then in. */
  place() {
    const [A, B] = this.pl, m = this.bgMix, o = {}, near = m > 0.5 ? B : A, dip = A === B ? 1 : Math.abs(m * 2 - 1); for (const k of ['sun', 'amb', 'fog', 'post']) o[k] = A[k].map((v, i) => lerp(v, B[k][i], m)); for (const k of ['indoor', 'lamp']) o[k] = lerp(A[k], B[k], m);
    o.gob = [near.gob, A.gob === B.gob ? lerp(A.gk, B.gk, m) : near.gk * dip, 0, 0]; o.he = [...near.hearth.slice(0, 3), 0]; o.heC = near.hearth.slice(3).map((v) => v * dip); o.shafts = near.shafts; o.dip = dip; o.floor = [A.floor, B.floor]; o.edge = near.edge; return o;
  }
  /** What stands in the way of the light: raised cards, shields, blades, dice. */
  blockers(cards, dice) {
    const o = [], add = (c, a, X, hx, Z, hz) => { if (o.length < 6 * 12) o.push(...c, a, ...X, hx, ...Z, hz); };
    for (const d of dice) add([d.x, d.y, d.z], 1, [1, 0, 0], d.s * 0.86, [0, 0, 0], 0);
    for (const m of this.solids) { const a = (m.a ?? 1) * 0.95; if (a < 0.1) continue; const [rx, ry] = m.r, dir = [Math.sin(ry) * Math.cos(rx), -Math.sin(rx), Math.cos(ry) * Math.cos(rx)]; if (m.m === 'shield') add([m.p[0], m.p[1], m.p[2]], a, [Math.cos(ry), 0, -Math.sin(ry)], 28 * m.s, [0, 1, 0], 44 * m.s); else if (m.m === 'sword' || m.m === 'axe' || m.m === 'club') add(m.p.map((v, i) => v + dir[i] * 52 * m.s), a, norm(cross([0, 1, 0], dir)), (m.m === 'sword' ? 5 : m.m === 'club' ? 12 : 9) * m.s, dir, 52 * m.s); else if (m.m === 'gem') add(m.p, a, [1, 0, 0], 15 * m.s, [0, 0, 0], 0); }
    const up = cards.filter((k) => !k.held && !k.tr && k.vis !== false && k.alpha > 0.3 && k.diss < 0.6 && !k.shat && (k.y > 5 || Math.abs(k.pitch) > 0.12)).sort((a, b) => b.y - a.y); for (const k of up) { const M = this.matrix(k), w = 31.5 * k.s, h = 44 * k.s; add([k.x, k.y, k.z], 0.96, [M[0], M[1], M[2]].map((v) => v / (63 * k.s)), w, [M[8], M[9], M[10]].map((v) => v / (88 * k.s)), h); }
    this.ocN = this.lite ? Math.min(2, o.length / 12) : o.length / 12; const F = this.ocF ||= new Float32Array(72); F.fill(0); F.set(o); return F;
  }
  /** The strongest lights that spells, flames and orbs throw right now. */
  sparks() {
    const L = [], W = { 0: 0.45, 1: 0.9, 2: 0.8, 3: 1.9, 6: 1.8, 9: 1, 12: 1.6, 13: 0.5, 5: 0.6, 7: 0.5, 18: 0.7 };
    for (const f of this.fx) { const w = W[f.kind]; if (!w || f.delay > 0) continue; const sz = Array.isArray(f.size) ? Math.max(...f.size) : f.size, fade = f.kind === 9 || f.kind === 13 ? Math.sin(f.t * Math.PI) : f.kind === 18 ? Math.exp(-f.t * 5) : Math.min(1, f.t * 9) * (1 - f.t) ** 1.2, I = w * fade * f.a * Math.min(1.7, sz / 170); if (I > 0.04) L.push([I * (f.c[0] + f.c[1] + f.c[2]), [f.pos[0], f.orient === 'up' ? 40 : Math.max(16, Math.min(f.pos[1], 90)), f.pos[2]], f.c.map((v) => v * I * 2.1), 1 / (sz * sz * 0.42 + 3200)]); }
    for (const m of this.solids) if (m.heat && m.glow) L.push([3, [m.p[0], Math.max(14, m.p[1]), m.p[2]], m.glow.map((v) => v * 2.2 * (m.a ?? 1)), 1 / 7000]);
    L.sort((a, b) => b[0] - a[0]); const n = Math.min(this.lite ? 2 : 4, L.length), P = this.plP ||= new Float32Array(16), C = this.plC ||= new Float32Array(12); for (let i = 0; i < n; i++) { P.set([...L[i][1], L[i][3]], i * 4); C.set(L[i][2], i * 3); } this.plN = n;
  }
  /** Barrels, trees, pillars: they stand on the ground around the table, sink away when the place changes, and the next ones rise. */
  things() {
    const L = [], m = this.bgMix, put = (P, e) => { if (e < 0.02) return; for (const [k, x, z, r, s, tint, y] of P.things) L.push({ m: k, p: [x, GY + (y || 0) - (1 - e) * 190, z], r: [0, r, 0], s: s * (0.6 + 0.4 * e), tint: tint || [1, 1, 1], rough: P.floor === 7 && k === 'rock' ? 2 : 1, k }); }; const E = (x) => x * x * (3 - 2 * x);
    if (this.pl[0] === this.pl[1] || !m) put(this.pl[0], 1); else { put(this.pl[0], E(clamp(1 - m * 2))); put(this.pl[1], E(clamp(m * 2 - 1))); } return L;
  }
  /** The flames of braziers and candles that stand around. */
  torches(L) {
    const g = this.gl, F = { brazier: [[0, 128, 0, 74]], candles: [[-9, 31, 3, 11], [8, 42, -4, 12], [5, 24, 11, 10]] }; g.enable(g.DEPTH_TEST); g.depthMask(false); g.bindVertexArray(this.quad); this.use('fx', { uK: 16, uT: 0.5, uA: 1, uC: [1, 0.62, 0.16], uC2: [1, 0.3, 0.04] });
    L.forEach((o, i) => { const f = F[o.k]; if (!f) return; const c = Math.cos(o.r[1]), d = Math.sin(o.r[1]); f.forEach(([x, y, z, h], j) => { const H = h * o.s, W = H * 0.72; this.set({ uK: 16, uA: 1, uSeed: i * 2.3 + j, uP: [o.p[0] + (x * c + z * d) * o.s, o.p[1] + y * o.s + H * 0.36, o.p[2] + (-x * d + z * c) * o.s], uX: this.cx.map((v) => v * W), uY: this.cy.map((v) => v * -H) }); g.drawArrays(5, 0, 4); this.set({ uK: 1, uA: o.k === 'brazier' ? 0.22 : 0.13, uX: this.cx.map((v) => v * H * 4), uY: this.cy.map((v) => v * H * 4) }); g.drawArrays(5, 0, 4); this.set({ uK: 16, uA: 1 }); }); }); g.depthMask(true); g.disable(g.DEPTH_TEST);
  }
  /** Beams of sunlight that you can see in the dusty air. */
  shafts(P, L) {
    if (!P.shafts.length) return; const g = this.gl, D = L.dir, len = 620, lum = Math.max(...L.sun); if (lum < 0.05) return; g.bindVertexArray(this.quad); this.use('fx', { uK: 17, uT: 0.5, uC: L.sun.map((v) => v * 0.34), uC2: [1, 1, 1] }); const sl = [D[0] / Math.max(D[1], 0.34), D[2] / Math.max(D[1], 0.34)], Y = norm(cross(D, this.cz));
    P.shafts.forEach(([x, z, w, a], i) => { for (let j = 0; j < 2; j++) { const bx = x - sl[0] * 150 + (j - 0.5) * w * 0.5, bz = z - sl[1] * 150; this.set({ uSeed: i * 3.7 + j * 1.9, uA: a * P.dip * (0.8 + 0.2 * Math.sin(this.time * 0.4 + i + j * 2)), uP: [bx + D[0] * len * 0.42, D[1] * len * 0.42, bz + D[2] * len * 0.42], uX: D.map((v) => v * len), uY: Y.map((v) => v * w * (1 + j * 0.5)) }); g.drawArrays(5, 0, 4); } });
  }
  /** Everything above the table once more, upside down, for the wax to show. */
  mirror(scene, L, W) {
    const g = this.gl, C = this.common, VP = this.VP, F = this.rf; g.bindFramebuffer(g.FRAMEBUFFER, F.f); g.viewport(0, 0, F.w, F.h); g.disable(g.BLEND); g.depthMask(true); g.clearColor(...L.fog.map((v) => v * 0.55), 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    const M = new Float32Array(VP); for (let i = 4; i < 8; i++) M[i] = -M[i]; this.VP = M; this.common = { ...C, uVP: M, uCam: [this.eye[0], -this.eye[1], this.eye[2]], uMir: 1, uOn: 0 }; g.bindVertexArray(this.quad); this.use('wall', W); g.drawArrays(5, 0, 4);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); this.shafts(this.now, L); for (const k of scene.cards) if (!k.held && k.vis !== false && !k.tr && k.alpha > 0.05 && (k.y > 5 || Math.abs(k.pitch) > 0.12)) this.card({ ...k, halo: 0 });
    this.lamps(L, true); this.solid([...this.rocks, ...this.solids]); for (const o of [0, 1]) this.drawFx(o); for (const d of scene.dice || []) this.drawDie(d, true); this.particles(false); this.particles(true);
    this.VP = VP; this.common = C; g.bindTexture(g.TEXTURE_2D, F.t); g.generateMipmap(g.TEXTURE_2D);
  }
  chunks(p, n, o = {}) { if (this.lite) n = Math.ceil(n / 2); for (let i = 0; i < n && this.rocks.length < 90; i++) { const a = Math.random() * 6.283, v = (o.v || 120) * (0.4 + Math.random()), s = (o.s || 5) * (0.5 + Math.random()); this.rocks.push({ m: o.m || 'rock', p: [p[0] + Math.cos(a) * 26, p[1] + 4, p[2] + Math.sin(a) * 34], v: [Math.cos(a) * v, (o.up || 170) * (0.4 + Math.random() * 0.9), Math.sin(a) * v], r: [a, a * 3, a * 5], w: [0, 0, 0].map(() => (Math.random() - 0.5) * 18), s, s0: s, t: 0, life: 0.9 + Math.random() * 0.8, tint: o.c || [1, 1, 1], glow: o.glow }); } }
  ripple(p, k = 1) { const s = this.project(p); this.warp = [s[0] / this.cv.clientWidth, 1 - s[1] / this.cv.clientHeight, 0.01, k]; }

  /* -------------------------------------------------- drawing */
  draw(scene) {
    const g = this.gl, L = this.L = hour(this.tod), c = this, P = this.now = this.place(); this.resize(); this.camera(); const by = (a, b) => a.map((v, i) => v * b[i]);
    L.sun = by(L.sun, P.sun); L.amb = by(L.amb, P.amb).map((v) => v * (1 - P.gob[1] * 0.1)); L.fog = by(L.fog, P.fog.map((v) => lerp(v, Math.max(v, 0.55), L.night * (1 - P.indoor)))); L.post = by(L.post, P.post); L.lamp = Math.max(L.lamp, P.lamp); const oc = this.blockers(scene.cards, scene.dice || []); this.sparks(); const day = 0.35 + 0.65 * (1 - L.night), he = P.heC.map((v) => v * (0.62 + 0.38 * L.night));
    this.common = { uVP: this.VP, uTime: this.time, uN: this.noise, uSunC: L.sun, uSunD: L.dir, uAmb: L.amb, uLamp: [1.8 * L.lamp, 1.02 * L.lamp, 0.42 * L.lamp], uFog: L.fog, uNight: L.night, uCam: this.eye, uGb: P.gob, uHe: P.he, uHeC: he, uOc: oc, uOn: this.ocN, uPL: this.plP, uPC: this.plC, uPn: this.plN, uIn: P.indoor, uMir: 0, uGt: this.gobT, uEnv: this.env[this.bgMix > 0.5 ? 1 : 0], uEnC: L.sun.map((v, i) => (0.35 + v * 0.5 + L.amb[i] * 0.5) * lerp(day, 1, P.indoor)) };
    g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_2D, this.noise);
    const onto = (b) => { g.bindFramebuffer(g.FRAMEBUFFER, b.f); g.viewport(0, 0, b.w, b.h); }; onto(this.far); g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE); g.disable(g.BLEND);
    const W = { uA: this.bg[0], uB: this.bg[1], uMix: this.bgMix, uTint: L.tint, uDusk: L.dusk, uIA: this.bgA[0], uIB: this.bgA[1] }; g.clearColor(L.fog[0] * 0.5, L.fog[1] * 0.5, L.fog[2] * 0.5, 1); g.clear(g.COLOR_BUFFER_BIT);
    g.bindVertexArray(this.quad); if (this.cam.el < 62) { this.use('wall', W); g.drawArrays(5, 0, 4); } this.use('ground', { ...W, uKind: P.edge, uFl: P.floor, uFw: this.wood }); g.drawArrays(5, 0, 4);
    g.clearColor(0, 0, 0, 0); onto(this.fog1); g.clear(g.COLOR_BUFFER_BIT); this.fog(4, (L.fogD + this.fogBoost) * 0.8, 0.9); onto(this.fog2); g.clear(g.COLOR_BUFFER_BIT); this.fog(26, (L.fogD + this.fogBoost) * 0.5, 0.93);
    if (this.rf) this.mirror(scene, L, W); g.disable(g.BLEND); g.clearColor(0, 0, 0, 0);
    const lay = (b) => { g.bindVertexArray(this.quad); this.use('copy', { uT: b.t }); g.drawArrays(5, 0, 4); }; onto(this.ms || this.sc); lay(this.far);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); const th = this.things(); for (const o of th) if (o.p[1] < GY + 1 && o.p[1] > GY - 60) { const r = o.k === 'rock' ? o.s * 1.5 : 78 * o.s; this.shadow([o.p[0] - L.dir[0] * 16, GY + 1, o.p[2] - L.dir[2] * 16], [r, r], 24, 0, 0.6); } this.solid([...th, { m: 'body', p: [0, 0, 0], s: 1, wood: 1 }]); this.torches(th); const Rs = this.rf ? [1 / this.w, 1 / this.h, 1, 0] : [0, 0, 0, 0], Rt = this.rf ? this.rf.t : this.blank;
    const R = [0, 0, 730, 582]; this.use('table', { uR: R, uWd: this.wood, uRl: this.relief, uRf: Rt, uRs: Rs }); g.bindVertexArray(this.quad); g.drawArrays(5, 0, 4);
    for (const m of scene.mats) { this.shadow([m.x, 0.1, m.z + 1], [m.w, m.h], 3, 0, 0.55); this.use('mat', { uRf: Rt, uRs: Rs, uT: m.tex, uR: [m.x, m.z, m.w, m.h], uAct: m.act, uStep: m.step }); g.drawArrays(5, 0, 4); }
    for (const k of scene.coins || []) { this.shadow([k.x, 0.5, k.z + 0.6], [k.r * 1.7, k.r * 1.7], 1.6, 0, 0.7); g.bindVertexArray(this.quad); this.use('lamp', { uT: k.tex, uP: [k.x, 2.2, k.z], uX: [k.r * 2, 0, 0], uY: [0, 0, k.r * 2], uL: L.amb.map((v, i) => Math.max(0.6, v + L.sun[i] * 0.6)), uF: 0 }); g.drawArrays(5, 0, 4); }
    lay(this.fog1);
    this.drawFx(-1);
    const low = scene.cards.filter((k) => !k.held && k.vis !== false).sort((a, b) => a.layer - b.layer || a.y - b.y), up = scene.cards.filter((k) => k.held && k.vis !== false).sort((a, b) => a.layer - b.layer);
    for (const k of low) this.cardShadow(k, L); for (const k of low) if (k.layer < 2) this.card(k);
    lay(this.fog2); this.lamps(L); this.solid([...this.rocks, ...this.solids.filter((m) => !m.top)]);
    this.drawFx(0); this.shafts(P, L); this.particles(false); for (const k of low) if (k.layer >= 2) this.card(k);
    this.solid(this.solids.filter((m) => m.top)); this.drawFx(1); for (const d of scene.dice || []) this.drawDie(d); this.particles(true);
    for (const k of up) { if (k.veil > 0.01) { g.bindVertexArray(this.quad); this.use('veil', { uA: k.veil }); g.drawArrays(5, 0, 4); } this.card(k); } this.drawFx(2); if (scene.arrow) this.arrow(scene.arrow);
    // finish: resolve, bloom, grade
    if (this.ms) { g.bindFramebuffer(g.READ_FRAMEBUFFER, this.ms.f); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.sc.f); g.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, g.COLOR_BUFFER_BIT, g.NEAREST); }
    g.bindVertexArray(this.quad); g.disable(g.BLEND); let src = this.sc; for (const [i, b] of this.bl.entries()) { g.bindFramebuffer(g.FRAMEBUFFER, b.f); g.viewport(0, 0, b.w, b.h); this.use('down', { uT: src.t, uPx: [0.5 / b.w, 0.5 / b.h], uTh: i ? 0 : this.hdr ? 0.95 : 0.82 }); g.drawArrays(5, 0, 4); src = b; }
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); for (let i = this.bl.length - 2; i >= 0; i--) { const b = this.bl[i], s = this.bl[i + 1]; g.bindFramebuffer(g.FRAMEBUFFER, b.f); g.viewport(0, 0, b.w, b.h); this.use('up', { uT: s.t, uPx: [1 / s.w, 1 / s.h], uG: 0.85 }); g.drawArrays(5, 0, 4); }
    g.disable(g.BLEND); g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.w, this.h); this.use('post', { uT: this.sc.t, uBl: this.bl[0].t, uBloom: 0.42, uFlash: this.flash, uHurt: this.hurt, uAb: this.ab, uWarp: this.warp, uAsp: this.asp, uTintP: L.post, uPx: [1 / this.w, 1 / this.h], uSh: this.r < 1.25 ? 0.6 : 0.4 }); g.drawArrays(5, 0, 4);
  }
  /** A small blurred copy of the painting, for shiny things to mirror. */
  envOf(im) { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); x.filter = 'blur(2px)'; x.drawImage(im, 0, 0, 128, 64); return this.tex(c); }
  /** Solid models: {m, p:[x,y,z], r:[x,y,z] turns, s, tint, glow, a, heat}. They hide one another by depth. */
  solid(list, keep = false) {
    if (!list.length) return; const g = this.gl; g.enable(g.DEPTH_TEST); if (!keep) { g.depthMask(true); g.clear(g.DEPTH_BUFFER_BIT); } this.use('mesh', { uWd: this.wood });
    for (const o of list) {
      if (o.a !== undefined && o.a < 0.01) continue; const M = this.models[o.m], [rx, ry, rz] = o.r || [0, 0, 0], a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz), s = o.s || 1; // turn about z, then x, then y
      const m = new Float32Array([(c * e + d * b * f) * s, a * f * s, (-d * e + c * b * f) * s, 0, (-c * f + d * b * e) * s, a * e * s, (d * f + c * b * e) * s, 0, d * a * s, -b * s, c * a * s, 0, o.p[0], o.p[1], o.p[2], 1]);
      this.set({ uM: m, uTintC: o.tint || [1, 1, 1], uGlow: o.glow || [0, 0, 0], uAl: o.a ?? 1, uWood: o.wood || 0, uHeat: o.heat || 0, uRough: o.rough || 0, uFire: o.fire || [0, 0, 0, 0] }); g.bindVertexArray(M.v); g.drawArrays(4, 0, M.n);
    } g.disable(g.DEPTH_TEST);
  }
  shadow(p, s, blur, rot, a) { const g = this.gl; g.bindVertexArray(this.quad); this.use('shadow', { uP: p, uS: s, uK: [blur, rot, a] }); g.drawArrays(5, 0, 4); }
  cardShadow(k, L) { if (k.tr || k.alpha < 0.1 || k.diss > 0.5 || k.shat || k.noshadow) return; const h = Math.max(0, k.y - 1), d = L.dir, y = Math.max(d[1], 0.35), w = 63 * k.s, H = 88 * k.s * Math.max(0.25, Math.cos(k.pitch)); this.shadow([k.x - (d[0] / y) * (h * 0.9 + 1.6), 0.6, k.z - (d[2] / y) * (h * 0.9 + 1.6)], [w, H], 2.4 + h * 0.22, k.spin, (0.62 / (1 + h * (this.lite ? 0.012 : 0.05))) * k.alpha * lerp(1, 0.75, L.night)); }
  matrix(k) {
    const a = k.pitch, b = k.spin, f = k.flip, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cf = Math.cos(f), sf = Math.sin(f), t = k.tilt || 0;
    // local axes: X right, Y card normal, Z card bottom; flip about Z, spin about Y, then pitch about world X
    const X = [cf, sf, 0], Y = [-sf, cf, 0], Z = [0, 0, 1], sp = (v) => [v[0] * cb + v[2] * sb, v[1], -v[0] * sb + v[2] * cb], pt = (v) => [v[0], v[1] * ca - v[2] * sa, v[1] * sa + v[2] * ca], rl = (v) => [v[0] * Math.cos(t) - v[1] * Math.sin(t), v[0] * Math.sin(t) + v[1] * Math.cos(t), v[2]];
    const cy = Math.cos(k.yaw || 0), sy = Math.sin(k.yaw || 0), yw = (v) => [v[0] * cy + v[2] * sy, v[1], -v[0] * sy + v[2] * cy], w = 63 * k.s, h = 88 * k.s, x = yw(pt(rl(sp(X)))), y = yw(pt(rl(sp(Y)))), z = yw(pt(rl(sp(Z))));
    return new Float32Array([x[0] * w, x[1] * w, x[2] * w, 0, y[0] * w, y[1] * w, y[2] * w, 0, z[0] * h, z[1] * h, z[2] * h, 0, k.x, k.y, k.z, 1]);
  }
  card(k) {
    const g = this.gl, M = this.matrix(k); const br = k.shat > 0; g.bindVertexArray(this.grid);
    if (k.halo > 0.01) { this.use('halo', { uM: M, uC: k.haloC, uA: k.halo }); g.drawArrays(4, 0, this.gridN); }
    this.use('card', { uM: M, uT: k.tex, uB: k.back, uSh: k.shat || 0, uBend: k.bend, uWob: k.wob || 0, uFx: [k.diss, k.flash, k.grey, k.sheen > 0 && k.sheen < 1 ? k.sheen : 0], uFy: [k.hid, k.poi, k.pro, k.alpha], uGlow: k.glow || [0, 0, 0], uBurn: k.burn || [1, 0.45, 0.1], uSelf: k.held ? 0.8 : k.lit || 0, uTintC: k.tint || [1, 1, 1] });
    if (br) { g.bindVertexArray(this.shg); g.drawArrays(4, 0, this.shN); } else g.drawArrays(4, 0, this.gridN);
  }
  fog(y, d, clear) { const g = this.gl; g.bindVertexArray(this.quad); this.use('fog', { uR: [0, 0, 900, 720], uY: y, uD: d, uClear: clear, uH: new Float32Array([this.wellP[0][0], this.wellP[0][1], this.wellB[0], 130, this.wellP[1][0], this.wellP[1][1], this.wellB[1], 130]), uWell: this.well.map((w) => (y > 10 ? w * 0.75 : w)) }); g.drawArrays(5, 0, 4); }
  wellP = [[0, 0], [0, 0]];
  drawFx(layer) {
    const g = this.gl; g.bindVertexArray(this.quad); let on = false; for (const f of this.fx) {
      if (f.delay > 0 || f.over !== layer) continue; if (!on) { this.use('fx'); on = true; }
      const [w, h] = Array.isArray(f.size) ? f.size : [f.size, f.size], c = Math.cos(f.rot), s = Math.sin(f.rot); let X, Y; if (f.orient === 'flat') { X = [c, 0, s]; Y = [-s, 0, c]; } else if (f.orient === 'beam') { X = f.dir; Y = norm(cross(f.dir, this.cz)); } else if (f.orient === 'up') { X = this.cx; Y = [0, -1, 0]; } else { X = this.cx.map((v, i) => v * c + this.cy[i] * s); Y = this.cx.map((v, i) => v * s - this.cy[i] * c); }
      const e = f.ease ? f.ease(f.t) : 1, gw = f.grow ? lerp(1, f.grow, f.t) : 1; this.set({ uK: f.kind, uT: clamp(f.t), uSeed: f.seed, uA: f.a * e, uC: f.c, uC2: f.c2, uP: f.pos, uX: X.map((v) => v * w * gw), uY: Y.map((v) => v * h * gw) }); g.drawArrays(5, 0, 4);
    }
  }
  particles(top) {
    const g = this.gl, d = this.pd; let n = 0; for (const p of this.parts) { if (!!p.top !== top) continue; const i = n++ * 12, f = p.t / p.life, a = p.a * Math.min(1, f * 8) * (1 - f * f) * (p.blink ? 0.45 + 0.55 * Math.sin(this.time * p.blink + p.rot * 3) : 1); d[i] = p.p[0]; d[i + 1] = p.p[1]; d[i + 2] = p.p[2]; d[i + 3] = Math.max(0.01, p.size); d[i + 4] = p.c[0]; d[i + 5] = p.c[1]; d[i + 6] = p.c[2]; d[i + 7] = a; d[i + 8] = p.rot; d[i + 9] = p.k; d[i + 10] = p.st; } if (!n) return;
    g.bindVertexArray(this.pv); g.bindBuffer(g.ARRAY_BUFFER, this.pb); g.bufferSubData(g.ARRAY_BUFFER, 0, d.subarray(0, n * 12)); this.use('part', { uCX: this.cx, uCY: this.cy }); g.drawArraysInstanced(5, 0, 4, n);
  }
  lamps(L, mir) {
    const g = this.gl, on = 0.35 + 0.65 * Math.min(1, L.lamp * 1.6), sx = L.dir[0] / Math.max(L.dir[1], 0.4), sz = L.dir[2] / Math.max(L.dir[1], 0.4);
    if (!mir) for (const { x } of LAMPS) { this.shadow([x - sx * 5, 0.6, -sz * 5], [44, 44], 7, 0.3, 0.5 * (1 - L.night * 0.4)); this.shadow([x - sx * 24, 0.6, -sz * 24], [36, 36], 16, 0.3, 0.42 * (1 - L.night * 0.6)); }
    LAMPS.forEach(({ x, m, r, s, fl }, i) => {
      const flick = 0.93 + 0.07 * Math.sin(this.time * (7 + i * 2.3) + Math.sin(this.time * 13)), c = Math.cos(r), d = Math.sin(r), put = { p: [x, 0.5, 0], r: [0, r, 0], s }; this.solid([{ m, ...put, fire: [x, 0.5 + fl[0][1] * s + 3, 0, on * flick] }]);
      // the flames stand among the bars: the metal in front hides them
      g.enable(g.DEPTH_TEST); g.depthMask(false); g.bindVertexArray(this.quad); this.use('fx', { uK: 16, uT: 0.5, uA: 1, uC: [1, 0.62, 0.16], uC2: [1, 0.3, 0.04] });
      fl.forEach(([fx, fy, fz, h], k) => { const H = h * s, W = H * 0.62; this.set({ uSeed: i * 3 + k * 1.7, uP: [x + (fx * c + fz * d) * s, 0.5 + fy * s + H * 0.36, (-fx * d + fz * c) * s], uX: this.cx.map((v) => v * W), uY: this.cy.map((v) => v * -H) }); g.drawArrays(5, 0, 4); });
      this.solid([{ m: m + 'Glass', ...put, fire: [1, 0, 0, 0], a: 0.15 + L.lamp * (i ? 0.08 : 0.2), glow: Array(3).fill((i ? 0.42 : 0.3) * L.lamp + 0.05) }], true); g.depthMask(true);
      if (L.lamp > 0.02) { g.bindVertexArray(this.quad); this.use('fx', { uK: 1, uT: 0.1, uSeed: x, uA: L.lamp * 0.15 * flick * (0.5 + 0.5 * L.lamp), uC: [1, 0.6, 0.24], uC2: [1, 0.4, 0.1], uP: [x, 32, 0], uX: this.cx.map((v) => v * 230), uY: this.cy.map((v) => v * 230) }); g.drawArrays(5, 0, 4); }
    });
  }
  arrow(a) { // a glowing thread from a card to what it aims at
    const n = 26, P = (t) => [lerp(a.from[0], a.to[0], t), lerp(a.from[1], a.to[1], t) + Math.sin(t * Math.PI) * a.h, lerp(a.from[2], a.to[2], t)]; const g = this.gl; g.bindVertexArray(this.quad); this.use('fx'); for (let i = 0; i < n; i++) { const t = (i + ((this.time * 1.6) % 1)) / n, p = P(t); this.set({ uK: 1, uT: 0.05, uSeed: 0, uA: 0.5 + t * 0.5, uC: a.c, uC2: a.c, uP: p, uX: this.cx.map((v) => v * (9 + t * 9)), uY: this.cy.map((v) => v * (9 + t * 9)) }); g.drawArrays(5, 0, 4); } this.set({ uK: 15, uT: 0.5, uA: 1.2, uC: a.c, uP: a.to, uX: [64, 0, 0], uY: [0, 0, 64] }); g.drawArrays(5, 0, 4);
  }
  drawDie(d, mir) {
    const g = this.gl, [n, up] = this.dieN[d.n], v = this.cz, y = this.cy, x = cross(y, v), nx = cross(up, n), m = [0, 0, 0, 0, 0, 0, 0, 0, 0]; // rotation taking the face's frame to the camera's
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m[c * 3 + r] = x[r] * nx[c] + y[r] * up[c] + v[r] * n[c];
    const ax = norm([0.6, 0.35, -0.7]), th = d.ang, C = Math.cos(th), S = Math.sin(th), t = 1 - C, Q = [t * ax[0] * ax[0] + C, t * ax[0] * ax[1] + S * ax[2], t * ax[0] * ax[2] - S * ax[1], t * ax[0] * ax[1] - S * ax[2], t * ax[1] * ax[1] + C, t * ax[1] * ax[2] + S * ax[0], t * ax[0] * ax[2] + S * ax[1], t * ax[1] * ax[2] - S * ax[0], t * ax[2] * ax[2] + C], o = new Float32Array(16); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[c * 4 + r] = (Q[r] * m[c * 3] + Q[3 + r] * m[c * 3 + 1] + Q[6 + r] * m[c * 3 + 2]) * d.s; o[12] = d.x; o[13] = d.y; o[14] = d.z; o[15] = 1;
    if (!mir) this.shadow([d.x, 1, d.z], [d.s * 1.2, d.s * 1.2], 6 + d.y * 0.2, 0, 0.5 / (1 + d.y * 0.02)); this.use('die', { uM: o, uT: this.dieT, uC: d.c || [0.5, 0.12, 0.1], uHot: d.hot || 0 }); g.bindVertexArray(this.die); g.drawArrays(4, 0, 60);
  }
}
export { norm, DEG };
