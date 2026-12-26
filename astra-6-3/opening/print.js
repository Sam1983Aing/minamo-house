// The first plate is drawn in plan metres, including its legends. No SVG renderer,
// downloaded font, image decoder, or dependency on a document outside this tour.
import { draft } from './draft.js';
import { inscription } from './margin.js';
const PI = Math.PI, rad = PI/180;
export const stock = '#f5f1e7', ink = '#252826';
const floor = '#fbf8f0', edge = '#58584f', oak = '#d7c5a8', teal = '#3c504b';

function pattern(g, color, w, h, d, line, sw) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w*86); c.height = Math.ceil(h*86);
  const k = c.getContext('2d');
  k.scale(c.width/w,c.height/h);
  k.fillStyle = color; k.fillRect(0,0,w,h);
  k.lineWidth = sw; k.strokeStyle = line;
  k.stroke(new Path2D(d));
  const p = g.createPattern(c,'repeat');
  p.setTransform(new DOMMatrix().scale(w/c.width,h/c.height));
  return p;
}

function swatches(g) {
  const fade = g.createLinearGradient(0,29,0,44);
  fade.addColorStop(0,'#e8ecdc'); fade.addColorStop(1,stock);
  const lake = g.createLinearGradient(26,25,28,31);
  lake.addColorStop(0,'#94b4ae'); lake.addColorStop(1,'#c2d5cb');
  return {
    fabric:'#e6ddce', rush:pattern(g,'#ded0b1',.095,.25,'M.02 0v.25','#bbb090',.017),
    oakwash:pattern(g,'#dcc3a0',.7,.15,'M0 .023h.7','#be996f',.015),
    stonewash:'#d7d2c5',reedwall:'#7a6b59',
    tile:pattern(g,'#f0ede2',1,1,'M0 1V0H1','#b5ac99',.037),
    bath:pattern(g,'#ebece1',.5,.5,'M0 .5V0H.5','#a6b2a7',.031),
    shade:pattern(g,'#edf2ed',.18,.18,'M0 .18L.18 0','#a3b7b8',.023),
    timber:pattern(g,'#dec5a1',.18,1,'M.05 0V1','#9e7750',.019),
    gravel:pattern(g,'#ede7d9',.86,.69,'M0 .05h.04M.46 .43h.046M.67 .19h.05M.29 .23h.024','#a49982',.032),
    rake:pattern(g,'#f4efdf',1,.16,'M0 .075H1','#c9ba9f',.037),
    ripples:pattern(g,'#abc7c3',2.1,.78,'M.2 .12h.57M.72 .21h.4M1.52 .63h.4M1.37 .56h.29M.56 .52h.19','#f0f6e7',.041),
    cedar:pattern(g,'#a88666',.112,1,'M.01 0V1','#493d32',.043),
    fade,lake
  };
}

// Keep each symbol as vector marks until the final paint. A Japanese maple, for
// instance, can also be planted on any part of the site with its own elevation.
export function printPlan(scale,portrait=false,projected=false) {
  const canvas = document.createElement('canvas');
  const box = portrait ? [-6,-28,72,110] : [-7,-6,74,60];
  canvas.width=box[2]*scale; canvas.height=box[3]*scale;
  let g = canvas.getContext('2d',{alpha:false});
  g.setTransform(scale,0,0,scale,-box[0]*scale,-box[1]*scale);
  g.fillStyle=stock;g.fillRect(...box);g.lineJoin='round';g.lineCap='round';
  const patterns=swatches(g), symbols={}, plantings=[], marks=[];
  const color = s => typeof s === 'string' && s.startsWith('url(#') ? patterns[s.slice(5,-1)] : s;
  let home, level=0;
  const notes=document.createElement('canvas');notes.width=canvas.width;notes.height=canvas.height;
  const legends=notes.getContext('2d');legends.setTransform(g.getTransform());
  function symbol(id){
    home=g;
    const c=symbols[id]=document.createElement('canvas');
    c.width=c.height=240;g=c.getContext('2d');g.setTransform(88,0,0,88,120,120);
    g.lineJoin='round';g.lineCap='round';
  }
  function start(x,y,a=0,k=1){g.save();g.translate(x,y);if(a)g.rotate(rad*a);if(k!==1)g.scale(k,k);level++}
  function end(){if(home && !level){g=home;home=null;return}level--;g.restore()}
  function use(id,x,y,a=0,k=1){
    start(x,y,a,k);
    const m=g.getTransform(), r=120/88;
    if(id!=='fish')plantings.push({id,x:m.e/scale+box[0],y:m.f/scale+box[1],k:Math.hypot(m.a,m.b)/scale,a:Math.atan2(m.b,m.a)});
    // The live sheet projects the actual crowns and stones. Keep symbolic
    // planting only for the static, no-WebGL print.
    if(projected && id!=='fish'){end();return}
    const layer=id==='fish'?g:legends;
    layer.save();layer.setTransform(m);
    layer.drawImage(symbols[id],-r,-r,2*r,2*r);
    layer.restore();end();
  }
  function stroke(p,c,b,f,dash){
    if(f && f!=='none'){g.fillStyle=color(f);g.fill(p)}
    if(c && c!=='none' && b){
      if(dash)g.setLineDash(dash.split(' ').map(Number));
      g.strokeStyle=color(c);g.lineWidth=home ? b : b*1.17+.005;
      g.stroke(p);if(dash)g.setLineDash([]);
    }
  }
  function rect(x,y,w,h,c='#f0ede4',r=0,s=edge,b=.034){
    const p=new Path2D();
    if(r)p.roundRect(x,y,w,h,r);else p.rect(x,y,w,h);
    stroke(p,s,b,c)
  }
  function ellipse(x,y,w,h,c,s='none',b=.017){
    const p=new Path2D();p.ellipse(x,y,w,h,0,0,PI*2);stroke(p,s,b,c);
  }
  function circle(x,y,r,c='#f0ede4',s=edge,b=.033){ellipse(x,y,r,r,c,s,b)}
  function path(d,s=edge,w=.035,f='none',dash=''){stroke(new Path2D(d),s,w,f,dash)}
  function type(x,y,name,size,face,c,ls=.065,rot=0,align='center'){
    start(x,y,rot,1/100);
    g.font=face.replace('@',size*100+'px');g.fillStyle=c;
    g.letterSpacing=ls*size*100+'px';g.textBaseline='middle';g.textAlign=align;
    g.fillText(name,ls*size*50,3*size);end()
  }
  function label(x,y,name,size=.69,cls='lbl',rot=0,c=''){
    const small=cls==='mono'||cls==='minor'||size<.5;
    if(portrait && size<.49)return;
    const compact=/PRIMARY|BEDROOM 3|DRESSING|OFFICE|WINE|GUEST 2|MEDIA/.test(name);
    const px=size*(portrait ? compact?1.21:1.48 : small?1.025:1.05);
    marks.push({x,y,name,size:px});
    const media=g;g=legends;
    type(x,y,name,px,small?'600 @ Arial,sans-serif':'600 @ "Helvetica Neue",Arial,sans-serif',c||ink,portrait?.029:small?.05:.076,rot);g=media;
  }
  const p={g,projected,start,end,symbol,use,label,type,path,rect,ellipse,circle,ink,teal,paper:stock,edge,oak,floor,furn:'#eee9df'};
  const model=draft(p);
  if(level!==0 || home)throw Error('Unbalanced drafting state');
  g=legends;inscription({...p,g},portrait);
  return {...model,plantings,box,canvas,notes,marks,symbols};
}
