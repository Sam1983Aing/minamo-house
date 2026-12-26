// W1. The two side runs return onto a matched set of display bays.
// Plan x,z in metres. A bay's u-axis runs along its shelves.
globalThis.SerraWinePlan=(()=>{
  const east=28.82,face=28.36,lo=.664,hi=8-lo,bay=1.18;
  const table=[26.85,4,1.65,1.081],top=.998;
  const glasses=[[26.62,3.955],[26.69,4.146]];
  const walls=[
    [east,4,0,hi-lo,0],
    [(25.205+28.82)/2,.203,Math.PI/2,3.615,1],
    [(25.205+28.82)/2,7.797,-Math.PI/2,3.615,-1]
  ];
  return {east,face,lo,hi,bay,walls,table,top,glasses,
    lamp:[26.849,4,1.981,1.044],shelves:[.925,1.368,1.811,2.254],soffit:2.698};
})();
