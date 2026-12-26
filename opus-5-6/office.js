// O4, the paper workshop. The west wall is a backlit grid of shoji panels.
(function(host){
  'use strict';
  const T=host.THREE,{Batch,random}=SerraEntry,{K,ink,make}=SerraInterior;
  const {lathe,wall,rod,pad,turn,line}=SerraLiving.tools;
  const {vase,book,bowl,maple}=SerraSuite;
  const {sin,cos,PI,min,max,sqrt}=Math;
  const P=SerraOfficePlan,V=(...p)=>new T.Vector3(...p);
  // The two leading edges overlap by 156 mm. Set the left runner in front
  // of the right one across the centre pleat so the cloth never crosses.
  function drawLinen(g,compact){
    g.box(K.smoke,41,3.544,.392,4.484,.049,.185,.007);
    // A sheer on the back rail closes the oblique view through the lap.
    g.box(K.linen,41,1.785,.27,4.22,3.481,.004,0,8);
    for(const side of [-1,1]){
      const pleats=14,cols=pleats*(compact?10:17),rows=compact?13:29;
      const cloth=new T.PlaneGeometry(1,1,cols,rows),{position:p}=cloth.attributes;
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const u=i/cols,v=j/rows,s=side*.835,phi=2*PI*u*pleats;
        const a=phi+.221*sin(31*u+s)+v*(.33*cos(19*u+s)+.141*sin(51*u+2*v));
        const fold=.05*cos(a)+.009*cos(2*a-.9)+.008*sin(a*.49+v*2.1);
        const lead=Math.exp(-u*u*78);
        const x=41+side*(-.078+u*(2.254+.026*v*v)+.003*sin(a-v));
        const y=3.528-v*(3.489+.007*sin(31*u+s)+.004*sin(a));
        const z=.388+fold*(.84+.251*v)+.009*v*v*sin(15*u+side)-side*lead*.057;
        p.setXYZ(j*(cols+1)+i,x,y,z);
      }
      cloth.computeVertexNormals();
      g.add(cloth,K.curtain,side,0,0,0);
    }
  }
  function room(g,compact){
    drawLinen(g,compact);
    wall(g,K.floor,38.14,.17,43.837,5.993,-.022,.012);
    wall(g,K.ceiling,38.14,.172,43.84,5.989,3.569,3.59);
    wall(g,K.plaster,43.748,.172,43.864,6.03,.006,3.577);
    wall(g,K.plaster,38.161,.181,38.998,.239,.006,3.578);
    wall(g,K.plaster,43.003,.181,43.767,.239,.006,3.578);
    // A single tall light. Only the bottom and top rails cross its width.
    for(const x of [39.023,42.98])g.box(K.metal,x,1.791,.186,.061,3.561,.15,.005);
    for(const y of [.118,3.454])g.box(K.metal,41,y,.187,4.024,.182,.149,.004);
    const [x,z,w,d]=P.paper;
    g.box(K.paper,x,1.971,z,w,3.178,d,.004);
    for(let i=0;i<6;i++){
      for(let j=0;j<7;j++)g.box(K.woodY,x+.051,1.97,z-d/2+d*(i+j/7)/6,j?.011:.048,3.182,j?.009:.047,0,i+j*.128);
    }
    g.box(K.woodY,x+.053,1.97,z+d/2,.043,3.183,.05,.003);
    for(let j=0;j<=16;j++)g.box(K.woodZ,x+.062,.38+3.183*j/16,z,.019,j%4?.009:.042,d+.052,0,.1+j*.341);
    g.box(K.woodZ,x,.203,z,.19,.373,d+.048,.004,.34);
    for(const zz of [.384,5.887])g.box(K.plaster,38.19,1.79,zz,.082,3.585,.519);
    for(const y of [.062,3.534])g.box(K.smoke,43.731,y,3.127,.039,.039,5.731);
    for(const s of [-1,1]){
      const a=s<0?38.124:43.5,b=s<0?42.38:43.855;
      wall(g,K.plaster,a,5.984,b,6.216,0,3.638);
    }
    wall(g,K.plaster,42.38,5.984,43.5,6.216,2.831,3.638);
    for(const a of [42.399,43.481])g.box(K.woodY,a,1.411,6.1,.041,2.829,.268,.004);
    g.box(K.oak,42.94,2.816,6.1,1.108,.04,.265,.002);
    // A recessed oak door opens inward against the right wall.
    g.box(K.woodY,43.446,1.403,5.51,.058,2.761,1.045,.005);
    for(const s of [-1,1])g.box(K.brass,43.446+s*.063,1.011,5.176,.034,.039,.189,.008);
    wall(g,K.stone,38.02,6.214,43.81,7.977,-.026,.009);
    wall(g,K.ceiling,38.13,6.181,43.8,7.839,3.569,3.62);
    // The turn in the landing faces a shallow oak reveal. A dark floating
    // disc is inlaid in the plaster, separated by a brushed bronze edge.
    const face=V(0,0,1);
    g.box(K.smoke,40.055,1.786,6.229,3.781,3.545,.022);
    for(let i=0;i<38;i++)
      g.box(K.woodY,38.27+.098*i,1.781,6.268,.068,3.424,.066,.006,i*.284,2);
    for(const y of [.057,3.504])g.box(K.cedar,40.082,y,6.261,3.72,.021,.05,.002);
    // A spun rim, a recessed mat and a paper disk sit on the same axis.
    const steps=compact?64:128;
    for(const [k,r,t,z] of [[K.smoke,.533,.025,6.31],[K.brass,.571,.03,6.337],[K.ink,.559,.004,6.354],[31,.551,.004,6.358]])
      g.add(new T.CylinderGeometry(r,r,t,steps).rotateX(PI/2),k,.5,40.286,1.589,z);
    g.add(new T.TorusGeometry(.566,.005,8,steps),K.brass,.81,40.286,1.589,6.354);
    g.box(K.woodY,43.754,1.8,7.003,.103,3.598,1.723,.009);
    for(let i=0;i<21;i++)g.box(K.smoke,43.661,1.8,6.273+i*.074,.096,3.58,.042,.003,.23*i);
    for(const a of [38.46,39.62,40.78,41.94,43.1]){
      g.box(K.metal,a,3.561,7.04,.367,.017,.047,.004);
      g.box(K.light,a,3.551,7.04,.325,.006,.018,.002);
    }
    for(const a of [6.506,7.594])g.box(K.woodY,38,1.48,a,.29,2.96,.042,.005);
    g.box(K.woodZ,38,2.979,7.05,.295,.05,1.13);
    g.box(K.woodY,37.433,1.471,7.558,1.063,2.871,.059,.006,1.7);
    g.box(K.brass,37.026,1.047,7.501,.179,.028,.058,.005);
    for(const x of [38.241,39.408])g.box(K.metal,x,1.765,8.068,.047,3.476,.042,.003);
    for(const y of [.037,3.501])g.box(K.metal,39.45,y,8.074,2.537,.046,.073);
    // Keep the glass entry clear. Two standoffs return to the sliding stile.
    for(const y of [.915,1.67]){
      g.disc(K.smoke,39.405,y,8.102,.028,.022,face);
      rod(g,K.brass,V(39.405,y,8.11),V(39.405,y,8.183),.011,.013,.5,24);
    }
    rod(g,K.brass,V(39.405,.832,8.18),V(39.405,1.752,8.18),.015,.015,.53,32);
    for(const y of [.843,1.741])g.disc(K.smoke,39.405,y,8.18,.0155,.006);
    for(const z of [8.016,8.127])g.box(K.metal,39.45,.02,z,2.536,.014,.009,.002);
  }
  function table(g,compact){
    const [x,z,w,d]=P.desk;
    const r=.201,D=d/2,L=w/2;
    // Full radius in plan, with a narrow rolled edge and a shallow
    // underside bevel. Extrude the slab without distorting its grain.
    const shape=new T.Shape();
    shape.moveTo(-L+r,-D);shape.lineTo(L-r,-D);
    shape.quadraticCurveTo(L,-D,L,-D+r);shape.lineTo(L,D-r);
    shape.quadraticCurveTo(L,D,L-r,D);shape.lineTo(-L+r,D);
    shape.quadraticCurveTo(-L,D,-L,D-r);shape.lineTo(-L,-D+r);
    shape.quadraticCurveTo(-L,-D,-L+r,-D);
    const geo=new T.ExtrudeGeometry(shape,{depth:.051,bevelThickness:.007,bevelSize:.005,bevelSegments:3,curveSegments:9});
    geo.rotateX(-PI/2);
    g.add(geo,K.woodZ,.342,x,.718,z);
    g.box(K.woodY,x-.048,.371,z+1.17,1.021,.695,.629,.092,.31,6);
    for(let i=0;i<3;i++)g.box(K.oak,x-.051,.149+.222*i,z+1.492,.865,.217,.025,.005,i*.761);
    for(let i=0;i<3;i++){
      g.box(K.smoke,x-.051,.204+.222*i,z+1.506,.139,.014,.005,.002);
      g.box(K.brass,x-.051,.21+.222*i,z+1.508,.142,.005,.011,.002);
    }
    // Tapered second support with an elliptical section.
    const arc=new T.LatheGeometry([[.31,0],[.324,.039],[.303,.34],[.327,.566],[.363,.692]].map(q=>new T.Vector2(...q)),36);
    arc.scale(1,1,.44);g.add(arc,K.woodY,2,x,.023,z-1.168);
    g.box(K.leather,x-.168,.78,z-.06,.58,.008,1.303,.004);
    g.box(K.metal,x+.217,.792,z-.276,.337,.022,.346,.008);
    rod(g,K.metal,V(x+.286,.792,z-.276),V(x+.182,1.127,z-.276),.023);
    const first=g.p.length;
    g.box(K.metal,0,0,0,.025,.483,.938,.014,.56,3);
    g.box(K.slate,.013,0,0,.002,.452,.907,.001);
    for(let i=0;i<21;i++)g.box(K.ink,.0145,.177,(i-10)*.014,.002,.023,.005,.0008);
    g.box(K.ink,-.017,0,0,.004,.448,.905,.002);
    turn(g,first,x+.182,1.157,z-.276,.237,0,-.083);
    g.box(K.metal,x-.224,.796,z-.237,.154,.024,.508,.008);
    for(let i=0;i<5;i++)for(let j=0;j<14;j++)
      g.box(K.leather,x-.284+.03*i,.811,z-.463+.034*j,.024,.009,.03,0,1);
    g.oval(K.stone,x-.202,.806,z+.179,.052,.026,.071);
    g.box(K.metal,x-.224,.83,z+.179,.012,.006,.005,.002);
    // Keep the notebook out of the lip of the cup.
    // Pencil and a slim, closed linen notebook clear of the mouse pad.
    for(const y of [.78,.808])g.box(K.cedar,x+.205,y,z+.672,.221,.005,.299,.002,.618);
    g.box(K.white,x+.205,.794,z+.672,.213,.023,.29,.002);
    rod(g,K.metal,V(x+.234,.817,z+.579),V(x+.219,.817,z+.721),.005);
    rod(g,K.brass,V(x+.219,.817,z+.721),V(x+.218,.817,z+.735),.005,.001);
    bowl(g,x-.012,.776,z+.645,.095,4);
    g.disc(K.ink,x-.012,.836,z+.645,.077,.002);
    lathe(g,K.clay,x-.025,.776,z+1.217,[[0,0],[.096,.001],[.112,.006],[.127,.014],[.143,.032],[.15,.063],[.149,.084],[.145,.101],[.135,.119],[.115,.137],[.081,.153],[.056,.16],[.045,.169],[.044,.185],[.047,.189],[.046,.192],[.039,.192],[.036,.187],[.037,.158]],.54,64);
    g.disc(K.ink,x-.025,.949,z+1.217,.038,.003);
    maple(g,x-.025,.957,z+1.217,.594,306);
    const [a,b,u,v]=P.rug;
    g.box(K.rug,a,.021,b,u,.017,v,.006);
    g.hem(K.seam,a,b,u,v,.010,.0415,0,.021);
    const [cx,cz,cw,cd]=P.chest;
    g.box(K.smoke,cx,.403,cz,cw-.072,.79,cd-.023,.009);
    for(let i=0;i<6;i++)g.box(K.woodY,cx-cw*.5,.438,cz+(i-2.5)*cd/6,.039,.742,cd/6-.005,.003,.928+i*.168);
    for(let i=0;i<3;i++){
      for(const side of [-1,1])g.box(K.brass,cx-cw*.5-.027,.66,cz+(i-1)*cd/3+side*.024,.017,.087,.008,.003);
    }
    g.box(K.woodZ,cx-.012,.832,cz,cw+.043,.047,cd,.007,7);
    vase(g,cx-.05,.856,3.112,.336,77);
    book(g,cx-.012,.857,4.104,.296,1.58,1);
    // Black museum mount around a single low-contrast ink wash.
    g.box(K.metal,43.714,2.025,3.432,.043,1.664,2.031,.003);
    g.box(K.white,43.689,2.025,3.432,.009,1.639,2.008);
    g.add(new T.PlaneGeometry(1.614,1.324).rotateY(-PI/2),K.print,0,43.681,2.024,3.432);
  }
  function strapSeat(g,x,z,angle){
    const st=g.p.length;
    for(const s of [-1,1]){
      rod(g,K.metal,V(s*.281,.029,.273),V(s*.25,.608,.188),.013,.019);
      rod(g,K.metal,V(s*.279,.029,-.267),V(s*.249,.826,-.287),.014,.017);
      for(const sign of [-1,1])g.disc(K.brass,s*.282,.607,sign*.191,.008,.007,V(1,0,0));
      g.box(K.metal,s*.263,.62,-.026,.032,.038,.502,.012);
      g.box(K.metal,s*.263,.447,.003,.033,.034,.503,.01);
    }
    for(const z of [-.234,.244])g.box(K.metal,0,.442,z,.562,.036,.042,.01);
    for(const h of [.452,.832])g.box(K.metal,0,h,-.219-(h-.452)*.226,.554,.034,.038,.01);
    // Independent leather straps pass over and under their neighbours.
    for(let back=0;back<=1;back++)for(let dir=0;dir<=1;dir++){
      const n=back?8:10,w=.514,h=back?.387:.476;
      for(let j=0;j<(dir?n:10);j++){
        const m=(dir?10:n)*4,geo=new T.PlaneGeometry(1,1,3,m),v=geo.attributes.position;
        for(let t=0;t<=m;t++)for(let u=0;u<=3;u++){
          const a=(j+.089+u*.274)/(dir?n:10),b=t/m;
          const X=dir?b:a,Y=dir?a:b;
          const wave=(dir?1:-1)*.0042*sin(X*10*PI)*sin(Y*n*PI);
          const sink=wave-.034*sin(X*PI)*sin(Y*PI)-.0055*sin(u*PI/3);
          const y=back?.451+Y*h:.451+sink;
          const d=back?-.22-.087*Y+sink:(Y-.5)*h;
          v.setXYZ(t*4+u,(X-.5)*w,y,d);
        }
        geo.computeVertexNormals();g.add(geo,K.strap,dir+.117*j,0,0,0);
      }
    }
    turn(g,st,x,0,z,angle);
  }
  function lounge(g,compact){
    for(const [x,z,,,a] of P.visitors)strapSeat(g,x,z,-a*PI/180);
    let st=g.p.length;
    g.disc(K.metal,0,.24,0,.035,.332);
    for(let i=0;i<5;i++){
      const s=i*2*PI/5,b=V(.313*sin(s),.084,.313*cos(s));
      rod(g,K.metal,V(0,.147,0),b,.023,.018);
      g.oval(K.ink,b.x,.06,b.z,.032,.031,.034);
    }
    pad(g,0,.448,0,.652,.134,.607,.046,0,0,-1,0,compact);
    pad(g,0,.785,-.259,.633,.664,.138,.058,0,-.163,-1,1,compact);
    g.disc(K.leather,0,1.092,-.271,.107,.62,V(1,0,0));
    for(const s of [-1,1])g.box(K.metal,s*.312,.56,.014,.036,.202,.426,.016);
    turn(g,st,P.seat[0],0,P.seat[1],PI/2);
    st=g.p.length;
    pad(g,0,.421,.022,.764,.158,.796,.051,0,0,.793,0,compact);
    pad(g,0,.743,-.311,.756,.647,.213,.053,0,-.241,.81,1,compact);
    for(const s of [-1,1]){
      for(const z of [-.369,.35])rod(g,K.metal,V(s*.409,.013,z),V(s*.394,.625,z*.825),.023,.02);
      g.box(K.smoke,s*.391,.624,-.008,.044,.045,.72,.01);
      g.box(K.metal,s*.38,.311,0,.041,.061,.714,.009);
    }
    g.box(K.metal,0,.32,0,.8,.055,.39);
    turn(g,st,P.chair[0],0,P.chair[1],-P.chair[4]*PI/180);
    st=g.p.length;
    pad(g,0,.372,0,.667,.127,.514,.037,0,.065,.88,0,compact);
    g.box(K.metal,0,.304,0,.647,.034,.484,.009);
    for(const a of [-1,1])for(const b of [-1,1])rod(g,K.metal,V(a*.302,.012,.212*b),V(a*.288,.308,.201*b),.016);
    turn(g,st,P.stool[0],0,P.stool[1],-P.stool[4]*PI/180);
    const [x,z]=P.lamp;
    g.disc(K.metal,x,.031,z,.202,.037);
    rod(g,K.metal,V(x,0,z),V(x,1.476,z),.011);
    g.disc(K.brass,x,1.44,z,.023,.073);
    g.disc(K.brass,x-.648,1.471,z+.047,.024,.026);
    rod(g,K.metal,V(x+.053,1.438,z),V(x-.681,1.438,z+.047),.012);
    lathe(g,K.metal,x-.648,1.338,z+.047,[[.138,0],[.14,.014],[.049,.133],[.024,.14],[.001,.142]],.27,32);
    g.disc(K.light,x-.648,1.336,z+.047,.126,.008);
    lathe(g,K.woodY,43.45,.012,1.734,[[0,0],[.184,0],[.113,.307],[.12,.366],[.242,.378],[.243,.419],[0,.426]],4);
    book(g,43.457,.438,1.731,.289,1.519,.91);
  }
  function lantern(g){
    const [x,z]=P.desk;
    for(const r of [-.561,.561]){
      rod(g,K.metal,V(x,2.161,z+r),V(x,3.575,z+r),.007);
      g.box(K.metal,x,3.554,z+r,.079,.033,.111);
    }
    const rows=68,profile=[];
    for(let i=0;i<=rows;i++){
      const t=i/rows;
      profile.push(new T.Vector2(.141*Math.pow(max(0,sin(t*PI)),.52),2.185*(t-.5)));
    }
    const shell=new T.LatheGeometry(profile,36);
    shell.scale(1,1,1.33);shell.rotateX(PI/2);
    g.add(shell,K.light,13,x,2.046,z);
    for(const side of [-1,1])g.disc(K.brass,x,2.046,z+side*1.086,.026,.014,V(0,0,1));
    for(let i=0;i<14;i++){
      const a=i*PI/7,spine=[];
      for(let j=0;j<=20;j++){
        const t=j/20,b=.142*sqrt(sin(PI*t));
        spine.push(V(x+b*cos(a),2.046+b*1.33*sin(a),z+(t-.5)*2.185));
      }
      line(g,K.woodZ,spine,.00187,.164*i,24,4);
    }
    for(let i=1;i<34;i++){
      const t=i/34;
      const ring=new T.TorusGeometry(.143*Math.pow(sin(PI*t),.52),.0029,4,32);
      ring.scale(1,1.33,1);g.add(ring,K.woodZ,i*.37,x,2.046,z+(t-.5)*2.185);
    }
  }
  host.SerraOfficeParts={room,table,lantern,lounge};
})(globalThis);
