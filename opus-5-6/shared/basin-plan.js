// C5. Plan metres (east, south). The 940 mm doors are on the east wall.
// Stocks, the ink drawing and the cutaway use the same fixture centres.
globalThis.SerraBasinPlan={
  // Equal 574 mm returns keep the finished vanity clear of the
  // sightline to the shower. The clear sides are 10 mm inside the core.
  passage:{x:2.055,thickness:.137,start:15.18,end:16.821,head:2.46,lining:.01,stack:.115},
  slab:[3.31,14.896,1.98,.556],rim:.848,
  bowls:[2.818,3.804],bowl:[.656,.341,14.939],
  mirror:[3.31,14.691,1.538,1.658,.574,.223],
  shower:[1.09,15.15,1.7,1.02],towels:[3.208,17.305,.676,.188],
  screen:{left:.222,right:1.05,z:15.669,depth:.01,base:.019,top:2.529},
  channel:{z:14.79,length:1.322,width:.019},
  // Projection from the face of the wall tile. The cistern is concealed.
  wc:[.214,16.697],pan:{width:.378,depth:.554,base:.159,rim:.414,lid:.453}
};
