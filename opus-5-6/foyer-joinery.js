// Minamo House | east wall of the foyer. All sections share the original
// cut, survey and material batches. Coordinates are in metres from the plan.
(function(host){
  'use strict';
  const T=host.THREE;
  const {sin,cos,PI,abs,exp}=Math;
  const {face:EAST,niche:left,end:right,roll:rollZ}=host.SerraEntryPlan.foyer;
  const sill=.009, head=3.455;
  const centre=(left+right)*.5;
  const inset=.067, seatFront=.025, back=.623;
  const rollX=.146, rollY=.659, rest=rollY-.107;
  const IRON=5, WARM=6, OAK=20, REED=21, LINING=22, RAIL=23,
    CANE=24, WOOL=25, LINEN=26, BRONZE=27, STILE=28, MOULDING=29;

  function build(wood,details){
    // Local depth is measured into the recess from the wardrobe face.
    const board=(k,x,X,z,Z,y,Y,r,id,steps=1)=>
      wood.box(k,EAST+(x+X)/2,(y+Y)/2,(z+Z)/2,X-x,Y-y,Z-z,r,id,steps);
    const a=left+inset,b=right-inset;
    board(LINING,0,.675,left,a,sill,head,.005,1,2);
    board(LINING,0,.675,b,right,sill,head,.005,2,2);
    board(RAIL,0,.675,a,b,3.398,head,.005,3,2);
    for(let i=0;i<4;i++){
      const z=a+i*(b-a)/4;
      board(LINING,back,.675,z,z+(b-a)/4,sill,3.398,.001,4+i);
    }
    // The narrow lip shields the LED from the entrance. Light grazes
    // the oak above the frame and falls off down the woven panel.
    board(RAIL,.238,.266,a,b,3.368,3.401,.003,8);
    details.box(WARM,EAST+.306,3.394,centre,.041,.012,b-a-.04,.002);
    board(RAIL,.008,back,a,b,.260,.414,.007,9,2);

    // A 32 mm oak bead has a darker rebate behind it. The panel stands
    // proud of the back so both edges read on the oblique approach.
    const L=centre-.972,R=centre+.972,B=.887,H=3.092,w=.032;
    board(IRON,.414,back,L+.009,R-.009,B+.009,H-.009,0,0);
    board(CANE,.402,.418,L+w-.003,R-w+.003,B+w-.003,H-w+.003,0,0);
    for(const z of [L,R-w])
      board(STILE,.379,.617,z,z+w,B,H,.004,z,2);
    for(const y of [B,H-w])
      board(MOULDING,.379,.617,L+w,R-w,y,y+w,.004,y,2);

    // A dark return closes the actual service opening and shows through
    // the 6 mm reveals. Finish across the door with the same veneer.
    board(IRON,.048,.055,right,24.127,sill,head,0,0);
    board(OAK,.048,.359,24.127,24.17,sill,head,.003,12,2);
    function panel(z,Z,id){
      board(OAK,0,.048,z+.003,Z-.003,.019,head-.005,.003,id,2);
    }
    function reeds(z,Z,count,id){
      const pitch=(Z-z)/count;
      board(REED,.016,.048,z,Z,.018,head-.004,.001,id);
      for(let j=0;j<count;j++){
        const start=z+j*pitch;
        board(REED,0,.021,start+.002,start+pitch-.002,.018,head-.004,.010,id+j*.77);
      }
    }
    reeds(right,20.841,12,13);
    panel(20.841,21.641,21);
    reeds(21.641,22.014,10,22);
    panel(22.014,22.79,30);
    panel(22.79,23.225,31);
    reeds(23.225,23.79,15,32);
    reeds(23.79,24.17,10,44);

    const axis=new T.Vector3(1,0,0),y=1.105,z=22.91;
    details.disc(BRONZE,EAST-.007,y,z,.033,.015,axis,0,.029);
    details.disc(BRONZE,EAST-.038,y,z,.013,.055,axis);
    details.box(BRONZE,EAST-.066,y,z+.085,.026,.030,.201,.007,1,2);
    upholstery(details);
  }

  function upholstery(batch){
    // Spend loops on the two welts and the shoulder. The broad seat
    // is crowned, with shallow compression directly beneath the roll.
    const halfX=(back-seatFront-.009)/2,halfZ=(right-left)/2-inset-.014;
    const centreX=seatFront+halfX;
    const profile=[
      [.034,.414],[.015,.415],[.005,.421],[.002,.429],
      [.001,.432],[.003,.435],[.001,.439],[0,.47],[.001,.509],
      [.003,.516],[0,.519],[.001,.522],[.004,.533],[.011,.542],
      [.025,.547],[.045,.549],[.082,.553],[.098,.554],
      [.121,.555],[.152,.557],[.17,.558],[.24,.560]
    ];
    const positions=[],uv=[],indices=[];
    const corners=5, short=10, long=58;
    const endSteps=2*corners+short, stride=2*(endSteps+long);
    let arc=0;
    function ring(d,y){
      const X=halfX-d,Z=halfZ-d,r=Math.min(.038,X*.7);
      function point(x,z){
        const px=centreX+x,pz=centre+z;
        const crease=.0015*sin(57*z+6*y)+.0009*sin(91*z+12*x-8*y);
        // Both pieces meet the same resting plane. Start the transition
        // outside the flat on the roll and ease back into the crown.
        const edge=Math.hypot(Math.max(0,abs(px-rollX)-.052),Math.max(0,abs(pz-rollZ)-.349));
        const t=Math.min(1,edge/.052);
        const rise=y+Math.min(1,(y-.414)*9)*crease;
        const surface=rise>rest?rest+(rise-rest)*t*t*(3-2*t):rise;
        positions.push(px+crease*x,surface,z);
        // The front shoulder is cut from the same piece as the crown.
        // Track distance over the profile, independent of compression.
        uv.push(z,arc+X+x);
      }
      // Traverse the rounded rectangle in the same order for each ring.
      for(let j=0;j<4;j++){
        const a=j*PI/2,cx=(j===0||j===3?1:-1)*(X-r),cz=(j<2?1:-1)*(Z-r);
        for(let i=0;i<corners;i++){
          const phase=a+i*PI/(2*corners);
          point(cx+r*cos(phase),cz+r*sin(phase));
        }
        const count=j%2?long:short;
        for(let i=0;i<count;i++){
          const t=1-2*i/count;
          if(j%2)point(cx+r*Math.sign(cx),cz*t);
          else point(cx*t,cz+r*Math.sign(cz));
        }
      }
    }
    for(const [row,[d,y]] of profile.entries()){
      if(row)arc+=Math.hypot(d-profile[row-1][0],y-profile[row-1][1]);
      const start=positions.length/3;
      ring(d,y);
      if(!start)continue;
      for(let i=0;i<stride;i++){
        const a=start+i,b=start+(i+1)%stride;
        indices.push(a-stride,a,b,b,b-stride,a-stride);
      }
    }
    const last=positions.length/3-stride;
    // Stitch across the crown in short spans to follow the stuffing
    // underneath the bolster without stretching triangles end to end.
    function cap(a,b,c){indices.push(a,b,c,last+a,last+c,last+b)}
    for(let i=0;i<long;i++){
      const a=endSteps+i,b=(stride-i)%stride,c=stride-i-1;
      cap(a,a+1,c);cap(a,c,b);
    }
    for(const o of [0,stride/2])for(let i=1;i<endSteps;i++)cap(o,o+i,o+i+1);
    const cushion=new T.BufferGeometry();
    cushion.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    cushion.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    cushion.setIndex(indices);
    cushion.computeVertexNormals();
    batch.add(cushion,WOOL,0,EAST,0,centre);

    // Turn the cylinder around its long axis. Fold the cover back on
    // itself at the end seams, then flatten the contact patch slightly.
    const end=[[.033,.325],[.068,.324],[.089,.323],[.10,.319],
      [.106,.313],[.107,.309],[.109,.307],[.109,.304],[.107,.302],[.109,.296]];
    const shape=end.map(([r,z])=>[r,-z]);
    for(let j=-6;j<=6;j++)shape.push([.11,.044*j]);
    for(const pair of end.reverse())shape.push(pair);
    // Share the longitude on the seam. Cap both ends with a single
    // centre instead of leaving the lathe open along its axis.
    const roll=new T.BufferGeometry(),xyz=[0,0,-.325],faces=[],sides=48;
    for(const [radius,z] of shape){
      const start=xyz.length/3;
      for(let j=0;j<sides;j++){
        const a=j*2*PI/sides;
        const gather=exp(-((abs(z)-.302)**2)*2510);
        const r=radius*(1+.006*sin(7*a+8*z)+.009*cos(19*a)*gather);
        const pleat=.00086*sin(16*a+z)*gather;
        xyz.push(cos(a)*r,Math.max(rest-rollY,sin(a)*r),z+pleat);
        const k=start+j,next=start+(j+1)%sides;
        if(start===1)faces.push(0,next,k);
        else faces.push(k-sides,next-sides,k, k,next-sides,next);
      }
    }
    const lastPoint=xyz.length/3;
    xyz.push(0,0,.325);
    for(let j=0;j<sides;j++)
      faces.push(lastPoint,lastPoint-sides+j,lastPoint-sides+(j+1)%sides);
    roll.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    roll.setAttribute('uv',new T.BufferAttribute(new Float32Array(2*(lastPoint+1)),2));
    roll.setIndex(faces);
    roll.computeVertexNormals();
    batch.add(roll,LINEN,0,EAST+rollX,rollY,rollZ);
  }

  const shader=`

    // The shared mineral field is mip-filtered. Cut the veneers along the
    // member, and taper latewood and pores at their own screen footprints.
    float oakFigure(vec2 q,float seed,float endCut,vec3 N,vec3 V){
      vec2 offset=vec2(seed,.637*seed);
      vec3 broad=f(q*vec2(.69,.143)+offset).rgb-.5;
      float curl=f(q*vec2(1.95,.35)+offset).r-.5;
      float along=q.x+.042*broad.r+.009*curl;
      float axis=abs(fract(along*3.64+seed)-.5)*.275;
      float growth=length(vec2(axis,.104+.026*broad.r+.011*curl))*202.+broad.g;
      float w=fwidth(growth);
      float late=1.-smoothstep(.072,.143+.16*w,abs(fract(growth)-.32));
      late=(late-.21)*(1.-smoothstep(.16,.89,w));
      vec2 fibre=vec2(along,q.y);
      vec3 lines=f(fibre*vec2(5.28,.29)+offset).rgb-.5;
      vec2 vessel=vec2(along*102.,q.y*7.3);
      float pores=smoothstep(.52,.77,f(vessel/8.+offset).r)
                  *(1.-smoothstep(.2,.96,length(fwidth(vessel))));
      float ray=smoothstep(.61,.76,f(q*vec2(1.9,12.)+offset).r)
                *(1.-smoothstep(.25,.83,fwidth(q.y)*96.));
      float tooth=.21*late+.28*pores-.077*ray-.075*lines.g;
      float gloss=sq(1.-sat(dot(N,V)))*(.084-.13*tooth);
      // The finish breaks across open vessels. Diffuse light on a cut end
      // absorbs more than along the face of each board.
      float polish=.026*(1.-endCut)*(1.-.63*pores);
      float rake=pow(sat(dot(reflect(-V,N),vec3(-.88,.431,-.189))),8.);
      return (.971+.21*broad.r+.16*curl+.31*lines.r+.137*lines.g
              -.096*broad.b-.78*tooth+gloss+polish*rake)*(1.-(.115+.073*pores)*endCut);
    }

    // Vienna cane. Warp and weft alternate at the crossing. The two
    // diagonals clip each hole to an octagon. Integrate toward the mean
    // open area where an entire crossing would be smaller than a pixel.
    vec3 foyerCane(float y,float z,vec3 V){
      vec2 uv=vec2(z-19.215,y-2.);
      vec4 reed=f(uv*vec2(.86,.69));
      vec4 slub=f(uv*vec2(2.85,3.33));
      vec2 cell=uv*vec2(38.4,35.6)+.17*reed.rb+.05*slub.gb;
      vec2 px=fwidth(cell);
      float width=max(.001,max(px.x,px.y));
      vec2 r=fract(cell)-.5;
      vec2 a=abs(r);
      // Six ways: a pair of canes upright, a pair across, and one on each diagonal that cuts the hole to an octagon.
      // Every strand is a half round. Whichever lies on top at a crossing is the one we see and light.
      vec3 t=vec3((a.x-.392)/.102,(a.y-.392)/.102,(a.x+a.y-.505)*.707/.074);
      vec2 cross=floor(cell)+step(0.,r)+step(.375,a);
      float lift=mod(cross.x+cross.y,2.)*2.-1.;
      vec3 h=1.-t*t+vec3(.55*lift,-.55*lift,.12);
      h=mix(vec3(-2.),h,step(abs(t),vec3(1.)));
      vec2 sg=vec2(r.x<0.?-1.:1.,r.y<0.?-1.:1.),tilt=vec2(sg.x*t.x,0.),strandAt=vec2(r.y,t.x);
      float best=h.x;
      if(h.y>best){best=h.y;tilt=vec2(0.,sg.y*t.y);strandAt=vec2(r.x,t.y);}
      if(h.z>best){best=h.z;tilt=sg*t.z*.707;strandAt=vec2(r.x-r.y,t.z);}
      float side=max(a.x,a.y);
      float d=max(side-.290,(a.x+a.y-.400)*.707);
      float cover=1.-smoothstep(-.55*width,.55*width,d);
      float fine=1.-smoothstep(.21,.69,width);
      float hole=mix(.169,cover,fine*.68);
      float over=mod(dot(floor(cell),vec2(1.)),2.);
      float strand=mix(r.x,r.y,over);
      float fibre=.853+.13*reed.g+.18*slub.r+.15*(slub.a-.5);
      float split=tmNoise(vec2(strandAt.x*3.+dot(floor(cell),vec2(7.,13.)),strandAt.y*5.))-.5;
      vec3 M=normalize(vec3(-1.,.95*tilt.y,.95*tilt.x));
      float body=.60+.36*sat(-M.x)+.34*sat(M.y)*(.5+exp(-max(0.,3.05-y)*.9))-.30*sat(-M.y);
      body*=mix(.26,1.06,smoothstep(-.30,.62,best))*(1.+.26*split);
      float shine=pow(sat(dot(reflect(-V,M),normalize(vec3(-.42,.86,.12)))),18.);
      float peak=.095*cos(6.28318*strand+3.)+.073*sin(6.28318*r.y);
      float flute=1.-smoothstep(.021,.13,abs(d-.031));
      // Offset the diagonal binder at alternate crossings. It dissolves
      // a little sooner than the wider warp so it cannot form beat lines.
      float binder=cos(6.28318*(r.x+r.y))*(1.-smoothstep(.11,.39,width));
      fibre*=mix(1.+.0*(peak+flute+binder),1.42*body,fine);
      float edge=min(.940-abs(uv.x),min(3.060-y,y-.919));
      float graze=exp(-max(0.,3.05-y)*1.85);
      vec3 dye=vec3(.611,.167,.047)+vec3(.28,.071,.017)*graze;
      vec3 straw=mix(dye,vec3(.60,.285,.112)*(.74+.60*graze),.16);
      vec3 c=mix(straw*fibre+fine*shine*vec3(.44,.22,.075)*(.35+graze),vec3(.066,.016,.005)*(1.+1.3*fine*sat(-r.y*3.)*graze),hole);
      c*=1.-.49*exp(-max(0.,edge)*34.)-.39*exp(-max(0.,3.060-y)*12.);
      c*=1.-.14*exp(-max(0.,edge)*9.);
      return c*(.96+.084*reed.r);
    }

    vec3 foyerCloth(bool roll,vec3 N,vec3 V,float x,float y,float z){
      vec3 d=vec3(x-${rollX},y-${rollY},z-${rollZ});
      // Cloth coordinates follow the front of the pad around the shoulder
      // or the circumference of the bolster. A dyed warp, lighter weft,
      // two sewn welts and soft grazing sheen survive the close approach.
      vec2 uv=info.zw;
      if(roll){
        // Put the cover seam underneath the roll. The end pieces are cut
        // flat so the yarn does not converge to a point at the centre.
        uv=abs(d.z)>.315?d.xy:vec2(d.z,.11*atan(d.x,d.y));
      }
      vec4 dye=f(uv*vec2(1.23,2.317));
      vec2 thread=uv/(roll?.0016:.0026);
      vec2 freq=fwidth(thread);
      float twill=sin(6.28318*dot(thread,vec2(roll?.5:.333333)));
      float weave=cos(thread.y*6.28318)+twill*cos(thread.x*6.28318);
      float yarn=weave*(1.-smoothstep(.25,1.,max(freq.x,freq.y)));
      float seam=roll?abs(d.z)-.302:min(abs(y-.435),abs(y-.516));
      float line=ridge(seam,.0017)*sat(.006/max(.001,fwidth(seam)));
      float run=roll?uv.y:uv.x;
      float phase=min(1.,fract(run/.0075)/.74);
      float stitch=4.*phase*(1.-phase)*(1.-smoothstep(.002,.006,fwidth(run)));
      float grain=.993+.13*yarn+.24*(dye.g-.5)+.23*(dye.a-.5)
                  +.29*(dye.r-.5)-line*(.33-.26*stitch);
      float glint=sq(1.-sat(dot(V,N)));
      float top=sat(N.y+.1),face=sat(-N.x);
      if(roll){
        float cap=smoothstep(.296,.323,abs(d.z));
        float pleat=f(vec2(uv.x*.41,uv.y*6.3)).g-.5;
        float gather=exp(-sq((abs(d.z)-.299)*31.));
        vec3 c=vec3(.221,.064,.017)+vec3(.486,.174,.071)*face;
        c+=vec3(1.18,.489,.246)*top+vec3(.105,.052,.028)*glint;
        c+=cap*vec3(.15,.064,.023)*smoothstep(-.093,.086,d.y);
        c*=1.-.82*exp(-max(0.,y-.552)*21.);
        c*=1.-.26*exp(-abs(abs(d.z)-.31)*98.)+pleat*gather*.38;
        return c*mix(1.,grain,.89)*contact(20.318-z,19.);
      }
      float ledge=max(0.,min(z-18.112,20.318-z));
      float fold=f(uv*vec2(4.32,.87)).r-.5;
      grain+=.37*fold+.18*(f(uv*vec2(9.1,1.3)).g-.5);
      vec3 c=vec3(.065,.036,.004)+vec3(.229,.119,.027)*top;
      c+=vec3(.047,.039,.008)*glint;
      float rollGap=max(abs(d.z)-.297,0.);
      float rollAO=spot(vec2(d.x,rollGap)*vec2(8.5,15.));
      float core=spot(vec2(d.x,rollGap)*vec2(15.,43.));
      c*=(1.-.86*rollAO*smoothstep(.48,.548,y))*(1.-.9*core*top);
      c*=contact(ledge,13.)*contact(.623-x,14.)*contact(y-.414,32.);
      return c*grain;
    }

    vec3 joinery(float k,vec3 N,float id,vec3 V){
      float x=p.x-${EAST.toFixed(3)},y=p.y,z=p.z;
      if(abs(k-24.)<.5)return foyerCane(y,z,V);
      if(k>24.5 && k<26.5)return foyerCloth(k>25.5,N,V,x,y,z);
      if(abs(k-27.)<.5){
        float light=sat(dot(N,vec3(-.33,.91,-.243)));
        return vec3(.014,.008,.004)+vec3(.082,.034,.009)*pow(light,5.);
      }
      bool rail=abs(k-23.)<.5||k>28.5;
      vec2 q=rail?vec2(y+x*.91,z):vec2(z+x*.81,y);
      float endCut=rail?abs(N.z):abs(N.y);
      float grain=oakFigure(q,hash(id+7.113),endCut,N,V);
      vec2 sawn=boardGrain(vec2(q.y+3.7*hash(id+1.9),q.x+.61*hash(id+4.3)),hash(id+7.113));
      grain=mix(grain,.94,.30)*(1.+.92*sawn.x*(1.-.6*endCut));
      float edge=max(0.,3.455-y);
      if(k<21.5){
        // Broad reflected light off the stone, a soft head shadow, then
        // the fine dark lines of the concealed leaves and their rebates.
        float pool=spot(vec2((z-21.43)*.77,(y-1.32)*.51));
        vec3 oak=vec3(.546,.165,.058)+vec3(.078,.022,.007)*pool;
        oak*=1.-.57*exp(-edge*5.8)-.37*exp(-y*19.);
        if(k<20.5){
          float hinge=min(min(abs(z-20.841),abs(z-21.641)),
                          min(abs(z-22.014),min(abs(z-22.79),abs(z-23.225))));
          oak*=1.-.65*exp(-hinge*148.);
          oak*=1.-.17*sat(x*158.);
          float pull=spot(vec2(max(0.,abs(z-23.002)-.08),y-1.068)*vec2(26.,19.));
          oak*=1.-.38*pull;
        }else{
          // Real half-round oak reeds. Occlusion at the root follows the
          // depth of each groove and the flank turned from the portal.
          float depth=sat(x*63.);
          float angle=sat(-N.x-.27*N.z);
          float shade=(.62+.38*angle)*(1.-.54*depth);
          oak*=mix(shade,.76,smoothstep(.016,.037,fwidth(z)));
        }
        return oak*grain;
      }
      float side=max(0.,1.103-abs(z-19.215));
      if(abs(k-23.)<.5 && y<.5){
        vec3 railOak=vec3(.566,.177,.058)*(.96+.21*N.y);
        return railOak*grain*contact(side,14.)*contact(.414-y,55.);
      }
      // The recess loses light rapidly beneath the floating bench. There
      // is a second, smaller cast shadow under the projecting cane frame.
      float recess=sat(x/.623);
      float t=max(0.,3.395-y);
      float lamp=exp(-t*4.3)+.29*exp(-t*.87);
      float glow=exp(-t*17.)*S((x-.144)*3.9)*S(side*6.3);
      vec3 c=mix(vec3(.266,.079,.018),vec3(.428,.134,.045),recess);
      c+=vec3(.956,.299,.075)*lamp*(.38+.62*recess);
      c+=vec3(2.25,.914,.34)*glow;
      if(k>27.5){
        c*=.88+.26*max(0.,N.y)+.14*max(0.,-N.x);
        c*=1.-.28*max(0.,-N.y);
        c*=1.-.22*abs(N.z);
      }else{
        float groove=abs(x-.623);
        float panel=strip(z-19.215,.972,.052)*strip(y-1.948,1.131,.082);
        c*=1.-.64*panel*exp(-groove*24.);
        c*=1.-.63*exp(-abs(y-.469)*17.);
        c*=contact(max(0.,.623-x),11.)*.55+.45;
        c*=contact(side,11.)*.75+.25;
        c*=1.-.23*abs(N.z)*sat(t*1.2);
        float bolster=spot(vec2(max(0.,abs(z-${rollZ})-.31),y-${rollY})*vec2(8.5,7.2));
        c*=1.-.51*bolster;
        if(y<.265)c*=.21+.32*exp(-x*5.9);
      }
      return c*grain;
    }
  `;
  host.SerraFoyerJoinery={build,shader};
})(globalThis);
