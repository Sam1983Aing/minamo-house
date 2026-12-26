// One wind for every tree and blade of grass in the gardens, and the reason their edges are as smooth as a wall's.
//
// The walk lays its frames over each other to smooth the edges, and carries each point along as the camera moves. A leaf in
// the wind moves too, and nobody told the pass that does it: near the camera every leaf lost its layers and showed the bare
// stairs of its pixels. So all plants now follow one field, gale(P, t), scaled by a reach in metres. The shader leaves that
// reach in the alpha of its pixel (far too small to show), and the pass works out from the same field where the leaf stood
// a frame ago. Two clocks, because the front garden keeps the time of the opening page: .0070 to .0090 the gardens,
// .0100 to .0120 the front.
(function(host){
  'use strict';
  const MOST=.06;
  const field=`
    vec3 gale(vec3 P,float t){
      float w=dot(P.xz,vec2(.621,-.331))-t*1.292;
      float swing=.65*sin(w)+.25*sin(1.69*w+.73*P.y)+.1*sin(.37*w+.51*t);
      float f=.18*sin(2.13*w+dot(P,vec3(2.1,1.3,2.9))-1.85*t);
      return (.63+.37*sin(dot(P.xz,vec2(.273,.159))-.634*t))*vec3(swing+.25*f,f,-.49*swing+.21*f);
    }`;
  const on=new URLSearchParams(host.location?.search||'').get('wind')!=='0'&&!host.SerraWalk?.size?.reduced;
  host.SerraSway={on:on?1:0,clock:{value:0},front:{value:0},field,
    vertex:'uniform float swayAt;varying float reach_;'+field,
    // the reach, as a trace of alpha on a finished surface only (paper and the gold band keep their own marks)
    mark:front=>`if(reach_>.0004&&gl_FragColor.a==0.)gl_FragColor.a=${front?'.0100':'.0070'}+.0020*min(1.,reach_/${MOST.toFixed(3)});`,
    // for the pass that lays the frames over each other: from a mark back to a reach, and how far that point has moved
    pass:field+`
      uniform vec4 gales;
      vec3 swayed(vec3 world,float mark){
        bool front=mark>.5;
        float reach=clamp((mark-(front?.55:.20))/.25,0.,1.)*${MOST.toFixed(3)};
        vec2 t=front?gales.zw:gales.xy;
        vec3 P=world+vec3(30.,0.,24.);
        P-=reach*gale(P,t.x);
        return reach*(gale(P,t.y)-gale(P,t.x));
      }`};
})(globalThis);
