// D2 · Ash and bronze. Drawing, relief, walk and lighting in plan metres.
globalThis.SerraDiningPlan=(()=>{
  const table=[20.98,4.05,5.10,1.28], [x,z]=table;
  const seats=[];
  for(const s of [-1,1])for(let i=0;i<4;i++){
    const r=s<0?Math.PI:0;
    const jitter=[-.038,.015,-.025,.04][i]*s;
    seats.push([x+1.103*(i-1.5),z+s*(.879+.009*Math.cos(2*i+s)),r+jitter]);
  }
  const floor=.009,top=.776,thickness=.054;
  const drum={radius:.312,halfFlat:.131,offset:1.40,shoe:.028};
  // Shell centre line. The short arms end before the edge of the slab.
  const chair={rx:.269,rz:.241,arm:.099,pad:.477,base:.404,back:.862,wall:.036};
  // Dowel axis at height y. Feed the same foot location to the tile contact.
  function legAxis(u,v,y){return [u*(.217-.146*y),v*(.211-.223*y)+.015]}
  function bow(t){
    const a=Math.abs(t),r=Math.min(Math.PI/2,a),sn=Math.sin(r),cs=Math.cos(r);
    const q=Math.pow(Math.pow(sn,2.65)+Math.pow(cs,2.65),-1/2.65);
    const x=Math.sign(t)*sn*q,z=cs*q,reach=Math.max(0,a-Math.PI/2);
    return [x*chair.rx,z*chair.rz-reach,x,z];
  }
  function crest(t){
    const [,,u,v]=bow(t),wing=Math.max(0,Math.abs(t)-Math.PI*.5)/chair.arm;
    return chair.back-.057*u*u-.086*(1-v)-.031*wing-.028*wing*wing;
  }
  const scale=.63;
  const bowl={x,z,scale,radius:.317*scale,height:.192*scale,foot:.132*scale};
  // Three short plum cuttings, in metres above the finished tabletop.
  const bud=[.013,.129,-.009];
  const stems=[
    [[[0,.064,0],bud,[.085,.167,-.017],[.149,.184,.008],[.217,.213,.038]],.006,2],
    [[bud,[-.038,.172,-.026],[-.054,.227,-.035],[-.097,.251,-.019]],.004,1],
    [[bud,[-.065,.135,.03],[-.131,.152,.04]],.004,1]
  ];
  const pendant={span:3.868,depth:.074,height:.074,spacing:2.64,ceiling:3.571};
  return {table,chair,bow,crest,legAxis,floor,top,thickness,drum,drums:[x-drum.offset,x+drum.offset],seats,
    votives:{offset:.57,radius:.071,height:.092},bowl,stems,pendant,lamp:[x,z,2.184,pendant.span]};
})();
