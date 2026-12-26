// K1. One material for both scales of detail. Coordinates are in metres.
(function(host){
  'use strict';
  const T=host.THREE,{sink,mixer,service,condiments}=host.SerraKitchenPlan;
  const [west,east]=host.SerraSurvey.diningDrapes;
  const vertexShader=`
    attribute vec4 stock;
    varying vec3 p,n;
    varying vec4 tag;
    void main(){
      p=position;n=normal;tag=stock;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`;
  const fragmentShader=`
    varying vec3 p,n;
    varying vec4 tag;
    uniform float cut,phase,uDining,salon;
    uniform sampler2D field,boughs,counterLight,yarn,knots;
    ${host.SerraSurvey.field}
    ${host.SerraSurvey.openPlan}
    float S(float a){return smoothstep(0.,1.,a);}
    float sat(float t){return clamp(t,0.,1.);}
    float sq(float t){return t*t;}
    float pool(vec2 q){return exp(-dot(q,q));}
    float band(float v,float w,float d){return 1.-smoothstep(w-d,w+d,abs(v));}
    float edge(float d,float r){
      float m=max(.0002,.61*fwidth(d));
      return band(d,r,min(r,m)+.38*m)*min(1.,r/m);
    }
    float ao(float d,float w,float k){return 1.-k*exp(-max(0.,d)/w);}
    vec4 f(vec2 q){return texture2D(field,q);}
    vec2 uv(vec3 N){return abs(N.y)>.69?p.xz:abs(N.z)>.6?p.xy:p.zy;}
    vec3 ray(vec3 N,vec3 V){return 2.*dot(N,V)*N-V;}
    ${host.SerraTimber}
    ${host.SerraCedarCourse}
    const float firstSpot=17.86-143.*.11875;
    const vec3 warm=vec3(1.,.68,.354);
    const vec3 sun=vec3(1.,.74,.446);
    const vec3 sky=vec3(.941,.873,.797);
    const vec3 white=vec3(1.,.963,.877);
    const vec2 sinkAt=vec2(${sink[0]},${sink[1]});
    const vec2 tapAt=vec2(${mixer.x},${mixer.base});
    const vec2 trayAt=vec2(${service.centre.join(',')});
    const vec2 cupA=vec2(${service.settings[0].slice(0,2).join(',')});
    const vec2 cupB=vec2(${service.settings[1].slice(0,2).join(',')});
    const vec2 milk=vec2(${service.settings[2].slice(0,2).join(',')});
    float key(vec3 N){
      return sat(dot(N,normalize(vec3(.48,1.,-1.053))));
    }
    // Broad reflections of the curtain, pendant and north light wells
    // break into narrow lines on a brushed or curved edge.
    vec3 shine(vec3 N,vec3 V,float hardness){
      vec3 R=ray(N,V);
      float window=S((-R.z-.22)*3.1)*S((R.y+.183)*4.5)*(.5+.5*band(R.x,.429,.139));
      float skylight=pow(max(R.y,0.),12.);
      float frame=pow(1.-abs(R.z+.37)*.54,hardness*32.);
      float source=clamp(p.x+R.x*(2.148-p.y)/max(R.y,.17),12.078,15.922);
      vec3 lamp=vec3(source,2.148,4.15)-p;
      float rail=pow(sat(dot(R,lamp)*inversesqrt(max(.001,dot(lamp,lamp)))),hardness*54.);
      float lift=pow(sat(1.-dot(N,V)),4.);
      return sky*(.204*window+.215*frame+.331*skylight+.446*lift)+warm*.58*rail;
    }
    // A dark brushed bronze with wide warm cards, a vertical window
    // reflection and the strip of light across the worktop. The stroke
    // follows the turning axis, including around the curved bend.
    vec3 mixerMetal(vec3 N,vec3 V,float id){
      vec3 R=ray(N,V);
      float fres=pow(1.-sat(dot(N,V)),5.);
      vec3 tint=mix(vec3(.618,.352,.171),white,fres);
      float u=tag.z*810.;
      float grain=(f(vec2(tag.z*11.3,.16+p.x*.347)).a-.47)*.084+
        .041*sin(6.283*u)*(1.-S(2.4*fwidth(u)));
      float head=S(3.*R.y);
      float jamb=band(R.z+.61,.106,.088);
      float keyLight=band(R.z+.848,.227,.114)*S(5.*(R.y+.31));
      float narrow=band(R.x+.314,.048,.043)*S(3.*R.z);
      float shade=.022+.094*head+.058*S(-3.*R.y)+.138*keyLight;
      vec3 c=tint*(shade+.443*jamb+.284*narrow);
      c+=tint*shine(N,V,1.34)*.838;
      c+=sun*tint*(.129+.456*key(N))*pow(sat(.4+.59*dot(N,V)),6.);
      // Under the pull-out tip the fine aerator grid fades with distance.
      if(id<.1){
        vec2 mesh=910.*(p.xz-vec2(tapAt.x,${mixer.outlet}));
        vec2 strands=cos(mesh*6.283);
        float m=1.-S(length(fwidth(mesh))*1.38);
        c=white*(.116+.095*m*max(strands.x,strands.y));
      }
      c*=id*1.12*(1.+grain)*ao(p.y-.931,.025,.49);
      return c;
    }
    vec3 steel(vec3 N,vec3 V,float id){
      vec2 q=p.xz-sinkAt;
      float h=p.y-.689;
      vec3 R=ray(N,V);
      vec2 rim=vec2(.441,.255)-abs(q);
      float foot=min(rim.x,rim.y);
      float up=S((N.y-.6)*2.5);
      float cavity=ao(.867-p.y,.046,.81)*ao(h,.041,.74);
      float wall=ao(foot,.114,.79)*ao(length(q)-.054,.015,.48);
      float grain=(f(uv(N)*vec2(.413,14.2)).g-.5)*.116;
      vec3 skyLight=sky*(.125+.28*key(N)+.25*sat(R.y));
      vec3 reflected=shine(N,V,.41)*.37;
      float rimLight=band(R.y-.446,.16,.151);
      vec3 c=vec3(.56,.57,.58)*(skyLight+reflected+sun*.18*rimLight);
      // Broad reflection of the recess in brushed steel. A soft shadow
      // from the outlet crosses the floor just in front of the drain.
      vec2 diff=q-vec2(-.035,.084);
      float tipShadow=pool(diff*vec2(16.,7.));
      c*=1.+grain;
      c*=1.-tipShadow*.24*up;
      if(id<.2)return c*mix(cavity,wall,up);
      if(id>1.5)return vec3(.012,.01,.008);
      float depth=.47+.41*S(q.x*9.+.5);
      float ring=length(q);
      float turned=.076*cos(ring*2420.)*(1.-S(fwidth(ring)*810.));
      return (c*.61+shine(N,V,1.39)*1.48)*id*ao(h+.017,.009,.82)*(depth+turned);
    }
    float foot(float d){return ao(d,.041,.73)*ao(d,.176,.41);}
    // Pores in the spring growth run across the bank in continuous leaves.
    // The same filtered signal drives the open grain, relief and oil sheen.
    vec3 ashNormal(vec3 N,float h){
      vec3 a=dFdx(p),b=dFdy(p),q=cross(b,N),r=cross(N,a);
      float det=dot(a,q);
      vec3 slope=sign(det)*(q*dFdx(h)+r*dFdy(h))/max(abs(det),1.e-10);
      return normalize(N-slope*min(1.,.26/max(.00001,length(slope))));
    }
    vec3 veneer(vec3 N,vec3 V,float id){
      bool bank=p.x>11.4, gable=id>10.&&id<20.;
      vec3 axis=id>20.?vec3(0.,1.,0.):(bank!=gable?vec3(1.,0.,0.):vec3(0.,0.,1.));
      float cutEnd=pow(abs(dot(N,axis)),6.);
      float along=dot(p,axis), across=axis.y>.5?p.x:p.y;
      float depth=axis.z>.5?p.x:p.z;
      vec2 offset=vec2(.317,.791)*id;
      vec2 raw=vec2(along,across);
      vec4 cloud=f(raw*vec2(.066,.295)+offset);
      vec4 sway=f(raw*vec2(.196,1.022)+offset+.1742);
      float u=across+.045*(cloud.r-.5)+.012*(sway.r-.5)+.007*sin(1.81*along+id);
      vec2 leaf=vec2(along,u);
      vec4 strands=f(leaf*vec2(.163,4.18)+offset);
      vec4 fine=f(leaf*vec2(.534,14.47)+offset.yx);
      // A shallow crown in the quarter cut and the small return around
      // the edge of the panel. Ring spacing near the face is 3.8 mm.
      float g=(u+.0029*strands.r+.0008*fine.r+.106*depth)*263.;
      float ringPx=fwidth(g);
      float width=.102+.121*sway.g;
      float phaseG=fract(g);
      float late=smoothstep(.92-width,.99-width,phaseG)*(1.-smoothstep(.96,1.,phaseG));
      late=mix(late,.117, smoothstep(.16,.73,ringPx));
      vec2 pore=mix(leaf*vec2(1.07,22.6),vec2(depth,u)*20.4,cutEnd)+offset;
      vec4 cell=f(pore);
      float vessels=smoothstep(.55,.77,cell.g)*smoothstep(.39,.64,cell.a);
      float fade=1.-smoothstep(.0007,.0036,fwidth(u));
      vessels*=fade;
      float fibre=(fine.g-.5)*(1.-smoothstep(.001,.005,fwidth(u)));
      float rays=smoothstep(.615,.78,f(vec2(along*15.17,across*1.49)+offset).r)*fade*.35;
      vec2 cut=boardGrain(vec2(along,u)+offset*3.1,fract(id*.137));
      float h=(.000064*(late-.117)-.000047*vessels+.000036*fibre)*fade;
      float rough=clamp(.482+.11*late+.19*vessels+.13*(cloud.g-.5)-.055*rays+.14*cutEnd,.37,.78);
      vec3 M=ashNormal(N,h);
      // Group several annual rings into a darker comb in the rift cut.
      // Filter the millimetre-scale detail before it reaches a pixel.
      float comb=(u+.0031*strands.r+.0019*sway.b)*62.;
      float bundles=pow(.5+.5*cos(comb*6.2831853),3.5);
      bundles=(bundles-.291)*(1.-smoothstep(.23,.8,fwidth(comb)));
      float grain=f(vec2(along*.145,u*.44)+offset).a-.5;
      float L=1.+.538*(cloud.r-.5)+.196*(sway.r-.5)+.268*(strands.r-.5)
        +.325*(strands.g-.5)+.314*(fine.r-.5)+.474*fibre-.324*late-.34*vessels+.104*rays
        +.181*grain-.123*bundles+.153*(sway.g-.5)+.62*cut.x;
      vec3 c=(bank?vec3(.088,.051,.024):vec3(.147,.085,.043))*max(.27,L)*(1.-.16*cutEnd);
      vec3 R=ray(M,V);
      float sheen=sq(1.-rough)*(.64+.36*sq(1.-sat(dot(M,V))));
      float skirt=band(R.y-.06,.216,.19)*S((-R.z-.189)*2.12);
      float arris=1.-max(abs(N.x),max(abs(N.y),abs(N.z)));
      vec3 gloss=(shine(M,V,1.65-rough)+.051*sky*skirt)*(.056+.31*arris)*sheen;
      if(bank){
        float corner=min(p.x-11.544,16.456-p.x);
        float under=1.-S((.839-p.y)*2.38);
        vec3 wash=warm*(.236*pool(vec2((p.y-.662)*3.491,0.))+.078);
        vec3 base=vec3(.409,.4,.393)+wash*band(p.z-4.57,.18,.15);
        base+=.51*key(M)+(.65-.316*under)*S((3.691-p.z)*4.2);
        float stools=band(mod(p.x-12.609+.736,1.472)-.736,.326,.219);
        base*=1.-.462*stools*pool(vec2(0.,(p.y-.437)*2.79));
        return (c*base+gloss)*foot(corner)*ao(p.y-.083,.146,.41)*ao(.867-p.y,.109,.74);
      }
      float led=pool((p.zy-vec2(3.78,1.982))/vec2(1.41,.296));
      float rim=pool((p.zy-vec2(4.303,.932))/vec2(1.45,1.286));
      float border=ao(3.57-p.y,.363,.584)*ao(p.z-.297,.219,.55)*ao(p.y-.069,.188,.537);
      vec3 light=vec3(.376,.364,.384)+.372*key(M)+sky*(.163+.397*exp(-.596*p.z));
      light+=warm*(.467*led+.161*rim+.132*exp(-1.19*p.y));
      // Continue the living room's 1.9 m light spacing above the bank.
      float rows=clamp(floor((p.z-firstSpot)/1.9+.5),0.,2.);
      float lateral=p.z-firstSpot-1.9*rows;
      light+=warm*.263*pool(vec2(lateral/.507,(p.y-2.814)/.634));
      light*=.892+.108*S((p.y-.278)*.627);
      if(p.x<9.24)light*=.735;
      float shade=1.+.165*pool((p.zy-vec2(4.041,1.602))/vec2(1.881,1.323));
      if(p.z<6.298&&p.x>9.8){
        float edgeZ=min(abs(p.z-1.811),min(abs(p.z-2.591),abs(p.z-4.946)));
        if(p.y>2.021||p.y<.866)edgeZ=min(edgeZ,abs(p.z-3.7685));
        float edgeY=abs(p.y-2.021);
        if(p.z<1.811||p.z>4.946)edgeY=min(edgeY,abs(p.y-.916));
        if(p.y<.866&&(p.z<1.811||p.z>2.591))edgeY=min(edgeY,abs(p.y-.474));
        float gap=min(edgeZ,edgeY);
        shade*=ao(gap,.009,.296);
      }
      // The deep curtain return blocks the high side light in the corner.
      // Keep the patch on the upper doors and clear of the oven glass.
      float lining=S((p.y-2.07)*.976)*S((3.395-p.z)*.625);
      return (c*light*shade+gloss)*border*(1.-.43*lining);
    }
    // Dark brushed bronze reads a narrow bright window, a ceiling slot
    // and the warm floor. Keep the three bands separate on the handle.
    vec3 grip(vec3 N,vec3 V,float id){
      vec3 R=ray(N,V);
      vec2 q=p.zy;
      float detail=1.-smoothstep(.0005,.0031,fwidth(q.y));
      float streak=(f(q*vec2(.84,21.)).g-.5)*detail;
      float r=.314+.121*(f(q*.41).r-.5)+.28*streak;
      float curtain=band(R.y-.052,.316,r*.64)*S((-R.z-.093)*2.1);
      float bar=band(R.y-.321,.057,r*.56)*S((R.x+.104)*2.);
      vec3 env=vec3(.043,.038,.031)+sky*.33*curtain+sun*.159*sat(-R.y)+warm*bar*.406;
      env+=shine(N,V,2.)*.528;
      vec3 F=mix(vec3(.83,.648,.345),vec3(1.),pow(1.-sat(dot(N,V)),5.));
      return (env+warm*.023)*F*(.364+.086*id-.192*r)*(1.+.29*streak);
    }
    // All coordinates in metres. The aggregate, buried clouds and fine
    // fractures share the mip field used by the floor and cabinet grain.
    // The large plum seam forks into the island end cut.
    vec3 breccia(vec2 q,out float rough,out float relief){
      vec2 pos=q;
      vec4 air=f(pos*.146+.84),cloud=f(pos*.416),fog=f(pos*1.047+.413);
      vec2 bend=.365*(air.rg-.5)+.158*(cloud.gr-.5)+.043*(fog.rg-.5);
      vec4 peb=f((pos+bend*.29)*2.853);
      vec4 lace=f((pos+.037*cloud.rg)*8.116);
      vec4 fine=f(pos*16.367);
      vec2 c=q+bend+.021*(peb.rg-.5)+.007*(lace.rg-.5);
      float x=c.x,y=c.y;
      float a=y-4.332-.117*sin(2.181*(x-15.013))+.34*S((13.021-x)*.847);
      float b=(y-3.947-1.333*(x-16.521))*.55;
      float d=(y-4.287-.891*(x-15.518))*.749;
      float h=(y-4.135+.974*(x-17.294))*.714;
      float core=min(abs(a),abs(b));
      float branch=min(abs(d),abs(h));
      branch=min(branch,min(abs(y-4.169-.834*(x-13.583)),abs(y-4.201+1.02*(x-13.516)))*.72);
      branch=min(branch,abs(y-4.398-1.137*(x-16.013))*.651);
      branch=min(branch,abs(y-4.476-.697*(x-12.987))*.86);
      float width=.071+.178*cloud.r+.079*(fog.r-.5);
      float wash=1.-smoothstep(width*.22,width*1.54,core);
      float ribbon=band(core,width*.5,width*.38);
      float run=band(branch,.046,.042);
      float broken=peb.b+.63*(fog.g-.5)+.45*(lace.g-.5);
      float split=abs(air.r+.519*(cloud.r-.5)+.296*(fog.r-.5)+.131*(peb.r-.5)-.56);
      float filament=band(split,.011,.014);
      float calcite=band(abs(broken-.49),.056,.06);
      float matrix=.219*(cloud.g-.5)+.701*(peb.r-.5)+.446*(fog.b-.5)+.412*(lace.r-.5);
      float line=edge(core-.012,.0046)*.74+edge(core-.042,.0026)*.56+edge(branch-.012,.0033)*.69;
      float flank=abs(a+.143*(air.g-.4)+.015*peb.b+.023);
      float shard=edge(flank-.084,.006)+.5*edge(branch-.068,.0033);
      float folds=sat(.175+wash*.85+run*.704);
      float shell=band(abs(core-width*(.565+.358*(cloud.g-.5))-.024*(peb.b-.5)),.007,.006);
      shell+=.846*edge(branch-.021-.016*(fog.g-.57),.0036);
      float fault=.46*edge(core-.085*cloud.r,.0125)+.285*edge(branch-.052*cloud.r,.011);
      float thread=band(abs(a+.168*air.r-.291*cloud.g-.026*peb.b),.015,.013);
      float plum=sat(.51*line+.236*shard+.249*wash+.145*ribbon+.266*run+.242*filament
        +folds*(.173*calcite+.93*matrix)-.186*S((fog.r-.514)*5.)
        +.65*fault+.456*shell+.333*thread);
      float chips=.36*edge(core-.014-.066*(peb.b-.5),.0016)+.26*edge(branch-.021,.0014);
      float base=1.+.32*(air.r-.5)+.361*(cloud.r-.5)+.26*(fog.g-.5)+.328*(peb.r-.5)
        +.175*(lace.r-.5)+.168*(fine.a-.5);
      vec3 ivory=vec3(.605,.401,.283)*base;
      vec3 grape=vec3(.082,.044,.038)*(.97+.41*matrix);
      vec3 body=mix(ivory,grape,plum*(.982+.061*lace.g));
      body+=chips*vec3(.265,.19,.156);
      rough=clamp(.174+.11*(cloud.r-.5)+.062*plum+.047*(fine.r-.5),.15,.338);
      relief=.000042*(peb.r-.5)+.000019*(lace.g-.5)-.000036*plum;
      return body;
    }
    vec3 waterfall(vec3 N,vec3 V){
      float x=p.x-14.,fall=clamp(.931-p.y,0.,.922);
      float distanceIn=max(0.,2.52-abs(x));
      float turn=sign(x)*smoothstep(1.385,2.44,abs(x));
      // On the 64 mm edge turn the pattern over the front as well.
      vec2 q=vec2(p.x+fall*turn,p.z+sign(p.z-4.15)*min(.064,min(fall,distanceIn))*S((abs(p.z-4.15)-.634)*10.));
      float rough,relief;
      vec3 stone=breccia(q,rough,relief);
      vec3 M=ashNormal(N,relief);
      float overhead=S((N.y-.126)*1.522);
      float grazing=pow(1.-sat(dot(M,V)),4.);
      vec3 R=ray(M,V);
      vec3 bounce=vec3(.501,.4,.342)+.381*key(M)+.087*sat(N.y)+.457*abs(N.x);
      bounce+=sun*.137*pool((p.xz-vec2(15.4,3.779))/vec2(2.61,1.244));
      vec3 base=stone*bounce*mix(vec3(1.),vec3(1.,.872,.824),overhead);
      // Intersect the reflected ray with the curtain track and roof
      // plane. Broaden the folds as the footprint or roughness rises.
      vec2 hit=p.xy+R.xy*((p.z-.287)/max(.146,-R.z));
      float win=S((-R.z-.224)*2.97)*S((hit.x-11.967)*2.344)*S((22.118-hit.x)*2.438);
      win*=S(hit.y/.36)*S((3.871-hit.y)/.731);
      float pitch=hit.x*4.56;
      float fold=.641+.321*cos(6.283185*(pitch+.089*sin(hit.x*14.97)))*(1.-smoothstep(.21,.78,fwidth(pitch)));
      fold*=.795+.205*cos(hit.x*14.57);
      float room=1.-smoothstep(.191,.469,rough);
      vec3 glare=sun*win*room*(.185+.754*grazing)*fold*mix(.463,1.,S(stone.g*2.391));
      vec2 roof=p.xz+R.xz*(3.571-p.y)/max(.153,R.y);
      vec2 roofUV=vec2(abs(roof.x-15.5),roof.y-5.5);
      float gap=min(roofUV.x,abs(roofUV.x-2.));
      glare+=sky*.134*band(gap,.597,.254)*band(roofUV.y,.6,.28);
      // Project the luminous face into the honed surface and broaden
      // its reflection by roughness and the projected pixel footprint.
      vec2 bar=p.xz+R.xz*(2.148-p.y)/max(.136,R.y)-vec2(14.,4.15);
      float beamBlur=.051+rough*.436+.475*min(.6,fwidth(bar.y));
      glare+=sun*.112*room*band(bar.x,1.922,beamBlur)*exp(-sq(bar.y/beamBlur))*S(R.y*4.);
      float bevel=1.-max(abs(N.x),max(abs(N.y),abs(N.z)));
      glare+=shine(M,V,1.16)*(.032+.67*bevel)+sun*bevel*1.087;
      float glint=edge(distanceIn,.00165)*S((.0041-fall)*302.);
      glare+=warm*.376*glint;
      vec2 uv=(p.xz-vec2(11.1,3.12))/vec2(6.,2.);
      float h1=texture2D(counterLight,uv,.97).a;
      float h2=texture2D(counterLight,uv,3.18).a;
      float ring=length(p.xz-vec2(15.27,4.132));
      float tap=length(p.xz-tapAt);
      // Dark reflection of the bowl on the seating side of its foot.
      vec2 dish=p.xz+R.xz*.085/max(R.y,.156)-vec2(15.27,4.132);
      float reflection=band(length(dish),.241,.126)*S(R.y*4.6);
      float shadow=ao(ring-.097,.077,.87)*ao(tap-.026,.04,.92);
      // Project the barrel in the moving reflection. At a grazing
      // angle the tip melts away sooner than the wide foot does.
      vec2 offset=tapAt-p.xz;
      float run=dot(offset,R.xz)/max(.032,dot(R.xz,R.xz));
      float height=run*R.y;
      float blur=.025+.241*abs(run);
      float barrel=band(length(offset-run*R.xz),.033,blur)*S(32.*run);
      float fillet=1.-smoothstep(.111,.29,height);
      shadow*=1.-.294*reflection;
      vec2 service=p.xz-trayAt;
      vec2 stain=service+R.xz*.027/max(.09,R.y);
      shadow*=ao(length(service)-.213,.029,.84);
      shadow*=1.-.303*band(length(stain),.254,.062)*S(5.*R.y);
      shadow*=1.-.46*barrel*fillet*S(18.*R.y)/(1.+5.*tap);
      shadow*=1.-.343*S(h1*2.2)-.219*S(h2*3.2);
      float joint=abs(distanceIn-fall);
      float seam=1.-.275*edge(joint,.00072)*S((.068-distanceIn)*296.)*abs(N.z);
      vec3 c=(base+glare)*mix(1.,shadow,overhead)*foot(p.y-.009)*seam;
      vec2 lip=abs(p.xz-sinkAt)-vec2(.441,.255);
      c*=ao(max(max(lip.x,lip.y),.931-p.y),.009,.31);
      return c;
    }
    vec3 upholstery(vec3 N,vec3 V,float hem){
      vec2 line=tag.zw;
      float panel=S((abs(N.y)-.68)*4.7)*S((abs(hem)-.064)*10.4);
      vec4 wool=mix(texture2D(yarn,line/.0624),texture2D(yarn,p.xz/.0624),panel);
      vec4 nap=mix(texture2D(knots,line/.1872),texture2D(knots,p.xz/.1872),panel);
      vec4 dye=f(vec2(p.x+1.12*p.z,p.y)*vec2(3.17,5.77));
      float crease=edge(hem,.00132);
      float cord=edge(hem-.004,.0023);
      float distPix=length(fwidth(line));
      float stitch=fract(line.x*(185./1.6848));
      float bow=sat(stitch/.74);
      float thread=edge(hem+.004,.00066)*(4.*bow*(1.-bow))*(1.-S(distPix*292.));
      float fuzz=pow(1.-sat(dot(N,V)),3.3);
      vec3 M=ashNormal(N,.00058*nap.r+.00037*wool.r+.00053*cord-.00057*crease);
      float crest=S((hem+.056)*21.)*(1.-S((hem-.017)*17.));
      float light=.301+.156*sat(N.x)+.602*key(M)+.295*sat(M.y);
      light+=.242*crest*sat(.28+.79*M.y+.25*key(M));
      float fibre=1.+1.084*(nap.r-.469)+.785*(nap.g-.5)+.193*(nap.b-.5);
      fibre+=.291*(wool.g-.5)+.28*(wool.r-.55)+.103*(dye.g-.5);
      float join=1.-.41*crease+.077*cord+.14*thread;
      float recess=ao(p.y-.58,.026,.51);
      float inner=S(hem*10.)*S((-M.z-.091)*1.74);
      recess*=1.-.445*inner*pool(vec2((p.y-.678)*15.,0.));
      vec3 linen=vec3(.759,.394,.231);
      vec3 c=linen*clamp(fibre,.24,1.99)*light*join+sun*.125*fuzz;
      return c*recess;
    }
    vec3 frameMetal(vec3 N,vec3 V,float value,bool brass){
      vec3 R=ray(N,V);
      vec3 gloss=shine(N,V,1.23);
      float wash=band(R.x-.13,.087,.082)+.74*band(R.z+.41,.094,.08);
      vec3 c=brass?vec3(.81,.37,.122)*(.084+.41*key(N)+.276*wash+1.36*gloss):
        vec3(.037,.022,.014)*(.741+.986*key(N)+.66*wash)+gloss*.124;
      return c*value*ao(p.y-.009,.021,.654)*ao(.573-p.y,.12,.685);
    }
    vec3 niche(vec3 N,vec3 V){
      float d=min(p.z-2.593,4.941-p.z);
      float oc=ao(d,.117,.483)*ao(abs(p.y-.928)+abs(p.x-9.231),.103,.391);
      vec2 oil=p.xz-vec2(${condiments.oil}),salt=p.xz-vec2(${condiments.salt});
      // Honed work shelf. The joint at the upstand breaks the tile grid.
      if(p.y<=.9271){
        vec4 grit=f(uv(N)*15.);
        float shade=ao(length(oil)-.052,.064,.85)*ao(length(salt)-.056,.05,.81);
        return vec3(.398,.333,.253)*(.77+.18*grit.g+.09*grit.a+.19*key(N))*oc*shade;
      }
      // Four courses of narrow glazed tiles wrap the oven return.
      vec2 pitch=vec2(2.307/32.,1.065/4.);
      vec2 q=vec2(4.922-p.z+max(0.,p.x-9.233),p.y-.927);
      vec2 tile=q/pitch,dist=(.5-abs(fract(tile)-.5))*pitch;
      float seam=min(dist.x,dist.y);
      float joint=edge(seam,.00125);
      float tone=fract(52.982*fract(dot(floor(tile),vec2(.06711,.00583))));
      vec4 glaze=f(q*4.13);
      float ridge=smoothstep(.0009,.0048,seam);
      vec3 M=ashNormal(N,.00055*ridge+.00024*glaze.g);
      vec3 body=mix(vec3(.444,.426,.339),vec3(.663,.627,.539),tone);
      body*=.96+.086*glaze.r;
      body=mix(body,vec3(.207,.175,.134),.83*joint);
      float task=exp(-abs(1.981-p.y)*3.755)*ao(d,.226,.853);
      vec3 c=body*(vec3(.455,.411,.357)+warm*(.86*task+.145+.36*exp(-abs(1.981-p.y)*16.)));
      c+=shine(M,V,1.28)*(.039+.08*(1.-ridge))*(1.-joint);
      return c*oc*(1.-.32*pool(vec2(oil.y/.112,(p.y-1.032)/.192))
                      -.27*pool(vec2(salt.y/.131,(p.y-.96)/.104)));
    }
    // Glazed oven door. See the rack through the window at 66 mm
    // depth. Reflect the curtained glazing and floor on its outside.
    vec3 oven(vec3 V,float h){
      vec2 q=vec2(p.z-2.201,p.y-h);
      vec2 r=q-V.zy*.066/max(.26,V.x);
      vec3 c=vec3(.0058,.0049,.004);
      float aperture=band(q.x,.292,.004)*band(q.y-.232,.155,.005);
      float rack=edge(r.y-.14,.00175)+edge(r.y-.243,.00175)+edge(r.y-.337,.00175);
      float guard=band(r.x,.268,.011);
      float sides=band(abs(r.x)-.271,.005,.003);
      c+=aperture*vec3(.039,.030,.021)*(.212*guard+.811*rack*guard+.288*sides);
      c+=edge(abs(q.x)-.374,.0009)*white*.033;
      vec3 R=vec3(V.x,-V.y,-V.z);
      vec2 hit=p.xy+(p.z-.268)*R.xy/max(.183,-R.z);
      float gate=S((-R.z-.191)*4.)*S((hit.y+.18)*2.7)*S((3.82-hit.y)*2.3);
      float light=gate*S((hit.x-10.61)*1.282)*S((21.85-hit.x)*1.14);
      // Keep a soft edge in the moving strip and remove distant folds.
      float ripple=1.-smoothstep(.041,.206,fwidth(hit.x));
      float fold=.71+.13*cos(hit.x*2.1)+.16*ripple*cos(hit.x*28.5);
      float shine=pow(1.-sat(V.x),4.);
      c+=vec3(.047,.037,.026)*(.13+light*fold)*(.39+shine+.46*aperture);
      c+=sun*.013*S((-R.y-.26)*3.)*(1.-gate);
      // The two display windows and the physical pilot lights below
      // the selector retain their outlines in the oblique view.
      float fascia=band(q.y-.554,.026,.002)*band(q.x,.073,.003);
      c+=white*fascia*.026;
      c+=warm*fascia*edge(q.y-.554,.0013)*band(q.x-.026,.016,.002)*.123;
      return c;
    }
    // Warm charcoal lining. The folded ridges admit a grazing strip
    // of window light and the weight at each end closes off the weave.
    vec3 drape(vec3 N,vec3 V){
      vec2 uv=tag.zw;
      float full=p.x<17.?${(west[1]-west[0])*1.69}:${(east[1]-east[0])*1.69};
      float edgeDist=min(uv.x,full-uv.x);
      float side=edge(edgeDist-.022,.0013);
      float hem=edge(uv.y-.033,.0012);
      float tape=S((.074-edgeDist)*134.)+.52*S((.092-uv.y)*189.);
      float lip=1.-.36*side-.25*hem-.183*tape;
      vec4 wool=texture2D(yarn,uv/.0624);
      vec4 dye=f(uv*vec2(3.84,.72));
      float slub=1.+.588*(wool.g-.49)+.475*(wool.r-.49)+.205*(dye.g-.51);
      float crest=S((p.z-.394)*8.36);
      float occl=.495+.505*crest;
      float east=step(17.,p.x);
      vec3 lit=vec3(N.x*(1.-2.*east),N.y,N.z);
      float bend=sat(lit.x*.89+.53);
      float crossLight=pow(sat(dot(lit,normalize(vec3(.874,.097,.63)))),3.);
      float haze=.12*pow(1.-sat(dot(N,V)),3.);
      float spill=.729+.341*S((uv.y-.18)*.734)-.552*S((uv.y-1.39)*.619);
      spill*=1.+east*.26;
      vec3 base=vec3(.066,.033,.0141)*(.353+.401*bend+.695*crossLight+haze);
      vec3 glow=vec3(.484,.238,.097)*exp(-min(abs(p.x-${west[1]}),abs(p.x-${east[0]}))*5.88)*(.37+bend)*(.41+.59*crest);
      float crestLight=pow(sat(lit.x*.78+.781*N.z),8.);
      vec3 rim=vec3(.074,.054,.032)*crestLight*S((uv.y-2.56)*2.14);
      vec3 c=(base+glow+rim)*occl*slub*lip*spill;
      return c*ao(p.y-.009,.127,.66)*ao(3.568-p.y,.238,.53);
    }
    vec3 soffitMetal(vec3 N,vec3 V,float ring){
      float cup=smoothstep(4.,5.8,ring);
      float rim=pow(1.-sat(dot(V,N)),3.);
      float gleam=pow(sat(dot(reflect(-V,N),normalize(vec3(.27,-.79,.51)))),16.);
      vec3 R=reflect(-V,N);
      float bandLight=smoothstep(.28,.97,R.z)*smoothstep(.07,.66,-R.y);
      float bevel=1.-smoothstep(1.,3.5,abs(ring-2.));
      vec3 metal=vec3(.013,.006,.002)+vec3(.094,.039,.012)*(.37*rim+gleam);
      metal+=vec3(.142,.075,.032)*bandLight*bevel;
      // A warm return inside the cone carries the lens through the
      // oblique view over the bar.
      return metal+vec3(1.431,.644,.191)*cup;
    }
    // The room continues to the dining table on the same lower level.
    // Sample the living room grain in house coordinates. Only the light
    // field, plaster around the wells and contact at the walls change.
    vec3 cedar(vec3 V){
      vec2 a=abs(p.xz-vec2(15.5,5.5));
      float well=max(min(a.x,abs(a.x-2.)),a.y)-.6;
      float bank=max(p.x-9.842,p.z-6.298);
      float end=min(bank,24.91-p.x);
      float passage=band(p.x-15.,4.,.116);
      float distanceToWall=min(end,min(p.z-.384,7.96-p.z+passage));
      float reveal=ao(distanceToWall,.207,.371)*ao(distanceToWall,.028,.451);
      float daylight=exp(-max(0.,p.z-.43)*.813)*band(p.x-17.,5.16,.71);
      float spill=exp(-max(0.,well)*1.96);
      float side=pool((p.xz-vec2(15.,8.1))/vec2(4.25,1.52));
      vec3 light=vec3(1.075,1.183,1.448)+daylight*vec3(1.161,1.742,2.276)
        +spill*vec3(1.13,1.86,3.06)+side*vec3(.546,.892,1.538);
      float row=clamp(floor((p.z-firstSpot)/1.9+.5),0.,3.);
      float dx=min(abs(p.x-10.18),abs(p.x-24.3));
      if(row<.5||row>2.5)dx=min(dx,abs(p.x-15.-3.1*clamp(floor((p.x-15.)/3.1+.5),-1.,2.)));
      float rim=length(vec2(dx,p.z-firstSpot-row*1.9))-.074;
      float shoe=length(vec2(abs(p.x-14.)-1.32,p.z-4.15))-.037;
      return cedarCourse(p.xz,V,light*vec3(.599,.573,.581))*reveal*ao(rim,.009,.226)*ao(shoe,.019,.36);
    }
    vec3 plaster(vec3 N){
      vec4 a=f(uv(N)*.447),b=f(uv(N)*4.165);
      float g=.981+.172*(a.g-.476)+.147*(b.r-.487)+.173*(b.a-.51);
      if(p.x<9.2&&p.z>6.29)g*=ao(3.571-p.y,.18,.32)*ao(p.z-6.298,.19,.34)*.83;
      float lip=sat((p.y-3.571)/.15);
      return g*mix(vec3(${host.SerraSurvey.chalk})*vec3(.92,.86,.79),vec3(1.52,1.28,.967),lip)*(.955+.149*N.x-.24*N.z);
    }
    // Three finishes on the same narrow section. Burnished corners
    // catch daylight, the long faces have a fine horizontal brush.
    vec3 patina(vec3 N,vec3 V,float id){
      vec3 R=reflect(-V,N);
      float rim=pow(1.-sat(dot(V,N)),3.);
      float window=band(R.z+.784,.216,.147)*band(R.y,.338,.118);
      float floorLight=smoothstep(.18,.91,-R.y);
      float lip=1.-max(abs(N.x),max(abs(N.z),abs(N.y)));
      float brush=(f(p.xy*vec2(.638,24.18)).g-.51)*sat(1.-fwidth(p.y)*194.);
      // Filter the reflected line on the bottom edge when it shrinks
      // below a pixel. Keep the top edge dark against the curtain.
      float hint=1.-smoothstep(.0,.007+min(.008,fwidth(p.y)),abs(p.y-2.147));
      float turn=smoothstep(2.221,2.225,p.y);
      float trim=sat(.004/max(.001,fwidth(p.y)));
      lip*=mix(trim,1.,turn);
      vec3 tint=vec3(.88,.521,.224);
      float top=1.-.44*smoothstep(2.214,2.221,p.y)*(1.-turn);
      return top*tint*id*(.021+.027*key(N)+.082*rim+.10*floorLight+.19*window
        +.197*hint+.132*lip+.036*brush)+shine(N,V,1.4)*(.022+.102*lip)
        +warm*hint*.38;
    }
    // Iron-rich speckles and recently turned throwing lines in a pale
    // feldspar glaze. Read the darker inside of the cup behind its lip.
    vec3 stoneware(vec3 N,vec3 V,float id){
      float jug=step(1.5,id);
      float lip=id<.5?.968:mix(1.05,1.144,jug);
      float y=p.y-lip;
      vec2 q=uv(N);
      vec4 a=f(q*vec2(5.94,10.16)),b=f(q*vec2(.491,4.83));
      float close=1.-S(length(fwidth(q))*145.);
      vec2 grains=(q+vec2(.462,.337))*309.;
      vec2 cell=floor(grains);
      vec3 dust=f(cell*.183).rgb;
      float fleck=(1.-smoothstep(.109,.342,length(fract(grains)-.5-.62*(dust.rg-.5))))
        *smoothstep(.41,.544,dust.b)*close;
      float line=sin(p.y*1252.+.345*b.r)*sat(1.-fwidth(p.y)*241.);
      float rim=band(y,.004,.002+min(.009,fwidth(p.y)));
      float base=ao(p.y-.953,.019,.46);
      float foot=band(p.y-.969,.01,.007)*(1.-jug);
      vec3 c=vec3(.635,.467,.299)*(.874+.33*b.r+.016*line);
      c=mix(c,vec3(.197,.074,.021),sat(.97*fleck+.856*rim+.19*foot));
      vec3 R=reflect(-V,N);
      float skyLight=band(R.z+.755,.167,.123)*band(R.y,.093,.39);
      float inner=sat(-dot(N.xz,tag.zw)*30.)*step(0.,y+.063);
      float strip=band(R.z+.841,.031,.084)*S(3.*(-R.x+.36));
      vec3 spec=shine(N,V,1.74)*.38+sun*.521*skyLight+sky*.371*strip;
      float roll=pow(1.-sat(dot(N,V)),3.);
      float light=.257+1.164*key(N)+.152*sat(N.y)+.205*sat(-N.z);
      return base*(1.-.61*inner)*(light*c+spec+roll*sun*.135);
    }
    vec3 turned(vec3 N,vec3 V,float id){
      bool bowl=id>1.5;
      vec2 q=tag.zw;
      float rad=length(q);
      vec4 a=f(vec2(rad*9.,p.y*16.));
      vec4 b=f(p.xz*vec2(.831,9.16));
      float form=sin(650.*p.y+a.a)*sat(1.-224.*fwidth(p.y));
      float light=.263+.743*key(N)+.14*sat(N.y);
      vec3 base=bowl?vec3(.089,.052,.03)*(.724+.551*a.r+.065*form):
        vec3(.108,.047,.017)*(.651+.797*b.r+.098*form);
      float rim=band(rad-.247,.004,.005)*band(p.y-(bowl?1.077:.973),.003,.004);
      vec3 c=light*base+shine(N,V,1.49)*(.087+.122*rim)+sun*.12*rim;
      if(!bowl&&p.y>.949){
        float gap=min(length(p.xz-cupA)-.042,length(p.xz-cupB)-.042);
        gap=min(gap,length(p.xz-milk)-.047);
        c*=ao(gap,.042,.78);
      }
      return c*ao(p.y-.931,.036,.78);
    }
    // Citrus skin: shallow lumps, and in them the pits of the oil glands a little over a millimetre apart.
    float peel(vec3 q){
      vec3 i=floor(q),t=fract(q);t=t*t*(3.-2.*t);
      vec4 h;
      for(int z=0;z<2;z++){
        vec2 o=i.xy+(i.z+float(z))*vec2(37.,17.);
        float a=mix(mix(tmHash(o),tmHash(o+vec2(1.,0.)),t.x),mix(tmHash(o+vec2(0.,1.)),tmHash(o+vec2(1.)),t.x),t.y);
        if(z==0)h.x=a;else h.y=a;
      }
      return mix(h.x,h.y,t.z);
    }
    float skin(vec3 q,vec2 seen){return .0016*seen.x*peel(q*118.)-.00050*seen.y*smoothstep(.50,.86,peel(q*610.));}
    vec3 citrus(vec3 N,vec3 V,float id){
      vec4 a=f(uv(N)*4.216),b=f(uv(N)*9.434);
      float close=sat(1.-length(fwidth(p))*152.);
      float pore=close*smoothstep(.414,.632,b.g);
      float rind=close*(f(uv(N)*2.918).a-.459);
      float px=length(fwidth(p));
      vec2 seen=1.-smoothstep(vec2(.0022,.0006),vec2(.0075,.0021),vec2(px));
      vec3 M=N,q=p+id*1.7;
      if(seen.x>0.){
        const float e=.0005;float h=skin(q,seen);
        vec3 slope=vec3(skin(q+vec3(e,0.,0.),seen),skin(q+vec3(0.,e,0.),seen),skin(q+vec3(0.,0.,e),seen))-h;
        slope/=e;M=normalize(N-(slope-N*dot(slope,N)));
      }
      vec3 c=mix(vec3(.887,.34,.006),vec3(1.017,.598,.012),.5+.45*sin(4.763*id));
      c*=.877+.202*a.r-.213*pore+.194*rind;
      float lift=sat(.5+N.y*.67);
      float height=S((p.y-1.004)*8.1);
      c*=.211+.826*key(M)+.345*lift;
      c+=.18*shine(M,V,1.93)*(.74+.26*close);
      c+=vec3(.123,.052,.002)*pow(1.-sat(dot(V,N)),2.);
      float crown=length(p.xz-vec2(15.306,4.157));
      float contact=ao(crown-.051,.039,.518);
      if(id>7.5)contact=.531+.469*S((p.y-1.065)*16.);
      return c*(.211+.789*height)*contact;
    }
    vec3 yuzuLeaf(vec3 N,vec3 V){
      vec2 uv=tag.zw;
      float u=abs(uv.x-.5);
      float ribs=abs(fract(uv.y*8.1-u*3.44)-.5);
      float line=edge(u,.023)+.61*edge(ribs,.045);
      vec3 leaf=mix(vec3(.026,.054,.003),vec3(.143,.207,.024),uv.y*.6+.4*line);
      return leaf*(.6+1.054*key(N))+.064*shine(N,V,1.92);
    }
    void main(){
      if(p.y>cut)discard;
      if(phase<=0.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
      vec3 V=normalize(cameraPosition+vec3(30.,0.,24.)-p),N=normalize(n);
      if(dot(V,N)<0.)N=-N;
      float k=tag.x,id=tag.y;
      vec3 c;
      if(k==0.)c=veneer(N,V,id);
      else if(k==1.){
        float light=.5+.66*key(N);
        c=vec3(.021,.016,.011)*light+shine(N,V,.91)*.043;
        if(p.x<10.)c*=.41;
        // In the dining perspective each door joint is subpixel.
        // Bounce the ash into its backing so it holds a fine warm line.
        if(p.x<9.841&&p.z<6.297&&p.y>.06){
          float farView=S((length(cameraPosition+vec3(30.,0.,24.)-p)-9.)*.25);
          c+=vec3(.014,.006,.002)*farView;
        }
        c*=ao(p.y,.064,.89);
      }else if(k==2.)c=waterfall(N,V);
      else if(k==3.&&p.x<10.&&id>1.05)c=grip(N,V,id);
      else if(k==3.&&p.x<10.&&p.z<2.591){
        // Vent slots and trim tend to be narrower than one pixel.
        // The dark finish suppresses single-pixel flashes on the lip.
        c=grip(N,V,id)*(.17+.33*id);
        if(p.y<.751)c=vec3(.026,.018,.011)*(.41+.62*key(N));
      }
      else if(k==3.)c=vec3(.033,.027,.019)*id+shine(N,V,1.4)*id*(.714+1.19*key(N));
      else if(k==4.)c=oven(V,id);
      else if(k==5.)c=vec3(3.643,2.46,1.127)*id;
      else if(k==6.)c=niche(N,V);
      else if(k==7.){
        vec4 a=f(uv(N)*5.231);
        float glaze=1.+.748*(a.r-.51)+.618*(a.a-.438)+id*.054*sin(974.*p.y);
        c=mix(vec3(.137,.178,.127),vec3(.745,.681,.549),id*id);
        c*=glaze*(.281+.856*key(N)+.321*sat(N.y)+.31*sat(N.x));
        c+=shine(N,V,1.45)*(.042+id*.121);
        c*=ao(p.y-.932,.044,.84);
      }else if(k==8.)c=vec3(.079,.046,.012)*(.414+key(N))*(.61+id);
      else if(k==9.)c=vec3(.224,.105,.042)*(.57+.71*key(N))*id*(.78+.42*f(p.xz*vec2(8.,41.)).g);
      else if(k==11.)c=id>8.5?mix(vec3(.115,.105,.030),vec3(.205,.215,.052),tag.z)*(.55+.80*key(N))+.03*shine(N,V,3.):yuzuLeaf(N,V);
      else if(k==24.)c=turned(N,V,id);
      else if(k==25.)c=stoneware(N,V,id);
      else if(k==26.)c=(id>1.5?vec3(.486,.373,.262):vec3(.072,.021,.004))+.21*shine(N,V,3.);
      else if(k==27.)c=citrus(N,V,id);
      else if(k==12.)c=upholstery(N,V,id);
      else if(k==17.||k==18.)c=frameMetal(N,V,id,k==18.);
      else if(k==19.)c=drape(N,V);
      else if(k==13.)c=id<.5?cedar(V):plaster(N);
      else if(k==20.)c=soffitMetal(N,V,id);
      else if(k==21.)c=vec3(5.9,2.87,1.38)*1.17;
      else if(k==22.)c=patina(N,V,id);
      else if(k==23.)c=vec3(.014,.009,.005)*(.562+key(N))+.04*shine(N,V,1.);
      else if(k==14.)c=vec3(.006,.006,.005)+shine(N,V,2.)*.047;
      else if(k==16.)c=mixerMetal(N,V,id);
      else c=steel(N,V,id);
      gl_FragColor=surveySurface(c,kitchenFront(p,salon,phase,uDining));
    }`;
  // Red for oblique daylight, green for the soft shadow of the saddle,
  // blue for foot contact and alpha for small objects above the stone.
  function projection(compact,island,seats,fruit){
    const size=compact?384:768,data=new Uint8Array(size*size*4);
    for(const [mesh,channels] of [[island,[0,3]],[seats,[0,1,2]],[fruit,[3]]]){
      const {p,i}=mesh,X=new Float32Array(p.length/3),Y=new Float32Array(X.length),Z=new Float32Array(X.length);
      for(const c of channels){
        for(let j=0;j<X.length;j++){
          const h=p[j*3+1],x=p[j*3],z=p[j*3+2];
          if(c===3){
            X[j]=(x-.671*(h-.931)-11.1)*size/6;Y[j]=(z+.57*(h-.931)-3.12)*size/2;Z[j]=(h-.931)*692;
          }else{
            X[j]=size*(x-9.5-(c===0?h*.58:0))/8.5;
            Y[j]=size*(z-1.+(c===0?h*.713:0))/7.;
            Z[j]=c===2?(1.-h*4.18)*255:h*233;
          }
        }
        host.SerraRaster(i,X,Y,Z,size,c,data);
      }
    }
    const atlas=new T.DataTexture(data,size,size);
    atlas.generateMipmaps=true;atlas.minFilter=T.LinearMipmapLinearFilter;atlas.magFilter=T.LinearFilter;
    atlas.needsUpdate=true;return atlas;
  }
  // One repeat of the looped yarn spans three repeats of the wool
  // twill shared with the lounge. Bake the little loops only once.
  function pile(){
    const size=256,tile=new Uint8Array(size*size*4),rnd=host.SerraEntry.random(7631);
    const at=(x,y)=>4*((x&255)+size*(y&255));
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=at(x,y);tile[i]=31*rnd();tile[i+1]=96+67*rnd();
      tile[i+2]=141*rnd();tile[i+3]=255;
    }
    // Vary each tuft in size, inclination, nap and bend. The raised
    // side catches the window, leaving a hollow under the returning loop.
    for(let j=0;j<3392;j++){
      const x=rnd()*size,y=rnd()*size,angle=Math.PI*2*rnd(),a=Math.cos(angle),b=Math.sin(angle);
      const w=1.47+rnd()*1.67,d=1.18+rnd()*1.135;
      const dye=255*rnd(),high=158+97*rnd(),curl=rnd()-.5;
      for(let v=-4;v<=4;v++)for(let u=-4;u<=4;u++){
        const i=at(Math.floor(x)+u,Math.floor(y)+v);
        const s=u+.5-x%1,t=v+.5-y%1;
        const l=(s*a+t*b)/w,r=(s*b-t*a)/d+curl*l*l;
        const edge=1.26-2.53*Math.abs(.659-Math.sqrt(l*l+r*r));
        const h=high*edge*(.82+.22*r);
        if(h<=tile[i])continue;
        tile[i]=h;tile[i+1]=dye;tile[i+2]=Math.min(255,128+87*r);
      }
    }
    const t=new T.DataTexture(tile,size,size);
    t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;
    t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
    t.needsUpdate=true;t.anisotropy=4;return t;
  }
  host.SerraKitchenFinish=(uniforms,compact,stock,island,seats,fruit)=>{
    // Dining upholstery uses the same nap, scale and mip chain.
    uniforms.knots=stock.knots={value:pile()};
    uniforms.counterLight=stock.counterLight={value:projection(compact,island,seats,fruit)};
    return new T.ShaderMaterial({name:'K1 | Silver ash',uniforms,vertexShader,fragmentShader,side:T.DoubleSide});
  };
})(globalThis);
