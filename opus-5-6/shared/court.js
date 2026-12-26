// One boundary serves the paper, the stone cutout, the water and the banks.
// X is east, Z south, in metres from the north-west corner of the plan.
(function(host){
  const west=[25.36,15.28];
  const bends=[
    [27.34,15.57,28.02,14.23,29.33,13.31],
    [31.41,11.52,34.55,12.48,34.32,14.81],
    [34.27,15.6,33.75,16.35,35.59,16.81],
    [37.93,17.39,37.85,19.98,35.66,20.76],
    [33.65,21.52,32.34,20.06,30.51,20.17],
    [28.61,20.19,27.27,21.84,25.74,21.49],
    [24.26,21.13,24.39,18.64,...west]
  ];
  const crossing=[[25.45,20.31,1.6,.46,.117],[25.56,20.85,1.63,.475,.097],[25.69,21.39,1.66,.474,.079]];
  const shore=[];
  let [x,z]=west;
  for(const [a,b,c,d,X,Z] of bends){
    for(let j=0;j<16;j++){
      const u=j/16,v=1-u;
      shore.push([v**3*x+3*v*v*u*a+3*u*u*v*c+u**3*X,v**3*z+3*v*v*u*b+3*u*u*v*d+u**3*Z]);
    }
    x=X;z=Z;
  }
  const tea={x:25.185,z:17.44,width:1.03,length:1.52,top:.457,legX:.392,legZ:.635};
  host.SerraCourtPlan={tea,crossing,shore,path:'M'+west.join(' ')+bends.map(s=>'C'+s.join(' ')).join('')+'Z'};
})(globalThis);
