// Casa Serra | shared planting palette. All sizes are metres.
// No cameras, textures or lights live here. Specimens go into a local batch.
(function(host){
  'use strict';
  const T=host.THREE,{random}=host.SerraEntry;
  const {PI,sin,cos,pow,min,max,abs,sqrt}=Math,tau=2*PI;
  const V=(...a)=>new T.Vector3(...a);
  const {rod,turn}=host.SerraLiving.tools;
  const ROCK=1,MOSS=2,TWIG=11,ACER=12,GRASS=13,FERN=14,FLOWER=15,WOOD=7;
  // The walk is a fixed path, so every stone and cushion knows how close the eye will ever come to it. PATH is that
  // path in plan metres, one point for every step. A stone two metres away gets a hundred sides, the same stone across the
  // pond gets forty, and on the screen both outlines stay within a third of a pixel of a true curve.
  const PATH=[
    15.1,39.7,15,38.4,15,36.8,15,35.5,15,34,15,32.3,15,30.6,15,29,15,27.5,15,26.2,15,24.8,15.3,23.6,15.7,22.3,15.7,20.9,14.2,20.5,12.8,20.4,11.4,20.2,9.9,
    19.8,8.4,19.5,6.8,19.2,5.3,19.3,4.7,20.7,6,18.1,5,16.8,3.5,17,11.5,21.6,12.9,21.9,15.1,19.5,15.2,18.2,15.2,16.9,15.7,15.8,17,15.7,18.3,15.8,19.5,16.1,
    17.4,14.3,16.8,13.1,16.7,11.8,16.7,10.4,17,8.9,17.6,7.8,16.5,7.1,15,7,13.3,7.1,11.8,7.1,10,7.1,8.7,7,8.1,8.2,7.1,9.5,5.8,9.9,4.6,10.9,3.6,11.7,2.2,
    11.9,8,5.7,7.8,4.4,7.4,3,7,1.7,6.2,0.7,18.5,6.8,20.1,6.9,21.7,7.1,23,7.2,24.3,7.1,22.4,6,23.7,8.4,23.9,10,23.2,11.2,22.4,12.2,22,13.4,21.9,14.7,21.8,
    16.4,21.8,17.9,21.9,19.6,22.4,21.1,23.4,22.1,24.6,22.6,25.9,22.4,27.2,22,29,22.2,30.4,22.3,32,22.3,33.9,22.3,35.7,22.2,37.5,22.1,38.6,21.4,39,19.6,
    39.1,17.6,39.2,15.6,39.2,13.6,39.5,11.4,40,9.1,40.1,7.8,41.3,7,42.7,7,42.8,5.7,39.1,7.1,37.4,7.1,36,6.8,34.9,5.6,35,4.2,42.4,8.3,42.4,10,42.3,11.3,
    42.3,12.7,42.3,14.5,42.3,15.8,42.3,17.2,42.3,18.6,42.3,20.1,42.4,21.6,42.4,23,42.4,24.3,42.5,25.7,42.5,27.5,42.5,29.2,42.5,30.6,42.5,32.1,42.5,33.8,
    42.5,35.2,42.8,36.5,43.5,37.6,44.6,38.4,45.9,38.6,47.1,38.7,48.4,38.2,49,37,49.5,35.5,50,34.2,51.2,33.5,52.5,33.5,53.8,33.5,55.3,33.5,56.1,34.5,56.4,
    35.8,56.4,37.3,56.5,38.6,56.6,40,56.7,41.5,57.5,42.7,58.6,43.5,59.6,44.3,60.5,45.2,60.7,46.6,60.8,48.3,60.4,49.7,59.2,50.7,58.1,51.4,56.5,52,55.1,52,
    54.1,51,53.3,50,51.7,49.8,50.2,49.8,49,49.8,47.4,49.6,46.1,49.8,44.4,49.3,42.2,48.4,40.9,46.6,40.6,45.3,40.4,44,40.3,42.7,40.3,40.1,40.4,38.4,38.9,
    38.4,37,38.7,34.9,39.4,32.6,39.8,31,39.3,30.7,37.4,29.3,36.1,28.1,35.2,26.9,34,25.9,32.8,25.5,31.5,24.1,31.2,22.8,31.2,22.1,32.4,21.6,33.8,20.8,34.9,
    19.5,35.5,18.1,35.9,16.8,36.2,13.8,39,12.9,40.3,12.2,41.7,11.6,43.1,11.2,44.7,10.8,46.1,10.6,47.4,10.4,48.9,10.3,50.3,10.7,51.8,11.2,53.1,11.9,54.7,
    12.4,55.9,13.1,57.5,14,59.5,15,61.7,15.6,62.8,16.1,64,16.6,65.2,10.4,54.1,10.4,55.4,10.3,56.7,11,58,11.7,59.3,12.4,60.9,13.2,62.6,14.1,64.7,14.6,65.9];
  const clampUnit=v=>Math.max(0,Math.min(1,v));
  const memo=new Map();
  function away(x,z){
    const key=Math.round(x*4)+'/'+Math.round(z*4);
    let best=memo.get(key);
    if(best===undefined){
      best=1e9;
      for(let i=0;i<PATH.length;i+=2)best=min(best,(PATH[i]-x)**2+(PATH[i+1]-z)**2);
      memo.set(key,best=Math.sqrt(best));
    }
    return best;
  }
  const fine=(radius,x,z,least,most,k=30000)=>Math.round(max(least,min(most,Math.sqrt(k*radius/max(.9,away(x,z)-radius)))));
  // Split granite. The cleavage planes come first, a ring of cut faces under a
  // sloping crown. Then the weather: every plane is measured from the heart of
  // the stone and worn round at the arrises, as one closed skin with shared
  // normals. The outline is the quarried one, without a single flat triangle.
  function stone(b,x,y,z,w,h,d,seed,lean=0,k=ROCK,low=!!host.SerraWalk?.size?.compact){
    const rng=random(seed),base=b.p.length,first=base/3,offset=b.i.length,n=9+seed%4;
    const slope=(rng()-.5)*.52,tilt=(rng()-.5)*.19,colour=rng();
    const sides=[];
    for(let i=0;i<n;i++){
      const a=(i+.4*rng())*tau/n,r=.8+.26*rng();
      sides.push([sin(a)*r,cos(a)*r,rng()-.5]);
    }
    const rows=[];
    for(const [u,r] of [[-.22,.86],[.12,1],[.51,.962],[.76,.825],[.918,.58],[.981,.22]]){
      const row=[];
      for(const [X,Z,t] of sides){
        const l=r+.25*(rng()-.5)+.115*t;
        row.push([.5*w*X*l+lean*u,h*(u+(.039*(rng()-.5)+.097*t+slope*X+tilt*Z)*min(1,r)),.5*d*Z*l+.05*h*u*t]);
      }
      rows.push(row);
    }
    const heart=[lean*.36,.36*h,0],T3=[];
    const face=(a,c,p)=>{
      const o=a.map((v,m)=>v-heart[m]),e=c.map((v,m)=>v-a[m]),f=p.map((v,m)=>v-a[m]);
      T3.push([o[0],o[1],o[2],e[0],e[1],e[2],f[0],f[1],f[2]]);
    };
    const crown=[lean,h*1.009,0],foot=[0,-.3*h,0],top=rows.at(-1);
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      for(let l=1;l<rows.length;l++){
        const a=rows[l-1],c=rows[l];
        face(a[i],a[j],c[i]);face(c[i],a[j],c[j]);
      }
      face(top[i],top[j],crown);face(rows[0][j],rows[0][i],foot);
    }
    const size=Math.max(w,h,d),N=low?(size>.9?24:16):size>1.6?64:size>1.1?52:size>.8?48:34,M=Math.round(N*.56);
    // A stone is drawn on a smooth curve through its measurements, as fine as its distance asks for. Against the sky or
    // the paving a straight step of five degrees is what makes a boulder look cut from card.
    const NN=low?N:fine(size*.5,x,z,22,128),MM=low?M:Math.round(NN*.56),F=NN/N,G=MM/M;
    // Distance from the heart to the outermost face in one direction.
    function reach(X,Y,Z){
      let best=0;
      for(const t of T3){
        const px=Y*t[8]-Z*t[7],py=Z*t[6]-X*t[8],pz=X*t[7]-Y*t[6],det=t[3]*px+t[4]*py+t[5]*pz;
        if(abs(det)<1e-9)continue;
        const inv=1/det,u=-(t[0]*px+t[1]*py+t[2]*pz)*inv;
        if(u<-.001||u>1.001)continue;
        const qx=-t[1]*t[5]+t[2]*t[4],qy=-t[2]*t[3]+t[0]*t[5],qz=-t[0]*t[4]+t[1]*t[3];
        const v=(X*qx+Y*qy+Z*qz)*inv;
        if(v<-.001||u+v>1.001)continue;
        const r=(t[6]*qx+t[7]*qy+t[8]*qz)*inv;
        if(r>best)best=r;
      }
      return best;
    }
    let R=new Float32Array(N*(M+1));
    const flat=h/Math.max(w,d);
    const dir=(i,j)=>{
      const a=i*tau/N,p=PI*(j/M-.5),c=cos(p);
      // Even steps along a squat stone, not along a perfect ball.
      const X=c*sin(a)*w,Y=sin(p)*h*1.1,Z=c*cos(a)*d,l=1/Math.hypot(X,Y,Z);
      return [X*l,Y*l,Z*l];
    };
    for(let j=0;j<=M;j++)for(let i=0;i<N;i++)R[j*N+i]=(j===0||j===M)&&i?R[j*N]:reach(...dir(i,j));
    for(let j=0;j<=M;j++)for(let i=0;i<N;i++)if(!R[j*N+i])R[j*N+i]=R[j*N+(i+N-1)%N]||.3*size;
    for(let pass=0;pass<2;pass++){
      const Q=new Float32Array(R.length);
      for(let j=0;j<=M;j++)for(let i=0;i<N;i++){
        const l=j*N,u=Math.max(0,j-1)*N,v=min(M,j+1)*N,e=(i+1)%N,o=(i+N-1)%N;
        Q[l+i]=.30*R[l+i]+.15*(R[l+e]+R[l+o]+R[u+i]+R[v+i])+.025*(R[u+e]+R[u+o]+R[v+e]+R[v+o]);
      }
      for(let m=0;m<R.length;m++)R[m]=pass?.18*R[m]+.82*Q[m]:Q[m];
      for(const j of [0,M]){let s=0;for(let i=0;i<N;i++)s+=R[j*N+i];R.fill(s/N,j*N,j*N+N);}
    }
    const cubic=t=>[(1-t)**3/6,(3*t**3-6*t*t+4)/6,(-3*t**3+3*t*t+3*t+1)/6,t**3/6];
    function curve(i,j){
      if(low)return R[j*N+i];
      const a=Math.floor(i),c=min(M,Math.floor(j)),wi=cubic(i-a),wj=cubic(j-c);
      let sum=0;
      for(let q=0;q<4;q++){
        const l=max(0,min(M,c+q-1))*N;
        for(let p=0;p<4;p++)sum+=wj[q]*wi[p]*R[l+(a+p-1+N)%N];
      }
      return sum;
    }
    const s1=seed*1.7,s2=seed*2.9,s3=seed*.73,shade=.37+.49*colour;
    const at=(i,j)=>{
      const [X,Y,Z]=dir(i/F,j/G);
      let r=curve(i/F,j/G);
      const u=X*r/size,v=Y*r/size,t=Z*r/size;
      // Old chips and a little bedding, a few centimetres deep on a large stone.
      const chip=sin(9.1*u+s1+2.*sin(5.*t+s2))*sin(8.3*v+s2)+.55*sin(17.*t+s3+1.7*sin(11.*u))*sin(15.*u+13.*v+s1);
      const bed=Math.exp(-14*sin(6.4*v+1.3*u+s3)**2);
      r*=1+.017*chip-.020*bed*(1-abs(Y));
      return [x+heart[0]+X*r,y+heart[1]+Y*r,z+heart[2]+Z*r,shade+.10*chip-.05*bed];
    };
    const put=v=>b.point(v[0],v[1],v[2],0,0,0,k,v[3],v[1]-y,0);
    put(at(0,0));
    for(let j=1;j<MM;j++)for(let i=0;i<NN;i++)put(at(i,j));
    put(at(0,MM));
    const last=b.p.length/3-1;
    for(let i=0;i<NN;i++){
      const a=first+1+i,c=first+1+(i+1)%NN;
      b.i.push(first,c,a);
      for(let j=0;j<MM-2;j++){const u=a+j*NN,v=c+j*NN;b.i.push(u,v,u+NN,u+NN,v,v+NN);}
      b.i.push(last-NN+i,last-NN+(i+1)%NN,last);
    }
    weld(b,offset,base);
    return base;
  }
  // Area weighted normals over the triangles added since 'offset'.
  function weld(b,offset,start){
    const A=V(),B=V(),C=V();
    for(let i=offset;i<b.i.length;i+=3){
      const a=3*b.i[i],c=3*b.i[i+1],d=3*b.i[i+2];
      A.fromArray(b.p,a);B.fromArray(b.p,c).sub(A);C.fromArray(b.p,d).sub(A);
      B.cross(C);
      for(let j=i;j<i+3;j++){
        const at=b.i[j]*3;
        b.n[at]+=B.x;b.n[at+1]+=B.y;b.n[at+2]+=B.z;
      }
    }
    for(let i=start;i<b.p.length;i+=3)A.fromArray(b.n,i).normalize().toArray(b.n,i);
  }
  // Water-worn granite. Vary the planes of the stone, then erode shallow
  // channels along inclined bedding. One indexed surface, including the
  // two poles, shares normals and pigmentation around the full circumference.
  function wornStone(b,x,y,z,w,h,d,seed,lean=0,k=ROCK,low=false){
    const rand=random(seed),start=b.p.length,first=start/3,offset=b.i.length;
    const tall=h>1.32,span=Math.max(w,h,d),large=span>.77,big=span>1.1;
    const n=low?(large?22:14):fine(span*.5,x,z,20,tall||big?104:72);
    const rows=low?(tall?19:10):Math.round(n*(tall?.73:.52));
    const a0=tau*rand(),a1=tau*rand(),a2=tau*rand(),tone=.41+.38*rand();
    const slope=(rand()-.5)*.287,skew=(rand()-.5)*.167;
    const shape=2.22+rand()*.95,cap=tall?.69:.81;
    // The channels follow the height. Squeezed into a low stone they stood over each other like beaks.
    const calm=low?1:min(1,(h/(.80*max(w,d)))**1.5);
    function add(u,t,l,shade){
      b.point(x+u*w*.5+lean*t,y+t*h,z+l*d*.5,0,0,0,k,shade,h*t,0);
    }
    add(0,-.26,0,tone);
    for(let j=1;j<rows;j++){
      const phi=PI*(j/rows-.5),v=sin(phi),up=.5+.5*v;
      const height=.371+.631*Math.sign(v)*pow(abs(v),cap);
      const rad=pow(cos(phi),.71)*(1.047-.176*up);
      for(let i=0;i<n;i++){
        const a=i*tau/n+.084*sin(a0+v*2.51);
        const X=sin(a),Z=cos(a),q=sin(a+a0),r=cos(a+a0);
        const shoulder=pow(pow(abs(q),shape)+pow(abs(r),shape),-1/shape);
        const bed=5.3*height+.63*q*rad+.27*sin(a1+2.6*r*rad);
        const joint=sin(3*a+a2+.74*v+.149*sin(bed*4.7));
        const wear=.079*sin(3*a+a1+v)+.047*cos(5*a-1.36*v+a0)
          +calm*(.032*cos(7*a+bed*2.5)+.019*sin(12*a+bed*4.13+a2)
          -.061*Math.exp(-17*joint*joint)-.033*pow(.5+.5*sin(5.1*bed+a2),7));
        const R=rad*shoulder*(.97+wear);
        const H=height+rad*(slope*X+skew*Z+.028*sin(3*a+a2)+.014*sin(7*a+bed));
        add(R*X+.078*rad*sin(3*v+a1),H,R*Z+.054*rad*cos(v*5+a2),
            tone+rad*(.34*wear+.052*cos(4.9*bed)+.016*sin(a*7)));
      }
    }
    const top=b.p.length/3;
    add(0,1.002,0,tone);
    for(let i=0;i<n;i++){
      const a=first+1+i,c=first+1+(i+1)%n;
      b.i.push(first,c,a);
      for(let j=0;j<rows-2;j++){
        const u=a+j*n,v=c+j*n;
        b.i.push(u,v,u+n,u+n,v,v+n);
      }
      b.i.push(top-n+i,top-n+(i+1)%n,top);
    }
    const A=V(),B=V(),C=V();
    for(let i=offset;i<b.i.length;i+=3){
      const a=3*b.i[i],c=3*b.i[i+1],d=3*b.i[i+2];
      A.fromArray(b.p,a);B.fromArray(b.p,c).sub(A);C.fromArray(b.p,d).sub(A);
      B.cross(C);
      for(let j=i;j<i+3;j++){
        const at=b.i[j]*3;
        b.n[at]+=B.x;b.n[at+1]+=B.y;b.n[at+2]+=B.z;
      }
    }
    for(let i=start;i<b.p.length;i+=3)A.fromArray(b.n,i).normalize().toArray(b.n,i);
    return start;
  }
  function tuft(b,x,y,z,w,h,d,seed,low=false){
    const rng=random(seed),shade=.18+.55*rng();
    // One continuous moss cushion with rippled lobes along its contour.
    // No nested spheres or triangles buried under their neighbours.
    const N=low?20:fine(max(w,d),x,z,16,40,16000),M=low?7:Math.round(N*.36),start=b.p.length/3;
    // The old dice, so whatever is planted after this cushion stays where it was.
    const was=low?18:fine(max(w,d),x,z,14,34,14000),rows=low?7:Math.round(was*.37);for(let i=was*rows*3+1;i--;)rng();
    // Several crowns grown into one: each a round swell, the seams between them soft. Their places follow no angle, so a
    // cushion has no star, no lobes and no belt.
    const own=random(seed*1.7+31),knots=[];
    for(let i=0;i<9;i++){const q=2.39996*i+own(),e=.15+.95*sqrt((i+.3)/9);knots.push(e*cos(q),e*sin(q),.55+.5*own())}
    const hill=(u,v)=>{
      const c=Math.hypot(u,v),dome=pow(max(0,1-pow(c,2.3)),.62);let s=0;
      for(let k=0;k<27;k+=3){const X=u-knots[k],Z=v-knots[k+1],g=1-(X*X+Z*Z)*5.4;if(g>0)s=max(s,g*knots[k+2])+.12*min(s,g*knots[k+2]);}
      return dome*(.70+.34*s);
    };
    const edge=az=>1+.10*sin(az*2+knots[0]*9)+.07*sin(az*3-knots[1]*11)+.045*sin(az*5+knots[4]*13)+.03*sin(az*8-knots[7]*15);
    for(let j=0;j<M;j++){
      const t=j/M,c=j?1-pow(t,1.35):1.03;
      for(let i=0;i<N;i++){
        const az=tau*(i+.5*(j%2))/N,u=cos(az)*c,v=sin(az)*c,R=edge(az),e=.035;
        const H=j?hill(u,v):-.34,gx=(hill(u-e,v)-hill(u+e,v))/(2*e)*h/w,gz=(hill(u,v-e)-hill(u,v+e))/(2*e)*h/d;
        const s=j<2?1.6:1,m=1/Math.hypot(gx*s,1,gz*s);
        b.point(x+w*R*u,y+h*(H*1.02-.126+.018*(own()-.5)),z+d*R*v,m*gx*s,m,m*gz*s,MOSS,.65*shade+.35*own());
        const k=start+j*N+i,q=start+j*N+(i+1)%N;
        if(j===0)continue;
        if(j%2)b.i.push(k-N,k,q-N,q-N,k,q);
        else b.i.push(k-N,k,q,k-N,q,q-N);
      }
    }
    const peak=b.p.length/3;
    b.point(x,y+h*(hill(0,0)*1.02-.126),z,0,1,0,MOSS,shade);
    for(let i=0;i<N;i++)b.i.push(peak-N+i,peak,peak-N+(i+1)%N);
  }
  function rush(b,x,y,z,r,seed,low=false,fine=false){
    const rng=random(seed);
    for(let i=0;i<(low?13:24);i++){
      const a=i*2.4+seed,h=r*(.43+.74*rng()),l=(1.28-h/r)*r+.13*rng();
      const w=r*(.012+.04*rng())*(fine?.578:1),id=.18+.78*rng(),m=b.p.length/3,n=fine?(low?6:9):(low?5:8);
      for(let j=0;j<=n;j++){
        const t=j/n,dist=l*((fine?.029:.134)+.88*t*t);
        for(const s of [-1,0,1]){
          const side=w*s*(1-t*t);
          b.point(x+dist*cos(a)+side*sin(a),y+h*(1.94*t-1.22*t*t)+(.69-abs(s))*w*(1-t),z+dist*sin(a)-side*cos(a),
            cos(a)*(1.2-2*t)+s*sin(a),t*1.6,sin(a)*(1.2-2*t)-s*cos(a),GRASS,id,s,t);
        }
        if(j)for(let u=0;u<2;u++){const k=m+j*3+u;b.i.push(k-3,k,k+1,k-3,k+1,k-2)}
      }
    }
  }
  // Each pair of leaflets shares the centre of a stem segment. Fold the
  // two sides away from the vein and curl the tip along the frond.
  function pinnae(b,x,y,z,r,seed,low){
    const rng=random(seed),leaves=low?5:7,segments=low?10:15;
    for(let j=0;j<leaves;j++){
      const a=seed+2.39996*j+.18*rng(),u=cos(a),v=sin(a);
      const l=r*(.47+.49*rng()),h=r*(.64+.669*rng()),curve=r*(rng()-.5)*.49;
      const shade=.12+.66*rng(),base=b.p.length/3;
      for(let k=0;k<=segments;k++){
        const t=k/segments,forward=l*(.21*t+.83*t*t),off=curve*t*t;
        const X=x+forward*u-off*v,Y=y+h*(1.67*t-1.199*t*t),Z=z+forward*v+off*u;
        const slope=h*(1.67-2.398*t),speed=l*(.21+1.66*t);
        const norm=1/Math.hypot(speed,slope),ny=speed*norm,back=-slope*norm;
        const w=r*(.0079-.0058*t);
        for(const side of [-1,1])b.point(X-side*w*v,Y,Z+side*w*u,back*u,ny,back*v,FERN,.94,side*.16,t);
        const o=base+k*2;
        if(k)b.i.push(o-2,o-1,o,o-1,o,o+1);
      }
      for(let k=2;k<=segments;k++)for(const side of [-1,1]){
        const t=k/segments,o=base+k*2,p=o*3;
        const X=(b.p[p]+b.p[p+3])*.5,Y=b.p[p+1],Z=(b.p[p+2]+b.p[p+5])*.5;
        const ny=b.n[p+1],back=b.n[p]*u+b.n[p+2]*v;
        const width=r*(.018+.139*pow(Math.max(0,sin(PI*t)),.72))*(.84+.25*rng());
        const reach=width*(.44+.44*t),rise=width*(.22+.37*rng()-.712*t);
        const size=Math.min(width*.29,r*(.014+.028*t)),id=shade+.115*rng();
        const from=V(X,Y,Z);
        const point=(f,g)=>{
          const along=reach*f,out=width*f*side,height=rise*f+width*(.45*f-.48*f*f);
          return g.set(X+along*u-out*v,Y+height,Z+along*v+out*u);
        };
        const to=point(1,V()),run=V().subVectors(to,from).normalize(),N=V(back*u,ny,back*v).normalize();
        const flank=V().crossVectors(run,N).normalize(),up=V().crossVectors(flank,run).normalize();
        if(up.y<0)up.negate();
        blade(b,from,to,flank,up,size*.80,width*.09,FERN,id,t,low?4:away(x,z)<4?12:r>.3?6:5);
      }
    }
  }
  // One leaflet, cut like the real thing: widest a third of the way out, toothed
  // along both edges, folded down from its midrib and arched under its own weight.
  // root and tip are points, side is the direction across the blade, up its face.
  function blade(b,root,tip,side,up,width,sag,kind,id,t,steps){
    const n=steps*2+1,m=b.p.length/3,P=V(),N=V(),run=V().subVectors(tip,root),len=run.length();
    run.multiplyScalar(1/Math.max(1e-6,len));
    for(let i=0;i<=steps;i++){
      const f=i/steps,grow=pow(sin(PI*pow(f,.62)),.86)*(1-.30*f);
      const tooth=steps>4&&i&&i<steps?(steps>9?(i%2?1.07:.86):i%2?1.16:steps>6?.66:.80):1,w=i===steps?0:width*max(.10,grow)*tooth;
      const lift=sag*4*f*(1-f)-sag*1.5*f*f,lean=sag*(4-11*f)/Math.max(len,1e-4);
      for(const q of i===steps?[0]:[-1,0,1]){
        // The teeth point toward the tip.
        const ahead=abs(q)*w*(i%2?.42:.05);
        P.copy(root).lerp(tip,f).addScaledVector(side,q*w).addScaledVector(run,ahead)
          .addScaledVector(up,lift-abs(q)*w*.34);
        N.copy(up).addScaledVector(side,q*.52).addScaledVector(run,-lean).normalize();
        b.point(P.x,P.y,P.z,N.x,N.y,N.z,kind,id,q,t);
      }
      if(!i)continue;
      const a=m+(i-1)*3;
      if(i===steps)b.i.push(a,a+1,a+3,a+1,a+2,a+3);
      else for(let k=0;k<2;k++)b.i.push(a+k,a+k+1,a+k+3,a+k+1,a+k+4,a+k+3);
    }
  }
  function fern(b,x,y,z,r,seed,low=false){
    const rng=random(seed),side=V(),face=V(),end=V(),D=V();
    for(let i=0;i<(low?5:7);i++){
      const a=i*2.4+seed,L=r*(.46+.58*rng()),h=r*(.707+.61*rng());
      const dir=V(cos(a),0,sin(a)),across=V(-sin(a),0,cos(a)),up=V(0,1,0);
      const root=V(x,y,z),mid=t=>root.clone().addScaledVector(dir,L*(.16*t+t*t)).addScaledVector(up,h*(1.63*t-1.211*t*t));
      const id=.19+.68*rng(),near=!low&&away(x,z)<4.5,count=low?13:near?31:r>.36?23:17,steps=low?4:near?13:6;
      let last=root;
      for(let j=1;j<=count;j++){
        const t=j/count,p=mid(t);
        const N=V().crossVectors(across,V().subVectors(p,last)).normalize();
        if(N.y<0)N.negate();
        const start=b.p.length/3;
        for(const base of [last,p])for(const s of [-1,1]){
          const v=base.clone().addScaledVector(across,s*.0036*r*(1-.7*t));
          b.point(...v.toArray(),...N.toArray(),FERN,.732,s,t);
        }
        b.i.push(start,start+2,start+3,start,start+3,start+1);
        last=p;
        if(t<.19)continue;
        // Long in the lower third, then a clean taper to a fine point.
        const w=(.006+.225*pow(sin(PI*pow(t,.80)),.86)*(1-.34*t))*r;
        const wide=min(w*.175,.56*L*(.16+2*t)/count);
        for(const s of [-1,1]){
          const jig=sin(j*7.3+i*3.1+s)*.05+sin(j*2.9-i*5.7+s*2.)*.05;
          end.copy(p).addScaledVector(across,s*w).addScaledVector(dir,w*(.30+t*.40+jig)).addScaledVector(up,w*(.40-.74*t+jig));
          D.subVectors(end,p).normalize();
          side.crossVectors(D,N).normalize();
          face.crossVectors(side,D).normalize();
          if(face.y<0)face.negate();
          blade(b,p,end,side,face,wide,w*.10,FERN,min(.98,max(.02,id+jig*.9)),t,steps);
        }
      }
      // The frond ends in one last leaflet, not in a cut stem.
      const tipDir=V().subVectors(last,mid(.93)).normalize(),stop=last.clone().addScaledVector(tipDir,.05*r);
      blade(b,last,stop,across,V().crossVectors(across,tipDir).normalize(),.010*r,.002*r,FERN,id,1,low?2:3);
    }
  }
  // Two or three low limbs of azalea, petal throats and scale leaves
  // are merged into the same patches. Pink and chalk are distinct bushes.
  function azalea(b,x,y,z,r,seed,pink,low,ground=tuft){
    const rng=random(seed+59);
    ground(b,x,y,z,r,.76*r,r*.86,seed,low);
    const root=V(),tip=V(),side=V(),face=V(),dir=V();
    for(let j=0;j<(low?52:138);j++){
      const t=j*2.39996,v=rng()*.94,f=sqrt(1-v*v),c=cos(t),s=sin(t);
      const u=x+c*r*f,l=z+s*r*f*.872,h=y+(.815*v-.078)*r;
      const normal=V(c*f,v+.3,s*f).normalize(),id=.28+.67*rng();
      const U=V(-s,0,c),W=V().crossVectors(normal,U);
      // A whorl of small oval leaves at the end of every twig, each with its own turn and droop.
      const leaves=low?4:6,L=.034+.082*r,turn=rng()*tau;
      root.set(u,h,l).addScaledVector(normal,-.4*L);
      for(let a=0;a<leaves;a++){
        const g=turn+a*tau/leaves+.35*(rng()-.5),open=.55+.5*rng();
        dir.copy(U).multiplyScalar(cos(g)*open).addScaledVector(W,sin(g)*open).addScaledVector(normal,.62-.2*open).normalize();
        side.crossVectors(normal,dir).normalize();face.crossVectors(dir,side).normalize();
        tip.copy(root).addScaledVector(dir,L*(1.05+.45*rng()));
        blade(b,root,tip,side,face,L*.25,L*.10,GRASS,min(1,id+.12*(rng()-.5)),.72+.28*rng(),low?2:3);
      }
      if(v<.17||rng()<.67)continue;
      // Five waved petals around an open throat.
      const centre=V(u,h,l).addScaledVector(normal,L*.75),R=(.019+.024*rng())*(1+.34*r),spin=rng()*tau;
      const put=(g,q,lift,t)=>{
        const P=centre.clone().addScaledVector(U,q*cos(g)).addScaledVector(W,q*sin(g)).addScaledVector(normal,lift);
        const N=normal.clone().addScaledVector(U,-.5*t*cos(g)).addScaledVector(W,-.5*t*sin(g)).normalize();
        b.point(P.x,P.y,P.z,N.x,N.y,N.z,FLOWER,pink?1:0,0,t);
      };
      for(let a=0;a<5;a++){
        const g=spin+a*tau/5,m=b.p.length/3,w=.60+.08*rng(),curl=.10+.16*rng();
        // A round petal: narrow at the throat, wider than its share of the ring at the shoulder so it laps over the
        // next one, and a waved margin that rolls back at the lip.
        const tilt=.05*R*(a%2?1:-1),margin=[[-.62,.34,.02],[-.90,.62,.19],[-.80,.88,.21],[-.40,1.05,.13],[0,1.10,.04],[.40,1.05,.13],[.80,.88,.21],[.90,.62,.19],[.62,.34,.02]];
        put(g,.05*R,-.16*R,0);put(g,.60*R,.08*R+tilt*.3,.5);
        for(const [o,q,lift] of margin)put(g+o*w*1.12,q*R*(1+.05*sin(o*9.+a*2.1)),(lift*(.6+3.*curl)-.02)*R+tilt*o,.12+.80*q);
        for(let k=0;k<8;k++)b.i.push(m+1,m+3+k,m+2+k);
        b.i.push(m,m+1,m+2,m,m+10,m+1);
      }
      // A yellow eye with a few stamens standing out of it.
      const eye=b.p.length/3;
      const dot3=(g,q,lift,t)=>{const P=centre.clone().addScaledVector(U,q*cos(g)).addScaledVector(W,q*sin(g)).addScaledVector(normal,lift);
        b.point(P.x,P.y,P.z,normal.x,normal.y,normal.z,FLOWER,2,0,t);};
      dot3(0,0,.13*R,1);for(let k=0;k<6;k++)dot3(k*tau/6,.17*R,.02*R,.55);
      for(let k=0;k<6;k++)b.i.push(eye,eye+1+(k+1)%6,eye+1+k);
    }
  }
  // Transform a previously grown tree. Keep all branch and leaflet normals
  // under a nonuniform scale, and rotate their projection for the sun atlas.
  // A maple leaf as it grows: seven long lobes cut two thirds of the way in, each folded along its own rib, drooping at
  // the point. Two triangles a lobe from across the garden, six where you walk past it. The third number of the stock is
  // the way across a lobe (0 on the rib, 1 at the edge), the fourth the way out to its tip.
  const lobeTurn=[-2.12,-1.42,-.70,0,.70,1.42,2.12],lobeLong=[.40,.72,.93,1,.93,.72,.40];
  function palm(b,kind,base,t,roll,r,id,fine,rng){
    const ct=cos(t),st=sin(t),cr=cos(roll),sr=sin(roll),ax=st*cr,ay=sr,az=ct*cr,nx=ay*-st-az*0,ny=az*ct+ax*st,nz=-ay*ct;
    const put=(u,v,h,fold,s,w)=>{
      let X=nx+ct*fold+ax*.3*v,Y=ny+ay*.3*v,Z=nz-st*fold+az*.3*v;const q=1/Math.hypot(X,Y,Z);
      b.point(base.x+(ct*u+ax*v+nx*h)*r,base.y+(ay*v+ny*h)*r,base.z+(-st*u+az*v+nz*h)*r,X*q,Y*q,Z*q,kind,id,s,w);
    };
    const j=b.p.length/3;put(0,0,0,0,0,.05);
    for(let i=fine?0:1;i<(fine?7:6);i++){
      const m=lobeTurn[i]+.1*(rng()-.5),L=lobeLong[i]*(.93+.13*rng()),S=sin(m),C=cos(m),droop=-(.10+.20*rng())*L*L,o=b.p.length/3;
      const at=(f,g,h,fold,s)=>put(S*L*f+C*g,C*L*f-S*g,h,fold*C,s,L*f);
      if(fine){
        // The blade widens to its middle and runs out into a long drawn point that hangs: the outline is a curve, bent up a
        // little on both sides of the rib. fine 2, for the few leaves that pass the lens at arm's length, adds the saw teeth.
        const twist=.10*(rng()-.5),teeth=fine===2,F=teeth?[.20,.33,.45,.57,.68,.78,.88]:[.24,.46,.66,.84],n=F.length;
        for(let q=0;q<n;q++){
          const f=F[q],w=.128*L*Math.pow(sin(PI*Math.pow(f,.80)),.92)*(teeth?q%2?1.12:.93:1),h=droop*f*f*(.4+.6*f);
          const lean=teeth&&q%2?.022:0;
          at(f+lean,-w,h-.020+twist*w,-.40,-1);at(f,0,h+.012*(1-f),0,0);at(f+lean,w,h-.020-twist*w,.40,1);
        }
        at(1,0,droop,0,0);
        b.i.push(j,o,o+1,j,o+1,o+2);
        for(let q=1;q<n;q++){const u=o+3*q;b.i.push(u-3,u,u+1,u-3,u+1,u-2,u-2,u+1,u+2,u-2,u+2,u-1);}
        const u=o+3*n;b.i.push(u-3,u,u-2,u-2,u,u-1);
      }else{
        const e=.155*L;
        at(.46,-e,-.030,-.38,-1);at(1,0,droop,0,0);at(.46,e,-.030,.38,1);
        b.i.push(j,o,o+1,j,o+1,o+2);
      }
    }
  }
  function transplant(batch,x,y,z,w,h,a,pivot,first=0){
    const [u,v,t]=pivot,C=cos(a),S=sin(a);
    for(let i=first;i<batch.p.length;i+=3){
      const X=batch.p[i]-u,Z=batch.p[i+2]-t;
      batch.p[i]=x+w*(C*X+S*Z);batch.p[i+1]=y+h*(batch.p[i+1]-v);
      batch.p[i+2]=z+w*(-S*X+C*Z);
      const U=batch.n[i],W=batch.n[i+2];
      batch.n[i]=C*U+S*W;batch.n[i+1]*=w/h;batch.n[i+2]=-S*U+C*W;
    }
  }
  function maple(b,x,y,z,w,h,angle,seed,low,green=false,scale=0){
    const first=b.p.length;
    host.SerraFoyer.maple(b,low,seed,false,scale||max(1,w));
    transplant(b,x,y,z,w,h,angle,[10.807,.268,18.342],first);
    for(let i=first/3*4;i<b.a.length;i+=4){
      if(b.a[i]===10)b.a[i]=TWIG;
      else b.a[i]=green?24:ACER;
    }
  }
  function pine(root,geo,mat,x,y,z,w,h,a){
    const pine=new T.Mesh(geo,mat);pine.name='Niwaki | trained pine';
    pine.scale.set(w,h,w);pine.rotation.y=a;pine.position.set(x,y,z);
    pine.position.sub(V(w*4.66,h*.08,w*4.30).applyQuaternion(pine.quaternion));
    root.add(pine);
    return pine;
  }
  // A top-down height mask and a second looking along the light ray.
  // The atlas holds metres relative to -0.7 in 8 bits. All leaves and gaps
  // are projected from geometry in a single build, outside the frame loop.
  function depth(batches,trees,compact,origin,scale,elevations=false,sunX=1.21,sunZ=-.76){
    const n=compact?512:1024,bytes=new Uint8Array(n*n*4);
    // 'crowns' keeps the last channel for leaves and wood alone, seen from the front. A wall reads its tree shade there.
    const crown=new Set([11,12,22,24]);
    function write(pos,i,matrix,top=true,kinds=null){
      const X=new Float32Array(pos.length/3),Y=new Float32Array(X.length),Z=new Float32Array(X.length);
      const e=(matrix||new T.Matrix4()).elements;
      for(let j=0;j<X.length;j++){
        const u=pos[j*3],v=pos[j*3+1],w=pos[j*3+2];
        const x=matrix?e[0]*u+e[4]*v+e[8]*w+e[12]:u,y=matrix?e[1]*u+e[5]*v+e[9]*w+e[13]:v,z=matrix?e[2]*u+e[6]*v+e[10]*w+e[14]:w;
        X[j]=n*(x-origin[0])/scale;Y[j]=n*(z-origin[1])/scale;Z[j]=(y+.7)*36;
      }
      if(top)host.SerraRaster(i,X,Y,Z,n,1,bytes);
      for(let j=0;j<X.length;j++){
        const y=Z[j]/36-.7;
        X[j]-=n*sunX*y/scale;Y[j]-=n*sunZ*y/scale;
      }
      host.SerraRaster(i,X,Y,Z,n,0,bytes);
      if(elevations){
        // Two orthographic tree elevations in the remaining channels.
        for(let j=0;j<X.length;j++){
          const y=Z[j]/36-.7;
          X[j]+=n*sunX*y/scale;Z[j]=Y[j]+n*sunZ*y/scale;Y[j]=n*y/7.1;
        }
        host.SerraRaster(i,X,Y,new Uint8Array(X.length).fill(255),n,2,bytes);
        if(elevations==='crowns')host.SerraRaster(i,X,Y,new Uint8Array(X.length).fill(255),n,3,bytes,kinds&&(j=>!crown.has(kinds[j*4])));
        else host.SerraRaster(i,Z,Y,new Uint8Array(X.length).fill(255),n,3,bytes);
      }
    }
    for(const b of batches)write(b.p,b.i,null,true,b.a);
    for(const p of trees){
      p.updateMatrix();
      write(p.geometry.attributes.position.array,p.geometry.index.array,p.matrix,false,p.geometry.attributes.stock?.array);
    }
    const t=new T.DataTexture(bytes,n,n);t.generateMipmaps=true;
    t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;
    return t;
  }
  // Ground moss between the stones: one low rolling sheet that dips under everything standing on it.
  function carpet(b,inside,x0,z0,x1,z1,y=.034,step=.2){
    const nx=Math.ceil((x1-x0)/step),nz=Math.ceil((z1-z0)/step),at=new Map();
    const swell=(x,z)=>.5+.27*sin(x*1.63+1.7*sin(z*.87))+.23*sin(z*2.41-1.3*sin(x*1.17+.6));
    const high=(x,z)=>y+.040*swell(x,z)+.011*sin(x*7.3+2.*sin(z*4.1))*sin(z*6.1);
    const put=(i,j)=>{
      const key=i*4096+j;if(at.has(key))return at.get(key);
      const x=x0+i*step,z=z0+j*step,e=.05,n=V(high(x-e,z)-high(x+e,z),2*e,high(x,z-e)-high(x,z+e)).normalize();
      const k=b.p.length/3;at.set(key,k);
      b.point(x,high(x,z),z,n.x,n.y,n.z,MOSS,.22+.5*swell(z*.7,x*.6),0,0);
      return k;
    };
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      if(!inside(x0+(i+.5)*step,z0+(j+.5)*step))continue;
      const a=put(i,j),c=put(i+1,j),d=put(i,j+1),e=put(i+1,j+1);
      b.i.push(a,d,c,c,d,e);
    }
  }
  // Moss never stops at a line. Wherever a cushion meets the gravel, small new clumps creep out over the stones: a
  // few centimetres across, crowded against the old edge and scattered further off. They also hide the long straight
  // facets of the cushion's own outline. Only along the walk, and never under a stone or another cushion.
  function creep(b,{kind=MOSS,ground=.01,shift=[0,0],low=false,reach=12,every=.05,hue=null,seed=4711}={}){
    if(low)every*=2;
    const CELL=.06,tops=new Map(),p=b.p,ix=b.i,rng=random(seed),edges=[];
    const near=(x,z)=>away(x+shift[0],z+shift[1])<reach;
    for(let i=0;i<ix.length;i+=3){
      const a=ix[i]*3,c=ix[i+1]*3,d=ix[i+2]*3,top=max(p[a+1],p[c+1],p[d+1]);
      if(top<ground+.004||!near(p[a],p[a+2]))continue;
      const x0=min(p[a],p[c],p[d]),x1=max(p[a],p[c],p[d]),z0=min(p[a+2],p[c+2],p[d+2]),z1=max(p[a+2],p[c+2],p[d+2]);
      const area=(p[c]-p[a])*(p[d+2]-p[a+2])-(p[d]-p[a])*(p[c+2]-p[a+2]);
      if(Math.abs(area)>1e-8&&min(p[a+1],p[c+1],p[d+1])<ground+.5)
        for(let u=Math.floor(x0/CELL);u<=Math.floor(x1/CELL);u++)for(let v=Math.floor(z0/CELL);v<=Math.floor(z1/CELL);v++){
          const X=(u+.5)*CELL,Z=(v+.5)*CELL;
          const s=((X-p[a])*(p[d+2]-p[a+2])-(p[d]-p[a])*(Z-p[a+2]))/area,t=((p[c]-p[a])*(Z-p[a+2])-(X-p[a])*(p[c+2]-p[a+2]))/area;
          if(s<-.02||t<-.02||s+t>1.02)continue;
          const y=p[a+1]+s*(p[c+1]-p[a+1])+t*(p[d+1]-p[a+1]),key=u*65536+v;
          if(!(tops.get(key)>=y))tops.set(key,y);
        }
      if(b.a[ix[i]*4]!==kind||min(p[a+1],p[c+1],p[d+1])>ground)continue;
      // where this facet of the cushion passes through the gravel
      const cut=[];
      for(const [e,f] of [[a,c],[c,d],[d,a]])if((p[e+1]>ground)!==(p[f+1]>ground)){
        const t=(ground-p[e+1])/(p[f+1]-p[e+1]);
        cut.push(p[e]+t*(p[f]-p[e]),p[e+2]+t*(p[f+2]-p[e+2]));
      }
      if(cut.length===4)edges.push([...cut,b.n[a]+b.n[c]+b.n[d],b.n[a+2]+b.n[c+2]+b.n[d+2],b.a[ix[i]*4+1]]);
    }
    const covered=(x,z)=>tops.get(Math.floor(x/CELL)*65536+Math.floor(z/CELL))>ground+.022;
    let grown=0;
    for(const [x0,z0,x1,z1,nx,nz,own] of edges){
      const l=Math.hypot(x1-x0,z1-z0),m=1/Math.max(1e-6,Math.hypot(nx,nz));
      let n=l/every;n=Math.floor(n)+(rng()<n%1?1:0);
      for(let k=0;k<n;k++){
        const t=rng(),far=rng(),out=-.012+.075*far*far*far,r=(.011+.026*rng())*(1.25-.75*far),h=r*(.46+.36*rng());
        const x=x0+t*(x1-x0)+nx*m*out,z=z0+t*(z1-z0)+nz*m*out;
        if(covered(x+nx*m*r,z+nz*m*r))continue;
        const N=low?6:9,M=low?2:3,start=b.p.length/3,phase=rng()*tau,id=clampUnit((hue??own)+.3*(rng()-.5));
        for(let j=0;j<M;j++){
          const lift=j/M,ring=Math.cos(lift*PI*.5);
          for(let i=0;i<N;i++){
            const az=tau*(i+.5*j)/N,u=cos(az),v=sin(az),R=r*ring*(1+.22*sin(az*3+phase)+.13*sin(az*5-phase*2));
            const q=1/Math.hypot(ring,.18+lift);
            b.point(x+u*R,ground-.006+(h+.006)*Math.sin(lift*PI*.5),z+v*R,u*ring*q,(.18+lift)*q,v*ring*q,kind,id);
            if(!j)continue;
            const o=start+j*N+i,w=start+j*N+(i+1)%N;
            // every other row is turned by half a step
            b.i.push(o-N,o,start+(j-1)*N+(i+1)%N,start+(j-1)*N+(i+1)%N,o,w);
          }
        }
        const peak=b.p.length/3;b.point(x,ground+h,z,0,1,0,kind,id);
        for(let i=0;i<N;i++)b.i.push(peak-N+i,peak,peak-N+(i+1)%N);
        grown++;
      }
    }
    return grown;
  }
  const grains=low=>host.SerraGrains.tile(low);
  // Two copies of the tile, turned and at another scale, take turns in soft patches, so the repeat never shows.
  // How much of the sun the leaves above take from a point, 0 to 1. The sun is a disc, so the edge of a leaf's shadow is a
  // soft band. Sixteen texels are each asked whether they are over this point, and the answers are mixed along a smooth
  // hill. (Four looks at the mixed heights stood here. A mixed height is a leaf that is not there, and the slabs were
  // covered in small hash marks.)
  const overheadGLSL=`
    float overhead(sampler2D map,vec2 uv,float y,float from,float to){
      ivec2 size=textureSize(map,0),most=size-1;
      vec2 p=uv*vec2(size)-.5,f=fract(p),g=1.-f;ivec2 at=ivec2(floor(p));
      vec4 wx=vec4(g.x*g.x*g.x,3.*f.x*f.x*f.x-6.*f.x*f.x+4.,3.*g.x*g.x*g.x-6.*g.x*g.x+4.,f.x*f.x*f.x)/6.;
      vec4 wy=vec4(g.y*g.y*g.y,3.*f.y*f.y*f.y-6.*f.y*f.y+4.,3.*g.y*g.y*g.y-6.*g.y*g.y+4.,f.y*f.y*f.y)/6.;
      float sum=0.;
      for(int j=0;j<4;j++){
        vec4 h;
        for(int i=0;i<4;i++)h[i]=texelFetch(map,clamp(at+ivec2(i-1,j-1),ivec2(0),most),0).r;
        sum+=wy[j]*dot(wx,smoothstep(vec4(from),vec4(to),h*7.08333-.7-y));
      }
      return sum;
    }
  `;
  const grainsGLSL=`
    uniform sampler2D sandTile;
    vec4 grainsAt(vec2 q,float which){
      vec2 a=q*3.30;
      vec4 A=texture2D(sandTile,a),B=texture2D(sandTile,mat2(.743,.669,-.669,.743)*a*.817+.37);
      B.xy=mat2(.743,-.669,.669,.743)*(B.xy-.5)+.5;
      return mix(A,B,smoothstep(.44,.56,which));
    }`;
  // Where the sun reaches the ground, worked out once: every texel of the height map tested, then softened by the width
  // of the sun itself. Read straight from the map, each texel showed as a little step along the edge of a sun patch.
  function sunlit(atlas,{lo=.057,hi=.253,y=.006,sigma=1.05}={}){
    const {data,width:n}=atlas.image,v=new Float32Array(n*n),w=new Float32Array(n*n),out=new Uint8Array(n*n);
    for(let i=0;i<v.length;i++){const s=max(0,min(1,(data[i*4]/36-.7-y-lo)/(hi-lo)));v[i]=1-s*s*(3-2*s)}
    const r=4,k=[];let sum=0;
    for(let i=-r;i<=r;i++){const g=Math.exp(-i*i/(2*sigma*sigma));k.push(g);sum+=g}
    const pass=(a,b,step,across)=>{
      for(let q=0;q<n;q++)for(let p=0;p<n;p++){
        let t=0;
        for(let i=-r;i<=r;i++)t+=k[i+r]*a[q*across+max(0,min(n-1,p+i))*step];
        b[q*across+p*step]=t/sum;
      }
    };
    pass(v,w,1,n);pass(w,v,n,1);
    for(let i=0;i<v.length;i++)out[i]=Math.round(255*v[i]);
    const t=new T.DataTexture(out,n,n,T.RedFormat);t.generateMipmaps=true;t.unpackAlignment=1;
    t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;
    return t;
  }
  host.SerraGarden={palm,away,grains,grainsGLSL,overheadGLSL,sunlit,creep,carpet,stone,wornStone,tuft,fern,pinnae,rush,azalea,transplant,maple,pine,depth};
})(globalThis);
