// Guest study. A single wash of colour multiplied into the lit plaster.
(function(host){
  'use strict';
  const T=host.THREE;

  host.SerraGuestPine=function(compact){
    const w=compact?1152:4096,h=Math.round(w*3.55/4.5);
    const sheet=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
    sheet.width=w;sheet.height=h;
    const g=sheet.getContext('2d'),rand=host.SerraEntry.random(7813);
    const {abs,sin,cos,hypot,min,max,ceil,floor}=Math;
    const range=(a,b)=>a+(b-a)*rand();
    const ink='#433a31',umber='#705945',lichen='#76785c';
    g.fillStyle='#ffffff';g.fillRect(0,0,w,h);
    // Keep the landmarks of plate 04 in its drawing coordinates. The
    // plaster runs from x=.15 to 4.65 m, with the ceiling at 3.55 m.
    g.scale(w/900,h/710);g.translate(0,60);g.scale(1.07,1.15);g.translate(-960,0);
    g.lineJoin='round';g.lineCap='round';
    function fill(colour,alpha){
      g.fillStyle=colour;g.globalAlpha=alpha;g.fill();
    }
    function stroke(colour,alpha,weight){
      g.lineWidth=weight;g.strokeStyle=colour;g.globalAlpha=alpha;g.stroke();
    }
    function wash(x,y,rx,ry,colour,alpha){
      g.save();g.translate(x,y);g.scale(rx,ry);
      const grad=g.createRadialGradient(0,0,0,0,0,1);
      grad.addColorStop(0,colour);grad.addColorStop(1,colour+'00');
      g.fillStyle=grad;g.globalAlpha=alpha;g.fillRect(-1,-1,2,2);g.restore();
    }

    // Broken ridgelines and a low band of fog between successive planes.
    function ridge(points,depth,pressure){
      const start=points[0][0],end=points[points.length-1][0];
      for(let k=0;k<4;k++){
        const top=[];
        let j=1,s=0;
        for(let x=start;x<end;x+=range(.45,1.45)){
          while(x>points[j][0])j++;
          const [a,b]=points[j-1],[c,d]=points[j],u=(x-start)/(end-start);
          const fade=sin(Math.PI*u);
          s=s*.81+range(-1.6,1.6);
          const y=b+(d-b)*(x-a)/(c-a)+s+range(-2.1,2.1)+k*2.3;
          top.push([x,y,fade]);
        }
        for(let l=0;l<6;l++){
          g.beginPath();
          for(const [x,y,f] of top)g.lineTo(x,y+(l-1)*depth*f/7);
          for(let i=top.length-1;i>=0;i--){
            const [x,y,f]=top[i];g.lineTo(x,y+depth*f*(l+1)/7);
          }
          fill(k%2?'#7c7e62':'#62684e',pressure*(6-l)/38);
        }
      }
    }
    ridge([[978,168],[1045,157],[1081,151],[1121,131],[1143,153],[1167,146],[1222,172]],47,.24);
    ridge([[1586,177],[1634,161],[1687,138],[1709,143],[1744,119],[1785,133]],33,.24);
    ridge([[1002,341],[1072,324],[1120,296],[1156,316],[1238,273],[1275,293],[1334,314]],39,.17);
    ridge([[989,470],[1086,442],[1115,449],[1175,426],[1234,469],[1322,497]],53,.21);

    // A brush follows a series of knots with a different pressure at
    // each bend. Retain its normals for the split bristles along the grain.
    function bough(knots,pressure=1){
      const samples=[],r=knots[0][2];
      let ripple=0;
      for(let i=1;i<knots.length;i++){
        const A=knots[max(0,i-2)],B=knots[i-1],C=knots[i],D=knots[min(i+1,knots.length-1)];
        const n=ceil(hypot(C[0]-B[0],C[1]-B[1])/1.1);
        for(let j=0;j<n;j++){
          const t=j/n,u=1-t;
          const curve=k=>B[k]+(C[k]-B[k])*t*t*(3-2*t)+
            .36*t*u*((C[k]-A[k])*u-(D[k]-B[k])*t);
          ripple=.76*ripple+range(-.48,.48);
          samples.push([curve(0),curve(1),curve(2),ripple]);
        }
      }
      samples.push([...knots[knots.length-1],0]);
      const count=samples.length;
      const grain=samples.map(([x,y,width,d],i)=>{
        const a=samples[max(i-3,0)],b=samples[min(i+3,count-1)];
        const dx=b[0]-a[0],dy=b[1]-a[1],l=hypot(dx,dy)||1;
        const offset=d*min(1.55,width+.25);
        return [x-dy/l*offset,y+dx/l*offset,-dy/l,dx/l,width];
      });
      function trace(i,k,move){
        const [x,y,nx,ny,width]=grain[i],dist=k*width+range(-1,1)*min(.72,width*.19);
        if(move)g.moveTo(x+nx*dist,y+ny*dist);
        else g.lineTo(x+nx*dist,y+ny*dist);
      }
      for(const edge of [1.09,.93]){
        g.beginPath();
        for(let i=0;i<count;i++)trace(i,-edge,i===0);
        for(let i=count-1;i>=0;i--)trace(i,edge);
        g.closePath();
        fill(edge>1?ink:'#a68b68',pressure*(edge>1?.74:.84));
        stroke(ink,pressure*.49,min(1.5,.4+r*.09));
      }
      // Short fissures, long dragged highlights and pockets of darker sap.
      for(let j=0;j<count*min(1.15,r*.09);j++){
        const a=floor(range(0,count-2)),b=min(count,a+ceil(range(4,36)));
        const side=range(-1.09,1.09),phase=range(0,6.28),pale=rand()<.3-.15*side;
        g.beginPath();
        for(let i=a;i<b;i++)trace(i,side+.105*sin(phase+.21*(i-a)),i===a);
        stroke(pale?'#dbcba6':rand()<.65?ink:umber,range(.21,.73)*pressure,
          range(.38,min(2.7,r*.12+.65)));
      }
      if(r<3)return;
      for(let j=0;j<count*.15;j++){
        const i=floor(range(1,count-1)),[x,y,nx,ny,width]=grain[i];
        const side=rand()<.5?-1:1;
        const a=x+nx*width*side,b=y+ny*width*side;
        const length=min(1+width*.65,range(2,10));
        g.beginPath();g.moveTo(a,b);
        g.lineTo(a+(ny*.7+nx*side*.46)*length,b+(-nx*.7+ny*side*.46)*length);
        g.lineTo(a+ny*length,b-nx*length);
        stroke(ink,.67*pressure,range(.54,1.42));fill(umber,.58*pressure);
        for(let m=0;m<4;m++){
          g.beginPath();g.ellipse(a+range(-3,3),b+range(-3,3),range(.5,2.6),range(.3,1.4),m,0,6.29);
          fill(m%2?lichen:ink,range(.17,.65)*pressure);
        }
      }
    }

    // Small jointed twigs. Leave a few bare beneath the pads of needles.
    function twig(x,y,u,v,width,alpha){
      const n=ceil(hypot(x-u,y-v)/6);
      g.beginPath();g.moveTo(x,y);
      for(let i=1;i<n;i++){
        const t=i/n;
        g.lineTo(x+(u-x)*t+range(-1.7,1.7),y+(v-y)*t+range(-1.5,1.5));
      }
      g.lineTo(u,v);stroke(ink,alpha,width);
    }
    // The last pass of a fine brush: single needles, each pressed at the stalk and lifted to nothing at the
    // tip.
    const hair=host.SerraEntry.random(4421),fine=(a,b)=>a+(b-a)*hair();
    function needles(x,y,size,lean,density){
      for(let k=0;k<8;k++){
        const offset=fine(-.78,.78),a=x+size*offset,b=y+size*fine(-.24,.09);
        const axis=lean+offset*.72+fine(-.25,.25),L=size*fine(.74,1.16)*(1-.27*abs(offset));
        for(const [colour,alpha,count,press] of [['#95935f',.58,9,.60],['#363b27',.52,9,.46],['#565c39',.72,11,.52],['#b3b07c',.46,3,.34]]){
          g.beginPath();
          for(let i=0;i<count;i++){
            const u=(i+hair())/count*2-1,angle=axis+u*1.02,length=L*(1-.30*u*u)*fine(.78,1.12);
            const dx=sin(angle),dy=-cos(angle),m=a+fine(-1,1),n=b+fine(-.8,.8),bow=u*length*.055,half=press*fine(.7,1.2);
            const cx=m+dx*length*.55-dy*bow,cy=n+dy*length*.55+dx*bow;
            g.moveTo(m-dy*half,n+dx*half);
            g.quadraticCurveTo(cx-dy*half*.7,cy+dx*half*.7,m+dx*length,n+dy*length);
            g.quadraticCurveTo(cx+dy*half*.7,cy-dx*half*.7,m+dy*half,n-dx*half);
          }
          fill(colour,density*alpha);
        }
      }
    }
    // Each tuft holds a wet underpainting and several fans of dry needles.
    function tuft(x,y,size,lean,density){
      wash(x+lean*size*.39,y-size*.46,size*1.26,size*.81,'#727644',(compact?.55:.40)*density);
      wash(x,y-size*.19,size*.94,size*.51,'#45462a',.55*density);
      for(let k=0;k<7;k++){
        const offset=range(-.74,.74),a=x+size*offset,b=y+size*range(-.17,.1);
        const L=size*range(.62,1.15)*(1-.29*abs(offset));
        const axis=lean+offset*.67+range(-.35,.35);
        for(let p=0;p<3;p++){
          g.beginPath();
          for(let i=0;i<13;i++){
            const angle=axis+range(-.83,.83),length=L*range(.45,1.16);
            const dx=sin(angle),dy=-cos(angle);
            const m=a+range(-1.2,1.2),n=b+range(-1.1,1.1);
            g.moveTo(m,n);
            g.lineTo(m+dx*length,n+dy*length);
            g.lineTo(m+dy*range(.45,1.36),n-dx*.71);
          }
          fill(p===0?'#626345':p===1?'#414332':'#aaa77b',density*range(.28,.57)*(compact?1:.62));
        }
      }
      if(!compact)needles(x,y,size,lean,density);
    }
    function spray(x,y,u,v,size,pressure=1){
      const n=ceil(hypot(x-u,y-v)/size*1.38),dir=Math.sign(u-x);
      for(let i=0;i<n;i++){
        const t=(i+.5)/n,a=x+(u-x)*t,b=y+(v-y)*t;
        const branchX=a+dir*range(3,10),branchY=b-range(5,13);
        twig(a,b,branchX,branchY,range(.72,1.75),.76*pressure);
        twig(branchX,branchY,branchX-dir*10,branchY-6,.68,.68*pressure);
        if(rand()<.55)twig(a,b,a+dir*range(14,38),b+range(-3,10),range(.45,.96),.67*pressure);
        tuft(branchX,branchY,size*range(.67,1.22),dir*(t*.8+.06),pressure);
      }
    }

    // Receding branch behind the elbow, then the two low shelves.
    bough([[1256,254,4],[1280,256,3],[1307,271,2.3],[1323,268,1.8],[1342,283,1.4],[1378,290,.7],[1413,289,.1]],.77);
    spray(1292,261,1352,282,21,.71);spray(1345,284,1408,291,15,.76);
    bough([[1213,277,5],[1203,256,3.8],[1188,249,3],[1171,252,2.3],[1155,264,1.6],[1121,275,.36]]);
    bough([[1198,254,3.7],[1206,244,3],[1227,235,2],[1242,242,1.4],[1278,246,.23]]);
    spray(1195,249,1103,278,18);spray(1208,243,1270,247,22);
    spray(1190,246,1141,250,22);spray(1188,235,1240,227,27);

    // Heavy limb sweeping out to the right. Forks rise back into the wind.
    bough([[1353,177,6],[1374,171,8],[1394,175,6],[1406,172,5.7],[1427,180,5.8],
      [1444,196,5],[1460,202,4.1],[1485,216,3.8],[1519,213,2.6],[1542,222,2.2],
      [1551,234,1.6],[1582,249,.5],[1598,253,.1]]);
    bough([[1516,212,2.6],[1532,203,2.4],[1536,193,1.7],[1566,195,1.4],[1595,193,.4]]);
    bough([[1542,223,2],[1560,232,1.8],[1590,230,2],[1606,237,1.6],
      [1626,245,1.4],[1655,251,.93],[1699,249,.1]]);
    spray(1532,206,1483,205,17);spray(1532,205,1592,195,23);
    spray(1564,229,1635,234,22);spray(1622,243,1707,253,17);
    twig(1462,203,1515,233,.82,.72);twig(1595,234,1635,259,.76,.7);

    // The main stroke turns through three knees before splitting at the crown.
    bough([[1083,492,26],[1104,458,21],[1115,416,18],[1138,379,19],[1168,358,16],
      [1188,333,15],[1194,302,14],[1213,281,15],[1232,267,14],[1264,258,13],
      [1288,244,12],[1309,222,10],[1318,199,10],[1330,186,9],[1355,179,8],
      [1374,165,7],[1387,146,6.5],[1380,135,5],[1362,127,4],[1367,112,3],[1395,94,.5]]);
    bough([[1365,126,3],[1345,128,2.8],[1327,119,2.4],[1303,126,1.9],[1282,137,1.2],[1234,144,.18]]);
    bough([[1383,139,4.8],[1398,126,4.1],[1415,125,3.5],[1431,113,3.5],
      [1450,118,3],[1463,116,2.4],[1482,130,2.2],[1511,127,2.1],[1534,135,1.3],
      [1571,132,1],[1637,111,.1]]);
    bough([[1364,114,2.5],[1387,99,2.6],[1407,101,2.3],[1426,111,1.9],[1454,107,.2]]);
    spray(1327,119,1221,152,21);spray(1381,113,1283,121,26);
    spray(1423,115,1507,111,27);spray(1481,127,1571,137,22);
    spray(1566,135,1629,120,16);
    spray(1389,99,1290,106,30);spray(1394,98,1460,94,29);
    spray(1359,80,1443,77,26);spray(1423,108,1332,113,24);
    twig(1333,121,1282,153,.84,.69);twig(1457,118,1490,142,.68,.66);
    twig(1492,129,1542,148,.82,.66);

    // A bank of rocks hides the roots. Lose the bottom of the bank in mist.
    ridge([[974,499],[1058,467],[1102,476],[1143,455],[1157,478],[1184,490],[1207,515],[1266,547]],55,.53);
    for(let i=0;i<70;i++){
      const t=rand(),x=1017+215*t,y=475+51*t*t+range(-17,6);
      const r=range(4,21)*(1-.38*t);
      wash(x,y,r*1.8,r*1.45,i%2?lichen:umber,.36);
      g.beginPath();g.moveTo(x-r,y+r*.3);g.lineTo(x-r*.3,y-r*.38);
      g.lineTo(x+r*.56,y-r*.27);g.lineTo(x+r,y+r*.65);
      stroke(ink,.37,range(.47,1.56));fill(i%2?lichen:umber,.18);
    }
    // Feather the cut end of the trunk into the rock bank in two washes.
    wash(1087,503,133,46,'#c4b59d',.86);
    for(let i=0;i<175;i++){
      const t=rand(),x=1016+222*t,y=484+56*t*t+range(-8,25);
      const r=range(2,16)*(1-.62*t);
      wash(x,y,r*1.83,r*1.12,i%3?lichen:umber,.29);
      twig(x-r*.54,y,x+r*.36,y-r*.79,.78,range(.16,.43));
    }
    const mist=g.createLinearGradient(1100,475,1088,554);
    mist.addColorStop(0,'#ffffff00');mist.addColorStop(1,'#ffffff');
    g.globalAlpha=1;g.fillStyle=mist;g.fillRect(952,450,360,127);
    g.setTransform(1,0,0,1,0,0);
    const tex=new T.CanvasTexture(sheet);
    tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;
    tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
    tex.generateMipmaps=true;tex.anisotropy=4;
    return tex;
  };
})(globalThis);
