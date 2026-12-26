// Traverse the house by scroll distance, measured in hundredths of the viewport.
// The lens and the vertical field at the focus plane are independent. Varying
// the former changes perspective, varying the latter controls apparent scale.
(function (host) {
  const knots = [
    // vh, centre east, south, aim height, vertical span, vertical FOV, pitch, section
    [  0, 29.18,24.03,0, 59.10, 2.1,90,    .016],
    [ 22, 28.29,23.04,0, 56.68, 3.4,89.1,  .27],
    [ 47, 26.66,21.51,0, 52.39, 8.5,84.7,  .93],
    [ 72, 24.54,19.77,0, 46.60,16.3,76.5, 1.69],
    [ 98, 21.49,18.71,0, 38.92,25.8,64.5, 2.43],
    [117, 18.42,18.53,.1,31.42,33.2,55.4, 3.04],
    [137, 15.97,20.77,.8,21.22,39.8,42.1, 3.48],
    [156, 15.28,23.99,1.86,15.12,43,25.3, 3.53],
    [174, 15.13,25.15,2.06,12.17,44,15.7,3.84],
    [193, 15.04,25.72,1.61,11.65,44.5,9.8,4.72],
    [218, 15,25.96,.93,11.34,46,5.65,5.24],
    [245.6,15,26,.635,25.6*Math.tan(23.5*Math.PI/180),47,4.5,5.25]
  ];
  // Redistribute equal scroll travel using the measured image change.
  // The rise, tilt and zoom coincide over the living room. Spend more
  // distance there, while carrying the drawing cues with the new timing.
  const landing=238;
  const marks=[0,17,36,57,81,103,131,154,172,189,215,landing];
  knots.forEach((k,i)=>{k.push(k[0]);k[0]=marks[i]});
  const sat = x=>Math.min(1,Math.max(0,x));
  const ease=(x,a,b)=>{const k=sat((x-a)/(b-a));return k*k*(3-2*k)};
  // Weighted harmonic slopes keep the track C1 at every stop and prevent
  // overshooting the entrance or tilting backwards past the zenith.
  const tangents=(knots,first)=>knots.map((k,i)=>k.map((y,j)=>{
    const l=knots[i-1],r=knots[i+1];
    if(!l)return first?.[j]??0;
    if(!r)return 0;
    const u=k[0]-l[0],v=r[0]-k[0],a=(y-l[j])/u,b=(r[j]-y)/v;
    return a*b<=0?0:3*(u+v)/((u+2*v)/a+(v+2*u)/b)
  }));
  const log=Math.log, DEG=Math.PI/180;
  const slopes=tangents(knots,{1:-.036,2:-.032,4:-.11,8:22/17});
  function interpolate(knots,slopes,s){
    let i=0;
    while(i<knots.length-2 && s>knots[i+1][0])i++;
    const a=knots[i],b=knots[i+1],d=b[0]-a[0],t=sat((s-a[0])/d),w=t*t*(3-2*t);
    return j=>a[j]+(b[j]-a[j])*w+t*(1-t)*d*((1-t)*slopes[i][j]-t*slopes[i+1][j]);
  }
  function sample(s,aspect,out){
    const at=interpolate(knots,slopes,s);
    const fit=Math.pow(Math.max(1,1.5/aspect),.6);
    // Fit the entire sheet, including the extension lines. Blend into the
    // house's normal field-of-view correction as the eye comes down.
    const k=1-ease(at(8),8,155), wide=Math.max(1,71.1/(59.1*aspect));
    out.tx=at(1)-30;out.tz=at(2)-24;out.ty=at(3);
    out.lfr=log(at(4)*Math.pow(wide/fit,k));
    out.lf=log(at(5));out.pitch=at(6);out.yaw=out.roll=0;
    out.cut=at(7);out.draft=at(8);
    frameDoor(out,aspect,ease(out.draft,152,236));
    return out
  }
  // Raise the eye from the last garden view. Focus on the front wall
  // before drifting east over the pond. Keep the full site in frame
  // while the roof section, pigment and perspective settle separately.
  const distance=21.35, yaw=1.77, pitch=4.56;
  const arm=distance*Math.cos(pitch*DEG);
  const lift=[
    // vh, east, south, height, span, fov, pitch, cut, print stage, yaw
    [0,10.35-arm*Math.sin(yaw*DEG),51-arm*Math.cos(yaw*DEG),
      3.41-distance*Math.sin(pitch*DEG),2*distance*Math.tan(23*DEG),46,pitch,5.25,168,yaw],
    [ 32,11.35,29,  1.55,22.2,45,13,  5.25,162,1.56],
    [ 61,15.55,26.6,1.10,31.5,41,26,  3.82,143,1.13],
    [ 92,22.72,24.5, .58,44.8,34,41,  3.55,126, .62],
    [125,29.40,23.8, .16,54.5,26,54,  3.44,116, .15],
    [151,30.25,24.1,   0,56.7,21,60,  3.29,106,   0],
    [187,29.98,24.2,   0,57.8,16,73,  2.25, 78,   0],
    [226,29.38,24.1,   0,58.8, 7,86.5, .63, 33,   0],
    [260,...knots[0].slice(1),0]
  ];
  const slopesUp=tangents(lift);
  function depart(u,aspect,out){
    if(u>=lift.at(-1)[0])return sample(0,aspect,out);
    const at=interpolate(lift,slopesUp,u);
    const fit=Math.pow(Math.max(1,1.5/aspect),.6);
    // The nearest corner of the garden projects beyond the flat sheet
    // during the tilt. Allow for it on phones and square displays.
    const margin=8.4*ease(u,49,130)*(1-ease(u,150,251));
    const wide=Math.max(1,(71.1+margin)/(59.1*aspect));
    // The original mobile forecourt moves the eye back and widens the
    // lens. Match both, then ease into the exact width of the printed page.
    const extra=sat((1.48-aspect)/1.03)*(1-ease(u,0,110));
    const fov=at(5)+12*extra;
    const span=at(4)*Math.tan(fov*DEG*.5)/Math.tan(at(5)*DEG*.5);
    out.tx=at(1)-30;out.tz=at(2)+5.82*extra-24;out.ty=at(3)+.744*extra;
    out.lfr=log(span*Math.pow(wide/fit,ease(u,12,130)));
    out.lf=log(fov);out.pitch=at(6);out.yaw=at(9);out.roll=0;
    out.cut=at(7);out.draft=at(8);
    return out
  }
  function project(camera,c,cutaway=false){
    const fit=Math.pow(Math.max(1,1.5/camera.aspect),.6);
    const tan=Math.tan(Math.exp(c.lf)*DEG*.5), dist=Math.exp(c.lfr)/(2*tan);
    const dx=Math.sin(c.yaw*DEG), dz=Math.cos(c.yaw*DEG), arm=Math.cos(c.pitch*DEG)*dist;
    camera.position.set(c.tx+dx*arm,c.ty+Math.sin(c.pitch*DEG)*dist,c.tz+dz*arm);
    // Euler orientation is nonsingular even at an exactly vertical view.
    camera.rotation.set(-c.pitch*DEG,c.yaw*DEG,0,'YXZ');
    camera.fov=2*Math.atan(tan*fit)/DEG;
    // In the aerial cutaway keep precision on the millimetre-high
    // marks under the furniture. Leave the walk's clipping range alone.
    const clearance=cutaway?(camera.position.y-8)*.5:0;
    camera.near=Math.max(.05,dist-90,clearance);camera.far=dist+360;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    return dist;
  }
  // A phone does not need the headroom used to show the whole drawing
  // once the camera has levelled. Adjust the frame and lens together.
  function frameDoor(out,aspect,weight){
    const zoom=1-.168*(1-ease(aspect,.4,1.223))*weight;
    if(zoom===1)return;
    out.lfr+=log(zoom);
    out.lf=log(2*Math.atan(zoom*Math.tan(Math.exp(out.lf)*DEG*.5))/DEG);
  }
  // Move the eye along a straight rail. Interpolating the camera target
  // alone produces a dive towards the path as the field of view widens.
  function enter(s,aspect,out,stop){
    if(s<=245.6)return sample(s,aspect,out);
    const k=ease(s,245.6,stop), f=ease(s,276,stop);
    const pitch=4.5-7.9*ease(s,253,317),fov=47+12*f,dist=12.8-3*k;
    const z0=2+12.8*Math.cos(4.5*DEG),z1=-9.32+9.8*Math.cos(-3.4*DEG);
    const y0=.635+12.8*Math.sin(4.5*DEG),y1=2.14+9.8*Math.sin(-3.4*DEG);
    out.tx=-15;
    out.ty=y0+(y1-y0)*f-dist*Math.sin(pitch*DEG);
    out.tz=z0+(z1-z0)*k-dist*Math.cos(pitch*DEG);
    out.lfr=log(2*dist*Math.tan(fov*DEG/2));out.lf=log(fov);
    out.pitch=pitch;out.yaw=out.roll=0;
    frameDoor(out,aspect,1-ease(s,277,338));
    return out;
  }
  host.SerraLens={sample,depart,project,enter,frameDoor,ease,knots,landing};
})(globalThis);
