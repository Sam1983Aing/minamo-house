// Silver reed. Draw once in sheet coordinates (origin at the upper left).
// Opaque channels store ink pressure, hammered leaf and kozo fibres.
(function(host){
  'use strict';
  const T=host.THREE;

  function create(compact){
    const w=compact?1024:1536,h=Math.round(w*.757);
    const sheet=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
    sheet.width=w;sheet.height=h;
    const g=sheet.getContext('2d'),rand=host.SerraEntry.random(29617);
    const dry=host.SerraEntry.random(554);
    const range=(a,b)=>a+(b-a)*rand();
    g.scale(w/1000,h/757);
    g.fillStyle='#008080';g.fillRect(0,0,1000,757);
    g.lineCap='round';

    // Crumpled silver catches the window along broken, angular ridges.
    // The narrow return beside a ridge faces away from the light.
    for(let i=0;i<1400;i++){
      const x=range(-12,1012),y=range(-12,769);
      const angle=rand()*Math.PI*2,L=range(5,37),k=range(.03,.34)*L;
      const dx=L*Math.cos(angle),dy=L*Math.sin(angle),a=k*Math.sin(angle),b=-k*Math.cos(angle);
      const shine=range(.043,.19);
      for(const side of [-1,1]){
        g.fillStyle=side>0?'#00fd80':'#000580';g.globalAlpha=shine;
        g.beginPath();g.moveTo(x,y);
        g.quadraticCurveTo(x+dx*.26+a*side,y+dy*.26+b*side,x+dx*.65+a*.6*side,y+dy*.65+b*.6*side);
        g.lineTo(x+dx,y+dy);g.lineTo(x+dx*.31+a*.28,y+dy*.31+b*.28);g.fill();
      }
      if(rand()<.39){
        g.strokeStyle='#00ff80';g.globalAlpha=shine*2.57;g.lineWidth=range(.6,3.3);
        g.beginPath();g.moveTo(x,y);
        g.lineTo(x+dx*.31+a*.28,y+dy*.31+b*.28);g.lineTo(x+dx,y+dy);g.stroke();
      }
    }
    // Two fibre lengths, laid at an angle that drifts with the pulp.
    for(let i=0;i<4100;i++){
      const x=range(-10,1010),y=range(-10,767);
      const angle=Math.sin(.024*x+.014*y)*.7+range(-.64,.64)+(i%2?1.56:0);
      const L=range(4,39)*(i<1600?1:.37),dx=L*Math.cos(angle),dy=L*Math.sin(angle);
      const arc=range(-.29,.29);
      g.globalAlpha=range(.12,.6);g.lineWidth=range(.58,2.7)*(i<1600?1:.55);
      g.strokeStyle=rand()<.72?'#0080ff':'#008008';
      g.beginPath();g.moveTo(x,y);
      g.quadraticCurveTo(x+dx*.4+dy*arc,y+dy*.4-dx*arc,x+dx,y+dy);g.stroke();
    }

    const black='#ff8080';
    // One brush gesture with a loaded belly and dry tip. The shaft can
    // keep its full root width. Separate hairs stray beyond both edges.
    function brush(x,y,u,v,X,Y,width,opacity,stem=false){
      const len=Math.hypot(X-x,Y-y)||1,nx=(y-Y)/len,ny=(X-x)/len;
      const steps=Math.min(55,Math.ceil(len/8)+5);
      function trace(side){
        for(let i=0;i<=steps;i++){
          const t=side<0?1-i/steps:i/steps,s=1-t;
          const pressure=stem?1-t*.69:Math.sin(Math.PI*t)*(.63+s*.88);
          const a=side*width*.434*pressure*range(.86,1.1);
          g.lineTo(s*s*x+2*t*s*u+t*t*X+a*nx,s*s*y+2*t*s*v+t*t*Y+a*ny);
        }
      }
      g.fillStyle=black;g.globalAlpha=opacity;
      g.beginPath();trace(1);trace(-1);g.closePath();g.fill();
      g.strokeStyle=black;g.globalAlpha=.13*opacity;g.lineWidth=1.36;g.stroke();
      if(width<3)return;
      for(let j=0;j<(width>8?5:2);j++){
        const trail=(j%2?1:-1)*range(.52,1.19)*width;
        const root=stem ? .35*trail : 0,last=range(-.16,.16)*width;
        g.lineWidth=range(.32,1.06);g.globalAlpha=opacity*range(.19,.58);
        g.beginPath();g.moveTo(x+nx*root,y+ny*root);
        g.quadraticCurveTo(u+nx*trail,v+ny*trail,X+nx*last,Y+ny*last);g.stroke();
      }
      if(width>6&&dry()>.23){
        g.strokeStyle='#008080';
        for(let i=0;i<4;i++){
          const d=width*(dry()-.5)*1.96;
          g.lineWidth=.37+1.04*dry();g.globalAlpha=.08+.37*dry();
          g.beginPath();g.moveTo(x,y);
          g.quadraticCurveTo(u+nx*d,v+ny*d,X,Y);g.stroke();
        }
        g.strokeStyle=black;
      }
    }

    // On a drooping plume the lower grains hang in longer clusters.
    // Split a few tips into separate awns and leave tiny pools of ink.
    function plume(x,y,u,v,X,Y,size,n){
      brush(x,y,u,v,X,Y,4.75*size,.96,true);
      for(const side of [-1,1]){
        for(let i=0;i<n;i++){
          const t=(i+rand()*.72)*.86/n,s=1-t;
          const a=s*s*x+2*s*t*u+t*t*X,b=s*s*y+2*s*t*v+t*t*Y;
          const dir=Math.atan2(s*(v-y)+t*(Y-v),s*(u-x)+t*(X-u));
          const angle=dir+(side<0?range(-.54,-.16):range(.57,1.06))*(1-.63*t);
          const L=size*range(52,93)*(1-.34*t)*(side<0 ? .66 : 1);
          const dx=L*Math.cos(angle),dy=L*Math.sin(angle);
          const bow=L*range(.079,.268),W=size*range(3.1,7.03);
          const midX=a+dx*.56,midY=b+dy*.47-bow;
          const endX=a+dx,endY=b+dy;
          brush(a,b,midX,midY,endX,endY,W,range(.57,.94));
          const strands=2+Math.floor(rand()*4);
          for(let j=0;j<strands;j++){
            const e=range(-.18,.18),l=range(.84,1.18);
            const qx=a+dx*l-dy*e,qy=b+dy*l+dx*e;
            g.globalAlpha=range(.31,.63);g.lineWidth=range(.43,1.53)*size;
            g.beginPath();g.moveTo(a,b);
            g.quadraticCurveTo(midX-dy*e*.39,midY+dx*e*.39+range(-3,3),qx,qy);g.stroke();
            if(rand()<.13){
              const r=range(1.09,2.97)*size;
              g.beginPath();g.ellipse(qx,qy,r*1.63,r*.79,angle+.34,0,Math.PI*2);g.fill();
            }
          }
        }
      }
    }

    // Stems and long blades drawn individually to leave open silver
    // between the lower bank and the moon.
    for(const path of [
      [15,796,28,444,190,213,8,.98],[65,800,106,472,269,313,6.1,.93],
      [166,793,238,520,400,404,8,.97],[281,787,362,567,467,486,4.4,.81],
      [259,796,448,617,590,588,6.2,.95],[274,798,423,647,543,691,4.2,.74]
    ])brush(...path,true);
    for(const path of [
      [21,618,149,420,0,195,13,.91],[14,516,43,253,137,174,6,.91],
      [11,637,42,337,233,321,16,.99],[36,624,157,363,387,455,11,.97],
      [113,710,194,490,294,374,7,.78],[185,760,250,467,463,487,19,1],
      [291,532,303,502,265,454,11,.97],[213,686,366,485,521,768,9,1],
      [315,755,449,568,592,784,10,.97],[173,725,330,633,477,690,14,.94],
      [294,755,411,636,652,724,7,.97],[387,546,398,509,451,496,4,.67],
      [348,677,352,586,452,569,8,.92],[335,684,379,570,456,596,7,.91],
      [487,594,572,595,612,668,4,.89],[82,723,161,549,179,406,4,.87]
    ])brush(...path);
    plume(190,213,305,37,421,86,1,12);
    plume(269,313,382,198,499,278,.93,10);
    plume(400,404,551,291,662,399,1.1,12);
    plume(467,486,526,466,578,512,.62,4);
    plume(590,588,699,565,797,671,.94,10);

    // Back wash first. Blades get taller at the very left edge, then
    // spread into low arches and broken seed clusters near the bottom.
    for(let i=0;i<94;i++){
      const t=rand(),x=t*337-24,y=range(747,824);
      const rise=(1-t)**1.55*range(76,360)+range(23,124);
      const reach=range(-.3,.58)*rise+t*range(-40,238);
      const X=x+reach,Y=y-rise;
      const weight=i<22?range(.3,.58):range(.66,1);
      const u=x+reach*.13+range(-59,42),v=Y+range(-.46,.42)*rise;
      brush(x,y,u,v,X,Y,range(2,16),weight);
      if(i%3===0){
        for(let j=0;j<4;j++){
          const s=j*.055,a=x*s*s+u*2*s*(1-s)+X*(1-s)**2,b=y*s*s+v*2*s*(1-s)+Y*(1-s)**2;
          const dx=range(-31,37),dy=range(-53,-7);
          brush(a,b,a+dx*.39,b+dy,a+dx,b+dy,range(.62,4.9),weight*.92);
        }
      }
    }
    // Sharp flicks of a second pass. A few grains hang below the arc
    // while others double back, with a loose bead at the very end.
    for(const path of [
      [18,529,0,363,24,318,3,.91],[-10,369,89,553,34,650,6,.87],
      [9,572,26,453,54,417,4,.9],[60,323,89,209,139,174,9,.94],
      [61,686,142,428,107,442,5,.84],[58,715,209,443,261,443,7,.91],
      [76,743,199,487,258,509,5,.78],[58,766,227,518,292,548,8,.83],
      [95,748,229,519,257,480,11,.87],[157,765,189,598,250,579,16,.92],
      [228,780,253,638,343,631,19,.94],[252,778,316,612,409,616,13,.95],
      [275,771,355,640,443,660,12,.9],[277,770,408,670,454,685,14,.92],
      [364,636,436,621,523,780,7,.9],[360,704,404,660,496,694,11,.94],
      [431,770,537,644,610,712,4,.93],[272,754,320,682,396,753,7,.89],
      [413,542,385,522,366,518,4,.87],[383,592,341,572,328,541,4,.84],
      [194,211,237,175,274,204,8,.82],[204,196,270,145,307,185,8,.92],
      [226,171,272,110,351,152,7,.82],[243,152,291,111,322,124,5,.88],
      [272,310,341,250,395,310,8,.79],[279,306,305,301,342,328,5,.84],
      [399,404,452,372,495,423,9,.79],[409,398,467,365,526,405,8,.82],
      [466,364,514,347,558,388,7,.87],[593,587,624,588,646,623,4,.95]
    ])brush(...path);
    for(const [x,y,angle] of [[275,205,.37],[308,185,.52],[352,153,.24],[426,86,.57],[397,313,1],
      [501,285,.52],[494,423,.7],[508,430,.6],[529,407,.41],[666,405,.76],[578,512,.62],
      [611,670,.84],[650,724,.41],[797,678,.73]]){
      g.globalAlpha=range(.67,.91);g.beginPath();
      g.ellipse(x,y,range(2.4,5.2),range(1.2,2.4),angle,0,Math.PI*2);g.fill();
    }
    const tex=new T.CanvasTexture(sheet);
    tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
    tex.generateMipmaps=true;tex.anisotropy=4;
    return tex;
  }

  const shader=`
    vec3 silverReed(vec2 uv,vec3 N,vec3 V){
      vec2 q=uv*vec2(2.06,1.56);
      vec4 pulp=f(q*.76+.38),tooth=f(q*3.63);
      vec3 sheet=texture2D(painting,uv+.00132*(tooth.rg-.5)).rgb;
      float foil=sheet.g-.5,fibre=sheet.b-.5;
      float grain=1.13*foil+.83*fibre+.41*(pulp.g-.5)+.224*(tooth.g-.5);
      // Raking window light and the amber bounce off the upholstered bed.
      float rake=1.-sat(dot(N,V));
      float shine=blob((uv-vec2(.106,.795))/vec2(.247,.207));
      float glow=blob((uv-vec2(.852,.024))/vec2(.312,.265));
      vec3 leaf=mix(vec3(.168,.096,.052),vec3(.414,.239,.144),1.-uv.y);
      leaf+=vec3(.204,.191,.178)*shine*(.92+.49*rake);
      leaf+=vec3(.19,.088,.043)*glow;
      leaf*=max(.36,1.+grain*(.94+.37*rake+.37*shine));
      // A disc of pale leaf, with a narrow burnished edge.
      float radius=length(q-vec2(1.544,1.149))-.299;
      float px=max(.001,fwidth(radius));
      vec3 moon=vec3(.869,.399,.209)*max(.41,1.+2.24*grain+.66*(pulp.r-.5)-.85*(uv.x-.75));
      moon+=vec3(.31,.146,.077)*edge(radius,.0037);
      leaf=mix(leaf,moon,1.-smoothstep(-px*.64,px*.64,radius));
      // Wick into the adjacent fibres without filling gaps between awns.
      float ink=sat(sheet.r+sheet.r*(1.-sheet.r)*(1.8*fibre+.61*(tooth.b-.5)));
      vec3 carbon=vec3(.026,.018,.011)*(1.+.48*(pulp.r-.5)+.47*(tooth.g-.5));
      return mix(leaf,carbon,1.-pow(1.-ink,1.68));
    }
  `;
  host.SerraReeds={create,shader};
})(globalThis);
