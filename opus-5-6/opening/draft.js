// A.04 in plan metres. x runs east and y runs south. One call emits both the
// marks on the paper and the physical geometry on those same axes.
import '../shared/entry-plan.js';
import '../shared/basin-plan.js';
import { landscape } from './landscape.js';
import { furnish } from './furniture.js';
export function draft(p) {
const {start,end,rect,circle,path,label,ink,oak,edge,teal,paper,floor,furn}=p;
const walls=[],doors=[],windows=[],fixtures=[];
const assert=b=>{if(!b)throw Error('Invalid orthogonal plan')};
const accent=floor;
const {powder,footprints}=SerraEntryPlan.foyer;
function slab(x,y,X,Y,c=floor){rect(x,y,X-x,Y-y,c,0,'none')}
function wall(x,y,X,Y,t=.26,on=false){
 const col=ink; const v=x===X;assert(v||y===Y);
 walls.push([x,y,X,Y,t])
}
function glass(x,y,len,rot=0,n=1,slide=false){
 windows.push([x,y,len,rot,n]);start(x,y,rot);rect(0,-.067,len,.134,'#edf3ed',0,'#565e58',.031);
 for(let i=0;i<=n;i++)rect(i*len/n-.035,-.106,.07,.212,ink,0,'none');
 if(slide){let z=len/2;rect(.08,.087,z,.042,teal,0,'none');path('M'+(len-.22)+' .25H'+(z+.19)+'l.18 -.09m-.18 .09l.18 .09',teal,.034)}
 end()
}
// Hinge H, opposite jamb J and tip of the open leaf P.
function door(name,x,y,j,k,u,v,closed=null){
 const r=Math.hypot(j-x,k-y), sweep=(j-x)*(v-y)-(k-y)*(u-x)>0?1:0, c=ink;
 assert(Math.abs(r-Math.hypot(u-x,v-y))<.0001&&Math.abs((j-x)*(u-x)+(k-y)*(v-y))<.0001);
 // Keep the nominal swing for clearance checks. The drawing and relief
 // both show the as-built face at rest, including the recessed lever.
 doors.push({name,H:[x,y],J:[j,k],P:[u,v],width:+r.toFixed(3),closed});
 if(closed){
   const {x,z,width,depth}=closed;
   rect(x-depth/2,z-width/2,depth,width,c,.003,c,.018);
   path('M'+x+' '+(z-width/2+.09)+'h.078v.118',c,.032);
   return;
 }
 path('M'+j+' '+k+'A'+r+' '+r+' 0 0 '+sweep+' '+u+' '+v,c,.033,'none','.085 .047');
 path('M'+x+' '+y+'L'+u+' '+v,c,.078);
 circle(x,y,.052,c,'none');circle(x+(u-x)*.88,y+(v-y)*.88,.048,floor,c,.02)
}
function chair(x,y,a=0,s=1){start(x,y,a,s);rect(-.265,-.24,.53,.51,'#f5f2e9',.081);path('M-.273 -.06V-.22Q0 -.37 .273 -.22V-.06',edge,.06);end()}
function arm(x,y,a=0){start(x,y,a);rect(-.405,-.403,.81,.82,furn,.118);rect(-.29,-.23,.58,.61,floor,.08);path('M-.38 -.18H.38',edge,.03);end()}
function consoleUnit(x,y,w,h,n=3,c=oak){
 rect(x,y,w,h,c,.012);
 for(let i=1;i<n;i++)path(w>=h?'M'+(x+i*w/n)+' '+y+'v'+h:'M'+x+' '+(y+i*h/n)+'h'+w,edge,.024)
}
function lounge(x,y,a=0){start(x,y,a);rect(-.398,-1.035,.796,2.07,'#e3e6da',.045);rect(-.337,-.96,.674,.52,'#f6f4ed',.04);path('M-.396 -.339H.396M-.39 .71H.39');end()}
function bed(x,y,a=0,k=1){
 start(x,y,a,k);rect(-1.42,.15,2.84,2.65,'#f1ece1',.025,'#c5bfb0',.024);
 rect(-.95,.08,1.90,2.1,floor,.051);rect(-1.05,0,2.1,.16,oak,.025);
 for(const d of [-1,1]){
 rect(d*.44-.387,.24,.774,.414,furn,.075);
 rect(d*1.325-.248,.05,.496,.51,oak,.042);circle(d*1.325,.303,.117,floor)}
 rect(-.94,.88,1.88,1.28,'#ece7dd',.039);rect(-.94,1.62,1.88,.39,'#d7dccc',.018);
 path('M-.93 .77Q0 .74 .93 .81M-.87 1.935H.87',edge,.02);rect(-.755,2.48,1.51,.414,furn,.075);end()
}

function pot(x,y,r=.34){
 if(p.projected){p.use(r>.6?'maple':'shrub',x,y,0,r);return}
 start(x,y,0,r);circle(0,0,.89,'#f0ede3',edge,.065);
 for(let i=0;i<9;i++){start(0,0,40*i);path('M0 0Q-.32 -.62 0 -1Q.35 -.5 0 0','#738068',.041,'#d3dec7');end()}
 circle(0,0,.13,'#839277','none');end()
}
function basin(x,y,w=.84,h=.52,a=0){
 fixtures.push({name:'Wash basin',x,y,w,h,turn:a});
 start(x,y,a);rect(-w/2,-h/2,w,h,floor,.025);
 rect(-w*.36,-h*.27,w*.72,h*.6,'#f5f6f3',.107,edge,.026);
 circle(0,-.035,.025,ink,'none');path('M0 -.245V-.136',edge,.047);end()
}
function wc(x,y,a=0){
 const t=a*Math.PI/180;
 fixtures.push({name:'WC',x:x-.352*Math.sin(t),y:y+.352*Math.cos(t),w:.454,h:.704,turn:a});
 start(x,y,a);rect(-.227,0,.454,.152,'#fafaf5',.028);rect(-.197,.139,.394,.565,'white',.185);rect(-.124,.256,.248,.362,'#eff0ec',.111,edge,.024);end()}
function shower(x,y,w,h){
 rect(x,y,w,h,'url(#shade)',.01,edge,.021);path('M'+x+' '+y+'l'+w+' '+h+'m0 -'+h+'l-'+w+' '+h,'#93978d',.02);
 circle(x+w/2,y+h/2,.053,'white',edge,.022)
}
function car(x,y){start(x,y);rect(-.89,0,1.78,4.67,'#f3f1eb',.335,'#9e9b92',.039);rect(-.77,1.02,1.54,2.91,'#e2e1db',.255,'#9e9b92',.039);rect(-.67,1.64,1.34,1.78,floor,.135,'#9e9b92',.03);path('M-.73 1.16L-.6 1.68M.73 1.16L.6 1.68M.74 3.81L.6 3.37M-.74 3.81L-.6 3.37M-.71 .55Q0 .36 .71 .55M-.7 4.25Q0 4.38 .7 4.25','#9e9b92',.03);end()}
// Floors, outdoor paving, pools and approach
slab(0,0,44,8); slab(0,8,21,26); slab(0,26,9,32); slab(41,8,44,32); slab(41,32,59,41);
const site=landscape({...p,start,end,rect,path,circle,label,wall,glass,car,bed,consoleUnit,arm,chair,pot,basin,wc,shower,lounge,oak,ink,teal,edge,paper,floor});
site.definitions();site.field();site.court();site.garden();
{
 // Three door landings and reworked foyer, shown with a light wash.
 slab(7.25,6.2,9.04,8,accent);slab(38,6.1,44,8,accent);slab(9,17,21,26);
 rect(.18,14.5,4.37,3,'url(#bath)',0,'none');rect(powder,20.4775,20.82-powder,3.6825,'url(#bath)',0,'none');
}
const interior=furnish({start,end,rect,circle,path,label,pot});
interior.cinema();interior.dining();interior.suites();
// Guest bathroom. Keep the existing opening spans of both bedroom windows.
{
 const {slab:[u,v,w,d],bowls,bowl:[bw,bd,bz],shower:[a,b,c,h],wc:seat,towels:[x,y,l,t]}=SerraBasinPlan;
 const {screen,channel}=SerraBasinPlan;
 shower(a-c/2,b-h/2,c,h);
 path('M'+screen.left+' '+screen.z+'H'+screen.right,'#6b8884',.064);
 path('M'+(a-channel.length/2)+' '+channel.z+'h'+channel.length,edge,channel.width);
 const {width:pw,depth:pd}=SerraBasinPlan.pan, radius=pw/2;
 fixtures.push({name:'Wall hung WC',x:seat[0]+pd/2,y:seat[1],w:pw,h:pd,turn:-90});
 start(...seat,-90);
 path('M'+(-radius)+' 0H'+radius+'V'+(pd-radius)+'a'+radius+' '+radius+' 0 0 1 '+(-pw)+' 0Z',edge,.024,'white');
 rect(-.126,.124,.252,.353,'#eff0ec',.117,edge,.024);
 end();
 rect(u-w/2,v-d/2,w,d,'#ebe4d6',.009,edge,.026);
 for(const cx of bowls){
   rect(cx-bw/2,bz-bd/2,bw,bd,'#fcfaf4',.018,edge,.024);
   circle(cx,bz-.026,.027,ink,'none');path('M'+cx+' '+(v-.192)+'v.136',ink,.042)
 }
 rect(x-l/2,y-t/2,l,t,oak,.012,edge,.017);
 rect(x-.218,y-.082,.436,.164,'#f5f0e7',.032,edge,.016);
 interior.obstacles.push({name:'Twin washstand',x:u,y:v,w,h:d,turn:0},
   {name:'Guest shower',x:a,y:b,w:c,h,turn:0},
   {name:'Guest linen',x,y,w:l,h:t,turn:0});
 wall(0,14.5,4.646,14.5,.19,true);wall(0,17.5,4.646,17.5,.19,true);wall(4.55,14.5,4.55,14.77,.19,true);wall(4.55,15.71,4.55,16.29,.19,true);wall(4.55,17.23,4.55,17.5,.19,true);
 const gap=SerraBasinPlan.passage;
 for(const side of [1,-1]){
   const z=side>0?gap.start+gap.lining:gap.end-gap.lining;
   let d='M'+gap.x+' '+z;
   for(let j=1;j<=10;j++)d+=' q'+(j%2?.062:-.062)+' '+side*gap.stack/20+' 0 '+side*gap.stack/10;
   path(d,'#537875',.012);
 }
 wall(gap.x,14.56,gap.x,gap.start,gap.thickness);
 wall(gap.x,gap.end,gap.x,17.53,gap.thickness);
 door('Shared bath from Guest 2',4.55,15.71,4.55,14.77,5.49,15.71,SerraGuestPlan.indigo.bathDoor);
 door('Shared bath from Guest 1',4.55,16.29,4.55,17.23,5.49,16.29);
 label(3.31,15.89,'SHARED',.404,'lbl',0,teal);label(3.31,16.46,'BATH',.44,'lbl',0,teal)
}
interior.living();
// Foyer and attached powder room
{
 wall(powder,20.4775,21,20.4775,.185,true);wall(powder,24.16,21,24.16,.21,true);
 wall(powder,20.385,powder,22.79,.21,true);wall(powder,23.79,powder,24.265,.21,true);
 door('Powder room',powder,23.79,powder,22.79,powder+1,23.79);
 wc(20,20.57);basin(20.518,22.16,.96,.494,90);
 label(19.74,21.85,'POWDER',.249,'lbl',0,teal);label(19.74,22.215,'ROOM',.249,'lbl',0,teal);
 const mark=([x,y,w,h],color,r=.012,stroke=edge,t=.026)=>rect(x,y,w,h,color,r,stroke,t);
 const {returnWall,coats,seat,bolster,plinth,carving,cupboard,basalt,gravel,paint}=footprints;
 mark(returnWall,oak);mark(coats,oak);mark(seat,'url(#timber)');
 rect(seat[0]+.025,seat[1]+.081,.589,seat[3]-.162,'#95935c',.035,edge,.022);
 mark(bolster,'#fcf1d9',.044);mark(plinth,'#e3d6bd');mark(carving,ink,.068);
 label(20.248,19.215,'COATS',.354,'minor',-90);
 mark(cupboard,oak);mark(basalt,'#46433b');mark(gravel,'url(#gravel)',.016,ink,.039);
 mark(paint,paper,.004,edge,.016);
 p.use('rock',11.131,17.578,4,.266);
 p.use('rock',11.264,19.506,157,.30);
 p.use('maple',11.062,19.032,-7,.858);
}
site.wing();interior.office();interior.ridge();
interior.gallery();
interior.primary();
interior.dressing();
const [sx,sz,sw,sd]=SerraOnsenPlan.shower;
shower(sx-sw/2,sz-sd/2,sw,sd);wc(58.74,38.52,90);
basin(58.5,39.91,1.386,.58,90);interior.onsen();interior.spring();

// Architectural cuts. Retain all windows. Major walls are 400 mm, internal walls 260 mm.
function horiz(y,pairs,t=.26){for(let [a,b] of pairs)wall(a,y,b,y,t)}
function vert(x,pairs,t=.26){for(let [a,b] of pairs)wall(x,a,x,b,t)}
horiz(0,[[-.2,1],[8,10.5],[23.5,29.6],[37.4,39],[43,44.2]],.4);
glass(1,0,7,0,5);glass(10.5,0,13,0,7);glass(29.6,0,7.8,0,2);glass(39,0,4,0,1);
const [startBay,endBay]=SerraGuestPlan.glass;
vert(0,[[0,1.5],[6.5,9.5],[14.5,startBay],[endBay,32.2]],.4);
[1.5,9.5].forEach(y=>glass(0,y,5,90,3));
glass(0,startBay,endBay-startBay,90,3);
horiz(8,[[9,11],[19,21.3],[22.95,23.05],[24.7,29.6],[37.4,38.2],[40.7,41.4],[43.6,44]]);
glass(21.3,8,1.65);glass(29.6,8,7.8,0,2);{glass(38.2,8,1.25);rect(38.2,8.09,1.26,.058,teal,0,'none');path('M40.6 8.03H39.619l.185 -.10m-.185 .10l.185 .10',teal,.034)}
vert(25,[[0,.6],[7.4,8]]);glass(25,.6,2.89-.6,90);glass(25,5.11,7.4-5.11,90);
glass(25.073,2.89,2.22,90);path("M25.22 4.86V3.12l.096 .201m-.096 -.201l-.096 .201",teal,.036);
vert(29,[[0,8]]);
{
 // north landing with a patio slider and separate inward-opening doors.
 vert(38,[[0,6.49],[7.61,8]]);
 wall(38,6.1,42.38,6.1,.232,true);wall(43.5,6.1,44,6.1,.232,true);
 door('Bedroom 3',38,7.61,38,6.49,36.88,7.61);door('Office',43.50,6.1,42.38,6.1,43.50,4.98);
 
 // openings on opposite sides of the media recess
 wall(0,8,7.52,8);wall(8.62,8,9.11,8);wall(9,0,9,6.304);
 wall(7.25,6.2,7.25,8,.21,true);wall(7.145,6.2,7.52,6.2,.21,true);wall(8.62,6.2,9.125,6.2,.21,true);
 door('Media',8.62,6.2,7.52,6.2,8.62,5.1);door('Guest 2',8.62,8,7.52,8,8.62,9.1);
 wall(9,8,9,19);wall(4.55,16,9,16);
}
vert(9,[[20.2,24.5],[25.7,26]]);wall(9,26,9,32.2,.4);wall(0,24,9,24);
door('Guest 1',9,19,9,20.2,7.8,19);
door('Garage',9,25.7,9,24.5,10.2,25.7);
horiz(17,[[9,12],[18,21]]);
{
 const {hinge:r,west,east}=SerraEntryPlan;
 horiz(26,[[9,west],[east,21.2]],.4);
 path(`M${15-r} ${26-r}A${r} ${r} 0 0 1 15 26A${r} ${r} 0 0 1 ${15+r} ${26-r}`,edge,.036,'none','.1 .08');
 path(`M${15-r} 26v-${r}M${15+r} 26v-${r}`,ink,.069);
}
site.garage();
vert(21,[[8,8.4],[16.6,26]],.4);glass(21,8.4,8.2,90,4);
vert(41,[[8,8.3],[31.7,32.5],[40.5,41]],.4);
glass(41,8.3,23.4,90,11);glass(41,32.5,8,90,4);
wall(44,0,44,32,.4);horiz(32,[[41,41.4],[43.6,59.2]],.4);wall(59,32,59,41,.4);
// East pocket screen at the gallery threshold.
rect(41.4,31.93,2.2,.074,oak,.004,ink,.022);
path('M42.03 31.78h.91l-.14 -.09M42.94 31.78l-.14 .09',ink,.03);
vert(51,[[32,32.6],[34.4,41]]);horiz(35,[[51,55],[57,59]]);
horiz(41,[[40.8,41.4],[50.6,51.4],[55.1,55.63],[57.37,57.9],[58.6,59.2]],.4);
glass(41.4,41,9.2,0,4);glass(51.4,41,3.7,0,2);glass(57.9,41,.7);
// The open southern edge leads to the stones on the far bank.
wall(61.8,41,61.8,49.8,.39);
// Room names sit in clear floor space.

label(14.966,21.14,'FOYER',.725);
label(4.5,31.027,'GARAGE');
label(42.317,20.01,'GLASS GALLERY',.635,'lbl',-90);
label(46.12,37.81,'PRIMARY BEDROOM',.585);label(55.31,33.47,'DRESSING',.57);
label(54.897,38.592,'BATH',.637);
{label(40.674,7.065,'LANDING',.426,'mono',0,teal)}
return {walls,doors,windows,obstacles:interior.obstacles.concat(fixtures)};
}
