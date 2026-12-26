// L2 | Smoke and silk. All wardrobe modules open onto the 1.4 m aisle.
(function(host){
  'use strict';
  const T=host.THREE,{Batch}=SerraEntry,{K,make}=SerraInterior;
  const {rod,lathe,wall,line}=SerraLiving.tools,P=SerraDressingPlan;
  const V=(...p)=>new T.Vector3(...p);
  function build(body,stock,glass,compact){
    const hang=SerraTailor(stock,compact);
    const shelf=(x,z,w,d,h,lit=false)=>{
      body.box(K.cedar,x,h,z,w,.034,d,.004,h);
      if(lit)body.box(K.light,x,h-.021,z+(z<33?.157:-.157),w-.047,.006,.013);
    };
    // Sculpted cross sections, with the last rings returning inside the opening.
    function loft(k,id,rows,form){
      const n=compact?20:32,geo=new T.PlaneGeometry(1,1,n,rows.length-1),pos=geo.attributes.position;
      rows.forEach((row,i)=>{
        for(let j=0;j<=n;j++)pos.setXYZ(i*(n+1)+j,...form(row,2*Math.PI*j/n));
      });
      geo.computeVertexNormals();
      const norm=geo.attributes.normal;
      for(let i=0;i<rows.length;i++){
        const a=i*(n+1),v=V().fromBufferAttribute(norm,a).add(V().fromBufferAttribute(norm,a+n)).normalize();
        for(const j of [a,a+n])norm.setXYZ(j,v.x,v.y,v.z);
      }
      stock.add(geo,k,id,0,0,0);
    }
    function pair(x,z,y,s,id){
      for(const side of [-1,1]){
        const start=stock.p.length;
        const boot=id===2&&y>.45;
        const section=([h,w,r,c],a)=>{
          const v=Math.cos(a),u=Math.sin(a),t=c+r*v;
          return [u*w*(1+.101*v)+side*.006*(1-v*v),h+Math.max(0,t-.11)*.207,t];
        };
        loft(K.metal,1,[[.001,.002,.002,0],[.002,.059,.149,0],[.017,.061,.153,0],[.023,.06,.151,0],[.024,0,0,0]],section);
        loft(K.leather,id,[[.019,.059,.148,0],[.04,.058,.143,0],[.054,.054,.137,-.004],
          [.073,.051,.102,-.033],[.099,.049,.082,-.057],...(boot?[[.153,.054,.067,-.068],[.198,.053,.067,-.068],[.202,.049,.061,-.068],[.195,.046,.057,-.068]]:[[.105,.041,.079,-.056],[.096,.036,.073,-.057]]),[.055,.032,.069,-.057],[.048,0,0,-.057]],section);
        stock.add(new T.SphereGeometry(.034,16,8).scale(1,.14,2),K.ink,0,0,.061,-.057);
        line(stock,K.seam,Array.from({length:24},(_,i)=>V(...section([.021,.06,.151,0],i*Math.PI/12))),.0015,0,32,5,true);
        if(boot){
          line(stock,K.leather,[V(0,.188,-.132),V(0,.225,-.127),V(0,.194,-.115)],.006,2,10);
          line(stock,K.seam,[V(-.048,.093,-.038),V(-.05,.144,-.035),V(-.052,.194,-.05)],.002);
        }else if(id%2){
          for(let j=0;j<4;j++){
            const v=.022+.012*j,h=.103-.007*j;
            for(const d of [-1,1])rod(stock,K.white,V(d*.026,h,v),V(-d*.026,h-.006,v+.012),.0019,.0019,1,5);
          }
        }else{
          line(stock,K.leather,[V(-.045,.068,.039),V(0,.093,.041),V(.045,.068,.039)],.008,id,10);
          rod(stock,K.brass,V(-.02,.099,.042),V(.02,.099,.042),.003);
        }
        SerraLiving.tools.turn(stock,start,x+.094*side,y,z+s*(.041+.017*side),(s<0?Math.PI:0)+.072*side+(id-1)*.316);
      }
    }
    function bag(x,z,y,s,id){
      const start=stock.p.length;
      const curve=v=>Math.sign(v)*Math.pow(Math.abs(v),.58);
      loft(K.leather,id,[[0,.02,.02],[.004,.176,.076],[.023,.196,.087],[.149,.183,.08],[.216,.153,.056],[.229,.151,.046],[.224,.143,.04],[.034,.134,.037]],([h,w,d],a)=>{
        const u=curve(Math.sin(a)),v=curve(Math.cos(a));
        return [x+w*u,y+h-.014*(1-u*u)*h*h*18,z+v*d*(1-.069*Math.cos(a*6+h*11))];
      });
      for(const side of [-1,1]){
        const at=z+side*.057;
        line(stock,K.leather,[V(x-.091,y+.198,at),V(x-.072,y+.318,at),V(x,y+.346,at),V(x+.072,y+.318,at),V(x+.091,y+.198,at)],.009,id,20);
        for(const a of [-1,1])stock.disc(K.brass,x+a*.091,y+.195,z+side*.07,.008,.014,V(0,0,1));
      }
      stock.box(K.brass,x,y+.166,z+s*.076,.04,.021,.011,.004);
      const scale=.895+.105*Math.sin(x*8);
      for(let i=start;i<stock.p.length;i+=3){
        stock.p[i]=x+scale*(stock.p[i]-x);
        stock.p[i+1]=y+scale*(stock.p[i+1]-y);
      }
    }
    function hat(x,z,y,id){
      lathe(stock,K.linen,x,y,z,[[0,.006],[.182,.004],[.207,.012],[.209,.019],[.139,.024],[.103,.033],[.096,.104],[.079,.126],[.047,.13],[0,.117]],id,36);
      lathe(stock,K.leather,x,y,z,[[.104,.034],[.102,.06]],2,32);
    }
    function packs(x,z,y,w,n,tone){
      const s=z<33?1:-1;
      for(let i=0;i<n;i++){
        const h=y+.047+i*.089,X=x+.012*Math.sin(i*9+x),start=stock.p.length;
        const k=i===n-1?(tone+1)%5:tone;
        const geo=new T.BoxGeometry(2,2,2,10,4,8),pos=geo.attributes.position;
        for(let j=0;j<pos.count;j++){
          const u=pos.getX(j),v=pos.getY(j),a=pos.getZ(j);
          const edge=Math.pow(Math.abs(a),6),end=Math.pow(Math.abs(u),6);
          pos.setXYZ(j,u*w*.49*(1-.08*edge-.063*v*v)+.006*Math.sin(5*a+X),
            .047*v*(1-.45*edge-.31*end)+.004*Math.cos(8*u+i)*edge,
            a*(.189-.024*v*v-.019*end)+.006*Math.cos(8*u+i));
        }
        geo.computeVertexNormals();stock.add(geo,K.linen,k,0,0,0);
        line(stock,K.seam,[V(-w*.44,0,.158),V(-w*.34,.001,.184),V(-.03,.004,.193),V(w*.32,-.005,.188),V(w*.451,-.001,.164)],.003,k);
        if(i===n-1)stock.add(new T.TorusGeometry(.061,.011,6,20).rotateX(Math.PI/2),K.cloth,k,0,.045,-.093);
        SerraLiving.tools.turn(stock,start,X,h,z,(s<0?Math.PI:0)+.077*Math.sin(x+i));
      }
    }
    for(const [u,z,w,d,n] of P.cases){
      const s=z<33?1:-1,front=z+s*d/2;
      body.box(K.metal,u,.076,z,w-.088,.124,d-.108);
      body.box(K.smoke,u,1.629,z-s*(d-.033)/2,w,2.988,.036);
      shelf(u,z,w,d,.149);shelf(u,z,w,d,3.111);
      for(let j=0;j<=n;j++)body.box(K.smoke,u+(w-.039)*(j/n-.5),1.632,z,.039,2.989,d,.003,j);
      for(let j=0;j<n;j++){
        const x=u-w/2+w*(j+.5)/n,b=w/n-.047;
        const clothes=s>0&&[0,2,3,5].includes(j);
        shelf(x,z,b,d,2.517,true);
        const offset=(j%2?1:-1)*b*.18;
        if(j%2)hat(x+offset,z,2.535,j%3);
        else bag(x+offset,z,2.535,s,j%3);
        if(b>.94)j%2?bag(x-b*.232,z,2.535,s,1):hat(x+b*.22,z,2.535,0);
        if(clothes){
          rod(body,K.brass,V(x-b/2,2.326,z),V(x+b/2,2.326,z),.014);
          for(let i=0;i<6;i++){
            const type=['coat','jacket','shirt','dress','jacket','shirt'][(i+j)%6];
            hang(x+(i-2.54)*.166,z,2.323,type,(i>=2&&i<5&&j===2?0:(i+j)%5),919+74*i+j);
          }
          shelf(x,z,b,d,.847,true);
          pair(x-.243,z,.167,s,j%3);pair(x+.19,z,.167,s,(j+1)%3);
          shelf(x,z,b,d,.475,true);
          packs(x-.211,z,.494,b*.421,3,3);
          pair(x+.225,z,.493,s,(j+2)%3);
        }else{
          for(let q=0;q<3;q++){
            const y=.302+.288*q;
            body.box(K.smoke,x,y,z,b-.009,.28,d-.091,.006,q);
            body.box(K.brass,x,y+.11,front-s*.051,b*.57,.009,.046,.003);
          }
          for(const y of [1.032,1.568,2.059])shelf(x,z,b,d,y,y>1.1);
          for(const [i,y] of [1.057,1.591,2.082].entries()){
            if(j===n-1&&s<0&&u<55&&i===0){
              stock.box(K.metal,x,y,z,.678,.027,.312,.006);
              for(let k=0;k<4;k++){
                const h=[.121,.184,.155,.077][k];
                lathe(stock,k===3?K.brass:K.clay,x-.232+.143*k,y+.013,z,[[0,0],[.049,0],[.052,.016],[.052,h-.03],[.031,h-.011],[.024,h],[0,h]],k,20);
                stock.disc(k%2?K.metal:K.brass,x-.232+.143*k,y+h+.027,z,.027,.035);
              }
            }else if(i===1&&s<0&&j===n-1&&u<55){
              SerraSuite.vase(stock,x-.21,y,z,.194,284);packs(x+.204,z,y,.417,2,0);
            }else{
              const shift=b>.92?b*.219:0;
              if(i===0)pair(x-shift,z,y,s,j%3);
              else if(i===2&&j%2)bag(x-shift,z,y,s,(j+1)%3);
              else if(i===2)hat(x-shift,z,y,0);
              else packs(x-shift,z,y,b>.92?.407:.379,3,(i+j)%4);
              if(shift){
                if(i===0)pair(x+shift,z,y,s,(j+1)%3);
                else if(i===2)bag(x+shift,z,y,s,j%3);
                else packs(x+shift,z,y,.41,2,i);
              }
            }
          }
        }
        for(const side of [-1,1]){
          const X=x+side*b*.25;
          glass.add(new T.PlaneGeometry(b*.498,2.938),K.glass,side,X,1.625,front+s*.008);
          for(const a of [-1,1])body.box(K.metal,X+a*(b*.248-.008),1.626,front+s*.012,.018,2.977,.028,.003);
          body.box(K.brass,x+side*.036,1.362,front+s*.029,.009,.302,.026,.004);
        }
      }
    }
    const [x,z,w,d]=P.rug;
    stock.box(K.rug,x,.029,z,w,.029,d,.009);
    for(const s of [-1,1])stock.box(K.seam,x,.044,z+s*(d/2-.019),w-.012,.003,.009);
    const [a,b]=P.seat;
    lathe(stock,K.metal,a,.035,b,[[0,0],[.264,0],[.286,.103],[0,.103]]);
    lathe(stock,K.linen,a,.072,b,[[0,0],[.289,0],[.313,.025],[.319,.211],[.316,.242],[.299,.262],[.315,.278],[.319,.319],[.296,.358],[.233,.371],[0,.376]],1,48);
    const trim=new T.TorusGeometry(.309,.006,6,52).rotateX(Math.PI*.5);
    stock.add(trim,K.seam,1,a,.413,b);
  }
  const finish=`
    float inset=abs(p.z-33.5)-.686;
    float lit=S(inset*14.);
    float y=p.y;
    float strip=exp(-abs(2.474-y)*2.314);
    float rack=max(step(33.5,p.z),step(3.,floor((p.x-51.26)/1.23)+.17)*step(57.39,p.x));
    float down=sat(.6+.4*N.y);
    float mid=rack*(exp(-abs(y-2.)*4.4)+exp(-abs(y-1.516)*4.4));
    float end=S((p.x-54.97)/.933)*S((57.19-p.x)/1.2);
    float shaft=S((p.x+.38*(p.z-34.9)-54.42)*2.36)*S((56.98-p.x-.42*(p.z-34.9))*2.01);
    float tree=.15+.85*S(2.*f(p.xz*.74).r+1.3*f(.291*p.xz).b-1.14);
    vec3 honey=vec3(1.,.639,.327);
    light=day*(.364+.119*N.y+.19*end)+honey*(.158+lit*(strip*3.31+1.72*mid)*down);
    if(k==1.||k==9.||k==20.){
      light+=day*(sunny(p)*shaft*tree*1.828);
      if(k==9.||k==20.)c*=vec3(.097,.143,.229);
    }
    if(k==4.||k==28.){c*=.624;occ*=.783+.217*down;}
    if(k==8.||k==7.){
      c*=id<.5?vec3(1.346,1.526,1.716):id<1.5?vec3(.57,.527,.488):id<2.5?vec3(.085,.094,.112):id<3.5?vec3(.183,.212,.268):vec3(.864,.95,1.04);
      c*=.774+.226*sat(.48+.44*N.y+.32*N.z);
      spec=.087*rim;
      occ=max(occ,.73);
    }
    if(k==17.){
      c=(id<.5?vec3(.281,.103,.043):id<1.5?vec3(.451,.296,.16):vec3(.043,.037,.032))*(.712+.34*grit.g);
      light+=day*(.37+.277*sat(N.y));spec=.162;occ=max(.61,occ);
    }
    if(k==27.&&p.y<1.29)light+=vec3(.53);
    if(k==14.)glow=lamp*3.916;
    if(k==0.){occ*=ao(p.y,.147,.48)*ao(3.56-p.y,.24,.46);light+=honey*.778*spot((p-vec3(58.74,1.52,33.5))*vec3(2.,.64,1.62));}
    if(k==2.)occ*=ao(1.54-abs(p.z-33.5),.469,.518);
    if(k==16.)spec=.028;
    if(k==8.)light+=honey*(.472+.34*sat(N.z));
    if(k==5.){spec=.399;c*=.426;}
    if(k==0.&&p.x>58.51)glow+=.395*honey*exp(-abs(boxD(p.zy-vec2(33.5,1.529),vec2(.429,1.416)))*9.);
    if(k==7.&&p.x>57.24&&p.y<.52)light*=.743+.38*sat(N.y);
    if(k==12.)c=vec3(.761,.573,.354);
  `;
  function pane(stock,mat){
    return new T.ShaderMaterial({name:'L2 | Smoked glass',uniforms:mat.uniforms,transparent:true,
      side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
      blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
      blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,vertexShader:mat.vertexShader,
      fragmentShader:`uniform float phase;varying vec3 p;
      ${SerraSurvey.field}
      void main(){
        vec3 V=normalize(cameraPosition+vec3(30.,0.,24.)-p);
        vec3 r=reflect(-V,vec3(0.,0.,1.));
        vec2 q=p.xy+r.xy*1.424/max(.012,abs(r.z));
        float bar=smoothstep(.02,.038,abs(fract((q.x-51.22)/.602)-.5));
        float amber=exp(-abs(q.y-2.496)*98.)*step(51.2,q.x)*step(q.x,58.71);
        float sky=smoothstep(54.91,55.3,q.x)*(1.-smoothstep(56.83,57.03,q.x))*step(q.y,2.99)*step(0.,q.y);
        float glint=pow(1.-abs(V.z),4.);
        float mask=1.-smoothstep(-.62,.68,surveyFront(p-vec3(51.,.05,33.5),phase,9.));
        vec3 c=vec3(.017,.012,.009)+vec3(.159,.098,.059)*glint+bar*vec3(1.,.62,.29)*amber+.096*sky;
        gl_FragColor=vec4(c,mask*(.155+.318*glint+.022*sky));
      }`});
  }
  // View through the bronze frame, rendered only from inside the aisle.
  // An off-axis frustum spans the mirror, with the near cut at its plane.
  function reflection(root,mat,compact,suite){
    const rt=new T.WebGLRenderTarget(compact?128:256,compact?384:768,{type:T.HalfFloatType,depthBuffer:true,samples:4});
    const surface=new T.ShaderMaterial({uniforms:{image:{value:rt.texture},phase:mat.uniforms.phase},
      vertexShader:mat.vertexShader,fragmentShader:`
      varying vec3 p;varying vec4 tag;uniform sampler2D image;uniform float phase;
      ${SerraSurvey.field}
      void main(){
        vec3 c=texture2D(image,vec2(1.-tag.z,tag.w)).rgb*vec3(.78,.62,.49)+.023;
        gl_FragColor=surveySurface(c,surveyFront(p-vec3(51.,.05,33.5),phase,9.));
      }`});
    const X=58.661;
    const scene=new T.Scene();scene.background=new T.Color(.569,.442,.342);
    for(const o of root.children)scene.add(o.clone());
    if(suite)for(const m of suite.children)scene.add(m.clone());
    // The reflection stops at the far wall of the bedroom.
    const far=new Batch();
    wall(far,K.plaster,41.11,32.11,41.191,40.839,0,3.582);
    scene.add(far.mesh(mat,'Reflected west plaster'));
    scene.position.copy(root.position);
    const pane=new Batch();pane.add(new T.PlaneGeometry(.818,2.762).rotateY(-Math.PI/2),K.glass,0,X,1.532,33.5);
    const m=pane.mesh(surface,'L2 | Bronze looking glass');root.add(m);
    const vc=new T.PerspectiveCamera(),eye=new T.Vector3(),last=new T.Vector3(0,-10,0);
    return ({renderer,camera},s)=>{
      m.visible=s>2810&&s<2990;
      if(!m.visible||mat.uniforms.phase.value<.65)return;
      eye.copy(camera.position);eye.x+=30;eye.z+=24;
      const d=X-eye.x;
      if(d<.01||eye.distanceToSquared(last)<.00000001)return;
      last.copy(eye);
      vc.position.set(X+d-30,eye.y,eye.z-24);vc.rotation.y=Math.PI/2;
      vc.updateMatrixWorld();
      vc.projectionMatrix.makePerspective(eye.z-33.909,eye.z-33.091,2.913-eye.y,.151-eye.y,d,32);
      vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
      const old=renderer.getRenderTarget();
      try{renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,vc)}
      finally{renderer.setRenderTarget(old)}
    };
  }
  function create(RU,compact,stock,suite){
    const g=new Batch(),f=new Batch(),items=new Batch(),glass=new Batch();
    wall(g,K.floor,51.048,32.149,58.794,34.858,-.022,.015);
    wall(g,K.ceiling,51.137,32.16,58.794,34.864,3.568,3.594);
    wall(g,K.plaster,58.737,32.162,58.78,34.842,0,3.574);
    g.box(K.brass,58.697,1.529,33.5,.067,2.848,.889,.024,0,4);
    for(const z of [33.072,33.928])g.box(K.metal,58.659,1.532,z,.029,2.781,.018,.006);
    for(const y of [.139,2.919])g.box(K.metal,58.659,y,33.5,.031,.019,.871,.006);
    wall(g,K.plaster,51.151,34.793,54.995,34.846,0,3.572);
    wall(g,K.plaster,57.003,34.799,58.743,34.85,0,3.572);
    wall(g,K.plaster,55,34.8,57,34.877,2.992,3.579);
    for(const x of [54.967,57.033])g.box(K.cedar,x,1.498,34.796,.059,2.981,.169,.004);
    wall(g,K.plaster,51.151,32.161,58.774,32.207,0,3.576);
    build(f,items,glass,compact);
    const surface=make(RU,compact,stock,{name:'L2 | Wardrobe',rect:[51,32,8,3],slope:[-.442,-.542],origin:[51,.05,33.5,9],shade:[f,items],finish});
    const root=new T.Group();root.position.set(-30,0,-24);
    root.add(g.mesh(surface,'L2 | Aisle'),f.mesh(surface,'L2 | Oak'),items.mesh(surface,'L2 | Silk'));
    const windows=glass.mesh(pane(stock,surface),'L2 | Glass');
    windows.renderOrder=4;windows.userData.noPrepass=true;root.add(windows);
    return {root,reflect:reflection(root,surface,compact,suite),update(s,value){surface.uniforms.phase.value=value}};
  }
  host.SerraDressing={create};
})(globalThis);
