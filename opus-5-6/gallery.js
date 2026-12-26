// G1. Five original brush drawings on one sheet, cut into twelve leaves.
(function(host){
  'use strict';
  const T=host.THREE,{Batch}=SerraEntry,{K,make}=SerraInterior;
  const {wall,lathe,rod}=SerraLiving.tools;
  const {works,benches,plinths,gap}=SerraGalleryPlan;
  const {sin,cos,PI}=Math;
  // Each rectangle is in the same two-dimensional ink atlas.
  const panels=[[0,0,2048,626],[0,632,462,715],[470,632,1578,581],
    [0,1353,530,683],[539,1220,1509,823]];
  function atlas(compact){
    const w=compact?1536:3072;
    return SerraInterior.ink(75483,w,w,(c,r)=>{
      c.scale(w/2048,w/2048);
      const wash='#272628',pine='#202922';
      // The forest on the ridges has its own hand, so the other three paintings keep every stroke they had.
      const q=host.SerraEntry.random(9071);
      // One pine: a thin stem and boughs that droop from it, each laid down with a single short stroke.
      function conifer(x,y,h,tone,alpha){
        const rows=Math.max(3,Math.min(9,Math.round(h/2.4))),lean=(q()-.5)*h*.07;
        c.strokeStyle=tone;c.globalAlpha=alpha;c.lineCap='round';
        c.lineWidth=Math.max(.45,h*.032);c.beginPath();c.moveTo(x,y+h*.05);c.lineTo(x+lean,y-h);c.stroke();
        c.lineWidth=Math.max(.5,h*.062);c.beginPath();
        for(let n=0;n<rows;n++){
          const t=(n+.55)/rows,Y=y-h+h*.97*t,X=x+lean*(1-t),w=h*(.045+.27*t)*(.62+.62*q());
          c.moveTo(X-w,Y+w*.42);c.quadraticCurveTo(X-w*.4,Y+w*.02,X,Y-h*.02);
          const v=w*(.7+.6*q());c.quadraticCurveTo(X+v*.4,Y+v*.02,X+v,Y+v*.42);
        }
        c.stroke();
      }
      for(const [j,[u,v,W,H]] of panels.entries()){
        c.save();c.translate(u,v);c.beginPath();c.rect(0,0,W,H);c.clip();
        c.fillStyle=['#ebddc8','#dacfb4','#dadccc','#e3d8c4','#283c44'][j];c.fillRect(0,0,W,H);
        function dot(x,y,a,b,d,color,alpha=1){
          c.globalAlpha=alpha;c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,d,0,PI*2);c.fill();
        }
        function mark(x,y,a,b,l,color,alpha){
          c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=l;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
        }
        const scale=j===4?.68:1;
        if(!j||j===4){
          const at=j?W*.235:W*.626;
          dot(at,H*.313,H*.089,H*.089,0,j?'#ffe0aa':'#ad3d21',.97);
          const tone=j?'#0a161e':wash;
          for(let k=0;k<6;k++){
            const Y=H*(.347+.111*k);
            const dist=t=>Y+H*(.091*sin(t*(.0037+.00042*k)+k*1.84)+.039*cos(t*.0134+k*3.8)+.015*sin(t*.031+k)+.005*cos(t*.1121)+.003*cos(t*.228));
            const g=c.createLinearGradient(0,Y-H*.12,0,Y+H*.206);
            g.addColorStop(0,tone);g.addColorStop(.56,j?'#182b33':'#605853');g.addColorStop(1,j?'#324b51':'#e9ddce');
            c.globalAlpha=.24+k*.121;c.fillStyle=g;c.beginPath();c.moveTo(0,H);
            for(let t=0;t<=W;t+=2)c.lineTo(t,dist(t)+r()*1.4);
            c.lineTo(W,H);c.fill();
            for(let i=0;i<W*1.2;i++){r();r();r();r();if(k>2&&i%3===0)for(let n=0;n<5;n++){r();r()}}
            // Dry strokes follow the fall of each slope, and the forest thins to single ticks with distance.
            for(let i=0;i<W*.16*(k+1);i++){
              const x=q()*W,y=dist(x)+q()**1.6*H*.17,l=H*(.012+.034*q()),s=Math.sign(dist(x+6)-dist(x-6))*l*(.35+.5*q());
              c.globalAlpha=.03+.06*q()*(k+1)/3;c.strokeStyle=tone;c.lineWidth=.6+1.5*q();
              c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+s*.3,y+l*.6,x+s,y+l);c.stroke();
            }
            const stand=t=>.5+.5*sin(t*.021+k*2.3)*cos(t*.0083+k);
            for(let i=0;i<W*(k<2?.62:.46);i++){
              const x=q()*W,thick=stand(x);
              if(q()>.22+.78*thick)continue;
              const h=(1.9+k*1.75)*(.55+.75*q())*(.72+.55*thick),y=dist(x)+(q()**2)*h*1.5+.4;
              if(k<2){c.globalAlpha=.16+.3*q();c.strokeStyle=tone;c.lineWidth=.55+.35*q();c.beginPath();c.moveTo(x,y+.6);c.lineTo(x+(q()-.5)*.6,y-h);c.stroke()}
              else conifer(x,y,h*1.35,tone,.30+.13*k*(.5+.5*q()));
            }
          }
          if(j)for(let t=0;t<152;t++){
            const y=H*(.634+r()*.352);
            mark(at+(r()-.61)*470,y,at+(r()-.33)*211,y,1+r()*6,'#f8c68d',r()*.27);
          }
        }
        if(j===1){
          for(let t=0;t<27;t++){
            const x=r()*W,y=H*(.08+.66*r()),a=r()*138-25;
            c.strokeStyle='#545931';c.lineWidth=1+3*r();c.globalAlpha=.37+.54*r();c.beginPath();
            c.moveTo(x,H);c.quadraticCurveTo(x-3,y+(H-y)*.45,x+a,y);c.stroke();
            for(let k=0;k<23;k++)dot(x+a+k*1.45+r()*5,y-k*3,2+r()*4,6+r()*5,.38,k%4?pine:'#94673a',.2+r()*.61);
            dot(x-24,(y+H)*.5,4,98,.32,pine,.48)
          }
        }
        if(j===2){
          for(let row=0;row<92;row++){
            c.globalAlpha=.22+r()*.67;c.strokeStyle=row%13===0?'#b17b38':row<42?'#3f6268':'#142d39';
            c.lineWidth=1.1+r()**3*6;c.beginPath();
            for(let x=0;x<=W+4;x+=4)c.lineTo(x,H*.22+row*3.5+75*sin(x*.006+row*.025)+26*cos(x*.015+row*.097)+r()*1.6);
            c.stroke();
          }
          for(const [x,y,d] of [[717,348,-.35],[911,176,.45],[1188,131,.07]]){
            c.save();c.translate(x,y);c.rotate(d);dot(0,0,65,17,0,'#e8ce9a');
            dot(18,-3,19,12,.12,'#a44729');dot(-32,5,11,9,.13,'#a44729');dot(51,-6,3,3,0,wash);
            for(const s of [-1,1])dot(-76,8*s,24,6,-.46*s,'#e8ce9a');c.restore()
          }
        }
        if(j===3){
          function bough(x,y,len,a,k){
            const X=x+cos(a)*len,Y=y+sin(a)*len;
            mark(x,y,X,Y,k*k*1.87+1,pine,.93);
            if(k){for(let i=-1;i<2;i++)bough(X,Y,len*(.57+.15*r()),a+i*.78+r()*.63-.38,k-1)}
            else for(let n=0;n<21;n++)dot(X+r()*47-24,Y+r()*16,2+r()*21,2+r()*4,r()*.41-.21,n%5?pine:'#788551',.25+r()*.65)
          }
          bough(84,H,218,-1.09,4);bough(W-30,H*.75,114,-2.73,3)
        }
        for(let i=0;i<2800;i++)dot(W*r(),H*r(),r()*12*scale,r()*6,r(),i%2?wash:'#fff9eb',r()*.052);
        c.globalAlpha=.79;c.fillStyle='#a53923';c.fillRect(W-39,H-55,16,25);
        for(let n=0;n<6;n++)mark(W-36,H-52+n*3.8,W-29+r()*4,H-52+n*3.8,1.4,'#f0d9ad',.8);
        c.restore()
      }
    });
  }
  function art(g){
    for(let j=0;j<works.length;j++){
      const [,z,w,h,count]=works[j],[u,v,W,H]=panels[j],span=(w+gap)/count;
      for(let i=0;i<count;i++){
        const Z=z-w/2+i*span+(span-gap)/2;
        g.box(K.smoke,43.711,1.787,Z,.048,h,span-gap,.004,j);
        for(const sign of [-1,1]){
          g.box(K.smoke,43.686,1.787+sign*(h*.5-.004),Z,.022,.009,span-gap,.002);
          g.box(K.smoke,43.686,1.787,Z+sign*((span-gap)*.5-.004),.022,h-.009,.009,.002);
          g.box(K.brass,43.682,1.787+sign*(h*.5-.011),Z,.006,.0025,span-gap-.018,.001);
        }
        const leaf=new T.PlaneGeometry(span-gap-.003,h-.003).rotateY(-PI/2);
        const uv=leaf.attributes.uv;
        for(let a=0;a<uv.count;a++)uv.setXY(a,(u+2+(W-4)*(i*span+uv.getX(a)*(span-gap))/w)/2048,1-(v+2+(H-4)*(1-uv.getY(a)))/2048);
        g.add(leaf,K.print,j,43.685,1.787,Z);
      }
    }
  }
  function furnish(g){
    for(const z of benches){
      for(const s of [-1,1]){
        g.box(K.metal,43.3595,.192,z+s*.811,.438,.363,.089,.011,0,2);
        g.box(K.brass,43.3595,.348,z+s*.811,.452,.009,.102,.003);
        g.box(K.smoke,43.3595,.024,z+s*.811,.448,.021,.099,.004);
        g.box(K.smoke,43.3595,.376,z+s*.811,.486,.038,.109,.005);
      }
      g.box(K.metal,43.3595,.361,z,.098,.061,2.19);
      for(let i=-3;i<=3;i++)g.box(K.woodZ,43.3595+i*.073,.418,z,.055,.055,2.24,.007,i+4,3);
    }
    for(const z of plinths){
      g.box(K.metal,43.459,.047,z,.512,.075,.524);
      g.box(K.stone,43.459,.417,z,.578,.678,.604,.006);
      lathe(g,K.clay,43.459,.756,z,z<20?[[0,0],[.097,0],[.1,.024],[.153,.089],[.171,.18],[.166,.237],[.135,.281],[.056,.339],[.051,.353],[.051,.433],[.058,.441],[.043,.441],[.039,.341],[0,.227]]:
        [[0,0],[.092,0],[.109,.023],[.169,.082],[.198,.161],[.192,.221],[.166,.283],[.072,.346],[.07,.371],[.084,.384],[.064,.384],[.056,.341],[0,.25]],z,52);
    }
  }
  const finish=`
    vec2 shadow=p.xz-vec2(.81,.365)*p.y;
    float sash=abs(fract((shadow.y-.42*shadow.x+8.92)/2.127)-.5)*2.127;
    float tr=1.-edge(sash,.042,.021+fwidth(sash));
    float dapple=S(2.1*f(shadow*.182).b+.926*f(shadow*.73).g-.997);
    float veil=sunny(p)*tr*(.18+.82*dapple);
    float d=min(p.x-41.115,43.748-p.x);
    float pool=spot(vec3((p.x-43.75)*1.23,(p.y-2.514)*1.32,(fract((p.z-9.)/1.394)-.5)*2.04));
    light=day*(.569+.137*N.y+.641*veil*sat(N.y-.23*N.x)) + lamp*(.089+1.14*pool);
    if(k==0.||k==6.){
      float band=1.;
      ${works.map(([,z,w,h])=>'band*=ao(boxD(p.zy-vec2('+z.toFixed(4)+',1.777),vec2('+(w/2).toFixed(4)+','+(h/2).toFixed(4)+')),.046,.46);').join('')}
      if(k==0.)occ*=band;
      if(k==6.)c*=.956+.185*paper(uv).g+.096*f(uv*8.57).r;
      occ*=ao(3.57-p.y,.237,.36)*ao(p.y,.332,.36);
    }
    if(k==1.){
      // Polished warm grey marble, cut into two slabs across the hall.
      vec2 slab=(p.xz-vec2(42.437,8.125))/vec2(1.311,2.16);
      vec2 cut=(.5-abs(fract(slab)-.5))*vec2(1.311,2.16);
      vec2 a=p.xz*vec2(.74,.52)+.232*floor(slab);
      vec4 stratum=f(a*.58);
      vec2 warp=a+(.21*stratum.rb+.06*f(a*1.47).ga+.021*f(a*4.).br);
      float vein=sin(dot(warp,vec2(7.3,4.7))+.84*f(warp*1.31).r);
      float seam=edge(min(cut.x,cut.y),.0019,.002+fwidth(cut.x)+fwidth(cut.y));
      float veinlet=edge(vein,.045,.045+fwidth(vein));
      float flake=edge(f(warp*1.52).g-.44,.019,.034);
      c=vec3(.196,.184,.164)*(.47+.76*stratum.r+.22*f(warp*2.31).b+.13*grit.g);
      c+=vec3(.195,.189,.174)*(.36*exp(-6.*abs(vein))+veinlet+.45*flake)*(.46+grit.g);
      c*=1.-.49*seam;
      light=day*(.695+1.28*veil);
      // Analytic reflection of the eleven lights of glass and the track.
      // Trace only to the first room boundary, no second scene submission.
      vec3 ray=normalize(R+vec3(f(p.xz*.31).r-.5,0.,f(p.xz*.27).b-.5)*.0032);
      float sideT=(ray.x<0.?p.x-41.126:43.748-p.x)/max(abs(ray.x),.0001);
      float topT=3.49/max(.001,ray.y);
      vec3 h=p+ray*min(topT,sideT);
      float rz=abs(mod(h.z-8.3+1.063636,2.127273)-1.063636);
      float post=smoothstep(.0,.12,rz)*smoothstep(.018,.118,h.y);
      vec3 glass=mix(vec3(.054,.043,.038),mix(vec3(.34,.433,.298),vec3(1.27,1.39,1.45),S(h.y*.61+.43*(f(h.zy*.58).r-.4))),post);
      vec3 wallLight=ray.x<0.?glass:vec3(.47,.363,.267)*(.66+.5*S(h.y));
      float track=edge(h.x-42.437,.046,.067);
      float lens=length(vec2(h.x-42.437,mod(h.z-9.,1.394)-.697));
      vec3 ceiling=vec3(.46,.39,.335)*(1.-.85*track)+lamp*2.55*exp(-118.*lens*lens);
      vec3 reflected=mix(wallLight,ceiling,smoothstep(-.21-.045*topT,.21+.045*topT,sideT-topT));
      // The slatted seats interrupt the bright wall at the reflected seat height.
      vec2 seat=p.xz+ray.xz*(.4/max(.001,ray.y));
      float rail=abs(mod(seat.x-43.3595+.0365,.073)-.0365);
      float end=min(abs(seat.y-13.61),abs(seat.y-26.39));
      float seatCover=1.-smoothstep(-.03,.03,boxD(vec2(seat.x-43.3595,end),vec2(.25,1.12)));
      reflected=mix(reflected,vec3(.126,.067,.034),seatCover*(.88-.21*smoothstep(.02,.035,rail)));
      float bounds=S(min(h.z-8.15,31.87-h.z)*1.5);
      glow+=mix(vec3(.31,.26,.2),reflected,bounds)*(.084+.42*rim)*(1.-seam)*occ;
      spec=.029;
    }
    if(k==16.&&p.x<41.17){
      c=vec3(.081,.056,.037)*(.85+.3*grit.g);spec=.206;
      glow+=vec3(.071,.053,.036)*rim;
    }
    if(k==2.){c*=.753;occ*=ao(d,.094,.41);}
    if(k==21.)c*=mix(vec3(.129,.125,.101),vec3(.277,.236,.205),step(.32,p.y));
    if(k==10.){
      float foot=1.-smoothstep(.766,.81,p.y);
      c*=.84+.27*sat(N.y)+.073*sin(345.*p.y)-.26*foot;
      spec+=.116;
    }
    if(k==10.&&id<20.)c=vec3(.276,.478,.382)*(.626+.67*grit.r);
    if(k==24.){light=vec3(.947,.896,.827)*(.975+.146*paper(uv).g-.326*abs(sin(uv.y*3.2)));occ=.97;}
    if(k==14.)glow=lamp*3.87;
    occ*=ao(d,.162,.412);
  `;
  function create(RU,compact,stock){
    const g=new Batch(),pieces=new Batch();
    wall(g,K.floor,41.126,8.125,43.819,31.88,-.018,.012);
    wall(g,K.ceiling,41.126,8.138,43.819,31.86,3.558,3.579);
    wall(g,K.plaster,43.748,8.147,43.836,31.855,0,3.566);
    g.box(K.woodZ,43.734,.065,20,.036,.126,23.67,.004);
    // Snap cap, thermal break and sill aligned to the shell's 11 panes.
    for(let i=0;i<=11;i++){
      const z=8.3+i*23.4/11;
      g.box(K.metal,41.103,1.783,z,.069,3.475,.065,.004);
      g.box(K.smoke,41.138,1.783,z,.007,3.46,.042,.002);
    }
    for(const y of [.043,3.523]){
      g.box(K.metal,41.116,y,20,.079,.059,23.46,.006);
      g.box(K.brass,41.151,y+.012,20,.013,.004,23.452,.001);
    }
    const center=(41.126+43.748)*.5;
    g.box(K.metal,center,3.538,20,.091,.054,23.689,.005);
    for(let n=0;n<16;n++){
      const z=9.697+1.394*n;
      lathe(g,K.metal,center,3.465,z,[[.027,.007],[.032,0],[.041,0],[.043,.003],[.043,.059],[0,.059]],0,36);
      lathe(g,K.light,center,3.469,z,[[0,0],[.028,0],[.03,.01]],0,32);
    }
    art(g);furnish(pieces);
    // Conceal the bedroom outline until the pocket screen retracts.
    const screen=new Batch();
    screen.box(K.paper,42.5,1.5,31.965,2.194,2.984,.022);
    for(let i=0;i<13;i++)screen.box(K.smoke,41.418+i*.1803,1.5,31.959,.024,2.993,.053);
    for(const y of [.037,.635,1.238,1.835,2.437,2.975])screen.box(K.cedar,42.5,y,31.955,2.197,.034,.05);
    screen.box(K.metal,41.518,1.146,31.937,.035,.327,.015,.006);
    const surface=make(RU,compact,stock,{name:'G1 | East light',fine:2,seen:{panes:[{axis:'x',at:41.1,u:[8.3,31.7],v:[.07,3.5],n:11,gain:1.25}],strips:[]},rect:[41,8,3,24],slope:[.81,.365],
      origin:[42.5,.05,8,27],shade:[pieces],finish,art:atlas(compact)});
    const root=new T.Group();root.position.set(-30,0,-24);
    root.add(g.mesh(surface,'G1 | Panorama'),pieces.mesh(surface,'G1 | Seats and pottery'));
    const leaf=screen.mesh(surface,'G1 | Pocket shoji');
    root.add(leaf);
    return {root,update(s,phase){
      surface.uniforms.phase.value=phase;
      const t=T.MathUtils.smoothstep(s,2550,2585);
      leaf.position.x=2.209*t;leaf.visible=t<1;
    }};
  }
  host.SerraGallery={create};
})(globalThis);
