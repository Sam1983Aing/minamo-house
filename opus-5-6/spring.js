// P5 | The south court. Plan coordinates in metres, shared with the ink drawing.
(function(host){
  'use strict';
  const T=host.THREE,{random,Batch}=host.SerraEntry;
  const {stone,tuft,fern,maple,depth}=host.SerraGarden;
  const {pad,turn,rod,lathe}=host.SerraLiving.tools;
  const {vertex,fragment}=host.SerraCrossing;
  const {curb,lip,seats,bench,shade,daybed,table,pot,maple:tree}=host.SerraSpringPlan;
  const V=(...a)=>new T.Vector3(...a);
  const wood=7,slate=4,linen=8,iron=5;
  // Every piece of timber remembers how it was cut: metres along the grain and metres across it, before the chair is
  // turned to face the water. The two end faces are marked, so they can show their rings.
  class Joinery extends Batch{
    static timber(kind){return kind===6||kind===7||kind===18;}
    box(kind,x,y,z,w,h,d,...rest){
      const from=this.p.length;
      super.box(kind,x,y,z,w,h,d,...rest);
      if(!Joinery.timber(kind))return;
      const mid=[x,y,z],size=[w,h,d],L=size.indexOf(Math.max(...size)),A=(L+1)%3,B=(L+2)%3;
      for(let i=from;i<this.p.length;i+=3){
        const u=this.p[i+L]-mid[L],a=this.p[i+A]-mid[A],b=this.p[i+B]-mid[B],k=i/3*4,end=Math.abs(this.n[i+L])>.8;
        this.a[k+2]=end?100+a:u;this.a[k+3]=end?b:a+b;
      }
    }
    add(geo,kind,id,x,y,z){
      const from=this.a.length;
      super.add(geo,kind,id,x,y,z);
      if(!Joinery.timber(kind))return;
      const {position:p,normal:n,uv}=geo.attributes,q=geo.parameters||{};
      if(geo.type==='CylinderGeometry')for(let i=0;i<uv.count;i++){
        this.a[from+i*4+2]=uv.getY(i)*q.height;this.a[from+i*4+3]=uv.getX(i)*6.2832*q.radiusTop;
      }
      // Turned from one wide board, so the grain runs straight across the dish.
      if(geo.type==='LatheGeometry')for(let i=0;i<p.count;i++){
        this.a[from+i*4+2]=p.getX(i)*.83+p.getZ(i)*.56;this.a[from+i*4+3]=p.getZ(i)*.83-p.getX(i)*.56;
      }
    }
  }
  function masonry(b){
    const rng=random(374);
    // Each stone has four visible arrises separated by a moss joint.
    b.box(2,50.521,-.03,42.819,18.65,.061,3.601);
    // A planted joint binds the terrace to the raised coping. Leave a
    // narrow passage on both sides and return around the far bank.
    b.box(2,53.358,-.022,45.116,13.273,.089,.634);
    b.box(2,51.096,-.025,51.395,21.14,.101,4.486);
    b.box(2,60.696,-.022,46.669,1.074,.082,5.021);
    for(let i=0;i<11;i++){
      const x=52.043+i*.735;
      b.box(9,x,-.005,45.147,.701,.102,.482,.011,rng());
    }
    for(let i=0;i<14;i++){
      const u=i/13;
      const x=60.23-10.144*u,z=49.789+2.269*Math.sin(u*Math.PI);
      const start=b.p.length;
      b.box(3,0,0,0,.733,.086,.611,.033,.623*rng());
      turn(b,start,x,.009,z,.567*Math.cos(u*Math.PI));
    }
    for(let i=0;i<16;i++)for(let j=0;j<4;j++){
      const x=41.801+1.16*i,z=41.518+j*.967;
      if(j>=2&&x<46.93)continue;
      b.box(9,x,-.006,z,1.116,.105,.929,.008,rng());
    }
    for(const [x,z,angle] of [[60.18,44.42,12],[60.56,45.36,-7],[60.61,46.22,5],[60.61,47.11,7],
      [60.58,48.01,-3],[60.56,48.91,9]]){
      const start=b.p.length;
      b.box(3,0,0,0,.739,.094,.794,.044,rng());turn(b,start,x,.004,z,angle*Math.PI/180);
    }
    for(const [x,z,w,d,y] of curb){
      const n=w>d?7:3;
      for(let j=0;j<n;j++){
        const r=(j+.5)/n-.5;
        b.box(9,x+(w>d?w*r:0),.05,z+(w>d?0:d*r),w>d?w/n-.004:w,2*(y-.05),w>d?d:d/n-.004,.012,rng(),3);
      }
    }
    // A narrow reveal and a continuous lintel around the glazing.
    // (The first piece covers the end of the wall too. A hand of raw concrete stood there and turned pink in the shade.)
    for(const [a,c] of [[50.548,51.398],[55.099,55.629],[57.371,57.899],[58.603,59.19]]){
      b.box(25,(a+c)/2,1.796,41.194,c-a,3.594,.045,.003);
    }
    b.box(25,50,3.772,41.194,18.391,.355,.045,.003);
    b.box(5,50,3.596,41.219,18.391,.018,.029);
    for(const u of [51.414,53.238,55.082,55.649,57.35,57.919,58.574])
      b.box(5,u,1.799,41.205,.032,3.577,.066);
    b.box(26,53.247,1.8,41.165,3.648,3.538,.009);
    b.box(26,58.251,1.8,41.165,.691,3.538,.009);
    for(let j=0;j<35;j++){
      const x=51.485+j*.103;
      b.box(wood,x,1.721,41.112,.019,3.554,.089,.003,2.36+.009*j);
    }
    // Stone runs past the coping so the free surface can fall clear.
    b.box(slate,lip[0]-.362,.308,lip[2],.711,.208,.694,.029,.8);
    b.box(3,lip[0]-.354,lip[1]-.037,lip[2],.712,.066,.644,.012,.24);
    b.box(slate,lip[0]-.069,lip[1]-.006,lip[2],.141,.008,.447,.002);
    for(const side of [-1,1])b.box(3,lip[0]-.315,lip[1]-.008,lip[2]+side*.278,.577,.078,.109,.014,.83);
  }
  function terrace(b,low){
    for(const [x,z,,,yaw] of seats){
      const start=b.p.length;
      for(const u of [-1,1]){
        for(const v of [-1,1]){
          const back=v===-1;
          rod(b,wood,V(u*.397,.047,v*.39),V(u*.397,back?.796:.574,back?-.448:.33),.029,.023,2.2,28);
        }
        b.box(wood,.399*u,.569,-.043,.083,.049,.857,.016,.29,3);
        b.box(wood,.402*u,.221,0,.049,.114,.824,.005,.43);
        b.box(wood,0,.221,u*.384,.79,.104,.047,.006,.54);
      }
      for(let j=0;j<5;j++)b.box(wood,0,.349+.101*j,-.402-.011*j,.829,.068,.034,.009,.21*j);
      pad(b,0,.331,.042,.752,.169,.786,.053,0,0,.2,0,low);
      pad(b,0,.604,-.289,.714,.52,.183,.076,0,-.213,.3,linen,low);
      pad(b,x<56?.054:-.071,.526,-.127,.529,.261,.161,.063,.017,-.297,x<56?.2:1.15,2,low,x<56?.046:-.057);
      turn(b,start,x,0,z,yaw*Math.PI/180);
    }
    const [x,z,D]=table,r=D*.5;
    lathe(b,3,x,.046,z,[[0,0],[.248,0],[.253,.048],[.317,.069],[.406,.134],[.478,.223],[r,.298],[r,.318],[r-.011,.332],[0,.332]],.36,low?32:56);
    // A foot ring leaves a thin shadow between the tray and granite.
    lathe(b,wood,x,.378,z,[[0,.006],[.241,.006],[.244,0],[.252,0],[.256,.006],[.304,.006],
      [.336,.016],[.347,.029],[.349,.037],[.346,.041],[.341,.038],[.336,.024],[.309,.016],[0,.016]],.28,low?40:72);
    for(const side of [-1,1]){
      const X=x+.183*side,Z=z+.081;
      lathe(b,10,X,.394,Z,[[0,.004],[.027,.004],[.028,0],[.033,0],[.034,.007],[.044,.013],
        [.053,.044],[.051,.069],[.049,.071],[.046,.069],[.046,.039],[.038,.017],[0,.014]],.56,low?20:36);
      lathe(b,21,X,.447,Z,[[.048,0],[.045,-.001],[0,-.001]],.63,28);
    }
    lathe(b,10,x,.394,z,[[0,0],[.053,0],[.072,.026],[.09,.071],[.083,.11],[.036,.159],[.029,.2],[.02,.202],[.021,.174]],.83);
    // Two cut branches, each bent the way it grew, with real leaves: a pointed blade folded along its rib, sitting on a
    // short stalk, alternate along the twig and turned to the light. (They were flat green discs.)
    const blade=(at,way,long,wide,hue)=>{
      const f=way.clone().normalize(),r=new T.Vector3().crossVectors(f,V(0,1,0)).normalize(),n=new T.Vector3().crossVectors(r,f).normalize();
      const rows=low?5:8,start=b.p.length/3;
      for(let i=0;i<=rows;i++){
        const t=i/rows,w=wide*Math.pow(Math.sin(Math.PI*Math.pow(t,.72)),.86)*(1-.12*t),droop=-.26*long*t*t;
        for(const e of [-1,0,1]){
          const q=at.clone().addScaledVector(f,long*t).addScaledVector(r,e*w).addScaledVector(n,Math.abs(e)*w*.34+droop);
          const m=n.clone().addScaledVector(r,-e*.33).addScaledVector(f,.42*t).normalize();
          b.point(q.x,q.y,q.z,m.x,m.y,m.z,24,hue,e,.42+.5*t-.16*(e===0?1:0));
        }
        if(i){const k=start+3*i;b.i.push(k-3,k-2,k,k,k-2,k+1,k-2,k-1,k+1,k+1,k-1,k+2)}
      }
    };
    const pick=SerraEntry.random(5521),neck=V(x,.548,z);
    for(const [u,rise,lean] of [[-1,.352,.215],[1,.276,.243]]){
      const joints=low?6:9,line=[];
      for(let j=0;j<=joints;j++){
        const t=j/joints;
        line.push(neck.clone().add(V(lean*u*(.38*t+.62*t*t)+.011*Math.sin(j*2.4),rise*(t-.13*t*t)+.004*Math.cos(j*3.1),.052*u*t+.013*Math.sin(j*1.7+u))));
      }
      for(let j=1;j<=joints;j++)rod(b,11,line[j-1],line[j],.0042-.0031*(j-1)/joints,.0042-.0031*j/joints);
      for(let j=2;j<=joints;j++)for(let twin=0;twin<(j===joints?3:2);twin++){
        const side=(j+twin)%2?1:-1,stem=line[j].clone().sub(line[j-1]).normalize();
        const across=new T.Vector3().crossVectors(stem,V(0,1,0)).normalize();
        const way=stem.clone().multiplyScalar(j===joints?.9:.55).addScaledVector(across,side*(.62+.4*pick())*(twin===2?.12:1)).add(V(0,.12+.3*pick(),.35*(pick()-.5)));
        const from=line[j].clone().lerp(line[j-1],twin*.45),tip=from.clone().addScaledVector(way.clone().normalize(),.011);
        rod(b,11,from,tip,.0011,.0008);
        blade(tip,way,.046+.021*pick(),.0118+.0042*pick(),.34+.44*pick());
      }
    }
    const [X,Z,W,DZ]=bench;
    for(const u of [-1,1])b.box(wood,X,.213,Z+u*(DZ/2-.105),W-.021,.357,.148,.011,2.16);
    for(let j=0;j<3;j++)b.box(wood,X+(j-1)*W/3,.412,Z,W/3-.005,.13,DZ,.009,2.51+j*.13);
    lathe(b,10,pot[0],.046,pot[1],[[0,0],[.236,0],[.309,.139],[.357,.442],[.331,.608],[.296,.61],[.275,.574],[0,.548]],.43);
    for(let i=0;i<3;i++)fern(b,pot[0]+.093*Math.sin(i*2),.601,pot[1]+.095*Math.cos(i*2),.662,i+37,low);
  }
  function pavilion(b,low){
    const [x,z,w,d]=shade;
    // The slats rest on a recessed skirt. Leave a real reveal at the outer lip.
    b.box(18,x,.088,z,w-.086,.101,d-.082,.005,.3);
    for(let i=0;i<24;i++){
      const Z=z+(i-11.5)*d/24;
      b.box(6,x,.162,Z,w,.063,d/24-.006,.005,(i*17%23)*.041,2);
      if(!low)for(const sign of [-1,1])for(const m of [-1,1]){
        const X=x+sign*(w*.5-.093);
        rod(b,18,V(X,.19,Z+m*.037),V(X,.1938,Z+m*.037),.0052,.0052,.42,8);
      }
    }
    for(const i of [-1,1]){
      for(const j of [-1,1]){
        const X=x+i*(w/2-.165),Z=z+j*(d/2-.165);
        b.box(iron,X,.203,Z,.186,.018,.186,.005,.49,2);
        b.box(iron,X,.239,Z,.149,.064,.149,.004,.64,2);
        b.box(wood,X,1.459,Z,.138,2.386,.138,.007,2.26+.163*j,3);
        b.box(wood,X,2.562,Z,.21,.062,.194,.005,.27,2);
        rod(b,iron,V(X,.239,Z),V(X+.077*i,.239,Z),.009,.008,.47,12);
        for(const v of [-1,1]){
          rod(b,18,V(X,2.76+.034*v,Z),V(X,2.76+.034*v,Z+j*.085),.011,.01,.32,12);
        }
      }
      b.box(wood,x,2.763,z+i*(d/2-.165),w+.274,.198,.168,.009,.526,3);
      b.box(wood,x+i*(w/2-.165),2.65,z,.158,.146,d+.19,.008,1.571,3);
    }
    for(let i=0;i<29;i++)b.box(wood,x+(i-14)*.155,2.933,z,.074,.159,d+.328,.006,1.112+(i*19%29)*.027,low?1:2);
    const [X,Z,W,D]=daybed;
    for(const i of [-1,1])b.box(iron,X+i*1.19,.254,Z,.062,.149,1.23);
    b.box(wood,X,.353,Z,W,.137,D,.014,.516);
    pad(b,X,.533,Z,W-.047,.235,D-.038,.064,0,0,.3,0,low);
    for(let i=-1;i<=1;i++){
      pad(b,X+i*.952,.889,Z-.524,.958,.588,.274,.082,i*.018,-.24-.03*i,.34+.13*i,linen,low);
      pad(b,X+i*.756,.854+.017*i,Z-.235-.043*i,.535,.423+.019*i,.225,.091,-i*.13,-.316,i===0?1.18:.79,2,low,i*.084-.037);
    }
    for(let i=0;i<42;i++)if(i<18||i>31)b.box(18,41.23,.801,44.21+.129*i,.094,1.637,.117,.003,2.121+i*.016);
  }
  function understory(g,pavilionBank,low,plant){
    const rng=random(1018);
    const ledge=[[52.213,46.551,1.212,.582,1.112],[52.128,47.219,.999,.539,.863],[52.253,47.801,1.059,.473,.837],
      [51.522,46.084,1.058,.469,1.318],[51.718,48.373,1.38,.451,1.123],[52.351,48.785,1.129,.608,1.073],
      [50.255,46.946,1.546,.415,1.526],[49.24,46.386,1.612,.316,1.01],[48.53,47.046,1.08,.531,1.34],
      [46.835,47.052,1.89,.973,1.812],[45.52,46.11,1.35,.378,1.348],[43.396,45.95,1.403,.648,.943]];
    for(const [x,z,w,h,d] of ledge){
      const id=Math.floor(rng()*651);
      // Split on the joints between boulders. A stone and its tufts
      // always appear in the same pass, even at the lip of the cascade.
      const bank=x<49.8?pavilionBank:g;
      host.SerraGarden.wornStone(bank,x,.027,z,w,h,d,id,.036,1,low);
      for(let j=0;j<4;j++){
        const a=j*1.571+rng(),X=x+.504*w*Math.cos(a),Z=z+.511*d*Math.sin(a);
        if(X>52.454&&Math.abs(Z-47.131)<.447)continue;
        tuft(bank,X,.008,Z,.381+rng()*.234,.085+.146*rng(),.534+rng()*.188,id+j,low);
        if(j%2===0)fern(bank,X,.124,Z,.281+.235*rng(),id+j,low);
      }
    }
    // A scattering of low sedge and broken stone follows the bank rather
    // than the straight front of the deck. Keep the aisle free.
    const western=random(621);
    for(let i=0;i<37;i++){
      const x=42.018+.195*i,z=46.56+.47*Math.sin(x*2)+.31*western();
      const width=.095+.268*western();
      host.SerraGarden.wornStone(pavilionBank,x,.029,z,width,width*.58,width*.771,7532+i,.008,1,true);
      if(i%3===0)host.SerraGarden.rush(pavilionBank,x,.094,z+.281,width+.159,667+i,low,true);
      if(i%4===0)fern(pavilionBank,x,.137,z-.342,.312+.197*western(),5403+i,low);
    }
    // Buttress roots narrow and dive into the moss. The crowns retain the
    // agreed silhouette. The rock shelf is kept clear of the water outlet.
    const bankRng=random(8551);
    for(let i=0;i<9;i++){
      const a=i*2.4,dx=Math.sin(a),dz=Math.cos(a),r=.51+.39*bankRng();
      const path=new T.CatmullRomCurve3([V(tree[0],.456,tree[1]),V(tree[0]+.157*dx,.165,tree[1]+.159*dz),
        V(tree[0]+.42*dx,.109,tree[1]+.42*dz),V(tree[0]+r*dx,-.025,tree[1]+r*dz)]);
      const mesh=new T.TubeGeometry(path,14,1,10,false),pos=mesh.attributes.position;
      for(let j=0;j<pos.count;j++){
        const t=Math.floor(j/11)/14,center=path.getPointAt(t),v=V().fromBufferAttribute(pos,j);
        v.sub(center).multiplyScalar(.095*(1-t)**1.46+.009).add(center);
        pos.setXYZ(j,v.x,v.y,v.z);
      }
      mesh.computeVertexNormals();g.add(mesh,11,.42,0,0,0);
      tuft(g,tree[0]+dx*r,.005,tree[1]+dz*r,.59,.126,.497,876+i,low);
    }
    for(let i=0;i<(low?25:65);i++){
      const x=51.4+bankRng()*.966,z=45.47+3.73*bankRng();
      if(x>52.06&&Math.abs(z-lip[2])<.355)continue;
      const size=.036+bankRng()**2*.163;
      host.SerraGarden.wornStone(g,x,.042,z,size,size*.57,size*.797,8546+i,0,1,true);
      if(i%6===1)fern(g,x,.061,z,.31+.169*bankRng(),184+i,low);
    }
    maple(g,tree[0],.023,tree[1],1.914,1.603,.826,723,low,true);
    for(const [x,z,s] of [[43.448,46.34,1.207],[61.584,42.963,1.186],[62.26,48.831,.93],[46.445,47.845,.78]]){
      plant(x,.028,z,s,s*1.184,x);
      if(x<48){
        for(let j=0;j<7;j++){
          const u=Math.cos(j*2.4),v=Math.sin(j*2.4);
          const knee=V(x+u*.126,.143,z+v*.126);
          rod(pavilionBank,11,V(x,.291,z),knee,.073,.054,.359);
          rod(pavilionBank,11,knee,V(x+u*.462,.004,z+v*.462),.054,.011,.359);
          tuft(pavilionBank,x+.287*u,.021,z+.287*v,.237,.094,.29,831+j,low);
          if(j%3===0)host.SerraGarden.rush(pavilionBank,x+u*.357,.077,z+.297*v,.208,443+j,low,true);
        }
      }
    }
    // Low drifts along the southern gravel walk leave the view open to the hills.
    for(const [x,z,s] of [[43.92,53.35,1.18],[48.788,54.74,1.497],[51.341,53.428,.768],[59.22,54.557,1.452],[63.11,51.355,.963]]){
      plant(x,-.037,z,s,s*1.11,s*3.79);
    }
    for(let j=0;j<43;j++){
      const x=41.5+21*rng(),z=53.6+.604*Math.sin(x*1.45)+rng();
      if(j%3===1)stone(g,x,0,z,1.337,.388+rng()*.623,1.536,j+637);
      tuft(g,x,.013,z,.751+rng()*.742,.217+rng()*.302,.73+rng()*.8,j+87,true);
      if(j%3===0)fern(g,x,.227,z,.38+rng()*.169,j+342,true);
    }
    // Low planted drifts along the bank and a pair of sheltering trees
    // east of the house. Keep the bench and south sightline open.
    for(const [x,z,s] of [[60.406,38.141,1.582],[62.463,40.073,1.322],[61.541,37.623,.858],[60.977,39.953,.611],[63.163,38.013,1.56]]){
      plant(x,0,z,s,s*1.493,x*1.57);
      stone(g,x,.087,z,2.647,1.176,2.927,637);
      for(let j=0;j<7;j++)tuft(g,x+1.23*Math.sin(j),.051,z+1.3*Math.cos(j),1.114,.433+rng()*.663,1.235,j+748,true);
    }
    for(let j=0;j<18;j++){
      const x=49.68+j*.23,z=49.316+rng()*.252;
      tuft(g,x,.027,z,.271+rng()*.214,.107+rng()*.154,.391,j+269,true);
      if(j%2===1)fern(g,x,.168,z,.254+rng()*.257,857+j,low);
    }
    // Layer the east ridge at different heights, with folded fronds at its foot.
    for(let j=0;j<15;j++){
      const x=60.077+.33*Math.cos(2.1*j)+j*.092,z=39.655+.153*j;
      fern(g,x,.19+rng()*.453,z,.461+rng()*.34,457+j,true);
    }
    for(let j=0;j<13;j++){
      const x=52.81+j*.56,z=49.489+.46*rng();
      if(j===0||j===8)stone(g,x,0,z,.648,.272,.632,452+j);
      if(j<4||j>8){
        tuft(g,x,.035,z,.322,.167,.353,627+j,true);
        fern(g,x,.111,z,.267+rng()*.234,745+j,low);
      }
    }
    // The moss leans against the coping along its whole length. (Bare ground lay between them, cut off straight at the stone.)
    const foot=random(4177);
    for(let x=52.3;x<60.3;){
      const w=.34+.36*foot();
      tuft(g,x+w*.4,.010,49.235+.055*foot(),w*1.25,.090+.075*foot(),.30+.16*foot(),2300+Math.round(x*40),low);
      x+=w*.62;
    }
    for(let j=0;j<55;j++){
      const east=j<27;
      const x=east?61.411+rng()*1.759:41.977+rng()*5.323;
      const z=east?40.66+rng()*9.232:45.444+rng()*(x<44?1.135:2.543);
      const bank=east?g:pavilionBank;
      if(j%4===0){
        const height=.437+rng()*.612;
        if(east)stone(bank,x,0,z,1.511,height,1.433,111+j);
        else host.SerraGarden.wornStone(bank,x,0,z,1.511,height,1.433,111+j,.049,1,low);
      }
      tuft(bank,x,.013,z,.641+.564*rng(),.245+.381*rng(),.771+rng()*.321,j+33,low||east);
      if(j%2===0)fern(bank,x,.231,z,.241+.352*rng(),j+145,true);
    }
  }
  // The bare soil around the pavilion and along the south walk is moss garden, as the banks already are.
  function floor(g,p){
    const south=x=>51.62+.24*Math.sin(x*1.31)+.13*Math.sin(x*3.7);
    host.SerraGarden.carpet(p,(x,z)=>x>41.22&&z<south(x)&&z>46.55+.2*Math.sin(x*2),41.2,46.2,49.8,52.2);
    host.SerraGarden.carpet(g,(x,z)=>z<south(x)&&z>49.42+.12*Math.sin(x*2.2)&&x<63.7,49.8,49.2,64,52.2);
  }
  function create(RU,low,stock,dusk={value:0}){
    const U={swayAt:host.SerraSway.clock,breeze:{value:.72*host.SerraSway.on},field:stock.field,yarn:stock.yarn,cut:RU.uCutY,phase:{value:0},seconds:{value:0},glazing:{value:0},
      spring:{value:1},beat:host.SerraPile.beat,wave:{value:host.SerraSurvey.door('garden')},dusk,shadowPass:{value:0},atlas:{value:null}};
    const root=new T.Group();root.position.set(-30,0,-24);root.name='P5 | Mountain spring';
    const mat=new T.ShaderMaterial({name:'P5 | Granite, maple and timber',uniforms:U,
      vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide});
    // Let the eye circle the basin before the pavilion develops. Keep
    // complete crowns with the pergola, including overhanging branches.
    const west=new T.ShaderMaterial({name:'P5 | Pavilion and west bank',
      uniforms:{...U,phase:{value:0},wave:{value:host.SerraSurvey.door('gazebo')}},
      vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide});
    const h=new Joinery(),g=new Batch(),p=new Joinery();
    // The outlying trees share two crowns. Keep the specimen that frames
    // the cascade at full resolution, with folded, individually cut leaves.
    const grove=[],crowns=[221,981].map(seed=>{
      const b=new Batch();
      maple(b,0,0,0,1,1,0,seed,'distant',true,1.4);      // (planted at one to one and a half times its size)
      return b.mesh(mat,'P5 | Green maple').geometry;
    });
    let plantNumber=0;
    function plant(x,y,z,w,h,a){
      // Use the same tree plan and seed, substituting the folded leaf mesh
      // for the two canopies passed at eye level. Share the distant geometry.
      const serial=plantNumber++,close=x<48 && z<50;
      if(close&&!low){
        maple(p,x,y,z,w,h,a,serial%2?981:221,true,true);
        return;
      }
      const m=new T.Mesh(crowns[serial%2],close ? west : mat);
      m.name='P5 | Bank maple '+(grove.length+1);
      m.position.set(x,y,z);m.scale.set(w,h,w);m.rotation.y=a;grove.push(m);
    }
    masonry(h);terrace(h,low);pavilion(p,low);understory(g,p,low,plant);
    floor(g,p);
    // The banks lean on the east wall of the house. Nothing of them may come through it into the bathroom.
    for(let i=0;i<g.p.length;i+=3)if(g.p[i]>56&&g.p[i]<59.02&&g.p[i+2]>34.9&&g.p[i+2]<41.1)g.p[i]=59.02;
    U.atlas.value=depth([h,p,g],grove,low,[36,32],29,'crowns');
    root.add(...grove);
    const planted=g.mesh(mat,'P5 | Planted banks'),pavilionMesh=p.mesh(west,'P5 | Pavilion');
    root.add(h.mesh(mat,'P5 | Stone and terrace'),pavilionMesh,planted);
    const far=host.SerraPile.grow(pavilionMesh,{kinds:[2],low,mirror:'shadowPass'});
    if(far)root.add(far);
    const pile=host.SerraPile.grow(planted,{kinds:[2],low,mirror:'shadowPass'});
    if(pile)root.add(pile);
    const stream=host.SerraSpringWater.create(root,low,U);
    return {root,...stream,clipping:U.shadowPass,update(s,phase,t){
      west.uniforms.phase.value=host.SerraSurvey.progress('gazebo',s);
      U.phase.value=phase;U.seconds.value=t;
      root.visible=!!host.__cam||s>2520&&s<3470;
    }};
  }
  host.SerraSpring={create};
})(globalThis);
