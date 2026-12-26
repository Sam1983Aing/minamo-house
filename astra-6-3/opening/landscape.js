// Garden plan. Symbol strokes and planting locations are recorded separately. All dimensions in plan metres.
export function landscape(p) {
 const {start,end,rect,path,circle,label,wall,glass,car,bed,consoleUnit,arm,chair,pot,basin,wc,shower,lounge,oak,ink,teal,edge,paper,floor}=p;
 const stone='#77766c',light='#eee9dc',cedar='#b88f67',bark='#59574b',moss='#d2dcbc',grass='#ebefdd';
 const fmt=n=>+n.toFixed(3);
 let seed=1754;
 const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const {ellipse,symbol,use}=p;
 const fill=(d,c)=>path(d,'none',0,c);
 function patch(x,y,w,h,c,rot=0,stroke='none',b=.015,n=19,amp=.1){
  start(fmt(x),fmt(y),rot);let d='';
  for(let j=0;j<n;j++){const a=j/n*Math.PI*2,l=(1-amp*R()); d+=(j?'L':'M')+fmt(w*Math.cos(a)*l)+' '+fmt(h*Math.sin(a)*l)}
  path(d+'Z',stroke,b,c);end()
 }
 function definitions(){
  for(const [id,col,shade,hi,outline] of [
   ['pine','#96aa87','#7f9977','#b1bf9c','#576f57'],
   ['maple','#ce7653','#ae5a41','#e59b72','#974c35'],
   ['green','#b7c697','#9eae83','#cdddac','#728565'],
   ['shrub','#bbc997','#a3b783','#d2dfb0','#718458']]){
   symbol(id);
   const maple=id==='maple', pine=id==='pine';
   ellipse(.06,.1,1,.91,'#61745122');
   for(let j=0;j<9;j++){
    start(0,0,j*40);path('M0 0L.44 .06L.84 -.09M.42 .06L.68 .28',bark,.036);end()
   }
   const n=pine?8:11;
   for(let j=0;j<n;j++){
    const a=j*360/n+7*R(),rr=.54+R()*.19;
    start(0,0,fmt(a));start(fmt(rr),0,fmt(60+R()*65));
    patch(.02,.02,.48,.372,shade,0,outline,.013,maple?45:29,maple?.29:.19);
    patch(-.034,-.04,.45,.34,j%3===0?hi:col,0,outline,.009,maple?43:23,maple?.37:.22);
    path('M-.24 -.01L-.01 .04L.25 -.03M-.01 .04L.09 .18',outline,.01);
    end();end()
   }
   patch(.02,0,.48,.44,col,24,outline,.012,35,.24);
   for(let j=0;j<7;j++){start(0,0,j*51);path('M0 0L.2 .05L.43 -.02M.2 .05L.31 .14',outline,.014);end()}
   circle(0,0,.042,outline,'none');end()
  }
  symbol('grass');for(let i=0;i<13;i++){
   start(0,0,i*27.7,fmt(.57+.5*R()));path('M0 0Q-.27 -.63 .04 -1Q.05 -.51 .143 -.187Z','#687f61',.022,i%2?'#9bb490':'#cccf99');end()
  }end();
  symbol('rock');path('M-.98 .04L-.59 -.54L.29 -.59L.83 -.31L.99 .21L.55 .55L-.45 .62Z','#6f6e65',.04,'#b4b0a2');
  path('M-.98 .04L-.36 .23L.24 .08L.83 -.31L.99 .21L.55 .55L-.45 .62Z','#7f8074',.023,'#969888');
  path('M-.34 .25L-.11 -.14L.48 -.31L.26 .08M-.11 -.14L-.59 -.54','#818072',.028);end();
  symbol('fish');path('M-.15 .02Q-.28 -.08 -.4 -.03L-.32 .034L-.37 .155Q-.28 .138 -.15 .02M.085 -.057L.01 -.16L-.067 -.147L-.021 -.056M.085 .057L.01 .16L-.067 .147L-.021 .056','#698886',.01,'#fdfbef');
  path('M-.245 .04Q.135 -.19 .321 -.05Q.365 .006 .31 .059Q.15 .164 -.245 .04Z','#779694',.009,'#fffefa');ellipse(.212,-.007,.074,.069,'#d25227');ellipse(.045,.045,.079,.056,'#d25227');ellipse(-.088,.016,.052,.041,'#e18b30');circle(.285,-.035,.014,ink,'none');end();
 }
 const trees=(...items)=>items.forEach(([id,x,y,k,a])=>use(id,x,y,a||Math.round(R()*355),k));
 function stones(...items){for(const [x,y,k,a] of items)use('rock',x,y,a||Math.round(R()*120)-60,k)}
 function clump(x,y,r,rot=0){
  start(x,y,rot,r);
  patch(0,0,1.73,.94,moss,0,'none',0,20);
  trees(['shrub',-.88,.01,.64],['green',-.21,-.22,.71],['shrub',.53,.14,.48],['grass',1.06,.02,.48],['grass',.32,-.46,.3],['grass',-.4,.52,.34]);end()
 }
 function march(points,k=.48){for(const [x,y,a=0] of points)patch(x,y,k*(1+.34*R()),k*.744,'#e7e1cf',a,stone,.022,8,.17)}
 function field(){
  seed=478;
  // Lawn boundaries feather into the paper. Leave the long view open below the pool.
  fill('M9.25 26H21V32H41V49.55Q32 51.5 24 48T9.25 45Z','url(#fade)');
  fill('M-.2 32.15H8.98V40.95Q4.2 43.55 -.2 43.05Z','url(#gravel)');
  for(let x of [1.6,3.34,5.09,6.83])for(let i=0;i<6;i++)
   rect(x-.775,32.15+1.46*i,1.55,1.402,'#e9e7dd',.012,'#cbc9bc',.016);
  // A straight walk with a small shift between stone courses, clear of the door.
  fill('M9.2 26H21V30C19.8 32.6 16 31.8 17.3 35C19 38 16.95 41.88 16.6 43H13.4C14.65 38.7 10 38 11.5 34S10 33 9.2 32Z','url(#gravel)');
  rect(13.41,26.18,3.18,1.74,'#e4ddd0',.024,stone,.034);
  for(let i=0;i<14;i++){
   const x=15+.064*Math.sin(i*1.38),w=2.792+.089*Math.cos(i*.87);
   rect(fmt(x-w/2),fmt(27.98+1.036*i),fmt(w),.972,i%2?'#dedbcc':'#eae5d8',.038,'#928e7e',.025);
  }

  label(15.14,29.83,'ARRIVAL',.365,'mono');
  path('M8.54 26.25V28.283H21.46V26.25','#897f6d',.039,'none','.18 .13');
  rect(15+SerraEntryPlan.benchLeft,26.307,SerraEntryPlan.benchWidth,.693,'#cbc4b4',.021,stone,.028);
  rect(20.77,26.26,.176,2.24,bark,.02);
  rect(20.72,28.54,.26,3.08,stone,.009);
  if(!p.projected){
    fill('M9.3 27.8Q10.2 26.93 11.55 27.53T13.1 30.7Q12.74 32.61 9.4 32Z',moss);
    fill('M17.13 30Q17.4 27.98 18.55 27.23Q19.8 26.5 20.97 26.43V32.42Q17.88 32.5 17.13 30Z',moss);
    clump(10.14,30.36,.62,-75);clump(19.4,27.35,.61,-15);
    stones([12.28,29.73,.54,77],[12.64,30.21,.26],[18.04,28.8,.51,10],[17.52,28.65,.29],[12.33,35.44,.43]);
    trees(['green',10.99,28.52,1.345],['pine',19.45,30.33,1.41],['grass',12.39,30.73,.46],['shrub',18,29.78,.6]);
    clump(11.64,34.24,1.1,118);clump(18.49,37.06,.86,54);
    trees(['green',10.9,36.27,1.32],['pine',19.65,39.4,1.73],['grass',18.5,39.79,.67]);
  }
  // Separate seed for the dry garden, pond and private garden. This
  // keeps their original drawing independent of the static fallback.
  seed=305614576;
  for(let [x,y] of [[13.11,28.8],[16.98,33.34],[13.27,37.14],[16.88,40.85]]){rect(x-.087,y-.087,.174,.174,'#5c594e',.022,'none');circle(x,y,.055,'#fee6ae','none')}
  // Trace the edge of the actual pebble bed in two passes. Leave the
  // granite and the maple crowns on top of the rake lines.
  const dry=SerraDryPlan;
  path('M23.5 32H40.94V41Q40.2 44.8 37.4 44.9T30.6 46Q23.5 45 23.5 41Z','#c4c4ab',.029,'url(#gravel)');
  const line=(side,offset=0)=>{
   const pts=[];
   for(let j=0;j<=92;j++){
    const x=23.54+j*17.33/92,[z,r]=dry.bed(x);
    pts.push(fmt(x)+' '+fmt(z+side*(r+offset)));
   }
   return side===1?pts:pts.reverse()
  };
  for(let j=1;j<=6;j++)for(const side of [1,-1])
   path('M'+line(side,j*.244).join('L'),'#c9bfa9',.017);
  path('M'+line(1).concat(line(-1)).join('L')+'Z','#6f6c63',.033,'#84847f');
  for(let j=0;j<185;j++){
   const x=23.55+17.3*R(),[z,r]=dry.bed(x);
   circle(fmt(x),fmt(z+r*1.79*(R()-.5)),.039+R()*.036,j%2?'#b1ada1':'#5e6560','none');
  }
  for(const [x,z,w,d] of dry.banks)patch(x,z,w,d,'#bfcd9d',0,'none',0,26);
  for(const [x,z,w,d] of dry.crossing)rect(x-w/2,z-d/2,w,d,'#e5dfd0',.052,stone,.035);
  march([...dry.walk,...dry.threshold],.382);
  const [bx,bz,bw,bd]=dry.bench;
  rect(bx-bw/2,bz-bd/2,bw,bd,oak,.036,bark,.032);
  path('M'+fmt(bx-bw/2)+' '+bz+'h'+bw,bark,.021);
  stones([38.413,37.15,.443,18],[35.94,40.912,.567,-16],[33.896,36.601,.52,12],[31.75,43.66,.625],[27.61,41.238,.671],[24.744,38.518,.618],[39.478,35.576,.425]);
  for(const [x,z,r,pink] of dry.blooms){
   trees(['shrub',x,z,r]);
   for(let j=0;j<8;j++)circle(x+Math.cos(j*2.4)*r*.58,z+Math.sin(j*2.4)*r*.58,.099,pink>.4?'#da9686':'#fff7de','none');
  }
  for(const [x,z,r] of dry.trees)trees(['green',x,z,r*.684]);
  label(35.329,37.446,'DRY GARDEN',.5,'lbl',0,'#596151');
 }

 function court(){
  rect(21,8,20,24,'url(#tile)',0,'#b9b6ac',.041);
  // The north side stays clear between the two sliders. A low cedar deck faces the water.
  fill('M25.29 13.7C26.86 12.7 27.4 11.3 30.1 11.16C32.8 11 35.4 11.64 35.57 13.97C35.81 16.05 38.68 15.55 38.8 18.77C38.9 22.11 36.22 22.77 32.16 22.09C30.01 21.67 28.66 22.09 26.5 21.92Q24.46 21.62 24.74 19.16Z','#dbe3c5');
  const pond=SerraCourtPlan.path;
  path(pond,'#aba796',.31,'url(#ripples)');path(pond,'#538883',.055);
  path('M26.4 15.68Q28.4 15 29.45 13.82T32.76 13.07M32.78 20.17Q36.34 21.88 36.78 18.83M26.96 20.52Q28.66 20.12 29.05 19.85','#e7eee7',.044);
  clump(27.23,13.28,.85,-39);clump(33.79,12.29,.87,32);clump(37.69,17.66,.863,65);clump(29.01,20.95,.709,-4);
  stones([26.16,14.33,.47],[27,14.41,.56,-21],[27.72,14.12,.346],[30.03,12.21,.41],[32.68,12.11,.59,23],[33.81,12.81,.74,51],[34.83,14.94,.476,98],[34.92,16.06,.55],[36.77,17.04,.52,41],[37.44,18.99,.65,80],[36.98,20.26,.432],[35.17,21.26,.69],[34.14,21.36,.37],[31.41,20.57,.47],[27.14,21.14,.63,-15],[26.53,21.36,.34],[24.41,20.58,.39]);
  trees(['pine',28.641,12.38,1.29],['green',31.77,11.86,.74],['maple',35.61,14.441,2.32],['green',37.62,20.63,1.06],['shrub',32.44,21.21,.68],['shrub',24.49,21.27,.48]);
  for(let [x,y,k] of [[26.06,14.85,.49],[28.76,13.29,.46],[33.4,12.58,.53],[35.58,16.38,.58],[37.4,19.61,.54],[33.69,20.88,.56],[30.34,20.28,.38],[28.08,20.78,.41]])use('grass',x,y,32,k);
  for(let [x,y,a,k] of [[30.86,14.93,16,1],[31.96,15.23,39,1.15],[31.93,14.43,22,.79],[33.6,18.64,162,1.15],[34.21,18.15,-150,.825],[28.45,18.51,-63,.85],[28.15,17.85,-57,1.12]])use('fish',x,y,a,k);
  for(let [x,y] of [[32,15.2],[28.15,17.85],[33.63,18.62]]){
   path('M'+fmt(x-.515)+' '+y+'a.52 .52 0 0 0 .87 .38m.15 -.44a.51 .51 0 0 0 -.46 -.45','#edf6ee',.031)
  }
  rect(22.61,14.5,3.88,5.55,'url(#timber)',.012,bark,.053);
  path('M26.31 14.53V20.03M22.62 14.69H26.49M22.62 19.85H26.49',stone,.04);
  for(const [x,z,w,h] of SerraCourtPlan.crossing)rect(x-w/2,z-h/2,w,h,'#bbb5a6',.041,bark,.032);
  rect(23.16,15.04,.855,4.30,'#d2bea0',.04);
  rect(24.015,15.04,1.868,.877,'#d2bea0',.04);
  for(let i=0;i<4;i++)rect(23.286,15.1+i*1.052,.69,1.023,'#f1ede4',.071,edge,.023);
  for(let i=0;i<2;i++)rect(24.044+i*.907,15.17,.881,.706,'#f1ede4',.071,edge,.023);
  rect(23.204,15.044,.81,.054,bark,.008);
  const {x:tx,z:tz,width:tw,length:tl}=SerraCourtPlan.tea;
  rect(tx-tw/2,tz-tl/2,tw,tl,'url(#timber)',.028,bark,.023);
  rect(tx-.281,tz-.222,.562,.444,bark,.012);
  circle(tx-.067,tz-.046,.115,oak);
  for(const off of [-.065,.097])circle(tx+.146,tz+off,.056,floor);
  label(30.91,17.01,'KOI POND',.593,'lbl',0,'#345959');
  label(26.83,10.08,'PATIO',.597);
  // Retain the original 13.6 x 4.8 m swim envelope. Stone edging, a seated east end and a lower set of steps.
  rect(23.82,25.22,14.36,5.56,'#d1cbbd',.086,edge,.033);
  for(let i=1;i<14;i++)path('M'+fmt(23.82+i*14.36/14)+' 25.25v5.5','#a9a59c',.024);
  rect(24.2,25.6,13.6,4.8,'url(#lake)',.026,'#3e6561',.081);
  rect(24.41,25.82,13.18,4.36,'none',.021,'#deece6',.038);
  for(let i=0;i<4;i++)path('M'+fmt(24.56+i*.36)+' 25.62v4.76','#719894',.034);
  path('M37.65 26.15H35.82V29.85H37.65M36.31 26.15V29.85','#5f8480',.054);
  for(let i=0;i<11;i++)path('M'+fmt(25.94+R()*8.3)+' '+fmt(25.95+R()*3.95)+'h'+fmt(.59+R()*.8),'#e2eee5',.026);
  label(30.77,27.95,'STONE POOL',.658,'lbl',0,'#395b5b');
  rect(26.41,22.65,7.44,2.57,'url(#timber)',.011,edge,.037);
  for(let x of [28.08,32.16])lounge(x,23.91,90);
  circle(30.12,23.93,.299,oak);
  clump(38.73,28.32,.96,83);clump(23.47,26.54,.515,78);
  trees(['pine',39.16,25.77,.92],['grass',37.91,26.94,.56],['shrub',38.02,28.21,.59],['green',39.09,30.21,.88]);
  stones([37.69,26.15,.73,16],[38.16,26.88,.47,77],[37.87,29.27,.476],[38.19,29.98,.73,-45],[38.79,29.25,.44],[23.8,25.16,.41],[23.19,25.63,.429,100]);
  // Fixed window replacing the former side entrance. Keep this edge available for planting.
  clump(40.15,12.06,.58,84);stones([40.13,10.85,.361,-54]);trees(['green',39.731,13.085,1.03],['green',38.354,27.84,1.326],['grass',40.12,13.04,.408]);
 }
 function garden(){
  rect(41,41,21,8.8,'url(#gravel)',0,stone,.041);
  // Keep the dimension string clear. The two ends of the returning walk
  // continue off the sheet into the site, beyond the architectural section.
  fill('M41.19 49.71H61.71V50.06Q56.16 49.81 51.02 50.25Q46.44 50.06 41.19 49.71Z','#e4e6d2');
  march([[60.23,49.79,-32],[50.08,49.79,29]],.319);
  rect(41.22,41,17.59,1.96,'#eee8db',.016);
  for(let i=0;i<15;i++)path('M'+(41.41+i*1.16)+' 41.02v1.93',edge,.015);
  const [sx,sz,sw,sd]=SerraSpringPlan.shade;
  rect(sx-sw/2,sz-sd/2,sw,sd,'url(#timber)',.02,edge,.024);
  fill('M41.17 43.26Q45.74 42.85 46.83 44.46T49.99 46.46Q52.74 46.83 54.04 49.62H41.17Z','#dae2c5');
  fill('M59 41H61.75V49.61H58.81Q60.24 48.39 59.9 46.45Q59.27 45.58 60.26 44.02Z',moss);
  rect(52.36,45.42,7.78,3.74,'#bbb9aa',.078,stone,.055);
  rect(52.74,45.78,7.02,3.08,'url(#lake)',.065,'#577873',.061);
  for(let i=0;i<3;i++)path('M'+fmt(55.582-i*.28)+' 45.82v'+fmt(.35+i*.3)+'h'+fmt(1.522+i*.56)+'v-'+fmt(.35+i*.3),'#728e85',.027);
  path('M53.16 45.85V48.43H59.42V45.84','#627d79',.048);
  label(56.2,47.72,'SOAKING BATH',.45,'lbl',0,'#31595b');
  fill('M49.4 45.3Q51.31 44 52.73 45.78V49.15H48.79Z','#d1dabb');
  march([[57.5,42.5,0],[58.042,43.11,12],[58.84,43.452,16],[59.625,43.883,8],[60.354,44.472,23]],.387);
  march([[60.55,45.37,12],[60.58,46.22,-6],[60.61,47.1,6],[60.602,48.01,3],[60.546,48.891,12]],.424);
  stones([52.311,46.96,.621],[52.134,47.715,.576],[51.458,46.321,.683],[51.496,48.59,.56]);
  trees(['green',...SerraSpringPlan.maple,1.915],['grass',51.85,47.09,.463],['grass',52.24,48.44,.492],['grass',...SerraSpringPlan.pot,.449]);
  clump(42.67,44.53,.93,14);clump(46.43,47.41,1.05,27);clump(60.72,42.56,.98,75);clump(60.8,48,.79,105);
  stones([43.8,45.34,.68,-21],[44.83,45.64,.41,21],[45.64,47.17,.66],[48.96,46.28,.56],[59.59,45.87,.668],[59.23,45.47,.349],[61.55,46.45,.514],[59.77,48.42,.527],[53.11,48.53,.433]);
  trees(['pine',43.45,46.34,1.73],['shrub',46.64,46.048,.641],['shrub',48.47,47.33,.66],['grass',48.87,45.69,.511],['pine',61.387,43.18,1.06],['grass',59.34,45.29,.45],['shrub',60.03,47.49,.585]);
  rect(41.19,44.14,.132,2.32,'url(#cedar)',.01,bark,.028);
  rect(41.19,48.27,.132,1.28,'url(#cedar)',.01,bark,.028);
  label(50.64,43.584,'PRIVATE GARDEN',.46);
 }

 function wing(){
  for(const x of [2.655,6.30])car(x,25.62);
  consoleUnit(.49,24.28,6.55,.51,7);consoleUnit(.33,26.34,.52,3.57,4);
  // The former plan placed the bed at the entry. Keep the 2.35 × 3.88 m
  // en suite beside the entrance and move its opening around the corner.
  const {wash:[a,b,c,d],slot:[l,r]}=SerraRidgePlan;
  rect(a,b,c-a,d-b,'url(#bath)',0,'none');
  wall(a,b,c,b,.149,true);wall(a,b,a,d,.149,true);
  wall(a,d,l,d,.149,true);wall(r,d,c,d,.149,true);
  path('M'+l+' '+d+'H'+r,teal,.024,'none','.045 .042');
  path('M'+r+' '+(d+.084)+'h.94m-1.75 .012h.711l-.137 -.073m.137 .073l-.137 .073',teal,.031);
  shower(a+.086,b+.082,2.162,.952);
  path('M35.62 2.831H36.86','#6b8884',.068);
  wc(37.797,3.633,90);basin(37.278,5.314,.938,.503,180);
  label(36.32,4.07,'BATH',.328,'lbl',0,teal);
  // The office furniture is shared with the raised model.

 }
 function garage(){
  for(const a of [1.07,4.715]){
   rect(a,31.931,3.17,.14,'url(#cedar)',.012,bark,.028);
   path('M'+a+' 31.88v-.37h3.17v.37','#878377',.023,'none','.11 .076')
  }
  for(const [x,X] of [[0,1.07],[4.24,4.715],[7.885,9]])wall(x,32,X,32,.4,true);
 }
 return {definitions,field,court,garden,wing,garage}
}
