// M3. One set of footprints for the paper, the relief and the walk.
// Plan coordinates are centre east, centre south, width, depth, in metres.
(function(host){
  const x=47.215;
  const writingAxis=(34.387+.061/2+40.879)/2; // Outside of the door trim to the room corner.
  host.SerraSuitePlan={
    x,wall:32.242,header:[x,32.342,6.984,.186],
    platform:[x,33.904,3.765,2.932],mattress:[x,33.802,2.998,2.712],
    rug:[x,34.557,5.965,3.866],chaise:[46.125,39.968,3.458,1.008],
    cabinets:[-1,1].map(s=>[x+s*2.687,32.773,1.573,.666]),
    writingAxis,console:[50.533,writingAxis,.57,2.922],lamps:[x-2.3,x+2.3],
    painting:[x,2.321,1.049,1.644],chair:[49.92,writingAxis,.56,.57],
    chaiseRug:[46.125,39.852,4.53,1.682],height:.232
  };
})(globalThis);
