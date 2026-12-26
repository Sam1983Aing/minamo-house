// Casa Serra | the finish of made things. Cloth by the thread, clay from the wheel, metal and polished wood that
// give back the actual windows of their room, a shade edge without steps, and the trees outside the glass.
// GLSL only. The host shader brings sat, S, sq and the noise of SerraGrain.
(function(host){
  'use strict';
  host.SerraGrain=`
    // A flat-sawn board. The rings are cylinders round a pith that wanders under the face, so cutting them
    // gives cathedrals down the middle and straight grain at the sides without drawing either.
    float tmHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float tmNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(tmHash(i),tmHash(i+vec2(1.,0.)),f.x),mix(tmHash(i+vec2(0.,1.)),tmHash(i+vec2(1.)),f.x),f.y);}
    vec2 boardGrain(vec2 q,float seed){
      float px=max(length(vec2(dFdx(q.y),dFdy(q.y))),1e-5);
      float slow=tmNoise(q*vec2(.9,1.7)+3.)-.5,drift=tmNoise(q*vec2(1.6,11.))-.5;
      float across=.115*sin(q.y*12.6+1.1*slow)+.007*drift;
      float deep=.030+.030*sin(q.x*1.27+seed*5.)+.026*(tmNoise(vec2(q.x*1.9,seed*3.))-.5)+.0035*tmNoise(q*vec2(9.,26.));
      float ring=length(vec2(across,deep))*176.+.25*tmNoise(q*vec2(4.,70.));
      float w=fwidth(ring),t=fract(ring),seen=1.-smoothstep(.22,.62,w);
      // Pale spring wood darkens slowly to the summer line, then stops short.
      float line=smoothstep(.30,.95,t)*(1.-smoothstep(.95-.5*min(w,1.),1.,t));
      float year=tmHash(vec2(floor(ring),floor(seed*7.)+3.))-.5;
      float streak=tmNoise(q*vec2(5.5,330.))-.5,hair=tmNoise(q*vec2(17.,760.))-.5;
      float sSeen=1.-smoothstep(.0009,.0026,px),hSeen=1.-smoothstep(.0004,.0011,px);
      // Open pores: short scratches that follow the grain, crowded in the spring wood.
      float pore=smoothstep(.70,.86,tmNoise(q*vec2(58.,640.)+vec2(0.,7.)))*(1.-.6*smoothstep(.2,.6,t))*hSeen;
      // An arm's length away a ring is a centimetre wide on the screen, and one smooth ramp across it reads as a ridge in
      // corrugated board. Up close the ring pales, and what it is made of comes out: finer lines inside it, and the fibres.
      float close_=1.-smoothstep(.0007,.0024,px),in3=ring*3.+.55*tmNoise(q*vec2(6.,120.)+9.),s3=fract(in3);
      float inner=(smoothstep(.35,.94,s3)*(1.-smoothstep(.94,1.,s3))-.29)*(1.-smoothstep(.22,.62,fwidth(in3)))*(.4+.9*tmHash(vec2(floor(in3),5.)));
      float fibre=tmNoise(q*vec2(26.,1500.)+3.)-.5;
      // A hand's width from the lens: the pores of an arm's length are a finger wide there. Finer ones take over.
      float touch=1.-smoothstep(.00036,.00088,px);
      if(touch>0.){
        float fine=smoothstep(.70,.84,tmNoise(q*vec2(62.,1420.)+vec2(3.,11.)))*(1.-.6*smoothstep(.2,.6,t));
        pore=mix(pore,.55*fine+.10*pore,touch);
        fibre=mix(fibre,.75*(tmNoise(q*vec2(41.,2600.)+5.)-.5)+.35*fibre,touch);
        streak*=1.-.62*touch;hair*=1.-.40*touch;
      }
      float L=-((line-.36)*mix(.29,.075,close_)-year*mix(.085,.13,close_))*seen-.13*inner*close_+mix(.17,.36,close_)*streak*sSeen+mix(.10,.32,close_)*hair*hSeen+.24*fibre*close_-.36*pore;
      return vec2(L,line*seen);
    }
  `;
  // Shared by the living room, short landing and media room.
  // Cloth by the thread. Close up the yarns cross over and under. Further off the crossings melt away and the
  // slubs are left, long uneven streaks both ways, and from across the room only the tone stays.
  const weave=`
    float woven(vec2 q,float pitch,float slub,float seed){
      vec2 u=q/pitch+seed*7.3,fw=fwidth(u);
      vec2 one=1.-smoothstep(.35,.95,fw),four=1.-smoothstep(1.3,3.6,fw);
      // Spun yarn varies a little along its length. Much more than this and any cloth turns into sacking.
      float s=.40*((tmNoise(vec2(u.x,u.y*.034)+seed)-.5)*one.x+(tmNoise(vec2(u.x*.034,u.y)+seed+9.)-.5)*one.y);
      s+=.10*((tmNoise(vec2(u.x*.31,u.y*.009)+31.)-.5)*four.x+(tmNoise(vec2(u.x*.009,u.y*.31)+47.)-.5)*four.y);
      float near=1.-smoothstep(.20,.55,max(fw.x,fw.y));
      if(near>0.){
        vec2 cell=floor(u),t=fract(u)-.5;
        float over=mod(cell.x+cell.y,2.);
        float side=over>.5?t.x:t.y,run=over>.5?t.y:t.x;
        float yarnTop=(1.-3.1*side*side)*(1.-1.5*run*run);
        float ply=.5+.5*sin((side*2.2+run)*9.);
        s+=near*(1.75*(yarnTop-.66)+.22*(ply-.5));
      }
      return 1.+slub*s;
    }
  `;
  // Linen from across a room. The crossings are gone by then. What is left are the slubs: here and there a yarn runs
  // thick for the length of a hand and catches the light, in both directions. They are sparse. Even bands would be a tartan.
  const linen=`
    float slubs(vec2 q,float seed){
      float px=max(length(dFdx(q)),length(dFdy(q)));
      float a=1.-smoothstep(.0012,.0038,px),b=1.-smoothstep(.0034,.0105,px),s=0.;
      if(a>0.){
        float u=tmNoise(vec2(q.x/.0029+seed*7.,q.y/.105)),v=tmNoise(vec2(q.x/.088,q.y/.0031+seed*5.));
        u*=u;v*=v;
        s+=a*(.30*(u*u+v*v-.36)+.10*(tmNoise(vec2(q.x/.0021,q.y/.019)+seed)+tmNoise(vec2(q.x/.021,q.y/.0023)+seed+7.)-1.));
      }
      if(b>0.)s+=.055*b*(tmNoise(vec2(q.x/.0074+seed*3.,q.y/.23))+tmNoise(vec2(q.x/.21,q.y/.0079+seed*9.))-1.);
      return 1.+s;
    }
  `;
  // Travertine as a block and not as a picture on its faces. A hot spring laid it down in leaves, from half a millimetre
  // to a few centimetres, never quite level, and left the holes the gas went out by. q.x runs along the leaves and q.y
  // across them, in metres. Take both from the same point of the block, and a leaf goes on round the edge.
  const vein=`
    vec3 travertineBlock(vec2 q,float seed,out float open){
      float px=max(length(dFdx(q)),length(dFdy(q)));
      float s=q.x+seed*3.1,h=q.y+seed*.37;
      h+=.030*(tmNoise(vec2(s*1.9,h*3.7+seed))-.5)+.0125*(tmNoise(vec2(s*8.3,h*15.))-.5)+.0058*(tmNoise(vec2(s*27.,h*49.))-.5)+.0027*(tmNoise(vec2(s*83.,h*160.))-.5);
      // Every size of leaf at once, each let go when a pixel can no longer hold it.
      float sum=0.,size=.026,run=.46,amp=.30;
      for(int i=0;i<6;i++){
        float keep=1.-smoothstep(.20,.62,px/size);
        if(keep<=0.)break;
        sum+=amp*keep*(tmNoise(vec2(s/run+float(i)*7.3,h/size+float(i)*3.7))-.5);
        size*=.52;run*=.58;amp*=.96;
      }
      // Lime grew back over the leaves in soft clots, and a honed face shows its crystals as a fine salt.
      float cloud=tmNoise(vec2(s*2.3+11.,h*5.+seed*5.))-.5,clot=tmNoise(vec2(s*31.,h*57.))*.6+tmNoise(vec2(s*83.+5.,h*131.))*.4-.5;
      float salt=(tmNoise(vec2(s*420.,h*520.))-.5)*(1.-smoothstep(.0009,.0026,px));
      float t=clamp(.53+.74*sum+.26*cloud+.46*clot*(1.-smoothstep(.005,.014,px))+.22*salt,0.,1.);
      vec3 c=mix(vec3(.545,.392,.255),vec3(.890,.775,.606),smoothstep(.04,.84,t));
      c=mix(c,vec3(.800,.722,.600),.50*smoothstep(.55,.85,tmNoise(vec2(s*.8+19.,h*12.))));
      // Where one leaf ends and the next begins, a thread of iron.
      float ridge=abs(tmNoise(vec2(s*1.05+3.,h*39.+9.))-.5),thread_=(1.-smoothstep(.004,.034+px*14.,ridge))*(1.-smoothstep(.0012,.0045,px));
      c*=1.-.30*thread_*smoothstep(.40,.75,tmNoise(vec2(s*1.9,h*17.+31.)))*vec3(.60,.95,1.25);
      // The holes: long and ragged, strung along some leaves and absent from others.
      float crowd=smoothstep(.40,.80,tmNoise(vec2(s*.83+5.,h*27.+51.)))*(.45+.55*smoothstep(.30,.70,tmNoise(vec2(s*3.7,h*9.+77.))));
      float g1=1.-smoothstep(.0013,.0040,px),g2=1.-smoothstep(.0006,.0019,px),dark=0.;open=0.;
      if(g1>0.){
        vec2 e=vec2(s*63.,h*248.);
        float rag=.30*(tmNoise(e*vec2(2.9,2.1)+3.)-.5);
        float v=tmNoise(e)+rag,up=tmNoise(e+vec2(0.,.42))+rag,limit=.990-.29*crowd,soft=.030+px*22.;
        float hole=smoothstep(limit-soft,limit+soft,v)*g1;
        // Light comes from above: the roof of a hole is in the dark, its floor and the lip under it catch some.
        float roof=clamp(.5+2.6*(v-up),0.,1.);
        dark+=hole*mix(.34,.84,roof);
        c*=1.+.75*hole*(1.-hole)*(1.-roof);
        c*=1.+.12*g1*smoothstep(limit-.17,limit-.05,v)*(1.-hole);
        open=hole;
      }
      if(g2>0.){
        vec2 e=vec2(s*147.,h*640.)+19.;
        float v=tmNoise(e)+.24*(tmNoise(e*2.7)-.5),limit=.965-.24*crowd;
        float hole=smoothstep(limit-.05,limit+.05,v)*g2*(1.-open);
        dark+=.52*hole;open=max(open,hole);
        c*=1.+.10*g2*(tmNoise(vec2(s*900.,h*1100.))-.5);
      }
      c*=1.-.09*crowd*(1.-g1);
      return c*(1.-min(dark,.86)*vec3(.88,.97,1.04));
    }
  `;
  const worked=`
      // Marks left by the hand and the wheel, bent into the normal so that the light finds them.
      vec3 worked(vec3 N,float k,float id){
        if(k==10.){
          float a=p.y*690.+2.1*sin(p.y*173.+id)+1.6*tmNoise(vec2(p.y*60.,id*7.));
          float seen=1.-smoothstep(.5,1.9,fwidth(a));
          N.y+=.055*sin(a)*seen*(1.-abs(N.y));
          vec2 g=vec2(tmNoise(p.xy*31.+id),tmNoise(p.zy*27.+id+5.))-.5;
          N+=.045*vec3(g.x,g.y*.6,g.y);
        }else if(k==17.||k==22.){
          vec2 u=(abs(N.y)>.56?p.xz:abs(N.x)>abs(N.z)?p.zy:p.xy);
          float seen=1.-smoothstep(.0004,.0014,length(fwidth(u)));
          N+=seen*.10*vec3(tmNoise(u*1500.)-.5,tmNoise(u*1500.+17.)-.5,tmNoise(u*1500.+41.)-.5)
            +.05*vec3(tmNoise(u*37.)-.5,tmNoise(u*37.+17.)-.5,tmNoise(u*37.+41.)-.5);
        }
        return normalize(N);
      }
      // Wood ash settles on the shoulder, melts and runs a little way down.
      vec3 glaze(vec2 uv,vec3 N,float id,float cloud,out float rough){
        float ash=S((N.y-.18+.55*(tmNoise(vec2(uv.x*19.,p.y*7.)+id)-.5)+.35*(cloud-.5))*2.3);
        rough=.20+.16*tmNoise(uv*26.)-.06*ash;
        return mix(vec3(.034,.025,.021),vec3(.079,.058,.036),.72*ash)*(.72+.30*cloud+.34*tmNoise(uv*vec2(180.,240.)));
      }
      // How much of a point's sky is taken by what hangs over it, less the higher it hangs. Each look is weighed by its
      // own height before they are mixed. (Weighing one blurred height drew a dark ring under anything that hung high:
      // between the floor and a branch the blur passes through every height, also the ones that shade the most.)
      float roofOver(sampler2D map,vec2 at,vec2 metre,float reach,float y,float start,float hard,float fade){
        float sum=0.;
        for(int i=0;i<9;i++){
          float a=2.39996*float(i),h=textureLod(map,at+vec2(cos(a),sin(a))*sqrt(float(i)/9.)*reach*metre,0.).g*4.-y;
          sum+=S((h-start)*hard)*exp(-max(h,0.)*fade);
        }
        return sum/9.;
      }
      // How much of the light is stopped above a point. Nine looks at the height map, each compared before they
      // are mixed, so that the edge of a shadow is a curve and not a staircase.
      float shadeOver(sampler2D map,vec2 at,float y,float hard){
        vec2 n=vec2(textureSize(map,0)),g=at*n-.5,i=floor(g+.5),t=g-i;
        vec3 wx=vec3(.5*sq(.5-t.x),.75-t.x*t.x,.5*sq(.5+t.x)),wy=vec3(.5*sq(.5-t.y),.75-t.y*t.y,.5*sq(.5+t.y));
        float shade=0.;
        for(int b=0;b<3;b++)for(int a=0;a<3;a++)
          shade+=wx[a]*wy[b]*S((textureLod(map,(i+vec2(a,b)-.5)/n,0.).r*4.-y)*hard);
        return shade;
      }
  `;
  // The planting seen through a bedroom window. Leaves are thin: the sun lights their face, or it comes through
  // from behind in a warmer green. Whole boughs fall into the shade of the ones above them, which gives a crown its depth.
  const grove=`
    vec3 grove(vec3 at,inout vec3 N,vec3 V,vec3 L,float k,float id,vec2 blade,vec3 sun,vec3 sky,out vec3 through){
      through=vec3(0.);
      vec2 s=at.xz-L.xz*(at.y/max(.2,L.y));
      float bough=tmNoise(s*2.1+3.)*.55+tmNoise(s*5.3)*.30+tmNoise(s*13.)*.15;
      float vis=smoothstep(.40,.60,bough);
      float inner=.42+.58*smoothstep(.30,.66,tmNoise(at.xz*2.6+at.y*1.7)*.6+tmNoise(at.zy*3.9+7.)*.4);
      if(k==41.||k==28.){
        vec3 M=N;
        vec3 c=k==41.?rockSkin(at,M,id,vec3(.118,.113,.104),vec3(.315,.298,.266),.5)
          :vec3(.30,.275,.235)*(.72+.4*tmNoise(at.xz*7.)+.35*(tmNoise(at.xz*160.)-.5));
        N=M;
        return c*(sky*(.55+.45*N.y)*(.45+.55*smoothstep(0.,.5,at.y))+sun*vis*max(0.,dot(N,L)));
      }
      if(k==42.){
        // Moss. Cushions within cushions, matt all over, a soft bloom where the shoots stand against the light.
        float swell=tmNoise(at.xz*3.1+at.y*2.3),cushion=tmNoise(at.xz*21.+at.y*17.),grain=tmNoise(at.xz*135.+at.y*88.);
        vec3 M=normalize(N+.42*vec3(tmNoise(at.xz*23.+at.y*9.)-.5,0.,tmNoise(at.zx*23.+at.y*9.+7.)-.5));
        vec3 c=mix(vec3(.030,.050,.011),vec3(.118,.152,.031),clamp(id*.40+.60*swell+.34*(cushion-.5),0.,1.));
        c*=.60+.58*cushion+.42*(grain-.5);
        N=M;
        float rim=pow(1.-max(0.,dot(M,V)),3.);
        return c*(sky*(.52+.48*M.y)*(.42+.58*smoothstep(0.,.28,at.y))*1.25*inner+sun*vis*max(0.,.82*dot(M,L)+.18)+sky*rim*.55);
      }
      if(k==51.){
        vec3 M=N;
        vec3 c=vec3(.108,.078,.054)*(.55+.55*tmNoise(vec2(at.x*60.+at.z*50.,at.y*9.))+.35*tmNoise(at.xy*23.));
        return c*(sky*(.6+.4*N.y)*inner+sun*vis*max(0.,dot(M,L)));
      }
      bool acer=k==64.||k==52.;
      float tone=clamp(id*.75+.28*(tmNoise(at.xz*1.9+at.y)-.5),0.,1.);
      vec3 face=k==52.?mix(vec3(.105,.014,.005),vec3(.37,.070,.012),tone):
        acer?mix(vec3(.030,.066,.014),vec3(.105,.165,.026),tone):mix(vec3(.022,.048,.012),vec3(.090,.135,.026),tone);
      vec3 lit=k==52.?vec3(.62,.13,.018):mix(vec3(.17,.31,.030),vec3(.36,.46,.050),tone);
      float along=clamp(acer?blade.x:blade.y,0.,1.);
      face*=acer?.80+.34*along:.35+.85*along;
      float nl=dot(N,L);
      float side=dot(N,V)*nl;                  // positive when we stand on the sunny side of the leaf
      float front=side>0.?abs(nl):0.,back=side>0.?0.:abs(nl);
      vec3 H=normalize(L+V);
      through=lit*sun*back*vis*(.34+.20*along)*inner;
      through+=sun*vis*.035*pow(abs(dot(N,H)),36.)+sky*face*0.;
      return face*(sky*(.62+.38*abs(N.y))*inner*(acer?1.:.35+.65*smoothstep(0.,.35,at.y))+sun*front*vis*1.35);
    }
  `;
  // What a polished thing sees from where it stands. The windows are flat bright panes with their bars, the light
  // strips are lines, the rest is a warm ceiling above a darker floor. A rough skin only gets softer edges.
  function lookout({panes=[],strips=[]}={},day='day',lamp='lamp'){
    const F=v=>v.toFixed(4);
    return `
    vec3 lookout(vec3 at,vec3 r,float rough){
      vec3 c=mix(vec3(.052,.036,.024),vec3(.30,.247,.19),S(r.y*(.9-.35*rough)+.45));
      float t,w,m;vec3 h;
      ${panes.map(({axis,at,u,v,n=1,gain=1,tint=[1,1,1],low=.34})=>{const o=axis==='x'?'z':'x',W=u[1]-u[0];return `
      t=(${F(at)}-at.${axis})/(abs(r.${axis})<.0001?.0001:r.${axis});
      if(t>.004){
        h=at+r*t;w=.012+rough*t*.85;
        m=smoothstep(-w,w,h.${o}-${F(u[0])})*smoothstep(-w,w,${F(u[1])}-h.${o})*smoothstep(-w,w,h.y-${F(v[0])})*smoothstep(-w,w,${F(v[1])}-h.y);
        ${n>1?`float bar=abs(fract((h.${o}-${F(u[0])})/${F(W/n)}+.5)-.5)*${F(W/n)};
        m*=mix(smoothstep(.022,.05+w,bar),.9,S(w*2.2));`:''}
        float up=S((h.y-${F(v[0])})/${F(v[1]-v[0])}*1.35-.12);
        c=mix(c,${day}*vec3(${tint.map(F).join()})*${F(gain)}*mix(${F(low)},1.35,up),m);
      }`}).join('')}
      ${strips.map(([y,z,half,gain])=>`
      t=(${F(y)}-at.y)/(abs(r.y)<.0001?.0001:r.y);
      if(t>.004){h=at+r*t;w=.010+rough*t*.7;m=(h.z-${F(z)})/w;c+=${lamp}*${F(gain)}*exp(-m*m)*min(1.,.030/w);}`).join('')}
      return c;
    }`;
  }
  host.SerraCraft={weave,worked,linen,vein,grove,lookout,skin:weave+worked};
})(globalThis);
