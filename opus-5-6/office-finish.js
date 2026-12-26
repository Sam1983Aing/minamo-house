(function(host){
  'use strict';
  const T=host.THREE,{max}=Math;
  // A dry brush study of a weathered cliff. The right side is intentionally
  // left quiet so the line of the vase remains visible against the mount.
  function cliff(low){
    return SerraInterior.ink(17624,low?1088:2176,low?880:1760,(c,r,w,h)=>{
      c.scale(w/1000,h/812);
      c.fillStyle='#cfbf9e';c.fillRect(0,0,1000,812);
      for(let i=0;i<2100;i++){
        const x=1000*r(),y=812*r(),u=(x-y*.387-61)/500;
        const amount=Math.max(0,1-u*u)*(.37+.633*Math.sin(x*.014+y*.004)**2);
        c.save();c.translate(x,y);c.rotate(.317+r()*.164);
        c.globalAlpha=r()*.274*amount;c.fillStyle=r()<.81?'#231f1b':'#fcf6df';
        // A loaded brush: many hairs, each running dry at its own length.
        const W=.44+25*r()**4,H=8+184*r()**3,hairs=max(1,Math.round(W/.62)),a=c.globalAlpha;
        for(let q=0;q<hairs;q++){
          const u=hairs>1?q/(hairs-1):.5,dry=Math.sin(q*12.9898+i)*43758.5453%1,s=dry<0?dry+1:dry;
          const top=-27+H*.10*s*s,end=-27+H*(1-.42*s*Math.abs(2*u-1)-.16*s);
          c.globalAlpha=Math.min(1,a*(.55+.95*s)*(hairs>1?.92:1.1));
          c.beginPath();c.moveTo(-4+W*u,top);
          c.quadraticCurveTo(-4+W*u+1.6*(s-.5),(top+end)*.5,-4+W*u+2.4*(s-.5),end);
          c.lineWidth=.34+.62*s;c.strokeStyle=c.fillStyle;c.lineCap='round';c.stroke();
        }
        c.restore();
      }
      c.globalAlpha=.85;c.fillStyle='#894131';c.fillRect(892,718,28,36);
    });
  }
  function court(g,low){
    const {stone,tuft,fern,maple}=SerraGarden,r=SerraEntry.random(1996);
    g.box(1,41,-.068,-3.81,12,.095,7.41);
    // Thin, layered bamboo silhouettes close the gaps in the far canopy
    // without a flat backdrop. Leaves cluster at alternating stem nodes.
    const R=SerraEntry.random(20261);
    for(let i=0;i<56;i++){
      const x=34.52+i*.228+.3*R(),z=-5.64-2.1*R(),h=4.67+3.52*R(),u=.773*(R()-.52);
      const base=new T.Vector3(x,-.042,z),top=new T.Vector3(x+u,h,z+.142);
      SerraLiving.tools.rod(g,11,base,top,.024+.029*R(),.011,.33,6);
      for(let j=0;j<14;j++){
        const w=.54+.77*R(),a=R()*6.283;
        const node=base.clone().lerp(top,.196+j*.054);
        const tip=node.clone().add(new T.Vector3(Math.cos(a)*w,R()*.51,Math.sin(a)*w*.552));
        SerraLiving.tools.rod(g,11,node,tip,.008,.002,.18,3);
        const tone=R();
        for(let m=0;m<12;m++){
          const start=node.clone().lerp(tip,.11+.078*m);
          const t=a+(m%2===0?-1:1)*(.32+R()*1.15),d=.21+R()*.374;
          const k=g.p.length/3,A=Math.cos(t),B=Math.sin(t);
          const point=(f,b,e,l)=>g.point(start.x+d*f*A-b*B,start.y+e,start.z+d*f*B+b*A,-A*.21,.773,-B*.62,24,tone*.757,l,0);
          point(0,0,0,0);point(.37,.041,.032,.5);point(.42,-.043,.037,.39);point(1,0,-R()*.167,1);
          g.i.push(k,k+1,k+2,k+2,k+1,k+3);
        }
      }
    }
    for(let i=0;i<37;i++){
      const a=i*2.4,m=1.46+3.31*r(),x=41+m*Math.cos(a),z=-1.84+m*.65*Math.sin(a);
      if(z>-.77)continue;
      tuft(g,x,-.035,z,.419+r()*.62,.213+r()*.28,.69,r()*17834|0,true);
      fern(g,x+.31,.074,z,.322+r()*.327,i+1122,true);
    }
    for(const [x,z,w,h,d] of [[39.17,-1.65,.72,.834,.75],[40.013,-2.86,.397,.497,.475],[42.731,-2.21,1.14,1.205,.741],[44.1,-2.19,.882,1.72,.914],[41.011,-4.01,1.023,.789,1.19],[38.63,-3.391,1.337,1.812,1.305],[41.199,-2.418,.581,.267,.716]])
      stone(g,x,-.021,z,w,h,d,Math.floor(3655*r()));
    for(const [x,z,s,t,seed,green] of [[38.44,-2.45,1.27,1.16,714,true],[43.792,-2.724,1.46,1.67,882,true],[40.967,-5.268,1.841,1.622,554,false],[39.51,-4.692,1.36,1.841,991,true]])
      maple(g,x,0,z,s,t,r()*4,seed,"distant",green);
    // Layer the north view with a rising granite bank and a moss line.
    for(let i=0;i<15;i++){
      const x=36.9+i*.588,z=-4.13-r()*1.89,h=.83+.612*r()+.32*Math.sin(i*1.6);
      stone(g,x,0,z,.894,h,.991,Math.floor(934*r()));
      tuft(g,x,h*.563,z-.158,.788,.341+r()*.23,.564,221+i,true);
    }
    for(const [x,z,y] of [[41.378,-4.507,.793],[42.536,-4.803,1.077],[39.172,-4.389,.972]])
      maple(g,x,y,z,1.548,.759,r()*4,51+Math.floor(35*r()),'distant',true);
    
    for(let j=0;j<g.a.length;j+=4)g.a[j]+=40;
  }
  const finish=`
    // Warm light through the shoji and a cooler north light.
    float west=exp(-.354*q.x),north=exp(-.339*q.z);
    float lantern=spot((p-vec3(40.109,2.047,3.049))*vec3(.87,1.,.59));
    vec2 ray=vec2(q.z-.333*q.x,p.y+.464*q.x);
    vec4 leaves=texture2D(boughs,vec2(ray.x*.237+.165,.27+.159*ray.y),1.5);
    float wash=S((f(ray*.471).b-.326)*4.);
    float band=.64+.36*S((abs(fract((ray.x-.643)*1.161)-.5)-.042)*17.);
    float beam=band*sunny(p)*edge(ray.x-3.17,2.56,.163)*edge(ray.y-1.96,1.57,.38);
    beam*=(.14+.86*leaves.r)*(.29+.71*wash);
    vec3 sun=normalize(vec3(-2.156,1.,-.718));
    light+=day*(.127+(.14+.597*north)*sat(N.y*.6-N.z*.84));
    light+=vec3(1.,.769,.52)*(.742*west+.097)*sat(-N.x*.945+N.y*.472);
    light+=lamp*(.732*lantern+.647*spot((p-vec3(42.99,.93,1.16))*1.79));
    light+=vec3(1.,.788,.559)*sat(dot(N,sun))*beam*4.216;
    if(k==0.||k==2.){
      float xgap=min(abs(q.x-.19),abs(q.x-5.748));
      float zgap=min(abs(q.z-.237),abs(q.z-5.984));
      occ=(k==2.)?ao(min(xgap,zgap),.235,.283):ao(min(p.y,abs(3.57-p.y)),.263,.282);
      if(q.x>5.72)occ*=ao(boxD(p.zy-vec2(3.432,2.025),vec2(1.016,.832)),.069,.57);
    }
    // The tape sewn round the rug, a shade darker than the wool.
    if(k==20.&&p.y<.05)c=vec3(.235,.152,.094)*(.86+.28*tmNoise(uv*vec2(190.,190.)));
    if(k==1.||k==9.||(k==20.&&p.y<.05)){
      float feet=boxD(p.xz-vec2(40.061,4.51),vec2(.511,.309));
      float support=boxD(p.xz-vec2(40.109,2.171),vec2(.304,.149));
      float wall=min(min(q.x-.19,5.748-q.x),min(q.z-.16,5.981-q.z));
      occ*=ao(min(feet,support),.064,.783)*ao(wall,.133,.36);
      occ*=ao(boxD(p.xz-vec2(43.533,3.417),vec2(.231,1.46)),.133,.763);
      // Soft shadows at the feet retain contact even when an armrest
      // is vertically above the corner of the seat in the depth atlas.
      vec2 foot=abs(p.xz-vec2(41.205,p.z<3.037?2.43:3.644));
      occ*=ao(length(foot-vec2(.27,.28))-.013,.041,.82)*ao(length(foot),.326,.47);
      occ*=ao(length(p.xz-vec2(39.016,2.94)),.421,.69);
      occ*=ao(length(p.xz-vec2(42.41,1.81)),.333,.645);
      occ*=ao(length(p.xz-vec2(43.02,1.08)),.433,.779);
      if(k==1.)c*=.75;
      if(k==9.)c*=.82;
      if(k==9.)c*=.849+.31*f(uv*vec2(4.103,.357)).r;
    }
    if(k==14.){
      vec3 wash=paper(vec2(p.z,p.y));
      glow=vec3(1.9,1.216,.601)*(.53+.418*wash.x-.229*wash.y);
      glow*=.76+.38*sat(N.y+.43);
      c*=.28;
    }
    if(k==24.){
      vec3 fibre=paper(p.zy);
      float over=.198*p.z+.3;
      float trees=texture2D(boughs,vec2(1.-abs(1.-over),.151+.213*p.y),2.85).r;
      float tr=.173+.552*trees+.388*wash-.151*abs(p.y-1.56);
      float b=abs(p.z-3.9-.58*sin(p.y*1.42)-.22*p.y);
      tr*=.38+.62*smoothstep(.02,.23,b);
      tr*=.638+.484*S((f(p.zy*.271).r-.26)*3.15);
      c*=.16;
      glow=vec3(1.761,.98,.388)*(.254+.949*fibre.x-.283*fibre.y)*tr;
      glow*=.697+.303*S((3.58-p.y)*1.46);
    }
    if(k==24.){
      glow*=vec3(.318,.361,.414);
      c*=.56;
    }
    if((k==19.||k==21.)&&p.x<38.37&&p.z<5.91){
      c*=vec3(.321,.29,.263);
      spec*=.38;
    }
    if(k==15.){
      vec2 v=tag.zw;
      float seam=min(min(v.x,1.-v.x)*2.21,min(abs(p.y-.117),abs(p.y-3.431)));
      vec4 yarns=texture2D(yarn,v*vec2(26.,51.));
      vec2 treeUV=p.xy*vec2(.213,.213)+vec2(.234,.171);
      float garden=texture2D(boughs,treeUV,3.8).r;
      float fold=sat((p.z-.313+.057*id*exp(-v.x*v.x*78.))*6.7);
      float fibre=.891+.117*yarns.r+.128*(yarns.b-.45)+.108*(grit.g-.5);
      float thick=1.-.085*edge(seam,.003,.002)-.104*edge(p.y-.075,.038,.006);
      c=vec3(.581,.505,.407)*fibre*thick;
      light=day*(.226+.212*abs(N.z)+.232*fold)+lamp*(.073+.17*west);
      glow=vec3(.484,.408,.333)*(.39+.61*fold)*(.51+.61*garden)*thick*fibre;
      occ=ao(min(p.y,3.55-p.y),.172,.58);
      glow*=occ;
    }
    if(k==14.&&id>10.){
      vec3 fn=paper(p.zy);
      glow*=.61+.074*fn.y+.16*sat(N.y+.37);
    }
    if(k==0.&&p.x>43.69)light*=.824;
    if(k==9.){
      vec2 inset=vec2(1.824,1.9205)-abs(p.xz-vec2(40.233,3.052));
      float border=min(inset.x,inset.y);
      c*=vec3(.366,.449,.562)*(.82+.39*grit.b);
      c*=.71+.29*S((border-.071)*182.);
      c+=vec3(.116,.079,.041)*(edge(border-.084,.004,.003)+.69*edge(border-.057,.002,.003));
    }
    if((k==19.||k==21.)&&p.x>43.)light*=.86;
    // The dark slats of the landing wall are cut along the board, so the figure stands up with them.
    if(k==4.&&p.x>43.&&p.z>6.&&p.z<8.)c=timber(uv.yx,id,.895)*vec3(.109,.161,.185);
    if(k==22.){c*=.79+.32*fract(id);spec=.074;}
    if(k==6.){occ=.84;c*=.77+.38*grit.g;}
    if(k==16.)occ=.986;
    if(k==23.){
      c=vec3(.106,.104,.102)*(.79+.426*grit.g);
      spec=.293;
    }
    if(k==10.){
      float h=p.y-(p.x>42.?.856:.776);
      c*=.917+.153*sin(419.*h+.48*grit.g)*(1.-smoothstep(.002,.013,fwidth(h)));
      c+=vec3(.061,.043,.03)*rim;
    }
    if(k==7.&&id==8.)glow=vec3(.34,.29,.23);
    // The landing starts at the patio slider. Its wave arrives
    // before either of the two independent room entrances.
    if(p.z>6.111){
      scan=surveyFront(p-vec3(40.08,.11,8.04),second,7.);
      if(k==18.){c*=.618;occ=.86;}
      if(k==31.){
        vec2 v=p.xy-vec2(40.286,1.589);
        vec3 sheet=paper(v*1.8);
        float feather=max(.0011,fwidth(v.x)+.7*fwidth(v.y));
        float ripple=(grit.r-.49)*.052+(f(v*12.).b-.44)*.021;
        float sunDisc=1.-smoothstep(.06-feather,.06+feather,distance(v,vec2(-.16,.225)));
        c=mix(vec3(.507,.424,.325),vec3(.353,.044,.014),sunDisc);
        for(int i=0;i<5;i++){
          float ridge=float(i),u=v.x*(5.9+.683*ridge)+ridge*2.27;
          float h=.073-ridge*.105+.076*cos(u)+.021*cos(3.72*u+ridge)+ripple;
          float wash=exp(-max(0.,h-v.y)*(7.-ridge));
          float relief=1.-smoothstep(h-feather,h+feather,v.y);
          vec3 rock=mix(vec3(.269,.217,.16),vec3(.012,.019,.024),ridge*.244);
          c=mix(c,rock*(1.18-.38*wash),relief*(.66+.34*wash));
        }
        c*=.73+.27*sheet.x+.13*grit.b;
        occ=ao(.552-length(v),.019,.31);
        light=day*.53+lamp*.848;
      }
      if(p.z<6.38&&p.x<41.95&&p.x>38.162){
        light+=lamp*(.32+1.91*spot((p-vec3(40.226,2.12,6.25))*vec3(1.3,.74,1.)));
        if(k==19.){
          c*=vec3(.392,.407,.442);
          float d=distance(p.xy,vec2(40.286,1.576))-.566;
          occ*=ao(d,.042,.61)*ao(min(p.y,3.57-p.y),.109,.36);
        }
      }
      if(k==0.)light+=lamp*.31*(.46+.54*cos(p.x*4.1));
    }
    if(k>=40.){
      float y=sat(p.y*.282);
      vec3 through;
      vec3 shone=grove(p,N,V,normalize(vec3(-1.,1.74,-.56)),k,id,tag.zw,vec3(3.2,2.6,1.85),vec3(.74,.86,1.),through);
      vec3 foliage=mix(vec3(.045,.081,.016),vec3(.329,.413,.059),sat(id*.794+tag.z*.326));
      c=foliage*(p.z< -5.41?.487:1.);
      if(k==41.)c=vec3(.264,.228,.181)*(.214+.547*grit.r+.71*f(uv*8.95).a);
      if(k==41.)c*=.934+.097*cos(uv.y*47.+18.*grit.r+7.*f(uv*2.2).g);
      if(k==64.)c*=.691;
      if(k==42.)c*=.34+.357*grit.g;
      if(k==51.)c=vec3(.083,.046,.018);
      if(k==52.)c=mix(vec3(.171,.036,.01),vec3(.555,.121,.018),sat(id+.16*tag.z));
      float spotty=S(3.57*(f(p.xz*.24+p.y*.17).r-.413));
      float key=sat(dot(N,normalize(vec3(-1.,1.74,-.56))));
      light=day*((.214+.546*y)+(.41+2.713*spotty)*(.39+.61*key)*(.354+.738*y));
      occ=.68+.32*S(p.y*2.);
      c=shone;light=vec3(1.);occ=1.;glow=through;spec=0.;coat=0.;
    }
  `;
  function create(RU,compact,stock){
    const {room,table,lantern,lounge}=host.SerraOfficeParts;
    const {Batch}=SerraEntry;
    const shell=new Batch(),desk=new Batch(),seats=new Batch(),garden=new Batch();
    room(shell,compact);table(desk,compact);lantern(desk);lounge(seats,compact);court(garden,compact);
    const surface=SerraInterior.make(RU,compact,stock,{name:'O4 | Mulberry paper',seen:{panes:[{axis:'z',at:.39,u:[38.95,43.05],v:[.1,3.5],n:1,gain:.62,tint:[1,.87,.70],low:.8},{axis:'x',at:38.3,u:[1.,5.9],v:[.4,3.5],n:6,gain:.60,tint:[1,.68,.36],low:.8}]},rect:[38,0,6,8],
      slope:[2.156,.718],origin:[42.94,.05,6.12,10],shade:[desk,seats],finish,extra:SerraRock.glsl+SerraCraft.grove,art:cliff(compact)});
    host.SerraDrape.apply(surface,{rules:[['k==8.',.32,.7]],light:[-.3,.78,.5]});
    const root=new T.Group();root.position.set(-30,0,-24);root.name='O4 | Paper workshop';
    for(const [group,name] of [[shell,'Shoji and lobby'],[desk,'Hinoki desk'],[seats,'Woven leather'],[garden,'North garden']])
      root.add(group.mesh(surface,'O4 | '+name));
    for(const m of root.children.slice())for(const [kinds,look] of [[[9],'rug'],[[42],'moss']]){
      if(look==='moss'&&!/arden|ourt/.test(m.name))continue;
      const pile=host.SerraPile.grow(m,{kinds,look,low:compact,reach:look==='moss'?[9.5,18.]:[6.,10.]});
      if(pile)root.add(pile);
    }
    return {root,update(s,value){
      // The garden sits behind solid walls elsewhere. Leave it visible
      // to the patio until the camera has entered the glass gallery.
      root.children[3].visible=!!host.__cam||s>1741&&s<2508;
      surface.uniforms.phase.value=value;
      surface.uniforms.second.value=T.MathUtils.smoothstep(s,2109,2145);
    }};
  }
  host.SerraOffice={create};
})(globalThis);
