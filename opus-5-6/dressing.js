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
      const n=compact?20:48,geo=new T.PlaneGeometry(1,1,n,rows.length-1),pos=geo.attributes.position;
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
    // A last, a welt and a sole. The upper is one smooth loft through the shoemaker's sections, and everything sewn to it
    // (toe cap, quarters, eyelets, laces) is laid on that same surface instead of floating near it.
    function pair(x,z,y,s,id){
      const fine=(rows,k)=>{
        const out=[],at=(i,c)=>rows[Math.max(0,Math.min(rows.length-1,i))][c];
        for(let i=0;i<rows.length-1;i++)for(let q=0;q<k;q++){
          const t=q/k,t2=t*t,t3=t2*t;
          out.push([0,1,2,3].map(c=>{
            const a=at(i,c),b=at(i+1,c),m=.42*(b-at(i-1,c)),n=.42*(at(i+2,c)-a);
            return (2*t3-3*t2+1)*a+(t3-2*t2+t)*m+(3*t2-2*t3)*b+(t3-t2)*n;
          }));
        }
        out.push(rows[rows.length-1]);return out;
      };
      for(const side of [-1,1]){
        const start=stock.p.length;
        const boot=id===2&&y>.45,laced=!boot&&id%2;
        const section=([h,w,r,c],a)=>{
          const v=Math.cos(a),u=Math.sin(a),t=c+r*v,l=Math.max(0,t-.085);
          // narrower at the waist of the foot, wider at the ball, and the toe turned up a little
          const waist=1-.13*Math.exp(-(((t+.022)/.040)**2))*Math.max(0,1-h*7);
          return [u*w*(1+.101*v)*waist+side*.006*(1-v*v),h+l*l*2.1,t];
        };
        const upper=[[.021,.0575,.1465,0],[.040,.0585,.144,0],[.055,.0555,.137,-.004],[.073,.051,.106,-.030],[.092,.0475,.085,-.052],
          ...(boot?[[.122,.0475,.0715,-.064],[.160,.0505,.068,-.068],[.198,.0525,.067,-.068],[.2025,.0505,.064,-.068],[.198,.048,.061,-.068]]:[[.1035,.0425,.0795,-.056],[.1045,.0405,.0775,-.056],[.099,.038,.075,-.057]])];
        // the sole: a heel, a waist that does not touch the shelf, and the welt that stands out all round
        loft(K.metal,1,fine([[.001,.054,.142,0],[.004,.0585,.1495,0],[.0135,.0600,.1515,0],[.0165,.0592,.1505,0]],2),section);
        loft(K.leather,2,fine([[.0150,.0595,.1505,0],[.0160,.0625,.1535,0],[.0190,.0632,.1542,0],[.0212,.0622,.1530,0],[.0220,.0560,.1450,0]],2),section);
        loft(K.leather,id,[...fine(upper,compact?2:5),[.055,.032,.069,-.057],[.048,0,0,-.057]],section);
        const skin=(h,a,out=.0011)=>{
          let k=0;while(k<upper.length-2&&upper[k+1][0]<h)k++;
          const A=upper[k],B=upper[k+1],t=Math.max(0,Math.min(1,(h-A[0])/(B[0]-A[0])));
          const row=[h,0,0,0].map((v,c)=>c?A[c]+(B[c]-A[c])*t:h),q=section(row,a);
          return V(q[0]+out*Math.sin(a),q[1]+out*.7,q[2]+out*Math.cos(a));
        };
        const seam=(from,to,bend,r=.00075)=>line(stock,K.seam,Array.from({length:13},(_,i)=>{const t=i/12,b=4*t*(1-t)*bend;return skin(from[0]+(to[0]-from[0])*t+b,from[1]+(to[1]-from[1])*t)}),r,0,24,5);
        stock.add(new T.SphereGeometry(.032,20,8).scale(1,.14,2),K.ink,0,0,.061,-.057);
        line(stock,K.seam,Array.from({length:36},(_,i)=>V(...section([.0218,.0612,.1520,0],i*Math.PI/18))),.0007,0,72,5,true);
        for(const d of [-1,1])seam([.030,d*2.05],[boot?.104:.088,d*1.50],0);
        if(boot){
          line(stock,K.leather,[V(0,.188,-.134),V(0,.222,-.131),V(0,.194,-.121)],.0045,2,14);
          // elastic gussets, ribbed, let into both sides
          for(const d of [-1,1])for(let k=0;k<7;k++){const a=d*(1.18+.115*k);line(stock,K.ink,[skin(.112+.007*Math.abs(k-3),a),skin(.155,a),skin(.194,a)],.0021,0,8,5);}
        }else if(laced){
          // the toe cap: a double row of stitches straight across the foot
          for(const z of [.082,.0855]){
            const over=[];for(let k=0;k<=8;k++){
              const h=.026+(k/8)*.05;let q=0;while(q<upper.length-2&&upper[q+1][0]<h)q++;
              const A=upper[q],B=upper[q+1],t=(h-A[0])/(B[0]-A[0]),r=A[2]+(B[2]-A[2])*t,c=A[3]+(B[3]-A[3])*t,v=(z-c)/r;
              if(v<1)over.push([h,Math.acos(Math.max(-1,v))]);else break;
            }
            if(over.length>2)line(stock,K.seam,[...over.map(([h,a])=>skin(h,-a)),...over.slice().reverse().map(([h,a])=>skin(h,a))],.0007,0,40,5);
          }
          const holes=[.0985,.0915,.0845,.0775];
          for(const d of [-1,1])for(const h of holes)stock.add(new T.TorusGeometry(.0030,.0010,6,12).rotateX(-.95),K.brass,0,...skin(h,d*(.36+(.1-h)*7),.0012).toArray());
          for(let j=0;j<holes.length-1;j++)for(const d of [-1,1]){
            const a=skin(holes[j],d*(.36+(.1-holes[j])*7),.0016),b=skin(holes[j+1],-d*(.36+(.1-holes[j+1])*7),.0016),m=a.clone().lerp(b,.5);m.y+=.0036+.0010*d;
            line(stock,K.white,[a,a.clone().lerp(m,.55).add(V(0,.0012,0)),m,b.clone().lerp(m,.55).add(V(0,.0012,0)),b],.0013,1,12,6);
          }
          const knot=skin(.0995,0,.0035);
          for(const d of [-1,1]){
            line(stock,K.white,[knot,knot.clone().add(V(d*.013,.006,.004)),knot.clone().add(V(d*.027,.001,.010)),knot.clone().add(V(d*.019,-.003,.013)),knot],.0012,1,20,6);
            line(stock,K.white,[knot,knot.clone().add(V(d*.010,-.001,.012)),knot.clone().add(V(d*.022,-.012,.022))],.0011,1,10,6);
          }
        }else{
          // a loafer: the apron sewn round the toe, a strap across the instep and its bit
          seam([.052,-1.10],[.052,1.10],.026,.0011);
          const strap=[-1,-.6,0,.6,1].map(q=>skin(.076+.014*(1-q*q),q*1.12,.0030));
          line(stock,K.leather,strap,.0052,id,26,8);
          rod(stock,K.brass,skin(.090,-.30,.0088),skin(.090,.30,.0088),.0017);
          for(const d of [-1,1])stock.add(new T.TorusGeometry(.0052,.0013,8,18).rotateX(-.9),K.brass,0,...skin(.090,d*.34,.0088).toArray());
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
      // Folded wool. One soft loaf per garment: a round fold towards the aisle, the open edges parting a little at the
      // sides, each one pressed by those on top of it. The stitches follow the cloth round the fold.
      let base=y+.002;
      for(let i=0;i<n;i++){
        const tall=.079+.010*Math.sin(i*2.7+x*3)+(i===n-1?.008:0),h=base+tall/2,X=x+.012*Math.sin(i*9+x),start=stock.p.length;
        base+=tall-.004;
        const k=(i===n-1?(tone+1)%5:tone)+.25,long=compact?26:44,round=compact?28:48;
        const geo=new T.PlaneGeometry(1,1,round,long),pos=geo.attributes.position,uv=geo.attributes.uv,depth=.186;
        const soft=(c,e)=>Math.sign(c)*Math.pow(Math.abs(c),e);
        for(let q=0;q<=long;q++){
          const f=q/long*2-1,u=Math.sign(f)*(1-Math.pow(1-Math.abs(f),2.2)),end=Math.pow(Math.max(0,1-Math.pow(Math.abs(u),9)),.42);
          let run=0,last=null;
          for(let j=0;j<=round;j++){
            const t=j/round*Math.PI*2,c=Math.cos(t),v=Math.sin(t);
            const part=Math.exp(-Math.pow(v/.17,2))*.0034*end*end*end;
            const Y=tall/2*soft(v,.62)*end*(1+.045*Math.sin(u*5.3+i*2+x)*(1-u*u)),Z=(depth-.030*(1-end)*(1-end)-part)*soft(c,.30)+.004*Math.sin(u*4.1+i*1.7+x*5);
            const px=u*w*.49-Math.sign(u)*.006*(1-Math.abs(soft(c,.3)))*v*v;
            // Measured on the middle of the garment, so a column of stitches keeps its line all the way to the end.
            const flat=[tall/2*soft(v,.62),depth*soft(c,.30)];
            if(last)run+=Math.hypot(flat[0]-last[0],flat[1]-last[1]);
            last=flat;
            const at=q*(round+1)+j;
            pos.setXYZ(at,px,Y,Z);uv.setXY(at,px,run);
          }
        }
        const ix=geo.index.array;for(let q=0;q<ix.length;q+=3){const m=ix[q];ix[q]=ix[q+1];ix[q+1]=m;}
        geo.computeVertexNormals();
        const nor=geo.attributes.normal;
        for(let q=0;q<=long;q++){
          const p0=q*(round+1),p1=p0+round,m=V().fromBufferAttribute(nor,p0).add(V().fromBufferAttribute(nor,p1)).normalize();
          nor.setXYZ(p0,m.x,m.y,m.z);nor.setXYZ(p1,m.x,m.y,m.z);
        }
        stock.add(geo,K.linen,k,0,0,0);
        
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
                lathe(stock,k===3?K.brass:K.clay,x-.232+.143*k,y+.013,z,[[0,0],[.049,0],[.052,.016],[.052,h-.03],[.031,h-.011],[.024,h],[0,h]],k,compact?20:44);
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
    stock.hem(K.seam,x,z,w,d,.012,.0525);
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
      if(p.z<32.95&&p.y<2.36&&(p.y>1.12||(p.y>1.&&abs(fract(id)-.25)>=.1))){
        // Coats and jackets on the rail. They hang a hand apart, so light only reaches the fronts that look into the
        // aisle: the flanks and the valleys of the folds fall away. (Lit the same all round, they read as cut paper.)
        float front=sat(.30+.66*N.z+.22*N.y);
        c*=mix(vec3(.30,.27,.25),vec3(.86),front*front*(3.-2.*front));
        // Wool: herringbone in the darker cloths and the cream coats, a dry fleck in all of them, gone before it shimmers.
        float fw=(fwidth(p.y)+fwidth(p.z)+fwidth(p.x)*.5)/.0056,near=1.-smoothstep(.30,.95,fw);
        float across=(p.z+.35*p.x)/.0205,rib=mod(floor(across),2.)*2.-1.;
        float twill=abs(fract((p.y+rib*(fract(across)-.5)*.0205)/.0056)-.5)*2.;
        float bone=id<3.5?1.:.35;
        c*=1.+near*bone*(.30*(twill-.5)-.10*smoothstep(.40,.5,abs(fract(across)-.5)));
        float fleck=tmNoise(vec2(p.y*230.,(p.z+.6*p.x)*1150.)+id*17.)-.5;
        c*=1.+.34*fleck*(1.-smoothstep(.5,1.6,fw*1.3));
        c*=.93+.14*tmNoise(vec2(p.x*5.+p.z*9.,p.y*2.3)+id);
        spec=.05*rim;occ=max(occ,.62);
      }else{
        if(abs(fract(id)-.25)<.1){
          // Stocking stitch: columns of small interlocking Vs, 4.6 mm wide. Gone to an even tone before it can shimmer.
          vec2 st=tag.zw/vec2(.0046,.0036);
          float seen=1.-smoothstep(.28,.62,max(fwidth(st.x),fwidth(st.y)));
          float cx=abs(fract(st.x)-.5),leg=fract(st.y+1.5*cx+.13*(tmNoise(floor(st.x)+vec2(id*7.,st.y*.07))-.5));
          float loop=smoothstep(.0,.30,leg)*(1.-smoothstep(.62,1.,leg))*smoothstep(.0,.13,cx)*(1.-smoothstep(.40,.5,cx));
          c*=mix(.90,.46+.86*loop,seen);
          c*=.90+.20*tmNoise(tag.zw*vec2(40.,26.)+id*5.);
          // Each one lies on the next, and hardly any light gets down between the folds.
          c*=mix(.20,1.,smoothstep(-.80,.25,N.y+.25*N.z));
          rough=1.;
        }
        c*=.774+.226*sat(.48+.44*N.y+.32*N.z);
        spec=.087*rim;
        occ=max(occ,.73);
      }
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
    if(k==5.)spec=0.;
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
    // The loops of a rug pick their size by distance to the walk, not to its reflection. The glass shows the rug beneath.
    const flat=o=>!/ pile$/.test(o.name);
    for(const o of root.children.filter(flat))scene.add(o.clone());
    if(suite)for(const m of suite.children.filter(flat))scene.add(m.clone());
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
    const surface=make(RU,compact,stock,{name:'L2 | Wardrobe',seen:{panes:[{axis:'x',at:51.05,u:[32.9,34.1],v:[.02,2.9],gain:.8,tint:[1,.86,.68]},{axis:'z',at:34.86,u:[55,57],v:[.02,2.98],gain:.72,tint:[1,.93,.82]}],strips:[[2.49,32.67,0,2.2],[2.49,34.35,0,2.2]]},rect:[51,32,8,3],slope:[-.442,-.542],origin:[51,.05,33.5,9],shade:[f,items],finish});
    host.SerraDrape.apply(surface,{rules:[['k==8.',.85,.55,1],['k==7.&&p.y>.45',.42,.42]],light:[.2,.78,.55],fuzz:.5});
    const root=new T.Group();root.position.set(-30,0,-24);
    root.add(g.mesh(surface,'L2 | Aisle'),f.mesh(surface,'L2 | Oak'),items.mesh(surface,'L2 | Silk'));
    const windows=glass.mesh(pane(stock,surface),'L2 | Glass');
    windows.renderOrder=4;windows.userData.noPrepass=true;root.add(windows);
    const runner=host.SerraPile.grow(root.children[2],{kinds:[9],look:'rug',low:compact,cell:.0040,rise:.0085,reach:[6.,10.]});
    if(runner)root.add(runner);
    return {root,reflect:reflection(root,surface,compact,suite),update(s,value){surface.uniforms.phase.value=value}};
  }
  host.SerraDressing={create};
})(globalThis);
