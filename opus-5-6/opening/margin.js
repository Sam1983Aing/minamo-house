// Letterpress and a small ink pond live on the plan plane. Every distance
// and the scale bar are in metres and undergo exactly the house's projection.
export function inscription(p,portrait) {
  const {g,start,end,path,type,rect,circle,ink,paper}=p;
  const muted='#59594e', rule='#6c6d61', grey='#827e70';
  const mono='500 @ Menlo,"Courier New",monospace';
  function line(x,y,u,v,c=rule,t=.026){path('M'+x+' '+y+'L'+u+' '+v,c,t)}
  function dimension(x,y,steps,vertical=0,main=false) {
    start(x,y,vertical);
    const len=steps.reduce((a,b)=>a+b,0);
    line(-.26,0,len+.26,0,rule,main?.034:.022);
    let q=0;
    for(const n of [0,...steps]){
      if(n) type(q+n/2,-.46,n.toFixed(2)+(main?' m':''),main?.59:.52,mono,muted,.048);
      q+=n;
      line(q,-.255,q,.37,rule,.023);
      line(q-.128,.128,q+.128,-.128,muted,.043);
    }
    end();
  }
  dimension(0,-1.06,[9,16,4,9,6]);
  dimension(0,-2.64,[44],0,true);
  dimension(-1.06,32,[8,8,8,8],-90);
  dimension(-2.64,32,[32],-90,true);
  dimension(41,51.66,[10,8,3]);dimension(45.35,8,[24],90);
  dimension(60.62,32,[9],90);
  for(const [i,x] of [0,9,25,29,38,44].entries()) {
    path('M'+x+' -.39V-4.017',grey,.018,'none','.24 .14 .04 .14');
    circle(x,-4.28,.485,paper,muted,.035);
    type(x,-4.28,'ABCDEF'[i],.556,mono,ink,0)
  }
  for(const [i,y] of [0,8,16,24,32].entries()){
    path('M-.39 '+y+'H-4.017',grey,.018,'none','.24 .14 .04 .14');
    circle(-4.28,y,.485,paper,muted,.035);type(-4.28,y,String(i+1),.556,mono,ink,0)
  }

  function title(){
    minamoTitle(g);
    line(0,3.3,13.824,3.3,grey,.03);
  }
  function compass(){
    // Stay in unscaled plan metres even when the title moves on a phone.
    for(let j=0;j<5;j++)rect(j,5.14,1,.19,j%2?paper:ink,0,ink,.026);
    rect(5,5.14,5,.19,paper,0,ink,.026);
    for(const i of [0,1,5,10])type(i,6.025,i===10?'10 m':String(i),.488,mono,muted,.018);
    start(13.044,5.716);
    circle(0,0,.76,'none',grey,.019);
    line(-1,0,1,0,grey,.02);line(0,-1,0,1,grey,.02);
    path('M0 -1.04L-.389 .72L0 .475L.389 .72Z',ink,.027,paper);
    path('M0 -1.04L-.389 .72L0 .475Z','none',0,ink);
    type(0,-1.44,'N',.534,mono,ink,0);end()
  }
  if(portrait){
    start(8.85,-21.7,0,2.94);title();end();
    start(46.94,6.43);compass();end()
  }else{
    start(48.21,1.15);title();compass();end();
  }
  if(portrait)start(12.96,55.55,0,2.27);
  else start(48.38,16.1);
  pond(g);
  end();
}

