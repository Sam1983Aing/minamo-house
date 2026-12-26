// N2 | Ink ridge. The landing is built by O4. The west wall, pendant
// centres, mattress and en suite are shared with the architectural sheet.
(function(host){
  'use strict';
  const T=host.THREE,{Batch,random}=host.SerraEntry;
  const {rod,line,turn,pad,lathe,wall}=SerraLiving.tools;
  const {K,make}=SerraInterior;
  const {platform,mattress,centre,chair,lamps,shelves,bench,back,panels,slot,wash,west}=SerraRidgePlan;
  const V=(...a)=>new T.Vector3(...a),{sin,cos,PI,abs,exp}=Math;
  function envelope(g,cloth,low){
    wall(g,K.floor,29.127,.179,37.956,7.879,-.025,.012);
    wall(g,K.ceiling,29.122,.171,37.876,7.872,3.566,3.59);
    wall(g,K.plaster,29.132,.173,west,7.871,.01,3.578);
    wall(g,K.plaster,37.815,.191,37.872,6.485,0,3.578);
    wall(g,K.plaster,37.815,6.485,37.872,7.607,3.016,3.578);
    for(const edge of [0,8]){
      const side=edge===0?1:-1,z=edge+.216*side;
      for(const [x,w] of [[29.379,.442],[37.614,.428]])g.box(K.plaster,x,1.795,z,w,3.57,.054);
      for(const x of [29.62,33.5,37.38])g.box(K.metal,x,1.789,z,.042,3.558,.131,.004);
      for(const y of [.04,3.544])g.box(K.smoke,33.5,y,z,7.821,.061,.142,.003,1.76);
      for(const [x,len,seed] of [[29.381,.854,.23],[36.374,.98,.709]])
        SerraSuite.curtain(cloth,x,z+side*.183,len,0,low,seed);
    }
    for(const z of [.691,7.31])g.box(K.smoke,29.186,.057,z,.029,.097,.935);
    g.box(K.smoke,37.805,.056,3.35,.026,.088,6.21);
  }
  function ensuite(g){
    // Sliding linen door. Its pocket and hand pull are off the entrance axis.
    const [x,z,X,Z]=wash,[a,b]=slot;
    wall(g,K.stone,x,z,X,Z,.009,.024);
    wall(g,K.plaster,x-.074,z,x+.074,Z,0,3.57,.005);
    wall(g,K.plaster,x-.074,z-.074,X,z+.074,0,3.57);
    wall(g,K.plaster,x-.074,Z-.074,a,Z+.074,0,3.57);
    wall(g,K.plaster,b,Z-.074,X,Z+.074,0,3.57);
    wall(g,K.plaster,a,Z-.074,b,Z+.074,2.624,3.57);
    for(const v of [a+.015,b-.015])g.box(K.smoke,v,1.314,Z,.039,2.627,.164,.003);
    g.box(K.woodY,(a+b)/2,1.315,Z-.013,b-a-.045,2.594,.047,.005,1.62);
    g.box(K.ink,a+.107,.984,Z+.018,.032,.303,.022,.006);
    g.box(K.brass,a+.107,.985,Z+.029,.013,.269,.004,.001);
    g.box(K.smoke,(a+b)/2,2.607,Z,b-a,.044,.156);
    // Dry oak lining faces the passage. Vertical battens meet a shadow line.
    for(let j=0;j<11;j++)g.box(K.woodY,b+.062+.1026*j,1.81,Z+.079,.099,3.481,.021,.001,.046*j);
    g.box(K.smoke,x-.073,.045,3.7125,.026,.077,4.017,.002,1.3,2);
    // Low shower tray, wall-mounted WC and single stone basin, in the plan
    // positions. No view through the closed pocket from the bed.
    g.box(K.stone,36.688,.045,2.328,2.152,.035,.947,.005);
    g.box(K.metal,36.824,.07,1.92,1.396,.008,.033);
    g.box(K.glass,36.24,1.151,2.818,1.216,2.242,.013);
    g.box(K.metal,36.842,1.151,2.818,.016,2.245,.02);
    g.box(K.metal,36.24,2.276,2.818,1.216,.018,.02);
    rod(g,K.metal,V(36.222,2.238,1.849),V(36.222,2.238,2.363),.015);
    g.disc(K.metal,36.222,2.212,2.363,.135,.037);
    g.disc(K.brass,36.222,1.134,1.86,.043,.052,V(0,0,1));
    g.box(K.slate,36.704,.061,1.957,1.708,.008,.027);
    g.box(K.cedar,37.273,.514,5.302,.951,.502,.506,.009);
    g.box(K.stone,37.273,.79,5.302,.967,.074,.516,.009);
    lathe(g,K.white,37.274,.825,5.248,[[0,0],[.104,.004],[.184,.056],[.203,.126],[.192,.131],[.17,.076],[.091,.024],[0,.024]],.56,28);
    rod(g,K.metal,V(37.276,.82,5.48),V(37.276,1.07,5.48),.014);
    rod(g,K.metal,V(37.276,1.068,5.48),V(37.276,1.068,5.295),.011);
    g.oval(K.white,37.417,.341,3.633,.303,.117,.199,.27);
    g.box(K.white,37.703,.313,3.633,.227,.241,.394,.046);
    g.box(K.glass,37.274,1.646,5.546,.864,1.254,.014);
  }
  function bed(g,b,low){
    const [X,Z,W,D]=platform,[mx,mz,md,mw]=mattress;
    g.box(K.smoke,X,.061,Z,W-.182,.109,D-.211,.023,.29);
    g.box(K.oak,X,.168,Z,W,.128,D,.019,.17);
    const [hx,hz,hw,hd]=back;
    for(let w=0;w<4;w++)
      g.box(K.leather,hx,.706,hz+hd*(w-1.5)/4,hw,1.013,hd/4-.011,.042,w*.162,4);
    const start=b.p.length;
    b.box(K.linen,0,.435,md/2,mw,.398,md,.126,.24,4);
    // Use the same gravity and corner tucks as the primary bedroom. Keep
    // distinct finish IDs for the undyed quilt and the striped throw.
    const first=b.a.length;
    SerraSuite.duvet(b,0,0,mw,md,.681,low);
    const throwAt=b.p.length/3;
    SerraSuite.duvet(b,0,0,mw,md,.726,low,true);
    for(let i=first;i<b.a.length;i+=4)b.a[i]+=13;
    for(const s of [-1,1]){
      pad(b,s*.615,.831,.273,1.161,.554,.327,.106,s*.038,.193,.63,2,low,s*.023);
      pad(b,s*.608,.793,.521,1.137,.359,.241,.089,-.024*s,.172,.894,2,low,-.023*s);
    }
    pad(b,0,.813,.689,1.074,.303,.181,.069,0,.199,.436,2,low,.016);
    // Cut ends continue the weave over the rounded foot of the mattress.
    const rng=random(7785);
    // Find the far row in rest coordinates. Tie each tassel to that
    // actual hem, even where the cloth rolls down at a corner.
    const n=low?57:101,hem=[],edgeZ=md*.782;
    for(let i=throwAt;i<b.p.length/3;i++){
      if(Math.abs(b.a[4*i+3]-edgeZ)>.0001||b.a[4*i+1]!==0)continue;
      const p=V().fromArray(b.p,3*i);
      if(Math.abs(p.x)<mw*.486)hem.push(p);
    }
    for(let j=0;j<n;j++){
      const u=j/(n-1)*(hem.length-1),idx=Math.min(hem.length-2,Math.floor(u));
      const a=hem[idx].clone().lerp(hem[idx+1],u-idx);
      const h=a.clone().add(V(.005*rng(),-.011,.021));
      const curl=.012*rng()-.006,len=.057+.036*rng();
      for(const side of [-1,1]){
        const end=V(a.x+curl+side*.005,.686+.003*rng(),a.z+len+rng()*.011);
        line(b,32,[a,h,V(end.x,.689,a.z+.052),end],low?.0023:.00168,1,6,4);
      }
    }
    turn(b,start,mx-md/2,0,mz,PI/2);
    for(const [x,z,w,d] of shelves){
      g.box(K.smoke,x-.158,.197,z,w*.38,.171,d-.169,.009);
      g.box(K.woodZ,x,.271,z,w,.191,d,.012,.43,3);
      g.box(K.woodZ,x+w*.5,.269,z,.022,.156,d-.033,.004,.73);
      g.box(K.ink,x+w*.5,.349,z,.018,.008,d-.017);
      g.box(K.brass,x+w*.5+.014,.337,z,.011,.008,.144,.002);
      g.box(K.cedar,x+w*.5-.028,.173,z,.061,.011,d-.016,.002);
    }
    const [x,z,w,d]=bench;
    for(const s of [-1,1]){
      for(const side of [-1,1])g.box(K.smoke,x+.167*s,.179,z+side*.834,.063,.331,.062,.004);
      g.box(K.smoke,x,.141,z+s*.834,.342,.048,.053,.003);
      g.box(K.smoke,x+s*.168,.246,z,.043,.063,1.849,.005);
    }
    g.box(K.smoke,x,.302,z,w-.027,.062,d-.024,.006);
    pad(b,x,.394,z,w,.143,d,.057,0,0,1.445,0,low);
    for(const s of [-1,1]){
      for(const side of [-1,1]){
        g.box(K.brass,x+.167*s,.04,z+side*.834,.064,.012,.063,.003);
        g.disc(K.cedar,x+.199*s,.235,z+side*.834,.009,.002,V(1,0,0));
      }
    }
  }
  function accents(g,low,fixtures){
    // Emitting globes and their cord are outside the contact atlas.
    for(const [x,z] of lamps){
      fixtures.disc(K.metal,x,3.559,z,.064,.026);
      rod(fixtures,K.ink,V(x,3.546,z),V(x,1.134,z),.0063);
      fixtures.disc(K.brass,x,1.128,z,.016,.049);
      fixtures.disc(K.smoke,x,3.532,z,.026,.032);
      fixtures.disc(K.brass,x,3.511,z,.012,.018);
      fixtures.disc(K.brass,x,1.11,z,.025,.012);
      fixtures.add(new T.SphereGeometry(.081,low?24:54,low?18:38),K.light,0,x,1.031,z);
    }
    const {book,bowl,vase}=SerraSuite;
    vase(g,29.663,.366,6.439,.436,633);
    bowl(g,29.771,.366,6.057,.148,1.49);
    book(g,29.731,.366,1.714,.419,PI/2-.035,.33);
    book(g,29.718,.404,1.726,.325,PI/2+.086,.65);
    // Rest one porcelain box on the books and its companion on the timber.
    for(const [x,y,z,r] of [[29.735,.442,1.762,.114],[29.648,.367,1.368,.089]]){
      const section=[[0,0],[.42,0],[.47,.08],[.69,.13],[.9,.28],[.98,.43],[1,.6],[.973,.66],
        [.948,.673],[.99,.705],[.945,.798],[.78,.916],[.546,.998],[.131,1.04],[0,1.04]];
      lathe(g,K.stone,x,y,z,section.map(([u,v])=>[u*r,v*r]),.44,low?24:58);
      g.add(new T.TorusGeometry(r*.969,.0019,6,low?24:48).rotateX(PI/2),K.brass,.4,x,y+r*.682,z);
    }
    const [x,z,,,angle]=chair,first=g.p.length;
    // Pair of crossing ebonised oak frames with a brass pivot. The seat
    // deflects at its centre. Crossing cane tapes alternate at the edge.
    for(const s of [-1,1]){
      for(const [a,h,d,k] of [[-.355,.019,.319,.394],[.334,.024,-.473,.743]]){
        const start=g.p.length,l=Math.hypot(k-h,d-a);
        g.box(K.smoke,.354*s,0,0,.049,l,.051,.009,1.107);
        turn(g,start,0,(k+h)*.5,(d+a)*.5,0,Math.atan2(d-a,k-h));
      }
      rod(g,K.smoke,V(s*.355,.47,-.276),V(s*.355,.51,.321),.017,.016,1.47,8);
      rod(g,K.smoke,V(s*.355,.34,.244),V(s*.355,.508,.301),.013,.011,.83,8);
      for(const [y,b] of [[.267,.069],[.719,-.45],[.383,.299]])g.disc(K.brass,.384*s,y,b,.019,.011,V(1,0,0));
    }
    for(const [y,b] of [[.306,-.259],[.706,-.454],[.382,.305]])g.box(K.smoke,0,y,b,.738,.049,.056,.008);
    for(const [y,z0,Y,z1] of [[.331,-.259,.404,.305],[.33,-.252,.731,-.462]]){
      const A=V(0,y,z0),B=V(0,Y,z1);
      function point(u,v,t){
        const p=A.clone().lerp(B,v);p.x=u;
        p.y+=t-.046*sin(PI*v)*cos(u*3);return p;
      }
      for(let i=0;i<35;i++){
        const u=(i-17)*.0188;
        const path=Array.from({length:7},(_,j)=>point(u,j/6,.001*(i%2)));
        line(g,33,path,.00885,i/34,7,low?3:5);
      }
      for(let i=1;i<22;i++){
        const path=Array.from({length:9},(_,j)=>point((j-4)*.081,i/22,.006*(i%2?1:-1)));
        line(g,33,path,.0055,i/42,8,low?3:4);
      }
    }
    turn(g,first,x,0,z,angle*PI/180);
  }
  // Three dry-brush passes. Start with the distant broken ridge in
  // dilute ink. The dark lower spurs follow a different drainage pattern.
  function painting(low){
    return SerraInterior.ink(128619,low?1536:3072,low?432:864,(c,r,w,h)=>{
      c.scale(w/2000,h/560);
      c.fillStyle='#dac4a2';c.fillRect(0,0,2000,560);
      for(let j=0;j<4600;j++){
        c.fillStyle=j%3?'rgba(106,73,47,.059)':'rgba(255,246,213,.17)';
        c.fillRect(r()*2000,r()*560,2+9*r(),.41+1.433*r());
      }
      const bands=[
        [[-5,317],[111,285],[365,336],[655,306],[841,249],[1123,316],[1301,269],[1625,324],[1886,245],[2016,294]],
        [[-6,439],[304,374],[641,327],[771,252],[897,206],[968,163],[1077,144],[1188,166],[1361,296],[1466,310],[1590,337],[1723,391],[2011,314]],
        [[-7,399],[201,331],[331,257],[409,256],[478,223],[615,248],[749,289],[946,376],[1041,435],[1226,409],[1471,368],[1587,328],[1675,318],[1791,284],[1914,291],[2019,332]]
      ];
      bands.forEach((points,j)=>{
        function peak(x){
          const i=points.findIndex(([v])=>v>x);
          const [a,b]=points[i-1],[d,e]=points[i];
          return b+(x-a)/(d-a)*(e-b)+5*sin(.026*x+j*11)+3.414*sin(x*.073+j)+1.7*sin(x*.164)+1.61*sin(x*.359);
        }
        const depth=[.194,.867,.766][j];
        c.beginPath();c.moveTo(-2,554);
        for(let x=0;x<=2000;x+=2)c.lineTo(x,peak(x)+7*r());
        c.lineTo(2001,557);c.closePath();c.save();c.clip();
        const grad=c.createLinearGradient(0,139+j*32,0,446);
        grad.addColorStop(0,'rgba(47,39,29,.61)');grad.addColorStop(.53,'rgba(83,72,57,.207)');grad.addColorStop(1,'rgba(243,222,185,0)');
        c.globalAlpha=.721*depth;c.fillStyle=grad;c.fillRect(0,60,2000,514);
        for(let x=0;x<2000;x+=2.41+r()*6){
          const y=peak(x),t=(peak(Math.min(2000,x+18))-y)/18;
          const slope=1.69*t+.51*sin(x*.044)+.329*(r()-.5);
          const L=(.57+sin(.014*x+j)*.31)*(.54+r())*(.35+r())*107+22;
          c.strokeStyle=j===0?'#735f4c':'#291f1b';
          for(let v=0;v<8;v++){
            c.beginPath();c.moveTo(x+r()*7,y);
            const run=L*(.32+.84*r());
            for(let k=1;k<=6;k++){
              const d=run*k/6;
              c.lineTo(x+slope*d*(1.21-.047*k)+r()*9+5*sin(.07*d+j),y+d+4*r());
            }
            c.globalAlpha=depth*(.027+.114*r())*(1-v*.109);
            c.lineWidth=1+r()**2*14;c.stroke();
          }
          for(let k=0;k<25;k++){
            const d=r()**3*37;
            c.globalAlpha=depth*(.05+.56*r());
            c.fillStyle='#241e19';c.fillRect(x+slope*d+r()*15,y+d,.7+r()*3.65,.58+r()*5.2);
          }
        }
        c.restore();
      });
      // Small carved seal, visible at the bottom of the final panel.
      c.globalAlpha=.74;c.strokeStyle='#9c412b';c.lineWidth=3;c.strokeRect(1910,470,38,41);
      for(let i=0;i<5;i++)for(let j=0;j<6;j++){
        if(r()<.4)continue;c.fillStyle='#9c412b';c.fillRect(1914+i*6,474+j*5,3+r()*5,4+r()*3);
      }
    });
  }
  function panelsOnWall(g){
    const [width,y,h,gap]=panels,full=width*3+2*gap;
    for(let j=0;j<3;j++){
      const z=centre+(1-j)*(width+gap);
      g.box(K.paper,west+.043,y-h*.5,z,.052,h,width,.005);
      // Dark inner groove and a narrow walnut lip at the paper edge.
      for(const s of [-1,1]){
        g.box(K.cedar,west+.059,y-h*.5,z+s*(width*.5+.003),.036,h+.016,.011,.002,.16);
        g.box(K.cedar,west+.059,y-h*.5+s*(h*.5+.004),z,.036,.011,width,.002,.19);
      }
      const plane=new T.PlaneGeometry(width,h);
      plane.rotateY(PI/2);
      const uv=plane.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setX(i,((width+gap)*j+uv.getX(i)*width)/full);
      g.add(plane,K.print,j,west+.070,y-h*.5,z);
    }
  }
  // R3. Idle art on a flush 16:9 panel. The mist is drawn once, even on the worker.
  function winterLake(low){
    // The screen gets its own paper and pigment. Leave most of the lake
    // unpainted so the snow and mist survive the room's warm lighting.
    const tex=SerraInterior.ink(5724,low?896:1792,low?504:1008,(c,r,w,h)=>{
      c.scale(w/1280,h/720);
      const paper=c.createLinearGradient(230,0,520,720);
      paper.addColorStop(0,'#e6d9c5');paper.addColorStop(.49,'#f5ebdb');paper.addColorStop(1,'#eee2cf');
      c.fillStyle=paper;c.fillRect(0,0,1280,720);
      c.lineCap='round';c.lineJoin='round';c.strokeStyle='#423931';
      function stroke(x,y,X,Y,size,alpha,bend=0){
        c.globalAlpha=alpha;c.lineWidth=size;c.beginPath();c.moveTo(x,y);
        c.quadraticCurveTo(.52*x+.48*X+bend,.55*y+.45*Y-.5*bend,X,Y);c.stroke();
      }
      function wash(x,y,rx,ry,color,alpha){
        c.save();c.translate(x,y);c.scale(rx,ry);
        const ink=c.createRadialGradient(0,0,0,0,0,1);
        ink.addColorStop(0,color);ink.addColorStop(1,'rgba(216,200,183,0)');
        c.fillStyle=ink;c.globalAlpha=alpha;c.fillRect(-1,-1,2,2);c.restore();
      }
      function ridge(cx,cy,width,rise,alpha,fade){
        const phase=r()*15;
        const y=x=>cy-(rise+7*sin(x*.061+phase)+12*sin(x*.026)+3*sin(x*.33)+16*sin(x*.014+2))*exp(-((x-cx)**2)/(width*width));
        const heights=[];
        let wav=0;
        for(let x=0;x<=1280;x++){
          wav=wav*.94+3*(r()-.5);
          heights.push(y(x)+wav);
        }
        c.save();c.beginPath();c.moveTo(0,720);
        for(let x=0;x<=1280;x++)c.lineTo(x,heights[x]);
        c.lineTo(1280,720);c.closePath();c.clip();
        const cloud=c.createLinearGradient(0,cy-rise,0,cy+fade);
        cloud.addColorStop(0,'#5b5043');cloud.addColorStop(.56,'rgba(133,118,104,.46)');cloud.addColorStop(1,'rgba(143,132,118,0)');
        c.fillStyle=cloud;c.globalAlpha=alpha;c.fillRect(0,0,1280,720);
        for(let j=0;j<790;j++){
          const x=Math.round(cx+(r()-.5)*width*2.73);
          if(x<4||x>1276)continue;
          const Y=heights[x],d=3+(r()**2)*fade*.7,u=(heights[x+4]-heights[x-4])*.067+.39*sin(.05*x);
          stroke(x,Y,x+d*u,Y+d,1+r()*5,.195*alpha*r(),d*.13);
          if(j%3===0)stroke(x,Y,x+.43*d*u,Y+d*.3,.6+r()*1.5,alpha*.34);
        }
        c.restore();
      }
      ridge(587,285,214,61,.104,65);ridge(846,282,253,87,.158,70);
      ridge(1036,281,194,148,.457,99);ridge(129,331,138,56,.211,60);
      ridge(1294,463,194,88,.154,83);
      for(let j=0;j<56;j++){
        wash(r()*1340,242+r()*273,145+r()*340,9+r()*41,j%3?'#fff9ea':'#9e8e7a',.048+r()*.115);
      }
      for(let j=0;j<322;j++){
        const x=r()*1280,y=318+r()*213;
        stroke(x,y,x+12+r()*125,y+r(),.35+2*r(),.026*r());
      }
      function needles(x,y,len,tilt){
        wash(x,y,len*1.3,len*.48,'#362e28',.36);
        for(let k=0;k<39;k++){
          const q=2*r()-1,px=x+q*len,py=y+tilt*q*len+len*(.22*q*q-.17*r());
          stroke(px,py,px+len*(.25*q+.15*(r()-.5)),py-(.08+r()*.2)*len,.66+1.48*r(),.33+.56*r());
        }
      }
      function pine(x,y,H,lean){
        const node=t=>[x+H*(lean*t+.057*sin(t*5)+.016*sin(t*17)),y-H*t];
        let [a,b]=node(0);
        for(let j=1;j<=21;j++){
          const t=j/21,[X,Y]=node(t);
          stroke(a,b,X,Y,H*(.034-.028*t),.94);a=X;b=Y;
          if(j===21){needles(a,b,.144*H,-.053);continue}
          if(j<6||j%2===0)continue;
          const s=((j-5)%4===0)?-1:1,L=H*(1.24-t)*(.24+.31*r());
          const rise=H*(.03+.14*r());
          const u=a+s*L*.43,v=b-rise*.26;
          stroke(a,b,u,v,.016*H,.946,1.5*s);
          stroke(u,v,a+s*L,b-rise,.011*H,.87,-2*s);
          for(let m=0;m<3;m++){
            const tx=u+s*L*(m*.246+.15),ty=v-rise*(.44+.54*r())-H*(.07*r());
            stroke(u,v,tx,ty,H*.008,.83,2.7*s);
            needles(tx,ty,H*(.069+.061*r()),(r()-.5)*.42);
          }
        }
      }
      ridge(17,586,167,81,.24,64);
      // Branches emerge from the bank at different depths. The lower
      // snowdrift overlaps their roots, leaving the foreground open.
      const bank=x=>536+.00074*(x-196)**2+9*sin(x*.043)+3*sin(x*.13);
      for(let j=0;j<61;j++){
        const x=92+r()*481,Y=bank(x)-17*r();
        wash(x,Y,7+r()*32,4+17*r(),'#4b3d34',.48+.32*r());
        for(let i=0;i<11;i++)stroke(x+r()*16,Y+r()*11,x+8+r()*23,Y+5+r()*19,1+3*r(),.16+.23*r());
      }
      for(const [x,H,bend] of [[155,63,-.19],[233,134,.128],[207,45,-.16],[440,96,.08],[531,50,.18]]){
        pine(x,bank(x)+11,H,bend);
      }
      c.beginPath();c.moveTo(0,720);
      for(let x=0;x<1281;x+=2)c.lineTo(x,bank(x)+r()*2);
      c.lineTo(1280,720);c.closePath();c.globalAlpha=1;c.fillStyle=paper;c.fill();
      wash(198,597,261,56,'#fff9eb',.9);wash(365,606,112,57,'#b2a28f',.35);
      for(let j=0;j<450;j++){
        const x=r()*560,y=bank(x)-r()*8;
        stroke(x,y,x+r()*12,y+r()*5,.54+3*r(),.13+.34*r());
      }
      // Broken ink carried down from the distant trees and the bank.
      const lake=random(10741);
      c.save();
      c.strokeStyle='#504233';
      for(const side of [-1,1]){
        for(let j=0;j<106;j++){
          const x=side<0?lake()*315:1052+lake()*247;
          const level=(side<0?335+19*sin(x*.0047):462-22*sin(x*.015))+4*sin(x*.37)+1.7*sin(x*1.79);
          const height=(4+lake()**2*24)*(.61+.32*sin(x*.043));
          stroke(x,level,x+1.8*sin(x),level-height,.56+lake()*.69,.039+lake()*.078);
          for(let i=0;i<8;i++){
            const v=.095+.873*lake(),s=i%2?1:-1;
            const py=level-height*v;
            stroke(x,py,x+s*(1-v)*height*(.095+.18*lake()),py+height*.08,.72,.034+lake()*.067);
          }
        }
      }
      for(let j=0;j<1350;j++){
        const x=lake()*1280,y=356+lake()*212;
        const shadow=Math.max(0,1-Math.abs(x-1034)/274);
        const len=3+lake()**2*69;
        if(x<490&&y>422)continue;
        stroke(x,y,x+len,y+lake()*.67,.44+lake()*1.2,(.034+.078*shadow)*lake(),1.2*lake());
      }
      c.restore();
      for(let j=0;j<13500;j++){
        c.globalAlpha=.026+r()*.079;c.fillStyle=j%2?'#837a6d':'#fffef3';
        c.fillRect(1280*r(),720*r(),1+3*r(),.25+r());
      }
    });
    tex.anisotropy=4;
    return tex;
  }
  function mediaWall(g,low){
    const [x,z,w,d]=SerraRidgePlan.media,[face,,y,W,H]=SerraRidgePlan.screen;
    const l=z+SerraRidgePlan.vaseOffset;
    // Slim oak surround, a single dark bezel and a shallow
    // mounting plate. Keep the active area at the original screen ratio.
    g.box(K.ink,face-.012,y,z,.025,H-.161,W-.213,.005);
    g.box(K.metal,face-.041,y,z,.044,H-.025,W-.025,.004,1.3,3);
    // Cut both rails at 45 degrees. The slight arris makes the joint
    // visible at grazing angles without opening up the corner.
    function rail(vertical,side){
      const inset=.023, start=g.p.length;
      const long=vertical?1:2, across=vertical?2:1;
      const length=vertical?H:W, center=vertical?y:z;
      const edge=vertical?z+side*W/2:y+side*H/2;
      g.box(vertical?K.woodY:K.woodZ,face-.048,vertical?y:edge-side*inset/2,
        vertical?edge-side*inset/2:z,.046,vertical?length:inset,vertical?inset:length,
        .0011,(vertical?93:97)+side,low?2:4);
      for(let j=start;j<g.p.length;j+=3){
        const offset=g.p[j+long]-center;
        const shave=side*(edge-g.p[j+across])+.00014;
        const scale=1.-2*shave/length;
        g.p[j+long]=center+offset*scale;
        g.n[j+long]/=scale;
        g.n[j+across]-=side*2*offset/length*g.n[j+long];
        const norm=Math.hypot(g.n[j],g.n[j+1],g.n[j+2]);
        for(let i=0;i<3;i++)g.n[j+i]/=norm;
      }
    }
    for(const s of [-1,1]){
      const fz=z+1.118*s;
      // A short plinth and a dark bronze bearing plate are both inset.
      // Keep the finished height of the stone at 437 mm.
      g.box(K.ink,x,.021,fz,.183,.018,.378,.003);
      g.box(K.smoke,x,.1325,fz,.21,.205,.403,.006,20+s,low?3:5);
      g.box(K.ink,x,.241,fz,.189,.012,.377,.0015);
      g.box(K.brass,x,.2485,fz,.198,.005,.39,.0008,81,2);
      rail(true,s);rail(false,s);
    }
    g.box(34,x,.344,z,w,.186,d,.0085,0,low?3:6);
    g.add(new T.PlaneGeometry(W-.058,H-.058).rotateY(-PI/2),35,0,face-.065,y,z);
    // Optical receiver, tucked underneath the rail.
    g.box(K.ink,face-.053,y-H/2-.002,z+.829,.017,.006,.035,.002);
    // Rolled rim, a small eased shoulder and a recessed foot ring.
    const clay=[[0,.006],[.049,.006],[.052,.004],[.053,0],[.061,0],[.064,.002],
      [.064,.007],[.062,.01],[.068,.013],[.076,.023],[.085,.037],[.091,.05],
      [.096,.062],[.101,.083],[.103,.101],[.104,.12],[.103,.138],[.099,.16],
      [.091,.183],[.085,.194],[.078,.203],[.069,.211],[.059,.218],[.048,.224],
      [.042,.228],[.038,.233],[.036,.24],[.036,.253],[.037,.256],[.041,.258],
      [.043,.26],[.044,.263],[.043,.265],[.041,.267],[.035,.267],[.032,.266],
      [.03,.263],[.029,.26],[.029,.239],[.042,.222]];
    lathe(g,K.clay,x,.437,l,clay,8,low?36:72);
    g.disc(K.ink,x,.676,l,.03,.003);
    const rand=random(815);
    function flower(bud,dir,tint){
      const shape=new T.SphereGeometry(1,low?5:8,low?5:7);
      const p=shape.attributes.position,n=shape.attributes.normal;
      const radius=.0042+.0022*tint, span=.008+.0036*tint;
      // A bud is cupped at the base, with a fine, bent tip. Use the
      // analytic normal to avoid a bright line at the longitude seam.
      for(let i=0;i<p.count;i++){
        const u=p.getX(i),v=p.getY(i),w=p.getZ(i);
        const bulge=1-.29*v, bend=.28*(v+1);
        p.setXYZ(i,radius*(u*bulge+bend*bend),span*v,radius*.84*w*bulge);
        const norm=V(u/radius,(v*bulge+.29*(1-v*v)-.56*bend*u)/span,w/(.84*radius)).normalize();
        n.setXYZ(i,norm.x,norm.y,norm.z);
      }
      shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.clone().normalize()));
      g.add(shape,K.leaf,tint,bud.x,bud.y,bud.z);
    }
    // Short, irregular winter stems. The cut ends and buds stop before
    // the picture rail, including at the oblique view on the way out.
    for(const [dx,dz,h] of [[-.024,-.107,.28],[.035,-.041,.327],[-.015,.045,.36]]){
      const root=V(x+.22*dx,.676,l+.076*dz),tip=V(x+dx,.68+h,l+dz);
      const stem=new T.CatmullRomCurve3([root,root.clone().lerp(tip,.34).add(V(.007,0,-.006)),
        root.clone().lerp(tip,.68).add(V(-.009,0,.016)),tip]);
      const count=low?15:24,sides=low?5:7;
      const shoot=new T.TubeGeometry(stem,count,.0033,sides);
      const p=shoot.attributes.position;
      for(let i=0;i<=count;i++){
        const t=i/count,node=stem.getPointAt(t);
        for(let j=i*(sides+1);j<(i+1)*(sides+1);j++){
          const b=V().fromBufferAttribute(p,j).lerp(node,.71*t);
          p.setXYZ(j,b.x,b.y,b.z);
        }
      }
      g.add(shoot,K.branch,1,0,0,0);
      flower(tip,stem.getTangentAt(1),.34);
      for(let j=0;j<6;j++){
        const a=stem.getPointAt(.36+(j+.3*rand())*.105);
        const b=a.clone().add(V(.043*(rand()-.5),.025+.035*rand(),(j%2?1:-1)*(.013+.022*rand())));
        rod(g,K.branch,a,b,.0019,.0008,0,5);
        for(let k=0;k<3;k++){
          const q=a.clone().lerp(b,1-.22*k);
          const dir=V(.009*(rand()-.5),.006+.004*rand(),(k%2?1:-1)*(.003+.006*rand()));
          const bud=q.clone().add(dir);
          rod(g,K.branch,q,bud,.0013,.0008,0,5);
          flower(bud,dir,rand());
        }
      }
    }
  }
  function northCourt(g,low){
    const {maple,stone,tuft,fern}=SerraGarden;
    const r=random(4121);
    g.box(28,31.915,-.063,-3.67,6.192,.084,7.211);
    const key=g.p.length;
    for(let j=0;j<15;j++){
      const x=28.82+.438*j,z=-1.352-2*r();
      if(j%3===0)stone(g,x,0,z,1.38,.562+r()*.597,1.139,631+j);
      tuft(g,x,.008,z-.456,.72,.359+.272*r(),.731,j,true);
      fern(g,x,.098,z+.238,.471+r()*.178,j+411,true);
      tuft(g,x+.11,.016,z+.33,.571,.129+r()*.081,.462,j+149,true);
    }
    maple(g,31.03,.036,-1.931,1.487,1.542,-.462,712,'distant',true);
    maple(g,33.29,.008,-4.419,1.218,1.64,.41,719,'distant',true);
    // A second layer at right angles to the lens. From the pillow the
    // sparse trunk is visible. From the entrance the boughs fill the sky.
    for(const [x,z,w,h,angle,seed] of [[29.504,-1.527,1.033,1.093,.833,311],[28.051,-3.341,1.443,1.689,3.789,723],[30.064,-4.822,1.631,1.804,1.163,317]]){
      maple(g,x,.091,z,w,h,angle,seed,'distant',true);
    }
    for(let j=0;j<13;j++){
      const x=26.08+.716*j,z=-4.846-.971*r(),h=.771+r()*.983;
      stone(g,x,-.019,z,1.387,h,1.56,253+j);
      tuft(g,x,h*.739,z,.717,.338+.274*r(),.628,j+71,true);
      fern(g,x,.44,z+.517,.626,j+289,true);
    }
    // One low group at the west end of the existing patio window.
    stone(g,29.229,.033,9.793,.934,.479,.624,391);
    for(let j=0;j<7;j++){
      const x=28.669+j*.229,z=9.622+.267*sin(j);
      tuft(g,x,.055,z,.441,.217+.143*r(),.44,649+j,true);
      fern(g,x,.172,z,.496,447+j,true);
    }
    for(let i=key/3*4;i<g.a.length;i+=4)g.a[i]+=40;
  }
  const finish=`
    // High sun grazes the hidden northern garden. The opposite window
    // returns the cooler light from the pond. All distances are metres.
    vec2 ray=p.xz+slope*p.y;
    vec4 leaf=texture2D(boughs,vec2(ray.x*.196-.57,ray.y*.219+.1),1.54);
    float x=ray.x-.657*ray.y;
    float screen=S((x-29.593)*8.)*S((37.39-x)*8.)*S((5.24-ray.y)*2.9);
    float bar=1.-.923*edge(x-33.5,.024,.063+fwidth(x));
    float canopy=.229+.771*S(.91*leaf.r+.819*f(ray*.713).b+.617*f(ray*2.713).r-.497);
    float pool=S((x-29.901)*2.44)*S((35.632-x)*3.3);
    canopy=mix(.178+.482*canopy,canopy,pool);
    float visibility=sunny(p);
    bool panelWall=k==0.&&abs(p.x-35.446)<.002&&p.z>1.697&&p.z<5.728&&N.x<-.95;
    if(panelWall&&screen>0.){
      // Only the shallow shelf, frame and vase project onto this clear
      // face. Give each silhouette a penumbra in the plane of the wall.
      vec2 m=p.zy-vec2(${SerraRidgePlan.media[1]},0.);
      vec2 drift=vec2(slope.y,-1.)/slope.x;
      float casting=boxD(m-vec2(.0,1.54)-drift*.056,vec2(1.012,.582));
      float shelf=boxD(m-vec2(.0,.344)-drift*.118,vec2(1.75,.181));
      vec2 vase=m-vec2(${SerraRidgePlan.vaseOffset},.564)-drift*.12;
      visibility=(.32+.68*smoothstep(-.024,.064,casting))*(.24+.76*smoothstep(-.05,.075,shelf));
      visibility*=.32+.68*smoothstep(.078,.189,length(vec2(vase.x+.7*vase.y,.86*vase.y)));
    }else if((k==1.||k==34.)&&screen>0.){
      float offset=.022+.024*p.z;
      // A wider penumbra as the sun travels away from the glazing.
      visibility=.25*visibility+.1875*(sunny(p+vec3(offset,0.,0.))+sunny(p-vec3(offset,0.,0.))
                     +sunny(p+vec3(0.,0.,offset))+sunny(p-vec3(0.,0.,offset)));
    }
    float openSun=screen*bar*canopy*visibility;
    float north=exp(-.32*abs(p.z-.22)),south=exp(-.28*abs(7.816-p.z));
    float wallGap=min(min(p.x-29.18,37.819-p.x),min(p.z-.201,7.844-p.z));
    vec3 L=normalize(vec3(-slope.x,1.,-slope.y));
    vec3 baseLight=day*(.362+.187*N.y+.247*south+.53*north);
    light=baseLight+vec3(.472,.462,.441)*south*sat(N.z)+vec3(1.,.913,.746)*north*sat(-N.z);
    light+=vec3(3.866,2.976,1.942)*sat(dot(N,L))*openSun;
    vec3 local=vec3(p.x-29.799,p.y-1.031,abs(p.z-4.)-1.717);
    light+=lamp*(.061/(dot(local,local)+.093));
    if(k==0.||k==2.){
      c*=vec3(1.111,1.071,1.065)*(.924+.141*f(p.zy*14.67).b);
      occ=k==2.?ao(wallGap,.267,.427):ao(min(p.y,3.574-p.y),.293,.327);
      if(k==2.)light+=day*(.312+.109*south+.269*north);
      // R2 on the two bedroom faces only. The inside of the bath stays ivory.
      if(k==0.&&(abs(p.x-29.18)<.002||panelWall)){
        c*=vec3(${SerraSurvey.stormBlue})/vec3(${SerraSurvey.chalk})*limeFinish(uv,1.-sat(dot(N,V)));
        if(panelWall){
          vec2 m=p.zy-vec2(${SerraRidgePlan.screen[1]},${SerraRidgePlan.screen[2]});
          occ*=ao(boxD(m,vec2(1.012,.582)),.061,.49);
          occ*=ao(boxD(m+vec2(-.012,.023),vec2(1.014,.584)),.021,.326);
          occ*=ao(length((m+vec2(1.133,.99))*vec2(1.,.62))-.098,.062,.53);
          occ*=ao(boxD(p.zy-vec2(${SerraRidgePlan.media[1]},.344),vec2(1.61,.093)),.104,.62);
          occ*=ao(boxD(p.zy-vec2(${SerraRidgePlan.media[1]},.344),vec2(1.605,.091)),.023,.43);
        }
      }
      if(p.x<29.217&&k==0.){
        float side=abs(p.z-4.);
        vec2 dist=vec2(abs(side-round(side/1.90)*1.90),abs(p.y-2.17));
        float frame=boxD(dist,vec2(.931,.729));
        occ*=ao(max(frame,side-2.83),.041,.582);
        occ*=ao(boxD(vec2(side,p.y-.71),vec2(2.873,.52)),.141,.623);
        light+=day*(.193+.184*(1.-S(p.y-.71)));
      }
    }
    if(k==1.){
      vec2 feet=p.xz-vec2(${SerraRidgePlan.media.slice(0,2)});
      if(abs(feet.x)<.61&&abs(feet.y)<2.)
        occ=mix(occ,1.,S((.61-abs(feet.x))/.25)*S((2.-abs(feet.y))/.23));
      occ*=ao(boxD(vec2(feet.x,abs(feet.y)-1.118),vec2(.105,.2015)),.065,.78);
      occ*=ao(boxD(feet,vec2(.114,1.61)),.184,.41);
      occ*=ao(wallGap,.18,.43)*ao(boxD(p.xz-vec2(30.649,4.),vec2(1.198,1.398)),.141,.838);
      occ*=ao(boxD(p.xz-vec2(32.253,4.),vec2(.201,.926)),.144,.71);
      occ*=ao(length((p.xz-vec2(32.921,6.134))*vec2(.78,.96))-.21,.184,.583);
      occ*=ao(boxD(p.xz-vec2(36.695,3.718),vec2(1.174,1.939)),.161,.76);
      c*=vec3(.502,.446,.383)*(.842+.144*grit.g+.168*f(uv*vec2(.771,9.26)).b);
      // High pieces cast a diffuse floor shadow, while low feet retain contact.
      float overhead=texture2D(depthMap,(p.xz-room.xy)/room.zw,3.38).g;
      float kept=ao(boxD(p.xz-vec2(30.649,4.),vec2(1.18,1.38)),.176,.84);
      float raised=abs(p.z-4.);
      float benchGap=boxD(vec2(abs(p.x-32.253),raised),vec2(.19,.93));
      float foot=length(vec2(abs(p.x-32.253)-.167,raised-.834));
      float beneath=kept*ao(benchGap,.144,.54)*ao(foot-.033,.044,.849);
      if(p.x<32.72&&raised<2.95)
        occ=mix(occ,beneath*(1.-.44*S(4.1*overhead)),.78*S((32.72-p.x)*4.)*S((2.95-raised)*3.));
      glow+=north*vec3(.175,.146,.103)*pow(rim,.7);
    }
    if(k==17.){
      vec2 pelt=p.zy;
      vec2 border=abs(vec2(mod(p.z-1.134,1.433)-.7165,p.y-.706));
      float inset=min(.71-border.x,.506-border.y);
      float cord=edge(inset-.041,.0016,.001);
      c=vec3(.063,.05,.042)*(.81+.397*f(pelt*25.).r)+.067*cord;
      c*=ao(inset,.023,.37);spec=.054+.013*f(pelt*67.).r;
    }
    if(k==6.){
      vec3 sheet=paper(uv);
      c*=.811+.224*sheet.x-.147*sheet.y+.077*f(uv*27.6).g;
      occ=.967;light=day*(.731+.075*cos(.946*(p.z-4.))+.274*south+.22*north);
    }
    if(k==24.){c=vec3(.492,.381,.226);spec=0.;}
    if(k==15.&&abs(p.z-4.)>3.404){
      // The narrow gathered edges still pass diffuse light.
      glow=vec3(.038,.023,.012);
    }
    if(k==14.){
      float frost=.935+.071*f(uv*19.).r+.061*sat(-N.y);
      glow=vec3(3.014,1.879,.869)*frost*(1.-.472*rim);occ=1.;
      c*=.38;
    }
    if(k==7.||k==8.||k==20.||k==30.||k==31.||k==32.){
      float grain=.689+.356*f(uv*10.57).r+.186*f(uv*52.12).r;
      vec2 weft=k==31.?tag.zw:uv;
      vec3 fibre=texture2D(yarn,weft*19.61).rgb;
      float nap=.412+.541*fibre.r+.683*fibre.g;
      float cross=abs(p.z-4.);
      c=(id>1.2?vec3(.641,.491,.378):vec3(.731,.619,.531))*nap*grain;
      if(k==20.)c*=.476;
      if(k==30.){
        float stitch=edge(abs(tag.z)-1.55,.0027,.0018);
        float quilt=sin(tag.w*57.+1.46*sin(5.21*tag.z)+1.89*f(tag.zw*1.35).r);
        c*=vec3(.869,.907,.979)*(.995+.031*quilt-.178*stitch);
      }
      if(k==8.&&id>1.2){
        float edgeY=abs(p.y-.387);
        float stitch=.5+.5*cos(557.*p.z);
        c*=1.-edge(edgeY,.002,.0015)*(.14+.35*stitch);
      }
      bool bolster=k==8.&&abs(id-.436)<.001;
      if(bolster||k==31.||k==32.){
        float a=cross+(bolster?.233:0.);
        float panel=edge(a-.949,.139,.015);
        float pin=edge(a-.755,.009,.012)+edge(a-1.141,.009,.012);
        float band=.5+.5*sin(276.*a+.47*grit.b)*(1.-smoothstep(.004,.013,fwidth(a)));
        vec3 dye=mix(vec3(.113,.126,.151),vec3(.013,.025,.052),max(pin,panel));
        if(bolster)dye=mix(vec3(.012,.018,.032),vec3(.194,.176,.157),.632*pow(band,5.));
        c=dye*nap*grain*(.671+.368*band);
        if(k==32.)c*=.74;
      }
      if(k==30.||k==31.){
        occ*=ao(p.x-29.944,.171,.438);
        // A grazing fold below the fringes, and a softer one under the pillows.
        float band=abs(p.x-30.892);
        if(k==30.)occ*=ao(band-.434,.046,.439)*ao(p.x-30.205,.105,.327);
        if(k==31.)c*=.816+.28*grit.r;
      }
      if(k==8.)occ*=ao(p.y-.681,.066,.31);
      if(k==8.&&id>1.)occ=.64+.36*occ;
      glow+=rim*c*.137;
    }
    if(k==34.){
      // Oblique cut through a single block. Keep the same material
      // coordinates while crossing the bevel from the riser to the top.
      vec3 slab=p-vec3(35.206,.251,3.7125);
      vec2 bed=vec2(slab.z+.68*slab.x,slab.y+.316*slab.x+.006*slab.z);
      float sheen;
      vec2 plane=absN.y>.61?slab.zx:absN.z>.67?slab.xy:slab.zy;
      c=travertine(bed,plane,sheen)*vec3(.728,.633,.578);spec=.042*sheen;
      light=baseLight+day*.221+vec3(1.68,1.36,1.03)*sat(dot(N,L))*openSun;
      float eased=smoothstep(.026,.21,1.-max(absN.x,max(absN.y,absN.z)));
      c*=1.+.059*eased;
      float window=smoothstep(-.11,.71,-R.z)*smoothstep(-.23,.23,R.y);
      glow+=day*sheen*(.013+.087*rim)*window;
      occ=mix(occ,1.,.92);
      if(N.y>.3){
        vec2 vase=p.xz-vec2(${SerraRidgePlan.media[0]},${SerraRidgePlan.media[1]+SerraRidgePlan.vaseOffset});
        occ*=ao(length(vase)-.062,.017,.77)*ao(length(vase-vec2(.007,.025))-.079,.057,.32);
      }
      occ*=ao(35.446-p.x,.023,.45);
      if(N.y<-.54)occ*=ao(abs(abs(p.z-3.7125)-1.118)-.2,.042,.89);
    }
    if(k==4.&&id>=19.){
      vec2 block=p.xz-vec2(35.326,3.7125+1.118*(id-20.));
      // Vertical grain turns onto the end faces. Keep the two staves
      // bookmatched on either side of a very small joint.
      float seam=abs(block.y+.028);
      float column=seam+.77*(block.x+.105);
      vec2 stock=vec2(p.y+.033*id,column+.64*id);
      float curl=.007*sin(15.*stock.x+id)+.009*(f(stock*vec2(.8,1.17)).g-.5);
      float band=(column+curl)*68.;
      float rings=pow(.5+.5*sin(6.283*band),3.)*(1.-smoothstep(.08,.47,fwidth(band)));
      vec4 fiber=f(stock*vec2(.463,10.8));
      float cut=1.-smoothstep(.0003,.0008+.53*fwidth(seam),seam);
      c=timber(stock,id,.61)*vec3(.096,.087,.078)*(.82+.31*fiber.g-.092*rings-.161*cut);
      occ=ao(p.y-.012,.037,.49)*ao(.251-p.y,.056,.55);
      light=mix(baseLight+.123*day,light,.66);
      spec=.016+.011*fiber.g;
    }
    if(k==5.&&id==81.){
      c*=.47+.32*f(p.zy*vec2(.73,77.)).r;
      occ=.66;spec=.19;
    }
    if((k==19.||k==21.)&&id>90.){
      float inset=35.446-p.x;
      vec2 v=abs(p.zy-vec2(${SerraRidgePlan.screen[1]},${SerraRidgePlan.screen[2]}));
      float width=min(1.012-v.x,${SerraRidgePlan.screen[4]/2}-v.y);
      float contour=width+(.071-inset);
      float line=contour*464.+.55*grit.g;
      c*=vec3(.87,.76,.694)*(.99+.087*sin(line)*(1.-smoothstep(.58,2.7,fwidth(line))));
      occ=ao(inset,.02,.46)*ao(.024-width,.003,.31);
      spec=.048;
    }
    if(k==10.&&id==8.){
      float h=p.y-.437;
      float throwing=1037.*h+.56*grit.a+.85*sin(97.*h);
      float ring=sin(throwing)*(1.-smoothstep(1.14,3.7,fwidth(throwing)));
      vec4 slip=f(uv*vec2(8.8,16.3));
      float rimSlip=smoothstep(.247,.266,h);
      float foot=1.-smoothstep(.007,.021,h);
      float oxide=smoothstep(.33,.72,slip.g+.28*slip.r)*(.58+.42*grit.r);
      c*=vec3(.79,.784,.788)*(.834+.069*ring+.228*oxide);
      c=mix(c,vec3(.122,.069,.031)*(.67+.44*grit.r),.58*rimSlip+.49*foot);
      float window=edge(R.z+.67,.128,.212)*smoothstep(-.12,.38,R.y);
      glow+=day*window*(.011+.043*rimSlip+.012*oxide);
      spec=.05+.064*rimSlip+.018*oxide;
      occ=ao(h,.018,.73)*ao(abs(h-.254),.005,.27);
    }
    if(k==35.){
      vec2 coord=tag.zw;
      vec3 printColor=pow(texture2D(winter,coord).rgb,vec3(2.2));
      vec2 margins=min(coord,1.-coord)*vec2(1.966,1.105875);
      float lip=min(margins.x,margins.y);
      c=printColor;light=day*(.806+.075*north);occ=ao(lip,.009,.219);
      // The matte glass only picks up the tall window at shallow angles.
      // The mullion travels with the reflection as the visitor turns.
      float oblique=sq(1.-sat(dot(N,V)));
      float skyBand=smoothstep(.24,.88,-R.z)*smoothstep(-.59,-.24,R.y);
      float gaze=R.x*max(p.z,.2)/max(.14,-R.z)+p.x;
      float muntin=edge(gaze-33.5,.086,.119);
      float veil=skyBand*(1.-.69*muntin)*(.028+.157*oblique);
      glow=.072*printColor+vec3(.845,.927,1.)*(.018*oblique+veil);
    }
    if(k==33.){c=vec3(.398,.227,.114)*(.714+.379*id);spec=.042;}
    if(k==15.){
      vec3 fiber=paper(tag.zw);
      float crest=abs(N.z);
      float hem=edge(p.y-.087,.003,.004)+edge(p.y-3.454,.003,.004);
      float flax=texture2D(yarn,p.xy*14.).r;
      c=vec3(.762,.661,.516)*(.739+.211*fiber.x-.118*fiber.y+.22*flax-.116*hem);
      glow+=c*(.194+.311*crest+.17*north)*(.84+.224*grit.r);
      light*=.47+.33*crest;occ=ao(3.56-p.y,.18,.53);
    }
    if(k==12.){
      c=mix(vec3(.13,.122,.051),vec3(.449,.363,.102),id);
      if(p.x>35.17&&p.x<35.44&&p.z>2.31&&p.z<2.72){
        float husk=smoothstep(.72,.94,tag.w);
        c=mix(c*vec3(1.27,.94,.61),vec3(.079,.043,.012),.91*husk);
        glow+=vec3(.067,.038,.009)*rim*sat(dot(-N,L));
      }
    }
    if(k==10.&&id>1.&&id<2.)c=vec3(.462,.303,.149);
    if(k==18.&&p.x<30.1&&p.z<2.){
      c=vec3(.517,.474,.389)*(.923+.156*grit.g+.037*cos(761.*p.y));
      c+=vec3(.166,.119,.083)*rim;
      spec=.229;
    }
    if(k==25.)c=vec3(.204,.19,.16);
    if(p.z<-.032||p.z>8.31){
      float direct=sat(.763*grit.r+.76*grit.b);
      c=mix(vec3(.031,.064,.023),vec3(.298,.368,.077),sat(id*.7+tag.w*.32));
      if(k==28.)c=vec3(.426,.393,.361)*(.566+.709*f(uv*48.).b);
      if(k==41.)c=vec3(.333,.311,.275)*(.346+.58*f(uv*12.).g+.734*grit.b);
      if(k==42.)c*=.49;
      if(k==51.)c=vec3(.106,.061,.026);
      float back=S(.45+.63*dot(L,-V));
      light=day*(.681+2.396*direct)*(.664+.731*abs(dot(N,L)));
      if(k==64.||k==54.)light+=vec3(1.587,1.114,.352)*back;
      if(k==41.)light*=.713;
      occ=.613+.387*S(p.y*1.529);
      // Fade the exterior with the last part of the sweep through the window.
      if(p.z>8.31)scan=surveyFront(p-vec3(23.9,.05,8.2),second,53.);
      else scan=min(scan,surveyFront(vec3(p.x,0.,0.)-door.xyz,phase,door.w));
    }
    if(dusk>.5){
      float cone=1./(.34+dot(local,local)*.613);
      vec3 lamps=vec3(1.048,.583,.246)*cone;
      if(p.z<0.||p.z>8.)lamps=vec3(.058,.071,.123);
      light=vec3(.157,.179,.247)*(.819+.342*sat(N.y))+lamps;
      if(k==35.)glow=.19*c+glow*.26;
      else if(k!=14.)glow*=.237;
    }
  `;
  function create(RU,low,stock,dusk={value:0}){
    const g=new Batch(),b=new Batch(),cloth=new Batch(),shell=new Batch(),garden=new Batch();
    envelope(shell,cloth,low);ensuite(shell);bed(g,b,low);accents(g,low,shell);panelsOnWall(g);mediaWall(g,low);northCourt(garden,low);
    const surface=make(RU,low,stock,{name:'N2 | Indigo and ink',rect:[29,0,9,8],slope:[.942,1.432],origin:[38,.05,7.05,13.5],shade:[g,b],finish,art:painting(low),extra:'uniform float dusk; uniform sampler2D winter;'+SerraSurvey.limeFinish+SerraSurvey.travertine,lights:{dusk,winter:{value:winterLake(low)}}});
    const root=new T.Group();root.name='N2 | Ink ridge';root.position.set(-30,0,-24);
    for(const [batch,name] of [[shell,'Plaster and en suite'],[g,'Joinery, ink and opal'],[b,'Quilt and woven throw'],[cloth,'Pleated linen'],[garden,'North maple']])
      root.add(batch.mesh(surface,'N2 | '+name));
    const trees=root.children[4];
    return {root,update(s,value,patio){
      surface.uniforms.phase.value=value;surface.uniforms.second.value=patio;
      root.visible=!!host.__cam||s>1555&&s<2751||s>3320&&s<3630;
      trees.visible=!!host.__cam||s>1574&&s<2677||s>3320&&s<3630;
    }};
  }
  host.SerraRidge={create};
})(globalThis);
