// Casa Serra | shared planting palette. All sizes are metres.
// No cameras, textures or lights live here. Specimens go into a local batch.
(function(host){
  'use strict';
  const T=host.THREE,{random}=host.SerraEntry;
  const {PI,sin,cos,pow,min,max,abs,sqrt}=Math,tau=2*PI;
  const V=(...a)=>new T.Vector3(...a);
  const {rod,turn}=host.SerraLiving.tools;
  const ROCK=1,MOSS=2,TWIG=11,ACER=12,GRASS=13,FERN=14,FLOWER=15,WOOD=7;
  // Cross sections of split granite. Breaks run through adjacent courses
  // and meet a sloping crown. Split normals leave a sharp, worn arris.
  function stone(b,x,y,z,w,h,d,seed,lean=0,k=ROCK){
    const rng=random(seed),base=b.p.length,n=9+seed%4;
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
        row.push(V(x+.5*w*X*l+lean*u,y+h*(u+(.039*(rng()-.5)+.097*t+slope*X+tilt*Z)*min(1,r)),z+.5*d*Z*l+.05*h*u*t));
      }
      rows.push(row);
    }
    function fac(a,c,p){
      const N=V().crossVectors(V().subVectors(c,a),V().subVectors(p,a)).normalize();
      const i=b.p.length/3,shade=.26+.49*colour+.22*rng();
      for(const v of [a,c,p]){
        const m=N.clone().addScaledVector(V((v.x-x)/w,(v.y-y)/h-.5,(v.z-z)/d),.39).normalize();
        b.point(v.x,v.y,v.z,m.x,m.y,m.z,k,shade,v.y-y,0);
      }
      b.i.push(i,i+1,i+2);
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      for(let l=1;l<rows.length;l++){
        const a=rows[l-1],c=rows[l];
        fac(a[i],a[j],c[i]);fac(c[i],a[j],c[j]);
      }
      const top=rows.at(-1);
      fac(top[i],top[j],V(x+lean,y+h*1.009,z));
      fac(rows[0][j],rows[0][i],V(x,y-.3*h,z));
    }
    return base;
  }
  // Water-worn granite. Vary the planes of the stone, then erode shallow
  // channels along inclined bedding. One indexed surface, including the
  // two poles, shares normals and pigmentation around the full circumference.
  function wornStone(b,x,y,z,w,h,d,seed,lean=0,k=ROCK,low=false){
    const rand=random(seed),start=b.p.length,first=start/3,offset=b.i.length;
    const tall=h>1.32,large=Math.max(w,h,d)>.77;
    const n=low?(large?22:14):tall?54:large?35:21;
    const rows=low?(tall?19:10):tall?43:large?20:12;
    const a0=tau*rand(),a1=tau*rand(),a2=tau*rand(),tone=.41+.38*rand();
    const slope=(rand()-.5)*.287,skew=(rand()-.5)*.167;
    const shape=2.22+rand()*.95,cap=tall?.69:.81;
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
          +.032*cos(7*a+bed*2.5)+.019*sin(12*a+bed*4.13+a2)
          -.061*Math.exp(-17*joint*joint)-.033*pow(.5+.5*sin(5.1*bed+a2),7);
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
    const N=low?13:21,M=low?5:8,start=b.p.length/3,phase=rng()*tau;
    for(let j=0;j<M;j++){
      const t=j/M,a=1.851*t-.28,ring=cos(a),lift=sin(a);
      for(let i=0;i<N;i++){
        const az=tau*(i+.5*(j%2))/N,u=cos(az),v=sin(az);
        const lobe=sin(az*5.+phase+lift*3.)*.066+cos(az*3.-phase+lift*5.)*.047;
        const r=ring*(1.018+lobe+.071*(rng()-.5));
        const m=1./Math.hypot(r*u/w,lift/h,r*v/d);
        b.point(x+w*r*u,y+h*(lift*(1.01+lobe)-.126+.084*(rng()-.5)),z+d*r*v,
          m*r*u/w,m*lift/h,m*r*v/d,MOSS,.65*shade+.35*rng());
        const k=start+j*N+i,q=start+j*N+(i+1)%N;
        if(j===0)continue;
        if(j%2)b.i.push(k-N,k,q-N,q-N,k,q);
        else b.i.push(k-N,k,q,k-N,q,q-N);
      }
    }
    const peak=b.p.length/3;
    b.point(x,y+.88*h,z,0,1,0,MOSS,shade);
    for(let i=0;i<N;i++)b.i.push(peak-N+i,peak,peak-N+(i+1)%N);
  }
  function rush(b,x,y,z,r,seed,low=false,fine=false){
    const rng=random(seed);
    for(let i=0;i<(low?13:24);i++){
      const a=i*2.4+seed,h=r*(.43+.74*rng()),l=(1.28-h/r)*r+.13*rng();
      const w=r*(.012+.04*rng())*(fine?.578:1),id=.18+.78*rng(),m=b.p.length/3,n=fine?(low?5:8):(low?3:5);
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
        const m=b.p.length/3;
        function put(f,s){
          const fold=1-Math.abs(s),arch=.043*width*fold*sin(PI*f);
          const along=reach*f+ny*s*size,across=width*f*side;
          const height=rise*f+width*(.45*f-.48*f*f)-back*s*size+arch;
          const normal=back+s*.46,tilt=side*(.64*f-.35);
          b.point(X+along*u-across*v,Y+height,Z+along*v+across*u,
            u*normal-tilt*v,ny+.15,v*normal+tilt*u,FERN,id,s,t);
        }
        put(0,0);put(.41,-1);put(.48,0);put(.41,1);
        b.i.push(m,m+1,m+2,m,m+2,m+3);
        if(low){
          put(1,0);b.i.push(m+1,m+4,m+2,m+2,m+4,m+3);
        }else{
          put(.792,-.56);put(.792,.56);put(1,0);
          b.i.push(m+1,m+4,m+2,m+4,m+6,m+2,m+2,m+6,m+5,m+2,m+5,m+3);
        }
      }
    }
  }
  function fern(b,x,y,z,r,seed,low=false){
    const rng=random(seed);
    for(let i=0;i<(low?5:7);i++){
      const a=i*2.4+seed,L=r*(.46+.58*rng()),h=r*(.707+.61*rng());
      const dir=V(cos(a),0,sin(a)),across=V(-sin(a),0,cos(a)),up=V(0,1,0);
      const root=V(x,y,z),mid=t=>root.clone().addScaledVector(dir,L*(.16*t+t*t)).addScaledVector(up,h*(1.63*t-1.211*t*t));
      const id=.19+.68*rng(),count=low?8:12;
      let last=root;
      for(let j=1;j<=count;j++){
        const t=j/count,p=mid(t);
        const N=V().crossVectors(across,V().subVectors(p,last)).normalize();
        const start=b.p.length/3;
        for(const base of [last,p])for(const s of [-1,1]){
          const v=base.clone().addScaledVector(across,s*.0036*r*(1-.7*t));
          b.point(...v.toArray(),...N.toArray(),FERN,.732,s,t);
        }
        b.i.push(start,start+2,start+3,start,start+3,start+1);
        last=p;
        if(t<.21)continue;
        const w=(.022+.198*pow(sin(PI*t),.77))*r;
        for(const s of [-1,1]){
          const end=p.clone().addScaledVector(across,s*w).addScaledVector(dir,w*(.42+t*.32)).addScaledVector(up,w*(.6-.77*t));
          const rib=p.clone().lerp(end,.52).addScaledVector(up,.156*w);
          const k=b.p.length/3;
          for(const [v,c] of [[mid(t-.039),-1],[p,0],[mid(t+.032),1],[rib,0],[end,0]]){
            const normal=N.clone().addScaledVector(dir,c*.625).normalize();
            b.point(...v.toArray(),...normal.toArray(),FERN,id,c,t);
          }
          b.i.push(k,k+3,k+1,k,k+4,k+3,k+1,k+3,k+2,k+2,k+3,k+4);
        }
      }
    }
  }
  // Two or three low limbs of azalea, petal throats and scale leaves
  // are merged into the same patches. Pink and chalk are distinct bushes.
  function azalea(b,x,y,z,r,seed,pink,low,ground=tuft){
    const rng=random(seed+59);
    ground(b,x,y,z,r,.76*r,r*.86,seed,low);
    for(let j=0;j<(low?49:132);j++){
      const t=j*2.39996,v=rng()*.94,f=sqrt(1-v*v),c=cos(t),s=sin(t);
      const u=x+c*r*f,l=z+s*r*f*.872,h=y+(.815*v-.078)*r;
      const m=b.p.length/3,k=.029+.07*r;
      const normal=V(c*f,v+.3,s*f).normalize(),id=.28+.67*rng();
      b.point(u,h,l,...normal.toArray(),GRASS,id,0,.84);
      for(let a=0;a<6;a++){
        const g=a*PI/3;
        b.point(u+k*(c-.45*sin(g)),h+k*(v+.67*cos(g)),l+k*(s+.41*sin(g)),c+.5*sin(g),v+.32,s,GRASS,id,sin(g),1);
        b.i.push(m,m+1+a,m+1+(a+1)%6);
      }
      if(v<.17||rng()<.67)continue;
      const U=V(-s,0,c),W=V().crossVectors(normal,U);
      const centre=V(u,h,l).addScaledVector(normal,k*1.23),R=(.017+.025*rng())*(1+.34*r);
      const index=b.p.length/3;
      b.point(...centre.toArray(),...normal.toArray(),FLOWER,pink?1:0,0,0);
      for(let a=0;a<10;a++){
        const g=a*PI/5,L=R*(a%2?1:.616),p=centre.clone().addScaledVector(U,L*cos(g)).addScaledVector(W,L*sin(g)).addScaledVector(normal,.32*R);
        b.point(...p.toArray(),...normal.toArray(),FLOWER,pink?1:0,0,1);
        b.i.push(index,index+1+a,index+1+(a+1)%10);
      }
    }
  }
  // Transform a previously grown tree. Keep all branch and leaflet normals
  // under a nonuniform scale, and rotate their projection for the sun atlas.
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
  function maple(b,x,y,z,w,h,angle,seed,low,green=false){
    const first=b.p.length;
    host.SerraFoyer.maple(b,low,seed);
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
    function write(pos,i,matrix,top=true){
      const X=new Float32Array(pos.length/3),Y=new Float32Array(X.length),Z=new Float32Array(X.length);
      const p=V();
      for(let j=0;j<X.length;j++){
        p.fromArray(pos,j*3);
        if(matrix)p.applyMatrix4(matrix);
        X[j]=n*(p.x-origin[0])/scale;Y[j]=n*(p.z-origin[1])/scale;Z[j]=(p.y+.7)*36;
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
        host.SerraRaster(i,Z,Y,new Uint8Array(X.length).fill(255),n,3,bytes);
      }
    }
    for(const b of batches)write(b.p,b.i,null);
    for(const p of trees){
      p.updateMatrix();
      write(p.geometry.attributes.position.array,p.geometry.index.array,p.matrix,false);
    }
    const t=new T.DataTexture(bytes,n,n);t.generateMipmaps=true;
    t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;
    return t;
  }
  host.SerraGarden={stone,wornStone,tuft,fern,pinnae,rush,azalea,transplant,maple,pine,depth};
})(globalThis);
