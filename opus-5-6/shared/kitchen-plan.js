// K1, metres on the same north-west grid as the drawing and the camera.
globalThis.SerraKitchenPlan={
  island:[14,4.15,5.04,1.54],
  bowl:[15.27,4.132],
  // Dark ash tray, two coffee cups and milk jug. The last number
  // at each setting is the handle angle around the vertical axis.
  service:{
    centre:[14.308,4.086],radius:.254,
    settings:[[14.2167,4.1964,1.163],[14.3791,4.1637,0.584],[14.3552,3.9685,0.625]]
  },
  sink:[12.805,3.972,.882,.51],
  // On the seating rim, with the outlet turned back over the bowl.
  get mixer(){
    const [x,z]=this.sink,base=z+.36,outlet=z+.024;
    return {x,base,outlet,deck:.931,mouth:1.201,bend:1.254,radius:(base-outlet)/2,
      arm:[-.6,.8],reach:.101};
  },
  condiments:{oil:[9.425,4.557],salt:[9.515,4.34]},
  fronts:[9.15,.326,9.842,6.298],
  stools:[[12.609,5.361,.056],[14.076,5.341,.091],[15.551,5.35,.139]]
};
