// Single material for the guest wing. Stock numbers match guest-wing.js.
// All coordinates are metres. The projector and weave are generated locally.
(function(host){
  'use strict';
  const T=host.THREE;
  const vertexShader=`
    attribute vec4 stock;
    varying vec4 tag;
    varying vec3 p,n;
    void main(){
      p=position; n=normal; tag=stock;
      // Planted specimens reuse arrival geometry with their own transforms.
      if(position.z<7.7 && position.x>0. && (stock.x==11. || stock.x==13.)){
        p=(modelMatrix*vec4(position,1.)).xyz+vec3(30.,0.,24.);
        n=mat3(modelMatrix)*normal;
        if(stock.x==13.)tag.x=22.;
      }
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`;
  const suite=host.SerraGuestPlan;
  const {mirror, tray, dish, alcove}=suite;
  const sun=suite.sun,castX=1/sun.rise,castZ=sun.forward/sun.rise;
  const footprint=([x,z,w,d])=>`vec2(${x},${z}),vec2(${w/2},${d/2})`;
  const [rearCase,frontCase,lumbarCase]=suite.pillowCases.map(d=>`vec2(${d.join(',')})`);
  const fragmentShader=`
    varying vec4 tag;
    varying vec3 p,n;
    uniform sampler2D field,yarn,depthMap,painting,boughs,pine;
    uniform float cut,phase,doorPhase;
    uniform vec3 survey;
    uniform vec4 curtainStops;
    const vec2 beam=vec2(${sun.forward},${sun.rise});
    ${host.SerraSurvey.field}
    ${host.SerraRock.glsl}
    float S(float t){return smoothstep(0.,1.,t);}
    float sq(float t){return t*t;}
    float sat(float t){return clamp(t,0.,1.);}
    float h(float t){return fract(sin(t*147.29+1.59)*1719.43);}
    vec4 f(vec2 q){return texture2D(field,q);}
    float blob(vec2 q){return exp(-dot(q,q));}
    float mask(float x,float r,float feather){return 1.-smoothstep(r-feather,r+feather,abs(x));}
    float edge(float d,float w){float fw=max(.0003,fwidth(d)*.63);return mask(d,w,fw)*min(1.,w/fw);}
    float fall(float d,float w){return exp(-max(0.,d)/w);}
    float dBox(vec2 v,vec2 size){vec2 r=abs(v)-size;return length(max(r,vec2(0)))+min(max(r.x,r.y),0.);}
    vec2 uv(vec3 N){return abs(N.y)>.65?p.xz:abs(N.z)>.63?p.xy:p.zy;}
    // Integrate a physical joint over the footprint of one pixel. Measure
    // before folding the coordinates, including at staggered end joints.
    float boardLine(float d,float r,float pixel){
      return sat((r+.5*pixel-d)/pixel)-sat((.5*pixel-r-d)/pixel);
    }
    ${host.SerraGrain}
    ${host.SerraCedarCourse}
    vec3 silverBoards(float k,vec3 V){
      bool cedar=k<1.5;
      vec2 size=cedar?vec2(4.,.124):vec2(2.78,.182);
      vec2 cell=p.xz/size;
      float strip=floor(cell.y);
      cell.x+=h(strip)*2.1;
      float seed=h(strip+floor(cell.x)*.13);
      vec2 uv=(fract(cell)-.5)*size;
      vec2 dist=size*.5-abs(uv);
      vec2 pixel=max(vec2(.00015),fwidth(p.xz));
      float seam=cedar?.00176:.00091;
      float shade=max(boardLine(dist.x,.004,.006+pixel.x),boardLine(dist.y,.004,.006+pixel.y));
      float joint=max(boardLine(dist.x,seam,pixel.x),boardLine(dist.y,seam,pixel.y));
      float arris=max(boardLine(dist.x,seam+.0012,pixel.x),boardLine(dist.y,seam+.0012,pixel.y))-joint;
      // Cut successive boards from different depths. Long sweeps in
      // the fibre follow the same pith drift as the darker growth rings.
      vec2 shift=vec2(seed,seed*.73);
      vec4 slow=f(p.xz*vec2(.108,.824)+shift);
      vec4 streak=f(p.xz*vec2(.219,4.82)+shift);
      float drift=.016*(slow.r-.5)+.0022*(streak.r-.5);
      float v=uv.y+drift;
      float radius=length(vec2(v+.225*(seed-.43),.075+.086*seed+.009*(slow.b-.5)));
      float rings=radius*(cedar?169.:204.)+.71*streak.r+.41*slow.g;
      float phase=.5+.5*cos((rings-.84)*6.283185);
      float keep=1.-smoothstep(.036,.309,fwidth(rings));
      float late=(sq(phase)-.375)*keep;
      vec4 hair=f(vec2(p.x*.508,v*10.3)+shift);
      float fibre=(hair.g-.5)*(1.-smoothstep(.13,.65,pixel.y*330.));
      float pore=smoothstep(.619,.804,hair.r)*S((hair.b-.28)*2.15);
      pore*=1.-smoothstep(.14,.75,pixel.y*128.);
      float raw=.914+.168*seed+.293*(slow.g-.5)+.42*(streak.g-.5);
      raw+=.282*fibre-.151*pore-.133*late;
      if(!cedar){
        // The oak of the bedrooms is looked at from a metre and a half: every board gets its own cut of the log, with
        // rings that end in a clean line, open pores and fibres, in place of long soft streaks.
        vec2 cut=boardGrain(vec2(p.x+seed*37.,uv.y+.31*(seed-.5)),seed*13.+strip*.37);
        raw=.914+.150*seed+.17*(slow.g-.5)+.15*(streak.g-.5)+.055+.72*cut.x;
      }
      vec3 colour=cedar?vec3(.341,.182,.093):vec3(.317,.198,.135);
      if(!cedar){
        // Satin reflection of the west window. Scatter the image in
        // proportion to travel, roughen at vessels, keep the bevel dry.
        float grainSlope=(hair.b-.5)*(1.-smoothstep(.06,.21,pixel.y*128.));
        vec3 R=reflect(-V,normalize(vec3(0.,1.,.072*grainSlope)));
        vec2 hit=p.zy-R.zy*(p.x-${sun.frameX})/min(-.001,R.x);
        vec2 mid=vec2(survey.y<16.?12.:${(suite.glass[0]+suite.glass[1])/2},1.78);
        float rough=.497+.147*pore+.083*late+.064*(streak.g-.5);
        float blur=.11+rough*.45*p.x;
        float glint=mask(hit.x-mid.x,2.65,blur)*mask(hit.y-mid.y,1.6,blur);
        glint*=S(-R.x*2.2)*(.72+.28*S((hit.y-.46)*1.31));
        float fresnel=.034+.13*pow(1.-sat(V.y),4.);
        colour+=vec3(.74,.745,.711)*glint*fresnel*(1.44-1.44*rough);
      }
      return colour*max(.12,raw-(cedar?.36:.263)*joint+.064*arris-(cedar?.133:.091)*shade);
    }
    // Hand-thrown stoneware in an iron collar. A single glaze break
    // marks the turned foot, regardless of the viewer's angle.
    vec3 wallPot(vec3 N,vec3 V){
      vec3 v=p-vec3(${suite.indigo.vase[0]},1.281,${suite.indigo.vase[1]});
      float a=atan(v.z,v.x);
      vec2 q=vec2(v.x+v.z*.55,v.y);
      vec4 specks=f(q*10.36);
      vec4 off=f(q*2.77);
      float y=v.y+.0023*off.r+.0011*sin(a*4.+16.*v.y);
      float lathe=sin(y*966.)*(1.-smoothstep(.16,.74,158.*fwidth(y)));
      float oil=.794+.302*off.g+.119*(specks.r-.5)+.014*lathe;
      float iron=smoothstep(.684,.801,specks.b);
      float ash=smoothstep(.064,.069,y)*(1.-.38*smoothstep(.358,.363,y));
      vec3 c=mix(vec3(.091,.057,.035),vec3(.647,.616,.525),ash);
      float face=dot(v.xz,N.xz);
      float interior=(1.-smoothstep(-.012,.005,face))*smoothstep(.23,.3,v.y);
      float lip=fall(abs(v.y-.187),.018)+fall(abs(v.y-.161),.014);
      float occlusion=(1.-.74*interior)*(1.-.314*lip)*(.91+.09*N.z);
      c*=oil*occlusion*(1.-.806*iron);
      vec3 R=reflect(-V,N);
      float gloss=pow(sat(dot(R,normalize(vec3(-.923,.125,.365)))),22.);
      c+=.211*gloss*ash*occlusion*vec3(.781,.842,.926);
      return c;
    }
    // The moon is pigment on the spun yarn. It inherits the folds,
    // wear, light, pucker and glancing sheen of the blue ground.
    vec3 moonWeave(vec3 N,vec3 V){
      vec2 st=tag.zw;
      vec2 q=st-vec2(.403,.734);
      vec2 sel=abs(st-vec2(.403,1.0525));
      float margin=.403-sel.x,rod=1.0525-sel.y;
      vec4 woven=texture2D(yarn,st/.0384);
      vec4 cloud=f(st*vec2(1.14,1.72));
      vec4 threads=f(st*vec2(13.2,.842));
      vec4 knots=f(st*vec2(1.63,29.2));
      float spun=(woven.r-.605)*.88+.55*(woven.g-.5);
      // A fine discontinuous running stitch along the folded selvedge.
      vec2 stitch=vec2(margin-.017,rod-.037);
      float seam=min(abs(stitch.x),abs(stitch.y));
      float at=abs(stitch.x)<abs(stitch.y)?st.y:st.x;
      float arc=sat(1.-sq((fract(at/.0058)-.5)/.37));
      float t=edge(seam,.00078)*arc;
      float hem=mask(margin,.017,.003)+mask(rod,.039,.004);
      float ridge=edge(seam,.0022);
      float warp=.773*(threads.g-.5)+.712*(knots.g-.5);
      float light=.837+.3*cloud.r+warp+spun;
      float pigment=mask(length(q)+.003*(knots.a-.5),.26,.0012+.45*length(fwidth(q)));
      vec3 dye=vec3(.028,.039,.062);
      dye=mix(dye,vec3(.468,.429,.341)*(.913+.6*(cloud.b-.5)),pigment);
      dye*=light*(1.+.19*hem-.25*ridge+.16*(1.-sat(rod/.016)));
      dye+=.052*t;
      float fuzz=.027*pow(1.-sat(dot(N,V)),2.);
      return max(dye,vec3(.002))+vec3(.68,.81,1.)*fuzz;
    }
    // A silver pigment wash on deep indigo. The mask carries the brush
    // coverage only. Change the burnished glint as the eye crosses the wall.
    vec3 silverBamboo(vec3 N,vec3 V){
      vec2 q=vec2(p.z,3.578-p.y);
      vec2 xy=(q-vec2(9.225,0.))/vec2(6.487,2.474);
      vec4 rag=f(q*vec2(.317,.282));
      vec4 ground=f(q*2.52);
      vec4 tooth=f(q*15.71);
      vec2 bleed=(.00168*(ground.gr-.5)+.00136*(tooth.gr-.5))/vec2(6.487,2.474);
      float coverage=texture2D(painting,xy+bleed).r;
      coverage*=smoothstep(.0,.017,xy.x)*(1.-smoothstep(.985,1.,xy.x))*mask(xy.y-.5,.506,.011);
      float mica=.91+.392*(ground.g-.5)+.462*(tooth.r-.5);
      float stipple=1.-.396*smoothstep(.652,.79,tooth.b);
      vec3 R=reflect(-V,normalize(N+vec3(0.,.18*(ground.r-.5),.212*(ground.b-.5))));
      float sheen=mask(R.z+.028,.341,.276)*mask(R.y-.04,.315,.237);
      float polished=pow(sat(dot(V,N)),6.);
      float dust=1.+.51*(rag.b-.5)+.33*(ground.r-.5)+.282*(tooth.a-.5);
      vec3 ink=vec3(.024,.034,.057)*dust;
      vec3 leaf=vec3(.529,.50,.454)*mica*stipple+vec3(.179,.185,.206)*sheen*polished;
      return mix(ink,leaf,pow(coverage,1.31));
    }
    // The dressed front, end cut and roundover all sample the same
    // length of walnut. Fade each mark at its own screen footprint.
    vec3 darkBoard(vec3 N,vec3 V){
      vec2 q=vec2(p.z,p.y+.39*(p.x-8.78));
      vec4 sawn=f(q*vec2(.102,.722));
      vec4 shift=f(q*vec2(.281,2.12));
      float u=q.y+.046*(sawn.g-.5)+.006*(shift.r-.5);
      float ring=length(vec2(u+.165,.124+.016*sawn.b))*219.+.772*shift.b;
      float late=sq(.5+.5*cos(6.283185*ring))-.375;
      late*=1.-smoothstep(.115,.46,fwidth(ring));
      float cut=pow(abs(N.z),6.);
      vec2 poreUV=mix(vec2(q.x*.41,u*6.8),p.xy*5.,cut);
      vec4 vessels=f(poreUV);
      float fade=1.-smoothstep(.012,.095,length(fwidth(poreUV)));
      float pores=smoothstep(.597,.798,vessels.r)*fade;
      float streak=(vessels.g-.5)*fade;
      float rough=.485+pores*.168+late*.092+cut*.148;
      float shade=.956+.51*(sawn.g-.5)+.446*(shift.r-.5)+.491*streak-.238*pores-.287*late;
      vec3 dir=normalize(N+vec3(0.,.09*streak-.052*pores,0.));
      vec3 R=reflect(-V,dir);
      vec2 hit=p.zy-R.zy*(p.x-.103)/min(-.01,R.x);
      float sky=mask(hit.x-12.,2.44,1.86)*mask(hit.y-1.81,1.73,1.35)*S(-R.x*4.);
      float gloss=.023*sky+.018*pow(1.-sat(dot(dir,V)),4.);
      return vec3(.071,.042,.027)*shade*(1.-.12*cut)+gloss*(1.-rough)*vec3(1.,.946,.876);
    }
    vec3 wood(float id,vec3 N){
      float tile=id;
      vec2 q=id>=3.?vec2(p.z,p.y+p.x*.062):id>=2.?vec2(p.y,p.x+.65*p.z):
        vec2(p.x+p.z*.07,p.y+.76*p.z);
      vec4 A=f(q*vec2(.072,.42)+tile);
      vec4 B=f(q*vec2(.245,3.9)+tile);
      float across=q.y+.024*(A.x-.5)+.0038*(B.g-.5);
      float ring=across*81.+.75*A.z+.5*B.x;
      float fade=1.-smoothstep(.13,.62,fwidth(ring));
      float detail=.037*sin(6.283*ring)*fade+.18*(B.g-.5)+.17*(A.y-.5);
      vec2 fine=vec2(q.x*.327,across*12.6);
      detail=.62*boardGrain(vec2(q.x,q.y+.024*(A.x-.5)),floor(tile*13.)*.37).x+.10*(B.g-.5)+.15*(A.y-.5);
      detail+=.12*(f(fine).b-.5)*(1.-S(fwidth(fine.y)*8.));
      float endGrain=id>=3.?abs(N.z):id>=2.?abs(N.y):abs(N.x);
      // Where a board is cut across, its staves show their growth rings as short arcs, each from a heart of its own.
      // (Evenly spaced circles stood here, and a bed platform looked as if it were edged in rattan.)
      endGrain=S((endGrain-.55)*4.);
      if(endGrain>.01){
        vec2 cutAt=id>=3.?p.xy:id>=2.?p.xz:p.zy;
        float stave=cutAt.x/.131+tile*3.7,own=floor(stave),lie=fract(sin(own*91.7+tile*13.)*4375.5),lie2=fract(sin(own*57.3+3.1)*9137.7);
        vec2 heart=vec2((fract(stave)-.5)*.131-(lie-.5)*.17,(lie2>.5?1.:-1.)*(mod(cutAt.y,.4)-.18)+.06+.10*lie);
        float year=length(heart)/(.0040+.0025*lie2);
        year+=.55*sin(year*.73+own)+.28*(A.x-.5);
        float wide=fwidth(year),late=smoothstep(.42,.93,fract(year))*(1.-smoothstep(.93,1.,fract(year)));
        float arcs=mix(.27,late,1.-smoothstep(.30,.85,wide));
        float glued=1.-smoothstep(.004,.010+fwidth(stave),abs(fract(stave+.5)-.5));
        detail=mix(detail,.05-.26*arcs+.05*(lie-.5)-.10*glued-.07,endGrain);
      }
      vec3 stain=id>=2.?vec3(.432,.265,.149):id>=1.?vec3(.49,.301,.148):vec3(.064,.036,.021);
      if(survey.y>16.&&id>=2.8)stain=vec3(.074,.046,.032);
      if(id>=3.)stain=id<4.?vec3(.077,.048,.031):vec3(.495,.287,.151);
      if(survey.y<16.&&id<3.&&id>=1.)stain=id<2.?vec3(.547,.34,.201):vec3(.458,.243,.124);
      return stain*(.84+.32*fract(id)+detail*1.81);
    }
    // Local coordinates of two opposed low chairs, 55 and 125 degrees.
    vec2 seatPlane(){
      vec2 v=p.xz-vec2(${suite.chairX},${suite.teaZ});
      v.y=abs(v.y)-.984;
      return mat2(.573576,-.819152,-.819152,-.573576)*v;
    }
    vec3 teaWood(float id){
      vec2 l=seatPlane();
      vec2 q=id>.56?vec2(l.y,p.y+.11*l.x):vec2(l.x,p.y+.38*l.y);
      vec4 annual=f(q*vec2(.37,3.74)+id*2.);
      vec4 curls=f(vec2(q.x*.562,7.38*q.y+.077*annual.r));
      float pore=smoothstep(.52,.79,curls.g);
      float oil=.788+.447*annual.g+.219*(curls.r-.5)-.137*pore;
      return vec3(.072,.041,.024)*oil;
    }
    // Sedimentary bands run around the entire drum. The pores are
    // picked out at the shoulder, and fill with stone dust on the top.
    vec3 teaDrum(vec3 N,vec3 V){
      vec2 v=p.xz-vec2(${suite.tableX},${suite.teaZ});
      vec4 bank=f(v*vec2(.671,.502));
      float bed=p.y+.022*bank.r+.012*v.y+.004*v.x;
      vec4 vein=f(vec2(v.x*.56+v.y*.29,bed*6.2));
      vec4 fine=f(vec2(v.x*1.81-v.y*1.18,bed*14.3));
      vec4 chips=f(v*2.86+p.y*vec2(1.85,3.14));
      float top=S(abs(N.y));
      float layer=.32*(vein.r-.5)+.181*(fine.g-.5);
      float pits=smoothstep(.663,.86,chips.g)*S((fine.b-.28)*4.);
      float stone=.94+.137*bank.b+.216*(chips.r-.5)-pits*(.36-.256*top);
      stone+=mix(layer,.237*(chips.g-.5),top);
      stone*=1.-.5*fall(p.y-.056,.031);
      return vec3(.553,.428,.301)*stone+.023*top*sq(1.-sat(dot(N,V)));
    }
    // Oatmeal loop pile, indigo canvas, slate twill and natural wool.
    // Keep the stitch spacing in metres as the camera crosses the carpet.
    vec3 bayTextile(float k,float id,vec3 N,vec3 V){
      vec2 q=k==30.?tag.zw:k==31.?p.xz:uv(N);
      vec4 grain=f(q*vec2(3.05,6.3));
      vec4 fluff=f(q*26.3);
      vec3 cloth=texture2D(yarn,q/(k==31.?.142:k==28.?.089:k==29.?.0384:.0624)).rgb;
      float nap=cloth.x-.605;
      float fleck=fluff.g-.5;
      float fold=pow(1.-sat(dot(N,V)),3.);
      vec3 colour;
      if(k==28.){
        // Shade the seat welt. Pick out the coarse knops
        // with a second field at a different scale from the twill.
        colour=id>1.?vec3(.653,.536,.421):vec3(.678,.561,.446);
        if(id>1.7)colour=vec3(.481,.395,.289);
        if(id<.6)colour*=.64+.217*grain.g;
        float loops=smoothstep(.53,.76,fluff.b);
        colour*=1.003+.382*nap+.507*fleck+.264*(grain.g-.5)-.241*loops;
        float row=id>1.?abs(p.y-.354):abs(p.y-.265);
        colour*=1.-.156*edge(row,.0022)+.083*edge(row-.007,.0014);
        colour+=.056*fold;
      }else if(k==29.){
        colour=vec3(.021,.041,.082)*(.897+.411*nap+.34*fleck+.21*grain.g);
        float seam=abs(abs(p.x-2.538)-1.415);
        float wear=pow(sat(1.-abs(N.x)),3.);
        float tuft=sin(p.x*287.);
        colour*=1.+(.094*tuft+.22*fleck)*(1.-smoothstep(.002,.014,fwidth(p.x)));
        colour+=wear*vec3(.006,.009,.013);
        float stripe=abs(abs(p.x-2.538)-1.291);
        colour*=1.-.41*edge(seam-.005,.0016);
        colour+=vec3(.235,.178,.104)*(edge(stripe,.004)+.54*edge(stripe-.013,.002));
        colour+=vec3(.033,.041,.049)*fold;
      }else if(k==30.){
        float selvedge=min(min(q.x,.791-q.x),min(q.y,.865113-q.y));
        float weft=sin(q.y*314.)*(1.-smoothstep(.003,.012,fwidth(q.y)));
        float stripe=.69*edge(selvedge-.016,.003)+.36*edge(selvedge-.034,.0017);
        float hem=edge(selvedge-.005,.003);
        vec3 ink=vec3(.051,.079,.124);
        colour=mix(ink,vec3(.319,.312,.291),stripe);
        colour*=1.012+.564*nap+.058*weft+.29*fleck+.274*(grain.r-.5)-.34*hem;
        colour+=vec3(.021,.026,.031)*fold;
      }else{
        float d=-dBox(p.xz-${footprint(suite.indigo.rug)});
        float band=edge(d-.083,.006)+.61*edge(d-.057,.002);
        float edgeYarn=mask(d,.022,.002);
        float rope=(1.-smoothstep(.001,.004,length(fwidth(q))))*sin(1388.*(q.x+q.y));
        colour=vec3(.417,.355,.287);
        colour*=1.+.655*nap+.533*fleck+.48*(grain.b-.5)+.165*(f(q*2.1).r-.5);
        colour*=1.-.32*band-.19*edge(d-.023,.002)-(.27+.14*rope)*edgeYarn;
        colour+=.054*fold;
      }
      return colour;
    }
    vec3 teaware(vec3 base,float k,vec3 N,vec3 V){
      bool silver=survey.y>16.;
      vec2 spot=p.xz-(silver?vec2(${suite.tableX},${suite.teaZ}):vec2(${suite.indigo.tea.slice(0,2).join(',')}));
      float h=p.y-(silver?${suite.rugTop+.44}:.524);
      vec3 R=reflect(-V,N);
      vec2 o=p.zy-R.zy*(p.x-${sun.frameX})/min(-.001,R.x);
      o.x-=silver?${(suite.glass[0]+suite.glass[1])/2}:12.;
      float gloss=k==10.?.44:.226;
      float pane=mask(o.x,2.5,gloss*1.88)*mask(o.y-1.773,1.63,gloss*1.42)*S(-R.x*3.);
      pane*=.57+.43*S((o.y-.35)*.77);
      pane*=1.-.82*mask(abs(o.x)-1.0525,.071,.92*gloss);
      float fresnel=pow(1.-sat(dot(N,V)),3.);
      vec4 grit=f((spot+vec2(h,h*.71))*17.4);
      float shade=.51+.49*S((h-.001)*71.);
      if(k==10.){
        // Restrained rows of projection dots, below the fitted lid.
        vec2 v=spot+vec2(.074,0.);
        float ring=1.;
        if(abs(tag.y-1.12)<.01&&h>.022&&h<.102){
          vec2 row=vec2(atan(v.y,v.x)*10.185916,h*118.);
          vec2 st=fract(row+vec2(.5*mod(floor(row.y),2.),0.))-.5;
          float dotMask=1.-smoothstep(.147,.34,length(st));
          float clear=1.-smoothstep(.41,1.26,max(fwidth(row.x),fwidth(row.y)));
          ring+=dotMask*clear*(.17-1.36*st.y+.27*st.x);
        }
        base=vec3(.034,.023,.019)*ring*(.829+.295*grit.g);
        if(tag.y>1.4&&tag.y<1.42)base*=.62;
        base*=1.-.49*fall(abs(h-.121),.0037);
        base+=vec3(.035,.031,.027)*pane*(.73+.41*grit.b)*ring;
        base+=vec3(.032,.021,.012)*fresnel;
      }else if(k==15.){
        base*=vec3(.984,.966,.933)*(.911+.164*grit.r);
        base*=1.-.2*fall(abs(h-.053),.0035)*mask(length(vec2(spot.x-.098,abs(spot.y)-.118)),.045,.002);
        base+=vec3(.255,.259,.226)*pane+vec3(.074,.068,.056)*fresnel;
      }else{
        float outer=S((length(vec2(spot.x-.098,abs(spot.y)-.118))-.032)*86.);
        base=vec3(.087,.027,.004)*(1.-.27*outer);
        base+=vec3(.089,.092,.078)*pane*(.11+.13*outer)+fresnel*.013;
      }
      return base*shade;
    }
    // Flyleaf coordinates are measured on the open book, even at the spine.
    // A two-tone study of the west hills faces a ruled writing page.
    vec3 journal(float id,float u,float v,vec3 N){
      vec4 fibre=f(uv(N)*14.6);
      vec3 paper=vec3(.708,.633,.493)*(.887+.208*fibre.b);
      if(id<4.5){
        if(id>2.5){
          vec3 cover=id>3.5?vec3(.159,.095,.054):vec3(.072,.087,.083);
          return cover*(.811+.413*fibre.g);
        }
        float fade=1.-smoothstep(.00051,.00152,fwidth(p.y));
        paper*=.881+.046*fade*cos(4892.*p.y);
        return paper;
      }
      vec2 q=vec2(u*.177,v);
      float fade=1.-smoothstep(.0021,.008,fwidth(v));
      float leaf=mask(u-.502,.382,.0009)*mask(v,.081,.001);
      if(id<5.5){
        vec2 page=vec2(1.-u,v/.162);
        float ridge=.026*sin(8.6*page.x)+.017*sin(29.*page.x);
        float slope=.39*page.x-.25+ridge;
        vec4 rock=f(vec2(page.x*1.78+.51,v*3.9));
        vec4 ink=f(vec2(page.x*3.72,v*15.4));
        slope+=.192*(rock.r-.5)+.111*(ink.g-.5);
        float farSide=S((page.y-slope+.162)*39.);
        float nearSide=S((page.y+slope*.68-.142+.177*(ink.r-.5))*43.);
        float moon=mask(length(q-vec2(.058,-.047)),.0132,.0007);
        vec3 colour=paper*(1.-.339*farSide*(.61+.55*rock.g));
        colour=mix(colour,vec3(.074,.069,.053)*(.7+ink.r),nearSide*.887);
        colour=mix(colour,vec3(.526,.136,.044),moon*.893);
        paper=mix(paper,colour,leaf);
      }else{
        float ruled=boardLine(abs(fract(v/.009+.5)-.5)*.009,.00022,max(.0001,fwidth(v)));
        paper*=1.-.315*leaf*ruled*fade;
        vec2 pen=vec2(q.x-.121,q.y+.003);
        float gap=length(vec2(pen.x,max(0.,abs(pen.y)-.071)));
        paper*=1.-.59*fall(gap-.004,.0037);
      }
      return paper*(1.-.445*fall(q.x,.008));
    }
    vec3 cloth(float k,float id,vec3 N,vec3 V,bool tea){
      bool quilt=k>17.5&&k<19.5,rug=k>8.5&&k<9.5,straw=k>13.5&&k<14.5;
      bool pillow=tea&&k==8.&&(abs(id-.47)<.001||abs(id-.81)<.001||abs(id-3.24)<.001);
      bool panel=tea&&k==8.&&abs(id-.26)<.001;
      vec2 q=quilt||pillow?tag.zw:uv(N);
      vec3 c=vec3(.764,.659,.514);
      if(id>=1.&&id<2.||k>18.5&&k<19.5)c=tea?vec3(.238,.239,.137):vec3(.047,.086,.135);
      if(k==8.&&id<1.)c*=id<.6?vec3(.92,.90,.87):vec3(1.025,1.01,.96);
      if(!tea){
        // Indigo is woven with a lighter weft. Reserve the welts for
        // the edges, leaving the ecru ground predominantly unmarked.
        if(k==19.||id>=1.&&id<2.){
          c=vec3(.034,.048,.073);
          if(k==8.){
            vec2 t=abs(fract(p.zy/.04)-.5)*.04;
            c*=.91+.29*edge(min(t.x,t.y),.0019);
          }
        }else if(id<1.)c*=vec3(1.027,.99,1.024);
      }
      if(id>3.)c=vec3(.066,.059,.051);
      if(k>19.5)c*=.67;
      if(rug)c=vec3(.54,.429,.312);
      if(straw)c=vec3(.588,.45,.251);
      vec2 threadQ=q/(rug?.202:straw?.091:k>18.5?.0624:.0384);
      vec3 yarns=texture2D(yarn,threadQ).rgb;
      float value=1.+(yarns.x-.605)*(rug?(tea?.39:.68):.25)+(yarns.y-.5)*.098;
      vec4 crinkle=f(q*vec2(4.1,1.19));
      value+=.12*(crinkle.r-.5)+.115*(f(q*18.).b-.5);
      if(panel){
        float seam=abs(p.z-23.6334);
        value*=1.-.215*edge(seam-.005,.0014)+.081*edge(seam,.002);
        c*=vec3(.943,.922,.904)*(.934+.108*yarns.x);
      }
      if(pillow){
        bool dark=id>3.;
        vec2 halfSize=dark?${lumbarCase}:id<.6?${rearCase}:${frontCase};
        vec2 rest=halfSize-abs(q);
        float inset=min(rest.x,rest.y);
        float seam=inset-(dark?.006:.012);
        // Slight puckering beside the folded seam. The needle track and
        // low wool ribs both disappear below the projected thread pitch.
        float along=rest.x<rest.y?q.y:q.x;
        float stitch=cos(1256.637*along)*(1.-smoothstep(.001,.003,fwidth(along)));
        value+=.092*edge(inset-.004,.002)-(.196-.041*stitch)*edge(seam,.0011);
        value*=1.-.108*fall(abs(seam),.005);
        if(dark){
          float rib=q.x+.002*sin(11.*q.y+5.*q.x)+.0013*(crinkle.g-.5);
          float fade=1.-smoothstep(.002,.006,fwidth(rib));
          value*=.95+fade*(.119*cos(571.2*rib)+.043*cos(1142.4*rib));
          c=vec3(.055,.045,.038);
        }else{
          // Shallow pulls radiate from the seam into the plump centre.
          float corner=fall(rest.x,.068)*fall(rest.y,.088);
          float tuck=(rest.x-.61*rest.y)*115.+5.*crinkle.r+3.*id+8.*q.x;
          value+=corner*(.16*sin(tuck)+.097*sin(tuck*1.61))*(1.-smoothstep(.41,1.37,fwidth(tuck)));
          c*=id<.6?vec3(1.084,1.064,1.024):vec3(.989,1.013,1.066);
        }
        float grazing=1.-sat(dot(N,V));
        return c*value+vec3(.064,.057,.046)*(dark?.37:.7)*grazing*grazing;
      }
      if(quilt){
        vec2 a=q+(crinkle.rg-.5)*.005;
        float tile=k>18.5?.064:.103;
        vec2 r=abs(fract(a/tile+.5)-.5)*tile;
        float d=min(r.x,r.y);
        // Dimples along the stitches. Filter the cotton relief as the
        // projected thread frequency approaches a pixel.
        float band=1.-smoothstep(.23,.6,max(fwidth(q.x),fwidth(q.y))/tile);
        vec2 w=sin(6.283185*fract(a/tile));
        if(!tea)value+=band*(.042*w.x-.015*w.y-(k>18.5?.232:.049)*edge(d,.0017)-(k>18.5?.097:.021)*fall(d,.007));
        else {
          if(k>18.5){
            // One 31 mm wool rib, two twisted plies. Lose individual loops
            // before the wider rib. A separate binding turns under the edge.
            c=vec3(.058,.052,.048);
            if(id<.5){
              float along=q.x+.0017*(crinkle.a-.5);
              float across=q.y+.0016*sin(12.*q.x+5.*q.y)+.0021*(crinkle.r-.5);
              float spine=(across-1.727)/.0311;
              float phase=fract(spine+.5)-.5;
              float relief=1.-smoothstep(.002,.014,fwidth(across));
              float loops=1.-smoothstep(.001,.006,fwidth(along)+fwidth(across)*.62);
              float twist=6.283185*(along/.012+abs(phase)*1.16);
              float bulge=cos(6.283185*phase);
              float yarn=.272*bulge-.092*cos(12.56637*phase)+.107*sin(6.283185*phase);
              float wool=.17*cos(twist)+.083*sin(2.*twist+1.7)+.098*(2.*yarns.x-1.);
              float rim=min(1.21065-abs(q.x),.311-abs(q.y-1.727));
              value*=.99+relief*yarn+loops*wool*(.76+.24*bulge);
              value*=.88+.28*f(q*vec2(1.7,11.3)).g;
              value*=1.-.27*edge(rim-.008,.0026)+.106*edge(rim-.004,.0018);
            }else value=.73+.37*yarns.b;
          }else{
            // Soft diagonal pulls at the foot and a narrow folded return
            // in front of the pillows. Keep the seam attached to the drape.
            float foot=S((q.y-2.17)*4.3);
            float seam=q.y-1.210+.009*sin(7.*q.x+1.71)+.002*cos(14.*q.x);
            float line=abs(1.243-abs(q.x));
            float hem=min(line,abs(q.y-2.60265));
            float folds=q.x*47.+3.2*sin(q.x*9.+.7*q.y)+2.31*crinkle.r+q.y*4.1;
            float squeeze=sin(folds)+.3*cos(1.61*folds);
            value+=foot*(.038*cos(folds)-.102*exp(-15.*sq(squeeze)))*(1.-smoothstep(.6,1.8,fwidth(folds)));
            value+=.043*sin(31.*q.x+crinkle.r*3.2)*S((abs(q.x)-.77)*10.);
            value+=.056*edge(seam+.006,.003)-.162*edge(seam,.0015)-.048*fall(abs(seam),.018);
            value*=1.-.102*edge(hem-.014,.002)+.053*edge(hem-.009,.002);
            float runner=dBox(q-vec2(0.,1.727),vec2(1.21065,.311));
            value*=1.-.38*fall(runner-.002,.012)-.106*fall(runner,.041);
            value*=.902+.087*S((p.y-.185)*3.1);
          }
        }
        if(!tea)value+=.053*edge(d-.004,.002);
        float crease=sin(q.x*29.+2.*sin(6.*q.y))+.51*sin(q.y*19.+2.*q.x);
        value-=.082*exp(-7.*sq(crease));
        if(!tea){
          float join=edge(abs(fract(q.y/.028)-.5)*.028,.00115);
          float warp=sin(123.*q.x+4.*sin(65.*q.y));
          if(k>18.5)value+=.092*join+.107*warp*band+.11*edge(abs(q.y-1.727)-.223,.003);
          else {
            // A quiet, tone-on-tone woven diamond in the foot drape.
            vec2 cell=abs(fract(a/vec2(.093,.174)+.5)-.5);
            float seam=abs(cell.x+cell.y-.5);
            value+=band*(.05*edge(seam,.027)+.017*warp);
          }
        }
        if(!tea&&k<18.5)value*=1.-.28*fall(abs(q.y-1.727)-.255,.028);
      }
      if(rug){
        if(tea){
          // Heathered tufts sit on a quiet twill. Dye lots vary over a
          // handspan. The smallest fibres surrender to the filtered yarn.
          vec2 tuft=q+vec2(.0034,.0025)*(crinkle.rb-.5);
          vec4 wool=f(tuft*vec2(2.3,2.69));
          vec4 loop=f(tuft*vec2(7.97,6.83));
          float felt=S((.49*wool.r+.36*loop.b+.36*crinkle.r+.56*loop.g-.59)*1.55);
          c=mix(vec3(.161,.151,.147),vec3(.364,.339,.313),felt);
          float spun=tuft.x*32.;
          float join=abs(fract(spun)-.5);
          float across=tuft.y*37.+join*.82;
          float twill=cos(across*6.283185)*(1.-smoothstep(.19,.59,fwidth(across)));
          value+=.085*twill+.372*(loop.g-.5)+.284*(crinkle.g-.5)+.312*(yarns.g-.5);
          float hem=-dBox(p.xz-${footprint(suite.bedRug)});
          float cord=1.-S((hem-.017)*251.);
          value*=1.-.183*cord-.229*edge(hem-.044,.009)-.12*edge(hem-.066,.0036);
          c=mix(c,vec3(.302,.262,.227),cord*.78);
        }else{
          vec2 t=floor(q*123.);
          float knots=f(t/127.).g;
          value+=.218*(f(t*.074).b-.53);
          value*=.87+.263*knots+.106*sin(q.y*312.)*(1.-S(fwidth(q.y)*75.));
        }
      }
      if(straw){
        if(tea){
          float border=-dBox(p.xz-${footprint(suite.teaRug)});
          vec2 reed=p.xz*vec2(116.,58.);
          vec2 safe=1.-smoothstep(vec2(.17),vec2(.61),fwidth(reed));
          float ridge=cos(reed.x*6.283185+crinkle.g*.67);
          float pick=cos(reed.y*6.283185+crinkle.b*.39);
          value+=safe.x*.076*ridge+.039*safe.y*pick+.223*(f(q*vec2(6.,.42)).g-.5);
          value*=.88+.134*crinkle.g-.27*edge(border-.043,.011)-.12*edge(border-.074,.004);
          c=mix(vec3(.439,.337,.233),vec3(.266,.195,.136),1.-S((border-.018)*265.));
        }else value+=.069*cos(p.x*651.)*(1.-S(fwidth(p.x)*120.));
      }
      if(!tea&&k==18.){
        float t=max(0.,q.y-2.13);
        float gather=sin(q.x*31.+q.y*9.+6.*id)+.58*cos(q.x*17.-q.y*4.);
        value-=.098*exp(-9.*sq(gather))*(.215+S(5.*t));
      }
      return c*value+vec3(.062,.054,.046)*pow(1.-sat(dot(N,V)),3.)*(tea&&k==19.?.42:1.);
    }
    ${host.SerraReeds.shader}
    ${host.SerraCurtains.shader}
    vec3 outside(float k,float id,vec3 N){
      if(k>16.5&&k<17.5){
        vec2 q=p.zy;
        vec4 a=f(q*.08),v=f(q*.41);
        float ridges=2.01+.67*a.r+.193*sin(q.x*1.38)+.14*v.r+.044*f(q*3.).r;
        vec3 sky=mix(vec3(1.83,1.664,1.32),vec3(.861,1.12,1.34),S((q.y-2.)*.46));
        vec3 c=mix(vec3(.774,.751,.582),sky,S(45.*(q.y-ridges-.61+.18*sin(q.x*1.62))));
        c=mix(vec3(.389,.431,.332),c,S(53.*(q.y-ridges-.236-.224*sin(q.x*.97))));
        // The near hill is a wood: crowns row behind row, each lit from the upper left, smaller as they climb away, with a
        // darker conifer here and there standing out of the canopy.
        float top=ridges-.19,cover=0.;vec3 tree=vec3(0.);
        for(int i=0;i<6;i++){
          if(cover>.99)break;
          // from the front row back: what is already covered stays
          float row=floor((q.y-.34)/.10)+1.+float(i),deep=S((row*.10-.2)/2.2),wide=mix(.27,.13,deep);
          float x=q.x/wide+.5*mod(row,2.)+7.3*fract(sin(row*12.9)*43758.5),c0=floor(x);
          for(int n=0;n<2;n++){
            float c=c0+float(n)-step(fract(x),.5),h1=fract(sin(dot(vec2(c,row),vec2(127.1,311.7)))*43758.5),h2=fract(h1*91.7+.13*row);
            vec2 o=vec2((x-c-.5-.36*(h2-.5))*wide,q.y-row*.10-.05*h1);
            float R=wide*(.50+.30*h2),r;
            vec4 leafy=f(o*vec2(3.1,3.1)+h1*3.),fine_=f(o*vec2(17.,17.)+h2*5.);
            bool spire=h1>.78;
            if(spire){
              float t=clamp((.34*(.7+.4*h2)-o.y)/(.42*(.7+.4*h2)),0.,1.3);
              r=abs(o.x+.004)/max(.001,wide*.36*t*(.70+.34*fract(t*9.+h2*3.)+.5*(leafy.g-.5)))+step(t,.001)*9.;
            }else r=length(o*vec2(1.,1.18))/R+.62*(leafy.g-.5)+.34*(fine_.g-.5);
            float take=(1.-smoothstep(.93,1.,r))*(1.-cover)*step(row*.10+.05*h1,top+.05);
            vec2 g=o/R;float lit=spire?.42+.34*S(.5-.6*g.x)+.5*(fine_.r-.5):.30+.52*S(.52+.50*g.y-.34*g.x)+.62*(leafy.r-.5)+.42*(fine_.r-.5);
            vec3 green=spire?vec3(.066,.100,.064):mix(vec3(.112,.156,.062),vec3(.226,.244,.096),h2);
            tree+=take*green*max(lit,.12)*1.6;cover+=take;
          }
        }
        // Haze lies over it, a little more with every row up the hill.
        tree=mix(tree+(1.-cover)*vec3(.070,.090,.045),vec3(.389,.431,.332),.12+.34*S((q.y-.3)/2.));
        return mix(tree,c,(1.-cover)*S(60.*(q.y-top)));
      }
      vec3 stoneSkin=k>2.5&&k<3.5?rockSkin(p,N,id,vec3(.074,.072,.064),vec3(.292,.276,.230),.9):vec3(0.);
      vec3 woodSkin=vec3(0.);
      if(k>10.5&&k<11.5)woodSkin=id>7.?pineBark(p,N,id,vec3(.030,.021,.016),vec3(.150,.106,.078)):barkSkin(p,tag.w,tag.z,N,id,vec3(.034,.022,.015),vec3(.128,.086,.056));
      float key=sat(-.45*N.x+.58*N.y+.28*N.z+.41);
      float grain=f(vec2(p.z+p.x,p.y)*16.).b;
      vec3 c;
      if(k>21.5){
        c=mix(vec3(.012,.027,.009),vec3(.211,.274,.082),sat(id));
        c*=.38+tag.w*.97;
      }else if(k>12.5){
        c=mix(vec3(.029,.057,.009),vec3(.142,.184,.037),sat(id));
        c*=.44+grain*.98;
      }else if(k>10.5)c=woodSkin;
      else if(k>2.5&&k<3.5)c=stoneSkin;
      else c=vec3(.218,.209,.175)*(.57+.91*grain);
      float dapple=S((f((p.xz+vec2(1.96,.82)*p.y)*.74).b-.35)*4.);
      return c*(.28+.72*S(p.y*2.6))*(vec3(.55,.615,.61)+vec3(5.87,4.51,2.32)*key*(.29+.71*dapple));
    }
    float shadow(vec2 loc,float surface){
      vec2 a=texture2D(depthMap,loc).rg;
      return 1.-S((a.r*4.-surface-.034)*10.)*.93;
    }
    // A dark brushed finish with a broad window reflection on the return.
    // Keep the source in the same coordinates as the aperture and sun.
    vec3 blackened(vec3 N,vec3 V,float id){
      vec3 R=reflect(-V,N);
      vec2 plane=p.zy-R.zy*(p.x-${sun.frameX})/min(-.001,R.x);
      float blur=max(.04,.154*p.x);
      float lathe=id>4.15?1.:0.;
      vec2 st=vec2(p.x+p.z,p.y);
      float grain=texture2D(field,st*vec2(2.3,12.)).g;
      float satin=.84+.26*grain;
      float lit=mask(plane.x-${(suite.glass[0]+suite.glass[1])/2},2.51,blur)*
        mask(plane.y-1.78,1.69,blur)*S(-R.x*5.);
      float post=mask(abs(plane.x-${(suite.glass[0]+suite.glass[1])/2})-${(suite.glass[1]-suite.glass[0])/6},.062,blur);
      // Use warmer bounce from the floor and cream plaster on the east.
      vec3 card=vec3(.083,.068,.058)+vec3(.152,.096,.066)*sat(-R.y);
      card+=vec3(.153,.102,.068)*sat(R.x)+vec3(.84,.79,.74)*lit*(1.-.43*post);
      float grazing=pow(1.-sat(dot(N,V)),5.);
      vec3 f0=mix(vec3(.072,.065,.058),vec3(.342,.214,.112),lathe);
      vec3 metal=mix(f0,vec3(.455),grazing)*card*satin;
      float roll=1.-max(abs(N.y),max(abs(N.x),abs(N.z)));
      float tooth=1.-smoothstep(.001,.004,fwidth(st.y));
      float brush=1.+.066*tooth*sin(1341.*st.y+grain*13.);
      vec3 oxide=vec3(.014,.010,.007)*(.76+.39*grain+.25*N.x-.29*N.z);
      metal=metal*brush+oxide+vec3(.042,.033,.023)*S(roll*4.);
      float z=abs(p.y-${suite.light.y});
      metal+=vec3(.013,.008,.004)*S((z-.121)*23.)*mask(z,.17,.014);
      float lightDistance=abs(abs(p.y-${suite.light.y})-${suite.light.half});
      metal+=vec3(.072,.036,.012)*lathe*fall(lightDistance,.012);
      return metal;
    }
    // Two warm sources in the standing lantern. Use distance from
    // each centre for the spill on the plaster, curtain, chair and floor.
    const vec2 lampBase=vec2(${suite.indigo.lantern.slice(0,2).join(',')});
    const float lampStep=${suite.indigo.shade.half};
    const float lampFoot=${suite.indigo.shade.foot};
    float lanternWash(vec3 N){
      vec3 d=vec3(lampBase.x,lampFoot+.5*lampStep,lampBase.y)-p;
      float power=0.;
      for(int j=0;j<2;j++){
        float r=dot(d,d);
        float face=sat(dot(N,d)*inversesqrt(max(.001,r)));
        power+=.238*(.22+.78*face)/(.11+r);
        d.y+=lampStep;
      }
      return power*fall(length(p.xz-lampBase)-.74,.66);
    }
    float hoop(float cycle,float radius){
      float span=max(.0001,.53*fwidth(cycle));
      float d=abs(fract(cycle+.5)-.5);
      float mark=1.-smoothstep(max(0.,radius-span),radius+span,d);
      return mix(mark*min(1.,radius/span),radius*2.,smoothstep(.19,.52,span));
    }
    vec3 lampPaper(vec3 N,vec3 V){
      // Field is shared with the walls. Warp the two fibre directions
      // in the unrolled sheet, then reduce transmission in dense pulp.
      vec2 q=tag.zw+vec2(.413,.723)*tag.y;
      vec4 cloud=f(q*.644);
      float form=.62*cloud.g+.38*f(q*2.258).r;
      vec2 strand=q+.012*(cloud.rb-.5);
      float a=(cloud.g-.5)*.88;
      strand=mat2(cos(a),sin(a),-sin(a),cos(a))*strand;
      float warp=f(strand*vec2(1.2,14.)).b;
      float weft=f(strand*vec2(11.4,1.67)).g;
      float pulp=smoothstep(.606,.839,max(warp,weft));
      float wisp=smoothstep(.64,.865,f(strand*vec2(3.24,37.8)).g);
      float fibre=max(pulp,.55*wisp);
      float tooth=f(q*22.71).r;
      float laid=hoop(817.*q.y+.174*cloud.r,.093);
      float pass=.79+.89*(.5-form)-.225*fibre+.121*(.5-tooth)-.067*laid;
      float y=(tag.w-.006)/(lampStep-.012);
      float rib=hoop(y*${suite.indigo.shade.count.toFixed(1)}+.066*(cloud.r-.5),.047);
      float rim=mask(y-.5,.476,.026);
      float wrap=hoop(tag.z/${suite.indigo.lantern[2]*2*Math.PI},.004);
      float shade=(1.-.62* rib)*(1.-.23*wrap)*(.49+.51*rim);
      float view=sat(dot(N,V));
      float core=exp(-8.36*sq(y-.49))*(.36+.64*view);
      vec3 reflected=vec3(.416,.267,.135)*(.68+.32*view)*(.91+.24*form+.089*fibre);
      vec3 transmitted=mix(vec3(1.22,.481,.092),vec3(2.78,1.73,.704),core);
      return (reflected+transmitted*pass)*shade;
    }
    vec3 lampBronze(vec3 N,vec3 V){
      vec3 R=reflect(-V,N);
      float rim=pow(1.-sat(dot(N,V)),3.);
      float line=mask(R.y-.53,.093,.055);
      float high=mask(R.y+.34,.144,.138)*sat(-R.x+.34);
      float tooth=.91+.185*f(uv(N)*vec2(2.36,22.)).g;
      float shade=p.y<.1?.49+.51*S((p.y-.018)*37.):1.;
      return (vec3(.072,.041,.019)*tooth*(.87+.375*N.y)
         +vec3(.84,.472,.198)*(.18*line+.29*high)+vec3(.143,.129,.086)*rim)*shade;
    }
    vec3 indigoShade(vec3 N,vec3 V){
      vec2 q=tag.zw;
      bool north=p.z<12.;
      float width=north?${suite.indigo.drapes.pitch*suite.indigo.drapes.pleats[0]}:${suite.indigo.drapes.pitch*suite.indigo.drapes.pleats[1]};
      float side=north?1.:-1.;
      float rise=3.544-p.y;
      float crest=smoothstep(-.043,1.01,tag.y);
      float wall=1.-.32*fall(rise,.14)-.41*fall(p.y-.026,.135);
      float edgeDist=min(q.x,width-q.x);
      vec2 fold=vec2(edgeDist-.027,min(q.y-.053,rise-.075));
      float along=abs(fold.x)<abs(fold.y)?q.y:q.x;
      float dash=fract(along/.0063)/.69;
      float stitch=4.*dash*max(0.,1.-dash)*(1.-smoothstep(.001,.004,fwidth(along)));
      float seam=edge(min(abs(fold.x),abs(fold.y)),.00132)*(.37-.62*stitch);
      vec4 fibre=texture2D(yarn,q/.048);
      vec4 streak=f(q*vec2(5.88,.51));
      float yarns=1.+.37*(fibre.r-.605)+.17*(fibre.g-.5)
        +.32*(streak.r-.5)+.133*(streak.b-.5)-seam;
      float rim=pow(1.-sat(dot(N,V)),3.);
      float shoulder=sat(.65*N.x+.81*side*N.z);
      float depth=.235+.765*crest;
      float plush=.56+.28*N.x+.34*shoulder;
      float lip=fall(width-q.x,.073)*(.14+.86*shoulder);
      vec3 dye=vec3(.019,.035,.073)*depth*plush;
      dye+=vec3(.034,.036,.043)*rim*(.27+.73*crest);
      float border=edge(edgeDist-.036,.0029)+.51*edge(edgeDist-.046,.0017);
      dye+=vec3(.063,.054,.047)*lip+vec3(.056,.053,.049)*border*(.5+.5*crest);
      dye*=.98+.13*crest;
      dye+=vec3(.099,.049,.017)*lanternWash(N)*(.1+.9*crest);
      return dye*yarns*wall;
    }
    vec3 light(vec3 N,vec3 V,vec3 base,float k,bool tea){
      float mid=tea?20.:12.;
      vec2 q=p.xz-vec2(0.,mid);
      vec2 win=vec2(q.y-.418*p.x,p.y+.51*p.x);
      float reach=max(0.,p.x-${sun.frameX});
      if(tea)win=p.zy-vec2(${(suite.glass[0]+suite.glass[1])/2},0.)-vec2(beam.x,-beam.y)*reach;
      vec4 gust=f(win*.29);
      float filterLight=.155+.845*S((gust.b+.34*gust.g+.18*f(win*.817).b-.632)*4.48);
      if(tea){
        // A single ray through the actual bars, fabric edges and foliage.
        vec2 twig=vec2(win.x,win.y-.094*win.x);
        // The same leaf cuts the patch of sun on the timber and wool.
        // Its soft edge grows with distance, even under a close camera.
        vec2 leafUV=twig*vec2(.403,.606)+vec2(.228,-1.077);
        float pitch=.403*float(textureSize(boughs,0).x);
        float blur=max(.018+.0069*reach,length(fwidth(twig)));
        float canopy=textureLod(boughs,leafUV,log2(blur*pitch)).r;
        filterLight=mix(.062,1.48,S((canopy-.43)*2.34))*(.41+.59*filterLight);
      }
      float sun,angle;
      if(tea){
        float z=p.z-beam.x*reach;
        float soft=.025+.019*reach;
        float heavy=mask(z-.5*(curtainStops.x+curtainStops.w),.5*(curtainStops.w-curtainStops.x),soft);
        float clear=mask(z-.5*(curtainStops.y+curtainStops.z),.5*(curtainStops.z-curtainStops.y),soft);
        float bar=mask(abs(win.x)-${(suite.glass[1]-suite.glass[0])/6},.032+.048*beam.x,soft);
        float frame=mask(win.y-1.7835,1.7035,soft);
        vec2 proj=(q+vec2(1.,beam.x)*(p.y/beam.y)+vec2(0.,5.))/11.;
        vec4 occ=texture2D(depthMap,proj);
        float blocked=S((occ.r*4.-p.y-.034)*10.);
        if(k==2.||k==9.||k==14.)blocked=occ.b;
        if(k==0.&&p.z>23.82&&N.z<-.6)blocked=mix(occ.b,occ.a,S((p.y-.01)*12.));
        sun=filterLight*frame*heavy*mix(.24,1.,clear)*(1.-bar)*(1.-.93*blocked);
        angle=max(0.,dot(N,normalize(vec3(-1.,beam.y,-beam.x))));
      }else{
        float bar=mask(abs(win.x)-.833,.041,.024+.012*p.x);
        sun=mask(win.x,2.46,.146)*mask(win.y-1.77,1.704,.164)*(1.-bar);
        sun*=filterLight*shadow((q+vec2(1.96,.82)*p.y+vec2(0.,5.))/11.,p.y);
        angle=max(0.,dot(N,normalize(vec3(-1.,.51,-.418))));
      }
      float sky=(.5+.5*max(-N.x,0.))*exp(-.14*p.x);
      float day=sky*(.81+.34*N.y);
      float vertical=min(p.y,3.56-p.y);
      float edgeRoom=min(min(p.x,8.873-p.x),3.87-abs(q.y));
      float ao=1.-.38*fall(abs(N.y)>.75?edgeRoom:vertical,.155);
      vec3 radiance=vec3(.418,.324,.235)*(.87+.246*N.y)+vec3(.782,.812,.831)*day;
      vec3 warm=vec3(1.,.617,.295);
      radiance+=vec3(1.,.792,.524)*sun*angle*(tea?2.73:2.13);
      if(tea){
        vec2 f=p.xz-vec2(${suite.axis},${suite.frame[1]});
        float d=dBox(p.xz-${footprint(suite.frame)});
        if(k==2.){
          float wool=dBox(p.xz-${footprint(suite.bedRug)});
          float rush=dBox(p.xz-${footprint(suite.teaRug)});
          ao*=1.-.46*fall(min(wool,rush),.016);
        }
        if(p.y<.065&&k!=7.){
          ao*=1.-.81*fall(d,.129);
          for(int j=0;j<2;j++){
            vec2 l=q-vec2(${suite.chairX},j==0?-.174:1.794);
            ao*=1.-.67*blob(l/vec2(.465,.365));
          }
          ao*=1.-.82*fall(length(q-vec2(${suite.tableX},.81))-.344,.068);
          ao*=1.-.74*fall(dBox(p.xz-vec2(8.59,${suite.dresser.z}),vec2(.216,1.344)),.112);
          ao*=1.-.72*fall(dBox(p.xz-vec2(4.15,17.93),vec2(.226,.29)),.101);
          ao*=1.-.45*fall(dBox(p.xz-vec2(3.51,17.93),vec2(.884,.29)),.13);
          ao*=1.-.33*fall(p.x-.415,.21)*S((abs(p.z-20.73)-2.365)*3.55);
          ao*=1.-.55*blob((q-vec2(3.38,-1.46))/vec2(.375,.29));
        }
        if(k<.5){
          // Window bounce catches both the picture return and the desk.
          float corner=length(vec2(p.x-.163,p.z-23.844));
          ao*=1.-.237*fall(corner,.38);
          ao*=1.-.162*fall(length(vec2(p.x-.163,p.z-17.624)),.28);
          float ledge=mask(p.x-3.588,.744,.164)*fall(p.z-17.64,.13);
          ao*=1.-.43*ledge*fall(abs(p.y-.671)-.043,.093);
          radiance+=warm*.657*ledge*blob(vec2((p.x-3.935)/.227,(p.y-.94)/.28));
        }
        if(p.x>8.23&&p.z>20.32){
          float across=abs(p.z-${suite.dresser.z});
          if(k==0.&&N.x<-.95){
            float frame=dBox(vec2(across,p.y-${(mirror.top+mirror.bottom)/2}),
              vec2(${mirror.width/2-mirror.radius},${(mirror.top-mirror.bottom)/2-mirror.radius}))-${mirror.radius+mirror.rim};
            ao*=1.-.49*fall(frame,.043);
            ao*=1.-.47*fall(max(across-1.35,p.y-.92),.098);
            ao*=1.-.19*fall(23.844-p.z,.13);
          }
          if(k==7.){
            float joint=abs(fract((p.y-.129)/.187)-.5);
            ao*=.75+.25*S(p.y*1.797);
            radiance+=vec3(.246,.184,.135)*(.57+.43*N.y);
            if(N.x<-.8&&p.y>.128&&p.y<.88){
              ao*=1.-.36*fall(.5-joint,.113);
              float pull=abs(mod(p.z-${suite.dresser.z}+.43817,.87633)-.43817);
              ao*=1.-.46*blob(vec2(max(pull-.13,0.)*43.,(fract((p.y-.129)/.187)-.55)*11.));
              radiance+=warm*.23*fall(.5-joint,.042);
            }
            if(p.y>.914&&p.y<.92){
              vec2 pt=p.xz-vec2(${suite.dresser.wall-suite.dresser.depth-.009},${suite.dresser.z});
              ao*=1.-.74*fall(length(pt-vec2(${dish.x},${dish.z}))-.07,.042);
              vec2 qTray=(pt-vec2(${tray.x},${tray.z}))/vec2(${tray.rx},${tray.rz});
              ao*=1.-.72*fall(length(qTray)-.893,.137);
            }
          }
        }
        if(q.y>3.45){
          if(k==0.&&N.z<-.92)ao*=1.-.32*fall(8.845-p.x,.21);
          float width=abs(f.x);
          float strip=mask(width,1.58,.147)*fall(abs(p.y-1.064),.091);
          float dLamp=width-${suite.shelf.offset};
          float dy=abs(p.y-${suite.light.y});
          float exitPlane=dy-${suite.light.half};
          float above=max(0.,exitPlane);
          float radius=.089+.61*above;
          float beamCore=exp(-sq(dLamp/radius)-sq(above/.285));
          float cones=beamCore*S((exitPlane+.039)*15.);
          cones+=.129*blob(vec2(dLamp/.365,dy/.443));
          radiance+=warm*(strip*.58+cones*4.86)*S((q.y-3.68)*6.);
          if(k==0.){
            float bracket=dBox(vec2(dLamp,dy),vec2(.039,.0805));
            ao*=1.-.62*fall(bracket,.022);
            ao*=1.-.32*fall(dBox(vec2(f.x,p.y-1.978),vec2(1.051,.801)),.043);
          }
        }
        radiance+=warm*1.64*blob(vec2((p.x-3.872)/.24,(p.z-17.891)/.303))*mask(p.y-.828,.223,.153);
        if(k>17.5&&k<19.5){
          ao*=1.-.31*fall(23.118-p.z,.07);
          ao*=1.-.53*fall(23.067-p.z,.038)*mask(f.x,.383,.074);
        }
        if(k==8.&&p.x>4.1&&p.z>22.94){
          float reach=abs(f.x);
          float casing=tag.y;
          ao*=1.-.42*fall(p.y-.486,.064);
          // Window bounce falls away in the pockets between successive rows.
          if(casing<.3)ao*=1.-.65*fall(p.y-.903,.049)*mask(reach,.758,.084);
          else if(casing<.6)ao*=1.-.54*fall(p.y-.784,.052)*mask(reach,.698,.079);
          else if(casing<1.)ao*=1.-.59*fall(p.y-.711,.035)*mask(reach,.366,.082);
          if(casing<1.)ao*=1.-.191*fall(reach-.014,.025);
        }
        if(k==7.&&N.y>.7&&abs(p.y-.758)<.001&&p.z<18.3){
          // Contact follows the rotated bindings and the turn of the lamp base.
          vec2 offset=p.xz-vec2(3.465,18.057);
          vec2 book=mat2(.997037,-.076924,.076924,.997037)*offset;
          ao*=1.-.61*fall(dBox(book,vec2(.181,.1195)),.006);
          ao*=1.-.62*fall(dBox(p.xz-vec2(3.302,17.789),vec2(.151,.104)),.009);
          ao*=1.-.74*fall(length(p.xz-vec2(4.185,17.815))-.103,.01);
          ao*=1.-.66*fall(length(p.xz-vec2(2.968,17.85))-.061,.018);
        }
        if(k==14.){
          vec2 l=seatPlane();
          vec2 off=vec2(abs(l.x)-.388,min(abs(l.y-.349)-.024,abs(l.y+.314)-.046));
          float foot=length(max(vec2(abs(off.x)-.024,off.y),vec2(0.)));
          ao*=1.-.79*fall(foot,.028);
          ao*=1.-.38*fall(abs(off.x)-.024,.042)*mask(l.y,.315,.057);
        }
        if((k==8.||k==20.)&&tag.y>1.4&&tag.y<1.5){
          vec2 l=seatPlane();
          float crease=length(vec2(l.y+.192,p.y-.349));
          ao*=1.-.49*fall(crease-.063,.056);
          ao*=1.-.37*fall(.352-abs(l.x),.023)*S((.543-p.y)*5.);
          radiance*=vec3(.802,.871,.792);
        }
        if(abs(k-3.)<.25&&p.y>.472){
          vec2 spot=p.xz-vec2(${suite.tableX},${suite.teaZ});
          float dist=length(vec2(spot.x-.098,abs(spot.y)-.118));
          ao*=1.-.57*fall(dist-.033,.016);
          ao*=1.-.73*fall(length(spot+vec2(.074,0.))-.064,.021);
        }
        if(k==7.&&p.y>.499&&p.y<.509&&N.y>.75){
          ao*=1.-.71*fall(length(vec2(abs(f.x)-${suite.shelf.offset},p.z-23.44))-.054,.052);
          ao*=1.-.37*fall(23.74-p.z,.074);
        }
        if(k==7.&&p.z>23.63)ao*=1.-.54*fall(abs(f.x)-.834,.125)*fall(p.y-.756,.078);
      }else{
        vec2 island=p.xz-vec2(${suite.indigo.deck.slice(0,2).join(',')});
        float tip=abs(p.z-12.29);
        float atBed=abs(tip-1.16);
        float contact=dBox(island,vec2(1.26,2.16));
        // Soft sky bouncing off the lime walls. Thin maple leaves break
        // up the west light, projected identically onto bed, floor and wall.
        vec2 pane=vec2(q.y+.215*p.x,p.y+.373*p.x);
        float beams=mask(pane.x,2.461,.125)*mask(pane.y-1.78,1.698,.16);
        float penumbra=.024+.018*p.x;
        beams*=smoothstep(curtainStops.x-penumbra,curtainStops.x+penumbra,pane.x+12.)
          *(1.-smoothstep(curtainStops.w-penumbra,curtainStops.w+penumbra,pane.x+12.));
        float mullion=mask(abs(pane.x)-.833,.041,.026+.012*p.x);
        vec2 leafy=vec2(pane.x,pane.y-.094*pane.x);
        float bough=texture2D(boughs,leafy*vec2(.403,.606)+vec2(.228,-1.077),2.76).r;
        bough*=.117+.883*texture2D(boughs,leafy*vec2(-.27,.382)+vec2(.218,-.395),2.49).r;
        // A few larger breaks in the canopy carry gold onto the foreground.
        // Keep the same projected pattern as it runs over a duvet edge.
        float lower=1.-smoothstep(1.98,2.46,pane.y);
        float lightThrough=S((bough-.402+.12*lower)*(1.86+1.58*lower));
        lightThrough*=mix(.32,.53,lower)+mix(.68,.47,lower)*S((f(pane*.337).b-.463)*7.);
        vec2 projected=(q+vec2(2.68,-.576)*p.y+vec2(0.,5.))/11.;
        vec4 depth=texture2D(depthMap,projected);
        float blocked=S((depth.r*4.-p.y-.034)*10.);
        if(k==2.||k==31.)blocked=depth.b;
        if(k==28.&&N.y>.71)blocked=mix(blocked,depth.a,mask(p.y-.429,.044,.02));
        float vis=1.-.926*blocked;
        float angle=max(0.,dot(N,normalize(vec3(-1.,.373,.215))));
        radiance=vec3(.493,.353,.265)*(.881+.214*N.y)+vec3(.837,.846,.858)*day;
        radiance+=vec3(1.,.778,.509)*beams*angle*vis*(1.-mullion)*(.066+lightThrough*(3.61+1.98*lower));
        if(p.x<3.5&&p.z<11.4){
          radiance+=vec3(1.16,.58,.232)*lanternWash(N);
          float radius=length(p.xz-lampBase);
          if(p.y<=.012){
            ao*=1.-.74*fall(radius-.164,.052);
            radiance+=vec3(.238,.115,.035)*fall(radius,.42);
          }
        }
        if(p.x<.84&&p.y<.053){
          float foot=1.-smoothstep(.0,.23,abs(p.x-.39));
          float hem=1.-smoothstep(.077,.22,min(p.z-curtainStops.x,curtainStops.w-p.z));
          ao*=1.-.56*foot*hem;
        }
        if(p.z>14.25&&p.x<4.6&&p.y>.8){
          float frame=dBox(p.xy-vec2(2.597,1.696),vec2(1.345,.568));
          if(k==0.)ao*=1.-.67*fall(frame,.047);
          radiance+=vec3(.291,.223,.141)*blob((p.xy-vec2(2.61,2.23))/vec2(1.79,.87));
        }
        if(p.z<8.58&&p.x<6.68){
          if(k==0.){
            float glass=length(p.xy-vec2(4.852,1.705))-.512;
            float shelf=dBox(p.xy-vec2(5.24,.79),vec2(1.125,.125));
            ao*=(1.-.62*fall(glass,.046))*(1.-.71*fall(shelf,.076));
          }
          if(k==7.&&abs(p.y-.916)<.01){
            ao*=1.-.71*fall(length(p.xz-vec2(4.87,8.318))-.105,.022);
            ao*=1.-.69*fall(dBox(p.xz-vec2(5.885,8.324),vec2(.154,.11)),.021);
          }
        }
        if(p.x<5.3&&p.y<1.5){
          vec2 seat=p.xz-vec2(${suite.indigo.reading.slice(0,2).join(',')});
          vec2 dish=p.xz-vec2(${suite.indigo.tea.slice(0,2).join(',')});
          vec2 daybed=p.xz-vec2(${suite.indigo.divan.slice(0,2).join(',')});
          if(p.y<.032){
            ao*=1.-.79*fall(length(seat)-.32,.096);
            ao*=1.-.69*fall(length(dish)-.176,.061);
            ao*=1.-.77*fall(dBox(daybed,vec2(1.599,.363)),.092);
            if(k==2.)ao*=1.-.35*fall(dBox(p.xz-${footprint(suite.indigo.rug)}),.018);
          }
          if(k==0.&&p.z>14.3){
            ao*=1.-.61*fall(dBox(vec2(daybed.x,p.y-.246),vec2(1.622,.169)),.165);
            ao*=1.-.39*fall(abs(p.y-.574)-.088,.119)*mask(daybed.x+.072,1.426,.147);
          }
          if(k==7.&&length(dish)<.305&&p.y>.512){
            float cup=length(vec2(dish.x-.098,abs(dish.y)-.118));
            ao*=1.-.72*fall(cup-.028,.018);
            ao*=1.-.68*fall(length(dish+vec2(.074,0.))-.062,.026);
          }
          if(k==7.&&p.y<=.095&&p.z<10.41)ao*=.64;
          if(k==7.&&p.z>13.36)ao*=.56+.31*S(p.y*7.);
          if(k==28.&&p.z>13.18){
            float roll=length(vec2(p.y-.584,daybed.y-.272));
            ao*=1.-.58*fall(roll-.134,.052)*mask(daybed.x+.072,1.427,.133);
            ao*=1.-.33*fall(p.y-.179,.044);
            ao*=1.-.31*fall(abs(daybed.x-.409)-.361,.032)*fall(daybed.y-.102,.018);
          }
          if(k==28.&&p.z<10.62){
            float contact=abs(length(seat)-.353);
            ao*=1.-.54*fall(contact,.038)*fall(abs(p.y-.357),.054);
            ao*=1.-.36*fall(p.y-.098,.086);
          }
          if(k==29.)ao*=1.-.56*fall(p.y-.454,.052);
          if(k==30.)ao*=.56+.44*S((p.y-.073)*5.);
        }
        if(p.x>8.54&&p.z<9.236&&k==7.){
          float leaf=texture2D(boughs,p.zy*vec2(.421,.39)+vec2(.4,-.11),2.14).r;
          radiance+=vec3(1.,.68,.33)*1.47*leaf*blob((p.zy-vec2(8.98,1.165))/vec2(.53,.673));
        }
        if(p.y<.055){
          ao*=1.-.81*fall(contact,.135);
          ao*=1.-.66*fall(8.742-p.x,.147)*mask(tip,2.88,.086);
          ao*=1.-.36*fall(length(max(vec2(4.66-p.x,p.z-14.396),vec2(0.))),.104)*mask(p.x-4.66,.013,.066);
        }
        if(k<.5){
          ao*=1.-.222*fall(abs(p.x-4.658),.165)*fall(14.4-p.z,.124);
          float side=abs(N.z)>.6 ? min(abs(p.x-8.842),abs(p.x-4.662)+max(0.,14.38-p.z)) :
            min(abs(p.z-8.155),abs(p.z-15.845));
          ao*=1.-.24*fall(side,.19);
          if(p.z>15.842&&p.x>5.73&&p.x<7.77&&N.z<-.8){
            vec2 r=vec2(abs(p.x-${suite.indigo.moon[0]}),p.y);
            float d=dBox(vec2(r.x,r.y-1.76),vec2(.407,1.061));
            float projection=dBox(vec2(r.x*.893,r.y-1.539),vec2(.411,1.205));
            float dowel=dBox(vec2(r.x,abs(r.y-1.7605)-1.0525),vec2(.477,.016));
            float cord=abs(r.y-3.161+.771*r.x);
            ao*=1.-.62*fall(d,.036);
            ao*=1.-.257*fall(projection,.07)*(.083+.917*smoothstep(.57,1.768,r.y));
            ao*=1.-.53*fall(dowel,.023);
            ao*=1.-.29*fall(cord,.011)*mask(r.x,.445,.012);
          }
          if(p.x>8.83&&N.x<-.92){
            // Grazing light from the recess behind the board. Separate
            // the warm pool of light from the cool pigment below it.
            float span=mask(tip,2.887,.107);
            float y=max(.0,p.y-1.125);
            radiance+=vec3(1.,.477,.169)*span*(7.432*fall(y,.082)+.871*fall(y,.437));
          }
          if(tag.y>3.5){
            float gap=min(.4445-abs(p.z-15.24),min(2.451-p.y,p.y-.023));
            ao*=1.-.31*fall(gap,.019);
            ao*=1.-.47*fall(length(p.zy-vec2(14.8855,1.024))-.03,.014);
            ao*=1.-.25*fall(dBox(p.zy-vec2(14.945,.998),vec2(.072,.009)),.025);
          }
        }
        if(p.z<8.54&&abs(p.x-${suite.indigo.vase[0]})<1.23){
          // Spill from the existing 5.57 m ceiling pin. The ceramic body
          // casts a soft shadow over the board and a second one below.
          vec2 at=vec2(p.x-${suite.indigo.vase[0]},p.y-1.628);
          vec3 lamp=vec3(5.57,3.55,9.55)-p;
          float pool=blob((at+vec2(.065,-.056))/vec2(.649,1.25));
          radiance+=vec3(1.,.829,.638)*pool*(.22+.71*sat(dot(N,normalize(lamp))));
          if(k==0.||k==7.){
            float gap=dBox(at-vec2(.004,-.022),vec2(.122,.565));
            float vessel=dBox(at-vec2(.033,-.298),vec2(.05,.146));
            if(k==0.)ao*=1.-.62*fall(gap,.032);
            ao*=1.-.48*fall(vessel,.043);
            float blades=blob((at-vec2(.02,.116))/vec2(.189,.252));
            ao*=1.-.23*blades;
          }
        }
        // The regressed art light sits in the ceiling in front of the
        // hanging. Its axis meets the wall 1 m below the aperture.
        if(p.z>15.64&&p.x>5.3&&N.z<-.1){
          vec3 spot=vec3(${suite.indigo.moon[0]},3.55,15.39)-p;
          float dist=length(spot);
          vec3 light=spot/max(dist,.002);
          float cosine=dot(light,normalize(vec3(0.,.906,-.423)));
          float cone=smoothstep(.779,.971,cosine);
          radiance+=vec3(1.,.707,.436)*cone*sat(dot(N,light))*(2.18/(.29+dist*dist));
        }
        if(p.x>5.48){
          float strip=fall(8.812-p.x,.124)*mask(tip,2.892,.139);
          radiance+=warm*strip*(1.836*fall(abs(p.y-1.131),.086)+.29*fall(abs(p.y-1.13),.535));
          vec3 lamp=vec3(8.409,.611,12.482)-p;
          float dist=length(lamp);
          float facing=sat(dot(N,lamp/max(.001,dist)));
          radiance+=warm*(.31+.69*facing)*2.65*fall(dist-.142,.186);
          if(k==15.){
            float centre=length(p.xz-vec2(8.348,12.054));
            float side=pow(sat(dot(reflect(-V,N),lamp/max(dist,.001))),9.);
            radiance*=.59+.28*N.y+.18*sat(-N.x);
            radiance+=warm*.55*side;
            ao*=1.-.33*fall(p.y-.333,.024);
            if(centre<.106)ao*=1.-.29*fall(abs(p.y-.452),.011);
          }
          if(k==7.){
            if(p.y<=.214){
              ao*=1.-.68*fall(dBox(vec2(p.x-7.483,atBed),vec2(1.057,.62)),.075);
              ao*=1.-.44*fall(dBox(p.xz-vec2(8.393,12.29),vec2(.378,.391)),.064);
            }
            if(p.x>8.69&&p.y<1.12){
              ao*=1.-.41*fall(atBed-.491,.115)*fall(p.y-.802,.073);
            }
            if(abs(p.y-.333)<.009){
              ao*=1.-.71*fall(length(p.xz-vec2(8.409,12.482))-.086,.022);
              ao*=1.-.57*fall(length(p.xz-vec2(8.348,12.054))-.083,.028);
              ao*=1.-.51*fall(length(vec2(p.x-8.256,abs(p.z-12.277)-.066))-.044,.018);
            }
          }
          if(k==8.||k==18.||k==19.){
            ao*=1.-.362*fall(p.y-.219,.084);
            if(k==18.)ao*=1.-.51*fall(8.13-p.x,.065);
            if(k==8.){
              ao*=1.-.497*fall(p.y-.556,.057);
              ao*=1.-.337*fall(atBed-.293,.061)*fall(8.24-p.x,.13)
                          *fall(p.x-8.527,.068)*fall(abs(p.y-.672)-.082,.047)*S((p.x-8.38)*24.);
            }
            if(k==18.)ao*=1.-.187*fall(p.y-.228,.043);
          }
        }
      }
      if(k>4.5&&k<5.5){
        vec3 R=reflect(-V,N);
        float gloss=.17+.072*f(uv(N)*22.).g;
        float card=mask(R.z,.456,gloss)*mask(R.y-.19,.46,gloss)*max(-R.x,0.);
        return vec3(.018,.017,.015)*radiance+vec3(.24,.231,.219)*card*(tea?.17:1.);
      }
      // A second projection looks down on the actual furniture. Use the
      // coarse level as a soft footprint, reserving dark contact for objects
      // within a few centimetres. Suppress self occlusion on broad tops.
      if(N.y>.65&&p.y<1.08&&!(tea&&(k==14.||k==16.||k==7.&&p.z<18.3&&p.y>.755))){
        vec2 floorUV=(q+vec2(0.,5.))/11.;
        // Something low keeps a tight dark line, a seat half a metre up only a broad soft one. (Both used the same narrow
        // blur, and a chair stood in a crisp rectangle of shade.)
        float low_=max(texture2D(depthMap,floorUV,1.).g,texture2D(depthMap,floorUV,2.).g)*4.-p.y;
        ao*=1.-.326*S((low_-.009)*13.)*fall(low_,.11);
        const float r_=.0085;
        float high_=(textureLod(depthMap,floorUV+vec2(r_,r_*.4),3.4).g+textureLod(depthMap,floorUV+vec2(-r_*.4,r_),3.4).g
          +textureLod(depthMap,floorUV-vec2(r_,r_*.4),3.4).g+textureLod(depthMap,floorUV-vec2(-r_*.4,r_),3.4).g)-p.y;
        ao*=1.-.30*smoothstep(.02,.40,high_)*fall(high_,.62);
      }
      // A window-shaped highlight on the iron glaze and tea meniscus.
      if(tea&&k==15.)radiance*=.74+.26*N.y+.24*max(0.,-N.x);
      if((tea||p.x<2.1&&abs(p.z-10.876)<.35)&&tag.y>1.&&(k==10.||k==15.||k==21.))return teaware(base,k,N,V)*radiance*ao;
      float polish=abs(k-10.)<.4?.074:abs(k-15.)<.4?.126:abs(k-21.)<.4?.18:0.;
      if(polish>0.){
        vec3 R=reflect(-V,N);
        vec2 o=p.zy-R.zy*p.x/min(-.001,R.x);
        float w=mask(o.x-mid,2.41,.35)*mask(o.y-1.78,1.68,.35)*S(-R.x*4.);
        base+=polish*(vec3(.736,.829,.894)*w+vec3(.31,.231,.18)*pow(1.-sat(dot(N,V)),3.));
      }
      return base*radiance*ao;
    }
    // Indigo ridges printed directly on a laid paper field. Keep quiet
    // areas between washes so the picture reads from across the room.
    vec3 bayPrint(){
      vec2 q=vec2(2.61-p.x,p.y-1.718);
      vec4 paper=f(q*4.7),fibre=f(q*vec2(1.43,28.));
      vec3 ivory=vec3(.782,.672,.515)*(.952+.106*paper.r+.084*(fibre.g-.5));
      vec3 art=ivory;
      vec2 moon=q-vec2(.594,.147);
      art=mix(art,vec3(.614,.138,.051)*(.867+.25*paper.b),
              mask(length(moon),.173,.002));
      for(int i=0;i<4;i++){
        float j=float(i);
        vec2 line=vec2(q.x,.009*q.y)+3.213*j;
        float xx=q.x*(2.31+.23*j)+j*3.49;
        float peak=.057-.104*j+.121*sin(xx)+.059*sin(xx*2.63+.56)+.013*sin(xx*8.);
        float wash=peak+.121*(f(line*.831).r-.5)+.052*(f(line*3.88).b-.5);
        float slope=wash+.028*(f(q*vec2(23.,1.7)).b-.5)-q.y;
        float coverage=smoothstep(-.009,.007,slope)*(.55+.14*j);
        float fade=.35+.64*fall(slope,.108+j*.021);
        vec3 blue=mix(vec3(.17,.251,.302),vec3(.015,.039,.074),j*.333);
        art=mix(art,blue,coverage*fade*(.86+.27*fibre.r));
      }
      float seal=dBox(q-vec2(-1.108,-.312),vec2(.024,.033));
      art=mix(art,vec3(.416,.068,.022),edge(seal,.004)+.61*edge(seal+.014,.004));
      float dist=dBox(q,vec2(1.195,.414));
      float inset=dBox(q,vec2(1.305,.526));
      return mix(art,ivory, smoothstep(-.002,.002,dist))*(1.-.28*edge(dist,.003)-.38*fall(-inset,.014));
    }
    // Broad reflected shapes for the smoked bronze. Project rays onto the
    // return wall, ceiling, divan and garden glazing without a second render.
    vec3 bronzeGlass(vec3 N,vec3 V){
      vec3 r=reflect(-V,N);
      vec3 walnut=vec3(.203,.107,.051),ink=vec3(.031,.043,.073);
      float dz=max(.01,r.z),dx=max(.01,r.x);
      float depth=(14.38-p.z)/dz;
      vec3 wall=p+depth*r;
      vec3 plaster=vec3(.371,.307,.231);
      float printArea=dBox(wall.xy-vec2(2.61,1.72),vec2(1.345,.57));
      vec3 c=mix(plaster,walnut,1.-smoothstep(-.03,.04,printArea));
      c=mix(c,mix(ink,vec3(.504,.49,.378),smoothstep(1.36,1.9,wall.y+.11*sin(4.*wall.x))),
        1.-smoothstep(-.11,-.053,printArea));
      c=mix(c,ink,mask(wall.y-.57,.17,.067)*mask(wall.x-2.61,1.52,.12));
      // The return breaks at the bathroom jamb. Its silk moon is reflected
      // only when the ray reaches the deeper plane behind the bed platform.
      vec3 back=p+r*((15.809-p.z)/dz);
      vec2 silk=back.xy-vec2(6.752,1.76);
      vec3 moon=mix(ink,vec3(.512,.467,.318),mask(length(silk-vec2(0.,.31)),.264,.043));
      vec3 hanging=mix(plaster,moon,1.-smoothstep(-.041,.041,dBox(silk,vec2(.403,1.05))));
      float east=(8.84-p.x)/dx;
      vec3 panel=p+r*east;
      vec3 bamboo=mix(ink,vec3(.361,.336,.273),mask(panel.z-.48*panel.y-11.33,.104,.14));
      bamboo+=vec3(.317,.173,.071)*fall(abs(panel.y-1.12),.132);
      bamboo=mix(walnut,bamboo,smoothstep(1.03,1.16,panel.y));
      hanging=mix(hanging,bamboo,smoothstep(8.75,8.95,back.x));
      c=mix(c,hanging,smoothstep(4.58,4.71,wall.x));
      depth=mix(depth,min((15.809-p.z)/dz,east),smoothstep(4.58,4.71,wall.x));
      vec3 deck=p+r*((6.26-p.x)/dx);
      float bed=mask(deck.z-12.29,2.16,.058)*mask(deck.y-.314,.276,.059)*step(.0,r.x);
      c=mix(c,mix(walnut,vec3(.591,.515,.426),smoothstep(.194,.24,deck.y)),bed);
      float windowDepth=(p.x-.103)/max(.01,-r.x);
      vec3 pane=p+r*windowDepth;
      float see=smoothstep(-.22,.21,depth-windowDepth)*mask(pane.y-1.78,1.78,.26);
      float window=mask(pane.z-12.18,1.56,.26);
      float post=mask(pane.z-11.167,.053,.12)+mask(pane.z-12.833,.05,.13);
      c=mix(c,mix(ink,vec3(.541,.583,.426)*(.48+.24*pane.y),window*(1.-.64*post)),see);
      float ceiling=depth*r.y+p.y;
      float timber=p.z+r.z*(3.553-p.y)/max(.08,r.y);
      vec3 boards=walnut*(1.23+.083*sin(41.*timber));
      c=mix(c,boards,smoothstep(3.49,3.61,ceiling));
      c=mix(c,vec3(.295,.19,.13),1.-smoothstep(-.12,.12,ceiling));
      float edgeTint=fall(.482-length(p.xy-vec2(4.866,1.723)),.014);
      return c*(.84+.05*f(p.xy*3.91).g)*(1.-.57*edgeTint)+vec3(.055,.045,.034);
    }
    // Small, shielded downlight in the walnut head. Wall-local distances
    // in metres keep the pool of light fixed to the back and the reveals.
    vec3 niche(float k,float id,vec3 N,vec3 V){
      float u=p.z-${alcove.z},y=p.y-${alcove.bottom+alcove.lip};
      vec2 vessel=vec2(p.x-${alcove.vaseX},u-(${alcove.vaseOffset}));
      if(k==40.){
        float top=${alcove.top-alcove.lip}-p.y,side=${alcove.half-alcove.lip}-abs(u);
        float back=${alcove.back}-p.x;
        float joint=min(abs(N.z)>.6?1.:side,abs(N.y)>.6?1.:min(y,top));
        if(N.x>-.65)joint=min(joint,back);
        float occlusion=(1.-.42*fall(joint,.025))*(1.-.22*fall(joint,.114));
        // Shield the underside of the header. Warm light softens along
        // the back and falls off across the two quarter-sawn side panels.
        float wash=exp(-3.85*max(0.,top)-5.7*back-6.4*sq(u));
        float spill=exp(-13.*max(0.,top)-11.*back-10.*sq(u));
        float energy=(4.3*wash+12.8*spill)*S(.94+N.y)*(.28+.72*abs(N.x));
        float shelf=1.+.47*N.y-.27*abs(N.z);
        vec2 grain=vec2(p.z+.38*p.x,p.y);
        float curl=f(grain*vec2(1.1,.22)).r-.5;
        float fibre=f((grain+vec2(.019*curl,0.))*vec2(5.3,.51)).g-.5;
        vec3 walnut=wood(id,N)*(1.+.64*fibre*abs(N.x));
        vec3 bounce=vec3(1.46,.948,.615)*shelf;
        // Soft silhouette on the panel, sharp ring right at the foot.
        float shade=blob(vec2(vessel.y/.112,(y-.077)/.315));
        float foot=length(vessel)-.071;
        occlusion*=1.-.52*shade-.43*fall(foot,.021)*fall(y,.006);
        return walnut*occlusion*(bounce+vec3(1.16,.97,.59)*energy);
      }
      if(k==41.){
        vec2 q=vec2(p.x*.67+p.z,p.y);
        float grit=f(q*14.5).r-.5;
        float kiln=f(q*3.).b+.69*grit;
        float sky=sat(dot(N,vec3(-.78,.48,-.395)));
        float sheen=pow(sat(dot(N,normalize(V+vec3(-.37,.86,-.354)))),12.);
        float light=.32+.64*sky+1.17*sat(N.y);
        // Rings left by the thrower's fingers, closer together on the neck. Dry ash on the shoulder, bare iron clay below.
        float turn=y*(y>.33?1090.:640.)+1.9*sin(y*131.)+2.2*tmNoise(vec2(y*47.,q.x*3.));
        float ring=sin(turn)*(1.-smoothstep(.45,1.7,fwidth(turn)));
        float ash=S((N.y-.12+.6*(tmNoise(vec2(q.x*37.,y*11.))-.5)+.3*(kiln-.5))*2.4);
        float speck=(1.-smoothstep(.0006,.0022,length(fwidth(q))))*(tmNoise(q*620.)-.5);
        vec3 c=mix(vec3(.045,.032,.022),vec3(.058,.044,.031),.70*ash)*light*(.68+.50*kiln)*(1.+.085*ring+.30*speck);
        // The shielded lamp overhead, and the tall window of the room as one soft upright bar.
        float bar=pow(sat((dot(reflect(-V,N),vec3(-.93,0.,.36))-.70)/.30),5.)*S(1.75-abs(y-.18)*9.);
        c+=vec3(.051,.036,.019)*sheen*(1.+.36*grit)+vec3(.030,.026,.021)*bar*(.8+.4*ring);
        return c*(1.-.73*fall(y,.014));
      }
      if(k==42.)return vec3(.069,.032,.012)*(.34+.51*id+.78*sat(N.y));
      float vein=1.-smoothstep(.0,.058+fwidth(tag.z),abs(tag.z));
      // Side veins run out from the rib to every tooth. The lamp stands above, so a leaf held flat glows through.
      float side=abs(fract(tag.w*7.+abs(tag.z)*3.4)-.5),fine=1.-smoothstep(.5,1.3,fwidth(tag.w*7.));
      float web=fine*(1.-smoothstep(.03,.12,side));
      vec3 maple=mix(vec3(.176,.028,.008),vec3(.63,.142,.042),id);
      maple*=1.+.16*(tmNoise(vec2(tag.z*9.+id*31.,tag.w*6.))-.5)-.13*web;
      vec3 through=vec3(.27,.060,.010)*(.35+.65*id)*sat(.35+.65*abs(N.y))*(.55+.45*S((y-.35)*1.6));
      return (maple*(.57+.41*N.y+.22*tag.w+.20*vein+.28*sat(y-.69))+through*(.42+.16*tag.w))*vec3(1.30,1.46,1.40);
    }
    void main(){
      if(p.y>cut)discard;
      // The B4 leaf shares the survey wave with the C5 lining.
      bool leaf=survey.y<16.&&p.x>4.52&&p.x<4.76&&abs(p.z-15.24)<.4475&&p.y>.0111&&p.y<2.454;
      if((leaf?doorPhase:phase)<=0.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
      vec3 V=normalize(cameraPosition+vec3(30.,0.,24.)-p),N=normalize(n);
      if(dot(N,V)<0.)N=-N;
      float k=tag.x,id=tag.y;
      bool tea=survey.y>16.;
      vec3 c;
      if(p.x<0.)c=outside(k,id,N);
      else if(k>5.5&&k<6.5)c=vec3(2.63,1.63,.59)*id;
      else if(!tea&&k==1.){
        float corner=min(min(p.x-.17,8.842-p.x),min(p.z-8.155,(p.x<4.65?14.381:15.845)-p.z));
        vec3 amb=vec3(.91,1.03,1.16)+vec3(.3,.41,.62)*exp(-.17*p.x);
        c=cedarCourse(p.xz,V,amb)*(1.-.31*fall(corner,.18));
      }
      else if(k==5.&&id>4.)c=blackened(N,V,id);
      else if(tea&&k==4.)c=silverReed(tag.zw,N,V);
      else if(tea&&k==27.)c=vec3(.84,.598,.291)*(.54+.48*id+.25*N.y-.095*N.x);
      else if(tea&&k==26.){
        vec3 reflected=reflect(-V,N);
        float spec=pow(sat(.43-.45*reflected.x+.27*reflected.y),11.);
        c=vec3(.308,.124,.032)*(.41+.31*N.y+.23*abs(N.x)+.105*f(uv(N)*3.3).g)
          +vec3(1.13,.76,.36)*spec;
      }
      else if(!tea&&k==32.)c=indigoShade(N,V);
      else if(!tea&&k==36.)c=light(N,V,bayPrint(),k,false);
      else if(!tea&&k==37.){
        vec3 R=reflect(-V,N);
        c=vec3(.49,.267,.088)*(.27+.31*sat(N.y)+.56*mask(R.y-.38,.16,.113)+.27*pow(1.-sat(dot(V,N)),2.));
      }
      else if(!tea&&k==38.)c=bronzeGlass(N,V);
      else if(!tea&&k==39.)c=light(N,V,(id>1.5?vec3(.021,.042,.071):vec3(.194,.081,.039))*(.86+.25*f(p.xz*5.).b),k,false);
      else if(!tea&&k==33.)c=lampPaper(N,V);
      else if(!tea&&k==34.)c=lampBronze(N,V);
      else if(!tea&&k==35.)c=vec3(.458,.166,.047)*(.741+.259*N.y);
      else if(!tea&&k>27.5)c=light(N,V,bayTextile(k,id,N,V),k,false);
      else if(!tea&&k==26.)c=light(N,V,moonWeave(N,V),k,false);
      else if(tea&&k>=40.)c=niche(k,id,N,V);
      else if(tea&&k>23.5&&k<25.5)c=curtain(N,V);
      else if(k>23.5){
        float rib=edge(abs(fract((p.y-.611)*57.+.5)-.5),.076);
        float pulp=.965+.087*(f(uv(N)*11.).r-.5);
        float core=pow(sat(dot(N,V)),3.);
        c=k>24.5?vec3(.483,.219,.072):vec3(1.89,.817,.256)*pulp*(.627+.787*core)*(1.-.62*rib);
      }else {
        bool charcoal=tea&&k==0.&&p.z>23.82&&N.z<-.6;
        bool bamboo=!tea&&k==0.&&p.x>8.83&&N.x<-.92;
        vec3 base=vec3(${host.SerraSurvey.chalk});
        if(charcoal)
          base=${suite.charcoal}*(.86+.258*f(p.xy*.45).r+.146*(f(p.xy*3.6).b-.5));
        if(k<.5)base*=.935+.141*f(uv(N)*.54).g+.136*(f(uv(N)*7.).a-.5);
        else if(k<2.5)base=silverBoards(k,V);
        else if(!tea&&k==7.&&abs(id-3.46)<.001)base=darkBoard(N,V);
        else if(tea&&k==7.&&p.x<2.59&&p.z>19.14&&p.z<22.44)base=teaWood(id);
        else if(tea&&k==3.&&abs(id-.22)<.001)base=teaDrum(N,V);
        else if(!tea&&k==7.&&abs(id-2.893)<.001){
          vec4 curl=f(p.yx*vec2(.632,7.572));
          base=vec3(.079,.045,.027)*(.986+.565*(curl.g-.5)+.326*(curl.r-.5));
        }
        else if(abs(k-7.)<.4)base=wood(id,N);
        else if(k<3.5)base=vec3(.585,.427,.283)*(.721+.452*f(vec2(p.x+p.z,p.y*11.)).b);
        
        else if(abs(k-8.)<.4||abs(k-9.)<.4||abs(k-14.)<.4||k>17.5&&k<20.5)base=cloth(k,id,N,V,tea);
        else if(!tea&&k==10.&&id>4.7)base=wallPot(N,V);
        else if(!tea&&k==12.&&id>1.)base=id>3.?
          vec3(.089,.087,.033)*(.762+.614*abs(tag.w)+.29*tag.z):
          vec3(.446,.31,.132)*(.59+.67*fract(id));
        else if(abs(k-10.)<.4)base=vec3(.038,.026,.021)*(.813+.41*f(uv(N)*8.32).g);
        else if(k<11.5)base=vec3(.139,.069,.028);
        else if(k<12.5)base=mix(vec3(.092,.012,.003),vec3(.384,.057,.014),fract(id))*(.48+.62*tag.w+.223*p.y);
        else if(k<13.5)base=vec3(.112,.142,.019)*(.55+id);
        else if(tea&&k==15.&&p.x>8.31){
          vec2 pt=p.xz-vec2(${suite.dresser.wall-suite.dresser.depth-.009},${suite.dresser.z});
          vec4 grain=f(uv(N)*19.);
          float stone=.93+.16*grain.g-.32*smoothstep(.747,.84,grain.r);
          vec3 R=reflect(-V,N);
          float streak=blob(vec2((R.z+.12)*6.,R.y*1.4))*sat(-R.x);
          float edge=pow(1.-sat(dot(V,N)),3.);
          if(id==1.){
            vec2 q=pt-vec2(${tray.x},${tray.z});
            float d=min(length(q-vec2(.018,-.093))-.045,length(q-vec2(-.019,.064))-.059);
            base=vec3(.57,.493,.381)*stone*(1.-.65*fall(d,.013));
          }else if(id==2.){
            base=vec3(.263,.071,.018)*(.63+.43*N.y-.36*edge)+vec3(.77,.56,.35)*(streak+.18*edge);
          }else if(id==3.)base=vec3(.692,.637,.548)*stone+.18*streak;
          else{
            float d=length(pt-vec2(${dish.x},${dish.z}));
            base=mix(vec3(.135,.283,.254),vec3(.068,.088,.068),mask(d-.182,.002,.001))*stone;
            base+=vec3(.468,.558,.558)*(.61*streak+.16*edge);
          }
        }
        else if(k<15.5)base=vec3(.62,.51,.37);
        else if(tea&&k==16.)base=journal(id,tag.z,tag.w,N);
        else if(k<16.5)base=id>3.5?vec3(.223,.157,.105):vec3(.74,.655,.55);
        else if(k>22.5)base=vec3(.014,.012,.009);
        else base=vec3(.086,.046,.011);
        if(bamboo)base=silverBamboo(N,V);
        // Ink on the writing wall receives the same daylight and lamp as the plaster.
        if(tea&&k==0.&&abs(p.z-17.619)<.001&&N.z>.99&&p.x<4.65)
{
          // Dry bristles keep their edge when we stand close: give back what the enlargement blurs away.
          vec2 at=vec2((p.x-.15)/4.5,p.y/3.55);
          vec3 line=texture2D(pine,at).rgb,wash=texture2D(pine,at,1.7).rgb;
          base*=clamp(line+.60*(line-wash),0.,1.);
        }
        c=light(N,V,base,k,tea);
        // The pale wall returns more of the cool window light.
        if(k==0.&&!charcoal&&!bamboo){
          vec3 bounce=tea?vec3(1.64,1.655,1.804):vec3(1.12,1.27,1.43);
          c*=mix(bounce,vec3(1.),smoothstep(.74,1.65,c.g));
        }
        // Dust and plaster in the light immediately behind the board.
        if(bamboo){
          float y=max(0.,p.y-1.125);
          c+=vec3(.223,.096,.025)*mask(p.z-12.29,2.89,.122)*fall(y,.059)*smoothstep(1.11,1.13,p.y);
        }
      }
      vec3 origin=vec3(survey.x,.05,survey.y);
      vec3 delta=p-origin;
      if(p.x<0.)delta.x=-origin.x;
      float front=leaf?surveyFront(p-vec3(4.58,.05,16.76),doorPhase,6.16):surveyFront(delta,phase,survey.z);
      gl_FragColor=surveySurface(c,front);
    }
  `;
  // A single ink wash in wall coordinates. Stalk joints, the arcing bough
  // and each tapered leaf are drawn from seeded curves. Kept off the network.
  function bamboo(compact){
    const w=compact?1536:3072,h=w*3/8;
    const sheet=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
    sheet.width=w;sheet.height=h;
    const c=sheet.getContext('2d',{willReadFrequently:true}),rand=host.SerraEntry.random(3713);
    c.scale(w/1000,h/375);
    c.fillStyle='#fff';c.fillRect(0,0,1000,375);
    const dark='#100f0e',fiber=host.SerraEntry.random(8153);
    // Width and wash pressure vary independently from root to tip.
    function mark(x,y,u,v,a,b,width,end,alpha,leaf=false){
      const r=Math.hypot(a-x,b-y)||1,nx=(y-b)/r,ny=(a-x)/r;
      const wash=c.createLinearGradient(x,y,a,b);
      wash.addColorStop(0,leaf?'#524c45':'#110e0d');
      wash.addColorStop(.28,dark);wash.addColorStop(.74,leaf?'#332f2a':'#39332e');
      wash.addColorStop(1,leaf?'#918b85':'#251e17');
      c.fillStyle=wash;c.globalAlpha=alpha;
      const steps=leaf?11:18;
      function trace(sign){
        for(let j=0;j<=steps;j++){
          const t=sign<0?1-j/steps:j/steps,s=1-t;
          const X=x*s*s+u*2*s*t+a*t*t,Y=y*s*s+v*2*s*t+b*t*t;
          const blot=leaf?Math.pow(Math.max(0,Math.sin(t*Math.PI)),.77)*(1.19-.79*t):1;
          const off=(width*s+end*t)*sign*.5*blot*(.955+.09*rand())*(leaf?1.:1.-.125*Math.sin(t*Math.PI));
          c.lineTo(X+nx*off,Y+ny*off);
        }
      }
      c.beginPath();c.moveTo(x,y);trace(1);trace(-1);c.closePath();c.fill();
      // The split tip loads one side of each stroke. The first reed
      // carries longer draughts and a dry bundle just inside the edge.
      if(width>6){
        const thick=!leaf&&width>8;
        const w=thick?width*.139:width*.19;
        c.save();c.clip();
        for(let l=0;l<(thick?13:5);l++){
          const shift=l===0?w:width*(fiber()-.5)*.93;
          const d=shift+width*(fiber()-.5)*.12;
          c.lineWidth=l===0?w*1.2:.23+.62*fiber();
          c.strokeStyle=l>1&&l%4===0?'#000':'#fffcf4';
          c.globalAlpha=alpha*(l===0?.237:.083+fiber()*.366);
          c.beginPath();c.moveTo(x+nx*shift,y+ny*shift);
          c.quadraticCurveTo(u+nx*d,v+ny*d,a+(leaf?0:nx*d),b+(leaf?0:ny*d));c.stroke();
        }
        c.restore();
        // Leave the original spray sequence untouched.
        for(let j=0;j<8;j++)rand();
      }
    }
    function spray(x,y,angle,L,gain){
      const a=x+Math.cos(angle)*L,b=y+Math.sin(angle)*L;
      const end=[a,b];
      const bow=L*(rand()-.3)*.19;
      mark(x,y,(x+a)*.5,(y+b)*.5-bow,a,b,L*.028,.25,gain);
      const n=5+Math.floor(3*rand());
      for(let i=0;i<n;i++){
        const t=.2+.77*i/n,sign=i%2?1:-1;
        const m=x+(a-x)*t,l=y+(b-y)*t-2*t*(1-t)*bow;
        const theta=angle+sign*(.39+rand()*.94),length=L*(.446+rand()*.518);
        const dx=Math.cos(theta)*length,dy=Math.sin(theta)*length;
        mark(m,l,m+dx*.56+dy*(rand()-.5)*.39,l+dy*.43-length*.16,
             m+dx,l+dy+length*.22,length*(.183+.099*rand()),length*.083,gain*(.68+.29*rand()),true);
      }
      mark(a,b,a+Math.cos(angle)*L*.46,b+Math.sin(angle)*L*.36-L*.094,
           end[0]+Math.cos(angle)*L*.74,end[1]+Math.sin(angle)*L*.74+L*.1,
           L*.116,L*.036,gain*.91,true);
    }
    function culm(x,y,dx,dy,w,alpha){
      for(let j=0;j<6;j++){
        const a=x+dx,b=y+dy;
        mark(x,y,(x+a)/2-2,(y+b)/2,a,b,w,w*.907,alpha);
        mark(a-w*.52,b-w*.165,a-1,b-w*.09,a+w*.55,b+w*.135,w*.177,w*.11,alpha);
        c.globalAlpha=.6*alpha;c.strokeStyle='#e1ded5';c.lineWidth=w*.052;
        c.beginPath();c.moveTo(a-w*.43,b-2);c.quadraticCurveTo(a,b-1,a+w*.42,b+w*.196);c.stroke();
        x=a+1;y=b-2;w*=.91;dx*=1.12;
      }
    }
    // The diluted second impression sits behind the main stroke.
    culm(0,405,33,-95,17,.255);culm(89,412,72,-91,12,.34);
    for(let i=0;i<16;i++){
      const x=45+rand()*375,y=rand()*268-43;
      spray(x,y,rand()*2-1,54+rand()*54,.172+.16*rand());
    }
    for(let i=0;i<12;i++){
      const x=72+rand()*387,y=rand()*96;
      spray(x,y,rand()*2-1,49+rand()*64,.196+.25*rand());
    }
    culm(35,424,29,-95,38,.973);culm(73,402,52,-101,19,.85);
    mark(110,348,307,-23,751,118,7,.9,.9);
    mark(402,99,612,41,862,182,3.5,.44,.77);
    mark(87,244,186,102,365,161,4,.26,.88);
    mark(153,266,307,135,465,237,2,.34,.78);
    for(const [x,y,angle,size,a] of [
      [67,284,-2.5,76,.83],[95,210,-.79,121,.96],[176,163,-.27,77,.83],
      [219,149,.49,93,.96],[257,135,-1.02,116,.93],[345,91,-.71,104,.77],
      [392,60,.24,84,.66],[287,194,.76,106,.97],[338,193,.11,73,.68],
      [398,108,.43,90,.991],[514,88,.59,91,.98],[605,87,-.41,75,.77],
      [635,91,.55,110,.91],[707,115,.31,88,.94],[802,150,.452,103,.79],
      [163,43,.4,65,.95],[201,5,.36,74,.92],[163,59,2.79,79,.83]
    ])spray(x,y,angle,size,a);
    // The seed canvas has a white ground. Pack positive coverage, top
    // row first, with a neutral colour space and no transparent borders.
    const data=c.getImageData(0,0,w,h).data;
    const mask=new Uint8Array(w*h);
    for(let j=0;j<mask.length;j++)mask[j]=255-data[4*j];
    const tex=new T.DataTexture(mask,w,h,T.RedFormat,T.UnsignedByteType);
    tex.name='B4 | brush coverage';
    tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
    tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;
    return tex;
  }
  // Resolve blocker coverage before filtering. Averaging raw depths turns
  // holes between the flowers and the backboard into opaque stair steps.
  // R stays available for objects at arbitrary heights and G for contact.
  function receivers(bytes,n,silver){
    const stride=4*n,step=11/n;
    const coverage=distance=>{
      const t=Math.min(1,Math.max(0,(distance-.034)*10));
      return Math.round(255*t*t*(3-2*t));
    };
    for(let row=0;row<n;row++){
      const wallHeight=silver?Math.max(.011,(15+(row+.5)*step-sun.wallZ)/castZ):.437;
      const end=(row+1)*stride;
      for(let i=row*stride;i<end;i+=4){
        const height=bytes[i]*(4/255);
        bytes[i+2]=coverage(height-.022);
        bytes[i+3]=coverage(height-wallHeight);
      }
    }
    // Two sliding box passes approximate a soft penumbra. The lower
    // elevation of the sun stretches the footprint along the boards.
    // Process both receivers together in the unused blue and alpha bytes.
    const blue=new Uint8Array(n),alpha=new Uint8Array(n);
    function pass(dx,dy,r){
      const inv=1/(r*2+1);
      for(let row=0;row<n;row++){
        const start=dy*row+2;
        for(let k=0,i=start;k<n;k++,i+=dx){
          blue[k]=bytes[i];alpha[k]=bytes[i+1];
        }
        let b=r*blue[0],a=r*alpha[0];
        for(let k=0;k<=r;k++){b+=blue[k];a+=alpha[k];}
        for(let j=0,i=start;j<n;j++,i+=dx){
          bytes[i]=b*inv+.5;bytes[i+1]=a*inv+.5;
          const plus=Math.min(n-1,j+r+1),minus=Math.max(0,j-r);
          b+=blue[plus]-blue[minus];a+=alpha[plus]-alpha[minus];
        }
      }
    }
    const wide=.05/step,narrow=.026/step;
    pass(4,stride,Math.floor(wide));
    pass(4,stride,Math.ceil(wide));
    pass(stride,4,Math.round(narrow));
    pass(stride,4,Math.round(narrow));
  }
  function visibility(g,compact,mid,stops){
    // Project the actual two curtain tracks onto the glazing plane.
    const silver=mid===20;
    if(silver)stops.set(16,16,25,25);else stops.set(9,9,15,15);
    const n=compact?384:768,bytes=new Uint8Array(4*n*n);
    const X=new Float32Array(g.p.length/3),Y=new Float32Array(X.length),Z=new Float32Array(X.length);
    for(let j=0;j<X.length;j++){
      const x=g.p[3*j],y=g.p[3*j+1],z=g.p[3*j+2];
      X[j]=n*(x+(silver?castX:2.68)*y)/11;Y[j]=n*(z-mid+5+(silver?castZ:-.576)*y)/11;
      const kind=g.a[4*j],fabric=silver&&(kind===24||kind===25);
      if(fabric){
        const edge=z-sun.forward*(x-sun.frameX);
        if(z<mid){
          if(kind===24)stops.x=Math.max(stops.x,edge);
          else stops.y=Math.max(stops.y,edge);
        }else{
          if(kind===24)stops.w=Math.min(stops.w,edge);
          else stops.z=Math.min(stops.z,edge);
        }
      }
      const indigo=!silver&&kind===32;
      if(indigo){
        const edge=z+.215*x;
        if(z<mid)stops.x=Math.max(stops.x,edge);
        else stops.w=Math.min(stops.w,edge);
      }
      Z[j]=(fabric||indigo)?0:y*63.75;
    }
    host.SerraRaster(g.i,X,Y,Z,n,0,bytes);
    for(let j=0;j<X.length;j++){
      X[j]=n*g.p[3*j]/11;Y[j]=n*(g.p[3*j+2]-mid+5)/11;
    }
    host.SerraRaster(g.i,X,Y,Z,n,1,bytes);
    receivers(bytes,n,silver);
    const t=new T.DataTexture(bytes,n,n);
    t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
    t.needsUpdate=true;return t;
  }
  host.SerraGuestFinish=(uniforms,compact,g)=>{
    uniforms.painting={value:uniforms.survey.value.y>16?host.SerraReeds.create(compact):bamboo(compact)};
    uniforms.pine={value:uniforms.survey.value.y>16?host.SerraGuestPine(compact):uniforms.painting.value};
    const stops=new T.Vector4();
    uniforms.curtainStops={value:stops};
    uniforms.depthMap={value:visibility(g,compact,uniforms.survey.value.y>16?20:12,stops)};
    return new T.ShaderMaterial({uniforms,name:'Guest wing | ink and grain',vertexShader,fragmentShader,side:T.DoubleSide});
  };
})(globalThis);
