// Metres from the centre of the sill, except for west/east in plan coordinates.
// The drawing, two renderers and inside plaster all use the same rough opening.
(function(host){
  const hinge=2.75, jamb=hinge+.032, edge=jamb+.166, rough=hinge+.072;
  const benchLeft=edge+.177, benchRight=5.05;
  // Plan, raised drawing and walk all use the finished faces, in metres.
  const face=19, powder=face+.105, niche=18.045, end=20.385, roll=19.895;
  const westWall=10.7, eastWall=30-westWall, eastJamb=17.972, westJamb=30-eastJamb;
  const plinthX=18.44, plinthZ=17.656;
  const foyer={face,powder,niche,end,roll,westWall,eastWall,westJamb,eastJamb,lintel:3.59,plinthX,plinthZ,
    // West edge, north edge, width, depth and top of each plan symbol.
    footprints:{
      returnWall:[eastWall,17.26,20.83-eastWall,niche-17.26,3.455],
      coats:[face+.675,niche,20.83-face-.675,end-niche,3.455],
      seat:[face,niche,.675,end-niche,.556],
      bolster:[face+.036,roll-.325,.22,.65,.769],
      plinth:[plinthX-.2835,plinthZ-.247,.567,.494,.104],
      carving:[plinthX-.126,plinthZ-.114,.252,.228,1.674],
      cupboard:[9.15,17.26,1.465,1.722,3.455],
      basalt:[10.615,17.26,westWall-10.615,2.121,3.455],
      gravel:[westWall,17.26,11.67-westWall,2.506,.044],
      paint:[9.127,20.2,.055,4.3,3.455]
    }
  };
  host.SerraEntryPlan={foyer,
    hinge,jamb,edge,head:4.125,west:15-rough,east:15+rough,
    benchLeft,benchWidth:benchRight-benchLeft,benchMid:(benchLeft+benchRight)*.5
  };
})(globalThis);
