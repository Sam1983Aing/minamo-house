// Weathered stone, all from arithmetic on the position in metres. There is no
// picture and no projection, so nothing stretches where a boulder turns under.
// Each octave leaves before it is finer than a pixel, which keeps stone crisp
// when the camera is close and still when it moves.
(function(host){
  'use strict';
  const T=host.THREE;
  // One block of noise, worked out once when the page starts and looked up from then on. Every fine octave of stone, bark
  // and moss used to be computed again in every pixel: eight random corners each, twenty octaves a pixel. The block
  // holds 24 cells a side, four samples to a cell, the value in red and its slope in the other three. The octaves are
  // turned against each other, so the repeat never lines up. Only the coarse ones, wide enough on screen for a sample
  // to show, are still computed.
  const C=24,F=4,N=C*F;
  function block(){
    let s=90210;const rnd=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
    const L=new Float32Array(C*C*C),D=new Uint16Array(N*N*N*4),half=T.DataUtils.toHalfFloat,U=[],G=[];
    for(let i=0;i<L.length;i++)L[i]=rnd();
    for(let i=0;i<F;i++){const f=i/F;U[i]=f*f*f*(f*(f*6-15)+10);G[i]=30*f*f*(f*(f-2)+1)}
    let o=0;
    for(let z=0;z<N;z++){
      const c=z>>2,uz=U[z&3],gz=G[z&3],z0=c*C*C,z1=((c+1)%C)*C*C;
      for(let y=0;y<N;y++){
        const b=y>>2,uy=U[y&3],gy=G[y&3],y0=b*C,y1=((b+1)%C)*C;
        for(let i=0;i<C;i++){
          const j=(i+1)%C,A=L[z0+y0+i],B=L[z0+y0+j],Q=L[z0+y1+i],E=L[z0+y1+j],H=L[z1+y0+i],I=L[z1+y0+j],J=L[z1+y1+i],K=L[z1+y1+j];
          for(let k=0;k<F;k++){
            const ux=U[k],a=A+(B-A)*ux,q=Q+(E-Q)*ux,h=H+(I-H)*ux,m=J+(K-J)*ux,p=a+(q-a)*uy,r=h+(m-h)*uy;
            const dx=((B-A)*(1-uy)+(E-Q)*uy)*(1-uz)+((I-H)*(1-uy)+(K-J)*uy)*uz;
            D[o++]=half(p+(r-p)*uz);
            D[o++]=half(G[k]*dx);
            D[o++]=half(gy*((q-a)*(1-uz)+(m-h)*uz));
            D[o++]=half(gz*(r-p));
          }
        }
      }
    }
    const t=new T.Data3DTexture(D,N,N,N);
    t.format=T.RGBAFormat;t.type=T.HalfFloatType;t.minFilter=t.magFilter=T.LinearFilter;
    t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.generateMipmaps=false;t.unpackAlignment=1;t.needsUpdate=true;
    return t;
  }
  const noise={value:null};
  // Whoever writes rkVol into a shader gets the block, whatever file the material was made in.
  const before=T.Material.prototype.onBeforeCompile;
  T.Material.prototype.onBeforeCompile=function(shader,renderer){
    if(shader.fragmentShader&&shader.fragmentShader.includes('sampler3D rkVol')){noise.value=noise.value||block();shader.uniforms.rkVol=noise}
    return before.call(this,shader,renderer);
  };
  const look=`
    #ifndef RK_VOL
    #define RK_VOL
    uniform highp sampler3D rkVol;
    vec4 rkFine(vec3 q){return textureLod(rkVol,q*.0416666667+.0052083333,0.);}
    #endif
  `;
  const glsl=look+`
    float rkHash(vec3 q){q=fract(q*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.x+q.y)*q.z);}
    vec4 rkNoise(vec3 q){
      vec3 i=floor(q),f=fract(q);
      vec3 u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.);
      float a=rkHash(i),b=rkHash(i+vec3(1,0,0)),c=rkHash(i+vec3(0,1,0)),d=rkHash(i+vec3(1,1,0)),
        e=rkHash(i+vec3(0,0,1)),g=rkHash(i+vec3(1,0,1)),h=rkHash(i+vec3(0,1,1)),k=rkHash(i+vec3(1,1,1));
      float k1=b-a,k2=c-a,k3=e-a,k4=a-b-c+d,k5=a-c-e+h,k6=a-b-e+g,k7=-a+b+c-d+e-g-h+k;
      return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,
        du*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y));
    }
    // The sky a point loses to what hangs over it: nine looks at the height picture, each weighed by its own height and
    // only then mixed. One blurred height passes through every value between the ground and a crown, and drew a dark ring
    // under the edge of every tree.
    float rkRoof(sampler2D map,vec2 at,float reach,float y,float from,float to,float fade){
      float sum=0.;
      #ifdef PILE
      const int A=4;
      #else
      const int A=9;
      #endif
      for(int i=0;i<A;i++){
        float a=2.39996*float(i),h=textureLod(map,at+vec2(cos(a),sin(a))*sqrt(float(i)/float(A))*reach,.6).g*7.08333-.7-y;
        sum+=smoothstep(from,to,h)*exp(-max(h,0.)*fade);
      }
      return sum/float(A);
    }
    // Every octave is turned against the last, so the grid behind the noise never lines up.
    const mat3 rkA=mat3(.36,.48,-.80,-.80,.60,0.,.48,.64,.60),rkB=mat3(0.,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
    // Lichen grows outward from a spore, so it comes as small round crusts with a paler rim, never as a cloud.
    // Eight cells around the point, one rosette each, many of them empty. Returns how much crust, and its rim.
    vec2 rkRosette(vec3 q,float size,float ragged,float chance,float fp){
      vec3 p=q/size-.5,base=floor(p);
      vec2 best=vec2(0.);
      for(int j=0;j<8;j++){
        vec3 c=base+vec3(float(j&1),float((j>>1)&1),float((j>>2)&1));
        float r=rkHash(c+41.7);
        if(r>chance)continue;
        vec3 at=c+.5+.52*(vec3(rkHash(c+3.1),rkHash(c+17.3),rkHash(c+29.9))-.5);
        // A poor spot makes a smaller crust. Switching it off half way across would cut it into a star.
        float R=(.16+.34*fract(r*91.7))*smoothstep(0.,.22,chance-r),d=length(p+.5-at)+ragged*.13;
        float e=fp/size*1.2+.018;
        float body=(1.-smoothstep(R-e,R+e,d))*step(.03,R);
        best=max(best,vec2(body,body*smoothstep(R*.55,R*.95,d)));
      }
      return best;
    }
    // Granite is crystals grown until they met: every point belongs to the nearest seed, so the borders are straight, sharp
    // and closed. (A cut through noise has round, frayed edges at every size, and that is the print on an army jacket.)
    // Returns which mineral it is, how far the border is, and a tone of its own.
    vec3 rkCrystal(vec3 q){
      vec3 b=floor(q-.5);float d1=9.,d2=9.;vec3 own=vec3(0.);
      for(int j=0;j<8;j++){
        vec3 c=b+vec3(float(j&1),float((j>>1)&1),float((j>>2)&1));
        vec3 h=fract(c*vec3(.1031,.1030,.0973));h+=dot(h,h.yxz+33.33);h=fract((h.xxy+h.yxx)*h.zyx);
        vec3 v=q-c-.5-.78*(h-.5);
        float d=dot(v,v)*(.62+.76*h.z);
        if(d<d1){d2=d1;d1=d;own=h;}else d2=min(d2,d);
      }
      return vec3(own.x,sqrt(d2)-sqrt(d1),own.y);
    }
    // the light a crystal gives back: black mica, grey glassy quartz, pale feldspar
    float rkMineral(vec3 c){return c.x<.17?.30+.25*c.z:c.x<.52?.80+.12*c.z:1.08+.24*c.z;}
    // The same two ideas for flat paving, where the eye glides over square metres of stone. Crystals or sand that keep one
    // to two pixels in size however far away the slab lies, so it is as crisp at the far end as at your feet.
    float rkLadder(float fp,float most,out float part){float s=log2(clamp(.85/fp,16.,most)),r=floor(s);part=smoothstep(.15,.85,s-r);return exp2(r);}
    float rkGrit(vec3 at,float fp,float most){
      float w,n=rkLadder(fp,most,w);
      float a=rkMineral(rkCrystal(rkB*at*n+7.));
      return w>.01?mix(a,rkMineral(rkCrystal(rkA*at*n*2.+3.)),w):a;
    }
    float rkSand(vec3 at,float fp,float most){
      float w,n=rkLadder(fp,most,w);
      float a=rkFine(rkB*at*n+7.).x-.5,b=rkFine(rkA*at*n*2.+3.).x-.5;
      return mix(a,b,w)/sqrt((1.-w)*(1.-w)+w*w);
    }
    // dark and light are the two ends of the stone's own colour, linear. at.y is the height over the garden's ground.
    // The body of a granite boulder is one quiet grey. What gives it away as stone is laid over that: creases
    // with a sharp bottom, a dark film with a ragged edge where the rain runs down, crystals of two sizes, a
    // damp foot.
    vec3 rockSkin(vec3 at,inout vec3 N,float id,vec3 dark,vec3 light,float lichenAmt){
      float fp=length(fwidth(at));
      mat3 M=mat3(1.);
      vec3 q=at,g=vec3(0.),flat_=N;
      float tone=0.,amp=.40,freq=1.15,slope=.085,grit=.5,first=.5,second=.5,ragged=0.,crease=0.,hollow=0.;
      for(int i=0;i<8;i++){
        float w=1.-smoothstep(.20,.52,fp*freq);
        if(w<=0.)break;
        vec4 n=i<2?rkNoise(q*freq+float(i)*7.31):rkFine(q*freq+float(i)*7.31);
        float s=n.x-.5;
        vec3 fall=n.yzw*M;
        if(i>0&&i<6){
          // height = |s|: it falls to a sharp line and climbs again. The line is as wide as a pixel, never thinner.
          float soft=.018+fp*freq*.9,turn=s/sqrt(s*s+soft*soft);
          g+=slope*w*(.72*turn+.42)*fall;
          crease=max(crease,w*(1.-smoothstep(0.,.045+soft,abs(s)))*(i<3?.50:.34));
        }else g+=slope*w*fall;
        tone+=amp*w*s;
        if(i==0)first=n.x;
        if(i==1)second=n.x;
        if(i>1&&i<6)ragged+=w*s*(i==2?.26:i==3?.34:i==4?.40:.44);
        if(i==5)grit=mix(.5,n.x,w);
        if(i>4)hollow+=w*max(-s,0.)*.8;
        q=rkA*q;M=rkA*M;
        amp*=.80;freq*=2.13;slope*=i<4?1.24:1.04;
      }
      // Beds laid down flat and tipped since. They show as faint parallel lines, broken by the weathering.
      vec3 axis=vec3(.228,.921,.316);
      float bed=dot(at,axis)+.075*(tone+.5*second);
      // (Where the face lies along the beds they have no edge to show: drawn there, they were rings, a thumbprint on the crown.)
      float cross_=smoothstep(.02,.26,1.-abs(dot(flat_,axis)));
      float lw=1.-smoothstep(.006,.024,fp),beds=lw*cross_*smoothstep(.34,.66,second);
      vec4 lay=rkFine(vec3(at.x*1.3,bed*21.,at.z*1.3)+5.);
      // Two thicknesses of layer: the finer one is what still reads as stone from across a garden.
      float fine_=cross_*(1.-smoothstep(.0085,.0240,fp));
      vec4 leafy=fine_>0.?rkFine(vec3(at.x*4.3,bed*67.,at.z*4.3)+vec3(9.,2.,27.)):vec4(.5,0.,0.,0.);
      float streaks=.30*(lay.x-.5)*beds+fine_*(.42*(leafy.x-.5)+.34*(smoothstep(.56,.72,leafy.x)-.18))*(.35+.65*smoothstep(.30,.60,.5*lay.x+.5*first));
      g+=axis*(lay.z*.040*beds+leafy.z*.030*fine_-dot(g,axis)*.12);
      // A hairline follows the middle value of a slow field. Dividing by the
      // slope gives its distance in metres, so a crack keeps one real width.
      vec3 run=vec3(1.05,2.3,1.25);
      float where=smoothstep(.46,.62,first);
      vec4 c=where>0.?rkNoise(at*run+.05*tone+17.):vec4(1.,0.,0.,0.);
      float off=abs(c.x-.5)/(length(c.yzw*run)+.30)+.0016*ragged;
      // (it opens and closes along its way: one even line around a boulder is the seam of a ball)
      float alive=smoothstep(.36,.62,second+.7*ragged);
      float line=(1.-smoothstep(.0004+.0012*alive,.0022+.0016*alive+fp*1.1,off))*where*alive*min(1.,.0042/(fp+.0016))*smoothstep(.12,.45,length(c.yzw*run));
      float shoulder=(1.-smoothstep(.0,.022,off))*where*alive;
      // (where the field barely changes it has no direction, and the edge of the crack fanned out into a star)
      shoulder*=smoothstep(.12,.55,length(c.yzw*run));
      g+=sign(c.x-.5)*normalize(c.yzw*run+1e-4)*shoulder*-.17;
      g-=N*dot(g,N);
      N=normalize(N-g);
      float near=1.-smoothstep(.0016,.0085,fp),up=smoothstep(-.25,.60,flat_.y);
      // (from across a drive the crystals are gone, and the weathering a hand wide has to carry the stone alone)
      float away=smoothstep(.0065,.0125,fp);
      vec3 col=mix(dark,light,clamp(.56+(mix(.34,.62,1.-smoothstep(.004,.020,fp))+.62*away)*tone+streaks,0.,1.25));
      // Rust stain from the iron in it, very thin, following the beds.
      col*=mix(vec3(1.),vec3(1.09,.99,.88),smoothstep(.50,.78,lay.x*.5+second*.5)*.8);
      // The film: algae and dirt where the water lingers. Drawn out along the fall of the rain, with a torn edge.
      vec4 wash=rkFine(vec3(at.x*2.9,at.y*.85,at.z*2.9)+vec3(31.,7.,13.)+id*9.);
      float edge=wash.x+ragged*.62;
      float film=(.45*smoothstep(.44,.66,edge)+.55*smoothstep(.53,.60+fp*5.,edge))*(1.-.45*up);
      float bloom=smoothstep(.50,.74,1.-edge)*up;
      col=mix(col,col*vec3(.50,.505,.50),film*(mix(.56,.70,near)+.16*away));
      col=mix(col,vec3(dot(light,vec3(.333)))*vec3(1.02,1.05,.97)*(.92+.4*(grit-.5)),bloom*(.34+.26*away));
      // Feldspar, quartz and mica. Two sizes of crystal, each gone before it is finer than a pixel.
      // The soft minerals weather out and leave hollows where the dirt stays, and the hard ones stand proud, so the grain is
      // in the relief as well as in the colour. Four sizes added up before the cut, so no two patches share a size or have a
      // smooth outline. (One size alone made a potato first, then a cheese.)
      float m0=1.-smoothstep(.020,.060,fp);
      if(m0>0.){
        vec3 k=rkB*at*31.+11.,relief=vec3(0.);mat3 K=rkB;
        float rough=0.,am=.20,fk=31.,last=.5;
        for(int i=0;i<5;i++){
          float w=1.-smoothstep(.42,.98,fp*fk);
          if(w<=0.)break;
          vec4 n=rkFine(k);
          rough+=am*w*(n.x-.5);relief+=w*(n.yzw*K)*(i==0?.09:.19);last=mix(.5,n.x,w);
          k=rkA*k*2.17+3.7;K=rkA*K;fk*=2.17;am*=1.16;
        }
        float worn=.62+.55*smoothstep(.30,.72,.6*second+.4*wash.x);
        // From a few metres off the finest crystals are averaged away, and what is left would fade to putty. The sizes that
        // still show carry the full contrast instead, the way a stone keeps its speckle until it is a dot.
        float lost=smoothstep(.0014,.0062,fp);
        float cut=rough*mix(1.15,1.55,lost)+.20*(wash.x-.5);
        float pits=.55*smoothstep(-.10,.28,cut)+.45*smoothstep(.03,.24,cut),proud=smoothstep(.0,.24,-cut-.02);
        col*=1.+m0*(.11-.36*pits*min(1.,worn));
        col*=1.+.34*(last-.5)*m0;
        col+=light*m0*.13*proud;
        relief-=N*dot(relief,N);
        N=normalize(N+relief*m0*(.55+.55*worn));
        // The crystals. Up close they have their real size, three to five millimetres. From further off a crystal is smaller
        // than a pixel, so the picture takes a few of them together: one step of a ladder of sizes fades into the next as you
        // walk, and the stone stays as crisp as the fern in front of it.
        float step_=log2(clamp(1./fp,24.,230.)),rung=floor(step_),part_=smoothstep(.15,.85,step_-rung),size_=exp2(rung);
        vec3 ca=part_<.99?rkCrystal(rkB*at*size_+7.):vec3(0.),cb=part_>.01?rkCrystal(rkA*at*size_*2.+3.):ca;
        float grain=mix(rkMineral(ca),rkMineral(cb),part_);
        // a border is a hairline of dirt, there only while it is wider than a pixel
        float seam=mix(1.-smoothstep(.0,.16,ca.y),1.-smoothstep(.0,.16,cb.y),part_)*(1.-smoothstep(.0012,.0034,fp));
        float hold=(1.-.36*smoothstep(.004,.015,fp))*m0*(1.-.35*film);
        col*=mix(1.,grain,hold)*(1.-.26*seam);
        col=mix(col,col*mix(vec3(.95,.99,1.05),vec3(1.05,1.,.93),ca.z),hold*.8);
      }
      col*=(1.-.36*crease*mix(.7,1.,near))*(1.-.72*line)*(1.-.10*shoulder)*(1.-.55*hollow);
      col*=(.78+.28*smoothstep(-.45,.75,N.y))*(.88+.24*id);
      float grow=smoothstep(.40,.58,second*.55+first*.45)*up;
      if(lichenAmt>0.&&fp<.0135&&grow>.03){
        float r=grit-.5;
        vec2 big=rkRosette(at,.085,r*.7,.50*grow,fp),small=rkRosette(at+9.7,.034,r*.7,.50*grow,fp);
        float cover=max(big.x,small.x*.85),rim=max(big.y,small.y);
        vec3 crust=mix(vec3(.268,.280,.226),vec3(.318,.262,.142),step(.80,rkHash(floor(at*3.1))));
        col=mix(col,crust*(.55+.62*grit+.26*rim),cover*.55*lichenAmt*(1.-smoothstep(.0075,.0135,fp)));
      }
      // The foot: soil and wet climb a hand's width up the stone, moss starts in the creases, and by the pond the last
      // few centimetres over the water stay nearly black.
      float climb=at.y-.10*(second-.5)-.16*ragged;
      float foot=1.-smoothstep(.0,.15,climb),wet=1.-smoothstep(-.105,-.045,climb);
      col*=mix(vec3(1.),vec3(.50,.47,.42),foot*.80);
      col=mix(col,vec3(.034,.050,.014)*(.6+.9*grit),foot*smoothstep(.12,.55,crease+.55*(wash.x-.35))*.55*lichenAmt);
      col*=1.-.55*wet;
      return max(col,vec3(0.));
    }
    // A leaf. One face takes the sun and shines a little, the other glows with what comes through it, which has lost its
    // blue and some of its red. under is how many metres of crown hang over this leaf: the sky fades with it, so a tree
    // gets an inside. (A constant third of the sun stood here for every leaf, whichever way it faced, and a crown was
    // one flat green.) sky and sun are the colours of the two lights, linear.
    vec3 leafSkin(vec3 base,vec3 N,vec3 V,vec3 L,vec3 at,float vis,float under,float id,vec3 sky,vec3 sun){
      // no two leaves are the same green, and neither are two boughs
      float own=fract(id*37.7+.13),bough=rkFine(at*1.7+4.).x;
      vec3 b=base*mix(vec3(.66,.80,.98),vec3(1.30,1.10,.66),clamp(.50*own+.95*(bough-.22),0.,1.));
      float s=dot(N,L),open=mix(.30,1.,exp(-1.35*under)),most=max(b.r,max(b.g,b.b));
      vec3 hue=b/max(most,1e-4),thru=most*hue*sqrt(hue)*vec3(1.55,1.35,.70);
      float glow=.85*max(-s,0.)+.50*pow(max(dot(L,-V),0.),5.);
      float wax=pow(max(dot(N,normalize(V+L)),0.),34.),rim=pow(1.-max(dot(N,V),0.),4.);
      // The shadow of one leaf on another is never black: a leaf lets a fifth of the sun through, and that is green.
      vec3 dim=mix(hue*sqrt(hue)*vec3(.19,.21,.06),vec3(1.),vis);
      vec3 c=b*(sky*open*(.80+.30*N.y)+1.18*sun*dim*max(s,0.))+thru*sun*dim*glow;
      // Thicker and thinner patches between the veins.
      c*=.88+.24*rkFine(at*31.+id*7.).x;
      c+=(.050*wax*vis)*sun+(.075*rim*open)*sky;
      // deep in the crown the only light left has already been through other leaves
      return c+b*b*vec3(1.6,2.2,.9)*sun*(1.-open)*(.25+.75*vis);
    }
    // Bark. The fibres run along the limb and gather where it narrows, so the pattern is laid out on a cylinder of
    // one fixed girth: along in metres, turn once around. Shallow furrows, a fine grain, pale lichen, moss at the foot.
    float rkGirth=0.;      // a limb whose thickness is known sets it here, in metres. Zero: read it off the picture.
    vec3 barkSkin(vec3 at,float along,float turn,inout vec3 N,float id,vec3 dark,vec3 light){
      float a=6.28318*turn,fp=length(fwidth(at));
      float ws=1.-smoothstep(.005,.014,fp),wf=1.-smoothstep(.0014,.0042,fp);
      // How thick the limb is here, read off the picture itself: how far a point moves for how much it turns. The ridges are
      // drawn on a stem of that girth, blended between two sizes as the limb tapers, so a trunk gets more of them, not
      // wider ones. (They were laid out for a stem of 5 cm at first. On the big maples they stretched into rubber.)
      vec2 cs=vec2(cos(a),sin(a));
      float spin=length(vec4(dFdx(cs),dFdy(cs))),slide=length(vec2(dFdx(along),dFdy(along)));
      float across=sqrt(max(dot(dFdx(at),dFdx(at))+dot(dFdy(at),dFdy(at))-slide*slide,1e-12));
      float girth=rkGirth>0.?rkGirth:clamp(across/max(spin,1e-6),.02,.5),lev=clamp(log2(girth/.052),0.,3.),l0=floor(min(lev,2.999)),lt=smoothstep(.2,.8,lev-l0);
      vec4 plate=vec4(0.),run=vec4(0.),fibre=vec4(0.);float open=0.,furrow=0.,small=0.;
      for(int i=0;i<2;i++){
        float w=i==0?1.-lt:lt;if(w<.01)continue;
        float s=.052*exp2(l0+float(i));
        vec3 q=vec3(cs.x*s,along,cs.y*s)+id*.37;
        vec4 pl=rkFine(q*vec3(19.,6.5,19.)),rn=rkNoise(q*vec3(58.,4.6,58.)+.05*pl.y+7.);      // (computed: read from the block, a line this thin came out dashed)
        vec4 fb=wf>0.?rkFine(q*vec3(215.,19.,215.)+3.):vec4(.5,0.,0.,0.);
        float op=smoothstep(.34,.62,pl.x);
        plate+=pl*w;run+=rn*w;fibre+=fb*w;open+=op*w;
        furrow+=(1.-smoothstep(.0,.13+fp*6.,abs(rn.x-.5)))*mix(op,.45+.55*op,smoothstep(.07,.16,girth))*w;
        // finer cracks between the ridges of an old trunk
        small+=(1.-smoothstep(.0,.10+fp*14.,abs(rkFine(q*vec3(104.,11.,104.)+13.).x-.5)))*w;
      }
      // a shoot thinner than a finger has a smooth skin
      furrow*=ws*mix(.22,1.,smoothstep(.006,.022,across/max(spin,1e-6)));small*=ws*smoothstep(.05,.13,girth)*(1.-smoothstep(.004,.010,fp));
      float height=(-.0017*(1.+1.4*smoothstep(.07,.2,girth))*furrow-.0011*small+.0006*(fibre.x-.5)*wf+.0014*(plate.x-.5)*ws);
      vec3 dx=dFdx(at),dy=dFdy(at),r1=cross(dy,N),r2=cross(N,dx);
      float det=dot(dx,r1);
      vec3 bent=abs(det)*N-sign(det)*(dFdx(height)*r1+dFdy(height)*r2);
      N=normalize(mix(N,bent/max(length(bent),1e-9),.85*ws*(1.-.80*smoothstep(.0006,.0022,fp))));      // (measured in pairs of pixels: from a few metres a furrow became a row of teeth)
      vec3 col=mix(dark,light,clamp(.12+.62*plate.x+.30*(run.x-.5)*ws,0.,1.));
      col*=(1.-.62*furrow)*(1.-.30*small)*(1.+.55*(fibre.x-.5)*wf);
      vec4 spot=rkFine(at*7.3),crumb=rkFine(at*61.);
      // Pale crusts on the weather side: small rosettes, a hand's width at most.
      if(fp<.02){
        float r=(crumb.x-.5)+.5*(fibre.x-.5);
        // (they grow on the ridges, never across a furrow, and close up into a grey bloom from a few metres away)
        float hold=(1.-.9*furrow)*(1.-.7*small)*smoothstep(.30,.62,crumb.x+.4*(plate.x-.5));
        vec2 crust=max(rkRosette(at,.050,1.6*r,.30*smoothstep(.52,.70,spot.x),fp),rkRosette(at+5.3,.024,1.5*r,.40*smoothstep(.46,.66,spot.x),fp));
        col=mix(col,vec3(.176,.172,.128)*(.55+.6*crumb.x+.35*crust.y),crust.x*.55*hold*(1.-smoothstep(.0035,.011,fp)));
        col=mix(col,vec3(.170,.170,.135),.16*smoothstep(.48,.72,spot.x)*(1.-furrow));
      }
      float damp=(1.-smoothstep(.05,.55,at.y+.35*(spot.x-.5)))*smoothstep(-.2,.6,N.y+.6*(plate.x-.3));
      col=mix(col,vec3(.040,.062,.016)*(.6+.8*fibre.x),damp*.65);
      return col;
    }
    // An old black pine: thick plates the size of a palm, each a stack of thin flakes, with deep cracks between them that
    // run up the trunk. Plates, flakes and their tones are the same crystals as the granite, drawn tall instead of round.
    vec3 pineBark(vec3 at,inout vec3 N,float id,vec3 dark,vec3 light){
      float fp=length(fwidth(at)),ws=1.-smoothstep(.006,.018,fp),wf=1.-smoothstep(.0016,.0048,fp);
      vec4 bend=rkFine(at*3.1+id*5.),rag=rkFine(at*27.+id);
      vec4 shift=rkFine(at*9.3+id*2.);
      vec3 q=(at+.030*bend.yzw+.016*shift.yzw+.0055*rag.yzw)*vec3(21.,6.1,21.)+id*3.7;
      vec3 big=rkCrystal(q);
      vec3 flake=rkCrystal((q+big.zxy*4.+.5*shift.yzw)*vec3(1.9,2.7,1.9));
      vec4 fib=rkFine(at*vec3(190.,34.,190.));
      // Some cracks gape, some have closed. The flakes overlap like slates, so each one shades the next.
      float gape=mix(.05,.26,smoothstep(.30,.72,shift.x)),crack=(1.-smoothstep(.0,gape+fp*3.,big.y))*mix(.45,1.,smoothstep(.25,.6,shift.x)),step_=1.-smoothstep(.0,.11+fp*9.,flake.y);
      float height=.0070*smoothstep(.0,.30,big.y)+.0042*flake.x*(1.-crack)-.0012*step_+.0009*(rag.x-.5)+.0006*(fib.x-.5)*wf;
      vec3 dx=dFdx(at),dy=dFdy(at),r1=cross(dy,N),r2=cross(N,dx);
      float det=dot(dx,r1);
      vec3 bent=abs(det)*N-sign(det)*(dFdx(height)*r1+dFdy(height)*r2);
      // The slope is measured between neighbouring pixels in pairs. Leaned on from ten metres away it draws little squares.
      N=normalize(mix(N,bent/max(length(bent),1e-9),.9*ws*(1.-.62*smoothstep(.0012,.0045,fp))));
      vec3 col=mix(dark,light,clamp(.10+.26*big.z+.52*flake.z+.30*(rag.x-.5)+.16*(bend.x-.5),0.,1.));
      col=mix(col,col*vec3(1.16,.92,.76),smoothstep(.55,.9,flake.x));
      col*=(1.-.80*crack*mix(.6,1.,ws))*(1.-.50*step_*ws)*(1.+.70*(fib.x-.5)*wf);
      vec2 crust=rkRosette(at,.034,1.5*(rag.x-.5),.34*smoothstep(.50,.70,bend.x),fp);
      col=mix(col,vec3(.200,.208,.168)*(.6+.6*rag.x+.3*crust.y),crust.x*.5*(1.-crack)*(1.-smoothstep(.004,.012,fp)));
      float damp=(1.-smoothstep(.03,.34,at.y+.30*(bend.x-.5)))*smoothstep(-.3,.6,N.y+.6*(rag.x-.3));
      return mix(col,vec3(.040,.062,.016)*(.25+1.1*rag.x+.5*fib.x),damp*.42*smoothstep(.30,.62,rag.x+.4*crack));
    }
    // Cut and honed stone. A vein is the middle value of a folded slow field, and dividing by the slope gives its
    // distance in metres, so every vein keeps a drawn width instead of smearing. Three sizes: a few bold ones that
    // swell and pinch, a net between them, and hairlines. sheen comes back as how smooth the face is there.
    vec3 cutStone(vec3 q,vec3 dark,vec3 light,vec3 vein,float amount,out float sheen){
      float fp=length(fwidth(q));
      vec4 drift=rkNoise(q*.62+3.),fold=rkNoise(rkA*q*1.7+9.);
      vec3 w=q+.34*(vec3(drift.x,fold.x,rkNoise(q*.9+21.).x)-.5)+.028*(rkNoise(rkB*q*11.).xyz-vec3(.5,0.,0.))*vec3(1.,.12,.12);
      vec4 s=rkNoise(rkA*q*17.),t=rkNoise(rkB*q*71.);
      float fine=1.-smoothstep(.004,.013,fp),mica=1.-smoothstep(.0012,.0040,fp);
      vec3 k1=vec3(.95,2.35,1.),k2=vec3(3.1,5.7,3.3),k3=vec3(8.7,13.,9.1);
      vec4 a=rkNoise(w*k1+5.),b=rkNoise(rkA*w*k2+1.),c=rkNoise(rkB*w*k3+13.);
      float swell=.5+1.1*max(0.,rkNoise(q*2.6+31.).x-.28);
      float d1=abs(a.x-.5)/(length(a.yzw*k1)+.22),d2=abs(b.x-.5)/(length(b.yzw)*4.+.9),d3=abs(c.x-.5)/(length(c.yzw)*10.+2.);
      float w1=.0042*swell*swell,w2=.0014*swell,w3=.0006;
      float v1=(1.-smoothstep(w1*.4,w1+.0016+fp*.8,d1))*min(1.,2.*w1/fp)*smoothstep(.40,.58,drift.x);
      float v2=(1.-smoothstep(w2*.3,w2+.0008+fp*.8,d2))*min(1.,2.4*w2/fp)*smoothstep(.44,.66,fold.x);
      float v3=(1.-smoothstep(0.,w3+.0005+fp*.7,d3))*min(1.,2.4*w3/fp)*fine*smoothstep(.40,.62,s.x*.4+fold.x*.6);
      float veil=(1.-smoothstep(0.,.055,d1))*smoothstep(.42,.60,drift.x);
      float body=clamp(.50*fold.x+.44*drift.x+.06*s.x+.18*(t.x-.5)*fine,0.,1.);
      vec3 col=mix(dark,light,smoothstep(.22,.82,body)+.16*veil);
      col*=1.+.10*(s.x-.5)+.26*(t.x-.5)*fine;
      col+=light*.5*smoothstep(.80,.95,rkNoise(q*310.).x)*mica;
      float v=clamp(.92*v1+.50*v2+.30*v3,0.,1.)*amount;
      col=mix(col,vein*(.80+.36*s.x),v);
      sheen=clamp(.62+.5*(s.x-.5)-.35*v,0.,1.);
      return col;
    }
  `;
  host.SerraRock={glsl,look};
})(globalThis);
