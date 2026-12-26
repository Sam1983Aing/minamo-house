// Casa Serra | crushed stone. One tile of grains, worked out in code, for the gravel of the front court, the raked garden
// and the drive. It stands alone because the opening page draws the front court too, before the gardens are loaded.
(function(host){
  'use strict';
  const T=host.THREE,{min,max,pow}=Math;
  // Raked granite sand, one grain at a time. A tile that repeats without a seam: every grain has its own outline, its
  // own tone, its own size and its own slope. (All of one size they lay like the scales of a fish.)
  // The tile: r,g the slope, b the tone, a how far the point stands out of the gaps.
  let sandTile=null;
  function tile(low=false){
    if(sandTile)return sandTile;
    const n=low?512:1024,C=46,out=new Uint8Array(n*n*4),rng=host.SerraEntry.random(60217),X=[],Y=[],R=[],tone=[],sx=[],sy=[];
    for(let i=0;i<C*C;i++){
      X.push(.12+.76*rng());Y.push(.12+.76*rng());R.push(.42*pow(rng(),2.6));tone.push(rng());sx.push(.5*(rng()-.5));sy.push(.5*(rng()-.5));
    }
    const wrap=v=>(v+C)%C;
    for(let y=0;y<n;y++){
      const v=y*C/n,cy=Math.floor(v),fy=v-cy;
      for(let x=0;x<n;x++){
        const u=x*C/n,cx=Math.floor(u),fx=u-cx;
        let best=9,next=9,who=0,bx=0,by=0;
        for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
          const k=wrap(cy+j)*C+wrap(cx+i),dx=fx-i-X[k],dy=fy-j-Y[k];
          // flattened, turned chips rather than round balls
          const d=Math.sqrt(dx*dx+dy*dy+1.1*sx[k]*dx*dy)-R[k];
          if(d<best){next=best;best=d;who=k;bx=dx;by=dy}else if(d<next)next=d;
        }
        const rise=min(1,(next-best)*3.4),edge=1-rise,o=(y*n+x)*4;
        const slope=(d,own)=>Math.round(255*max(0,min(1,.5+.5*(d*1.25*(.35+.65*edge)+own))));
        out[o]=slope(bx,sx[who]);out[o+1]=slope(by,sy[who]);
        out[o+2]=Math.round(255*tone[who]);out[o+3]=Math.round(255*pow(rise,.6));
      }
    }
    const t=new T.DataTexture(out,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;
    t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8;t.needsUpdate=true;
    return sandTile=t;
  }
  // What the gravel looks like until the tile is there: an even grey, never a black hole.
  const plain=new T.DataTexture(new Uint8Array([128,128,128,190]),1,1);plain.needsUpdate=true;
  host.SerraGrains={tile,plain};
})(globalThis);
