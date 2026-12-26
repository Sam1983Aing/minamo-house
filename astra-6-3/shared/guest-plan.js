// Silver reed and Indigo dusk. x east, z south, metres on A.04.
(function(host){
  const glass=[17.57,23.885],axis=5.19;
  const dresser={wall:8.845,z:(20.2+23.845)/2,width:2.70,depth:.49,top:.919,columns:3,rows:4};
  // The deck butts against the face of the backboard. Everything below
  // uses the same centre and size in plan, in the scan and in the solid room.
  const board=[axis,23.788,3.26,.105],face=board[1]-board[3]/2;
  const frame=[axis,(21.51+face)/2,1.91,face-21.51];
  const shelf={offset:1.305,width:.49,front:23.2035,back:face};
  const mattress=[axis,22.58,1.72,2.01];
  // B4, the second bedroom. Measure the leaf inside the C5 linings.
  // Keep the pressed metal stop behind the 3 mm vertical shadow joint.
  const indigo={
    bathDoor:{x:4.633,z:15.24,width:.889,depth:.044,bottom:.023,top:2.451},
    deck:[7.52,12.29,2.52,4.32],
    board:[8.809,12.29,.058,5.794],
    moon:[6.752,15.809],
    vase:[5.928,8.278],
    // West bay. Store full sizes in plan metres. The low plinth sits
    // on the floor, while both round bases stand on the carpet.
    divan:[2.61,13.91,3.348,.894],
    reading:[1.66,9.95,.451,.832],
    tea:[1.74,10.876,.296],
    rug:[2.526,11.477,3.78,4.132],rugTop:.031,
    // Track, outer returns, gathered widths at the head, pleats.
    drapes:{track:.389,north:8.178,south:14.358,pleats:[21,7],pitch:.167},
    lantern:[.847,9.09,.196],shade:{foot:.152,half:.653,count:18},
  };
  host.SerraGuestPlan={
    indigo,
    // Linear paint reflectance shared by the room and the hall surround.
    charcoal:'vec3(.092,.073,.059)',
    // Rise and forward offset per metre of travel from the west glazing.
    sun:{rise:.415,forward:.301,frameX:.103,wallZ:23.845},
    light:{y:1.747,z:23.745,width:.096,depth:.084,half:.174},
    entryDoor:{hinge:8.856,edge:7.714,z:19.035,head:2.958},
    // Door wall. The walnut lining, wall cut and light use the same bounds.
    alcove:{z:17.872,half:.445,bottom:.836,top:2.582,front:8.838,back:9.048,lip:.025,
      vaseX:8.943,vaseOffset:-.11},
    glass,axis,dresser,mirror:{x:8.794,z:dresser.z,width:2.16,bottom:1.116,top:2.496,radius:.042,rim:.017},
    // Centres on the dresser, measured from the front edge and its midpoint.
    tray:{x:.244,z:-.866,rx:.147,rz:.246},dish:{x:.233,z:.878,r:.184},
    board,frame,mattress,shelf,rugTop:.036,
    // Half widths and heights, in metres, also used by the woven edging.
    pillowCases:[[.394,.243],[.367,.181],[.412,.12]],
    bedRug:[axis,22.0475,3.51,3.345],art:[axis,1.978,2.06,1.56],
    teaRug:[1.779,20.81,2.398,4.28],chairX:1.925,teaZ:20.81,tableX:1.774,
    desk:[2.64,17.622,1.75,.615],chair:[3.38,18.54]
  };
})(globalThis);
