// Furniture A.04. All coordinates in metres on the original house grid.
// Each solid item registers an oriented rectangle for swept-door and path tests.
import '../shared/media-plan.js';
import '../shared/guest-plan.js';
import '../shared/kitchen-plan.js';
import '../shared/dining-plan.js';
import '../shared/wine-plan.js';
import '../shared/suite-plan.js';
import '../shared/office-plan.js';
import '../shared/gallery-plan.js';
import '../shared/dressing-plan.js';
import '../shared/onsen-plan.js';
import '../shared/spring-plan.js';
import '../shared/ridge-plan.js';
export const works=SerraGalleryPlan.works;
export function furnish({start,end,rect,circle,path,label,pot}){
 const obstacles=[];
 const zone=(name,x,y,w,h,turn=0)=>obstacles.push({name,x,y,w,h,turn});
 const piece=(name,x,y,w,h,a=0)=>{zone(name,x,y,w,h,a); start(x,y,a)};
 const black='#303332',ink='#333c40',umber='#66594c',cedar='#ba865b',ash='#e0c19b',maple='#e7cfaa',white='#fcf9f0',chalk='#e5dfd2',line='#6c6458',moss='#839075',indigo='#44596b',clay='#b75939',linen='#d6c6ae';
 const wood='url(#oakwash)',rush='url(#rush)',weave='url(#fabric)',stone='url(#stonewash)';
 const box=(x,y,w,h,c,r=.032,s=line,t=.022)=>rect(x,y,w,h,c,r,s,t);
 const stroke=(d,s=line,w=.02,c='none')=>path(d,s,w,c);
 const disc=(x,y,r,c,s=line,w=.017)=>circle(x,y,r,c,s,w);
 const pad=(x,y,w,h,c=weave,r=.073)=>{box(x,y,w,h,c,r);box(x+.043,y+.043,w-.086,h-.086,'none',r*.6,'#86796399',.011)};
 function cushion(x,y,a,c,k=.43){
  start(x,y,a,k);stroke('M-.5 -.5Q-.06 -.38 .49 -.49Q.39 -.05 .49 .48Q0 .42 -.51 .5Q-.39 0 -.5 -.5Z',line,.034,c);
  stroke('M-.4 -.39l.11 .18M.38 .4l-.19 -.134M-.4 .4l.11 -.13','#6c64586b',.028);end()
 }
 function seat(name,x,y,a,c=weave,k=1){
  piece(name,x,y,.896*k,.968*k,a);start(0,0,0,k);
  box(-.411,-.406,.822,.785,black,.251);
  pad(-.345,-.28,.69,.718,c,.176);
  stroke('M-.404 .204Q-.554 -.481 -.03 -.45Q.524 -.486 .404 .204',black,.095);
  stroke('M-.404 .204Q-.554 -.481 -.03 -.45Q.524 -.486 .404 .204',ash,.051);
  box(-.312,-.395,.624,.249,c,.1);end();end()
 }
 function counterSeat(x,y,yaw){
  piece('Island stool',x,y,.602,.6,180-180*yaw/Math.PI);
  box(-.294,-.24,.588,.534,'#b69974',.193,ink,.024);
  box(-.236,-.176,.472,.421,'#eddfcb',.143,'#866c51',.016);
  stroke('M-.269 .023C-.314 -.256 -.16 -.265 0 -.265S.314 -.256 .269 .023',umber,.063);
  stroke('M-.269 .023C-.314 -.256 -.16 -.265 0 -.265S.314 -.256 .269 .023','#ddc4a6',.038);
  end()
 }
 function book(x,y,a=0,c=white,k=1){
  start(x,y,a,k);box(-.159,-.107,.318,.214,c,.006,line,.012);stroke('M-.128 -.107v.214M.03 -.046h.072M.03 -.02h.043',line,.012);end()
 }
 function kettle(x,y,k=1){
  start(x,y,0,k);stroke('M-.06 -.05L-.176 -.12L-.07 .045',ink,.012,black);
  disc(0,0,.106,black);disc(0,0,.07,umber);disc(0,0,.028,black);
  stroke('M-.045 -.1Q.058 -.013 .044 .097',maple,.018);
  for(const z of [-.071,.071]){disc(.179,z,.055,white);disc(.179,z,.036,'#90a078','none')}end()
 }
 function branch(x,y,k=1){
  start(x,y,0,k);disc(0,0,.094,black);stroke('M0 0Q.21 -.042 .36 -.267M.108 -.036L.306 .052M.2 -.103L.152 -.22',umber,.018);
  for(const [u,v,a] of [[.149,-.219,135],[.15,-.183,64],[.3,.05,40],[.247,.026,-17],[.347,-.25,-26],[.291,-.18,12],[.29,-.184,-91]]){
   start(u,v,a);stroke('M0 0Q.048 -.064 .128 -.018Q.092 .039 0 0Z','#68725c',.008,moss);end()
  }end()
 }
 function chest(name,x,y,w,h,n,c=wood){
  zone(name,x+w/2,y+h/2,w,h);box(x,y,w,h,c,.014);
  for(let j=1;j<n;j++)stroke(w>h?'M'+(x+w*j/n)+' '+y+'v'+h:'M'+x+' '+(y+h*j/n)+'h'+w)
 }
 function roundTable(name,x,y,r,c){
  zone(name,x,y,2*r,2*r);disc(x,y,r,c);disc(x,y,r-.042,'none',c===black?ash:line,.013)
 }
 // B4, seen from the garden. Both mattresses share one cypress drawer base.
 function twins(){
  const {deck,board}=SerraGuestPlan.indigo;
  const [cx,cz,w,d]=deck;
  const {divan,tea,reading,rug}=SerraGuestPlan.indigo;
  const [rx,rz,rw,rd]=rug;
  box(rx-rw/2,rz-rd/2,rw,rd,weave,.021,'#998877',.017);
  box(rx-rw/2+.083,rz-rd/2+.083,rw-.166,rd-.166,'none',.014,'#b8aa93',.021);
  piece('Guest 2 daybed',...divan);
  box(-1.674,-.447,3.348,.894,umber,.054);
  pad(-1.662,-.435,3.324,.87,linen,.061);
  box(-1.496,.132,2.848,.28,indigo,.12,ink,.018);
  stroke('M.054 .094L.815 .105L.776 -.594L.032 -.601Z',ink,.015,'#657585');
  for(const k of [.03,.055])stroke('M.072 '+(.087-k)+'H.79',chalk,.009);
  for(let j=0;j<16;j++)stroke('M'+(.042+j*.048)+' -.6l-.004 -.054',umber,.013);
  end();
  const [tx,tz,r]=tea;
  roundTable('Guest 2 tea table',tx,tz,r,umber);
  disc(tx-.074,tz,.105,black);disc(tx-.074,tz,.063,umber);
  stroke('M'+(tx-.075)+' '+(tz-.055)+'l.16 .011l-.104 .063Z',black,.016,ink);
  stroke('M'+(tx-.074)+' '+(tz-.107)+'q-.018 .087 0 .214',maple,.017);
  for(const s of [-1,1]){
   disc(tx+.098,tz+s*.118,.051,white);disc(tx+.098,tz+s*.118,.03,'#aa794e','none');
  }
  const [ax,az,ar,angle]=reading;
  zone('Guest 2 reading chair',ax,az,ar*2,ar*2);
  start(ax,az,-angle*180/Math.PI);
  disc(0,0,.351,linen);disc(0,0,.318,weave,ash,.017);
  stroke('M-.389 .114A.405 .405 0 1 1 .389 .114',umber,.123);
  stroke('M-.389 .114A.405 .405 0 1 1 .389 .114',chalk,.089);
  end();
  const {lantern:[lx,lz,lr],drapes}=SerraGuestPlan.indigo;
  zone('Guest 2 floor light',lx,lz,2*lr,2*lr);
  disc(lx,lz,lr,white);disc(lx,lz,.091,umber);
  stroke('M'+(lx-.013)+' '+(lz-.046)+'l.026 .092',chalk,.012);
  for(const side of [-1,1]){
   const folds=drapes.pleats[side>0?0:1],dz=side*.078;
   let path='M'+drapes.track+' '+(side>0?drapes.north:drapes.south);
   for(let i=0;i<folds;i++)path+='c.096 0 -.096 '+dz+' 0 '+dz;
   stroke(path,indigo,.026);
  }
  zone('Guest 2 platform',...deck);
  box(cx-w/2,cz-d/2,w,d,wood,.025);
  for(const z of [11.13,13.45]){
   start(8.796,z,90);
   box(-.575,.112,1.15,2.16,white,.082);
   pad(-.622,.615,1.244,1.679,weave,.09);
   stroke('M-.61 .83Q-.32 .79 .04 .837T.61 .831','#b6ac96',.019);
   for(const sign of [-1,1]) pad(sign*.24-.24,.173,.48,.392,white,.067);
   pad(-.339,.466,.678,.195,indigo,.047);
   box(-.648,1.48,1.296,.497,indigo,.023);
   for(const dz of [1.54,1.899,1.93])stroke('M-.639 '+dz+'h1.278',chalk,.014);
   end();
  }
  stroke('M6.315 '+(cz-2.08)+'v4.16M6.263 '+cz+'h.053',umber,.024);
  zone('Guest 2 headboard',...board);
  box(board[0]-board[2]/2,board[1]-board[3]/2,board[2],board[3],ink,.008);
  box(8.015,11.897,.756,.786,umber,.01);
  disc(8.409,12.482,.166,white);disc(8.409,12.482,.035,black);
  start(8.335,12.102,90);kettle(0,0,.91);end();
  label(3.658,11.67,'GUEST 2',.573);
 }
 function suites(){
  // A5 · Tea and writing. Furniture references the outer face of the
  // shared bathroom. Both the east opening and the bath swing stay clear.
  const {axis:cx,bedRug,teaRug,teaZ,chairX,tableX,dresser:d,desk,chair}=SerraGuestPlan;
  for(const [x,z,w,h] of [bedRug,teaRug]){
   const u=x-w/2,v=z-h/2;
   box(u,v,w,h,x===cx?weave:rush,.021,'#a39b83');
   box(u+.052,v+.052,w-.104,h-.104,'none',.02,'#ac9c80',.015);
  }
  const {frame,board,mattress,shelf}=SerraGuestPlan;
  const extent=([x,z,w,h])=>[x-w/2,z-h/2,w,h];
  zone('Guest 1 bed',...frame,180);
  box(...extent(frame),black,.045);
  pad(...extent(mattress),white);
  box(cx-.892,21.782,1.784,.622,black,.034);
  stroke('M'+(cx-.855)+' 22.36h1.71v.014h-1.71',chalk,.01);
  for(const s of [-1,1]){
   pad(cx+s*.43-.36,23.17,.72,.423,weave);
   chest('Guest 1 shelf',cx+s*shelf.offset-shelf.width/2,shelf.front,shelf.width,shelf.back-shelf.front,1,umber);
   branch(cx+s*shelf.offset,23.44,.44);
  }
  pad(cx-.39,23.092,.78,.19,black,.05);
  chest('Guest 1 headboard',...extent(board),1,black);
  chest('Guest 1 wardrobe',5.82,16.16,2.76,.57,3);
  for(const [y,angle] of [[teaZ-.984,55],[teaZ+.984,125]]){
   piece('Tea floor chair',chairX,y,.864,.76,angle);
   box(-.432,-.37,.864,.74,umber,.086);
   pad(-.37,-.25,.74,.59,'#afb391');pad(-.402,-.38,.804,.16,moss,.052);end();
  }
  roundTable('Tea table',tableX,teaZ,.355,stone);kettle(tableX-.073,teaZ);
  const front=d.wall-.009-d.depth;
  chest('Guest 1 dresser',front,d.z-d.width/2,d.depth,d.width,d.columns,umber);
  const {mirror:m,tray,dish}=SerraGuestPlan;
  box(m.x-.01,m.z-m.width/2-m.rim,.046,m.width+2*m.rim,black,.012);
  disc(front+dish.x,d.z+dish.z,dish.r,moss);
  box(front+tray.x-tray.rx,d.z+tray.z-tray.rz,2*tray.rx,2*tray.rz,white,.09);
  disc(front+tray.x+.018,d.z+tray.z-.093,.049,umber);
  disc(front+tray.x-.019,d.z+tray.z+.064,.065,stone);
  chest('Guest 1 desk',...desk,1,umber);
  book(3.27,17.88,3);branch(2.968,17.85,.64);
  disc(4.151,17.808,.092,black);stroke('M4.15 17.81l-.28 .14',black,.04);
  piece('Writing chair',...chair,.548,.564,180);pad(-.274,-.27,.548,.54,linen);
  stroke('M-.246 -.19Q0 -.29 .246 -.19',umber,.071);end();
  for(const z of [18.06,23.42]){
   for(let i=-2;i<=2;i++)stroke('M.284 '+(z+.163*i)+'q.167 .04 0 .085t0 .085',umber,.042);
  }
  label(5.4,19.45,'GUEST 1',.594);
  twins();
 }
 function cinema(){
  const {rug:[x,z,w,d],pieces}=SerraMediaPlan;
  box(x-w/2,z-d/2,w,d,'#e0d5c0',.043,'#918678');
  box(x-w/2+.085,z-d/2+.085,w-.17,d-.17,'none',.024,'#b5a58b',.015);
  for(const [name,X,Z,W,D] of pieces){
   if(name==='AV cabinet'){chest(name,X-W/2,Z-D/2,W,D,4,ink);continue}
   zone(name,X,Z,W,D);
   if(name==='Cinema chaise')continue;
   if(name==='Cinema sofa'){
    box(X-W/2,Z-D/2,W,D,ink,.085);
    for(const sign of [-1,1])pad(X+sign*1.67-.49,Z-.277,.98,1.941,'#565657',.077);
    for(const sign of [-1,1])pad(X+sign*.59-.584,Z-.277,1.168,.825,'#565657');
    for(const k of [-1,0,1])box(X+1.44*k-.711,Z-.562,1.422,.27,'#49474a',.065,black);
    for(const s of [-1,1]){
     cushion(X+1.81*s,Z-.123,13*s,indigo);
     cushion(X+1.437*s,Z-.049,-6*s,linen,.37);
     cushion(X+.607*s,Z-.122,3*s,indigo,.343)
    }
   }else if(name==='Cypress slab'){
    box(X-W/2,Z-D/2,W,D,wood,.022);
    for(const t of [-.276,-.105,.165,.294])stroke('M'+(X-.834)+' '+(Z+t)+'h1.661','#aa7f5180',.012);
   }else box(X-W/2,Z-D/2,W,D,black,.018);
  }
  box(.17,7.771,6.934,.102,'url(#reedwall)',.006);
  pot(.653,7.013,.345);
  label(3.64,1.303,'MEDIA',.609);
 }
 function dining(){
  const {island,sink,bowl,fronts,stools,mixer,service}=globalThis.SerraKitchenPlan;
  const [xx,zz,xx1,zz1]=fronts,[x,z,w,h]=island,[sx,sz,sw,sh]=sink;
  chest('Tall kitchen wall',xx,zz,xx1-xx,zz1-zz,9,'#b99571');
  // Recessed cooktop in the niche. The working side of the island is clear.
  box(9.302,2.616,.426,1.086,black,.027);
  const {oil,salt}=globalThis.SerraKitchenPlan.condiments;
  disc(...oil,.059,white,ink,.009);
  disc(...salt,.078,ash,ink,.009);
  for(const Z of [2.892,3.419])disc(9.499,Z,.138,'none','#959289');
  zone('Island',...island);
  box(x-w/2,z-h/2,w,h,'#554e46',.024,ink,.033);
  box(sx-sw/2,sz-sh/2,sw,sh,black,.061,white,.018);
  box(sx-sw/2+.046,sz-sh/2+.046,sw-.092,sh-.092,'#686862',.049);
  disc(sx,sz,.041,'#bbb5aa',black);
  const {base,outlet,arm,reach}=mixer;
  stroke('M'+sx+' '+outlet+'V'+base+'l'+arm[0]*reach+' '+arm[1]*reach,white,.037);
  disc(sx,base,.042,white,ink,.012);
  disc(...bowl,.247,black,white);
  for(let j=0;j<=7;j++){
   const angle=j===7?.604:(j+.5)*Math.PI*2/7+.604,rad=j===7?.043:.153;
   disc(bowl[0]+rad*Math.cos(angle),bowl[1]+rad*Math.sin(angle),.064,'#dba942','#b38842',.011);
  }
  disc(...service.centre,service.radius,umber,white,.012);
  for(const [j,[u,v,angle]] of service.settings.entries()){
   const jug=j===2;
   if(!jug)disc(u,v,.074,white,black,.008);
   const a=jug?.099:.073;
   stroke('M'+u+' '+v+'l'+(Math.cos(angle)*a)+' '+(-Math.sin(angle)*a),white,.019);
   disc(u,v,jug?.072:.049,white,umber,.008);
   disc(u,v,jug?.039:.035,jug?'#eddaaf':umber,umber,.006);
  }
  for(const [u,v,a] of stools)counterSeat(u,v,a);
  const {table,bowl:dish,stems,seats,bow,chair}=globalThis.SerraDiningPlan;
  const [tx,tz,tw,td]=table;
  zone('Dining slab',...table);
  box(tx-tw/2,tz-td/2,tw,td,'#805d43',td/2,'#483629',.034);
  box(tx-tw/2+.052,tz-td/2+.052,tw-.104,td-.104,'none',td/2-.052,'#c19868',.012);
  start(dish.x,dish.z);
  const {offset,radius}=globalThis.SerraDiningPlan.votives;
  for(const side of [-1,1])disc(side*offset,0,radius,white,ash,.011);
  disc(0,0,dish.radius,black,ash,.022);
  // The ink traces the real forks including their offset in depth.
  for(const [i,[points]] of stems.entries()){
   if(i>8)break;
   stroke('M'+points.map(([u,,v])=>u+' '+v).join('L'),maple,i?.017:.031);
   const [u,,v]=points.at(-1);
   disc(u,v,i<3?.049:.032,i%2?white:moss,umber,.009);
  }
  end();
  const endArm=Math.PI/2+chair.arm;
  const curve='M'+Array.from({length:25},(_,i)=>bow(endArm*(i/12-1)).slice(0,2).join(' ')).join('L');
  for(const [cx,cz,a] of seats){
   piece('Dining chair',cx,cz,.636,.626,-180*a/Math.PI);
   box(-.232,-.254,.464,.458,'#efe1cb',.143,umber,.021);
   stroke(curve,'#4f4337',.099);
   stroke(curve,'#cfb899',.065);
   stroke(curve,white,.012);end();
  }
  label(16.59,1.661,'KITCHEN & DINING',.672);
  const W=globalThis.SerraWinePlan;
  for(const [cx,cz,a,length,side] of W.walls){
    const cross=!!side,s=cross?.23*side:0;
    const faceX=cross?cx:cx-.23,faceZ=cz+s;
    const dw=cross?length:.46,dd=cross?.46:length;
    zone(cross?(side>0?'Wine north':'Wine south'):'Wine east',faceX,faceZ,dw,dd);
    box(faceX-dw/2,faceZ-dd/2,dw,dd,wood,.018);
    const count=cross?16:30;
    for(let j=0;j<count;j++){
      const u=((j+.5)/count-.5)*length;
      if(!cross&&Math.abs(u)<W.bay)continue;
      disc(faceX+(cross?u:0),faceZ+(cross?0:u),.068,ink,'#e4c894',.017);
    }
  }
  for(const sign of [-1,1])box(W.face,4+sign*1.045-.108,.46,.216,'url(#reedwall)',.005);
  const [wx,wz,ww,wd]=W.table;
  zone('Tasting slab',wx,wz,ww,wd);
  box(wx-ww/2,wz-wd/2,ww,wd,ink,.032);
  box(wx-ww/2+.05,wz-wd/2+.05,ww-.1,wd-.1,'#514b45',.018);
  for(const [gx,gz] of W.glasses)disc(gx,gz,.061,'#823c34',white,.019);
  label(26.725,6.425,'WINE',.568);
 }

 function living(){
  // Match A.03, including the 6 by 4.5 pit, one intermediate tread and 2.02 fire opening.
  box(12,10.5,6,4.5,'#dfc49e',.045,umber,.055);
  box(12.26,10.77,5.472,3.958,rush,.04);
  function run(x,y,n,w,a){
   start(x,y,a);box(0,0,w,.91,ink,.069);
   for(let j=0;j<n;j++){
    const u=j*w/n;
    box(u+.018,.178,w/n-.039,.712,indigo,.062,ink,.018);box(u+.027,.076,w/n-.054,.211,'#394951',.054,ink,.016);
   }
   end()
  }
  run(12.95,10.55,6,5,0);run(17.95,14.95,6,5,180);run(12.05,14.95,5,4.4,-90);
  zone('Pit north run',15.45,11.005,5,.91);zone('Pit south run',15.45,14.495,5,.91);zone('Pit west run',12.505,12.75,.91,4.4);
  for(const [x,y,a,c] of [[13.29,11.094,20,white],[14.512,11.03,-12,linen],[17.415,11.073,-18,white],[12.555,13.743,14,white],[13.36,14.464,-12,linen],[16.84,14.461,-16,white],[17.31,14.456,14,linen]])cushion(x,y,a,c,.395);
  box(17.59,11.49,.397,2.52,wood,.015,'#8f7153',.037);stroke('M17.91 11.49V14.01','#775e46',.03);
  box(14.25,12.08,2.30,1.34,wood,.052,umber,.04);
  zone('Tea slab',15.4,12.75,2.3,1.34);
  box(14.493,12.409,.631,.564,ink,.039);kettle(14.77,12.706,1.17);book(16.005,12.864,6,white,1.14);branch(15.475,12.723,.913);
  box(9.13,10,.82,5,'#454643');box(9.95,10.7,.93,3.6,'#a69e8f');box(9.875,11.49,.196,2.02,ink);
  zone('Fireplace wall',9.54,12.5,.82,5);zone('Hearth',10.415,12.5,.93,3.6);
  box(9.26,8.981,.52,.72,ink);for(let i=0;i<4;i++)box(9.317,9.027+i*.158,.416,.123,cedar,.046);
  pot(10,8.628,.346);zone('Firewood',9.513,9.342,.54,.75);
  pot(10.13,16,.686);zone('Maple',10.13,16,1.03,1.03);
  // Two offset chairs sharing one table, then a footrest by the south end of the glass.
  box(18.962,9.032,1.707,6.768,weave,.398,'#c9bda4',.013);
  seat('Window recliner',19.88,10.034,26,weave,1.146);
  seat('Window recliner',19.811,13.9,143,weave,1.146);
  roundTable('Window table',20.19,11.959,.379,black);book(20.218,11.955,-8);disc(19.998,11.79,.052,white);
  piece('Window ottoman',19.49,12.917,.721,.501,143);pad(-.36,-.25,.72,.5,weave,.094);end();
  roundTable('Floor light',20.215,14.972,.231,white);disc(20.215,14.972,.048,black);
  label(15,15.935,'LIVING',.733)
 }
 function primary(){
  const {x,platform,mattress,rug,chaise,cabinets,header,console,lamps,chair,chaiseRug}=SerraSuitePlan;
  const flat=([u,v,w,h],c)=>box(u-w/2,v-h/2,w,h,c,.016);
  flat(rug,weave);
  zone('Primary platform',...platform);flat(platform,wood);
  const [u,v,w,h]=mattress;
  pad(u-w/2,v-h/2,w,h,linen,.096);
  box(u-w*.52,v-.076,w*1.04,.72,'#a25339',.043);
  stroke('M'+(u-w*.501)+' '+(v+.567)+'h'+(w*1.002),'#d18d68',.033);
  for(const s of [-1,1]){
   pad(x+s*.718-.593,32.553,1.186,.504,white,.09);
   pad(x+s*.718-.415,32.953,.83,.252,'#914e35',.063);
  }
  zone('Primary headboard',...header);flat(header,umber);
  for(const item of cabinets){zone('Primary cabinet',...item);flat(item,wood)}
  for(const lx of lamps)disc(lx,32.717,.199,white);
  branch(x-2.98,32.8,.916);disc(x+2.928,32.821,.142,ink);
  flat(chaiseRug,weave);
  zone('Primary chaise',...chaise);flat(chaise,wood);
  const [cx,cz,cw,cd]=chaise;
  pad(cx-cw/2,cz-cd/2,cw,cd,linen,.134);
  for(const s of [-1,1])pad(cx+s*1.515-.137,cz-.476,.274,.952,white,.106);
  box(cx+.49,cz-.5,.529,1.12,umber,.029);
  book(cx,cz,-7,white,.75);
  zone('Writing desk',...console);flat(console,umber);
  const [dx,dz,dw,dd]=console;
  for(const s of [-1,1])pad(dx-dw/2,dz+s*(dd/2-.128)-.128,dw,.256,linen,.076);
  branch(dx,dz-1.026,.84);book(dx,dz-.651,-8,white,.81);disc(dx,dz+.999,.137,black);
  zone('Primary writing chair',...chair);flat(chair,wood);
  pad(chair[0]-.242,chair[1]-.26,.48,.52,'#984d2e',.124);
 }
 function gallery(){
  const {benches,plinths,gap}=SerraGalleryPlan;
  for(const [name,y,w,h,n] of works){
   const span=(w+gap)/n;
   for(let j=0;j<n;j++)box(43.671,y-w/2+j*span,.122,span-gap,ink,.012)
  }
  for(let y of benches){
   chest('Gallery bench',43.104,y-1.12,.511,2.24,1,black);
   for(let j=0;j<7;j++)box(43.113+j*.071,y-1.115,.048,2.23,umber,.004,'none')
  }
  for(let y of plinths){
   box(43.17,y-.302,.578,.604,stone,.021);zone('Pottery plinth',43.459,y,.578,.604);
   disc(43.459,y,.178,y>20?ink:white);disc(43.459,y,.067,umber)
  }
 }
 function office(){
   const {desk,seat,visitors,chair,stool,chest,paper,rug}=SerraOfficePlan;
   function draw(name,[x,y,w,h,r=0],mat,rad=.016){
     zone('Office '+name,x,y,w,h,r);start(x,y,r);
     box(-w*.5,-h*.5,w,h,mat,rad);
     if(name==='desk'){
       box(-.31,-.71,.43,1.28,umber,.018);
       box(.193,-.746,.052,.912,ink,.013);
       box(-.157,-.448,.146,.472,white,.009);
       disc(-.067,1.24,.119,ink);
     }else if(name==='credenza'){
       for(let i=1;i<6;i++)path('M-.23 '+(h*(i/6-.5))+'h.46',ink,.013);
     }else if(!['footstool','paper'].includes(name)){
       box(-w*.5,-h*.5,w,.103,ink,.044);
       for(const s of [-1,1])box(s*(w*.5-.032)-.026,-h*.36,.052,h*.683,ink,.013);
     }
     end();
   }
   box(rug[0]-rug[2]/2,rug[1]-rug[3]/2,rug[2],rug[3],'#e9e1d2',.018);
   draw('paper',paper,wood);draw('desk',desk,wood,.12);draw('credenza',chest,wood);
   draw('seat',seat,umber,.072);
   for(const v of visitors)draw('visitor',v,'#a49d91',.042);
   draw('armchair',chair,white,.09);draw('footstool',stool,white,.071);
   label(41.525,5.36,'OFFICE',.436,'lbl',0,'#51716d');
 }
 function dressing(){
   const {cases,seat,mirror,rug}=SerraDressingPlan;
   const [x,y,w,d]=rug;
   box(x-w/2,y-d/2,w,d,'#c8c7bc',.018);
   for(const [x,y,w,d,n] of cases)chest('Smoked oak case',x-w/2,y-d/2,w,d,n,umber);
   const [u,v,a,b]=seat;
   zone('Linen stool',u,v,a,b);disc(u,v,a/2,linen);disc(u,v,a/2-.045,'none');
   chest('Bronze mirror',mirror[0]-mirror[2]/2,mirror[1]-mirror[3]/2,mirror[2],mirror[3],1,black)
 }
 function onsen(){
  const {tub,vanity,bowls,shower,tray}=SerraOnsenPlan;
  const [x,z,w,d]=tub;
  zone('Hinoki tub',...tub);
  box(x-w/2,z-d/2,w,d,cedar,.018);box(x-w/2+.079,z-d/2+.079,w-.158,d-.158,'#b4c6bd',.035);
  box(tray-.139,z-.614,.278,1.228,wood,.008);
  zone('Bath vanity',...vanity);zone('Stone shower',...shower);
  const [u,v,a,b]=vanity;
  box(u-a/2,v-b/2,a,b,wood,.018);
  for(const y of bowls){disc(51.642,y,.224,ink);disc(51.642,y,.181,ash);disc(51.642,y,.024,ink)}
 }
 function ridge(){
   const {platform,back,chair,bench,shelves,lamps,mattress}=SerraRidgePlan;
   const [x,z,w,d]=mattress;
   for(const [name,item,colour] of [['Ridge head',back,black],['Ridge bed',platform,cedar],['Ridge bench',bench,linen],...shelves.map(b=>['Ridge shelf',b,wood])]){
     const [X,Z,W,D]=item;
     zone(name,...item);box(X-W/2,Z-D/2,W,D,colour,.024);
   }
   pad(x-w/2,z-d/2,w,d,white);
   for(const s of [-1,1])pad(x-w/2+.067,z+.643*s-.576,.513,1.152,linen,.099);
   box(30.58,2.615,.797,2.77,indigo,.04);
   for(const s of [-1,1])for(let j=0;j<3;j++)stroke('M30.59 '+(4+s*(.837+j*.064))+'h.767',chalk,.027);
   for(const p of lamps)disc(...p,.114,white);
   const [mx,mz,mw,md]=SerraRidgePlan.media;
   zone('Ridge media',mx,mz,mw,md);box(mx-mw/2,mz-md/2,mw,md,linen,.013);
   const [sx,sz,,sw]=SerraRidgePlan.screen;
   box(sx-.071,sz-sw/2,.071,sw,umber,.004);disc(mx,mz+SerraRidgePlan.vaseOffset,.102,black);
   piece('Ridge chair',...chair);
   box(-.359,-.391,.718,.76,cedar);pad(-.308,-.309,.616,.66,rush,.036);
   for(let j=-3;j<=3;j++)stroke('M'+j*.071+' -.32v.651',umber,.016);end();
   label(33.369,1.607,'BEDROOM 3',.5,'lbl',0,'#37444a');
 }
 function spring(){
   const {seats,bench,daybed,table,lip,shade}=SerraSpringPlan;
   const [x,y,w,d]=daybed;
   zone('Garden daybed',...daybed);pad(x-w/2,y-d/2,w,d,linen,.04);
   for(const u of [-1,0,1])cushion(x+u*.741,y-.398,8*u,white,.52);
   const [a,b,c,e]=shade;
   for(const i of [-1,1])for(const j of [-1,1])box(a+i*(c/2-.165)-.069,b+j*(e/2-.165)-.069,.138,.138,umber,.007);
   for(const q of seats){
     piece('Spring seat',...q);pad(-.416,-.371,.833,.797,linen,.071);
     box(-.46,-.428,.087,.867,cedar,.018);box(.373,-.428,.087,.867,cedar,.018);pad(-.367,-.429,.734,.215,white,.035);end();
   }
   const [X,Z,D]=table;roundTable('Stone tea table',X,Z,D/2,stone);disc(X,Z,.138,umber);
   chest('Garden bench',bench[0]-bench[2]/2,bench[1]-bench[3]/2,bench[2],bench[3],1,cedar);
   for(let j=-2;j<=2;j++)stroke('M'+(lip[0]-.12)+' '+(lip[2]+j*.106)+'q.18 -.035 .366 .012','#f6f7eb',.034)
 }
 return {ridge,spring,onsen,dressing,suites,cinema,dining,living,gallery,primary,office,obstacles}
}
