// W2 | Oak vault. All three cabinet runs are detailed in the same local
// coordinates. The backs sit at x=0 with the room at negative x.
(function(host){
  'use strict';
  const T=host.THREE,{Batch,random}=host.SerraEntry,{lathe,turn,rod}=host.SerraLiving.tools;
  const plan=host.SerraWinePlan, V=(x,y,z)=>new T.Vector3(x,y,z);
  const {PI,hypot,cos,sin}=Math;
  const FLOOR=0,SOFFIT=1,BOARD=2,FACE=3,FIN=4,LINER=5,SHADOW=6,STEEL=7,
    LIGHT=8,BRASS=9,STONE=10,SLAB=11,STAVE=12,CRYSTAL=13,WINE=14,
    FRAME=15,PANE=16,LIP=17;
  function run(g,bottles,wall,R){
    const [x,z,rotation,width,side]=wall;
    const {bay,shelves,soffit}=plan;
    const start=g.p.length, half=width/2,depth=.46;
    function board(k,a,b,y,h,front,back,r=0,id=R()){
      g.box(k,(front+back)/2,y+h/2,(a+b)/2,back-front,h,b-a,r,id);
    }
    // A six-sided extrusion. The back disappears into its liner and the
    // front carries two eased arrises. Use real dimensions for grain and AO.
    function reed(u,y,h,w,d,b,r){
      const id=R(),a=u-w/2,c=u+w/2;
      const profile=[[d+r,a],[b,a],[b,c],[d+r,c],[d,c-r],[d,a+r]];
      for(let i=0;i<6;i++){
        const [x,z]=profile[i],[xx,zz]=profile[(i+1)%6];
        const inv=1/hypot(xx-x,zz-z),nx=(zz-z)*inv,nz=(x-xx)*inv;
        const index=g.p.length/3;
        for(const [t,v] of [[x,z],[xx,zz]])for(const j of [y,y+h])
          g.point(t,j,v,nx,0,nz,FIN,id,(t-d)/(b-d),(v-u)/w);
        g.i.push(index,index+1,index+2,index+2,index+1,index+3);
      }
      for(const sign of [-1,1]){
        const index=g.p.length/3;
        for(const [x,z] of profile)g.point(x,sign===1?y+h:y,z,0,sign,0,FIN,id,(x-d)/(b-d),(z-u)/w);
        for(let i=1;i<5;i++){
          if(sign===1)g.i.push(index,index+i+1,index+i);
          else g.i.push(index,index+i,index+i+1);
        }
      }
    }
    // The inner corner belongs to the back wall. Stop at the adjoining
    // end panel so labels never disappear behind the return.
    const lo=-half+(side<0?depth:0),hi=half-(side>0?depth:0);
    const n=side?3:2,step=(hi-lo)/n;
    const intervals=side?Array.from({length:n},(_,i)=>[lo+i*step,lo+(i+1)*step]):[[lo,-bay],[bay,hi]];
    const rackPoints=new Set();
    function vintage(a,b,y,tilt,family,base=-.386){
      const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(0,rotation,-tilt,'YXZ'));
      m.setPosition(x+base*cos(rotation)+b*sin(rotation),y,z-base*sin(rotation)+b*cos(rotation));
      bottles.push([m,family,R(),a]);
    }
    // Two points of support under each tilted bottle are shared by a row.
    function flight(a,b,row){
      const y=shelves[row],count=side?8:17,spacing=(b-a-.054)/count;
      if(row)board(BOARD,a,b,y-.034,.034,-.45,-.014,.0028);
      // Two continuous round rails tangent to the base ring and to the
      // lower barrel. All the bottles on one support share its tilt.
      const family=R(),tilt=.555+.009*(family-.5),ct=cos(tilt),st=sin(tilt);
      const origin=-.386,heel=y+.039*st-.002*ct;
      const rail=(u,v,r,id)=>{
        const x=origin+u*ct+v*st,h=heel-u*st+v*ct;
        g.disc(STEEL,x,h,(a+b)/2,r,b-a,V(0,0,1),id);
      };
      rail(-.036,.002-.006,.006,.31);
      rail(.044+.008,.148,.008,.52);
      // A flat opal lens under a rebated oak nose. The ends die into
      // the two uprights and the thin dark reveal is visible at a rake.
      board(STEEL,a,b,y-.031,.012,-.459,-.449,.001,.36);
      if(row)board(LIP,a+.009,b-.009,y-.0295,.007,-.46,-.4585,.00035,.54);
      if(row)board(LIGHT,a+.014,b-.014,y-.037,.003,-.381,-.356,.0008,.46);
      for(let i=0;i<count;i++){
        const lot=R();
        vintage(0,a+.027+(i+.5)*spacing,heel,tilt,i%6===4?R():family*.945+.055*lot);
      }
    }
    function drawers(a,b){
      board(SHADOW,a,b,.062,.818,-.405,-.381);
      for(let i=0;i<2;i++){
        const y=.063+i*.406;
        board(FACE,a+.008,b-.008,y,.399,-.441,-.408,.004);
        const grip=.236*(b-a),c=(a+b)/2;
        const pocket=R(),edge=R();
        board(SHADOW,c-grip/2,c+grip/2,y+.302,.036,-.4425,-.44,.001,pocket);
        board(STEEL,c-grip/2,c+grip/2,y+.332,.007,-.464,-.44,.0014,edge);
        board(STEEL,c-grip/2,c+grip/2,y+.321,.013,-.464,-.46,.0013,edge);
      }
    }
    function bin(a,b){
      // Paired diagonals meet on the centre line. The vintages stored at
      // the bottom lie horizontally with their foils facing the glass.
      const w=b-a,h=.81,c=(a+b)/2,y=.467;
      board(LINER,a,b,.061,h,-.061,-.038);
      for(const u of [a,b])board(BOARD,u-.013,u+.013,0,.88,-.45,-.03,.002);
      board(BOARD,a,b,.047,.018,-.443,-.031,.001);
      for(const sign of [-1,1]){
        const first=g.p.length;
        g.box(BOARD,0,0,0,.337,hypot(h,w)-.012,.019,.002,R());
        turn(g,first,-.256,y,c,0,sign*Math.atan(w/h));
      }
      for(const sign of [-1,1]){
        for(const [u,v] of [[0,.26],[-.071,.354],[.063,.354]]){
          vintage(1,c+u,y+v*sign,-PI/2,R(),-.112-.026*R());
          const strap=sign<0&&v===.354?.004:.011;
          g.box(STEEL,-.185,y+v*sign-.044-strap/2,c+u,.252,strap,.047,0,.37);
        }
        for(const [u,v] of [[.137,.005],[.202,-.094],[.202,.087]]){
          vintage(1,c+sign*u,y+v,-PI/2,R(),-.103-.028*R());
          g.box(STEEL,-.185,y+v-.0495,c+sign*u,.252,.011,.047,0,.37);
        }
      }
    }
    board(SHADOW,-half,half,0,.062,-.365,-.016);
    board(LINER,-half,half,.924,soffit-.924,-.035,-.001);
    // Stop the low course either side of the two full height piers.
    // The short return in the recess takes the stone and the lower LED.
    if(side)board(BOARD,lo,hi,.881,.044,-.46,0,.004);
    else{
      const seed=R();
      for(const [a,b] of [[lo,-bay],[-bay+.258,bay-.258],[bay,hi]])
        board(BOARD,a,b,.881,.044,-.46,0,.004,seed);
    }
    if(side){
      // The end return covers the plaster where the cabinet meets the glazing.
      const u=side>0?lo:hi;
      board(BOARD,u-.014,u+.014,.02,3.552,-.452,-.009,.002);
    }
    board(BOARD,lo,hi,soffit-.044,.044,-.46,0,.003);
    for(const [a,b] of intervals){
      rackPoints.add(a);rackPoints.add(b);
      for(let i=0;i<4;i++)flight(a+.012,b-.012,i);
      board(LIGHT,a+.021,b-.021,soffit-.048,.004,-.414,-.389,0,.64);
      if(side)drawers(a,b);
      else{
        const edge=.546;
        bin(a+.012,a+edge);bin(b-edge,b-.012);
        drawers(a+edge+.012,b-edge-.012);
      }
    }
    for(const u of rackPoints){
      board(BOARD,u-.012,u+.012,side?0:.924,side?soffit-.044:soffit-.968,-.453,-.033,.0025);
    }
    if(!side){
      // Reveals and bottom return under a single unbroken vein cut.
      const reveal=bay-.258;
      board(STONE,-reveal,reveal,.925,soffit-.964,-.198,-.08,.002);
      board(BOARD,-reveal,reveal,.035,.843,-.44,-.381,.003);
      for(const sign of [-1,1]){
        const middle=(bay-.129)*sign;
        board(LINER,middle-.128,middle+.128,.016,soffit-.017,-.409,-.034);
        board(BOARD,reveal*sign-.009,reveal*sign+.009,.926,soffit-.965,-.463,-.189,.002);
        for(let j=-3;j<=3;j++){
          const u=middle+.036*j;
          reed(u,.014,soffit-.058,.018,-.468,-.409,.0018);
        }
      }
      for(const y of [.927,soffit-.05])
        board(LIGHT,-reveal+.013,reveal-.013,y,.006,-.236,-.203,0,.96);
    }
    board(LINER,-half,half,soffit,3.58-soffit,-.366,-.03);
    const ribs=Math.round((hi-lo)/.065);
    for(let j=0;j<=ribs;j++){
      const u=lo+.014+(hi-lo-.028)*j/ribs;
      reed(u,soffit,3.572-soffit,.022,-.453,-.366,.0015);
    }
    turn(g,start,x,0,z,rotation);
  }

  function flightMesh(bottles,material,compact){
    // One revolved profile and one per-instance attribute for the collection.
    // Glass punt, heel, straight body, rounded shoulder and separate
    // neck ring. Retain the physical contact profile in both mesh levels.
    const profile=[[0,.012],[.031,.002],[.039,.002],[.044,.011],[.044,.17],
      [.042,.19],[.038,.202],[.022,.22],[.0153,.236],[.0144,.296],
      [.0168,.299],[.0168,.3095],[.0156,.313],[0,.313]];
    if(compact)profile.splice(5,1);
    const sides=compact?8:16;
    const g=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),sides);
    // The pole is shared spatially across every sector. Keep one fan
    // triangle per edge so the two zero-area halves never reach the GPU.
    const indices=[],index=g.index.array;
    for(let t=0;t<index.length;t+=3){
      const row=(t/6|0)%(profile.length-1);
      if((row===0&&t%6===0)||(row===profile.length-2&&t%6!==0))continue;
      indices.push(index[t],index[t+1],index[t+2]);
    }
    g.setIndex(indices);
    const batch=new T.InstancedMesh(g,material,bottles.length);
    const array=new Float32Array(bottles.length*3);
    bottles.forEach(([m,family,tint,laid],i)=>{
      batch.setMatrixAt(i,m);
      array.set([family,tint,laid],3*i);
    });
    g.setAttribute('vintage',new T.InstancedBufferAttribute(array,3));
    batch.computeBoundingSphere();
    batch.name='W2 | Bottles';
    return batch;
  }

  function plinth(g,glass,compact,R){
    const {table:[x,z,w,d],top,lamp:[lx,lz,h,len]}=plan;
    const W=w-.21,D=d-.126,under=top-.178;
    g.box(SLAB,x,top-.089,z,w,.178,d,.0045,.27,2);
    g.box(STEEL,x,.029,z,W,.058,D,.004);
    g.box(LINER,x,under*.5,z,W-.06,under,D-.06,.002);
    for(const side of [-1,1]){
      for(let j=0;j<25;j++)
        g.box(STAVE,x+side*(W-.033)/2,(under+.053)/2,z+(j-12)*D/25,.033,under-.053,.021,.0018,R());
      for(let j=0;j<35;j++)
        g.box(STAVE,x+(j-17)*(W-.068)/35,(under+.053)/2,z+side*(D-.033)/2,.021,under-.053,.033,.0017,R());
    }
    for(const [a,b] of plan.glasses){
      // The foot rests on a 2.8 mm ring. A single drawn stem opens into
      // the bowl. Only the outer glass surface is needed for transmission.
      const sides=compact?20:40;
      const foot=[[.0001,.0019],[.041,.0006],[.044,0],[.0468,0],[.0478,.0006],
        [.048,.0013],[.0474,.002],[.045,.00265],[.03,.0034],[.014,.005],
        [.008,.0068],[.005,.009],[.0036,.0125],[.0031,.019],[.00295,.091],
        [.0033,.107],[.0042,.112],[.0066,.1159],[.012,.119]];
      const bowl=[[.023,.122],[.033,.126],[.043,.1325],[.051,.141],
        [.056,.15],[.0585,.16],[.0595,.172],[.0594,.184],[.0585,.197],
        [.056,.214],[.052,.233],[.0465,.255],[.041,.277],[.038,.2942],
        [.0378,.2948],[.0374,.295],[.037,.2948],[.0368,.29415],[.037,.2923]];
      const fluid=[[0,.1215],[.011,.1215],[.022,.124],[.032,.128],[.042,.1345],
        [.0495,.1425],[.0545,.151],[.057,.161],[.058,.172],[.058,.1765],
        [.0577,.1769],[.057,.1755],[.055,.1748],[.052,.1747],[0,.1747]];
      const lite=(path,skip)=>compact?path.filter((_,i)=>!skip.includes(i)):path;
      lathe(glass,CRYSTAL,a,top,b,lite(foot,[1,5,8,11,15]).concat(lite(bowl,[1,4,7,10,12,14,16])),0,sides);
      lathe(g,WINE,a,top,b,lite(fluid,[1,4,6,12]),0,sides);
    }
    // Dark bronze light tray, rebated lens and end closures. Ferrules
    // bridge the fine suspension to the two canopy plates.
    g.box(STEEL,lx,h+.004,lz,.067,.054,len,.003,.32,compact?1:2);
    g.box(LIGHT,lx,h-.026,lz,.052,.006,len-.026,.0015,.84);
    for(const s of [-1,1]){
      const u=lz+s*len*.217;
      g.box(STEEL,lx+.02975*s,h-.026,lz,.0075,.008,len,.001,.42);
      g.box(STEEL,lx,h,lz+s*(len*.5-.005),.068,.061,.01,.0015,.63);
      g.disc(STEEL,lx,h+.043,u,.008,.025,undefined,.58);
      rod(g,STEEL,V(lx,h+.055,u),V(lx,3.54,u),.0028);
      g.disc(STEEL,lx,3.538,u,.0085,.025,undefined,.64);
      g.disc(STEEL,lx,3.556,u,.025,.033,undefined,.24);
    }
  }
  function frontage(g,glass,compact){
    // A top-hung 2.176 m leaf parks behind the fixed north light. Plan metres,
    // from the dining face. The centre transom sits in the fixed channel.
    const end=[.6,2.89,5.11,7.4],head=3.528,sill=.037,rail=2.832;
    const post=.057,leaf=25.086,left=2.902,right=5.026,bottom=.016,top=rail-.033;
    const axis=V(1,0,0),segments=compact?1:2;
    function postSection(x,z,y0,y1,d,w,bevel,finish,steps=1){
      g.box(FRAME,x,(y0+y1)*.5,z,d,y1-y0,w,bevel,finish,steps);
    }
    function channel(x,y,z0,z1,d,h,r,finish){
      g.box(FRAME,x,y,.5*(z0+z1),d,h,z1-z0,r,finish);
    }
    for(const z of [.617,7.383])postSection(25.131,z,0,3.558,.169,.031,.002,.11);
    for(const z of end){
      postSection(25,z,.015,3.564,.096,post,.003,.31,segments);
      postSection(24.948,z,.019,3.56,.009,.05,.0015,.545);
      for(const side of [-1,1]){
        if(z===end[0]&&side<0||z===end[3]&&side>0)continue;
        const fixed=z<2||z>6||(z===2.89&&side<0)||(z===5.11&&side>0);
        const y=fixed?sill:rail+.027;
        postSection(24.979,z+side*.030,y,head,.026,.004,.00072,.66);
        postSection(24.991,z+side*.034,y,head,.008,.005,.0006,.94);
        postSection(25.017,z+side*.031,y,head,.022,.007,.001,.15);
      }
    }
    // Flush bronze threshold and recessed sliding guide. Fixed lights
    // sit on their own setting blocks, leaving the opening free.
    channel(25,.005,.57,7.43,.166,.011,.0014,.17);
    channel(24.93,.0112,.57,7.43,.009,.002,.0006,.74);
    channel(25.086,.007,.616,5.142,.066,.014,.0012,.19);
    channel(25.086,.0141,.637,5.086,.011,.001,0,.95);
    for(const u of [25.068,25.104])channel(u,.014,.642,5.087,.005,.003,.0008,.67);
    for(const [a,b] of [[.6285,2.8615],[5.1385,7.3715]]){
      channel(25,.0235,a,b,.088,.027,.0022,.39);
      channel(24.98,.039,a,b,.021,.004,.001,.82);
    }
    channel(25,3.546,.573,7.427,.099,.036,.002,.26);
    channel(24.979,head-.003,.62,7.38,.028,.006,.001,.79);
    channel(25,rail,2.9185,5.0815,.094,.054,.003,.36);
    channel(24.9475,rail,2.9185,5.0815,.008,.047,.0016,.57);
    channel(24.981,rail+.027,2.921,5.079,.022,.006,.001,.83);
    channel(leaf,rail,.719,5.142,.064,.06,.002,.18);
    channel(25.052,rail-.019,.745,5.128,.004,.011,.0008,.65);
    // Low-friction carriers and an end stop. The opening stroke leaves
    // space for the pull in front of the fixed stile.
    channel(leaf,rail-.037,.767,.819,.041,.016,.001,.87);
    for(const z of [left+.071,right-.071])
      channel(leaf,top+.001,z-.043,z+.043,.024,.012,.001,.31);
    // The closing stile returns behind the steel lip. The pale sliver
    // between the moving and fixed profiles is sealed on the inside.
    postSection(leaf,5.095,.016,rail-.03,.05,.055,.002,.43,segments);
    postSection(leaf,5.060,.023,rail-.039,.04,.016,.001,.9);
    postSection(25.053,5.096,.023,rail-.036,.016,.034,.001,.56);
    for(const z of [left,right]){
      postSection(leaf,z,bottom,top,.054,.052,.003,.36,segments);
      const side=z===left?1:-1;
      postSection(leaf-.013,z+.027*side,bottom+.043,top-.033,.014,.004,.0006,.91);
    }
    channel(leaf,bottom+.022,left+.026,right-.026,.054,.044,.0025,.47);
    channel(leaf,top-.017,left+.026,right-.026,.054,.034,.002,.46);
    channel(leaf-.022,bottom+.044,left+.028,right-.028,.009,.004,.00095,.79);
    // Short paired returns let fingers wrap around a satin bronze pull.
    // A dark saddle carries the load, with the two caps seated on collars.
    const center=1.046,railX=24.976;
    postSection(25.054,right,center-.205,center+.205,.012,.041,.002,.20,segments);
    for(const y of [center-.153,center+.153]){
      g.disc(FRAME,25.045,y,right,.017,.009,axis,.67);
      g.disc(BRASS,25.010,y,right,.0105,.063,axis,.4);
      g.disc(FRAME,24.985,y,right,.0128,.008,axis,.21);
      g.disc(BRASS,railX-.012,y,right,.006,.003,axis,.78);
      g.disc(FRAME,25.118,y,right,.011,.011,axis,.57);
    }
    const h=center-.194;
    lathe(g,BRASS,railX,h,right,[[0,0],[.0108,0],[.013,.0024],[.013,.024],[.0123,.026],
      [.0123,.028],[.013,.03],[.013,.358],[.0123,.36],[.0123,.362],[.013,.364],
      [.013,.3856],[.0108,.388],[0,.388]],.55,compact?14:24);
    for(const y of [h+.027,h+.361])g.disc(FRAME,railX,y,right,.0128,.002,undefined,.87);
    // One surface per light. The seals hide the bevel and set the edge
    // reference for the glass shader. The stemware is drawn first.
    function pane(id,x,z0,z1,y0,y1){
      const sheet=new T.PlaneGeometry(z1-z0,y1-y0);
      sheet.rotateY(-PI/2);
      glass.add(sheet,PANE,id,x,(y1+y0)/2,(z0+z1)/2);
    }
    pane(0,25,.626,2.864,sill,head);
    pane(1,leaf,left+.024,right-.024,bottom+.043,top-.033);
    pane(2,25,5.136,7.374,sill,head);
    pane(3,25,2.916,5.084,rail+.026,head);
    // The stationary overlap stile closes the sight line to the latch.
    postSection(25.018,5.067,.018,rail-.027,.049,.032,.0017,.24);
  }
  function create(RU,compact,stock){
    const root=new T.Group(),R=random(1718),bottles=[];
    root.name='W2 · Oak vault';root.position.set(-30,0,-24);
    const panel=new Batch(),cabinet=new Batch(),glass=new Batch(),table=new Batch();
    panel.box(FLOOR,27,-.15,4,4,.3,8);
    panel.box(SOFFIT,26.975,3.585,4,3.85,.026,7.62);
    panel.box(STEEL,27.951,3.571,4,.012,.004,7.222);
    for(const u of [1.561,6.439]){
      panel.disc(STEEL,26.75,3.568,u,.048,.011);
      panel.disc(BRASS,26.75,3.562,u,.025,.002);
    }
    for(const wall of plan.walls)run(cabinet,bottles,wall,R);
    // The runs meet in the corner without touching: the plaster shone through as a white line. A dark scribe closes it.
    for(const z of [plan.lo-.08,plan.hi+.08])cabinet.box(SHADOW,28.62,plan.soffit/2,z,.40,plan.soffit,.156,0,.31);
    plinth(table,glass,compact,R);
    // Draw the stemware first. The partition lies between it and the
    // dining camera and must transmit the finished image of the counter.
    frontage(panel,glass,compact);
    const reflection={image:{value:null},weight:{value:0}};
    const uniforms={roomImage:reflection.image,roomWeight:reflection.weight,cut:RU.uCutY,phase:{value:0},kitchen:{value:0},field:stock.field,boughs:stock.boughs};
    const {opaque,foil,glaze}=host.SerraVaultFinish(uniforms);
    const panes=glass.mesh(glaze,'W2 | Glazing');
    panes.userData.noPrepass=true;
    const collection=flightMesh(bottles,foil,compact);
    root.add(panel.mesh(opaque,'W2 | Stone and frame'),cabinet.mesh(opaque,'W2 | Oak runs'),
      table.mesh(opaque,'W2 | Tasting slab'),collection,panes);
    return {root,reflection,update(s,phase,kitchen,hidden){
      root.visible=!hidden;
      uniforms.phase.value=phase;
      uniforms.kitchen.value=kitchen;
      panes.visible=phase>.002;
    }};
  }
  host.SerraVault={create};
})(globalThis);
