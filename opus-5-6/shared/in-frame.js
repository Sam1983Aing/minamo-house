// Casa Serra | in frame. A garden is one mesh of millions of triangles, and the graphics card used to walk through all of
// them even when the lens only saw a corner. The big pieces are now sorted into cells two and a half metres wide, and
// each camera (the eye, the mirrors) draws the cells in front of it. Nothing you can see is left out: only what lies
// outside the picture. ?inframe=0 draws everything, for comparing.
//
// Leaves across the garden. A maple leaf has curved lobes, 112 triangles of them, because some hang at arm's length. The
// same leaf seen from seven metres is ten pixels wide. So every such leaf also has a plain version over the same points,
// 28 triangles, and a cell further away than FAR draws that one. The outline moves by less than a third of a pixel.
(function(host){
  'use strict';
  const T=host.THREE,CELL=2.5,ROOM=.22;      // ROOM: how far wind may carry a leaf out of its cell, metres
  const FAR=6.5;                             // metres from the eye to the nearest side of the cell
  const sorted=new WeakMap(),planes=new T.Frustum(),M=new T.Matrix4(),eye=new T.Vector3();
  // How garden-stock.js `palm` lays a leaf down: seven lobes round a point, n steps along each. A leaf is recognised by
  // its triangles, all of them, so nothing else can be taken for one. If palm ever changes, leaves simply stay whole.
  const leaf=n=>{
    const i=[],plain=[],mid=n>>1;
    for(let l=0;l<7;l++){
      const o=1+l*(3*n+1),u=o+3*n,m=o+3*(n===4?1:mid);
      i.push(0,o,o+1,0,o+1,o+2);
      for(let q=1;q<n;q++){const v=o+3*q;i.push(v-3,v,v+1,v-3,v+1,v-2,v-2,v+1,v+2,v-2,v+2,v-1)}
      i.push(u-3,u,u-2,u-2,u,u-1);
      plain.push(0,m,m+1,0,m+1,m+2,m,u,m+1,m+1,u,m+2);
    }
    return {i,plain};
  };
  const LEAVES=[leaf(4),leaf(7)];
  function leafAt(I,o){
    const j=I[o];
    if(I[o+1]!==j+1||I[o+2]!==j+2||I[o+3]!==j||I[o+4]!==j+2||I[o+5]!==j+3)return null;
    next:for(const L of LEAVES){
      if(o+L.i.length>I.length)continue;
      for(let k=L.i.length;k--;)if(I[o+k]!==j+L.i[k])continue next;
      return L;
    }
    return null;
  }
  const spread=v=>{v&=1023;v=(v|v<<8)&0xff00ff;v=(v|v<<4)&0xf0f0f0f;v=(v|v<<2)&0x33333333;return (v|v<<1)&0x55555555};
  // The same list of triangles with every leaf in its plain version. For the shade maps, where a texel is wider than a lobe.
  const thinned=new WeakMap();
  function thin(I){
    if(I.length<90000)return I;
    let out=thinned.get(I);
    if(out)return out;
    out=new Uint32Array(I.length);let n=0;
    for(let o=0;o<I.length;){
      const L=I[o+1]===I[o]+1?leafAt(I,o):null;
      if(L){const j=I[o];for(const v of L.plain)out[n++]=j+v;o+=L.i.length}
      else{out[n++]=I[o++];out[n++]=I[o++];out[n++]=I[o++]}
    }
    out=n===I.length?I:out.slice(0,n);
    thinned.set(I,out);
    return out;
  }
  function sort(g){
    if(sorted.has(g))return sorted.get(g);
    const I=g.index.array,P=g.attributes.position.array,step=g.attributes.position.itemSize,n=I.length/3;
    if(!g.boundingBox)g.computeBoundingBox();
    const lo=g.boundingBox.min,hi=g.boundingBox.max;
    const nx=Math.max(1,Math.ceil((hi.x-lo.x)/CELL)),ny=Math.max(1,Math.ceil((hi.y-lo.y)/CELL)),nz=Math.max(1,Math.ceil((hi.z-lo.z)/CELL));
    if(nx*ny*nz<3||nx>1000||nz>1000||nx*ny*nz>60000){sorted.set(g,null);return null}
    // Neighbours on the ground stay neighbours in the list, so a view is a few long runs and not a hundred short ones.
    const place=new Int32Array(nx*nz),order=Array.from(place,(_,i)=>i).sort((a,b)=>(spread(a%nx)|spread(a/nx|0)<<1)-(spread(b%nx)|spread(b/nx|0)<<1));
    order.forEach((c,i)=>{place[c]=i});
    const all=nx*ny*nz,own=new Uint16Array(n),count=new Uint32Array(all+1),bent=new Uint32Array(all),flat=new Uint32Array(all+1),leaves=[],box=new Float32Array(nx*ny*nz*6),px=lo.x,py=lo.y,pz=lo.z,k=1/CELL;
    for(let c=0;c<box.length;c+=6){box[c]=box[c+1]=box[c+2]=1e9;box[c+3]=box[c+4]=box[c+5]=-1e9}
    for(let t=0,o=0,whole=0,home=0;t<n;t++,o+=3){
      const a=I[o]*step,b=I[o+1]*step,e=I[o+2]*step,X=P[a],Y=P[a+1],Z=P[a+2];
      let x=(X-px)*k|0,y=(Y-py)*k|0,z=(Z-pz)*k|0;if(x>=nx)x=nx-1;if(y>=ny)y=ny-1;if(z>=nz)z=nz-1;
      let c=place[z*nx+x]*ny+y;
      if(!whole){const L=leafAt(I,o);if(L){whole=L.i.length/3;home=c;leaves.push(o,L===LEAVES[0]?0:1,c);bent[c]+=whole;flat[c+1]+=L.plain.length/3}}
      if(whole){c=home;whole--}
      const q=c*6;own[t]=c;count[c+1]++;
      const X1=P[b],X2=P[e],Y1=P[b+1],Y2=P[e+1],Z1=P[b+2],Z2=P[e+2];
      let g0=X<X1?X:X1,g1=X<X1?X1:X;if(X2<g0)g0=X2;if(X2>g1)g1=X2;if(g0<box[q])box[q]=g0;if(g1>box[q+3])box[q+3]=g1;
      g0=Y<Y1?Y:Y1;g1=Y<Y1?Y1:Y;if(Y2<g0)g0=Y2;if(Y2>g1)g1=Y2;if(g0<box[q+1])box[q+1]=g0;if(g1>box[q+4])box[q+4]=g1;
      g0=Z<Z1?Z:Z1;g1=Z<Z1?Z1:Z;if(Z2<g0)g0=Z2;if(Z2>g1)g1=Z2;if(g0<box[q+2])box[q+2]=g0;if(g1>box[q+5])box[q+5]=g1;
    }
    for(let c=0;c<all;c++){count[c+1]+=count[c];flat[c+1]+=flat[c]}
    // In every cell the leaves come first, then the rest. The plain leaves of all cells follow behind the whole piece.
    const at=new Uint32Array(all),rest=new Uint32Array(all),far=flat.slice(),out=new I.constructor(I.length+flat[all]*3);
    for(let c=0;c<all;c++){at[c]=count[c];rest[c]=count[c]+bent[c]}
    for(let t=0,f=0,k=0,end=0;t<n;t++,f+=3){
      if(k<leaves.length&&leaves[k]===f){
        const L=LEAVES[leaves[k+1]],c=leaves[k+2],j=I[f];let o=(n+far[c])*3;
        for(const v of L.plain)out[o++]=j+v;
        far[c]+=L.plain.length/3;end=f+L.i.length;k+=3;
      }
      const o=(f<end?at:rest)[own[t]]++*3;out[o]=I[f];out[o+1]=I[f+1];out[o+2]=I[f+2];
    }
    g.setIndex(new T.BufferAttribute(out,1));g.setDrawRange(0,n*3);
    const cells=[];
    for(let c=0;c<all;c++)if(count[c+1]>count[c])
      cells.push({start:count[c]*3,count:(count[c+1]-count[c])*3,bent:bent[c]*3,flat:(n+flat[c])*3,plain:(flat[c+1]-flat[c])*3,
        a:box[c*6]-ROOM,b:box[c*6+1]-ROOM,c:box[c*6+2]-ROOM,d:box[c*6+3]+ROOM,e:box[c*6+4]+ROOM,f:box[c*6+5]+ROOM});
    sorted.set(g,cells);
    return cells;
  }
  function look(cells,camera,object,runs){
    M.copy(object.matrixWorld).invert();eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(M);
    M.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(object.matrixWorld);
    const L=planes.setFromProjectionMatrix(M).planes,X=eye.x,Y=eye.y,Z=eye.z;
    let n=0,m=0;
    const run=(start,count)=>{
      const last=n>m?runs[n-1]:null;
      if(last&&last.start+last.count===start){last.count+=count;return}
      const q=runs[n]||(runs[n]={start:0,count:0});n++;q.start=start;q.count=count;
    };
    next:for(const k of cells){
      k.on=0;
      for(let i=0;i<6;i++){
        const N=L[i].normal;
        if(N.x*(N.x>0?k.d:k.a)+N.y*(N.y>0?k.e:k.b)+N.z*(N.z>0?k.f:k.c)+L[i].constant<0)continue next;
      }
      const x=Math.max(k.a-X,0,X-k.d),y=Math.max(k.b-Y,0,Y-k.e),z=Math.max(k.c-Z,0,Z-k.f);
      if(api.leaves&&k.plain&&x*x+y*y+z*z>FAR*FAR){k.on=2;if(k.count>k.bent)run(k.start+k.bent,k.count-k.bent)}
      else {k.on=1;run(k.start,k.count)}
    }
    m=n;                                      // the plain leaves lie elsewhere in the list: never joined to the runs above
    for(const k of cells)if(k.on===2)run(k.flat,k.plain);
    return n;
  }
  // The first run goes through the engine, which leaves everything bound. The others are one more call to the card.
  let several,counts=new Int32Array(64),starts=new Int32Array(64);
  function others(renderer,g,runs,n){
    const gl=renderer.getContext(),size=g.index.array.BYTES_PER_ELEMENT,type=size===4?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;
    if(several===undefined)several=renderer.extensions.get('WEBGL_multi_draw');
    if(counts.length<n){counts=new Int32Array(n*2);starts=new Int32Array(n*2)}
    let sum=0;
    for(let i=1;i<n;i++){counts[i-1]=runs[i].count;starts[i-1]=runs[i].start*size;sum+=runs[i].count}
    if(several)several.multiDrawElementsWEBGL(gl.TRIANGLES,counts,0,type,starts,0,n-1);
    else for(let i=0;i<n-1;i++)gl.drawElements(gl.TRIANGLES,counts[i],type,starts[i]);
    renderer.info.update(sum,gl.TRIANGLES,1);
  }
  function build(scene,{min=30000}={}){
    let pieces=0;
    scene.traverse(o=>{
      const g=o.geometry,m=o.material;
      if(!o.isMesh||!m||Array.isArray(m)||m.transparent||!g||g.isInstancedBufferGeometry||o.isInstancedMesh||o.isSkinnedMesh||!g.index||g.index.count/3<min||g.groups.length||g.attributes.position.isInterleavedBufferAttribute)return;
      const cells=sort(g);
      if(!cells)return;
      const whole=g.drawRange.count,before=Object.prototype.hasOwnProperty.call(o,'onBeforeRender')?o.onBeforeRender:null,runs=[];
      let n=0;
      o.onBeforeRender=function(renderer,scene,camera,geometry,material,group){
        if(before)before.call(o,renderer,scene,camera,geometry,material,group);
        n=api.on?look(cells,camera,o,runs):0;
        if(api.on)geometry.setDrawRange(n?runs[0].start:0,n?runs[0].count:0);
      };
      o.onAfterRender=function(renderer,scene,camera,geometry,material){
        geometry.setDrawRange(0,whole);
        if(api.ask){api.ask(o,cells,camera,run=>renderer.renderBufferDirect(camera,scene,geometry,material,o,run));return}
        if(n>1)others(renderer,geometry,runs,n);
      };
      pieces++;
    });
    return pieces;
  }
  const api=host.SerraInFrame={build,look,thin,ask:null,          // ask: the measuring tool draws one cell at a time (cells.mjs)
    leaves:new URLSearchParams(host.location?.search||'').get('leaves')!=='whole',
    on:new URLSearchParams(host.location?.search||'').get('inframe')!=='0'};
})(globalThis);
