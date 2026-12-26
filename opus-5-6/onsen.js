// B1 | A hinoki soaking bath at the window, looking west to the vanity.
(function(host){
  'use strict';
  const T=host.THREE,{Batch,random}=SerraEntry,{K,make}=SerraInterior;
  const {rod,lathe,wall,line,turn}=SerraLiving.tools;
  const {tub,spout,vanity,bowls,mirror,shower,tray}=SerraOnsenPlan;
  const V=(...p)=>new T.Vector3(...p),PI=Math.PI;
  function brush(){
    return SerraInterior.ink(8862,384,690,(c,r)=>{
      c.fillStyle='#ddd0b5';c.fillRect(0,0,384,690);
      for(let i=0;i<582;i++){
        c.globalAlpha=.024+r()*.13;c.lineWidth=.4+2*r();c.strokeStyle=i%3?'#241f1b':'#504032';
        const o=r()-.5+.089*Math.sin(i*.14);
        c.beginPath();c.moveTo(43+o*22,373+o*100);
        c.bezierCurveTo(26+117*o,296,294+62*o,21+o*120,302+64*o,119);
        c.bezierCurveTo(341+56*o,197,84+146*o,365,94+174*o,464);
        c.bezierCurveTo(96+138*o,511,268+35*o,392,342,337+o*28);c.stroke();
        if(i%2){c.beginPath();c.moveTo(91+o*42,516+o*80);c.quadraticCurveTo(128,674+o*74,272+o*147,488);c.stroke()}
      }
      c.fillStyle='#992f1e';c.globalAlpha=.76;c.fillRect(304,589,19,33);
    });
  }
  function room(g){
    wall(g,K.stone,51.162,35.092,58.8,40.865,-.022,.011);
    wall(g,K.slate,51.171,39.195,55.272,40.827,.009,.019);
    wall(g,K.plaster,51.138,35.092,51.212,40.855,0,3.578);
    wall(g,K.ceiling,51.171,35.123,58.817,40.833,3.569,3.59);
    wall(g,K.plaster,51.176,35.132,55,35.193,.011,3.573);
    wall(g,K.plaster,57,35.132,58.78,35.193,.011,3.574);
    wall(g,K.plaster,55,35.132,57,35.193,3,3.574);
    wall(g,K.plaster,58.741,35.169,58.824,40.831,.011,3.574);
    // (4 mm past the concrete behind them: in one and the same plane the two chewed the window frame into black crumbs)
    for(const [a,b] of [[51.19,51.410],[55.091,55.634],[57.366,57.905],[58.594,58.783]])
      wall(g,K.plaster,a,40.774,b,40.869,.01,3.577);
    // Washi behind the fins keeps the private court in silhouette.
    g.box(K.paper,53.245,1.778,40.751,3.691,3.546,.009);
    // Pivoted ash fins, pinned into two recessed carriers in front of the washi.
    for(let j=0;j<33;j++){
      const x=51.448+j*.1128,start=g.p.length;
      g.box(K.woodY,0,0,0,.092,3.347,.012,.004,j,2);
      turn(g,start,x,1.78,40.682,.685);
      for(const h of [.088,3.472])g.disc(K.brass,x,h,40.682,.007,.043);
    }
    for(const h of [.043,3.517]){
      g.box(K.smoke,53.242,h,40.686,3.706,.062,.091,.004);
      g.box(K.brass,53.242,h,40.639,3.681,.006,.004,.001);
    }
    for(const x of [51.381,55.101])g.box(K.smoke,x,1.78,40.69,.023,3.531,.09,.004);
    line(g,K.linen,[V(55.038,3.499,40.619),V(55.038,1.648,40.619),V(55.054,1.606,40.619),V(55.07,1.648,40.619),V(55.07,3.499,40.619)],.003,1,38);
    g.disc(K.brass,55.054,1.599,40.619,.017,.063);
    for(const x of [52.29,56.2])for(const z of [36.284,38.181]){
      g.box(K.metal,x,3.562,z,.069,.021,.41);
      for(const s of [-1,1])g.box(K.light,x,3.549,z+.108*s,.049,.009,.078)
    }
    const z=39.973;
    g.box(K.cedar,51.248,2.017,z,.041,1.558,.86,.006);
    g.add(new T.PlaneGeometry(.817,1.513).rotateY(PI/2),K.print,0,51.272,2.017,z);
  }
  function timber(g){
    const [x,z,w,d]=tub;
    g.box(K.smoke,x,.063,z,w-.128,.096,d-.129,.011);
    for(let j=0;j<8;j++){
      const h=.126+.0733*j;
      for(const s of [-1,1]){
        g.box(K.oak,x,h,z+s*(d/2-.037),w-(j%2?.149:0),.0733,.074,.0019,j);
        g.box(K.oak,x+s*(w/2-.037),h,z,.074,.0733,d-(j%2?0:.149),.0019,j);
      }
    }
    g.box(K.glass,x,.61,z,w-.145,.007,d-.145);
    for(const s of [-1,1]){
      g.box(K.oak,x,.677,z+s*(d/2-.037),w+.012,.013,.084,.005,8,2);
      g.box(K.oak,x+s*(w/2-.037),.677,z,.084,.013,d-.156,.005,8,2);
      for(const t of [-1,1])for(let j=0;j<8;j++)
        g.disc(K.cedar,x+t*(w/2-.042),.126+.0733*j,z+s*(d/2+.0007),.006,.002,V(0,0,1));
    }
    for(let i=-1;i<2;i++)g.box(K.oak,tray+i*.092,.697,z,.089,.039,d+.067,.005,i);
    SerraSuite.vase(g,tray,.717,z+.271,.158,814);
    SerraSuite.bowl(g,tray,.717,z-.168,.075,96);
    const [a,b]=spout;
    rod(g,K.metal,V(51.382,.021,b),V(51.382,1.139,b),.029);
    line(g,K.metal,[V(51.382,1.03,b),V(51.382,1.144,b),V(51.395,1.164,b),V(51.434,1.171,b),V(a-.052,1.171,b),V(a-.012,1.167,b),V(a,1.146,b),V(a,1.084,b)],.022,0,38,12);
    rod(g,K.metal,V(51.382,.888,b-.081),V(51.382,.888,b+.05),.039);
    rod(g,K.metal,V(51.382,.891,b-.081),V(51.412,1.067,b-.081),.009);
    g.disc(K.brass,a,1.088,b,.024,.012);
    g.disc(K.metal,a,1.079,b,.018,.008);
    g.disc(K.metal,51.382,.037,b,.072,.036);
    rod(g,29,V(a,1.086,b),V(a,.61,b),.009,.0065);
    for(let i=0;i<18;i++){
      const t=i*2.4,r=.012+.029*Math.abs(Math.sin(31*i));
      g.oval(29,a+r*Math.cos(t),.617+.009*Math.sin(i),b+r*Math.sin(t),.009,.006,.012,i)
    }
  }
  function wash(g){
    const [x,z,w,d]=vanity;
    g.box(K.cedar,x-.044,.493,z,w-.106,.552,d-.033,.008);
    // The carcass closes up behind the drawer fronts, so no daylight falls between them onto the floor.
    g.box(K.cedar,x+.292,.493,z,.052,.546,d-.03,.002);
    // End panels, so the shadow gap between the drawers stops against timber instead of opening onto the wall.
    for(const s of [-1,1])g.box(K.cedar,x+.318,.493,z+s*(d/2-.0095),.088,.546,.012,.002);
    g.box(K.stone,x,.794,z,w+.021,.056,d+.019,.008,44,2);
    for(let j=-1;j<=1;j++)for(const y of [.362,.648]){
      const Z=z+j*(d/3-.008);
      g.box(K.oak,x+.337,y,Z,.058,.265,d/3-.015,.004,j+y);
      g.box(K.metal,x+.369,y+.084,Z,.009,.024,.348,.004);
      g.box(K.brass,x+.382,y+.09,Z,.024,.009,.33,.003);
      g.box(K.cedar,x+.343,y+.137,Z,.032,.006,d/3-.014);
    }
    const [X,Z,Y,D,H]=mirror;
    g.box(K.metal,X-.025,Y,Z,.047,H+.059,D+.062,.014);
    for(const s of [-1,1]){
      g.box(K.brass,X,Y,Z+s*(D/2+.014),.012,H+.035,.01,.003);
      g.box(K.brass,X,Y+s*(H/2+.014),Z,.012,.01,D+.036,.003);
    }
    for(const zz of bowls){
      g.disc(K.brass,51.349,.828,zz,.039,.014);
      g.disc(K.brass,51.573,1.058,zz,.016,.008);
      rod(g,K.metal,V(51.346,1.036,zz-.056),V(51.412,1.113,zz-.056),.006);

      lathe(g,K.slate,51.642,.822,zz,[[0,0],[.196,0],[.224,.029],[.229,.137],[.228,.159],[.224,.165],[.205,.165],[.202,.156],[.191,.069],[.136,.032],[.017,.017],[0,.017]],55,58);
      g.disc(K.brass,51.642,.843,zz,.028,.006);
      rod(g,K.metal,V(51.349,.82,zz),V(51.349,1.113,zz),.019);
      rod(g,K.metal,V(51.34,1.094,zz),V(51.583,1.094,zz),.015);
      rod(g,K.metal,V(51.573,1.093,zz),V(51.573,1.056,zz),.015);
      rod(g,K.metal,V(51.346,1.035,zz-.06),V(51.346,1.035,zz+.05),.022);
    }
    SerraSuite.vase(g,51.547,.823,z+.157,.233,368);
    g.box(K.smoke,51.718,.841,z-.199,.227,.031,.259,.007);
    g.disc(K.white,51.721,.891,z-.207,.061,.074);
    for(let i=0;i<2;i++){
      const h=.864+.079*i,X=51.612-.009*i;
      g.box(K.linen,X,h,38.692,.462,.081,.302,.036,.5,4);
      for(const dz of [-.098,.098])line(g,K.seam,[V(X-.172,h+.041,38.692+dz),V(X+.182,h+.041,38.692+dz),V(X+.222,h+.026,38.692+dz),V(X+.232,h,38.692+dz)],.002,.52);
      g.box(K.seam,X+.231,h,38.692,.003,.003,.237,.001,.5);
    }
  }
  function wet(g){
    const [x,z,w,d]=shower;
    g.box(K.slate,x,.03,z,w,.038,d,.01);
    wall(g,K.slate,58.65,35.205,58.729,37.823,.019,3.564);
    wall(g,K.slate,57.22,35.199,58.75,35.25,.011,3.561);
    for(let i=0;i<16;i++)g.box(K.woodY,58.693,1.784,37.911+i*.174,.072,3.526,.078,.006,i);
    g.box(K.metal,58.638,1.449,36.47,.043,.686,1.09);
    g.box(K.oak,58.536,1.103,36.47,.237,.038,1.11);
    for(let i=0;i<3;i++)lathe(g,K.clay,58.519,1.123,36.313+i*.134,[[0,0],[.042,0],[.042,.156],[.017,.19],[.018,.22],[0,.22]],i,20);
    rod(g,K.metal,V(x,3.57,z),V(x,2.37,z),.022);
    g.disc(K.metal,x,2.355,z,.245,.027);
    g.disc(K.brass,x,2.34,z,.238,.006);
    g.disc(K.slate,x,2.337,z,.224,.004);
    for(let k=1;k<=4;k++)for(let j=0;j<k*6;j++){
      const a=j*PI/(k*3);
      g.disc(K.metal,x+k*.05*Math.cos(a),2.331,z+k*.05*Math.sin(a),.006,.009);
    }
    for(const t of [-1,1]){
      g.disc(K.metal,58.605,1.527,z+t*.12,.073,.087,V(1,0,0));
      g.disc(K.brass,58.558,1.527,z+t*.12,.062,.012,V(1,0,0));
    }
    g.box(K.metal,x,.05,35.48,1.233,.006,.064,.002);
    g.box(K.slate,x,.054,35.48,1.202,.004,.049,.001);
    g.box(K.metal,57.253,1.303,35.286,.044,2.595,.047);
    for(const a of [57.245,58.698])g.box(K.metal,a,1.293,37.791,.047,2.564,.046);
    g.box(K.metal,x,2.561,37.792,w,.032,.034);
    // The WC and wash ledge remain to the east of the path.
    g.box(K.stone,58.527,.568,38.612,.285,1.118,1.309,.012);
    g.box(K.metal,58.371,.931,38.603,.022,.161,.243,.007);
    g.box(K.white,58.116,.299,38.589,.61,.286,.405,.14,0,10);
    g.box(K.white,58.103,.456,38.589,.626,.041,.407,.019,0,8);
    g.box(K.cedar,58.379,.528,39.997,.574,.494,1.197,.013);
    g.box(K.stone,58.379,.799,39.997,.574,.043,1.204,.008);
    SerraSuite.bowl(g,58.355,.822,39.991,.217,709);
    rod(g,K.metal,V(58.58,.831,40),V(58.58,1.083,40),.024);
    rod(g,K.metal,V(58.58,1.066,40),V(58.361,1.066,40),.018);
  }
  const finish=`
    vec2 floorPoint=p.xz+vec2(.772,-1.021)*p.y;
    float screen=floorPoint.x+.72*(floorPoint.y-40.71);
    float sun=S((screen-51.4)*4.)*S((55.11-screen)*5.);
    float fins=1.-.61*edge(.1128*(fract((screen-51.448)/.1128+.5)-.5),.031,.019+fwidth(screen));
    float shafts=sunny(p)*(.21+.79*S(2.13*f(floorPoint*.369).g+.76*f(floorPoint*.75).r-.822));
    float lit=.79*shafts*(fins*sun+S((screen-55.61)*6.)*S((57.38-screen)*5.));
    float fall=exp(-.234*max(0.,40.67-p.z));
    light=day*(.53+.133*N.y+.485*fall+lit*(.129+2.063*sat(dot(N,normalize(vec3(.617,1.,.926))))));
    occ*=ao(3.574-p.y,.286,.327)*ao(min(abs(p.x-51.18),abs(p.x-58.77)),.17,.301);
    if(k==0.){
      // B2. This pass also draws the plaster in the vanity mirror.
      c*=vec3(${SerraSurvey.riverStone})/vec3(${SerraSurvey.chalk});
      occ*=ao(p.y,.314,.423);light+=lamp*.363*spot((p-vec3(51.231,2.553,39.962))*vec3(.6,.92,1.73));
    }
    if(k==1.||k==18.||k==23.){
      vec2 v=uv*vec2(.83333,1.667);
      vec2 grout=abs(fract(v+.5)-.5);
      float join=min(grout.x,grout.y);
      if(p.y<.076||p.x>58.62)c*=.742+.275*smoothstep(0.,.003+fwidth(join),join);
      if(k==23.&&id>50.)c*=.318;
      // The slab under the tub is charcoal. Honed, it keeps only a trace of the paper wall, or it turns beige.
      if(k==23.){coat=.010;rough=.72;if(p.y<.05)c*=vec3(.605,.655,.745);
        // The basins are cast stone, waxed: the lip catches the paper wall and the side keeps a soft sheen.
        if(id>50.&&p.y>.8){coat=.038;rough=.40;c*=1.+.85*smoothstep(.30,.85,N.y);}}
      c*=.772+.384*f(uv*2.742).g; spec=.086+.118*grit.b;
    }
    if(k==3.&&p.z>39.2){
      float end=S((abs(p.x-52.649)-1.033)*364.)*S((abs(p.z-39.983)-.504)*301.);
      float alternating=mod(floor(id+.1),2.);
      float exposed=mix(alternating,1.-alternating,abs(N.x));
      c*=(.79+.075*grit.b+.058*sin(id*24.56))*(1.-.51*end*exposed);
      light*=.93-.205*S((p.y-.51)*4.);
      occ*=ao(.69-p.y,.039,.173);
    }
    if((k==3.||k==28.)&&p.z<39.2&&p.x<52.1){
      c*=vec3(.199,.171,.164)*(.55+.19*sat(N.x));coat*=.22;    // (dark drawers: a trace of the window, not a wash of it)
      occ*=ao(.767-p.y,.054,.29);
      // One veneer cut through each bank of drawers, so the figure runs on from the upper front to the lower.
      c*=1.06+.46*boardGrain(vec2(p.z+.37*floor(id),p.y*.92+.013*floor(id)),floor(id)*.31+.2).x;
    }
    if(k==19.&&p.z>40.6){c*=vec3(.407,.378,.353);occ*=ao(1.707-abs(p.y-1.78),.095,.39);}
    if(k==18.&&id==44.){c*=1.17;spec=.183;}
    if(k==16.)spec=.156;
    if(k==5.)c*=.71+.34*grit.r;
    if(k==20.)c*=.67;
    if(k==27.)c*=.76+.14*N.y;
    if(k==18.&&p.y>.81&&p.y<.84&&N.y>.75){
      occ*=ao(length(p.xz-vec2(51.642,38.052))-.213,.085,.632)*ao(length(p.xz-vec2(51.642,36.362))-.213,.085,.632);
      occ*=ao(length(p.xz-vec2(51.547,37.358))-.054,.056,.516);
    }
    if(k==0.)occ*=ao(boxD(p.zy-vec2(39.943,2.007),vec2(.451,.771)),.071,.42);
    if(k==24.){
      float tr=texture2D(boughs,vec2(.19*(p.x-51.24)+.07,.146+.206*p.y),1.583).r;
      float tree=abs(p.x-52.09-.53*sin(p.y*.874)-.23*p.y);
      vec3 fibre=paper(p.xy);
      float shade=(.188+.88*tr)*(.336+.664*S(tree*5.21))*(.58+.36*f(uv*.342).g+.12*f(uv*1.65).r);
      glow=vec3(2.673,1.995,1.037)*shade*(.722+.442*fibre.x-.295*fibre.y);
      c=vec3(.063,.077,.038);
      if(V.z>0.)glow*=.407;
    }
    if(k==6.)c*=.75;
    if(k==14.)glow=lamp*2.8;
    if(k==25.){
      vec2 dv=p.xz-vec2(51.934,39.962);float d=length(dv);
      float fp=fwidth(d),fade=1.-smoothstep(.019,.057,fp);
      vec2 ripple=.179*fade*cos(67.4*d-6.283185*second)*exp(-2.41*d)*dv/(d+.0003);
      // A bath being filled: rings from the stream, and under them a slow swell that never lines up with itself. (Two
      // straight waves stood here. With the slats mirrored in them they made a checkerboard.)
      vec2 swell=.0062*vec2(cos(9.1*p.x+5.3*p.z+6.283185*second),.58*cos(9.1*p.x+5.3*p.z+6.283185*second))
        +.0048*vec2(-.52*cos(7.7*p.z-4.1*p.x+6.283185*second+1.3),cos(7.7*p.z-4.1*p.x+6.283185*second+1.3))
        +.0050*vec2(cos(19.*p.x-13.*p.z-6.283185*second+2.1),-.68*cos(19.*p.x-13.*p.z-6.283185*second+2.1))
        +.011*(vec2(tmNoise(p.xz*6.3+4.),tmNoise(p.xz*5.9+31.))-.5);
      vec3 normal=normalize(vec3(ripple.x+swell.x,1.,ripple.y+swell.y));
      vec3 ref=reflect(-V,normal);
      float fr=.02+.98*pow(1.-sat(dot(V,normal)),5.);
      float reach=clamp((40.682-p.z)/max(.01,ref.z),0.,4.);
      float at=p.x+ref.x*reach;
      float grate=1.-.81*edge(mod(at-51.448+.0564,.1128)-.0564,.032,.011+fwidth(at));
      grate*=smoothstep(.11,.62,ref.z);
      float edgeWet=min(1.042-abs(p.x-52.649),.51-abs(p.z-39.983));
      fr*=.58+.42*sat(ref.z);
      // Look down through the water at the boards of the tub: bend the ray, find the floor or a side, and let half a metre
      // of water take the red out of it. (One flat green stood here, under so much reflection that the bath read as milk.)
      vec3 down=refract(-V,normal,.752);
      vec2 centre=vec2(52.649,39.983),in_=p.xz-centre,wall_=(sign(down.xz)*vec2(1.042,.51)-in_)/(down.xz+sign(down.xz)*1e-4);
      float bed=.52/max(.05,-down.y),walk=min(bed,min(wall_.x,wall_.y));
      vec3 hit=vec3(in_.x,0.,in_.y)+down*walk;
      bool low=bed<=min(wall_.x,wall_.y);
      float across=low?hit.z/.128:hit.y/.128,gapW=max(.012,fwidth(across)*.8);
      float joint=1.-smoothstep(0.,gapW,abs(fract(across)-.5));
      vec3 board=vec3(.60,.415,.235)*(.88+.16*tmNoise(vec2(hit.x*3.1,(low?hit.z:hit.y)*61.)+floor(across)*5.))*(1.-.30*joint);
      vec3 under=board*exp(-walk*vec3(.46,.31,.66))*(low?.86:.62+.30*sat(1.+hit.y*2.));
      float web=pow(sat(1.-abs(sin(hit.x*13.+2.1*sin(hit.z*9.+6.283185*second))*sin(hit.z*15.-1.7*sin(hit.x*8.-6.283185*second)))),7.);
      under*=.86+.34*web*float(low);
      vec3 mirrored=vec3(1.02,.80,.50)*(.30+.62*grate);
      c=vec3(0.);
      glow=mix(under*1.05,mirrored,fr*.80)*ao(edgeWet,.030,.42);
      glow+=vec3(.050,.066,.052)*exp(-3.1*d)*(.53+.46*cos(67.4*d-6.283185*second));
      spec=.0;occ=1.;glow+=day*pow(sat(dot(ref,normalize(vec3(-.39,.3,.85)))),72.)*1.4;
    }
    if(k==29.){c=vec3(.644,.711,.624);spec=.46;glow=day*(.137+.137*cos(p.y*91.+second*6.283185));}
  `;
  function lookingGlass(root,surface,compact){
    const [x,z,h,w,H]=mirror,rt=new T.WebGLRenderTarget(compact?384:1536,compact?192:768,{type:T.HalfFloatType,samples:4});
    const gallery=new T.Scene();gallery.position.copy(root.position);
    gallery.background=new T.Color(.533,.422,.283);
    for(const m of root.children)gallery.add(m.clone());
    const g=new Batch();
    g.add(new T.PlaneGeometry(w,H).rotateY(PI/2),K.glass,0,x,h,z);
    const m=g.mesh(new T.ShaderMaterial({uniforms:{image:{value:rt.texture},phase:surface.uniforms.phase},
      vertexShader:surface.vertexShader,fragmentShader:`
      varying vec3 p;varying vec4 tag;uniform sampler2D image;uniform float phase;
      ${SerraSurvey.field}
      void main(){
        vec3 c=texture2D(image,vec2(1.-tag.z,tag.w)).rgb*vec3(.813,.847,.833)+.013;
        gl_FragColor=surveySurface(c,surveyFront(p-vec3(56.,.05,35.),phase,10.5));
      }`}),'B1 | Basin mirror');
    root.add(m);
    const camera=new T.PerspectiveCamera(),last=V(-20,-20,-20),eye=V(0,0,0);
    const clip=new T.Frustum(),vp=new T.Matrix4();
    const bounds=new T.Box3(V(x-30-.003,h-H/2,z-24-w/2),V(x-30+.003,h+H/2,z-24+w/2));
    const active=typeof location==='undefined'||new URLSearchParams(location.search).get('mirror')!=='off';
    return (ctx,s)=>{
      m.visible=active&&s>2944&&s<3370;
      if(!m.visible||surface.uniforms.phase.value<.309)return;
      ctx.camera.updateMatrixWorld();
      clip.setFromProjectionMatrix(vp.multiplyMatrices(ctx.camera.projectionMatrix,ctx.camera.matrixWorldInverse));
      if(!clip.intersectsBox(bounds))return;
      eye.copy(ctx.camera.position);eye.x+=30;eye.z+=24;
      const d=eye.x-x;
      if(d<.04||eye.distanceToSquared(last)<.00000001)return;
      last.copy(eye);camera.position.set(x-d-30,eye.y,eye.z-24);camera.rotation.y=-PI/2;camera.updateMatrixWorld();
      camera.projectionMatrix.makePerspective(z-w/2-eye.z,z+w/2-eye.z,h+H/2-eye.y,h-H/2-eye.y,d,48);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      const r=ctx.renderer,t=r.getRenderTarget();
      try{r.setRenderTarget(rt);r.clear();r.render(gallery,camera)}
      finally{r.setRenderTarget(t)}
    }
  }
  function create(RU,compact,stock){
    const root=new T.Group(),g=new Batch(),b=new Batch(),v=new Batch(),f=new Batch();
    root.position.set(-30,0,-24);room(g);timber(b);wash(v);wet(f);
    const surface=make(RU,compact,stock,{name:'B1 | Honed basalt',seen:{panes:[{axis:'z',at:40.7,u:[51.4,55.02],v:[.1,3.42],gain:1.0,tint:[1,.86,.62],low:.75},{axis:'z',at:40.75,u:[55.6,57.35],v:[.02,3.],gain:1.35}]},rect:[51,35,8,6],slope:[.772,-1.021],
      origin:[56,.05,35,10.5],shade:[b,v,f],finish,art:brush()});
    for(const [piece,name] of [[g,'Basalt and screen'],[b,'Hinoki'],[v,'Vanity'],[f,'Shower']])root.add(piece.mesh(surface,'B1 | '+name));
    const glass=new Batch();
    glass.box(K.glass,58,1.279,37.8,1.429,2.532,.009);
    glass.box(K.glass,57.253,1.282,35.969,.008,2.537,1.407);
    const window=glass.mesh(new T.ShaderMaterial({uniforms:surface.uniforms,vertexShader:surface.vertexShader,transparent:true,depthWrite:false,
      blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
      fragmentShader:`varying vec3 p,n;uniform float phase;
      ${SerraSurvey.field}
      void main(){
        vec3 V=normalize(cameraPosition+vec3(30.,0.,24.)-p);
        float fr=pow(1.-abs(dot(V,normalize(n))),3.);
        float d=surveyFront(p-vec3(56.,.05,35.),phase,10.5);
        gl_FragColor=vec4(.469,.548,.529,(.085+fr*.379)*(1.-smoothstep(-.41,.33,d)));
      }`}),'B1 | Glazing');
    window.renderOrder=4;window.userData.noPrepass=true;root.add(window);
    return {root,reflect:lookingGlass(root,surface,compact),update(s,value,t){
      surface.uniforms.phase.value=value;surface.uniforms.second.value=(t*.692)%1;
    }};
  }
  host.SerraOnsen={create};
})(globalThis);
