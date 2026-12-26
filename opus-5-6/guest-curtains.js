// Silver reed. Each pair slides on separate tracks, with the voile by the glass.
(function(host){
  'use strict';
  const {PI,sin,cos,tanh}=Math;
  // Gather the heavy layer into six waves. A slightly tighter stack
  // by the desk compensates for the foreshortening from the doorway.
  const drape=1.04,voile=.56,tuck=.953,overlap=.07,head=3.544;
  const stack=(side)=>side>0?tuck:1;

  function panel(g,compact,side,sheer,bay){
    const folds=bay?bay.pleats[side>0?0:1]:6;
    const width=bay?folds*bay.pitch:(sheer?voile:drape)*stack(side);
    const steps=compact?14:22, count=folds*steps, stride=count+1;
    const rows=compact?10:17, start=g.p.length/3, du=width/count;
    const track=bay?bay.track:sheer?.265:.397, drop=sheer?3.507:3.518;
    const depth=sheer?.041:.071, kind=bay?32:sheer?25:24;
    const phase=side*1.87+(sheer?3.11:0);
    const from=bay?(side>0?bay.north:bay.south):(side>0?17.62:23.84)+side*(sheer?(.49*stack(side)-overlap):.007);
    const hem=sheer?.031:.053, radius=sheer?.001:.002;
    function quad(a,b,c,d,sign){
      if(sign>0)g.i.push(a,b,c,c,b,d);
      else g.i.push(a,c,b,c,d,b);
    }

    const scallop=u=>.004*sin(11*u+phase)+.003*sin(27*u+phase*.83);
    // Integrate a bounded tangent angle in cloth metres. The pleat spacing
    // relaxes down the drop while each horizontal yarn keeps its length.
    for(let j=0;j<=rows;j++){
      const v=j===0?0:hem+(drop-hem)*(j-1)/(rows-1), t=1-v/drop;
      const first=start+j*stride;
      let x=0,z=0,sum=0;
      for(let i=0;i<=count;i++){
        const u=i*du,w=(i+.5)/steps,theta=2*PI*w;
        const ripple=scallop(u);
        g.point(x,head-drop+v+ripple*t*t*t,from+side*z,0,0,0,kind,0,u,v);
        if(i&&j){
          const k=first+i;
          quad(k-stride-1,k-1,k-stride,k,side);
        }
        sum+=x;
        const slack=.038*sin(w*2.13+phase+1.4*t)+.019*cos(w*4.5+3.9*t)+.022*(.5-t*t);
        const wave=theta+.092*sin(2*theta+phase+w*.71+2.2*t)
          +.14*t*sin(3.16*w+phase+5*t)+.093*sin(w*1.16+phase);
        const angle=((sheer?1.19:1.33)+slack)*tanh((sheer?1.94:2.25)*sin(wave));
        // Keep the grain at constant length even on the scalloped hem.
        const dy=bay?(scallop(u+du)-ripple)*t*t*t:0;
        const advance=bay?Math.sqrt(du*du-dy*dy):du;
        x+=advance*sin(angle);
        z+=advance*cos(angle);
      }
      const mean=sum/stride, bow=t*(.006*sin(phase+4*t)+.008*t*t);
      for(let i=first;i<first+stride;i++){
        const relief=g.p[i*3]-mean;
        g.p[i*3]=track+relief+bow;
        g.a[i*4+1]=.5+relief/depth;
      }
    }

    const V=host.THREE.Vector3;
    const along=new V(),up=new V(),n=new V(),p=new V();
    for(let j=0;j<=rows;j++)for(let i=0;i<=count;i++){
      const k=start+i+j*stride;
      along.fromArray(g.p,3*(i<count?k+1:k)).sub(p.fromArray(g.p,3*(i?k-1:k)));
      up.fromArray(g.p,3*(j<rows?k+stride:k)).sub(p.fromArray(g.p,3*(j?k-stride:k)));
      n.crossVectors(up,along).normalize().multiplyScalar(side).toArray(g.n,k*3);
    }

    // Turn the two selvedges and the weighted hem back towards the glass.
    // Reuse the boundary row so there is no hairline between the strips.
    function turn(origin,step,last,inward,sign,bottom){
      const arcs=compact?3:5;
      let prev=origin,delta=step;
      for(let m=1;m<=arcs+(bottom?1:0);m++){
        const base=g.p.length/3,back=m>arcs,angle=back?PI:m*PI/arcs;
        const s=sin(angle),c=cos(angle);
        const wrap=angle*radius+(back?hem:0);
        for(let i=0;i<=last;i++){
          const k=origin+i*step+(back?inward:0),a=4*k;
          p.fromArray(g.p,3*k);
          n.fromArray(g.n,3*k);
          along.fromArray(g.p,3*(k+inward)).sub(p).normalize().negate();
          p.addScaledVector(along,s*radius).addScaledVector(n,(c-1)*radius);
          n.multiplyScalar(c).addScaledVector(along,s).normalize();
          const u=bottom?g.a[a+2]:g.a[a+2]-inward*wrap;
          g.point(p.x,p.y,p.z,n.x,n.y,n.z,kind,g.a[a+1],u,bottom?-wrap:g.a[a+3]);
          if(i)quad(prev+(i-1)*delta,prev+i*delta,base+i-1,base+i,sign);
        }
        prev=base;delta=1;
      }
    }
    turn(start,stride,rows,1,-side,false);
    turn(start+count,stride,rows,-1,side,false);
    turn(start,1,count,stride,side,true);
  }

  function build(g,compact){
    for(const x of [.265,.397])g.box(5,x,3.548,20.73,.032,.01,6.21);
    for(const side of [-1,1]){
      panel(g,compact,side,false);
      panel(g,compact,side,true);
    }
  }

  // A single lined wave in the second bedroom. The northern stack is
  // longer to cover the plaster return behind the floor light.
  function indigo(g,compact){
    const bay=host.SerraGuestPlan.indigo.drapes;
    const length=bay.south-bay.north,z=(bay.south+bay.north)*.5;
    g.box(5,bay.track,3.548,z,.046,.01,length,.002);
    g.box(23,bay.track+.084,3.523,z,.03,.06,length+.032,.002);
    for(const side of [-1,1])panel(g,compact,side,false,bay);
  }

  const shader=`
    vec3 curtain(vec3 N,vec3 V){
      bool sheer=tag.x>24.5;
      vec2 q=tag.zw;
      float side=sign(20.73-p.z),reach=3.11-abs(p.z-20.73);
      float crest=smoothstep(.035,.985,tag.y);
      float crown=3.553-p.y, foot=p.y-.011;
      float shade=(1.-.57*fall(crown,.206))*(1.-.53*fall(foot,.095));
      float gather=side>0.?${tuck}:1.;
      float edgeDist=min(q.x,(sheer?${voile}:${drape})*gather-q.x);
      vec2 join=vec2(edgeDist-.022,min(q.y-(sheer?.031:.053),crown-.068));
      float folded=1.-smoothstep(-.004,.004,min(join.x,join.y));
      // Resolve the sewing thread only when the stitch covers several pixels.
      float along=abs(join.x)<abs(join.y)?q.y:q.x;
      float stitchT=fract(along/.0056)/.74;
      float arc=max(0.,4.*stitchT*(1.-stitchT))*(1.-smoothstep(.001,.003,fwidth(along)));
      float seam=edge(min(abs(join.x),abs(join.y)),.00115)*(.17-.26*arc);
      // The salon's mipmapped 24-thread twill stores yarn height, tone and
      // warp direction. Keep the undercloth readable through the open weave.
      vec3 thread=texture2D(yarn,q/(sheer?.0264:.048)).rgb;
      vec4 slub=f(q*vec2(5.7,.494)+side*.18);
      float dye=1.+.196*(thread.g-.5)+.057*(thread.b-.66)
                  +.227*(slub.r-.5)+.123*(slub.g-.5)-seam;
      float rim=pow(1.-sat(dot(N,V)),3.);
      float edgeLight=sat(N.z*side*.88+N.x*.42);
      // More return light reaches the writing side from the pale plaster.
      // Project broken sun in the same direction as the beam on the floor.
      float plaster=step(0.,side);
      // The same leaves that cut the patch of sun on the floor, at the size they have this close to the window.
      vec2 fell=p.zy-vec2(20.73,0.)-vec2(${host.SerraGuestPlan.sun.forward},-${host.SerraGuestPlan.sun.rise})*p.x;
      fell.y-=.094*fell.x;
      float leaf=textureLod(boughs,fell*vec2(.403,.606)+vec2(.228,-1.077),max(1.6,log2(length(fwidth(fell))*.403*float(textureSize(boughs,0).x)))).r;
      float sun=smoothstep(.40,.80,leaf)*(.25+.75*smoothstep(.36,.62,f(fell*.29).b))*(1.-smoothstep(3.00,3.25,fell.y+.094*fell.x));
      if(sheer){
        // A soft silhouette from the shared garden canopy, viewed through
        // the weave. Folded hems scatter more and transmit less daylight.
        vec2 pane=p.zy-V.zy*(p.x+.41)/max(.35,V.x);
        float canopy=texture2D(boughs,pane*vec2(.367,.257)+vec2(.19,.062),1.76).r;
        float gap=1.-.48*(thread.r-.61);
        float backlit=pow(sat(N.x+.13*side*N.z),1.15)*(.66+.56*crest);
        float through=(.43+.77*canopy)*(.28+backlit)*gap*(1.-.32*folded);
        vec3 c=vec3(.236,.154,.096)*(.75+.32*crest+.22*rim);
        c+=vec3(.468,.218,.106)*through*(.93+.82*sun);
        c+=vec3(.18,.108,.063)*sun*gap*(.23+.77*edgeLight);
        c*=vec3(1.,1.055,1.083)+vec3(.225,.147,.091)*plaster;
        return c*dye*shade*(1.-.37*fall(reach-.49*gather,.087));
      }
      // The window-facing lip catches warm spill from the gauze. Self-shade
      // follows the actual depth of each fold, even down at the uneven hem.
      float spill=fall(.49*gather-reach,.078);
      float diffuse=(.19+.81*crest)*(.64+.26*sat(N.x)+.31*edgeLight);
      // A warm taupe with a soft sky fill on the shadow side, separate
      // from the charcoal plaster. Keep the troughs cooler than the lips.
      vec3 c=vec3(.193,.151,.109)*diffuse*(1.+.35*(thread.r-.61));
      c+=vec3(.024,.022,.019)*(.65+.35*sat(N.x));
      c+=vec3(.037,.032,.024)*rim*(.22+.78*crest);
      c+=vec3(.006,.004,.002)*plaster;
      c+=vec3(.076,.048,.024)*spill*(.21+.79*edgeLight)*(.81+.66*sun);
      c*=1.+.063*plaster+.078*sun;
      return c*dye*shade*(1.-.21*fall(reach,.104));
    }
  `;
  host.SerraCurtains={build,indigo,shader};
})(globalThis);