// The mark and vignette are drawn once into the same plate as the dimensions.
const ink='#232522',paper='#f5f1e7';
function stroke(c,d,w=.03,s=ink,fill=''){
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(w){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
}
function emblem(c){
  c.save();c.translate(12.53,-.6);c.scale(1.23,1.23);
  c.strokeStyle=ink;c.lineWidth=.049;c.strokeRect(0,0,1,1);
  stroke(c,'M.13 .45Q.32 .25 .5 .45T.87 .45M.13 .66Q.32 .46 .5 .66T.87 .66',.052);
  c.restore();
}
function minamoTitle(c){
  c.save();c.lineCap=c.lineJoin='round';c.fillStyle=ink;c.textBaseline='middle';
  const name='Minamo House';
  c.scale(.01,.01);
  c.font='400 241px "Times New Roman",Georgia,serif';c.letterSpacing='-8px';
  const size=Math.min(244,241*1160/c.measureText(name).width);
  c.font='400 '+size+'px "Times New Roman",Georgia,serif';
  c.fillText(name,-5,6);
  c.font='500 54px "Helvetica Neue",Arial,sans-serif';c.letterSpacing='9px';
  c.fillText('GROUND FLOOR PLAN',2,215);
  c.font='500 68px "Hiragino Mincho ProN","Yu Mincho",serif';
  c.letterSpacing='6px';c.textAlign='right';c.fillText('1階平面図',1387,215);
  c.restore();emblem(c);
}
function pond(c){
  c.save();
  c.lineCap=c.lineJoin='round';
  let seed=18437;
  const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const a=(n,s=0)=>'rgba('+[32+s,34+s,31+s,n].join(',')+')';
  const ring=(x,y,w,h,k=.38)=>{
    for(let i=0;i<4;i++){
      c.beginPath();c.ellipse(x,y,w,h,0,i*1.571+.16*r(),i*1.571+1.36+r()*.11);
      c.strokeStyle=a(k*(.4+r()*.6));c.lineWidth=.012+r()*.022;c.stroke();
    }
  };
  function pool(){
    for(let i=0;i<220;i++){
      const v=r()*Math.PI*2,d=Math.sqrt(r()),x=7+5.99*Math.cos(v)*d,y=5.48+3.35*Math.sin(v)*d;
      const w=(1.33+r()**2*3.1)*(1-.6*d);
      c.fillStyle=a(.014+r()*.024);
      c.beginPath();c.ellipse(x,y,w,.048+.45*r()**3,0,0,Math.PI*2);c.fill();
    }
    for(let i=0;i<158;i++){
      const x=1+12*r(),y=3.08+r()*5;
      stroke(c,'M'+x+' '+y+'h'+(.07+r()*.85),.016+.068*r(),i%5?paper+'91':a(.18));
    }
  }
  function maple(x,y,size,t,alpha){
    c.save();c.translate(x,y);c.rotate(t);c.scale(size,size);
    for(let i=-3;i<=3;i++){
      c.save();c.rotate(i*.662);const l=(1-i*i*.074)*(.92+.2*r());
      c.scale(l,l);stroke(c,'M0 0L-.14 -.39L-.11 -.37L-.095 -.63L-.063 -.58L0 -1L.104 -.61L.072 -.64L.137 -.356L.117 -.38Z',0,null,a(alpha*(.6+.4*r())));
      c.restore();
    }
    stroke(c,'M0 0Q-.1 .18 0 .44',.024,a(alpha));c.restore();
  }
  function branch(){
    stroke(c,'M.67 .7Q2.4 1.83 4.31 1.57L6.55 2.16L8.5 2.13L6.3 2.25L4.15 1.76Q2.06 2.09 .81 .99Z',0,null,a(.87));
    for(const [x,y,angle,len] of [[1.11,1.13,.88,3.18],[2,1.62,-.41,2.7],[3,1.78,.56,3.18],[4.8,1.88,-.29,2.7],[6.61,2.21,.55,2.05],[7.97,2.12,-.1,2.41]]){
      c.save();c.translate(x,y);c.rotate(angle);
      stroke(c,'M0 0Q1 .29 '+len+' 0',.048,a(.81));
      for(let k=0;k<5;k++){
        const t=len*(.18+k*.197),off=(k%2?1:-1)*(.21+r()*.55);
        stroke(c,'M'+t+' .09l.36 '+off,.019,a(.77));
        maple(t+.415,.11+off,.31+r()*.42,k%2?2.22:.58,.52+r()*.44);
      }
      c.restore();
    }
  }
  // One curved koi, printed with the same ink as the topography.
  function koi(x,y,t,size){
    c.save();c.translate(x,y);c.rotate(t);c.scale(size,size);
    stroke(c,'M-.3 -.08Q-.24 -.52 .02 -.48L-.08 -.17L.11 .2Q-.04 .55 -.3 .39L-.24 .06Z',0,null,a(.45));
    stroke(c,'M.49 .15Q.99 .22 1.24 -.07Q1.25 .17 1.03 .31Q1.21 .33 1.31 .65Q1.07 .48 .79 .39Q.51 .26 .38 .26Z',0,null,a(.59));
    stroke(c,'M-.74 -.05C-.67 -.29 -.45 -.3 -.23 -.25C.18 -.19 .47 .24 .82 .29C.37 .4 .19 .12 -.24 .17Q-.57 .22 -.74 .03Z',.024,a(.81),paper);
    stroke(c,'M-.5 -.21Q-.24 -.36 -.18 -.17L-.26 .032L-.49 -.02Z M-.09 .14L-.12 -.17Q.13 -.1 .3 .09Q.21 .19 .08 .16Z M.36 .14L.65 .26L.4 .24Z',0,null,a(.84));
    for(let z of [-.136,.105]){c.fillStyle=ink;c.beginPath();c.arc(-.604,z,.038,0,Math.PI*2);c.fill()}
    c.restore();
  }
  function stones(){
    const slabs=SerraCourtPlan.crossing;
    for(let i=0;i<3;i++){
      const [x,y,w,d,h]=slabs[i],q=1.38+i*.49;
      c.save();c.translate(7.58+(x-25.45)*6.1,3.949+(y-20.31)*2.62+i*i*.122);c.scale(q,q);
      const v=w/2,m=d/2;
      // Taper each sawn edge toward the far bank. Broken horizontal
      // brush marks interrupt the reflection beneath the water line.
      for(let j=0;j<23;j++){
        const n=r()*v*2-v,o=m+.165+.266*r();
        stroke(c,'M'+n+' '+o+'h'+(r()*.41),.02+r()*.033,a(.047+.14*r()));
      }
      ring(0,.12,v*1.37,.354);ring(0,.12,v*1.62,.443,.23);
      stroke(c,'M'+(-v)+' '+m+'l.063 '+h+'h'+(w-.12)+'l.06 -'+h+'Z',0,null,a(.85));
      c.fillStyle=a(.87);c.beginPath();c.roundRect(-v,-m,w,d,.059);c.fill();
      const g=c.createLinearGradient(-v,-m,v,m);
      g.addColorStop(0,'#b2b1a9');g.addColorStop(.65,'#ceccc0');g.addColorStop(1,'#9c9b94');
      c.beginPath();c.moveTo(-v+.096,-m);c.lineTo(v-.096,-m);c.lineTo(v,m-.019);c.lineTo(-v,m-.019);c.closePath();
      c.fillStyle=g;c.fill();
      for(let k=0;k<144;k++){c.fillStyle=k%3?a(.217):paper+'78';c.fillRect(r()*(w-.084)-v+.048,r()*(d-.077)-m+.024,r()*.055,r()*.021)}
      c.restore();
    }
  }
  pool();stones();c.save();c.translate(0,.39);c.scale(.72,.77);branch();c.restore();
  ring(3.2,5.3,1.33,.442);ring(3.2,5.3,.95,.296);
  koi(3.04,5.27,-.484,1.03);koi(4.15,7.188,.465,.73);
  maple(11.317,4.416,.484,.84,.76);ring(11.265,4.6,1.084,.246);
  c.restore();
}
