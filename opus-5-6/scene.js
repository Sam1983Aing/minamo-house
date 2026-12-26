/* ==========================================================================
   Casa Serra. The detailed walkthrough takes over at the front door.
   See opening/ for the procedural A.04 plan and its growing model.
   The detailed house still uses the original room geometry.

   Rooms stay ink on paper until you step in. A single table of room
   rectangles (uniform arrays shared by every material) tells each pixel
   which room it belongs to, so one plaster material can be real in the
   entrance and still a drawing next door. The reveal is a sphere growing
   from the viewer's side of the room, with a champagne edge over charcoal.

   Plan coordinates: x east, y south, in metres, origin at the north-west
   corner of the house. World: X = x - 30, Z = y - 24, Y up.
   ========================================================================== */
(function () {
  'use strict';
  const compact=!!window.SerraWalk.size.compact;
  const entryPlan=window.SerraEntryPlan;

  const V3 = THREE.Vector3;
  const ACCENT = new THREE.Color(0xf0500f);
  const LIGHT = window.LINTEL_LIGHT || null;              // optional light looks (?light=), see light-options.js
  const FACADE = window.LINTEL_FACADE || null;            // optional materials for the outside walls (?facade=), see facade-options.js
  const HOUSE = window.LINTEL_HOUSE || null;              // optional: rooms lit as rooms (?lit=), rooms in code materials (?code=), see house-looks.js
  const OX = 30, OZ = 24;
  const INK_NONE = new URLSearchParams(location.search).get('ink') === 'none';
  const PAINTED = [[2300, 2404], [2616, 2836], [2976, 3076]];      // the walk through Bedroom 3, the primary bedroom and its bath: walls in a paint chosen by number
  const ASK = new URLSearchParams(location.search);
  const HOLD = ASK.get('hold') !== '0', WALK_PX = (+ASK.get('px') || 3.4) * 1e6;   // tools: ?hold=0 turns the frame accumulation off, ?px=2.6 sets its budget
  const STEADY = new URLSearchParams(location.search).has('steady');   // tools: keep the full pixel budget however slow the machine is
  const WX = (x) => x - OX, WZ = (y) => y - OZ;

  // ?salt=N (tools only): every shader the page sends to the graphics card gets a line that depends on N, so no
  // shader cache can help and a load measures what a first visit costs.
  // Each stage of the load leaves its time in window.__bootT, in ms from navigation.
  const BOOT_T = (window.__bootT = window.__bootT || {});
  const bootMark = (k) => { BOOT_T[k] = Math.round(performance.now()); };
  {
    const salt = Number(new URLSearchParams(location.search).get('salt')) || 0;
    if (salt && window.WebGL2RenderingContext) {
      const P = WebGL2RenderingContext.prototype, src = P.shaderSource, type = new WeakMap(), mk = P.createShader;
      P.createShader = function (t) { const s = mk.call(this, t); if (s) type.set(s, t); return s; };
      P.shaderSource = function (s, code) {
        const n = (salt % 1e6) | 0;
        const line = type.get(s) === this.FRAGMENT_SHADER ? `if (gl_FragCoord.x < -${n}.5) discard;` : `if (gl_VertexID == -${n}) { gl_Position = vec4(0.0); return; }`;
        return src.call(this, s, code.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, (m) => m + '\n' + line + '\n'));
      };
    }
  }

  /* ---------- the house: rooms in plan coordinates ---------------------------
     r: [x0, y0, x1, y1]. h: ceiling height. walls: per side material overrides.
     label: where the room name is written on the plan. */
  const ROOMS = [
    { id: 'media', r: [0, 0, 9, 8], name: 'Media', label: [4.5, 1.3] },
    { id: 'kitchen', r: [9, 0, 25, 8], name: 'Kitchen and dining', label: [14.4, 1.45], floor: 'marbleKitchen',
      skylights: [[12.9, 4.9, 14.1, 6.1], [14.9, 4.9, 16.1, 6.1], [16.9, 4.9, 18.1, 6.1]] },
    { id: 'wine', r: [25, 0, 29, 8], name: 'Wine', small: true, label: [27, 4.2], floor: 'wineFloor' },
    { id: 'study', r: [29, 0, 38, 8], name: 'Bedroom 3', label: [33.5, 3.7] },      // (north of where the glass wall's mullions fall across the floor in the tilted view, and far enough that the wall's own top line stays clear of the figures)
    { id: 'library', r: [38, 0, 44, 8], name: 'Office', label: [41.5, 5.36], subSize: 0.42 },
    { id: 'guest1', r: [0, 8, 9, 16], name: 'Guest 2', label: [4.13, 12.49], nameSize: 0.46, sub: false },
    { id: 'guest2', r: [0, 16, 9, 24], name: 'Guest suite', label: [4.1, 19.85], nameSize: 0.62, subSize: 0.4 },
    { id: 'garage', r: [0, 24, 9, 32], name: 'Garage', label: [4.5, 30.5], floor: 'conc', sub: false },
    //   // 3.6 like the wing it ends: at 3.0 the cut passed over it and it stood on the sheet as a white box
    { id: 'living', r: [9, 8, 21, 17], name: 'Living', label: [15, 15.92], nameSize: 0.711, sub: false, h: 4.5, clerestory: true },
    { id: 'entrance', r: [9, 17, 21, 26], name: 'Foyer', label: [15, 21.14], h: 4.8, floor: 'marble', walls: { N: 'limewashEntry' } },

    { id: 'patio', r: [21, 8, 41, 32], name: 'Patio', outdoor: true, label: [36, 11.3] },
    { id: 'gallery', r: [41, 8, 44, 32], name: 'Glass gallery', label: [42.5, 20], rot: -Math.PI / 2, floor: 'nero', walls: { E: 'limewash', N: 'limewash', S: 'limewash' } },
    { id: 'bedroom', r: [41, 32, 51, 41], name: 'Master bedroom', label: [46.95, 38.9], nameSize: 0.68, subSize: 0.48, floor: 'nero', walls: { N: 'larch' } },
    { id: 'dressing', r: [51, 32, 59, 35], name: 'Dressing', label: [54.3, 33.9], sub: false },
    { id: 'bath', r: [51, 35, 59, 41], name: 'Bath', label: [55.0, 37.2], subSize: 0.42, floor: 'porcelain' },
    { id: 'garden', r: [41, 41, 62, 50], name: 'Private garden', outdoor: true, label: [50.2, 42.75] },
    // The dry stream has a separate threshold beyond the pavilion.
    { id: 'yard', r: [23, 32, 41, 56], name: 'Yard', outdoor: true, hidden: true, label: [32, 44] },
  ];
  const RM = {};
  ROOMS.forEach((r, i) => { r.i = i; r.h = r.h || 3.6; RM[r.id] = r; });
  const NR = ROOMS.length;
  // How a room turns from drawing to material.
  // The others stay behind ?fill=: level, section, and circle (the sphere growing from the door).
  const FILLS = { circle: 0, level: 1, section: 2, laid: 3, survey: 4 }, fillAsked = new URLSearchParams(location.search).get('fill');
  const FILL = Object.hasOwn(FILLS,fillAsked) ? FILLS[fillAsked] : FILLS.survey;
  const FLOOR_MIRROR = new URLSearchParams(location.search).get('floors') !== 'matte';   // ?floors=matte leaves out the reflections

  const ROOF = 0.35;

  /* openings. axis 'h' = a wall line along x at y = c, 'v' = along y at x = c.
     open: a doorway with no leaf. door: a leaf standing open at 90 degrees into
     `into`, hinged at end a or b. glass: floor to ceiling glazing. */
  const OPEN = [
    // north facade
    { axis: 'h', c: 0, a: 1, b: 8, type: 'glass' },
    { axis: 'h', c: 0, a: 10.5, b: 23.5, type: 'glass' },
    { axis: 'h', c: 0, a: 29.6, b: 37.4, type: 'glass', panes: 2 },
    { axis: 'h', c: 0, a: 39, b: 43, type: 'glass', panes: 1 },
    // y = 8: living to kitchen, kitchen and the north bar to the patio, library to gallery
    { axis: 'h', c: 8, a: 11, b: 19, type: 'open', head: 3.6 },
    { axis: 'h', c: 8, a: 21.3, b: 22.95, type: 'glass' },
    { axis: 'h', c: 8, a: 23.05, b: 24.7, type: 'open' },
    { axis: 'h', c: 8, a: 29.6, b: 37.4, type: 'glass', panes: 2 },
    { axis: 'h', c: 8, a: 38.2, b: 39.45, type: 'glass', panes: 1 },
    { axis: 'h', c: 8, a: 39.45, b: 40.7, type: 'open', head: 3.53 },
    { axis: 'h', c: 8, a: 41.4, b: 43.6, type: 'open', head: 3.0 },
    // y = 17: entrance into living
    { axis: 'h', c: 17, a: 12, b: 18, type: 'open', head: 3.6 },
    // y = 26, the pair of inward-opening leaves
    { axis: 'h', c: 26, a: entryPlan.west, b: entryPlan.east, type: 'pair', head: 4.2 },
    // y = 32: garage door, gallery into the bedroom, bedroom window
    { axis: 'h', c: 32, a: 0.5, b: 8.5, type: 'open', head: 2.6 },
    { axis: 'h', c: 32, a: 41.4, b: 43.6, type: 'open', head: 3.0 },
    // dressing into bath
    { axis: 'h', c: 35, a: 55, b: 57, type: 'open', head: 3.0 },
    // south glass to the garden
    { axis: 'h', c: 41, a: 41.4, b: 50.6, type: 'glass' },
    { axis: 'h', c: 41, a: 51.4, b: 55.1, type: 'glass', panes: 2 },
    { axis: 'h', c: 41, a: 55.63, b: 57.37, type: 'open', head: 3.6 },
    { axis: 'h', c: 41, a: 57.9, b: 58.6, type: 'glass' },
    // west facade
    { axis: 'v', c: 0, a: 1.5, b: 6.5, type: 'glass' },
    { axis: 'v', c: 0, a: 9.5, b: 14.5, type: 'glass' },
    { axis: 'v', c: 0, a: SerraGuestPlan.glass[0], b: SerraGuestPlan.glass[1], type: 'glass', panes: 3 },
    // Recess between the media room and second suite, just as on A.04.
    { axis: 'v', c: 9, a: 6.305, b: 7.89, type: 'open', head: 3.008 },
    { axis: 'h', c: 8, a: 7.52, b: 8.62, type: 'door', into: 'guest1', hinge: 'b', head: 2.98 },
    { axis: 'v', c: 9, a: 19, b: 20.2, head: 2.98, type: 'door', into: 'guest2', hinge: 'a' },
    { axis: 'v', c: 9, a: 24.5, b: 25.7, type: 'open', head: 2.98 },
    // The powder room and coat niche sit inside the new, continuous foyer.
    // living and gallery glass to the patio
    { axis: 'v', c: 21, a: 8.4, b: 16.6, type: 'glass' },
    { axis: 'v', c: 25, a: 0.6, b: 7.4, type: 'glass', panes: 3 },
    { axis: 'v', c: 38, a: 6.49, b: 7.61, type: 'open', head: 3.0 },
    { axis: 'v', c: 41, a: 8.3, b: 31.7, type: 'glass', panes: 11 },
    { axis: 'v', c: 41, a: 32.5, b: 40.5, type: 'glass' },
    { axis: 'v', c: 51, a: 32.6, b: 34.4, type: 'open', head: 3.0 },
  ];

  // High windows laid out by hand, per room and wall line (room|axis|line). 'plain': no high window on that wall. Otherwise
  // the wall's whole span (across the runs it is split into), its bands of glass, and panes per band.
  // The raised roof looks out over the kitchen. The bedroom side is solid.
  const CLERE = {
    'living|h|17': 'plain',
    'entrance|h|17': 'plain',
    'living|h|8': { span: [9, 21], glass: [[9.132, 20.85]], panes: 1 },
    'living|v|9': 'plain',
  };

  /* ---------- the room table every material reads ---------------------------- */
  const RU = {
    uRR: { value: ROOMS.map((r) => new THREE.Vector4(WX(r.r[0]), WZ(r.r[1]), WX(r.r[2]), WZ(r.r[3]))) },
    uRO: { value: ROOMS.map((r) => new THREE.Vector4(WX((r.r[0] + r.r[2]) / 2), 0.5, WZ((r.r[1] + r.r[3]) / 2), 20)) },
    uRV: { value: new Array(NR).fill(0) },
    uDining: { value: 0 }, uLanding: { value: 0 },
    uXO: { value: new THREE.Vector4(0, 0, 0, 60) },
    uXV: { value: 0 },
    uEastWindow: {value:0},
    uCutOn: { value: 1 },
    uAccent: { value: ACCENT },
    uRD: { value: ROOMS.map((r) => new THREE.Vector4(0, -1, 9, r.h)) },   // fill: direction x, z, length, height
    uXD: { value: new THREE.Vector4(1, 0, -34, 5.2) },                    // outside opens to both sides of the door (negative length: both ways)
    uFill: { value: FILL },
    uRI: { value: new Array(NR).fill(1) },               // how much of each room's ink is on the sheet (the hero draws it in)
    uXI: { value: 1 },
    uTele: { value: 1 },                                  // 1 while the view is a plan (the lens under 6 degrees), 0 from 30 degrees on
    uCutY: { value: 1e5 },                                // the cut's height, for the depth pass (see "the depth pass, taught about paper")
    uTimeW: { value: 0 },   // seconds, for what moves on its own: the patio pool's water
    uRoll: { value: new THREE.Vector3(1, 0, -1e6) },      // the roll of paper at the end: a line on the ground (normal x, z and distance), drawing behind it
  };
  const bathLeaf = SerraGuestPlan.indigo.bathDoor;
  const ROOM_GLSL = `
    uniform vec4 uRR[${NR}]; uniform vec4 uRO[${NR}]; uniform float uRV[${NR}];
    uniform vec4 uXO; uniform float uXV; uniform float uCutOn; uniform vec3 uAccent; uniform float uRI[${NR}]; uniform float uXI;
    uniform vec4 uRD[${NR}]; uniform vec4 uXD; uniform float uFill; uniform vec3 uRoll;
    float gInk = 1.0; vec4 gDir = vec4(0.0, -1.0, 9.0, 3.6);
    float rh2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
    void roomOf(vec3 wp, vec3 wn, out float rev, out vec4 org) {
      vec2 q = wp.xz + wn.xz * 0.06;
      rev = uXV; org = uXO; gInk = uXI; gDir = uXD;
      if (wp.y > 0.02 && abs(wp.x - ${WX(25).toFixed(2)}) < 0.14 && q.y > ${WZ(0).toFixed(2)} && q.y < ${WZ(8).toFixed(2)}) q.x = ${WX(24.85).toFixed(2)};
      if (wp.y > 0.02 && abs(wp.z - ${WZ(0).toFixed(2)}) < 0.16 && wp.x > ${WX(10.4).toFixed(2)} && wp.x < ${WX(23.6).toFixed(2)}) q.y = ${WZ(0.15).toFixed(2)};
      // (find the room first, then read its numbers once. Read inside the loop, five numbers for each of twenty
      // rooms, it cost Metal 1.35 s more to build every shader of the house: about a minute of a first visit's
      // load.)
      int k = -1;
      for (int i = 0; i < ${NR}; i++) {
        vec4 r = uRR[i];
        if (q.x > r.x && q.x < r.z && q.y > r.y && q.y < r.w && wp.y < uRD[i].w + 0.36) { k = i; break; }
      }
      // One bath straddles the old bedroom boundary. Its interior comes in
      // with the first visit. Each bedroom keeps its own outer wall finish.
      if (q.x > ${WX(0).toFixed(2)} && q.x < ${WX(4.55).toFixed(2)}
          && q.y > ${WZ(14.5).toFixed(2)} && q.y < ${WZ(17.5).toFixed(2)}) k = ${RM.guest2.i};
      // The closed oak leaf sits just beyond the bath boundary. Use its
      // physical bounds so both faces appear on the first bathroom visit.
      if (abs(wp.x - ${WX(bathLeaf.x).toFixed(4)}) < ${bathLeaf.depth/2+.0005}
          && abs(wp.z - ${WZ(bathLeaf.z).toFixed(4)}) < ${bathLeaf.width/2+.0005}
          && wp.y < ${bathLeaf.top+.001}) k = ${RM.guest2.i};
      if (k >= 0) { rev = uRV[k]; org = uRO[k]; gInk = uRI[k]; gDir = uRD[k]; }
    }
    ${SerraSurvey.field}
    uniform float uDining;
    #ifdef PICTURE_OF_DEPTH
      uniform float uLanding;
    #endif
    ${SerraSurvey.openPlan}
    float scanTag = 0.;
    float revealAt(vec3 wp, vec3 wn, float rev, vec4 org, out float ring) {
      if (uFill > 3.5) {
        ring=0.;
        vec3 offset=wp-org.xyz;
        // The near branches extend several metres toward the eye. Within
        // these two crowns let the wave climb from the trunk, so the top
        // cannot appear suspended above a root that is still on paper.
        if (offset.y>.33 && (org.w==53. || org.w==20.)) {
          vec2 base=org.w==53. ? vec2(6.1,9.8) : vec2(-9.35,5.2);
          vec2 spread=offset.xz-base;
          if (dot(spread,spread)<(org.w==53. ? 25. : 12.25)) {
            offset.xz=base+.08*spread;
            offset.y*=1.16;
          }
        }
        #ifdef PICTURE_OF_DEPTH
          // The landing between the kitchen and the two bedroom doors fills on its own clock. While the depth picture went by
          // the kitchen's, half of the green wall had no depth yet and its contact shade stopped at a straight line.
          vec3 sill=wp+vec3(${OX}.0,0.,${OZ}.0);
          if(sill.x>8.03&&sill.x<9.17&&sill.z>6.05&&sill.z<8.15)
            return 1.-step(1.55,surveyFront(sill-vec3(${SerraSurvey.origins.landing[0]},.05,${SerraSurvey.origins.landing[1]}),uLanding,${SerraSurvey.origins.landing[2].toFixed(2)}));
        #endif
        float delta=all(equal(org,uRO[${RM.kitchen.i}]))
          ? kitchenFront(wp+vec3(${OX}.0,0.,${OZ}.0),uRV[${RM.living.i}],rev,uDining)
          : surveyFront(offset,rev,org.w);
        // Transparent panes retain their own compositing convention.
        #ifdef GLASS
          return 1.-smoothstep(-.28,.04,delta);
        #else
          scanTag=min(0.,surveyTag(delta));
          return 1.-step(1.55,delta);
        #endif
      }
      float on = step(0.001, rev) * step(rev, 0.998);
      if (uFill < 0.5) {
        float dA = distance(wp, org.xyz);
        float front = rev * org.w;
        float soft = 0.03 + org.w * 0.002;
        ring = (1.0 - smoothstep(0.0, max(fwidth(dA) * 1.6, 0.012), abs(dA - front))) * on;
        // (a room that has not started stays pure paper: the soft edge must not leak round its origin)
        return rev >= 0.999 ? 1.0 : rev <= 0.001 ? 0.0 : 1.0 - smoothstep(front - soft, front + soft, dA);
      }
      // every point gets a moment t (0 to 1) at which it turns real, and the oxide line is where t meets the front
      bool both = gDir.z < 0.0;                                    // a negative length runs both ways from the start
      float L = abs(gDir.z);
      vec2 d2 = wp.xz - org.xz;
      float along = dot(d2, gDir.xy) / L;
      along = clamp(both ? abs(along) : along, 0.0, 1.0);
      float H = gDir.w, y = max(wp.y, 0.0);
      float front = rev * 1.08 - 0.04;
      if (uFill < 2.5) {
        float t = along;                                           // section: a plane walks through the room ahead of you
        if (uFill < 1.5) {
          // level: the floor runs away from the door, then a level line climbs the walls, then the ceiling closes
          t = 0.3 + 0.56 * clamp(y / H, 0.0, 1.0);
          if (wn.y > 0.7 && y < 0.08) t = 0.3 * along;
          if (wn.y < -0.7 && y > H - 0.2) t = 0.88 + 0.12 * (1.0 - along);
        }
        float w = clamp(fwidth(t), 1e-5, 0.004);
        ring = (1.0 - smoothstep(0.7, 2.4, abs(t - front) / w)) * on;
        return rev >= 0.999 ? 1.0 : 1.0 - smoothstep(-w, w, t - front);
      }
      // laid: slabs and panels arrive one piece at a time, course by course from the door
      vec3 cw = wp; vec2 id; float edge;
      if (abs(wn.y) > 0.7) {
        vec2 sz = abs(gDir.x) > 0.5 ? vec2(0.6, 1.2) : vec2(1.2, 0.6);
        // a ceiling arrives as boards right across the room: in slabs its front was a staircase overhead
        if (wn.y < -0.7) sz = abs(gDir.x) > 0.5 ? vec2(0.6, 4000.0) : vec2(4000.0, 0.6);
        vec2 c = (wp.xz + 1000.0) / sz;
        if (sz.x > sz.y) c.x += 0.5 * mod(floor(c.y), 2.0); else c.y += 0.5 * mod(floor(c.x), 2.0);
        id = floor(c); vec2 f = fract(c);
        edge = min(min(f.x, 1.0 - f.x) * sz.x, min(f.y, 1.0 - f.y) * sz.y);
        vec2 ctr = id + 0.5;
        if (sz.x > sz.y) ctr.x -= 0.5 * mod(id.y, 2.0); else ctr.y -= 0.5 * mod(id.x, 2.0);
        cw.xz = ctr * sz - 1000.0;
      } else {
        bool nx = abs(wn.x) > abs(wn.z);
        if (abs(wp.z - ${WZ(0.178).toFixed(2)}) < 0.09 && wp.x > ${WX(10.3).toFixed(2)} && wp.x < ${WX(23.7).toFixed(2)}) nx = false;
        if (abs(wp.z - ${WZ(40.82).toFixed(2)}) < 0.09 && wp.x > ${WX(51.35).toFixed(2)} && wp.x < ${WX(55.10).toFixed(2)}) nx = false;
        vec2 c = vec2(nx ? wp.z : wp.x, wp.y) / 1.2;
        id = floor(c); vec2 f = fract(c);
        edge = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)) * 1.2;
        vec2 ctr = (id + 0.5) * 1.2;
        if (nx) cw.z = ctr.x; else cw.x = ctr.x;
        cw.y = ctr.y; id += 37.0;
      }
      vec2 dc = cw.xz - org.xz;
      float ac = dot(dc, gDir.xy) / L;
      ac = clamp(both ? abs(ac) : ac, 0.0, 1.0);
      float t = 0.82 * ac + 0.1 * rh2(id) + 0.08 * clamp(cw.y / H, 0.0, 1.0);
      float local = (front - t) / 0.07;
      float px = max(length(fwidth(wp)), 1e-4);
      float line = 1.0 - smoothstep(px * 0.5, px * 1.8, edge);
      float band = max(1.0, L / 9.0);                              // in a 24 m gallery the outlines trailed five metres behind the front
      ring = line * smoothstep(0.0, 0.3, local) * (1.0 - smoothstep(1.3 / band, 2.4 / band, local)) * on;
      return rev >= 0.999 ? 1.0 : smoothstep(0.45, 1.15, local);
    }`;

  /* ---------- drawable: any standard material, paper until its room arrives -- */
  const HATCH = { none: 0, concrete: 1, stone: 2, timber: 3, glass: 4, water: 5, gravel: 7, stoneSq: 8 };
  function drawable(mat, hatch, opts) {
    opts = opts || {};
    const h = HATCH[hatch] || 0;
    const force = opts.room == null ? -1 : opts.room === 'ext' ? -2 : RM[opts.room].i;
    mat.side = opts.side == null ? THREE.DoubleSide : opts.side;
    mat.userData.drawable = true;
    if (opts.room && opts.room !== 'ext') mat.userData.room = opts.room;    // (house-looks.js: a thing forced into a room belongs to it)
    mat.userData.drawOpts = Object.assign({ hatch }, opts);               // (code-materials.js: a material written in code keeps the drawing's hatch and options)
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, RU);
      sh.uniforms.uGlassOp = { value: opts.glassOpacity || 0.3 };
      sh.uniforms.uSat = { value: opts.sat == null ? 1 : opts.sat };
      sh.uniforms.uMacro = { value: opts.macro || 0 };
      sh.vertexShader = 'varying vec3 vDrawW; centroid varying float vCutH; attribute float aDecor; varying float vDecor; varying vec3 vCtr;\n#ifndef USE_COLOR\nattribute vec3 color;\n#endif\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vDecor = aDecor;
        // staging.js writes the middle of the thing a piece belongs to into its (otherwise unused) colour attribute: x, z, 2
        #ifdef USE_COLOR
          vCtr = vec3(0.0);
        #else
          vCtr = color;
        #endif
        vec4 dwp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          dwp = instanceMatrix * dwp;
        #endif
        vDrawW = (modelMatrix * dwp).xyz; vCutH = vDrawW.y;`);
      // A body that is only there for the view from above (the shade inside an olive's crown): it shrinks to nothing as
      // the eye comes down beside it. Seen from the garden against the evening sky it was a black egg in the tree.
      if (opts.fromAbove) sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          #ifdef USE_INSTANCING
            vec3 bodyAt = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          #else
            vec3 bodyAt = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          #endif
          vec3 toEye = cameraPosition - bodyAt;
          transformed *= smoothstep(0.22, 0.5, toEye.y / max(length(toEye), 1e-3)) * smoothstep(12.0, 28.0, cameraPosition.y);
        }`);
      sh.fragmentShader = `
        #define HATCH ${h}
        ${force >= 0 ? `#define FORCE_ROOM ${force}` : ''}
        ${force === -2 ? '#define FORCE_EXT' : ''}
        ${opts.topExt ? '#define TOP_EXT' : ''}
        ${opts.glass ? '#define GLASS' : ''}
        ${opts.glassPaper ? '#define GLASS_PAPER' : ''}
        ${opts.glassPaper&&opts.room==='patio'?'#define EAST_PAPER\nuniform float uEastWindow;':''}
        ${opts.farFlat ? '#define FAR_FLAT' : ''}
        ${opts.noCap ? '#define NO_CAP' : ''}
        ${opts.inkCut ? '#define INK_CUT' : ''}
        ${opts.noRing ? '#define NO_RING' : ''}
        varying vec3 vDrawW; varying float vDecor; varying vec3 vCtr;
        centroid varying float vCutH; uniform float uCutY;
        uniform float uGlassOp; uniform float uSat; uniform float uMacro;
        ${ROOM_GLSL}
        float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          float n = dot(i, vec3(1.0, 57.0, 113.0));
          vec4 a = fract(sin(vec4(n, n + 1.0, n + 57.0, n + 58.0)) * 43758.5453);
          vec4 b = fract(sin(vec4(n + 113.0, n + 114.0, n + 170.0, n + 171.0)) * 43758.5453);
          vec4 c = mix(a, b, f.z); vec2 d = mix(c.xy, c.zw, f.y); return mix(d.x, d.y, f.x); }
        float dh(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        float lineAA(float c, float period, float width) {
          float f = abs(fract(c / period + 0.5) - 0.5) * period;
          float px = max(fwidth(c), 1e-4), w = px * width;
          // lines closer together than about three pixels turn into a comb that crawls: they fade out first
          return (1.0 - smoothstep(w * 0.5, w * 1.5, f)) * (1.0 - smoothstep(period * 0.16, period * 0.4, px));
        }
        float hatchOf(vec3 wp, vec3 wn) {
          bool horiz = abs(wn.y) > 0.7;
          vec2 q = horiz ? wp.xz : vec2(abs(wn.x) > abs(wn.z) ? wp.z : wp.x, wp.y);
          #if HATCH == 1
            vec2 cell = (fract(q / 0.6) - 0.5) * 0.6;                    // (30 cm in from the ground and the door's edges, as the real holes are: see facade-options.js)
            float fw = max(fwidth(q.x), fwidth(q.y));
            float r = max(0.018, fw * 0.9);
            float ties = 1.0 - smoothstep(r * 0.7, r * 1.3, length(cell));
            // a tie hole smaller than a couple of pixels twinkles as the camera moves, so it waits until it is big enough
            return horiz ? 0.0 : ties * 0.8 * (1.0 - smoothstep(0.011, 0.026, fw));
          #elif HATCH == 2
            float a = lineAA(q.y, 0.6, 1.0);
            float b = lineAA(q.x + step(0.5, fract(q.y / 1.2)) * 0.6, 1.2, 1.0);
            float far = 1.0 - smoothstep(0.05, 0.13, max(fwidth(q.x), fwidth(q.y)));   // joints closer than a few pixels fade out
            return max(a, b) * (horiz ? 0.2 : 0.5) * far;
          #elif HATCH == 8
            // the patio's 80 cm squares, from its north west corner (plan 21, 8), as its stone is laid (since
            // the)
            // (lighter and gone sooner than the stone's: a square grid draws a joint every 80 cm both ways, more lines than the
            // stagger did, and at the lens's tilt they crawled: the opening's motion score rose 9 percent)
            float far8 = 1.0 - smoothstep(0.03, 0.08, max(fwidth(q.x), fwidth(q.y)));
            return max(lineAA(q.x + 9.0, 0.8, 1.0), lineAA(q.y + 16.0, 0.8, 1.0)) * (horiz ? 0.13 : 0.5) * far8;
          #elif HATCH == 3
            return horiz ? 0.0 : lineAA(q.x, 0.16, 1.0) * 0.6;
          #elif HATCH == 4
            float d = q.x - q.y * 0.85;
            // (it fades out with distance at about the point where the pane's frames turn into single strokes: far off, a hatch
            // with no frame round it hung in the air)
            return clamp(lineAA(d, 2.4, 1.2) + lineAA(d + 0.3, 2.4, 1.0), 0.0, 1.0) * 0.55 * (1.0 - smoothstep(0.014, 0.034, max(fwidth(q.x), fwidth(q.y))));
          #elif HATCH == 5
            return lineAA(q.y + sin(q.x * 1.3) * 0.05, 0.6, 1.0) * 0.35;
          #elif HATCH == 7
            vec2 gc = floor(q * 4.0);
            float r = length(fract(q * 4.0) - 0.5 - (vec2(dh(gc), dh(gc + 7.1)) - 0.5) * 0.5);
            float rr = max(0.09, max(fwidth(q.x), fwidth(q.y)) * 4.0 * 0.8);
            return step(0.78, dh(gc + 3.3)) * (1.0 - smoothstep(rr * 0.6, rr, r)) * 0.4;
          #else
            return 0.0;
          #endif
        }
      ` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        // The cut. It is made here and not by the renderer, on a height read inside the triangle (vCutH), so that a face
        // seen dead edge-on is judged where it really is. A cut made by throwing pixels away is still all or nothing
        // per pixel, though, and a pixel has four samples: where a wall's face crosses the cut inside one pixel, the
        // samples above the cut are written too. Those lie nearer than the wall's black lid. The faces where the two
        // halves of a wall touch are slivers along its centre line seen from above, so that was the pale dashed line
        // down the middle of every lid, which I "fixed" twice by moving the lid a few millimetres. The cure is on the
        // lid's side (see buildCaps): nothing under the cut can ever stand in front of a lid for a camera above it.
        // The land and what stands outdoors (trees, parasols, the pergola: vDecor 1.5) are not cut at all. In the last look
        // at the built house the cut is at plan height, and every tree was a stump: "ragged dark blots", "a grey scrap
        // on the lawn", "two dots at the ends of the button" were olives and cypresses sliced at 1.2 m.
        if (vDecor < 1.4 && abs(vDecor - 0.25) > 0.05 && vCutH > uCutY) discard;

        ${opts.alphaMip ? `{ vec2 tx = vMapUv * ${opts.alphaMip.toFixed(1)}; float lod = max(0.0, 0.5 * log2(max(dot(dFdx(tx), dFdx(tx)), dot(dFdy(tx), dFdy(tx)))));
          diffuseColor.a *= 1.0 + lod * 0.3; }` : ''}
        // take the colour out of the scan, not out of the tint laid over it.
        { vec3 scan = diffuseColor.rgb / max(diffuse, vec3(1e-4));
          #if defined(FAR_FLAT) && defined(USE_MAP)
            // seen from high up a ground texture shows as a grid of its own tiles: there it gives way to its average colour
            scan = mix(scan, texture2D(map, vMapUv, 7.0).rgb, smoothstep(0.006, 0.02, length(fwidth(vMapUv))));
          #endif
          diffuseColor.rgb = mix(vec3(dot(scan, vec3(0.299, 0.587, 0.114))), scan, uSat) * diffuse; }
        diffuseColor.rgb *= 1.0 + uMacro * ((vn(vDrawW * 0.35) - 0.5) * 0.9 + (vn(vDrawW * 1.7) - 0.5) * 0.35);`).replace('#include <dithering_fragment>', `#include <dithering_fragment>
        {
          vec3 wn = normalize((vec4(vNormal, 0.0) * viewMatrix).xyz);
          float rev; vec4 org;
          // Furniture and decor turn real one whole thing at a time, at the moment the fill reaches the middle of the
          // thing. Tile by tile, a bed was half drawing and half cloth for a second, and you saw through it.
          bool whole = vCtr.z > 1.5;
          vec3 wq = whole ? vec3(vCtr.x, vCtr.z - 2.0, vCtr.y) : vDrawW;
          #if defined(FORCE_ROOM)
            rev = uRV[FORCE_ROOM]; org = uRO[FORCE_ROOM]; gInk = uRI[FORCE_ROOM]; gDir = uRD[FORCE_ROOM];
          #elif defined(FORCE_EXT)
            rev = uXV; org = uXO; gInk = uXI; gDir = uXD;
          #else
            roomOf(wq, whole ? vec3(0.0) : wn, rev, org);
            #ifdef TOP_EXT
              if (wn.y > -0.7) { rev = uXV; org = uXO; gInk = uXI; gDir = uXD; }        // (its top and its edges: all but the ceiling)
            #endif
          #endif
          float ring;
          float got = revealAt(uFill>3.5 ? vDrawW : wq, whole ? vec3(0.0, 1.0, 0.0) : wn, rev, org, ring);
          float paper = 1.0 - got;
          // One thing, one moment: it is a drawing until the fill is half way through it, then it is there, whole and
          // opaque. Its accent is a rim of orange that dies away over the rest of the fill. (A cross-fade, tried first,
          // made a duvet a veil for a third of a second, with the mattress's outline showing through it.)
          if (whole) { float rim = 1.0 - abs(normalize(vNormal).z); ring = step(0.5, got) * (1.0 - got) * 1.8 * rim * rim * step(0.001, rev) * step(rev, 0.998); paper = 1.0 - step(0.5, got); }
          // The ending: a roll of drawing paper opens across the built house. Behind its line everything is the
          // drawing again, and what was never on the drawing (trees, cushions, water) is simply not there.
          float rolled = step(dot(vDrawW.xz, uRoll.xy), uRoll.z);
          paper = max(paper, rolled); ring *= 1.0 - rolled;
          // Planting, cushions, lamps and the like are not on the drawing. While their spot is still paper they
          // are not drawn at all.
          if (vDecor > 0.9 && paper > 0.5) discard;
          // A thin member (a window frame) is one solid stroke of ink while it is narrower than about four pixels, and an
          // outlined shape from then on. Outlined at every size, a frame seen from far off was two edges a pixel apart: a
          // chain of dashes. Its width rides in the same per-vertex number, as 0.5 plus metres.
          float thinK = (vDecor > 0.45 && vDecor < 0.9) ? 1.0 - smoothstep(3.0, 5.0, (vDecor - 0.5) / max(length(fwidth(vDrawW)), 1e-5)) : 0.0;
          #ifdef NO_RING
            ring = 0.0;                        // twigs and leaves: the accent line on such thin things reads as specks
          #endif
          float full = step(0.999, paper);
          float inkK = smoothstep(0.0, 0.7, gInk);
          float hatch = hatchOf(vDrawW, wn) * inkK;
          vec3 lit = gl_FragColor.rgb;
          #ifdef GLASS
            // Glass is drawn twice (see glassMat). First what is still paper of it: the pane as a sheet with its hatch.
            // Then what is real of it: a reflection laid over real pixels only, so a drawing behind it stays clean.
            #ifdef GLASS_PAPER
              float w = paper * (1.0 - ring);
              #ifdef EAST_PAPER
                // The hatch is on the glass, not on the structures behind
                // it. Retire just these four lights with the interior wave.
                vec3 pt=vDrawW+vec3(30.,0.,24.);
                if(uEastWindow>.001&&abs(pt.x-21.)<.025&&pt.z>8.39&&pt.z<16.61){
                  float d=${SerraSurvey.front('living','pt','uRV['+RM.living.i+']')};
                  hatch*=1.-uEastWindow*(1.-smoothstep(-.46,.09,d));
                }
              #endif
              gl_FragColor = vec4(vec3(hatch) * w, w);
            #else
              // Clear when we look straight through it, a mirror at a glancing angle. Two faces of the pane send light back.
              // What it mirrors depends on where we stand: the sky from the garden, the warm room from indoors.
              float cg = abs(dot(normalize(vNormal), normalize(vViewPosition)));
              float fg = 0.04 + 0.96 * pow(1.0 - cg, 5.0); fg = 2.0 * fg / (1.0 + fg);
              vec2 eg = cameraPosition.xz + vec2(30.0, 24.0);
              float inside = max(max(step(0.0, eg.x) * step(eg.x, 21.0) * step(0.0, eg.y) * step(eg.y, 32.0), step(0.0, eg.x) * step(eg.x, 44.0) * step(0.0, eg.y) * step(eg.y, 8.0)),
                max(step(41.0, eg.x) * step(eg.x, 44.0) * step(0.0, eg.y) * step(eg.y, 41.0), step(41.0, eg.x) * step(eg.x, 59.0) * step(32.0, eg.y) * step(eg.y, 41.0))) * step(cameraPosition.y, 4.4);
              // The sky picture ends in a hard black line at the horizon. A pane by a garden mirrors hedges, paving and
              // trees down there, so the lower half fades into a dim green of the same evening.
              #ifdef ENVMAP_TYPE_CUBE_UV
              {
                vec3 rg = reflect(normalize(vDrawW - cameraPosition), wn * -sign(dot(wn, vDrawW - cameraPosition)));
                float low = (1.0 - smoothstep(-0.05, 0.24, rg.y + 0.05 * sin(rg.x * 9.0) + 0.03 * sin(rg.z * 23.0 + 1.0)));
                vec3 grove = textureCubeUV(envMap, normalize(vec3(rg.x, 0.30, rg.z)), 0.6).rgb;
                grove = mix(vec3(dot(grove, vec3(0.30, 0.55, 0.15))), grove, 0.25) * vec3(0.30, 0.31, 0.22) * envMapIntensity * (0.04 + 0.96 * pow(1.0 - cg, 5.0));
                lit = mix(lit, grove, low * (1.0 - inside));
              }
              #endif
              float lg = dot(lit, vec3(0.30, 0.55, 0.15));
              lit = mix(lit, lg * vec3(0.98, 1.0, 1.04), 0.45 * (1.0 - inside));
              vec3 back = mix(lit, lg * vec3(1.26, 0.98, 0.70), 0.92 * inside) * mix(mix(0.50, 0.46, fg), mix(0.07, 0.30, fg), inside);
              float clear = clamp(0.05 + 0.80 * fg, 0.0, 0.88), shown = 1.0 - paper * (1.0 - ring);
              float a = mix(clear, 1.0, ring) * shown;
              gl_FragColor = vec4(mix(back, uAccent * 2.2, ring) * shown, a);
            #endif
          #else
            vec3 col = mix(lit, vec3(max(hatch, thinK * inkK)), full);
            col = mix(col, uAccent * 2.2, ring);
            gl_FragColor = vec4(col, paper * (1.0 - ring)+scanTag);
          #endif
          #if defined(DOUBLE_SIDED) && defined(INK_CUT)
            // Opt in (inkCut): the inside of a sliced solid drawn as ink. Walls no longer rely on this, they
            // carry real lids (see "the cut, capped"). Left on for everything, it inked any open shape seen
            // from behind, such as the inside of the olive's stone ring.
            if (!gl_FrontFacing && uCutOn > 0.5) gl_FragColor = vec4(vec3(inkK), 1.0);
          #endif
        }`);
    };
    mat.customProgramCacheKey = () => `lintel-${h}-${force}${opts.topExt ? 't' : ''}-${opts.glass ? (opts.glassPaper ? 2 : 1) : 0}-${opts.noCap ? 1 : 0}-${opts.inkCut ? 1 : 0}-${opts.noRing ? 1 : 0}-${opts.alphaMip || 0}-${opts.farFlat ? 1 : 0}-${mat.map ? 1 : 0}-${mat.side}`;
    return mat;
  }

  /* ---------- surfaced: a few lines of shader over a drawable material -------
     glsl runs once the scan's colour and roughness are known (diffuseColor, roughnessFactor), with the place in the
     world (vDrawW) and vn(), dh() and lineAA() at hand. For surfaces that are a rule and not a picture: one field of
     marble with no joint in it, a slab of limestone, gravel that keeps its grain. */
  function surfaced(mat, key, glsl) {
    const before = mat.onBeforeCompile, keyBefore = mat.customProgramCacheKey;
    mat.onBeforeCompile = (sh, r) => { before(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n{\n${glsl}\n}`); };
    mat.customProgramCacheKey = () => keyBefore() + '-' + key;
    return mat;
  }

  /* ---------- camera keys ----------------------------------------------------
     hero: a 3 degree lens from 1.2 km straight up, which is a plan. lens: the
     lens widens while still looking down, so the walls rise into depth. door:
     eye level (1.6 m) centred on the split ring at the entrance. */
  const KEYS = SerraRoute.K;

  /* ---------- the plan drawing: one big ink texture lying on the ground ------ */
  const SX0 = -12, SY0 = -12, SIZE = 84, TPX = compact ? 2048 : 4096, S = TPX / SIZE;
  function drawPlan() {
    const cv = FX.surface();
    cv.width = cv.height = TPX;
    const g = cv.getContext('2d');
    const metres = () => g.setTransform(S, 0, 0, S, -SX0 * S, -SY0 * S);
    const txt = (s, x, y, size, o) => {
      o = o || {};
      g.save();
      g.setTransform(1, 0, 0, 1, (x - SX0) * S, (y - SY0) * S);
      if (o.rot) g.rotate(o.rot);
      g.font = `${o.w || 500} ${Math.round(size * S)}px Menlo,monospace`;
      g.letterSpacing = `${((o.ls == null ? 0.14 : o.ls) * size * S).toFixed(1)}px`;
      g.textAlign = o.align || 'center';
      g.textBaseline = o.base || 'middle';
      g.fillText(s, o.dx || 0, o.dy || 0);
      g.restore();
    };
    g.fillStyle = g.strokeStyle = '#000';
    metres();

    // (room names are their own sharp labels, see roomLabels)

    // dimension strings
    metres();
    g.lineWidth = 0.065;
    const tick = (x, y) => { g.beginPath(); g.moveTo(x - 0.28, y + 0.28); g.lineTo(x + 0.28, y - 0.28); g.stroke(); };
    const dimH = (y, xs, ext) => {
      g.beginPath(); g.moveTo(xs[0] - 0.6, y); g.lineTo(xs[xs.length - 1] + 0.6, y); g.stroke();
      xs.forEach((x) => { tick(x, y); g.beginPath(); g.moveTo(x, y - 0.5); g.lineTo(x, y + (ext || 0.5)); g.stroke(); });
      for (let i = 0; i < xs.length - 1; i++) txt((xs[i + 1] - xs[i]).toFixed(2), (xs[i] + xs[i + 1]) / 2, y - 0.72, 0.68, { w: 500, ls: 0.04 });
      metres();
    };
    const dimV = (x, ys, ext) => {
      g.beginPath(); g.moveTo(x, ys[0] - 0.6); g.lineTo(x, ys[ys.length - 1] + 0.6); g.stroke();
      ys.forEach((y) => { tick(x, y); g.beginPath(); g.moveTo(x - 0.5, y); g.lineTo(x + (ext || 0.5), y); g.stroke(); });
      for (let i = 0; i < ys.length - 1; i++) txt((ys[i + 1] - ys[i]).toFixed(2), x - 0.72, (ys[i] + ys[i + 1]) / 2, 0.68, { w: 500, ls: 0.04, rot: -Math.PI / 2 });
      metres();
    };
    dimH(-2.4, [0, 9, 25, 29, 38, 44]);
    dimH(-4.6, [0, 44]);
    dimV(-2.4, [0, 8, 16, 24, 32]);
    dimV(-4.6, [0, 32]);
    dimV(46.2, [8, 32]);
    dimH(52.2, [41, 51, 59, 62]);
    dimV(60.6, [32, 35, 41], 0.5);

    // structural grid bubbles
    g.lineWidth = 0.05;
    const bubble = (x, y, s) => { g.beginPath(); g.arc(x, y, 0.95, 0, Math.PI * 2); g.stroke(); txt(s, x, y + 0.04, 0.72, { w: 400, ls: 0 }); metres(); };
    [[0, 'A'], [9, 'B'], [21, 'C'], [41, 'D'], [44, 'E']].forEach(([x, s]) => {
      g.setLineDash([0.5, 0.25, 0.1, 0.25]); g.beginPath(); g.moveTo(x, -6.2); g.lineTo(x, -0.8); g.stroke(); g.setLineDash([]);
      bubble(x, -7.2, s);
    });
    [[0, '1'], [8, '2'], [17, '3'], [26, '4'], [32, '5'], [41, '6']].forEach(([y, s]) => {
      g.setLineDash([0.5, 0.25, 0.1, 0.25]); g.beginPath(); g.moveTo(-6.2, y); g.lineTo(-0.8, y); g.stroke(); g.setLineDash([]);
      bubble(-7.2, y, s);
    });

    // door swings, and dashed heads over the open doorways
    OPEN.forEach((o) => {
      metres();
      const along = o.axis === 'h';
      if (o.type === 'pair') {
        g.lineWidth=.033;
        g.setLineDash([.1,.08]);
        for (const sign of [-1,1]){
          g.beginPath();
          g.arc(15+entryPlan.hinge*sign,26,entryPlan.hinge,sign<0?0:Math.PI,Math.PI*1.5,sign<0);
          g.stroke();
        }
        g.setLineDash([]);
      } else if (o.type === 'door') {
        const w = o.b - o.a;
        let hx, hy, a0, a1, ccw;
        {
          const room = RM[o.into];
          const side = along ? (room.r[1] >= o.c ? 1 : -1) : (room.r[0] >= o.c ? 1 : -1);
          const hingeAt = o.hinge === 'a' ? o.a : o.b, toward = o.hinge === 'a' ? 1 : -1;
          if (along) { hx = hingeAt; hy = o.c; a0 = toward > 0 ? 0 : Math.PI; a1 = side > 0 ? Math.PI / 2 : -Math.PI / 2; }
          else { hx = o.c; hy = hingeAt; a0 = toward > 0 ? Math.PI / 2 : -Math.PI / 2; a1 = side > 0 ? 0 : Math.PI; }
          const diff = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
          ccw = diff < 0;
        }
        g.lineWidth = 0.045;
        g.beginPath(); g.arc(hx, hy, w, a0, a1, ccw); g.stroke();
        g.lineWidth = 0.08;
        g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(a1) * w, hy + Math.sin(a1) * w); g.stroke();
      } else if (o.type === 'open') {
        g.lineWidth = 0.045; g.setLineDash([0.35, 0.22]);
        g.beginPath();
        if (along) { g.moveTo(o.a, o.c); g.lineTo(o.b, o.c); } else { g.moveTo(o.c, o.a); g.lineTo(o.c, o.b); }
        g.stroke(); g.setLineDash([]);
      }
    });

    // Where paving ends with no wall: the patio towards the lawn and beside the entrance court, the path to the door,
    // the garden's terrace. These slabs stand 3 cm proud of the ground, which is exactly the size of step the outline
    // test cannot make up its mind about, so their edges came and went in pieces while the plan opened. In the depth
    // picture the ground's plane is at their level (see the depth pass) and their edges are drawn here, once.
    metres();
    g.lineWidth = 0.045; g.setLineDash([]);
    g.beginPath(); g.moveTo(21, 26); g.lineTo(21, 32); g.lineTo(41, 32); g.stroke();
    g.beginPath(); g.moveTo(41, 43.6); g.lineTo(59, 43.6); g.stroke();

    // the canopy over the entrance and the roof lights, above the cut, so dashed
    metres();
    g.lineWidth = 0.05; g.setLineDash([0.4, 0.25]);
    g.strokeRect(8.54, 26, 12.92, 2.283);
    RM.kitchen.skylights.forEach((q) => g.strokeRect(q[0], q[1], q[2] - q[0], q[3] - q[1]));
    g.setLineDash([]);

    // The two garage bays, centred as on the ink sheet.
    [1.44, 5.085].forEach((x) => {
      const y = 25.62, w = 1.9, l = 4.67;
      g.lineWidth = 0.05;
      g.beginPath(); g.roundRect(x, y, w, l, 0.42); g.stroke();
      g.lineWidth = 0.035;
      g.beginPath(); g.roundRect(x + 0.2, y + 1.15, w - 0.4, 2.3, 0.22); g.stroke();              // roof
      g.beginPath(); g.moveTo(x + 0.2, y + 1.3); g.lineTo(x + 0.32, y + 0.72); g.lineTo(x + w - 0.32, y + 0.72); g.lineTo(x + w - 0.2, y + 1.3); g.stroke();   // windscreen
      g.beginPath(); g.moveTo(x + 0.22, y + 3.35); g.lineTo(x + 0.34, y + 3.85); g.lineTo(x + w - 0.34, y + 3.85); g.lineTo(x + w - 0.22, y + 3.35); g.stroke();  // rear glass
    });

    // the olive tree
    g.lineWidth = 0.06;
    g.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2, rr = 3.3 + Math.sin(a * 7) * 0.22 + Math.sin(a * 13 + 1) * 0.12;
      const x = 30 + Math.cos(a) * rr, y = 18 + Math.sin(a) * rr;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
    g.lineWidth = 0.035;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.2;
      g.beginPath(); g.moveTo(30 + Math.cos(a) * 0.5, 18 + Math.sin(a) * 0.5); g.lineTo(30 + Math.cos(a) * (1.6 + (i % 3) * 0.5), 18 + Math.sin(a) * (1.6 + (i % 3) * 0.5)); g.stroke();
    }
    g.beginPath(); g.arc(30, 18, 0.38, 0, Math.PI * 2); g.fill();
    txt('OLIVE, C. 1890', 30, 22.3, 0.42, { w: 400 });
    txt('POOL', 31.0, 28.0, 0.6, {});
    metres(); g.lineWidth = 0.06; g.strokeRect(24.2, 25.6, 13.6, 4.8); g.lineWidth = 0.03; g.strokeRect(24.5, 25.9, 13.0, 4.2);
    g.strokeRect(24.2, 25.6, 1.6, 0.4); g.strokeRect(24.2, 26.0, 1.2, 0.4); g.strokeRect(24.2, 26.4, 0.8, 0.4);

    // north arrow
    metres();
    g.lineWidth = 0.06;
    const NX = 58.6, NY = 5.2;
    g.beginPath(); g.arc(NX, NY, 1.6, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(NX, NY - 1.9); g.lineTo(NX + 0.75, NY + 1.3); g.lineTo(NX, NY + 0.7); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(NX, NY - 1.9); g.lineTo(NX - 0.75, NY + 1.3); g.lineTo(NX, NY + 0.7); g.closePath(); g.stroke();
    txt('N', NX, NY - 2.9, 0.7, {});

    // drawing title and scale bar, north east of the house
    const TX = 46.6, TY = -4.8;
    txt('GROUND FLOOR PLAN', TX, TY, 1.05, { align: 'left', ls: 0.1 });
    txt('MINAMO HOUSE   946 m²   1:200', TX, TY + 1.5, 0.46, { align: 'left', w: 400, ls: 0.12 });
    metres();
    g.lineWidth = 0.05;
    [[0, 1], [1, 2], [2, 5], [5, 10]].forEach(([a, b], i) => {
      if (i % 2 === 0) g.fillRect(TX + a, TY + 2.8, b - a, 0.35); else g.strokeRect(TX + a, TY + 2.8, b - a, 0.35);
      txt(String(a), TX + a, TY + 3.9, 0.42, { w: 400, ls: 0 }); metres();
    });
    g.strokeRect(TX, TY + 2.8, 10, 0.35);
    txt('10 m', TX + 10.3, TY + 3.9, 0.42, { w: 400, ls: 0, align: 'left' });

    const tex = new THREE.CanvasTexture(cv);
    tex.flipY = false;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }

  // Only the gently rising verge belongs to the lawn. All five distant
  // passes use their own contours in horizon.js.
  const SITE = [-14, -14, 76, 51];
  function terrH(x,y) {
    const d=Math.hypot(Math.max(SITE[0]-x,0,x-SITE[2]), Math.max(SITE[1]-y,0,y-SITE[3]));
    const swell=FX.noise3(.064*x,11,.064*y);
    return -.06+FX.smooth(Math.min(1,d/18))*(.16+1.52*swell*swell);
  }
  // How far the eye stands from the closest side of a mesh, worked out once per frame.
  const nearBox = new THREE.Box3(), nearMemo = new WeakMap();
  function nearest(o) {
    let m = nearMemo.get(o);
    if (!m) nearMemo.set(o, m = { beat: -1, d: 0 });
    if (m.beat === nearest.beat) return m.d;
    m.beat = nearest.beat;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    return m.d = nearBox.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).distanceToPoint(SerraPile.eye.at);
  }
  nearest.beat = 0;

  function terrain(size, segs, cx, cy, hole) {
    const g = new THREE.PlaneGeometry(size, size, segs, segs);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, pa = p.array, uv = g.attributes.uv, uva = uv.array, cnt = p.count;
    for (let i = 0; i < cnt; i++) {
      const i3 = i * 3, i2 = i * 2;
      const x = pa[i3] + cx, y = pa[i3 + 2] + cy;                         // plan coordinates
      let h = terrH(x, y);
      if (hole && x > hole[0] && x < hole[2] && y > hole[1] && y < hole[3]) h -= 3;
      const wx = WX(x), wz = WZ(y);
      pa[i3] = wx; pa[i3 + 1] = h; pa[i3 + 2] = wz;
      uva[i2] = wx; uva[i2 + 1] = -wz;
    }
    g.computeVertexNormals();
    uv.needsUpdate = true;
    return g;
  }

  /* ---------- the build --------------------------------------------------------- */
  const cutPlane = new THREE.Plane(new V3(0, -1, 0), 1.2);
  const LID_NEAR = 0.6;                                         // metres a wall's lid is pulled towards the eye, for the depth test only (see buildCaps)
  const mirrorClip = new THREE.Plane(new V3(0, 1, 0), 1e6);     // cuts nothing, except while a water reflection is being drawn
  let motorCourt, entry = null, foyer = null, salon = null, guests = null, sharedBath = null, cinema = null, kitchenSet = null, diningSet = null, vault = null, officeSet = null, gallerySet = null, dressingSet = null, onsenSet = null, springSet = null, ridgeSet = null, suite = null, court = null, dry = null, annMat = null, sunLight = null, skyMat = null;
  const zones = { patio: [], ext: [], garden: [], living: [] };   // landscape, shown once its zone starts to turn real
  let hemiLight = null, elBase = null;
  const lampSlots = [];
  let decorKey = -1, zoneKey = -1, frames = 0, resBudget = 1, slow = 0, easy = 0, drops = 0, pace = 16.7, lastDraw = 0, stage = null;
  const capMeshes = [];
  const glassMeshes = [], glassPairs = [];
  const panes = {};
  const roofMeshes = [];
  const dims = {};
  const dustSets = {};
  const RES = { value: new THREE.Vector2(800, 450) };

  /* The pier between the gallery and the primary bedroom was built twice, once by each room, in the same plane. From the
     pool the two copies fought over every pixel, one lit by the gallery's lamps and one by the bedroom's, and the pier
     showed a saw-toothed seam that moved as you walked. The bedroom's room takes the whole face. */
  function oneOwner(scene) {
    const X = 10.8, near = (v, a, b) => v > a && v < b, both = [];
    scene.traverse((o) => {
      const g = o.isMesh && o.geometry, n = g && g.attributes.normal, p = g && g.attributes.position;
      if (!g || !g.index || !g.attributes.aDecor || !g.attributes.color || o.isInstancedMesh) return;
      const ix = g.index, face = [], I = ix.array, P = p.array, N = n && n.array, raw = n && !p.isInterleavedBufferAttribute && !n.isInterleavedBufferAttribute;
      let own = 0;
      for (let i = 0; i < ix.count; i += 3) {
        if (raw && (N[I[i] * 3] > -.7 || !near(P[I[i] * 3], X - .004, X + .004))) continue;
        const v = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)];
        if (!v.every((q) => near(p.getX(q), X - .004, X + .004)) || n.getX(v[0]) > -.7) continue;
        if (v.every((q) => near(p.getZ(q), 7.69, 8.14))) face.push(i);
        if (v.some((q) => p.getZ(q) > 8.3) && v.every((q) => near(p.getZ(q), 7.86, 8.55))) own++;
      }
      if (face.length || own) both.push({ o, face, own });
    });
    const from = both.find((x) => x.face.length && !x.own), to = both.find((x) => x.own);
    if (!from || !to) return;
    const A = from.o.geometry, B = to.o.geometry, ids = [...A.index.array], moved = [], drop = new Set(from.face);
    from.face.forEach((i) => moved.push(ids[i], ids[i + 1], ids[i + 2]));
    A.setIndex(ids.filter((_, i) => !drop.has(i - i % 3)));
    const start = B.attributes.position.count;
    for (const name of Object.keys(B.attributes)) {
      const a = A.attributes[name], b = B.attributes[name], size = b.itemSize, all = new b.array.constructor(b.array.length + moved.length * size);
      all.set(b.array);
      moved.forEach((v, j) => { for (let q = 0; q < size; q++) all[(start + j) * size + q] = a.array[v * size + q]; });
      B.setAttribute(name, new THREE.BufferAttribute(all, size, b.normalized));
    }
    B.setIndex([...B.index.array, ...moved.map((_, j) => start + j)]);
    B.computeBoundingBox(); B.computeBoundingSphere();
  }

  /*
     Every shader the house uses goes to the graphics card at once, before anything is drawn, and the page waits
     for them without blocking. Drawn first, a shader is built there and then while everything waits for it, one
     at a time. They are built for the buffer the scene is really drawn into (the finisher's, linear colour):
     the engine's renderer.compile built them for the canvas, a variant the scene never uses.
  */
  async function warmShaders(ctx) {
    const { renderer, scene, camera } = ctx;
    oneOwner(scene);
    if (new URLSearchParams(location.search).get('depthfirst') !== '0') SerraDepthFirst.build(scene);
    SerraInFrame.build(scene);
    if (!renderer.compileAsync || new URLSearchParams(location.search).get('warm') === '0') return;     // (?warm=0: the load as it was, for comparing)
    const rt = ctx.post && ctx.post.rtScene;
    // One large compile submits hundreds of programs to the same GPU as
    // the drawing. Retain the target scene's actual lights and environment,
    // and only vary the set of objects presented to Three for each batch.
    // The selection is read-only. Reparenting would break the live scene.
    const items=[], jobs=[];
    // (One object for each kind of program: objects that share a material and a build share its program, and every eight
    // of them cost a pause. The second call, after the house has its look, only takes what is new.)
    const seen=ctx.warmed||(ctx.warmed=new Set());
    scene.traverse(o=>{
      if(!o.material)return;
      const at=o.geometry?.attributes||{},flags=[o.type,!!o.isInstancedMesh,!!o.instanceColor,!!o.receiveShadow,!!at.tangent,!!at.color,!!at.normal,!!at.uv].join();
      let fresh=false;
      for(const m of Array.isArray(o.material)?o.material:[o.material]){const k=m.uuid+m.version+flags;if(!seen.has(k)){seen.add(k);fresh=true}}
      if(fresh)items.push(o);
    });
    // Keep small groups while the drawing is interactive. In a throttled
    // page a 16 ms timer can take a full second. If the page renderer
    // repeatedly stalls between submissions, leave remaining variants to
    // the mandatory reflection and precompile draws. Never skip those.
    const size=8;
    let late=0,slept=0,yields=0;
    for(let i=0;i<items.length;i+=size){
      const slice=items.slice(i,i+size);
      const selection={
        traverse:callback=>slice.forEach(callback),
        traverseVisible:()=>{} // Lights are collected from the third argument.
      };
      renderer.setRenderTarget(rt || null);
      try { jobs.push(renderer.compileAsync(selection,camera,scene)) }
      finally { renderer.setRenderTarget(null) }
      const now=performance.now();
      if(i+size<items.length){
        await new Promise(r=>setTimeout(r,16));
        const delay=performance.now()-now;
        slept+=delay;
        yields++;
        late=delay>240?late+1:0;
        if(late>=2&&typeof document!=='undefined')break;
      }
    }
    BOOT_T.batches=jobs.length;
    BOOT_T.batchYields=yields;
    BOOT_T.batchWait=Math.round(slept);
    await Promise.all(jobs);
  }

  async function build(ctx) {
    const { scene, renderer } = ctx;
    ctx.warmShaders = () => warmShaders(ctx);           // (house-looks.js calls it again for what it adds before its capture)
    // ?bootlog (tools only): every draw is timed to the end of its work on the graphics card, and the slow ones are kept in
    // window.__bootLog: [ms, what was drawn, its material, which buffer]. The first draw of a shader in a buffer of a new
    // kind is where a cold load waits.
    if (new URLSearchParams(location.search).has('bootlog')) {
      const gl = renderer.getContext(), rbd = renderer.renderBufferDirect, log = (window.__bootLog = []);
      const nameOf = (m) => { const L = window.__lintel; if (L) for (const k in L.M) if (L.M[k] === m) return k; return (m.userData.look ? m.userData.look + (m.userData.room ? '@' + m.userData.room : '') : '') || m.name || (m.uniforms ? 'shader:' + Object.keys(m.uniforms).slice(0, 5).join(',') : m.type); };
      const rtOf = (rt) => !rt ? 'canvas' : rt.isWebGLCubeRenderTarget ? 'cube' + rt.width : (rt.texture && rt.texture.format === THREE.RGBAFormat && rt.texture.type === THREE.HalfFloatType ? 'h' : 'x') + rt.samples + (rt.depthBuffer ? 'd' : '') + ':' + rt.width;
      renderer.renderBufferDirect = function (camera, sc, geometry, material, object, group) {
        const t = performance.now();
        rbd.call(this, camera, sc, geometry, material, object, group);
        gl.finish();
        const dt = performance.now() - t;
        if (window.__drawSum) { const k = nameOf(material) + ' | ' + rtOf(renderer.getRenderTarget()); window.__drawSum[k] = (window.__drawSum[k] || 0) + dt; }
        if (dt > 15) log.push([Math.round(dt), (object.name || object.type) + (object.isInstancedMesh ? '#' + object.count : '') + ':' + (geometry.index ? geometry.index.count : geometry.attributes.position.count), nameOf(material), material.isShaderMaterial ? 'shader' : material.type, rtOf(renderer.getRenderTarget()), object.isInstancedMesh ? 'inst' : '', Math.round(t)]);
      };
    }
    bootMark('build');
    // Yield between major steps. Keep stage timings available to the test rig.
    const bootStep = async (p, label) => { if (ctx.setProgress) ctx.setProgress(p, label); await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); };
    await bootStep(0.12, 'Raising the walls');
    renderer.setClearColor(0x000000, 1);                   // alpha 1 = paper, rgb 0 = no hatch
    // The cut is not the renderer's any more. Every material of the house tests it itself (see "The cut, once more" in
    // drawable, and the depth pass), which lets the land, the trees and what stands in the gardens stay whole.
    renderer.clippingPlanes = [mirrorClip];


    // Late afternoon sun from the southwest, generated in code.
    const sk = window.LINTEL_CODESKY.make(THREE, renderer, {
      sunAzimuth: Math.atan2(0.37, -0.93), noEnv: !!LIGHT
    });
    scene.environment = sk.env;
    bootMark('sky');

    const leafTex = FX.canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#34402a'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4200; i++) {
        const x = Math.random() * w, y = Math.random() * h, sz = 3 + Math.random() * 7;
        g.fillStyle = ['#283222', '#46553a', '#5b6b47', '#2f3a26', '#6f7d55'][(Math.random() * 5) | 0];
        g.beginPath(); g.ellipse(x, y, sz, sz * 0.45, Math.random() * 3, 0, 6.28); g.fill();
      }
    }, { repeat: true });
    const [conc, trav, plaster, oak, gravel, linen, grass, wool, planks]
      = Array.from({length: 9}, FX.blankSurface);
    bootMark('tex');
    const plain = (o) => new THREE.MeshStandardMaterial(o);
    /*
       Glass, as two materials on one mesh. In between, a real pane laid a quarter of paper over everything seen
       through it (the garden went pale while it was scanned from the bath) and the view cleared with a jump at
       the switch. Now each pane is drawn twice, with no states: its paper part writes paper, its real part only
       adds a reflection over real pixels. Each fragment decides for itself.
    */
    const glassMat = (o) => {
      const mk = (paper) => Object.assign(drawable(plain({ color: 0x0b0f11, metalness: 0, roughness: 0.04, envMapIntensity: 1.6, transparent: true, depthWrite: false }),
        'glass', Object.assign({ glass: true, glassOpacity: 0.26, glassPaper: paper }, o)), { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendDst: THREE.OneMinusSrcAlphaFactor },
        paper ? { blendSrc: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }
          : { blendSrc: THREE.OneMinusDstAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
      const real = mk(false);
      real.userData.paperTwin = mk(true); real.userData.paneKey = o.room || null;
      return real;
    };
    const M = {
      // this scan averages a quarter of the stucco's brightness, so it is lifted in linear colour
      concrete: drawable(FX.pbr(conc, { size: 1.8, color: new THREE.Color().setRGB(1.5, 1.52, 1.52), normal: 1.3, env: 0.7, rotate: Math.PI / 2 }), 'concrete', { sat: 0.25, macro: 0.5 }),
      concreteIn: drawable(FX.pbr(conc, { size: 1.8, color: new THREE.Color().setRGB(2.3, 2.28, 2.2), normal: 1.2, env: 0.6, rotate: Math.PI / 2 }), 'concrete', { sat: 0.3, macro: 0.35 }),
      // the outside concrete with no tie holes and no dots in the drawing: for pieces too narrow to carry one (the piers beside a clerestory)
      concretePlain: drawable(FX.pbr(conc, { size: 1.8, color: new THREE.Color().setRGB(1.5, 1.52, 1.52), normal: 1.3, env: 0.7, rotate: Math.PI / 2 }), 'none', { sat: 0.25, macro: 0.5 }),
      plaster: drawable(FX.pbr(plaster, { size: 2.4, color: 0xfbf8f2, env: 0.62, normal: 0.8 }), 'none', { sat: 0.5, macro: 0.06 }),
      ceiling: drawable(FX.pbr(plaster, { size: 2.4, color: new THREE.Color().setRGB(1.85, 1.78, 1.68), env: 0.75, normal: 0.6 }), 'none', { sat: 0.5 }),
      trav: drawable(FX.pbr(trav, { size: 2.4, color: new THREE.Color().setRGB(0.95, 0.91, 0.84), env: 0.75, normal: 1.15, roughness: 0.72 }), 'stone', { sat: 0.68, macro: 0.28 }),
      // the patio's paving: the same stone in 80 cm squares, with its own drawing pattern to match
      travP: drawable(FX.pbr(trav, { size: 2.4, color: new THREE.Color().setRGB(0.95, 0.91, 0.84), env: 0.75, normal: 1.15, roughness: 0.72 }), 'stoneSq', { sat: 0.68, macro: 0.28 }),
      travBlock: drawable(FX.pbr(trav, { size: 1.8, color: new THREE.Color().setRGB(1.0, 0.95, 0.88), env: 0.65, normal: 0.6, roughness: 0.8 }), 'none', { sat: 0.55, macro: 0.08 }),
      oak: drawable(FX.pbr(oak, { size: 1.4, color: new THREE.Color().setRGB(1.06, 1.0, 0.84), env: 0.8, roughness: 0.74 }), 'none', { sat: 0.3 }),
      oakDoor: drawable(FX.pbr(oak, { size: 1.3, color: new THREE.Color().setRGB(1.25, 1.08, 0.9), env: 1.1, rotate: Math.PI / 2 }), 'timber', { room: 'entrance', sat: 0.55 }),
      glassSky: glassMat({ room: 'ext' }),
      conc: drawable(FX.pbr(conc, { size: 2.2, color: 0xc9cbcb, env: 0.5 }), 'none', { sat: 0.3 }),
      concFloor: drawable(FX.pbr(conc, { size: 2.2, color: new THREE.Color().setRGB(1.2, 1.2, 1.17), env: 0.5 }), 'none', { sat: 0.3 }),   // the garage floor: the dark scan, lifted
      fabric: drawable(FX.pbr(linen, { size: 0.8, color: new THREE.Color().setRGB(1.95, 1.78, 1.52), env: 0.3 }), 'none', { sat: 0 }),
      dark: drawable(plain({ color: 0x2b2724, roughness: 0.55, envMapIntensity: 0.6 }), 'none'),
      car: drawable(plain({ color: 0x1b1e21, metalness: 0.6, roughness: 0.3 }), 'none'),
      bronze: drawable(plain({ color: 0x3d3029, metalness: 0.85, roughness: 0.4, envMapIntensity: 1.0 }), 'none'),
      frame: drawable(plain({ color: 0x3d3029, metalness: 0.85, roughness: 0.4, envMapIntensity: 1.0 }), 'none'),          // window frames and mullions: bronze, as its own material so it can be a "thin member"   // darker and less red: lit by a lamp it went rust orange
      glass: glassMat({}),
      water: drawable(plain({ color: 0x0a1c1f, metalness: 0, roughness: 0.06, envMapIntensity: 0.9 }), 'water', { side: THREE.FrontSide }),
      fire: drawable(plain({ color: 0x000000, emissive: 0xff7a2e, emissiveIntensity: 0, roughness: 1 }), 'none'),
      roof: drawable(FX.pbr(plaster, { size: 2.4, color: new THREE.Color().setRGB(1.85, 1.78, 1.68), env: 0.75, normal: 0.6 }), 'none', { sat: 0.5, topExt: true }),
      larch: drawable(FX.pbr(planks, { size: 1.6, color: 0x8f8a86, env: 0.6, normal: 1.9 }), 'timber'),
      lawn: drawable(FX.pbr(grass, { size: 1.4, color: new THREE.Color().setRGB(0.5, 0.74, 0.4), env: 0.5 }), 'none', { farFlat: true, sat: 0.55, macro: 0.5, side: THREE.FrontSide }),
      glassMirror: drawable(plain({ color: 0xc4c8c8, metalness: 1, roughness: 0.08, envMapIntensity: 0.8 }), 'none'),
      rug: drawable(FX.pbr(linen, { size: 0.5, color: new THREE.Color().setRGB(0.98, 0.9, 0.78), env: 0.4, normal: 1.6 }), 'none', { sat: 0 }),
      leaf: drawable(new THREE.MeshStandardMaterial({ map: leafTex, roughness: 0.9, envMapIntensity: 0.5 }), 'none'),
      gravel: drawable(FX.pbr(gravel, { size: 2, color: new THREE.Color().setRGB(1.04, 0.98, 0.87), env: 0.6 }), 'none', { farFlat: true, sat: 0.5, macro: 0.3, side: THREE.FrontSide }),   // a tone under the path's stone, so from above the court is not one pale slab
      ground: drawable(FX.pbr(grass, { size: 2.4, color: 0xc7c2a8, env: 0.5 }), 'none', { farFlat: true, sat: 0.6, macro: 0.6, side: THREE.FrontSide }),
    };
    // The interior doors' leaves: the floor's oak scan, as a material of their own, so that in code they can be a door (an
    // upright veneer) and not the floor's boards turned on their side. (Same textures, same shader: nothing more to load.)
    M.oakLeaf = M.oak.clone(); M.oakLeaf.onBeforeCompile = M.oak.onBeforeCompile; M.oakLeaf.customProgramCacheKey = M.oak.customProgramCacheKey;
    M.oakLeaf.userData = Object.assign({}, M.oak.userData);
    M.gravel.polygonOffset = true; M.gravel.polygonOffsetFactor = -1; M.gravel.polygonOffsetUnits = -2;
    // Gravel keeps its grain in the shade. Lit only by the sky it went to a smooth grey slab, and the forecourt
    // read as two materials: flat grey west of the path, grainy and warm east of it. The scan's own light and
    // dark count once more, near the eye only: far off the scan is its own average and the factor is 1.
    const GRAIN = `#ifdef USE_MAP
      vec3 Wl = vec3(0.299, 0.587, 0.114); float fine = dot(texture2D(map, vMapUv).rgb, Wl), avg = dot(texture2D(map, vMapUv, 8.0).rgb, Wl);
      diffuseColor.rgb *= clamp(mix(1.0, fine / max(avg, 1e-3), 0.5), 0.6, 1.5);
      #endif`;
    surfaced(M.gravel, 'grain', GRAIN);
    // The forecourt's gravel: dark grey chippings, no colour of their own, so they are the same grey in the
    // house's shadow and in the sun.
    M.gravelCourt = surfaced(drawable(FX.pbr(gravel, { size: 2, color: new THREE.Color().setRGB(0.36, 0.37, 0.39), env: 0.45 }), 'none', { farFlat: true, sat: 0, macro: 0.3, side: THREE.FrontSide }), 'grain', GRAIN);
    M.gravelCourt.polygonOffset = true; M.gravelCourt.polygonOffsetFactor = -1; M.gravelCourt.polygonOffsetUnits = -2;
    // The path's stone: big slabs of a pale limestone, honed. No scan (the travertine's scan carries its own tile joints,
    // and a slab has none): clouds, a fine grain, a few fossil flecks and a faint vein, each slab a shade of its own.
    M.pathStone = surfaced(drawable(plain({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 0.6 }), 'none', { sat: 1, macro: 0 }), 'limestone', `
      vec2 p = vDrawW.xz; float slab = floor((vDrawW.z - ${WZ(26).toFixed(3)}) / 2.0);
      float cloud = vn(vec3(p * 0.55, slab * 3.1)), fine = vn(vec3(p * 38.0, 2.0)), fleck = smoothstep(0.74, 0.86, vn(vec3(p * 11.0, 9.0 + slab)));
      float vein = 1.0 - smoothstep(0.0, 0.035, abs(vn(vec3(p * vec2(0.9, 2.6) + cloud, slab)) - 0.5));
      vec3 stone = vec3(0.5, 0.455, 0.385) * (0.86 + 0.28 * cloud) * (0.9 + 0.2 * fine) * (0.95 + 0.1 * dh(vec2(slab, 4.0)));
      stone = mix(stone, stone * vec3(0.8, 0.77, 0.72), fleck * 0.55);
      stone = mix(stone, stone * vec3(1.1, 1.08, 1.04), vein * 0.5);
      diffuseColor.rgb = stone; roughnessFactor = 0.5 + 0.16 * fine;`);
    // The path's slabs (and the bands across the forecourt): a vein-cut travertine, honed. Its strata run down
    // the path in bands of honey and fawn that wander a little, with small elongated pores, a cloud, a fine
    // grain, each slab a shade of its own.
    M.pathSlab = surfaced(drawable(plain({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 0.65 }), 'none', { sat: 1, macro: 0 }), 'travertineVein', `
      vec3 p = vDrawW; vec2 q = p.xz; float slab = floor((p.z - ${WZ(26).toFixed(3)}) / 2.0);
      float wv = vn(vec3(q * vec2(0.5, 0.12), slab)) * 1.4 + vn(vec3(q * vec2(2.0, 0.5), slab + 9.0)) * 0.25;
      float strata = vn(vec3(q.x * 16.0 + wv * 4.0, p.y * 16.0, q.y * 0.45 + slab * 5.0));
      float fineS = vn(vec3(q.x * 42.0 + wv * 9.0, p.y * 42.0, q.y * 1.5 + slab));
      float cloud = vn(vec3(q * 0.9, slab * 3.1)), grain = vn(vec3(q * 60.0, 2.0)), grit = vn(vec3(q * 150.0, 4.0));
      float pore = smoothstep(0.84, 0.94, vn(vec3(q.x * 95.0 + wv * 14.0, p.y * 95.0, q.y * 24.0 + slab))) * smoothstep(0.4, 0.7, vn(vec3(q * 4.0, 8.0)));
      float vein = 1.0 - smoothstep(0.0, 0.06, abs(vn(vec3(q.x * 5.0 + wv * 2.5, p.y * 5.0, q.y * 0.35 + slab * 2.0)) - 0.5));
      vec3 stone = mix(vec3(0.6, 0.52, 0.41), vec3(0.44, 0.37, 0.28), smoothstep(0.25, 0.75, strata));
      stone = mix(stone, stone * vec3(1.08, 1.06, 1.03), smoothstep(0.6, 0.85, fineS) * 0.6);
      stone *= (0.9 + 0.16 * cloud) * (0.93 + 0.12 * grain) * (0.96 + 0.07 * grit) * (0.94 + 0.12 * dh(vec2(slab, 4.0)));
      stone *= (1.0 - 0.3 * pore) * (1.0 - 0.22 * vein);
      diffuseColor.rgb = stone; roughnessFactor = 0.5 + 0.14 * grain + 0.2 * pore;`);
    // The entrance's floor: one field of dark marble, polished, no joint in it, like a Nero Marquina. Veins are the
    // crests of noise that has been bent and then stretched along one direction, three sizes of them: a few that read,
    // more that are hairlines. (Two first tries: veins as the contour lines of plain noise read as a map, and a sine
    // bent by turbulence closed into glowing loops.)
    M.marbleDark = surfaced(drawable(plain({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 0.18 }), 'none', { sat: 1, macro: 0 }), 'marble', `
      vec2 p = vDrawW.xz;
      vec2 q = p + 0.7 * vec2(vn(vec3(p * 0.5, 1.0)), vn(vec3(p * 0.5, 2.0)));
      vec2 r = mat2(0.82, -0.57, 0.57, 0.82) * q;
      float n1 = 1.0 - abs(2.0 * vn(vec3(r * vec2(0.45, 1.9), 3.0)) - 1.0);
      float n2 = 1.0 - abs(2.0 * vn(vec3(r * vec2(1.1, 4.6) + 5.0, 4.0)) - 1.0);
      float n3 = 1.0 - abs(2.0 * vn(vec3(r * vec2(2.6, 10.0) + 9.0, 5.0)) - 1.0);
      float k1 = min(70.0, 1.0 / max(fwidth(n1) * 1.6, 1e-4)), k2 = min(110.0, 1.0 / max(fwidth(n2) * 1.6, 1e-4)), k3 = min(140.0, 1.0 / max(fwidth(n3) * 1.6, 1e-4));
      float vein = pow(n1, k1) * (k1 / 70.0) * (0.35 + 0.65 * vn(vec3(p * 0.6, 6.0))) + pow(n2, k2) * (k2 / 110.0) * 0.45 + pow(n3, k3) * (k3 / 140.0) * 0.25 + pow(n1, 12.0) * 0.05;
      vec3 base = vec3(0.034, 0.031, 0.029) * (0.8 + 0.4 * vn(vec3(p * 1.6, 9.0)));
      diffuseColor.rgb = mix(base, vec3(0.48, 0.47, 0.45), clamp(vein, 0.0, 1.0));
      roughnessFactor = 0.34 + 0.06 * vein;`);
    M.marbleKitchen = drawable(plain({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 0.42 }), 'none', { sat: 1, macro: 0 });
    // The kitchen island's quartz: a warm white with soft grey veins, polished. The same veins as the
    // entrance's marble, wider apart and fainter.
    M.quartz = surfaced(drawable(plain({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 0.55 }), 'none', { sat: 1, macro: 0 }), 'quartz', `
      vec2 p = vDrawW.xz + vec2(0.0, vDrawW.y * 0.8);
      vec2 q = p + 0.6 * vec2(vn(vec3(p * 0.4, 1.0)), vn(vec3(p * 0.4, 2.0)));
      vec2 r = mat2(0.94, -0.34, 0.34, 0.94) * q;
      float n1 = 1.0 - abs(2.0 * vn(vec3(r * vec2(0.35, 1.2), 3.0)) - 1.0);
      float n2 = 1.0 - abs(2.0 * vn(vec3(r * vec2(0.9, 3.2) + 5.0, 4.0)) - 1.0);
      float vein = pow(n1, 40.0) * (0.4 + 0.6 * vn(vec3(p * 0.5, 6.0))) + pow(n2, 90.0) * 0.35 + pow(n1, 8.0) * 0.06;
      vec3 base = vec3(0.8, 0.785, 0.76) * (0.97 + 0.06 * vn(vec3(p * 2.2, 9.0)));
      diffuseColor.rgb = mix(base, vec3(0.42, 0.42, 0.42), clamp(vein, 0.0, 1.0) * 0.75);
      roughnessFactor = 0.16;`);
    // Dark honed basalt: near black, a fine pale fleck, a soft sheen (the patio olive's ring)
    M.basalt = surfaced(drawable(plain({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 0.5 }), 'none', { sat: 1, macro: 0 }), 'basalt', `
      vec3 p = vDrawW;
      float fine = vn(p * 60.0), fleck = smoothstep(0.82, 0.92, vn(p * 34.0 + 3.0)), cloud = vn(p * 1.4);
      diffuseColor.rgb = vec3(0.045, 0.045, 0.048) * (0.8 + 0.4 * cloud) * (0.85 + 0.3 * fine) + fleck * vec3(0.06);
      roughnessFactor = 0.5 + 0.15 * fine;`);
    // A low cushion of groundcover: small leaves in clumps, darker in the hollows between them. Round the olive's foot it
    // gives way to a collar of dark soil with grit in it, its edge ragged, so the roots and stones sit in earth.
    M.moss = surfaced(drawable(plain({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 0.3 }), 'none', { sat: 1, macro: 0, room: 'patio' }), 'moss', `
      vec3 p = vDrawW;
      float clumps = vn(p * 4.0), tuft = vn(p * 14.0), leaf = vn(p * 42.0), sparkle = smoothstep(0.72, 0.95, vn(p * 95.0));
      vec3 col = mix(vec3(0.03, 0.05, 0.018), vec3(0.1, 0.15, 0.05), clumps) * (0.6 + 0.5 * tuft) * (0.75 + 0.5 * leaf) + sparkle * vec3(0.05, 0.07, 0.025);
      float dT = length(p.xz - vec2(${WX(30).toFixed(2)}, ${WZ(18).toFixed(2)}));
      float soil = 1.0 - smoothstep(0.62, 1.2, dT + (vn(p * 3.0) - 0.5) * 0.55 + (tuft - 0.5) * 0.25);
      vec3 earth = vec3(0.055, 0.04, 0.03) * (0.65 + 0.7 * vn(p * 70.0)) + smoothstep(0.78, 0.94, vn(p * 48.0)) * vec3(0.09, 0.08, 0.07);
      col = mix(col, earth, soil);
      diffuseColor.rgb = col; roughnessFactor = 0.85 + 0.1 * soil;`);
    // Solid walnut for the dining table and its chairs: a slab, not a scan of veneer tiles. Streaks run along x (the table's
    // length), growth rings cross the slab's width, fine pores ride the streaks.
    M.walnutSolid = surfaced(drawable(plain({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 0.55 }), 'none', { sat: 1, macro: 0 }), 'walnut', `
      vec3 p = vDrawW;
      float warp = vn(vec3(p.x * 0.35, p.y * 2.5, p.z * 2.5)) * 0.9 + vn(vec3(p.x * 1.2, p.y * 8.0, p.z * 8.0)) * 0.15;
      float rings = fract((p.z * 2.6 + p.y * 3.1) + warp * 1.6);
      float ring = smoothstep(0.0, 0.15, rings) * (1.0 - smoothstep(0.55, 1.0, rings));
      float pores = vn(vec3(p.x * 1.5, p.y * 160.0, p.z * 160.0));
      vec3 col = mix(vec3(0.13, 0.075, 0.045), vec3(0.27, 0.16, 0.09), ring) * (0.82 + 0.32 * pores);
      diffuseColor.rgb = col; roughnessFactor = 0.48 + 0.12 * pores;`);
    // Teak for the patio's loungers and lounge, oiled, a honey brown with a close straight grain along z (a lounger's length).
    M.teak = surfaced(drawable(plain({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 0.55 }), 'none', { sat: 1, macro: 0 }), 'teak', `
      vec3 p = vDrawW;
      float warp = vn(vec3(p.x * 3.0, p.y * 3.0, p.z * 0.4)) * 0.8;
      float streak = vn(vec3(p.x * 46.0 + warp * 3.0, p.y * 46.0 + warp * 3.0, p.z * 1.3));
      float pores = vn(vec3(p.x * 170.0, p.y * 170.0, p.z * 4.0));
      vec3 col = mix(vec3(0.24, 0.14, 0.075), vec3(0.4, 0.26, 0.14), streak) * (0.84 + 0.28 * pores);
      diffuseColor.rgb = col; roughnessFactor = 0.5 + 0.12 * pores;`);
    // The gallery's and the master suite's floor: one field of black marble, polished, fine white veins in a
    // network and a few that cross the whole floor. Darker and glossier than the entrance's marble, with
    // brighter veins.
    M.marbleNero = surfaced(drawable(plain({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 0.3 }), 'none', { sat: 1, macro: 0 }), 'nero', `
      vec3 wp = vDrawW;
      vec2 p = wp.xz + vec2(wp.y * 0.85, -wp.y * 0.65);
      vec2 w3 = vec2(vn(wp * 0.75 + 3.0), vn(wp * 0.75 + 11.0)) - 0.5;
      vec2 wFine = vec2(vn(wp * 2.4 + 7.0), vn(wp * 2.4 + 19.0)) - 0.5;
      vec2 q = p + 0.65 * w3 + 0.22 * wFine;
      vec2 r = mat2(0.57, -0.82, 0.82, 0.57) * q;
      float n1 = 1.0 - abs(2.0 * vn(vec3(r * vec2(0.32, 1.65) + wFine * 0.35, 23.0)) - 1.0);
      float n2 = 1.0 - abs(2.0 * vn(vec3(r * vec2(0.85, 3.8) + w3 * 0.8 + 5.0, 24.0)) - 1.0);
      float n3 = 1.0 - abs(2.0 * vn(vec3(r * vec2(2.1, 8.5) + wFine * 0.9 + 9.0, 25.0)) - 1.0);
      float vein = pow(n1, 110.0) * (0.30 + 0.70 * vn(wp * 0.8 + 26.0)) + pow(n2, 150.0) * 0.42 + pow(n3, 180.0) * 0.25 + pow(n1, 14.0) * 0.04;
      vec3 base = vec3(0.015, 0.015, 0.017) * (0.78 + 0.44 * vn(wp * 1.8 + 27.0));
      vec3 col = mix(base, vec3(0.48, 0.47, 0.45), clamp(vein, 0.0, 1.0));
      float inNiche = step(wp.x, ${WX(9.82).toFixed(2)}) * step(${WZ(2.94).toFixed(2)}, wp.z) * step(wp.z, ${WZ(4.16).toFixed(2)}) * step(0.86, wp.y) * step(wp.y, 1.74);
      float ledStrip = inNiche * pow(smoothstep(1.05, 1.70, wp.y), 1.8) * exp(-max(0.0, wp.x - ${WX(9.22).toFixed(2)}) * 3.2);
      col += ledStrip * (vec3(0.085, 0.058, 0.026) + 0.26 * clamp(vein, 0.0, 1.0) * vec3(0.92, 0.74, 0.42));
      diffuseColor.rgb = col;
      roughnessFactor = 0.22 + 0.06 * vein - 0.05 * ledStrip;`);
    // Solid walnut with its grain along z (world), for long pieces that run that way: the gallery's benches, the bedroom's
    // chest, the bath's vanity. The same wood as the dining table, turned.
    M.walnutZ = surfaced(drawable(plain({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 0.55 }), 'none', { sat: 1, macro: 0 }), 'walnutZ', `
      vec3 p = vDrawW;
      float warp = vn(vec3(p.z * 0.35, p.y * 2.5, p.x * 2.5)) * 0.9 + vn(vec3(p.z * 1.2, p.y * 8.0, p.x * 8.0)) * 0.15;
      float rings = fract((p.x * 2.6 + p.y * 3.1) + warp * 1.6);
      float ring = smoothstep(0.0, 0.15, rings) * (1.0 - smoothstep(0.55, 1.0, rings));
      float pores = vn(vec3(p.z * 1.5, p.y * 160.0, p.x * 160.0));
      vec3 col = mix(vec3(0.13, 0.075, 0.045), vec3(0.27, 0.16, 0.09), ring) * (0.82 + 0.32 * pores);
      diffuseColor.rgb = col; roughnessFactor = 0.48 + 0.12 * pores;`);
    // The bath's floor: large porcelain tiles, 1.2 by 0.6 m, a warm stone grey with a soft cloud and a fine
    // grain, each tile a shade of its own, a thin dark joint with the tiles' edges eased into it, a satin
    // finish.
    M.porcelain = surfaced(drawable(plain({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 0.5 }), 'none', { sat: 1, macro: 0 }), 'porcelain', `
      vec2 p = vDrawW.xz, sz = vec2(1.2, 0.6);
      vec2 t = (p - vec2(${WX(51).toFixed(2)}, ${WZ(35).toFixed(2)})) / sz, id = floor(t), f = fract(t) * sz;
      float g = min(min(f.x, sz.x - f.x), min(f.y, sz.y - f.y));
      float joint = 1.0 - smoothstep(0.0012, 0.0026, g), ease = 1.0 - smoothstep(0.0026, 0.009, g);
      float cloud = vn(vec3(p * 1.4, id.x + id.y * 7.0)), drift = vn(vec3(p * vec2(0.6, 3.0), 2.0)), fine = vn(vec3(p * 60.0, 3.0)), speck = smoothstep(0.8, 0.93, vn(vec3(p * 150.0, 5.0)));
      vec3 tile = vec3(0.46, 0.43, 0.395) * (0.92 + 0.1 * dh(id)) * (0.88 + 0.16 * cloud + 0.06 * drift) * (0.94 + 0.1 * fine) - speck * 0.035;
      diffuseColor.rgb = mix(tile * (1.0 - 0.18 * ease), vec3(0.17, 0.16, 0.15), joint);
      roughnessFactor = mix(0.4 + 0.12 * fine, 0.9, joint);`);
    // The gallery's walls: a warm grey limewash a few shades down from the white, so the paintings stand off it
    M.limewash = drawable(FX.pbr(plaster, { size: 2.4, color: new THREE.Color().setRGB(0.42, 0.395, 0.36), env: 0.5, normal: 1.0 }), 'none', { sat: 0.5, macro: 0.28 });
    // The entrance's front wall, round the opening to the living room: the same limewash in a warm taupe,
    // darker than the white, between the concrete either side and the dark floor
    M.limewashEntry = drawable(FX.pbr(plaster, { size: 2.4, color: new THREE.Color().setRGB(0.66, 0.64, 0.6), env: 0.5, normal: 1.0 }), 'none', { sat: 0.6, macro: 0.28 });
    // The charred larch behind the bed: vertical battens 9 cm apart with a shadow gap between them, each burnt
    // to a slightly different black, a long grain with a dull sheen on its ridges, and the cracks of shou sugi
    // ban running across it. The battens' edges catch the light through the normal.
    surfaced(M.larch, 'char', `
      vec3 p = vDrawW; float u = (p.x + p.z) / 0.09, b = floor(u), f = fract(u);
      float face = smoothstep(0.0, 0.04, f) * (1.0 - smoothstep(0.84, 0.87, f));
      float grain = vn(vec3(u * 7.0, p.y * 0.9, b)), fine = vn(vec3(u * 28.0, p.y * 3.5, b + 3.0));
      float rc = 1.0 - abs(2.0 * vn(vec3(u * 0.55 + b * 1.7, p.y * 15.0, b)) - 1.0);
      float split = 1.0 - abs(2.0 * vn(vec3(u * 3.2, p.y * 1.2, b + 5.0)) - 1.0);
      float crack = smoothstep(0.88, 0.975, rc) * smoothstep(0.3, 0.7, vn(vec3(u * 2.0, p.y * 3.0, b + 7.0))) + smoothstep(0.93, 0.99, split) * 0.6;
      vec3 col = vec3(0.034, 0.032, 0.03) * (0.8 + 0.4 * dh(vec2(b, 9.0))) * (0.72 + 0.4 * grain) * (0.85 + 0.3 * fine);
      col += vec3(0.013, 0.013, 0.015) * smoothstep(0.55, 0.9, grain);
      col *= (1.0 - 0.75 * clamp(crack, 0.0, 1.0)) * mix(0.15, 1.0, face);
      diffuseColor.rgb = col; roughnessFactor = mix(0.92, 0.55, smoothstep(0.4, 0.85, grain) * face);`);
    {
      const before = M.larch.onBeforeCompile, keyBefore = M.larch.customProgramCacheKey;
      M.larch.onBeforeCompile = (sh, r) => { before(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float f = fract((vDrawW.x + vDrawW.z) / 0.09);
          float sl = (1.0 - smoothstep(0.0, 0.04, f)) - smoothstep(0.81, 0.86, f) * (1.0 - step(0.87, f));
          vec3 tx = normalize((viewMatrix * vec4(0.7071, 0.0, 0.7071, 0.0)).xyz);
          normal = normalize(normal + tx * sl * 0.9); }`); };
      M.larch.customProgramCacheKey = () => keyBefore() + '-batten';
    }
    // (front: the wall the door is in, on plan line y = 26 from x = 9 to 21)
    if (FACADE) FACADE.materials({ M, FX, THREE, drawable, plain, sets: { conc, planks, trav, oak },   // before any wall is built
      front: { z: WZ(26), x0: WX(9) - 0.5, x1: WX(21) + 0.5, top: 4.845, door0: WX(entryPlan.west), door1: WX(entryPlan.east) } });
    if (HOUSE) HOUSE.materials({ M, FX, THREE, drawable, plain, WX, WZ, RU, ROOMS });

    const house = new THREE.Group();
    scene.add(house);
    const B = new FX.Batch();
    const colliders = [];
    const capRects = [];                                   // [x0, y0, x1, y1, z0, z1] in plan coordinates
    // a box from plan rect x0..x1, y0..y1 and height z0..z1
    const boxP = (mat, x0, y0, x1, y1, z0, z1, r, coll) => {
      B.add(mat, FX.bevelBox(x1 - x0, z1 - z0, y1 - y0, r == null ? 0.01 : r), FX.M(WX((x0 + x1) / 2), (z0 + z1) / 2, WZ((y0 + y1) / 2)));
      if (coll) colliders.push({ id: coll, box: new THREE.Box3(new V3(WX(x0), z0, WZ(y0)), new V3(WX(x1), z1, WZ(y1))) });
    };
    // the same, but for a box along a wall line: u along the line, w across it
    const boxL = (axis, c, u0, u1, w0, w1, z0, z1, mat, coll, bev) => {
      if (u1 - u0 < 0.005 || z1 - z0 < 0.005) return;
      // what the cut plane leaves of this piece: a solid lid in ink (see "the cut, capped" below).
      // Glass is a thin line, frames and mullions are too fine to draw at 1:200.
      if (mat !== M.frame || z1 - z0 > 1) {                      // frames: only the upright ones, as ticks along the glass
        const glassy = mat.userData.pane || mat === M.glass || mat === M.glassSky;
        const a0 = glassy ? -0.02 : w0, a1 = glassy ? 0.02 : w1, e = glassy ? 0 : 0.004;
        capRects.push(axis === 'h' ? [u0 - e, c + a0, u1 + e, c + a1, z0, z1] : [c + a0, u0 - e, c + a1, u1 + e, z0, z1]);
      }
      const r = bev == null ? 0.008 : bev;
      if (axis === 'h') boxP(mat, u0, c + w0, u1, c + w1, z0, z1, r, coll);
      else boxP(mat, c + w0, u0, c + w1, u1, z0, z1, r, coll);
    };

    /* walls, from the room rectangles --------------------------------------- */
    const lines = new Map();
    const mark = (axis, c, a, b, side, room) => {
      const k = axis + '|' + c;
      let L = lines.get(k);
      if (!L) lines.set(k, (L = { axis, c, cells: new Map() }));
      for (let i = a; i < b; i++) {
        let e = L.cells.get(i);
        if (!e) L.cells.set(i, (e = { p: null, n: null }));
        e[side] = room;
      }
    };
    ROOMS.filter((r) => !r.outdoor).forEach((r) => {
      const [x0, y0, x1, y1] = r.r;
      mark('h', y0, x0, x1, 'p', r); mark('h', y1, x0, x1, 'n', r);
      mark('v', x0, y0, y1, 'p', r); mark('v', x1, y0, y1, 'n', r);
    });
    const thick = (e) => (e.p && e.n ? 0.26 : 0.4);
    // thickness of the wall that crosses this line at point u (for filling corners)
    const crossing = (axis, u, c) => {
      const L = lines.get((axis === 'h' ? 'v' : 'h') + '|' + u);
      if (!L) return 0;
      let t = 0;
      [Math.floor(c) - 1, Math.floor(c)].forEach((i) => { const e = L.cells.get(i); if (e) t = Math.max(t, thick(e)); });
      return t;
    };
    // which side of a line a room is on, and which of its walls that is
    const wallMat = (room, axis, sign) => {
      if (!room) return M.concrete;
      const dir = axis === 'h' ? (sign > 0 ? 'N' : 'S') : (sign > 0 ? 'W' : 'E');
      const k = room.walls && room.walls[dir];
      return k ? M[k] : M.plaster;
    };
    // both skins stop at the lower roof, anything above that is dealt with as one piece
    const skinTop = (e) => (e.p && e.n ? Math.min(e.p.h, e.n.h) : (e.p || e.n).h) + ROOF;
    // out: for a high window, which face of the wall is outside (-1 or 1). Its glass then sits 2 mm inside that
    // face and the mullions reach it, so the whole reveal stands in front of the glass, a plain bronze lining.
    const glassRun = (axis, c, u0, u1, z0, z1, T, pane, into, panes, out) => {
      // The frame stops 4 mm short of the floor and of the ceiling.
      // (into: the frame runs that far into the wall below and the beam above instead, so no slit stays open between
      // them once the beam over a clerestory stands 6 mm clear of the ceiling.)
      const zb = into ? z0 - into : z0 + 0.004, zt = into ? z1 + into : z1 - 0.004;
      const sgn = out ? Math.sign(out) : 0, inFace = Math.abs(out || 0) > 1.5;
      const gi = into ? 0.025 : 0.05, go = sgn ? sgn * (T / 2 - 0.017) : 0;
      // (the mullions: through the wall's depth, or with the glass at one face, slim and only as deep as the glass's frame)
      const m0 = sgn ? go - 0.03 : -T * 0.3, m1 = sgn ? go + 0.03 : T * 0.3, mh = sgn ? 0.022 : 0.03;
      const f0 = into && inFace ? m0 : -T / 2 - 0.002, f1 = into && inFace ? m1 : T / 2 + 0.002;
      boxL(axis, c, u0, u1, go - 0.015, go + 0.015, z0 + gi, z1 - gi, pane || M.glass);
      // (with into, the sill member is a bronze cap over the whole wall, 2 mm proud of both faces and 3 cm down over its
      // top: the rounded top edge of the wall under a high window caught the light in a line too thin to draw, a row of
      // bright specks along every clerestory's sill)
      if (into) {
        boxL(axis, c, u0, u1, f0, f1, z0 - 0.03, z0 + 0.05, M.frame);
        if (inFace) boxL(axis, c, u0, u1, -T / 2 - 0.002, T / 2 + 0.002, z0 - 0.03, z0 + 0.004, M.frame);
      } else boxL(axis, c, u0, u1, -T * 0.3, T * 0.3, zb, z0 + 0.05, M.frame);
      // (with into, the head is a frame band up to the beam: when the glass sits on the room's inner face, the head stays
      // in the frame's own plane [m0, m1] so no wide soffit hangs behind the glass.)
      if (into) boxL(axis, c, u0, u1, f0, f1, z1 - 0.05, z1 + (inFace ? 0.145 : 0.006), M.frame);
      else boxL(axis, c, u0, u1, -T * 0.3, T * 0.3, z1 - 0.05, zt, M.frame);
      const n = panes || Math.max(1, Math.ceil((u1 - u0) / 2.2));
      for (let i = 0; i <= n; i++) {
        const u = u0 + ((u1 - u0) * i) / n;
        boxL(axis, c, Math.max(u0, u - mh), Math.min(u1, u + mh), m0, m1, zb, zt, M.frame);
      }
    };
    const doorLeaves = [];
    const paneCache = {};
    const paneFor = (e, axis, c, mid) => {
      if (e.p && e.n) return M.glass;
      const sg = e.p ? -1 : 1;
      const px = axis === 'h' ? mid : c + sg * 0.6, py = axis === 'h' ? c + sg * 0.6 : mid;
      const out = ROOMS.find((r) => r.outdoor && px > r.r[0] && px < r.r[2] && py > r.r[1] && py < r.r[3]);
      const inRm = e.p || e.n;
      const key = out ? out.id : (inRm && inRm.id === 'kitchen' && axis === 'h' && c === 0) ? 'kitchen' : 'ext';
      if (!paneCache[key]) {
        paneCache[key] = glassMat({ room: key });
        paneCache[key].userData.pane = true;
        panes[key] = paneCache[key];
      }
      return paneCache[key];
    };

    lines.forEach((L) => {
      const { axis, c } = L;
      const idx = [...L.cells.keys()].sort((a, b) => a - b);
      // runs of cells with the same rooms on both sides
      const runs = [];
      idx.forEach((i) => {
        const e = L.cells.get(i), last = runs[runs.length - 1];
        if (last && last.b === i && last.e.p === e.p && last.e.n === e.n) last.b = i + 1;
        else runs.push({ a: i, b: i + 1, e });
      });
      runs.forEach(({ a, b, e }) => {
        const T = thick(e);
        const top = skinTop(e);
        const ops = OPEN.filter((o) => o.axis === axis && o.c === c && o.b > a && o.a < b);
        // solid stretches between the openings
        const cuts = ops.map((o) => [Math.max(a, o.a), Math.min(b, o.b)]).sort((x, y) => x[0] - y[0]);
        // A.04 stops the bedroom divider at the shared bathroom.
        let u = axis === 'h' && c === 16 && a === 0 ? 4.55 : a;
        const solids = [];
        cuts.forEach(([o0, o1]) => { if (o0 > u) solids.push([u, o0]); u = Math.max(u, o1); });
        if (u < b) solids.push([u, b]);
        // (a taller room whose wall here has no high window runs its own side up in one piece, see CLERE 'plain')
        const tall = e.p && e.n && Math.abs(e.p.h - e.n.h) > 0.01 ? (e.p.h > e.n.h ? e.p : e.n) : null;
        const plainHigh = tall && tall.clerestory && CLERE[tall.id + '|' + axis + '|' + c] === 'plain';
        const topP = plainHigh && tall === e.p ? tall.h + ROOF : top, topN = plainHigh && tall === e.n ? tall.h + ROOF : top;
        const trimPlain = plainHigh && tall.id === 'entrance';
        const isBathSouth = axis === 'h' && c === 41;
        const wallBev = isBathSouth ? 0 : 0.008;
        solids.forEach(([u0, u1]) => {
          const open0 = cuts.some((k) => Math.abs(k[1] - u0) < 1e-6), open1 = cuts.some((k) => Math.abs(k[0] - u1) < 1e-6);
          const x0 = (open0 || (isBathSouth && u0 === 51)) ? 0 : Math.max(0, crossing(axis, u0, c) / 2 - 0.003);
          const x1 = (open1 || (isBathSouth && u1 === 51)) ? 0 : Math.max(0, crossing(axis, u1, c) / 2 - 0.003);
          // At the kitchen's west jamb the living room plaster finishes at
          // x = 11. Bury both halves of the core behind that continuous face.
          const returnDepth = axis === 'h' && c === 8 && u1 === 11 ? .016 : 0;
          const p0 = trimPlain ? Math.max(u0 - x0, a + 0.11) : u0 - x0;
          const p1 = trimPlain ? Math.min(u1 + x1, b - 0.11) : u1 + x1 - returnDepth;
          // The A5 walnut alcove stops inside the core. Keep one uninterrupted
          // face towards the foyer and the full lintel above the recess.
          const pocket = SerraGuestPlan.alcove;
          const inset = axis === 'v' && c === 9 && p0 < pocket.z && p1 > pocket.z;
          const split = inset ? pocket.back + .012 - c : 0;
          boxL(axis, c, p0, p1, split, T / 2, 0, topP, wallMat(e.p, axis, 1), 'wall', wallBev);
          // On the two 0.53 m piers flanking the bathroom doorway (55.1..55.63 and 57.37..57.9), cap the doorway jamb reveals in concrete so no white plaster edge shows from the garden
          if (inset) {
            const left = pocket.z - pocket.half, right = pocket.z + pocket.half;
            const fill = (a, b, lo, hi) => boxL(axis, c, a, b, -T / 2, split, lo, hi, wallMat(e.n, axis, -1), 'wall', 0);
            fill(p0, left, 0, topN);
            fill(right, p1, 0, topN);
            fill(left, right, 0, pocket.bottom);
            fill(left, right, pocket.top, topN);
          } else if (isBathSouth && Math.abs(p0 - 57.37) < 0.02) {
            boxL(axis, c, p0, p0 + 0.03, -T / 2, 0, 0, topN, M.concrete, 'wall', wallBev);
            boxL(axis, c, p0 + 0.03, p1, -T / 2, 0, 0, topN, wallMat(e.n, axis, -1), 'wall', wallBev);
          } else if (isBathSouth && Math.abs(p1 - 55.63) < 0.02) {
            boxL(axis, c, p0, p1 - 0.03, -T / 2, 0, 0, topN, wallMat(e.n, axis, -1), 'wall', wallBev);
            boxL(axis, c, p1 - 0.03, p1, -T / 2, 0, 0, topN, M.concrete, 'wall', wallBev);
          } else {
            boxL(axis, c, p0, p1, -T / 2, 0, 0, topN, wallMat(e.n, axis, -1), 'wall', wallBev);
          }
          if (trimPlain && u0 - x0 < p0) {
            boxL(axis, c, u0 - x0, p0, 0, T / 2, 0, 3.6 + ROOF, wallMat(e.p, axis, 1), 'wall');
            boxL(axis, c, u0 - x0, p0, -T / 2, 0, 0, 3.6 + ROOF, wallMat(e.n, axis, -1), 'wall');
          }
          if (trimPlain && u1 + x1 > p1) {
            boxL(axis, c, p1, u1 + x1, 0, T / 2, 0, 3.6 + ROOF, wallMat(e.p, axis, 1), 'wall');
            boxL(axis, c, p1, u1 + x1, -T / 2, 0, 0, 3.6 + ROOF, wallMat(e.n, axis, -1), 'wall');
          }
        });
        // above the lower roof: concrete, or a band of clerestory glass
        if (e.p && e.n && Math.abs(e.p.h - e.n.h) > 0.01) {
          const high = e.p.h > e.n.h ? e.p : e.n, hs = high === e.p ? 1 : -1, lo = top, hi = high.h + ROOF;
          const band = CLERE[high.id + '|' + axis + '|' + c];
          if (high.clerestory && band === 'low') {
            // stays at the lower roof height so it does not stand behind the adjacent room's clerestory glass
          } else if (high.clerestory && band === 'plain') {
            // a wall with no high window (see CLERE): concrete outside above the low roof. The room's own side was built in one
            // piece from the floor with the solid stretches above (topP, topN): as two boxes it showed a line at the joint.
            if (high.id === 'entrance') boxL(axis, c, a + 0.11, b - 0.11, hs > 0 ? -T / 2 : 0, hs > 0 ? 0 : T / 2, lo, hi, M.concrete);
          } else if (high.clerestory && band) {
            // a wall whose high windows are laid out by hand, across the runs it is made of: built once, with its first run
            if (a === band.span[0]) {
              // (a solid stretch under 20 cm, at a corner or an end, is a bronze post the wall's full width, like the frames)
              const solid = (s0, s1) => {
                if (s1 - s0 < 0.2) {
                  if (axis === 'v' && s1 === 17) return;
                  boxL(axis, c, s0, s1, -T / 2 - 0.002, T / 2 + 0.002, lo - 0.03, high.h + 0.006, M.frame);
                  return;
                }
                boxL(axis, c, s0, s1, hs > 0 ? 0 : -T / 2, hs > 0 ? T / 2 : 0, lo, high.h + 0.006, wallMat(high, axis, hs)); boxL(axis, c, s0, s1, hs > 0 ? -T / 2 : 0, hs > 0 ? 0 : T / 2, lo, high.h + 0.006, M.concrete);
              };
              let u = band.span[0];
              band.glass.forEach(([g0, g1]) => {
                if (g0 > u) solid(u, g0);
                glassRun(axis, c, g0, g1, lo, high.h, T, M.glassSky, 0.012, band.panes || 1, hs > 0 ? -1 : 1);
                u = g1;
              });
              const e1 = band.span[1];
              if (e1 > u) solid(u, e1);
              boxL(axis, c, band.span[0], band.span[1], -T / 2, T / 2, high.h + 0.006, hi, M.concrete);
            }
          } else if (high.clerestory) {
            const c0 = Math.max(0.13, crossing(axis, a, c) / 2), c1 = Math.max(0.13, crossing(axis, b, c) / 2);
            glassRun(axis, c, a + c0, b - c1, lo, high.h, T, M.glassSky, 0.012, high.id === 'living' ? Math.max(1, Math.round((b - a - 0.3) / 1.67)) : 0, hs > 0 ? 2 : -2);
            // The beam over the band starts above the glass sightline when the glass is on the room's inner face.
            boxL(axis, c, a, b, -T / 2, T / 2, high.h + (high.id === 'entrance' ? 0.14 : 0.006), hi, M.concrete);
          } else {
            // the taller room keeps its own wall, the other half is facade above the low roof
            boxL(axis, c, a, b, hs > 0 ? 0 : -T / 2, hs > 0 ? T / 2 : 0, lo, hi, wallMat(high, axis, hs));
            boxL(axis, c, a, b, hs > 0 ? -T / 2 : 0, hs > 0 ? 0 : T / 2, lo, hi, M.concrete);
          }
        }
        // the openings themselves
        ops.forEach((o) => {
          const u0 = Math.max(a, o.a), u1 = Math.min(b, o.b);
          const head = o.head || Math.min(e.p ? e.p.h : 99, e.n ? e.n.h : 99);
          // The piece over an opening starts 6 mm above its head. Over floor to ceiling glass the head is the ceiling
          // itself, and the underside of this piece lay in the ceiling's plane along a strip as wide as the wall:
          // the two fought, as a comb of dark dashes along the top of the glass (the gallery).
          // Over a doorway it is also 1.6 cm longer at each end. Every box of a wall has rounded edges, and
          // where this piece met the wall beside the opening in one plane, the two rounded edges drew a line
          // from the opening's corner up to the ceiling. Longer, its flat face covers both.
          const lap = (o.type === 'glass' || isBathSouth) ? 0 : 0.016;
          boxL(axis, c, u0 - lap, u1 + lap, 0, T / 2, head + 0.006, topP, wallMat(e.p, axis, 1), null, wallBev);
          boxL(axis, c, u0 - lap, u1 + lap, -T / 2, 0, head + 0.006, topN, isBathSouth && o.type === 'open' ? M.concrete : wallMat(e.n, axis, -1), null, wallBev);
          if (o.type === 'glass') {
            // The two S2 elevations carry their own clear oak lights and
            // garden reflection. Keep the same structural cut and head.
            if((c!==0||u1>8.01)&&!(axis==='v'&&c===25&&u1<=7.41))glassRun(axis,c,u0,u1,0,head,T,paneFor(e,axis,c,(u0+u1)/2),0,o.panes);
          }
          if (isBathSouth && o.type === 'open') {
            // Matching dark-bronze top head rail and side jamb frames so the bathroom doorway aligns with the left and right glass panels
            boxL(axis, c, u0, u1, -T * 0.3, T * 0.3, head - 0.05, head - 0.004, M.frame);
            boxL(axis, c, u0, u0 + 0.03, -T * 0.3, T * 0.3, 0.004, head - 0.004, M.frame);
            boxL(axis, c, u1 - 0.03, u1, -T * 0.3, T * 0.3, 0.004, head - 0.004, M.frame);
          }
          if (o.type === 'door') doorLeaves.push({ o, T, head: Math.min(head, 3.0) });

        });
      });
    });

    /* the cut, capped -----------------------------------------------------------
       A plan fills every cut wall with solid ink (poché). Until now that ink was whatever the camera
       happened to see inside a hollow, sliced wall: its far faces. Straight from above there is almost
       nothing to see in there, so some walls came out black, some as two thin lines, and they changed
       as the view tilted. Now every wall piece carries a flat lid that rides just under the cut plane.
       One mesh per height range, shown only while the cut passes through that range. Built at the end
       of build(), once the staging has added its own solid blocks (the fireplace). */
    const buildCaps = () => {
      const groups = new Map();
      capRects.forEach((r) => {
        const k = r[4].toFixed(2) + '|' + r[5].toFixed(2);
        if (!groups.has(k)) groups.set(k, { z0: r[4], z1: r[5], pos: [], idx: [] });
        const g = groups.get(k), n = g.pos.length / 3;
        g.pos.push(WX(r[0]), 0, WZ(r[1]), WX(r[2]), 0, WZ(r[1]), WX(r[2]), 0, WZ(r[3]), WX(r[0]), 0, WZ(r[3]));
        g.idx.push(n, n + 2, n + 1, n, n + 3, n + 2);
      });
      const capMat = new THREE.ShaderMaterial({
        uniforms: RU,
        // For the depth test only, a lid counts as LID_NEAR metres nearer than it is (its place on screen and the depth it
        // reports do not change). From a camera above the cut nothing under the cut can stand in front of a lid, so this
        // can only ever put the lid over what the cut should have removed and did not: the few samples of a wall's
        // face that lie above the cut in a pixel the cut passes through. The depth pass does the same (LID_NEAR there).
        vertexShader: `uniform float uCutY; varying vec3 vW;
          void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv;
            if (cameraPosition.y > uCutY + 0.3) { vec4 nearer = projectionMatrix * vec4(mv.xyz * (1.0 - ${LID_NEAR.toFixed(2)} / max(length(mv.xyz), 1.5)), 1.0); gl_Position.z = nearer.z / nearer.w * gl_Position.w; } }`,
        fragmentShader: ROOM_GLSL + `varying vec3 vW;
          void main() { float rev; vec4 org; roomOf(vW, vec3(0.0, 1.0, 0.0), rev, org); gl_FragColor = vec4(vec3(smoothstep(0.0, 0.7, gInk)), 1.0); }`,
        side: THREE.DoubleSide,
        // (The lid rides a millimetre above the cut. The clipping plane does not cut it: this material is not clipped, and
        // in the depth pass it counts as "never cut", like the land. It used to ride 4 mm under the cut, and what was left
        // of the wall above it, the inner faces of its two skins, showed as a pale dashed line down the middle of every wall.)
      });
      groups.forEach((g) => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(g.pos.length / 3).fill([0, 1, 0]).flat(), 3));
        geo.setAttribute('aDecor', new THREE.Float32BufferAttribute(new Float32Array(g.pos.length / 3).fill(0.35), 1));     // (0.35: a lid. Not cut, and not land)
        geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.pos.length), 3));
        geo.setIndex(g.idx);
        const m = new THREE.Mesh(geo, capMat);
        m.frustumCulled = false; m.visible = false;
        m.userData.cap = [g.z0, g.z1];
        house.add(m);
        capMeshes.push(m);
      });
    };

    // The A5 entry and the open C5 leaf have opposite handing. Both have
    // the same oak, 4 mm eased edge and a pair of bronze returns.
    function openGuestDoor(hinge, edge, z, head, name) {
      const hand = Math.sign(hinge - edge), pin = edge + hand * .093;
      boxP(M.oakLeaf, Math.min(hinge,edge), z-.024, Math.max(hinge,edge), z+.024, .014, head-.008, .004, name);
      boxP(M.frame, pin-.012, z-.082, pin+.012, z+.082, .99, 1.014, .004);
      const tip = pin + hand * .134, root = pin - hand * .014;
      for (const face of [z-.081,z+.081])
        boxP(M.frame, Math.min(tip,root), face-.012, Math.max(tip,root), face+.012, .99, 1.014, .003);
    }
    // interior doors, standing open at 90 degrees
    doorLeaves.forEach(({ o, T }) => {
      if (o.into === 'guest1') return; // The opening stays here, B4 supplies its oak leaf.
      if (o.into === 'guest2') {
        // The finished cedar jamb is 8.858 m from the west datum. Leave
        // 2 mm at the pivot and size the leaf to the lined opening.
        const {hinge,edge,z,head}=SerraGuestPlan.entryDoor;
        openGuestDoor(hinge,edge,z,head,'Guest 1 entry');
        return;
      }
      const room = RM[o.into], along = o.axis === 'h';
      const side = along ? (room.r[1] >= o.c ? 1 : -1) : (room.r[0] >= o.c ? 1 : -1);
      const hinge = o.hinge === 'a' ? o.a : o.b, w = o.b - o.a - 0.02;
      const h0 = T / 2, h1 = T / 2 + w;
      const u0 = o.hinge === 'a' ? hinge + 0.01 : hinge - 0.06, u1 = u0 + 0.05;
      if (along) boxP(M.oakLeaf, u0, side > 0 ? o.c + h0 : o.c - h1, u1, side > 0 ? o.c + h1 : o.c - h0, 0, 2.95, 0.01);
      else boxP(M.oakLeaf, side > 0 ? o.c + h0 : o.c - h1, u0, side > 0 ? o.c + h1 : o.c - h0, u1, 0, 2.95, 0.01);
    });

    // A.04, west wing. Same centre lines and open leaves as opening/draft.js.
    {
      const top=RM.guest2.h+ROOF, head=2.46;
      function partition(axis,c,a,b,base=0,t=.19) {
        boxL(axis,c,a,b,-t/2,t/2,base,top,M.plaster,'wall',.003);
      }
      for (const y of [14.5,17.5]) partition('h',y,.12,4.645);
      for (const [a,b] of [[14.595,14.77],[15.71,16.29],[17.23,17.405]]) partition('v',4.55,a,b);
      for (const [a,b,side] of [[14.77,15.71,-1],[16.29,17.23,1]]) {
        partition('v',4.55,a,b,head);
        if(side<0){
          // Use one solid with the same oak on all six faces. The stop,
          // privacy turn and two levers remain in the B4 hardware batch.
          const {x,z,depth,width,bottom,top}=bathLeaf;
          boxP(M.oakLeaf,x-depth/2,z-width/2,x+depth/2,z+width/2,bottom,top,.0025,'closed bath leaf');
          continue;
        }
        openGuestDoor(4.65, 5.49, a, head, 'bath leaf');
      }
      const wet=SerraBasinPlan.passage;
      partition('v',wet.x,14.595,wet.start,0,wet.thickness);
      partition('v',wet.x,wet.end,17.405,0,wet.thickness);
      partition('v',wet.x,wet.start,wet.end,wet.head,wet.thickness);
      // C5 supplies the matching floor, shower screen and fitted stonework.
    }

    // Front and back of the portal, leaves, patio and planting are shared
    // with the plan renderer. Bypass the house material splitting pass.
    entry=SerraEntry.create(renderer,false,SerraWalk.beds);
    SerraWalk.beds=null;
    scene.add(entry.root);
    foyer=SerraFoyer.create(RU,compact,entry);
    scene.add(foyer.root);
    salon=SerraLiving.create(RU,compact,foyer.root.children[0].material.uniforms.field.value);
    scene.add(salon.root);
    guests=SerraGuests.create(RU,compact,salon.root.children[0].material.uniforms,
      entry.root.getObjectByName('Black pine | trained boughs').geometry);
    scene.add(guests.root);
    sharedBath=SerraSharedBath.create(RU,compact,salon.root.children[0].material.uniforms);
    scene.add(sharedBath.root);
    cinema=SerraCinema.create(RU,compact,salon.root.children[0].material.uniforms);
    scene.add(cinema.root);
    kitchenSet=SerraKitchen.create(RU,compact,salon.root.children[0].material.uniforms);
    scene.add(kitchenSet.root);
    diningSet=SerraDining.create(RU,compact,salon.root.children[0].material.uniforms);
    scene.add(diningSet.root);
    vault=SerraVault.create(RU,compact,salon.root.children[0].material.uniforms);
    foyer.linkSalon(salon.root,kitchenSet.root,diningSet.root,RU.uEastWindow,vault.reflection);
    scene.add(vault.root);
    suite=SerraSuite.create(RU,compact,salon.root.children[0].material.uniforms);
    scene.add(suite.root);
    ridgeSet=SerraRidge.create(RU,compact,salon.root.children[0].material.uniforms,entry.surface.uniforms.dusk);
    scene.add(ridgeSet.root);
    springSet=SerraSpring.create(RU,compact,salon.root.children[0].material.uniforms,entry.surface.uniforms.dusk);
    scene.add(springSet.root);
    onsenSet=SerraOnsen.create(RU,compact,salon.root.children[0].material.uniforms);
    scene.add(onsenSet.root);
    dressingSet=SerraDressing.create(RU,compact,salon.root.children[0].material.uniforms,suite.root);
    scene.add(dressingSet.root);
    gallerySet=SerraGallery.create(RU,compact,salon.root.children[0].material.uniforms);
    scene.add(gallerySet.root);
    officeSet=SerraOffice.create(RU,compact,salon.root.children[0].material.uniforms);
    scene.add(officeSet.root);

    /* floors, roofs and the canopy ------------------------------------------- */
    const floorMat = (r) => ({ trav: M.trav, conc: M.concFloor, marble: M.marbleDark, marbleKitchen: M.marbleKitchen, nero: M.marbleNero, porcelain: M.porcelain }[r.floor] || M.oak);
    ROOMS.filter((r) => !r.outdoor).forEach((r) => {
      const [x0, y0, x1, y1] = r.r;
      // (Floor slabs have sharp edges, so two of them meet flush. With a 5 mm bevel on each, every doorway had a groove a
      // centimetre wide across it. Seen from above with the plan square to the screen, such a groove lines up with one row of
      // pixels at some camera position and with none a moment later: a line across an opening that flashed for one frame.)
      if (r.id !== 'living' && r.id !== 'kitchen' && r.id !== 'wine' && r.id !== 'bedroom') boxP(floorMat(r), x0, y0, x1, y1, -0.3, 0, 0);
      // the roof slab, split into cells around any roof lights
      const holes = r.skylights || [];
      const rx0 = x0, rx1 = x1;
      const ry1 = r.id === 'living' ? y1 - 0.05 : y1;
      const xs = [...new Set([rx0, rx1, ...holes.flatMap((q) => [q[0], q[2]])])].sort((a, b) => a - b);
      const ys = [...new Set([y0, ry1, ...holes.flatMap((q) => [q[1], q[3]])])].sort((a, b) => a - b);
      for (let j = 0; j < ys.length - 1; j++) {
        let run = null;
        for (let i = 0; i < xs.length - 1; i++) {
          const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
          const hole = holes.some((q) => cx > q[0] && cx < q[2] && cy > q[1] && cy < q[3]);
          if (!hole) { if (run) run[1] = xs[i + 1]; else run = [xs[i], xs[i + 1]]; }
          if ((hole || i === xs.length - 2) && run) { boxP(M.roof, run[0], ys[j], run[1], ys[j + 1], r.h, r.h + ROOF - 0.02, 0.005, 'roof'); run = null; }
        }
      }
      // Under a slab cut into cells, one ceiling: a single sheet 2 mm under it with the roof lights cut out,
      // run on under the head of the kitchen's opening.
      if (holes.length) {
        const pts = r.id === 'kitchen' ? [[x0, y0], [x1, y0], [x1, y1], [19, y1], [19, y1 + 0.13], [11, y1 + 0.13], [11, y1], [x0, y1]] : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
        const sh = new THREE.Shape(pts.map(([px, py]) => new THREE.Vector2(WX(px), WZ(py))));
        holes.forEach((q) => sh.holes.push(new THREE.Path([[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]].map(([px, py]) => new THREE.Vector2(WX(px), WZ(py))))));
        const cm = new THREE.Mesh(new THREE.ShapeGeometry(sh), M.roof);
        cm.rotation.x = Math.PI / 2; cm.position.y = r.h - 0.002;                 // (facing down: the shape's +z turned to -y)
        cm.receiveShadow = true; house.add(cm);
      }
    });
    // Set the structural faces back by the thickness of the lining.
    // Otherwise both vertical faces occupy the same depth at the step.
    const pit = [12, 10.5, 18, 15], lining = .024;
    const [xL,zN,xR,zS]=[pit[0]-lining,pit[1]-lining,pit[2]+lining,pit[3]+lining];
    for (const q of [[9,8,21,zN],[9,zS,21,17],[9,zN,xL,zS],[xR,zN,21,zS]])
      boxP(M.marbleDark,q[0],q[1],q[2],q[3],-.8,0,0);
    boxP(M.marbleDark, xL, zN, xR, zS, -0.8, -0.45, 0.005);


    /* outside: patio, pool, garden, forecourt ---------------------------------- */
    court=SerraCrossing.create(RU,compact,salon.root.children[0].material.uniforms,
      entry.root.getObjectByName('Black pine | trained boughs').geometry);
    scene.add(court.root);
    dry=SerraDry.create(RU,compact,salon.root.children[0].material.uniforms);
    scene.add(dry.root);
    motorCourt=MinamoCourt.create(entry,dry,salon.root.children[0].material.uniforms,compact);
    scene.add(motorCourt.root);
    boxP(M.travP, 41, 41, 61.55, 43.6, -0.3, 0, 0);                         // garden terrace paved in consistent travP tiles
    const flat = (mat, x0, y0, x1, y1, y, seg) => {
      const m = new THREE.Mesh(seg ? FX.plane(x1 - x0, y1 - y0, Math.min(90, Math.ceil((x1 - x0) / seg)), Math.min(90, Math.ceil((y1 - y0) / seg))) : FX.plane(x1 - x0, y1 - y0), mat);
      m.rotation.x = -Math.PI / 2; m.position.set(WX((x0 + x1) / 2), y, WZ((y0 + y1) / 2));
      m.receiveShadow = true; house.add(m); return m;
    };
    // The garden's lawn uses the continuous sitePieces meadow surface (M.land / GRASS) so there is zero rectangular seam at x = 41.
    // the site, with holes where the house steps down (the lounge, the pool)
    const sitePieces = [];
    {
      const holes = [[12, 10.5, 18, 15], [21.002, 8.002, 40.998, 31.998], [53, 37.6, 56.6, 39.4]];
      const xs = [SITE[0], SITE[2], ...holes.flatMap((q) => [q[0], q[2]])].sort((a, b) => a - b);
      const ys = [SITE[1], SITE[3], ...holes.flatMap((q) => [q[1], q[3]])].sort((a, b) => a - b);
      for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
        const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
        if (holes.some((q) => cx > q[0] && cx < q[2] && cy > q[1] && cy < q[3])) continue;
        const piece = flat(M.ground, xs[i], ys[j], xs[i + 1], ys[j + 1], -0.03, 2);
        piece.userData.ground = true; piece.userData.plan = [(xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2];
        sitePieces.push(piece);
      }
    }

    // The mossy verge continues underneath the first line of trees.
    const landMat = drawable(FX.pbr(grass, { size: 2.4, color: 0x8a9c7c, env: 0.5, vertexColors: true }), 'none', { farFlat: true, sat: 0.45, macro: 0.5, side: THREE.FrontSide });
    surfaced(landMat, 'meadow', `
      vec3 p = vDrawW; float dc = length(cameraPosition - p);
      float clump = vn(vec3(p.xz * 1.6, 1.0)), tuft = vn(vec3(p.xz * 5.5, 2.0)), drift = vn(vec3(p.xz * 0.35, 6.0)), dry = smoothstep(0.55, 0.85, vn(vec3(p.xz * 0.09, 5.0)));
      float blade = vn(vec3(p.x * 45.0, 3.0, p.z * 12.0)) * 0.5 + vn(vec3(p.x * 12.0, 4.0, p.z * 45.0)) * 0.5;
      vec3 c = diffuseColor.rgb * (0.78 + 0.3 * clump) * (0.88 + 0.22 * tuft) * (0.9 + 0.2 * drift) * mix(1.0, 0.76 + 0.48 * blade, 1.0 - smoothstep(10.0, 45.0, dc));
      diffuseColor.rgb = mix(c, c * vec3(.71, .89, .76), dry * 0.53);`);
    M.land = landMat;                                                  // (by name, so house-looks.js can give it its code)
    const tintAt = (x, z) => {
      const k = 0.8 + 0.3 * FX.noise3(x * 0.04, 1, z * 0.04);
      const green = FX.smooth((FX.noise3(x * 0.012, 5, z * 0.012) - 0.38) * 3) * (0.6 + 0.4 * FX.noise3(x * 0.07, 9, z * 0.07));
      return [k*(.94-.23*green),k*(1.0-.093*green),k*(.88-.11*green)];
    };
    const verge = terrain(206, 103, 31, 22, [SITE[0] + 3, SITE[1] + 3, SITE[2] - 3, SITE[3] - 3]);
    // Keep the near blade detail inside the property line.
    sitePieces.forEach((m) => {
      const px = WX(m.userData.plan[0]), pz = WZ(m.userData.plan[1]);
      FX.colorize(m.geometry, (x, y) => tintAt(x + px, -y + pz));
      m.material = landMat;
    });
    // the sky: a dome that writes alpha, so it can be paper until the patio
    skyMat = new THREE.ShaderMaterial({
      uniforms: { porch: {value:0},blue:entry.surface.uniforms.blue,map: { value: sk.bg }, paper: { value: 1 }, intensity: { value: 0.86 } },
      vertexShader: 'varying vec3 vDir; void main() { vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz); gl_Position = projectionMatrix * vec4(mat3(viewMatrix)*position, 1.0); gl_Position.z = gl_Position.w; }',
      fragmentShader: SerraSky+`uniform float porch; uniform vec3 blue; uniform sampler2D map; uniform float paper; uniform float intensity; varying vec3 vDir;
        void main() { vec3 d = normalize(vDir); vec2 uv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
          vec2 gx = dFdx(uv), gy = dFdy(uv); gx.x -= floor(gx.x + 0.5); gy.x -= floor(gy.x + 0.5);
          // The print pass reads red as hatching above 0.995 alpha. Keep
          // the sky clear of that range, including half-float rounding. A
          // tall lens can see the dome for several frames before the roof.
          vec3 c = mix(textureGrad(map, uv, gx, gy).rgb * intensity,entrySky(d,blue),porch);
          gl_FragColor = vec4(c * (1.0 - smoothstep(0.985, 0.993, paper)), paper); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    const skyM = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), skyMat);
    skyM.renderOrder = -10; skyM.frustumCulled = false; skyM.userData.noPrepass = true;
    // Nearest first. Three.js groups a frame by material, so a far room could be painted in full and then covered by
    // the wall in front of it. Ordered by the closest side of each piece, the wall goes first and hides the rest.
    ctx.renderer.setOpaqueSort(globalThis.SerraNearSort = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || nearest(a.object) - nearest(b.object) || a.id - b.id);
    scene.add(skyM);
    scene.fog = new THREE.Fog(0xd8d2c6, 140, 3600);

    const hills = MinamoHorizon.create(FX,skyMat,entry,compact);
    const meadow=MinamoHorizon.verge(verge,skyMat,entry,salon.root.children[0].material.uniforms.field);
    const blades=MinamoHorizon.grasses(terrH,WX,WZ,meadow.material,compact);
    scene.add(hills,meadow,blades);
    // Continue the filtered verge to the north and west walls as the
    // camera rises above the planting. The shared shader uses world metres.
    const lawn=new THREE.Shape();
    lawn.moveTo(-14,-14);lawn.lineTo(76,-14);lawn.lineTo(76,0);
    lawn.lineTo(0,0);lawn.lineTo(0,32);lawn.lineTo(-14,32);lawn.closePath();
    const edge=new THREE.ShapeGeometry(lawn);
    edge.rotateX(Math.PI/2).translate(-30,-.012,-24);
    edge.setIndex(Array.from(edge.index.array).reverse());
    edge.computeVertexNormals();
    motorCourt.verge=new THREE.Mesh(edge,meadow.material);
    motorCourt.verge.userData.noPrepass=true;
    motorCourt.verge.visible=false;
    motorCourt.north=blades.userData.north;
    // The same turf for the bedroom window that looks north, up to the edge of its own small garden.
    const turf=new THREE.PlaneGeometry(74,12.5).rotateX(-Math.PI/2).translate(-30+23,-.012,-24-7.75);
    const northLawn=new THREE.Mesh(turf,meadow.material);
    northLawn.name='Minamo | north lawn';northLawn.userData.noPrepass=true;
    scene.add(northLawn);motorCourt.north.push(northLawn);
    scene.add(motorCourt.verge);
    zones.ext.push(hills,meadow);
    const own = (meshes, zone) => meshes.forEach((m) => { m.castShadow = true; m.receiveShadow = true; m.userData.noPrepass = true; (zones[zone] = zones[zone] || []).push(m); });

    /* furniture, decor, art, lamps, planting: see staging.js */
    stage = await window.LINTEL_STAGE({ THREE, FX, M, B, WX, WZ, drawable, sets: { wool, linen, oak }, scene, own, colliders, ROOMS, LOW:ctx.LOW,
      cap: (x0, y0, x1, y1, z0, z1) => capRects.push([x0, y0, x1, y1, z0, z1]) });
    await bootStep(0.26, 'Furnishing the rooms');
    B.build(house);
    M.frame.userData.thin = 0.06;
    bootMark('stage');
    if (HOUSE) HOUSE.split({ scene, house, zones });                    // each room's part of every merged mesh gets that room's material
    house.traverse((o) => { if (o.isMesh) { o.castShadow = !o.material.transparent && o.material !== M.water && !o.userData.ground; o.receiveShadow = true; } });
    house.traverse((o) => { if (o.isMesh && o.material && (o.material.userData.pane || o.material === M.glass || o.material === M.glassSky)) glassMeshes.push(o); });
    // each pane's second mesh: the same geometry in the paper material, drawn first
    glassMeshes.slice().forEach((m) => {
      const t = new THREE.Mesh(m.geometry, m.material.userData.paperTwin);
      t.matrixAutoUpdate = false; t.matrix.copy(m.matrix); t.castShadow = false; t.receiveShadow = false; t.renderOrder = -0.5;
      house.add(t); glassMeshes.push(t);
      glassPairs.push({ real: m, paper: t, key: m.material.userData.paneKey });
    });
    house.traverse((o) => {
      const bm = o.isMesh && (o.userData.baseMat || o.material);
      if (bm === M.roof) roofMeshes.push(o);
      if (bm === M.bathSheer) {
        o.renderOrder = -0.2;
        o.userData.noPrepass = true;
      }
    });

    // The lamps. Every point light is paid for by every lit pixel of every frame, wherever the light stands:
    // with ten of them the garden lost a fifth of its frame rate to lamps three rooms away. So there are four
    // lights, and each frame they stand at the four lamps that matter most from where the camera is (lampPool).
    stage.lights.push({ l: { intensity: 0 }, zone: 'living', k: 3.2, fire: 'hearth', x: WX(10.4), y: 0.6, z: WZ(12.5), color: 0xff8a40, dist: 7, decay: 1.8, far: 30 });
    for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffffff, 0, 7, 1.7); scene.add(l); lampSlots.push({ l, spot: null }); }

    /* the plan drawing on the ground ---------------------------------------- */
    // Lettering read four times inside each pixel, each reading one mip sharper than the card would pick by itself.
    // One reading blends in the half-size copy of the drawing, which is coarser than the screen (24 pixels a metre
    // against the screen's 30 on the opening sheet) and makes small type soft. Four spread readings stay steady in motion.
    const TEX4_GLSL = `vec4 tex4(sampler2D t, vec2 uv) {
      vec2 dx = dFdx(uv), dy = dFdy(uv), a = 0.125 * dx + 0.375 * dy, b = 0.375 * dx - 0.125 * dy;
      return 0.25 * (texture2D(t, uv + a, -1.0) + texture2D(t, uv - a, -1.0) + texture2D(t, uv + b, -1.0) + texture2D(t, uv - b, -1.0));
    }`;
    const annTex = drawPlan();
    annMat = new THREE.ShaderMaterial({
      uniforms: Object.assign({ tAnn: { value: annTex }, uOrg: { value: new THREE.Vector2(WX(SX0), WZ(SY0)) }, uSize: { value: SIZE }, uOp: { value: 1 },
        uHead: { value: new THREE.Vector4(WX(46.2), WZ(-5.9), WX(62), WZ(-0.2)) }, uHeadK: { value: 0 },
        uCan: { value: new THREE.Vector4(WX(10.5), WZ(25.5), WX(19.5), WZ(30)) }, uCanK: { value: 0 } }, RU),      // (the entrance canopy's dashed outline)
      vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform sampler2D tAnn; uniform vec2 uOrg; uniform float uSize; uniform float uOp; uniform vec4 uHead; uniform float uHeadK; uniform vec4 uCan; uniform float uCanK; varying vec3 vW;
        ${ROOM_GLSL}
        ${TEX4_GLSL}
        void main() {
          float a = tex4(tAnn, (vW.xz - uOrg) / uSize).a;
          float rev; vec4 org; roomOf(vW, vec3(0.0, 1.0, 0.0), rev, org);
          float ring; float real = revealAt(vW, vec3(0.0, 1.0, 0.0), rev, org, ring);
          real *= 1.0 - step(dot(vW.xz, uRoll.xy), uRoll.z);                 // behind the roll of paper the drawing's notes are back
          a *= (1.0 - real) * uOp * smoothstep(0.35, 1.0, gInk);
          // the sheet's own heading (title and scale bar) steps back as the lens opens: it slid under the page's button
          a *= 1.0 - uHeadK * step(uHead.x, vW.x) * step(vW.x, uHead.z) * step(uHead.y, vW.z) * step(vW.z, uHead.w);
          // The dashed outline of the canopy lies on the ground in front of the door. On the way down to the door it
          // grew into a row of fat dashes along the bottom of the screen, right under the corner links.
          a *= 1.0 - uCanK * step(uCan.x, vW.x) * step(vW.x, uCan.z) * step(uCan.y, vW.z) * step(vW.z, uCan.w);
          if (a < 0.004) discard;
          gl_FragColor = vec4(1.0, 1.0, 1.0, a);
        }`,
      transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    });
    const ann = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), annMat);
    ann.rotation.x = -Math.PI / 2;
    ann.position.set(WX(SX0 + SIZE / 2), 0.03, WZ(SY0 + SIZE / 2));
    ann.userData.noPrepass = true; ann.renderOrder = 1;
    scene.add(ann);

    /* room names: each its own label, lying on the floor at 170 pixels a metre (the big
       drawing is 2 cm a pixel, fine from above, soft when you stand on it) ----------- */
    {
      const PXM = compact ? 108 : 170, aniso = renderer.capabilities.getMaxAnisotropy();
      const labelMat = (tex) => new THREE.ShaderMaterial({
        uniforms: Object.assign({ tLab: { value: tex }, uOp: annMat.uniforms.uOp }, RU),
        vertexShader: 'varying vec3 vW; varying vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `uniform sampler2D tLab; uniform float uOp; varying vec3 vW; varying vec2 vUv;
          ${ROOM_GLSL}
          ${TEX4_GLSL}
          void main() {
            float a = tex4(tLab, vUv).a;
            float rev; vec4 org; roomOf(vW, vec3(0.0, 1.0, 0.0), rev, org);
            float ring; float real = revealAt(vW, vec3(0.0, 1.0, 0.0), rev, org, ring);
            real *= 1.0 - step(dot(vW.xz, uRoll.xy), uRoll.z);
            a *= (1.0 - real) * uOp * smoothstep(0.35, 1.0, gInk);
            if (a < 0.004) discard;
            gl_FragColor = vec4(1.0, 1.0, 1.0, a);
          }`,
        transparent: true, depthWrite: false,
        blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      });
      const font = (g, sz, wt, ls) => { g.font = `${wt} ${Math.round(sz * PXM)}px Menlo,monospace`; g.letterSpacing = `${(ls * sz * PXM).toFixed(1)}px`; };
      ROOMS.filter((r) => !r.hidden).forEach((r) => {
        const [x0, y0, x1, y1] = r.r, w = x1 - x0, d = y1 - y0;
        const lines = [[r.name.toUpperCase(), r.small ? 0.56 : r.nameSize || 0.78, 500, 0.14]];
        if (!r.small && r.sub !== false) lines.push([r.sub || `${w * d} m²   ${w.toFixed(2)} × ${d.toFixed(2)}`, r.subSize || 0.54, 400, 0.04]);
        const c = FX.surface(), g = c.getContext('2d');
        let wm = 0;
        lines.forEach(([t, sz, wt, ls]) => { font(g, sz, wt, ls); wm = Math.max(wm, g.measureText(t).width / PXM); });
        wm += 0.6;
        const hm = lines.length > 1 ? 2.2 : 1.2, yName = 0.6;               // metres; the name sits 0.6 m from the top
        c.width = Math.min(4096, Math.ceil(wm * PXM)); c.height = Math.ceil(hm * PXM);
        const k = c.width / wm, g2 = c.getContext('2d');
        g2.fillStyle = '#000'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
        lines.forEach(([t, sz, wt, ls], i) => { font(g2, sz, wt, ls); g2.fillText(t, c.width / 2, (yName + i * 1.0) * k); });
        const tex = new THREE.CanvasTexture(c);
        tex.anisotropy = aniso;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(wm, hm), labelMat(tex));
        const rot = r.rot || 0, off = hm / 2 - yName, [lx, ly] = r.label;
        m.rotation.set(-Math.PI / 2, -rot, 0, 'YXZ');
        m.position.set(WX(lx - Math.sin(rot) * off), 0.034, WZ(ly + Math.cos(rot) * off));
        m.userData.noPrepass = true; m.renderOrder = 2;
        scene.add(m);
      });
    }

    /* light ---------------------------------------------------------------------- */
    const sun = new THREE.DirectionalLight(0xffe2bc, 6.2);
    // the sky's own sun sits at 19 degrees, too low to reach into the rooms. The key light
    // keeps its bearing (west south west) but stands at 32 degrees, so the clerestory light
    // lands on the entrance floor and climbs the east wall.
    const EL = 32 * Math.PI / 180, AZ = Math.atan2(0.37, -0.93);
    const sd = new V3(Math.cos(AZ) * Math.cos(EL), Math.sin(EL), Math.sin(AZ) * Math.cos(EL));
    sun.position.copy(sd).multiplyScalar(140).add(new V3(1, 0, 1));
    sun.target.position.set(1, 0, 1);
    scene.add(sun, sun.target);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(compact ? 2048 : 4096);
    const sc = sun.shadow.camera;
    sc.left = -44; sc.right = 44; sc.top = 40; sc.bottom = -40; sc.near = 40; sc.far = 300;
    sc.updateProjectionMatrix();
    sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
    sunLight = sun;
    // nothing in the house moves but the front door, so the shadow map is drawn again only when it has to be
    renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
    hemiLight = new THREE.HemisphereLight(0xefebe4, 0xd8c3a6, 0.5);
    scene.add(hemiLight);

    /* dimensions in the air: the plan's measuring tape, hung at its real height ------ */
    const inkBlend = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
      // ink over paper raises the hatch, ink over a real surface darkens it: one blend does both, by reading the paper mask
      blendSrc: THREE.DstAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
    const P3 = (x, y, h) => new V3(WX(x), h, WZ(y));
    const buildDims = (id, list) => {
      const op = { value: 0 };
      const segs = [], texts = [];
      list.forEach((d) => {
        const A = P3(...d.a), Bv = P3(...d.b), dir = Bv.clone().sub(A).normalize();
        const vert = Math.abs(dir.y) > 0.9;
        const perp = vert ? new V3(1, 0, 0) : new V3(-dir.z, 0, dir.x);
        segs.push([A, Bv]);
        [A, Bv].forEach((E) => {
          segs.push([E.clone().addScaledVector(perp, -0.22), E.clone().addScaledVector(perp, 0.22)]);
          const sl = dir.clone().add(perp).normalize().multiplyScalar(0.15);
          segs.push([E.clone().sub(sl), E.clone().add(sl)]);
        });
        texts.push({ s: d.t, at: A.clone().lerp(Bv, d.tp == null ? 0.5 : d.tp).addScaledVector(perp, d.side || 0.32).add(new V3(0, 0.12, 0)) });     // tp: how far along the line the figure sits
      });
      // lines: quads expanded in screen space, so they stay hairlines from any distance
      const n = segs.length, pa = new Float32Array(n * 12), pb = new Float32Array(n * 12), se = new Float32Array(n * 8), idx = [];
      segs.forEach(([A, Bv], i) => {
        for (let k = 0; k < 4; k++) {
          A.toArray(pa, i * 12 + k * 3); Bv.toArray(pb, i * 12 + k * 3);
          se[i * 8 + k * 2] = k % 2 ? 1 : -1; se[i * 8 + k * 2 + 1] = k < 2 ? 0 : 1;
        }
        const b = i * 4; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pa.slice(), 3));
      g.setAttribute('aA', new THREE.BufferAttribute(pa, 3)); g.setAttribute('aB', new THREE.BufferAttribute(pb, 3));
      g.setAttribute('aSE', new THREE.BufferAttribute(se, 2)); g.setIndex(idx);
      const lm = new THREE.ShaderMaterial(Object.assign({
        uniforms: { uOp: op, uWidth: { value: 1.05 }, uRes: RES },
        vertexShader: `attribute vec3 aA; attribute vec3 aB; attribute vec2 aSE; uniform float uWidth; uniform vec2 uRes;
          void main() {
            vec4 vA = viewMatrix * vec4(aA, 1.0), vB = viewMatrix * vec4(aB, 1.0);
            float nz = -0.12;
            if (vA.z > nz && vB.z > nz) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
            if (vA.z > nz) vA = mix(vA, vB, (vA.z - nz) / (vA.z - vB.z));
            if (vB.z > nz) vB = mix(vB, vA, (vB.z - nz) / (vB.z - vA.z));
            vec4 cA = projectionMatrix * vA, cB = projectionMatrix * vB;
            vec2 d = cB.xy / cB.w * uRes - cA.xy / cA.w * uRes;
            d = length(d) < 1e-4 ? vec2(1.0, 0.0) : normalize(d);
            vec4 c = aSE.y < 0.5 ? cA : cB;
            c.xy += vec2(-d.y, d.x) * aSE.x * uWidth / uRes * c.w;
            gl_Position = c;
          }`,
        fragmentShader: 'uniform float uOp; void main() { gl_FragColor = vec4(vec3(uOp), uOp); }',
      }, inkBlend));
      const lines = new THREE.Mesh(g, lm);
      lines.frustumCulled = false; lines.userData.noPrepass = true; lines.renderOrder = 3;
      scene.add(lines);
      // numbers: billboards that always face you, sized in metres
      texts.forEach((t) => {
        const tex = FX.canvasTex(384, 96, (c2, w, h) => {
          c2.fillStyle = '#000'; c2.font = '500 78px Menlo,monospace'; c2.textAlign = 'center'; c2.textBaseline = 'middle';
          c2.letterSpacing = '4px'; c2.fillText(t.s, w / 2, h / 2 + 2);
        });
        const tm = new THREE.ShaderMaterial(Object.assign({
          uniforms: { uOp: op, tText: { value: tex }, uCenter: { value: t.at }, uSize: { value: new THREE.Vector2(0.9, 0.225) } },
          vertexShader: `uniform vec3 uCenter; uniform vec2 uSize; varying vec2 vUv;
            void main() { vUv = uv; vec4 mv = viewMatrix * vec4(uCenter, 1.0); mv.xy += position.xy * uSize; gl_Position = projectionMatrix * mv; }`,
          fragmentShader: `uniform sampler2D tText; uniform float uOp; varying vec2 vUv;
            void main() { float a = texture2D(tText, vUv).a * uOp; if (a < 0.01) discard; gl_FragColor = vec4(vec3(a), a); }`,
        }, inkBlend));
        const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), tm);
        m.frustumCulled = false; m.userData.noPrepass = true; m.renderOrder = 3;
        scene.add(m);
      });
      dims[id] = op;
    };
    const HL = 2.7, HK = 2.4;
    buildDims('living', [
      { a: [9, 8.42, HL], b: [21, 8.42, HL], t: '12.00', side: 0.3 },
      // (placed for the view straight down at the living room's plan: each figure on bare floor, none on the sofa's lines)
      { a: [20.55, 8, HL], b: [20.55, 17, HL], t: '9.00', side: 0.5, tp: 0.63 },
      { a: [12, 10.0, HL], b: [18, 10.0, HL], t: '6.00', side: -0.3 },
      { a: [11.92, 10.5, HL], b: [11.92, 15, HL], t: '4.50', side: 0.47 },
      { a: [20.3, 16.2, 0], b: [20.3, 16.2, 4.5], t: '4.50', side: -0.5 },
    ]);
    buildDims('kitchen', [
      { a: [9, 0.7, HK], b: [25, 0.7, HK], t: '16.00' },
      { a: [11.5, 2.2, HK], b: [16.5, 2.2, HK], t: '5.00', side: -0.32 },
      { a: [17.2, 2.2, HK], b: [23.2, 2.2, HK], t: '6.00', side: -0.32 },
      { a: [24.4, 0, HK], b: [24.4, 8, HK], t: '8.00', side: -0.42 },
      { a: [9.5, 7.5, 0], b: [9.5, 7.5, 3.6], t: '3.60', side: 0.3 },
    ]);
    buildDims('patio', [
      { a: [21, 8.9, 3.0], b: [41, 8.9, 3.0], t: '20.00' },
      { a: [21.7, 8, 3.0], b: [21.7, 32, 3.0], t: '24.00', side: 0.42 },
      { a: [24.2, 25.2, 1.1], b: [37.8, 25.2, 1.1], t: '13.60', side: -0.32 },
      { a: [33.4, 18.0, 0], b: [33.4, 18.0, 7.0], t: '7.00', side: 0.3 },
    ]);
    buildDims('bedroom', [
      { a: [41, 40.5, 2.6], b: [51, 40.5, 2.6], t: '10.00', side: -0.3 },
      { a: [50.5, 32, 2.6], b: [50.5, 41, 2.6], t: '9.00', side: 0.5 },
      { a: [41.5, 32.5, 0], b: [41.5, 32.5, 3.6], t: '3.60', side: 0.3 },
    ]);
    buildDims('garden', [
      { a: [41, 49.2, 1.3], b: [62, 49.2, 1.3], t: '21.00', side: -0.3 },
    ]);
    buildDims('gallery', [
      { a: [42.5, 8, 2.75], b: [42.5, 32, 2.75], t: '24.00', side: 0.0 },
      { a: [41, 9.5, 2.75], b: [44, 9.5, 2.75], t: '3.00', side: 0.3 },
      { a: [43.6, 31.5, 0], b: [43.6, 31.5, 3.6], t: '3.60', side: -0.3 },
    ]);

    /* dust: only lit where the sun actually reaches (a shadow map lookup) ------------- */
    const dustScene = new THREE.Scene();
    const dustIn = (id, r, h, count) => {
      const [x0, y0, x1, y1] = r;
      const d = FX.dust({
        count: ctx.LOW ? Math.round(count * 0.45) : Math.round(count * 0.8), seed: 11 + count, size: 0.0052, base: 0, color: 0xffe0b8,
        sun: true, sunGain: 5, wind: [0.025, 0.004, -0.012],
        box: [[WX(x0), 0.05, WZ(y0)], [x1 - x0, h, y1 - y0]],
        spawn: (Rr) => [WX(x0) + Rr() * (x1 - x0), 0.05 + Rr() * h, WZ(y0) + Rr() * (y1 - y0), 0.4 + Rr() * 1.2],
      });
      d.material.uniforms.uFade.value = 0;
      dustScene.add(d);
      dustSets[id] = d;
    };
    dustIn('entrance', [11.2, 17.2, 18.8, 25.8], 4.6, 5000);
    dustIn('living', [9.2, 8.2, 20.8, 16.8], 4.3, 9000);
    dustIn('kitchen', [9.2, 0.2, 24.8, 7.8], 3.5, 8000);
    dustIn('patio', [21.5, 8.5, 40.5, 31.5], 6.5, 7000);
    dustIn('gallery', [41.2, 8.2, 43.8, 31.8], 3.5, 2500);
    dustIn('bedroom', [41.2, 32.2, 50.8, 40.8], 3.5, 6000);
    dustIn('bath', [51.2, 35.2, 58.8, 40.8], 3.5, 3000);
    ctx.post.dustScene = dustScene;
    ctx.post.shaftLight = sun;
    // Every indoor room with its windows, for the fall of daylight across it. Glass between two rooms and open
    // doorways pass on a third of the light. The shared bathroom has no window of its own.
    // (first the lit recess by the door of the first guest room: it has a lamp of its own, so no window counts there)
    const nook = SerraGuestPlan.alcove;
    ctx.post.daylight([{ box: [WX(nook.front - .002), WZ(nook.z - nook.half - .001), WX(nook.back + .02), WZ(nook.z + nook.half + .001)], top: nook.top, panes: [] },
      { box: [WX(0), WZ(14.6), WX(4.6), WZ(17.35)], top: 3.6, panes: [] },
      ...ROOMS.filter((r) => !r.outdoor && r.id !== 'garage').map((r) => {
        const [x0, y0, x1, y1] = r.r, panes = [];
        for (const o of OPEN) {
          const h = o.axis === 'h', on = h ? (o.c === y0 || o.c === y1) && o.b > x0 && o.a < x1 : (o.c === x0 || o.c === x1) && o.b > y0 && o.a < y1;
          if (!on) continue;
          const mid = (o.a + o.b) / 2, far = 0.6, sg = h ? (o.c === y0 ? -1 : 1) : (o.c === x0 ? -1 : 1);
          const px = h ? mid : o.c + sg * far, py = h ? o.c + sg * far : mid;
          const beyond = ROOMS.find((q) => !q.outdoor && px > q.r[0] && px < q.r[2] && py > q.r[1] && py < q.r[3]);
          const lo = Math.max(o.a, h ? x0 : y0), hi = Math.min(o.b, h ? x1 : y1), W0 = h ? WX : WZ, C0 = h ? WZ : WX;
          panes.push({ axis: o.axis, c: C0(o.c), a: W0(lo), b: W0(hi), z0: 0, z1: o.head || Math.min(r.h, 3.6), k: beyond ? 0.33 : o.type === 'glass' || o.type === 'open' ? 1 : 0.2 });
        }
        if (r.id === 'living') panes.push({ axis: 'h', c: WZ(8), a: WX(9.13), b: WX(20.85), z0: 3.95, z1: 4.5, k: 1 });
        return { box: [WX(x0), WZ(y0), WX(x1), WZ(y1)], top: r.h, panes };
      })], 0.62);
    // How polished each floor is: honed stone holds a clear picture of the room, oiled oak a soft one.
    const STONE = [1, .035, .14], OAK = [.52, .075, .042];
    const POLISH = { entrance: STONE, living: STONE, kitchen: STONE, wine: [.7, .06, .045], gallery: [1, .015, .14], bath: [.9, .05, .10], library: OAK,
      media: OAK, study: OAK, guest1: [.40, .080, .040], guest2: [.40, .080, .040], bedroom: [.24, .06, .036], dressing: OAK, garage: [.34, .05, .20] };
    // The slate under the tub comes first: honed, dark, and a fainter mirror than the pale tiles round it, so it stays charcoal.
    ctx.post.floors([{ box: [21.171, 15.195, 25.272, 16.827], strong: .07, rough: .028, base: .03 },
      { box: [WX(13.5), WZ(25.77), WX(18.4), WZ(26.4)], strong: 0, rough: 0, base: 0 },      // the sill of the front door is raw stone
      { box: [WX(0), WZ(14.6), WX(4.6), WZ(17.35)], strong: 1, rough: .05, base: .15 },
      { box: [WX(12.06), WZ(10.55), WX(17.98), WZ(14.945)], strong: 0, rough: 0, base: 0 },      // the sunken seats lie level with the floor and are cloth
      ...ROOMS.filter((r) => POLISH[r.id]).map((r) => ({ box: [WX(r.r[0]), WZ(r.r[1]), WX(r.r[2]), WZ(r.r[3])], strong: POLISH[r.id][0], rough: POLISH[r.id][1], base: POLISH[r.id][2] }))]);

    // reveal origins: each room from the door you walk in by
    const ent = RM.entrance;
    // where each room starts to fill and which way the fill runs: [x, y, direction x, direction y, length, sphere radius]
    const FROM = {
      entrance: [15, 25.8, 0, -1, 9, 14],
      guest2: [9, 19.6, -1, 0, 9, 11], garage: [9, 25.1, -1, 0, 9, 11],
      living: [15, 17, 0, -1, 9, 14], guest1: [8.07, 8, 0, 1, 8, 11],
      patio: [23.9, 8.2, 0.55, 0.835, 52, 47], yard: [23.9, 8.2, 0.55, 0.835, 52, 47], gallery: [42.5, 8.2, 0, 1, 24, 26], study: [33.5, 8, 0, -1, 8, 12], library: [39.5, 8, 0, -1, 8, 12],
      kitchen: [9.0, 4.0, 1, 0, 15.4, 18], wine: [25.0, 4.0, 1, 0, 3.4, 16], media: [8.07, 6.2, 0, -1, 6.2, 11],
      bedroom: [42.5, 32, 0, 1, 9, 15], garden: [56.5, 41, -0.7, 0.714, 14, 24],
      dressing: [51, 33.5, 1, 0, 8, 9], bath: [56, 35, 0, 1, 6, 9],
    };
    ROOMS.forEach((r) => {
      const f = FROM[r.id];
      RU.uRO.value[r.i].set(WX(f[0]), 0.5, WZ(f[1]), f[5]);
      RU.uRD.value[r.i].set(f[2], f[3], f[4], r.outdoor ? 4.6 : r.h);
      if(FILL===FILLS.survey){
        const [x,y,reach]=SerraSurvey.origins[r.id];
        RU.uRO.value[r.i].set(WX(x),.05,WZ(y),reach);
      }
    });
    // the world outside turns real from the front door outward
    RU.uXO.value.set(WX(15.25), 0.5, WZ(26.2), 260);

    buildCaps();
    buildPool(ctx, sd);
    /*
       The depth pass, taught about paper. Decor (cushions, bedding, vases) used to be kept out of the depth
       pass until its whole room was real, so that it was never outlined on a drawing. The price: while a room
       was half way through its fill, a duvet that had already arrived had no depth of its own, and the outline,
       the contact shadow and the blur of the mattress under it were drawn across it. Now decor is always in the
       depth pass, and the pass itself leaves out every piece that is still paper, by the same rule the colour
       pass uses.
    */
    {
      const pre = ctx.post.preMat;
      ctx.post.preMat = new THREE.ShaderMaterial({
        uniforms: Object.assign({ zBase: pre.uniforms.zBase,
          uCourt: { value: [[20.95, 7.95, 41.05, 32.05], [13.45, 25.95, 16.55, 42.05], [40.95, 40.95, 59.05, 43.65], [0, 0, 0, 0]].map((q) => new THREE.Vector4(WX(q[0]), WZ(q[1]), WX(q[2]), WZ(q[3]))) } }, RU),      // (patio, path to the door, garden terrace, reflecting pool)
        // Every varying here is "centroid": taken inside the triangle, never beside it. The depth picture is multisampled,
        // so a pixel is shaded when a triangle covers any of its four samples, and by default the values are then read at
        // the pixel's middle, which may lie off the triangle. For a face seen dead edge-on (a sliver a hundredth of a pixel
        // thick) that guess is wild. The 6 mm bevel under the beam over the living room's opening was such a sliver at
        // exactly one camera position: its height came out below the cut, it was not cut away, and for that one frame a
        // line ran across the opening. The cut itself is tested here on the world height (uCutY), not by the renderer.
        // Only what is tested is centroid (vW, vDecor, vCtr). What is written, the depth and the normal, is read at the
        // pixel's middle (vZ, vN, and vWd for the ground's plane). For a day all of it was centroid, and on this GPU
        // "inside the triangle" means at one of its samples, not at their middle: along every diagonal inside a wall's
        // face the depth came out up to a third of a pixel off. Seen from above a wall's side is a strip nine pixels
        // tall whose depth falls 15 cm a pixel, so that was 5 cm of error, enough for the plan's outline test: every
        // east to west wall carried a strip of dashes that shimmered while the walls rose (80 to 130 vh).
        vertexShader: `
          #include <common>
          attribute float aDecor; attribute vec3 color; uniform float uCutY;
          varying vec3 vN; varying float vZ; centroid varying vec3 vW; centroid varying float vDecor; centroid varying vec3 vCtr; varying vec3 vWd;
          void main() {
            #include <beginnormal_vertex>
            #include <defaultnormal_vertex>
            #include <begin_vertex>
            #include <project_vertex>
            if (abs(aDecor - 0.35) < 0.02 && cameraPosition.y > uCutY + 0.3) {     // (a lid wins the depth test against what is under the cut, see buildCaps)
              vec4 nearer = projectionMatrix * vec4(mvPosition.xyz * (1.0 - ${LID_NEAR.toFixed(2)} / max(length(mvPosition.xyz), 1.5)), 1.0);
              gl_Position.z = nearer.z / nearer.w * gl_Position.w;
            }
            vN = normalize(transformedNormal);
            vZ = -mvPosition.z;
            vDecor = aDecor; vCtr = color;
            vec4 wp = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
              wp = instanceMatrix * wp;
            #endif
            vW = (modelMatrix * wp).xyz; vWd = vW;
          }`,
        fragmentShader: `
          #define PICTURE_OF_DEPTH
          uniform float zBase; uniform float uCutY; uniform float uTele; uniform vec4 uCourt[4];
          varying vec3 vN; varying float vZ; centroid varying vec3 vW; centroid varying float vDecor; centroid varying vec3 vCtr; varying vec3 vWd;
          ${ROOM_GLSL}
          void main() {
            // The land is not cut. North of the house it rises past the cut's height, and the edge where the cut sliced
            // it was drawn as an ink line: the thin curved line across the top of the phone's hero, where the upright
            // sheet shows 80 metres of land beyond the house. (In colour, cut land and paper land look the same.)
            if (vDecor < 1.4 && abs(vDecor - 0.3) > 0.1 && vW.y > uCutY) discard;                 // (0.25 the land, 0.35 the walls' lids, 1.5 what stands outdoors)
            if (vDecor > 0.45) {
              bool whole = vCtr.z > 1.5;
              vec3 wn = normalize((vec4(normalize(vN), 0.0) * viewMatrix).xyz);
              vec3 wq = whole ? vec3(vCtr.x, vCtr.z - 2.0, vCtr.y) : vW;
              float rev; vec4 org; roomOf(wq, whole ? vec3(0.0) : wn, rev, org);
              float ring; float got = revealAt(uFill>3.5 ? vW : wq, whole ? vec3(0.0, 1.0, 0.0) : wn, rev, org, ring);
              float paper = max(whole ? 1.0 - step(0.5, got) : 1.0 - got, step(dot(vW.xz, uRoll.xy), uRoll.z));
              // a thin member has no outline while it is drawn as one stroke of ink (see thinK in drawable)
              if (vDecor < 0.9) { if (paper > 0.5 && (vDecor - 0.5) / max(length(fwidth(vWd)), 1e-5) < 4.0) discard; }
              else if (paper > 0.5) discard;
            }
            // The ground is several sheets lying a centimetre or three apart (site, meadow, gravel, lawn, paving bands), so
            // they do not fight. Where one ends over another that is a step, and at some distances a step of that size is
            // right at the limit of what gets an outline: a faint line that came and went along the edge of the site
            // while the plan opened. In the depth picture all ground within a hand of the site's level is one plane.
            // And while the view is a plan (uTele), all land everywhere is that plane, facing up: a hillside 15 m below
            // the house is at the limit of the depth picture's precision, and the edges of its facets came out as faint
            // scratches on the sheet (the phone's upright hero shows that slope, the desktop's does not).
            // (Only the land. The walls' lids were once caught by this too, they shared the land's number: while the walls
            // rose out of the plan their tops were pressed down onto the floor in the depth picture, and the outlines
            // of every wall shimmered between 80 and 120 vh. The lids have their own number now.)
            float z = vZ; vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
            bool land = abs(vDecor - 0.25) < 0.05, court = false;
            // (the path, court 1, shows 8 cm of side since the forecourt's gravel was lowered: all of it counts)
            if (vDecor < 0.1 && vWd.y < 0.004) for (int i = 0; i < 4; i++) { vec4 q = uCourt[i]; if (vWd.y > (i == 1 ? -0.12 : -0.035) && vWd.x > q.x && vWd.x < q.z && vWd.z > q.y && vWd.z < q.w) court = true; }
            if (land || court) {
              float k = court ? 1.0 : max(1.0 - smoothstep(0.1, 0.3, abs(vWd.y + 0.03)), uTele);
              z *= mix(1.0, cameraPosition.y / max(cameraPosition.y - vWd.y, 0.01), k);
              n = normalize(mix(n, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), k));
            }
            gl_FragColor = vec4(n * 0.5 + 0.5, 1.0 / (1.0 + max(z - zBase, 0.0))); }`,
        side: THREE.DoubleSide,
      });
    }
    // What the roll must take away and what it must turn back into ink: everything kept in `zones` (planting,
    // decor, water, leaves) was never on the drawing. Each geometry carries that as one number per vertex.
    {
      const off = new Set(), outdoors = new Set();
      Object.keys(zones).forEach((z) => zones[z].forEach((m) => { off.add(m); if (z === 'ext' || z === 'patio' || z === 'garden') outdoors.add(m); }));
      scene.traverse((o) => {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        if (!o.geometry || !o.isMesh || o.geometry.attributes.aDecor) return;                // (every mesh: the depth pass reads both attributes on all it draws)
        o.geometry.setAttribute('aDecor', new THREE.BufferAttribute(new Float32Array(o.geometry.attributes.position.count).fill(off.has(o) ? (outdoors.has(o) && !o.userData.cutWithHouse ? 1.5 : 1) : o.userData.ground ? 0.25 : o.material && o.material.userData && o.material.userData.thin ? 0.5 + o.material.userData.thin : 0), 1));
        // (1: not on the drawing. 1.5: the same, and outdoors, so never cut. 0.25: the land, never cut. 0.35: a wall's lid, not cut either. 0.5 plus a width in metres: a thin member)
        // (and a colour attribute, which carries "this piece belongs to a whole thing": zero means it does not)
        if (!o.geometry.attributes.color) o.geometry.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(o.geometry.attributes.position.count * 3), 3, true));
      });
    }
    bootMark('built');
    await bootStep(0.38, 'Compiling the materials');
    if (!HOUSE || !LIGHT) await warmShaders(ctx);
    bootMark('shaders');
    await bootStep(0.48, 'Lighting the rooms');
    if (LIGHT) await LIGHT.build(ctx, { sun, sky: sk, skyMat });
    if (HOUSE) await HOUSE.build(ctx, { sun, skyMat, zones, capMeshes, lampSlots, stage, M });
    bootMark('house');
    window.__lintel = { RU, RM, cutPlane, sunDir: sd, M, terrH, scene, drawable, surfaced };
    return {
      colliders, M,
      update() {},
      // Warm a frame, shadows included, while the independent plan is in view.
      // Without it the first time the landscape appears (the door opening) froze the page for two seconds:
      // shader variants, shadow depth programs and big instance buffers were all made on that frame.
      // Expose every material to the warm draw.
      // The sun's shafts and dust are switched off over the plan and
      // came on at 112 vh, two more shaders: they are on for this frame too.
      precompile() {
        renderer.shadowMap.needsUpdate = true;
        // Pieces that decide for themselves whether they show (moss, by distance) all take part once.
        const eyeOn = SerraPile.eye.on; SerraPile.eye.on = false;
        const culled = [], hidden = [];
        scene.traverse((o) => {
          if (o.isLight) return;                                         // (a light switched on would change every material's shader)
          if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; }
          if (!o.visible) { hidden.push(o); o.visible = true; }
        });
        if (poolMir) { poolMir.mesh.visible = false; renderer.setRenderTarget(poolMir.rt); renderer.render(scene, ctx.camera); renderer.setRenderTarget(null); poolMir.mesh.visible = true; }
        const P = ctx.P, was = [P.shafts, P.sunDust];
        P.shafts = Math.max(P.shafts || 0, 0.01); P.sunDust = Math.max(P.sunDust || 0, 0.01);
        ctx.post.render(scene, ctx.camera, P);
        // Past the door the picture is built differently: single samples, layered frame over frame. Those programs used
        // to be made on the first step inside, a stall of up to a second and a half. One small frame makes them here.
        const layered = P.hold;
        P.hold = 1; ctx.post.setSize(320, 200, 320, 200, true);
        ctx.post.render(scene, ctx.camera, P);
        P.hold = layered; ctx.post.w = 0;                               // (the next frame sets the real size)
        court.warm(renderer); foyer.warm(renderer);
        P.shafts = was[0]; P.sunDust = was[1];
        culled.forEach((o) => { o.frustumCulled = true; });
        hidden.forEach((o) => { o.visible = false; });
        if (poolMir) poolMir.mesh.visible = false;
        SerraPile.eye.on = eyeOn;
        renderer.shadowMap.needsUpdate = true;
      },
    };
  }

  // The vanity reflection is scoped to the wet room in onsen.js.
  /*
     Water here only reflected the sky map, so the trough was one pale grey, and from above the sun lay on it as
     a white blot. It gets a picture like the bath's mirror: a second camera under the surface looks up through
     it, the garden is drawn into a picture, and the water shows that picture shifted by two sets of small waves
     that drift, mixed with its own dark colour by how steeply you look into it (steeply: you see into the
     water; along it: you see the trees and the sky). The sun leaves a scatter of glints instead of a blot. Like
     the mirror it shows only where the garden is already real.
  */
  const POOL = SerraSpringPlan.basin;
  const PATIO_POOL = { x0: 24.2, x1: 37.8, y0: 12, y1: 30.4, h: -0.14 };
  let poolMir = null;                                              // (not 'pool': the build has a pool of its own, the patio's rectangle)
  function buildPool(ctx, sunDir) {
    const rt = new THREE.WebGLRenderTarget(ctx.LOW ? 640 : 2304, ctx.LOW ? 256 : 864, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, colorSpace: THREE.LinearSRGBColorSpace,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, samples: ctx.LOW ? 0 : 4 });
    rt.depthTexture=new THREE.DepthTexture(rt.width,rt.height);
    const mat={uniforms:{uVP:{value:new THREE.Matrix4()}}};
    const mesh=springSet.water;
    const meshP=court.water;
    poolMir = { rt, mat, mesh, meshP, cam: new THREE.PerspectiveCamera(), tick: 1, t: new V3(), up: new V3(), vp: new THREE.Matrix4(), crop: new THREE.Matrix4(), q: new THREE.Vector4() };
  }
  // The private pool drops out of view on the turn to the dry garden.
  // Its reflection is a full second scene. Only pay for it in the frustum.
  const privateWaterBox = new THREE.Box3(
    new V3(POOL.x0-30,POOL.h-.06,POOL.y0-24),new V3(POOL.x1-30,POOL.h+.06,POOL.y1-24));
  const waterFrustum = new THREE.Frustum(), waterVP = new THREE.Matrix4();
  function poolFrame(ctx, mode, time) {
    const m = poolMir;
    if (!m) return;
    const isPatio = mode === 'patio';
    const P = isPatio ? PATIO_POOL : POOL;
    const activeMesh = isPatio ? m.meshP : m.mesh;
    const otherMesh = isPatio ? m.mesh : m.meshP;
    otherMesh.visible = false;
    const c = ctx.camera;
    // A low inspection lens can be between the pool lip and deck.
    // Keep using the real bank all the way down to the waterline.
    const clearance=isPatio&&m.s>3400&&m.s<3630?.018:.15;
    const on = Boolean(mode) && c.position.y > P.h + clearance && c.position.y < 65 &&
      (isPatio||waterFrustum.setFromProjectionMatrix(waterVP.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)).intersectsBox(privateWaterBox));
    if (!on) { activeMesh.visible = false; m.mode=null; return; }
    // Both surfaces share the cropped reflection. A moving camera may
    // reuse the prior projection briefly. The final view always settles.
    {
      m.previous=m.previous||new THREE.Matrix4();
      m.test=m.test||new THREE.Matrix4();
      m.test.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
      m.eye=m.eye||new V3();
      m.rotation=m.rotation||new THREE.Quaternion();
      // A stationary eye still sees the moving crowns above the koi.
      // Refresh at 12 Hz while paused here. Keep the static spring cache.
      const movingBank=isPatio&&court.breeze&&
        ((m.s>=1820&&m.s<=2113)||(m.s>=3450&&m.s<=3590));
      if(m.mode===mode && m.lastS===m.s && m.test.equals(m.previous)&&
         (!movingBank||Math.abs(time-m.sampleTime)<1/12))return;
      // The surface samples the saved projection in world space. Reuse it
      // between small moves, without ever delaying the actual view or waves.
      if(m.mode===mode&&m.lastS!==m.s&&m.reuse<3&&Math.abs(m.lastS-m.s)<3.&&
          c.position.distanceToSquared(m.eye)<.0156&&Math.abs(c.quaternion.dot(m.rotation))>.99986&&
          Math.abs(m.fov-c.fov)<.48&&m.aspect===c.aspect&&m.pending!==m.s){
        m.pending=m.s;m.reuse++;activeMesh.visible=true;return;
      }
      m.sampleTime=time;
      m.eye.copy(c.position);m.rotation.copy(c.quaternion);m.fov=c.fov;m.aspect=c.aspect;
      m.pending=null;m.reuse=0;m.mode=mode;m.previous.copy(m.test);m.lastS=m.s;
    }
    const vc = m.cam, H = P.h;
    vc.position.copy(c.position); vc.position.y = 2 * H - vc.position.y;
    c.getWorldDirection(m.t); m.t.add(c.position); m.t.y = 2 * H - m.t.y;
    m.up.set(0, 1, 0).applyQuaternion(c.quaternion); m.up.y = -m.up.y;
    vc.up.copy(m.up); vc.lookAt(m.t); vc.updateMatrixWorld();
    vc.projectionMatrix.copy(c.projectionMatrix);
    {
      m.vp.copy(vc.matrixWorld).invert().premultiply(c.projectionMatrix);
      let x0 = 1, x1 = -1, y0 = 1, y1 = -1, ok = true;
      for (let i = 0; i < 4; i++) {
        m.q.set(WX(i & 1 ? P.x1 : P.x0), H, WZ(i & 2 ? P.y1 : P.y0), 1).applyMatrix4(m.vp);
        if (m.q.w < 0.05) { ok = false; break; }
        x0 = Math.min(x0, m.q.x / m.q.w); x1 = Math.max(x1, m.q.x / m.q.w); y0 = Math.min(y0, m.q.y / m.q.w); y1 = Math.max(y1, m.q.y / m.q.w);
      }
      x0 = Math.max(-1, x0 - 0.04); x1 = Math.min(1, x1 + 0.04); y0 = Math.max(-1, y0 - 0.04); y1 = Math.min(1, y1 + 0.04);
      if (ok && x1 - x0 > 0.02 && y1 - y0 > 0.02) {
        const hw = (x1 - x0) / 2, hh = (y1 - y0) / 2, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        m.crop.set(1 / hw, 0, 0, -cx / hw, 0, 1 / hh, 0, -cy / hh, 0, 0, 1, 0, 0, 0, 0, 1);
        vc.projectionMatrix.premultiply(m.crop);
      }
    }
    if(isPatio){
      // A rim of real reflected geometry beyond the lens keeps low water
      // from fading to a pale vertical band as its normal turns out of frame.
      const bleed=.107*SerraLens.ease(m.s,1800,1836)*(1-SerraLens.ease(m.s,2116,2165))+
        .118*SerraLens.ease(m.s,3410,3452)*(1-SerraLens.ease(m.s,3590,3630));
      if(bleed>0)vc.projectionMatrix.premultiply(m.crop.makeScale(1-bleed,1-bleed,1));
    }else vc.projectionMatrix.premultiply(m.crop.makeScale(.90,.90,1));       // the spring needs the same margin, or its last strip mirrors nothing
    vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
    vc.matrixWorldInverse.copy(vc.matrixWorld).invert();
    m.mat.uniforms.uVP.value.multiplyMatrices(vc.projectionMatrix, vc.matrixWorldInverse);
    mirrorClip.normal.set(0, 1, 0); mirrorClip.constant = -H;
    const r = ctx.renderer, was = r.getRenderTarget();
    activeMesh.visible = false;
    if (!m.skipG) {
      m.skipG = [ridgeSet.root,springSet.spray,officeSet.root,dressingSet.root,gallerySet.root,dry.root,court.root,cinema.root,kitchenSet.root,diningSet.root,vault.root,sharedBath.root,guests.root,salon.root,foyer.root,entry.root];
      m.skipP = [springSet.root,cinema.root,sharedBath.root,guests.root];
      Object.keys(zones).forEach((z) => zones[z].forEach((o) => {
        if ((z !== 'garden' && z !== 'ext' && z !== 'bath' && z !== 'bedroom') || o.userData.noReflect) m.skipG.push(o);
        if ((z === 'garden' || z === 'bath' || z === 'dressing') || o.userData.noReflect) m.skipP.push(o);
      }));
    }
    const skipList = isPatio ? m.skipP : m.skipG;
    const shown = skipList.filter((o) => o.visible);
    shown.forEach((o) => { o.visible = false; });
    const ca=r.getClearAlpha();
    springSet.clipping.value=1.;
    court.clipping.value=isPatio?1:0;
    try {
      r.setRenderTarget(m.rt); r.setClearAlpha(1); r.clear(); r.setClearAlpha(ca);
      r.render(ctx.scene,vc);
    } finally {
      springSet.clipping.value=court.clipping.value=0;
      shown.forEach(o=>{o.visible=true});
      r.setRenderTarget(was);r.setClearAlpha(ca);
      mirrorClip.normal.set(0,1,0);mirrorClip.constant=1e6;
      activeMesh.visible=true;
    }
  }

  // how far in front of the lens the nearest visible point of the scene can be, taking everything to lie under height Y
  const _q = new THREE.Quaternion(), _fw = new V3(), _ry = new V3();
  function nearestSeen(cam, Y) {
    if (cam.position.y <= Y + 0.5) return 1;
    const th = Math.tan((cam.fov * Math.PI) / 360), tw = th * cam.aspect;
    _fw.set(0, 0, -1).applyQuaternion(_q.copy(cam.quaternion));
    let near = Infinity;
    for (let i = 0; i < 5; i++) {
      _ry.set(i === 4 ? 0 : (i & 1 ? tw : -tw), i === 4 ? 0 : (i & 2 ? th : -th), -1).applyQuaternion(_q);     // a corner ray, one unit deep
      if (_ry.y < -1e-6) near = Math.min(near, (cam.position.y - Y) / -_ry.y);                                  // its depth where it meets the lid
    }
    return near === Infinity ? 1 : Math.max(1, near);
  }

  // Four lights for all the lamps of the house. A lamp's weight is its brightness now (its room's reveal, the hour,
  // a fire's flicker), fading out once the camera is too far for it to matter. A light stays with its lamp until
  // that weight is zero, so nothing pops: a lamp only loses its light to one more than twice as strong.
  function lampPool(cam) {
    if (!stage || !lampSlots.length) return;
    const L = stage.lights;
    L.forEach((o) => {
      const d = Math.hypot(cam.position.x - o.x, cam.position.y - o.y, cam.position.z - o.z), f0 = o.far || o.dist * 1.5 + 4;
      o.w = o.l.intensity * (1 - FX.smooth(FX.clamp01((d - f0) / 6)));
    });
    lampSlots.forEach((p) => { if (p.spot && p.spot.w <= 1e-4) { p.spot.slot = null; p.spot = null; } });
    L.filter((o) => o.w > 1e-4 && !o.slot).sort((a, b) => b.w - a.w).forEach((o) => {
      let p = lampSlots.find((q) => !q.spot);
      if (!p) { p = lampSlots.reduce((a, b) => (a.spot.w < b.spot.w ? a : b)); if (p.spot.w > o.w * 0.5) return; p.spot.slot = null; }
      p.spot = o; o.slot = p;
      p.l.position.set(o.x, o.y, o.z); p.l.color.setHex(o.color); p.l.distance = o.dist; p.l.decay = o.decay;
    });
    lampSlots.forEach((p) => { p.l.intensity = p.spot ? p.spot.w : 0; });
  }

  /* ---------- per-frame choreography --------------------------------------------- */
  const _k = {};
  let outdoorK = 0, dofNow = 0.05;
  // haze density, exposure, haze strength, by where the camera stands
  const AIR = { room: [0.24, 1.03, 0.6], living: [0.26, 1.03, 0.62], kitchen: [0.16, 0.9, 0.4], gallery: [0.05, 0.9, 0.5],
    bedroom: [0.18, 1.0, 0.6], dressing: [0.2, 1.04, 0.6], bath: [0.14, 0.95, 0.55], out: [0.008, 0.74, 0.22] };
  const air = { haze: 0.3, exp: 1.16, amp: 0.85 };
  function frame(ctx, st) {
    const s = st.sD, at = ctx.at, span = ctx.span, P = ctx.P;
    const ease = FX.easeInOut;
    const idx = st.m.idx;

    // The opening sheet becomes the walk just once. Keep the roof
    // closed while crossing the foyer and looking along the windows.
    const OFF = 1e5;
    let cut = OFF;
    if (s < at('hall')) {
      // the walls rise to just under the ceilings and stay there, so no roof ever shows from above.
      // Below 3.55 m nothing can see a roof top, so the walls finish growing as the camera lands,
      // and the entrance closes over you once you are through the door.
      const rise = FX.smooth(span(idx, 0.18, 0.9));
      const camY = ctx.camera.position.y;
      const land = camY < 3.55 ? FX.smooth((3.55 - camY) / 1.0) : 0;
      const inside = FX.smooth(span(s, at('door', 'h1') + 45, at('hall') - 5));
      cut = inside >= 1 ? OFF : inside > 0 ? FX.lerp(5.25, 5.3, inside) : FX.lerp(1.2, 3.52, rise) + 1.73 * land;
    }
    // The host takes the exterior into the opening model. Keep the
    // legacy room cuts off during the ascent.
    const backRaw = 0, rollK = 0;
    const fwdRoom = 1, fwdExt = 1;
    cutPlane.constant = cut;
    RU.uCutY.value = cut;
    RU.uCutOn.value = cut >= OFF ? 0 : 1;
    capMeshes.forEach((m) => {
      const c = m.userData.cap;
      m.visible = cut < OFF && cut > c[0] + 0.01 && cut < c[1] - 0.005;
      if (m.visible) m.position.y = cut + 0.001;
    });
    // Depth is kept as 1 / (1 + distance past zBase) in a half float, which is good to about a thousandth of that
    // distance. The base used to sit 70 m in front of the target, so on the plan a depth was only good to 7 cm:
    // a slab 1 cm proud of the gravel, a rug, a bevel fell on one side of a rounding step or the other from frame
    // to frame, and their outlines blinked on and off while the plan opened. Now the base sits a metre in front of
    // the nearest thing the lens can see (its corners against a lid at 6.2 m, above every roof): good to a centimetre.
    P.zBase = nearestSeen(ctx.camera, 6.2) - 1;
    // All drafting labels stay on the separate opening sheet.
    if (annMat) annMat.uniforms.uOp.value = 0;
    if (annMat) annMat.uniforms.uCanK.value = 1 - FX.smooth(FX.range(ctx.camera.position.y, 7, 22));
    if (annMat) annMat.uniforms.uHeadK.value = FX.smooth(FX.range(Math.exp(ctx.cam.lf), 3.05, 4.0));     // (the lens is at 3 degrees on the sheet, first and last)
    const tele = 1 - FX.smooth(FX.range(ctx.camera.fov, 6, 30));        // 1 while the lens is a plan
    RU.uTele.value = tele;

    // The latch holds for a portrait. Ease the two leaves away from
    // the lens before the eye passes the sill. Reversible, even on a seek.
    const open = SerraLens.ease(s,282,321)*(1-SerraLens.ease(s,at('forecourt')+1,at('forecourt')+32));
    entry.setOpen(open);
    entry.surface.setBreeze(st.wind);
    SerraSway.clock.value = Number.isFinite(window.__P?.waterTime) ? window.__P.waterTime : (window.__P?.time || st.t);
    // Resolve every room from the same scroll coordinate. A deep link and
    // a backwards seek must yield the same surface at a doorway.
    const V=RU.uRV.value;
    for(const room of ROOMS)V[room.i]=SerraSurvey.progress(room.id,s);
    RU.uLanding.value=SerraSurvey.progress('landing',s);
    const dining=RU.uDining.value=SerraSurvey.progress('dining',s);
    const inside=V[RM.entrance.i], living=V[RM.living.i], kitchen=V[RM.kitchen.i],
      patio=V[RM.patio.i], gallery=V[RM.gallery.i], bedroom=V[RM.bedroom.i],
      dressing=V[RM.dressing.i], bath=V[RM.bath.i], garden=V[RM.garden.i],wine=V[RM.wine.i];
    foyer.update(s,inside,cut,ctx.camera);
    salon.update(s,living,kitchen,st.t);
    // In the north suite the corridor return and the bath partition
    // screen the rest of the house. Leave the landing visible on exit.
    // The garden returns at the right edge of a 21:9 lens before the
    // eye crosses the door. Restore its geometry while still in the room.
    const inCinema=!window.__cam&&s>1468&&s<1559;
    // During the turn at the dining table, the north curtains and solid
    // returns screen the gardens. Keep both wings and the salon in view.
    const inDining=!window.__cam&&s>1612&&s<1782;
    const inTwins=!window.__cam&&s>1209&&s<1377;
    guests.update(s,V[RM.guest2.i],V[RM.guest1.i],inTwins);
    sharedBath.update(s,SerraSurvey.progress('sharedBath',s));
    cinema.update(s,V[RM.media.i],window.__cam&&s<3300);
    // The kitchen is visible through the bedroom doorway on the return.
    // Restore it with the jambs while the lens still faces the far wall.
    const gardenTurn=inTwins&&s>1221&&s<1272;
    kitchenSet.update(s,kitchen,inCinema||gardenTurn);
    diningSet.update(s,dining,inCinema||gardenTurn);
    vault.update(s,wine,dining,inCinema||gardenTurn);
    suite.update(s,bedroom);
    ridgeSet.update(s,V[RM.study.i],patio);
    springSet.update(s,garden,Number.isFinite(window.__P?.waterTime)?window.__P.waterTime:st.t);
    onsenSet.update(s,bath,Number.isFinite(window.__P?.waterTime)?window.__P.waterTime:st.t);
    dressingSet.update(s,dressing);
    gallerySet.update(s,gallery);
    officeSet.update(s,V[RM.library.i]);
    const outside = fwdExt;
    RU.uXV.value = outside;
    if(skyMat)skyMat.uniforms.paper.value=ease(span(backRaw,.3,.75));
    // on the way back up the roofs stop drawing, but still cast their shade: a pool of light in every room
    const roofsOff = s > at('front', 'h1') + 5 && cut <= 3.525;
    // (And they no longer cast their shade either. With it every room was a dark box with one pool of light, and
    // the last look at the built house was the murkiest frame of the walk.)
    roofMeshes.forEach((m) => { m.material.colorWrite = !roofsOff; m.material.depthWrite = !roofsOff; m.userData.noPrepass = roofsOff;
      if (m.castShadow === roofsOff) { m.castShadow = !roofsOff; ctx.renderer.shadowMap.needsUpdate = true; } });
    if (ctx.scene.fog) { ctx.scene.fog.near = Math.max(140, st.dist - 60); ctx.scene.fog.far = ctx.scene.fog.near + 3500; }

    // The closed entry screens the hills during the initial push.
    const siteVisible=window.__cam||s>at('hall','h1')-9;
    entry.cull(ctx.camera,!window.__cam);
    SerraPile.eye.at.copy(ctx.camera.position);SerraPile.eye.on=true;nearest.beat++;
    motorCourt.roof.visible=s>SerraRoute.RETURN.start && ctx.camera.position.y>3.94;
    const lookNorth=s>2250&&s<2440;
    motorCourt.verge.visible=s>SerraRoute.RETURN.start && ctx.camera.position.y>4.1;
    for(const m of motorCourt.north)m.visible=lookNorth;
    motorCourt.root.visible=!!window.__cam||s>3330||s>1780&&s<2690;
    // At this point the foyer is behind the camera, the facade and
    // planting are outside both openings, even in the widest framing.
    entry.root.visible=!!window.__cam||s<805||s>1126;
    // Doorways cannot see through the primary suite to the west wing.
    // Suppress the hidden furniture in both the mirror and colour passes.
    const behindSuite=!window.__cam&&s>3205&&s<3380;
    salon.root.visible=guests.root.visible=!behindSuite;
    if(behindSuite||inDining||inTwins||inCinema)foyer.root.visible=false;
    // The landing and the view through the opposite bedroom door
    // remain visible in the corner of a wide frame.
    if(inCinema)entry.root.visible=false;
    if(inTwins||inDining)entry.root.visible=false;
    // After turning away from the bath, the kitchen can be seen through
    // the open landing door even while the eye is still beside the glass.
    // Both jambs are in the salon batch. Let the eye clear the frame
    // on widescreen before suppressing the rest of that batch.
    if(gardenTurn)salon.root.visible=false;
    // The sliver of pool behind the pergola comes into view before
    // the turn, even though the lounge still hides the rooms beside it.
    court.root.visible=!inDining&&!inTwins&&!inCinema&&(!!window.__cam||s<=3210||s>=3340);
    const rv = { patio, ext: siteVisible?outside:0, garden, living, entrance: inside, kitchen, gallery, bedroom, dressing, bath };
    let key = 0, bit = 1;
    for (const z in rv) { if (rv[z] > 0) key += bit; bit *= 2; }
    if (key !== zoneKey) { zoneKey = key; Object.keys(zones).forEach((z) => zones[z].forEach((m) => { m.visible = rv[z] > 0; })); ctx.renderer.shadowMap.needsUpdate = true; }
    const liveT = P.time || st.t;
    const flick = 0.75 + 0.25 * Math.sin(liveT * 7.1) * Math.sin(liveT * 3.3 + 1.2);
    if (stage) stage.lights.forEach((o) => { o.l.intensity = o.k * (rv[o.zone] || 0) * (o.fire === 'hearth' ? flick : o.fire ? 0.8 + 0.4 * flick : 1); });
    if (stage && stage.flame) stage.flame.uniforms.uTime.value = liveT;
    RU.uTimeW.value = liveT;
    // Decor is in the depth pass, which leaves out whatever of it is still paper (see "the depth pass, taught about
    // paper" in build). So a piece that has arrived has contact shadows under it, sits at its own depth in the blur,
    // and nothing behind it is outlined across it. Only under the plan lens does it stay out altogether.
    let dk = 0, db = 1;
    for (const z in rv) { if (rv[z] >= 0.999) dk += db; db *= 2; }
    if (tele > 0.5) dk = -2;                                           // seen as a plan it stays out, or the roll would leave its outlines on the sheet
    if (dk !== decorKey) { decorKey = dk; Object.keys(zones).forEach((z) => zones[z].forEach((m) => { if (m.userData.decor) m.userData.noPrepass = tele > 0.5; })); }
    // The leaves carry their own occlusion. No whole-house sun-map
    // refresh is required while the ring separates.
    if (frames++ < 3) ctx.renderer.shadowMap.needsUpdate = true;
    // glass is left out of the depth pass only while a drawing can be seen through it (so the drawing keeps its lines)
    const seeThrough = (living > 0 && patio < 0.999) || (kitchen > 0 && wine < 0.999) || (patio > 0 && gallery < 0.999) || (bath > 0 && garden < 0.999);
    glassMeshes.forEach((m) => { m.userData.noPrepass = seeThrough; });

    // Resolution. The plan needs every pixel for its hairlines and is cheap to draw. The walk is photographic,
    // costs far more per pixel and looks the same with fewer. Each gets a fixed pixel budget, so the picture
    // never changes sharpness in steps while you scroll (the engine's own step-down is switched off for this page).
    {
      const dpr = ctx.renderer.getPixelRatio(), W = ctx.W, H = ctx.H;
      // the change of budget happens as you step through the door, and again once the house is back on paper
      const drawing = tele > 0.5 || s < at('door', 'h1') + 5 || backRaw > 0.8;
      // 8.3 million is a 4K screen's worth. At 5.6 the sheet was only drawn 1:1 up to 1440 by 900 at retina: on a 16 inch
      // MacBook (1728 by 992) it was drawn at 90% and stretched, which is what made the lettering look soft.
      const hold = HOLD && !drawing && !(P.returnScan > 0);
      P.hold = hold ? 1 : 0;
      const budget = hold ? WALK_PX * resBudget : (drawing ? (backRaw > 0 && rollK < 1 ? 4.2e6 : 8.3e6) : 3.4e6) * resBudget;
      const k = Math.min(1, Math.sqrt(budget / (W * H * dpr * dpr)));
      const rw = Math.max(2, Math.round(W * dpr * k)), rh = Math.max(2, Math.round(H * dpr * k));
      if (ctx.post.w !== rw || ctx.post.h !== rh || !!ctx.post.held !== hold) ctx.post.setSize(rw, rh, Math.round(W * dpr), Math.round(H * dpr), hold);
      // A machine that cannot hold the pace draws fewer pixels, in small steps, and gets them back once it keeps up.
      // Timed from one drawn frame to the next. The page's own clock ticks on at 60 whether or not a frame was ready.
      const now = performance.now(), gap = now - lastDraw;
      lastDraw = now;
      if (gap < 120 && !STEADY) {
        pace += (gap - pace) * 0.06;
        slow = pace > 21.5 ? slow + gap : 0;
        easy = pace < 17.6 ? easy + gap : 0;
        if (slow > 900 && resBudget > 0.42) { resBudget *= 0.84; slow = 0; pace = 17; drops++; }
        else if (easy > 7000 && resBudget < 1 && drops < 4) { resBudget = Math.min(1, resBudget / 0.84); easy = 0; }
      }
    }

    // of a pane's two meshes only the one with something to draw is shown: all paper, all real, or both in between
    glassPairs.forEach((p) => { const r = p.key == null ? 0.5 : p.key === 'ext' ? outside : V[RM[p.key].i]; p.paper.visible = r < 0.999; p.real.visible = r > 0.001; });

    // the plan's dimensions hang in the room, then go once the materials have arrived
    const dimK = (inA, inB, outA, outB) => FX.smooth(span(s, inA, inB)) * (1 - FX.smooth(span(s, outA, outB)));
    if (dims.living) dims.living.value = 0;
    if (dims.kitchen) dims.kitchen.value = 0;
    // (the court's and the bedroom's are only read from the room before: once the camera starts toward a figure it was chopped by a wall)
    if (dims.patio) dims.patio.value = dimK(at('dining', 'h1') - 4, at('dining', 'h1') + 30, at('slide') - 50, at('slide') - 14);
    if (dims.gallery) dims.gallery.value = dimK(at('olive', 'h1') + 10, at('olive', 'h1') + 44, at('turn') - 50, at('turn') - 24);     // read through the glass from the court, gone before you step in
    if (dims.bedroom) dims.bedroom.value = 0 // G1 pocket screen covers the room until the threshold;
    if (dims.garden) dims.garden.value = 0;
    RES.value.set(ctx.post.w / 2, ctx.post.h / 2);
    // the room the camera stands in sets the haze and the exposure: a room crossed by a few
    // shafts can take a lot of haze, a room that is all sun (the gallery, the patio) very little
    const cpx = ctx.camera.position.x + OX, cpy = ctx.camera.position.z + OZ;
    const here = ROOMS.find((r) => !r.outdoor && cpx > r.r[0] && cpx < r.r[2] && cpy > r.r[1] && cpy < r.r[3]);
    const look = (here && AIR[here.id]) || (here ? AIR.room : AIR.out);
    const kk = 1 - Math.exp(-(st.dt || 0.016) * 2.5);
    air.haze += (look[0] - air.haze) * kk; air.exp += (look[1] - air.exp) * kk; air.amp += (look[2] - air.amp) * kk;
    outdoorK += ((here ? 0 : 1) - outdoorK) * kk;

    // dust in the sun, room by room, and the fire
    if (dustSets.entrance) {
      // So it stays in the two rooms the sun crosses in shafts and is only a trace anywhere else.
      // (all of it a little stronger again, the sunlit rooms most)
      dustSets.entrance.material.uniforms.uFade.value = inside * 0.85;
      dustSets.living.material.uniforms.uFade.value = living * 0.9;
      dustSets.kitchen.material.uniforms.uFade.value = kitchen * 0.65;
      dustSets.patio.material.uniforms.uFade.value = patio * 0.06;
      dustSets.gallery.material.uniforms.uFade.value = gallery * 0.18;
      dustSets.bedroom.material.uniforms.uFade.value = bedroom * 0.3;
      dustSets.bath.material.uniforms.uFade.value = bath * 0.22;
      Object.values(dustSets).forEach((d) => { d.material.uniforms.uTime.value = st.t; });
    }
    if (ctx.world && ctx.world.M) ctx.world.M.fire.emissiveIntensity = living * 2.2 * flick;

    // finish: paper wherever a room has not arrived yet
    P.paperOn = 1;
    P.ink = INK_NONE ? 0 : 1;
    P.inkTele = Math.max(st.flat, tele);
    P.inkAA = ctx.post.opts && ctx.post.opts.preMsaa && !ctx.post.held ? 1 : 0;
    // While the garden is scanned through the bath's glass, that glass is out of the depth pass (see seeThrough), so
    // the sunlit air is counted all the way out to the lawn: the half-finished garden went pale, and cleared with a
    // jump the moment the scan was done. The haze now steps back for that stretch and returns over the end of the rest.
    const gardenScan = FX.smooth(span(s, at('dress') - 60, at('dress') - 30)) * (1 - FX.smooth(span(s, at('bath') + 56, at('bath') + 74)));
    P.shafts = air.haze * (1 - tele) * (1 - gardenScan) * (1-SerraLens.ease(s,3027,3060)*(1-SerraLens.ease(s,3370,3410)));
    P.shaftAmp = air.amp;
    P.shaftDist = 24;
    P.sunDust = 1 - tele;
    P.ao = inside > 0 || outside > 0 ? 0.9 : 0;                       // no contact shadows to compute while the whole sheet is paper
    P.aoRadius = 0.5;
    P.gi = P.ao > 0 ? 1.5 : 0;                                        // one bounce of light between neighbours, same pass (fx-post.js)
    P.wide = 0.95;
    P.paint = Math.max(...PAINTED.map(([a, b]) => FX.smooth(span(s, a - 26, a)) * (1 - FX.smooth(span(s, b, b + 26)))));     // Storm Blue, Pearl Sand, River Stone
    P.daylight = 1;
    P.mirror = FLOOR_MIRROR ? inside * (1 - tele) : 0;
    P.sharpen = P.hold ? 1 : 1.1;
    P.giRadius = FX.lerp(1.7, 2.6, outdoorK * outside);
    const still = Math.max(st.flat, tele);
    // The blur used to jump between two strengths at the edge of every stop (0.08 walking, 0.25 standing), which read
    // as a blink, and things close to the lens got a hard, rough outline. It now eases from one to the other, and less of it.
    dofNow += ((st.m.phase === 'hold' && st.m.key > 0 ? FX.lerp(0.18, 0.07, outdoorK) : 0.05) - dofNow) * kk;
    P.dof = still > 0.5 ? 0 : dofNow;
    // focus: each stop says where the subject is (the walking keys have their target 2.5 m ahead,
    // which is not what you look at), and the focus glides between stops
    const fk = (i) => { const k = ctx.K[i]; return k.focus || Math.max(3, Math.exp(k.lfr) / (2 * Math.tan((Math.exp(k.lf) * Math.PI) / 360))); };
    P.focus = st.m.phase === 'hold' ? fk(st.m.key) : Math.exp(FX.lerp(Math.log(fk(st.m.key)), Math.log(fk(st.m.to)), FX.smooth(st.m.f)));
    P.bloomAmt = 0.18;
    P.exposure = FX.lerp(1.0, air.exp, inside) * FX.lerp(1, 1.5, tele);     // from above the built house is in open shade and came out muddy
    P.inkReal = FX.lerp(0.12, 0.05, outdoorK * outside);
    P.warmth = FX.lerp(0.08, 0.2, inside);
    P.saturation = 1.0;
    P.contrast = 1.1;
    P.vignette = FX.lerp(0.04, 0.28, 1 - still);
    P.grain = 0.007 * (1 - still);                                   // a trace of film grain on real surfaces only (grainPaper 0)
    // Seen from above the house is a model on a table, and a model is lit from high up: the sun climbs to 60 degrees
    // while the camera lifts, so walls throw short crisp shadows and not six metres of black across every floor.
    const aboveK = FX.smooth(span(backRaw, 0.22, 0.65));
    if (LIGHT && window.__light) {
      window.__light.over = aboveK > 0 ? { aboveK } : null;
    }
    if (LIGHT) LIGHT.frame(ctx, st, P, { s, inside, outside, outdoorK, backRaw, stage });
    lampPool(ctx.camera);
    if (HOUSE) HOUSE.frame(ctx, st, P, { living, tele });
    if (!LIGHT && hemiLight) hemiLight.intensity = 0.5;                 // (a light look sets it every frame, the old light does not)
    if (aboveK > 0) { if (hemiLight) hemiLight.intensity *= 1 + 1.3 * aboveK; P.warmth *= 1 - 0.55 * aboveK; P.exposure *= 1 - 0.14 * aboveK; }
    foyer.reflect(ctx,s);
    guests.reflect(ctx,s);
    dressingSet.reflect(ctx,s);
    onsenSet.reflect(ctx,s);
    sharedBath.reflect(ctx,s);
    const waterTime=Number.isFinite(window.__P?.waterTime)?window.__P.waterTime:liveT;
    court.update(s,waterTime,patio);
    dry.update(s,waterTime,V[RM.yard.i]);
    if(inDining)dry.root.visible=false;
    const poolMode=rollK<=0?(garden>.01&&s>at('bath','h0')&&s<at('wingGrass')-12?'garden':
      patio>.01&&((s>at('mediaOut')-20&&s<at('galleryEnd','h1')+30)||(s>=at('wingGrass')-12&&s<at('front')-5))?'patio':null):null;
    // The first reflection after a direct jump must see this sky, even
    // when reduced motion keeps the same reflection on subsequent frames.
    const porch=Math.max(1-SerraLens.ease(s,295,335),SerraLens.ease(s,at('forecourt'),at('front')));
    // Let the cooler open sky over the unroofed court enter gradually.
    const spring=SerraLens.ease(s,3355,3412)*(1-SerraLens.ease(s,3457,3501));
    const gardenSky=SerraLens.ease(s,3028,3063)*(1-SerraLens.ease(s,3368,3410));
    const northSky=SerraLens.ease(s,2268,2303)*(1-SerraLens.ease(s,2402,2447));
    skyMat.uniforms.porch.value=Math.max(porch,.857*spring,.708*gardenSky,.949*northSky);
    poolMir.s=s;
    poolFrame(ctx,poolMode,waterTime);
    court.water.visible=poolMode!=='garden';
    court.render(ctx,poolMir,poolMode==='patio');
    springSet.reflect(poolMir,poolMode==='garden');
    // At the canvas hand-off the wash has already developed. A second
    // colour grade here would print an edge around every dark detail.
    if(!open&&porch===1)P.ink=0;
    if(porch>0){
      P.lift=(P.lift||[0,0,0]).map(v=>v*(1-porch));
      P.gain=(P.gain||[1,1,1]).map(v=>FX.lerp(v,1,porch));
      for(const key of ['ao','gi','shafts','sunDust','dof','grain','inkReal','bloomAmt','vignette','warmth'])P[key]*=1-porch;
      for(const key of ['exposure','saturation','contrast'])P[key]=FX.lerp(P[key],1,porch);
    }
    // Keep the print in focus until the foyer scan finishes. The ordinary
    // room atmosphere can come back as the walkthrough reaches its rest.
    const floorFocus=SerraLens.ease(s,at('hall'),at('hall')+22);
    const foyerLens=SerraLens.ease(s,288,327)*(1-SerraLens.ease(s,478,505))+
      SerraLens.ease(s,614,642)*(1-SerraLens.ease(s,700,737));
    P.dof*=floorFocus*(1-.92*foyerLens);
    P.inkReal*=1-.94*foyerLens;
    P.warmth*=1-.68*foyerLens;
    P.saturation*=1-.113*foyerLens;
    P.contrast-=.035*foyerLens;
    P.sunDust*=floorFocus;
    P.shafts*=floorFocus;
    // Keep the kettle, front rail and the artwork in the same focal plane.
    const salonLens=SerraLens.ease(s,700,737)*(1-SerraLens.ease(s,1162,1212))+
      SerraLens.ease(s,1584,1618)*(1-SerraLens.ease(s,1784,1811));
    const courtLens=SerraLens.ease(s,1790,1865)*(1-SerraLens.ease(s,2107,2150))+
      SerraLens.ease(s,3443,3487)*(1-SerraLens.ease(s,3550,3613));
    P.shafts*=1-.91*courtLens;P.sunDust*=1-.93*courtLens;
    P.bloomAmt*=1-.57*courtLens;P.warmth*=1-.74*courtLens;
    P.dof*=1-.994*courtLens;P.inkReal*=1-.966*courtLens;
    P.contrast-=.053*courtLens;
    P.dof*=1-.99*spring;
    P.gain=(P.gain||[1,1,1]).map((v,k)=>v*(1+[-.028,.005,.093][k]*spring));
    P.shafts*=1-.82*spring;
    P.warmth*=1-.89*spring;
    P.inkReal*=1-.92*spring;
    P.vignette*=1-.68*spring;
    P.saturation*=1-.097*spring;
    // Autumn silk receives its low western light from the actual glazing.
    // Keep distant sun shafts and focus blur off the painted maple.
    const suiteLens=SerraLens.ease(s,2568,2628)*(1-SerraLens.ease(s,2821,2871));
    P.shafts*=1-suiteLens;
    P.sunDust*=1-.98*suiteLens;
    P.dof*=1-.99*suiteLens;
    P.inkReal*=1-.986*suiteLens;
    P.contrast-=.064*suiteLens;
    P.warmth*=1-.78*suiteLens;
    P.saturation*=1-.06*suiteLens;
    P.bloomAmt*=1-.633*suiteLens;
    {
      const focus=SerraLens.ease(s,2145,2183)*(1-SerraLens.ease(s,2264,2297));
      P.shafts*=1-.98*focus;P.sunDust*=1-.954*focus;
      P.inkReal*=1-.98*focus;P.dof*=1-.99*focus;
      P.warmth*=1-.746*focus;P.saturation*=1-.073*focus;
      P.contrast-=.055*focus;P.bloomAmt*=1-.62*focus;
      
    }
    {
      const focus=SerraLens.ease(s,2418,2458)*(1-SerraLens.ease(s,2564,2602));
      P.shafts*=1-.98*focus;P.sunDust*=1-.954*focus;
      P.inkReal*=1-.98*focus;P.dof*=1-.99*focus;
      P.warmth*=1-.746*focus;P.saturation*=1-.073*focus;
      P.contrast-=.055*focus;P.bloomAmt*=1-.62*focus;
      
    }
    {
      const focus=SerraLens.ease(s,2814,2863)*(1-SerraLens.ease(s,2948,2991));
      P.shafts*=1-.98*focus;P.sunDust*=1-.954*focus;
      P.inkReal*=1-.98*focus;P.dof*=1-.99*focus;
      P.warmth*=1-.746*focus;P.saturation*=1-.073*focus;
      P.contrast-=.055*focus;P.bloomAmt*=1-.62*focus;
      
    }
    {
      const focus=SerraLens.ease(s,2947,2998)*(1-SerraLens.ease(s,3055,3090));
      P.shafts*=1-.98*focus;P.sunDust*=1-.954*focus;
      P.inkReal*=1-.98*focus;P.dof*=1-.99*focus;
      P.warmth*=1-.746*focus;P.saturation*=1-.073*focus;
      P.contrast-=.055*focus;P.bloomAmt*=1-.62*focus;
      
    }
    {
      const focus=SerraLens.ease(s,3023,3071)*(1-SerraLens.ease(s,3380,3410));
      P.shafts*=1-.98*focus;P.sunDust*=1-.954*focus;
      P.inkReal*=1-.98*focus;P.dof*=1-.99*focus;
      P.warmth*=1-.746*focus;P.saturation*=1-.073*focus;
      P.contrast-=.055*focus;P.bloomAmt*=1-.62*focus;
      P.shafts*=1-focus;P.sunDust*=1-focus;
    }
    {
      const focus=SerraLens.ease(s,2260,2313)*(1-SerraLens.ease(s,2398,2450));
      P.shafts*=1-.98*focus;P.sunDust*=1-.954*focus;
      P.inkReal*=1-.98*focus;P.dof*=1-.99*focus;
      P.warmth*=1-.746*focus;P.saturation*=1-.073*focus;
      P.contrast-=.055*focus;P.bloomAmt*=1-.62*focus;
      
    }
    const guestLens=SerraLens.ease(s,469,511)*(1-SerraLens.ease(s,617,665))
      +SerraLens.ease(s,1195,1229)*(1-SerraLens.ease(s,1372,1409));
    // Daylight in S2 is projected onto the room itself. Atmospheric shafts
    // through the west glass would throw the old sunset over a black screen.
    const cinemaLens=SerraLens.ease(s,1372,1409)*(1-SerraLens.ease(s,1575,1618));
    P.shafts*=1-guestLens-cinemaLens;
    P.sunDust*=1-.934*cinemaLens;
    P.bloomAmt*=1-.644*cinemaLens;
    P.inkReal*=1-.986*cinemaLens;
    P.warmth*=1-.92*cinemaLens;
    P.saturation*=1-.134*cinemaLens;
    P.dof*=1-.993*cinemaLens;
    P.exposure*=1-.145*cinemaLens;
    P.contrast-=.047*cinemaLens;
    P.exposure*=1-.104*guestLens;
    P.dof*=1-.96*guestLens;
    P.warmth*=1-.64*guestLens;
    P.inkReal*=1-.98*guestLens;
    P.contrast-=.068*guestLens;
    P.bloomAmt*=1-.48*guestLens;
    P.sunDust*=1-.91*guestLens;
    P.dof*=1-.973*salonLens;
    P.inkReal*=1-.975*salonLens;
    P.contrast-=.079*salonLens;
    P.warmth*=1-.51*salonLens;
    P.saturation*=1-.088*salonLens;
    P.bloomAmt*=1-.36*salonLens;
    P.sunDust*=1-.92*salonLens;
    if (window.__P) Object.assign(P, window.__P);                      // design aid: __P = { ao: 0 } overrides any finisher value from the console
  }

  // while the camera looks straight down the sheet holds perfectly still: no drift on the
  // rests, no pointer parallax, north up. Any sub-pixel motion makes hairlines shimmer.
  function camera(ctx, st, cam) {
    // The engine lets the view drift a degree to one side during a rest, left on even keys and right on odd ones.
    // (Before the lock below, which takes all drift out of a top view: after it, this turned the last sheet by two degrees.)
    // The wine room's key changed sides again for every key after it: now the keys from the wine room to the
    // dressing room are turned back, and those after it need nothing.
    if (st.m.key > ctx.KEY.wine && st.m.key <= ctx.KEY.dressMid) cam.yaw -= 2.4 * st.m.push * (st.m.key % 2 ? -1 : 1);
    const top = FX.smooth(FX.range(cam.pitch, 70, 88));
    if (top > 0) {
      ctx.sampleKeys(st.m.idx, _k);
      cam.yaw = FX.lerp(cam.yaw, _k.yaw, top);
      cam.pitch = Math.min(FX.lerp(cam.pitch, _k.pitch, top), 89.5);
      cam.lfr = FX.lerp(cam.lfr, _k.lfr, top);
    }
    if(st.sD<=ctx.K[ctx.KEY.hall].h0) SerraLens.enter(st.sD,ctx.camera.aspect,cam,ctx.K[ctx.KEY.hall].h0);
    // The phone lens cannot fit both sides of the foyer at once. Pan
    // around the existing eye, never the target. The dolly still crosses
    // exactly the same door openings as it does on a wide display.
    if(st.sD>320 && st.sD<703){
      const s=st.sD,aspect=ctx.camera.aspect;
      const portrait=1-SerraLens.ease(aspect,.48,1.07);
      const swing=SerraLens.ease(s,340,382)*(1-SerraLens.ease(s,442,478));
      const returnLook=SerraLens.ease(s,618,647)*(1-SerraLens.ease(s,672,702));
      const delta=portrait*(27.5*swing-11.4*returnLook);
      const wide=(1-SerraLens.ease(aspect,1.05,1.57))*SerraLens.ease(aspect,.5,.91);
      const widen=wide*SerraLens.ease(s,320,351)*(1-SerraLens.ease(s,420,458))*.112;
      const rad=Math.PI/180;
      const distance=Math.exp(cam.lfr)/(2*Math.tan(Math.exp(cam.lf)*rad*.5));
      const dy=cam.pitch*rad,prev=cam.yaw*rad,next=prev+delta*rad;
      cam.tx+=distance*Math.cos(dy)*(Math.sin(prev)-Math.sin(next));
      cam.tz+=distance*Math.cos(dy)*(Math.cos(prev)-Math.cos(next));
      cam.yaw+=delta;
      const fov=Math.exp(cam.lf)*(1+widen-.096*portrait*(swing+returnLook));
      cam.lf=Math.log(fov);
      cam.lfr=Math.log(2*distance*Math.tan(fov*rad*.5));
    }
    SerraRoute.passage(st.sD,cam,ctx.camera.aspect);
    // Design aid for placing a stop. In the console: __cam = { p: [x, y, eye], look: [x, y, h], fov: 56 } in plan
    // coordinates (metres, as in ROOMS) stands the camera at p looking at look, whatever the scroll says.
    // __camKey() then prints that view as a walking key for KEYS. __cam = null gives the page back.
    const dbg = window.__cam;
    // A small vertical lens shift keeps the oak battens close to plumb
    // while looking down over the sofa. Rotate around the actual eye.
    cam.rise=0;
    const plumb=SerraLens.ease(st.sD,579,585)*(1-SerraLens.ease(st.sD,603,609))+
      SerraLens.ease(st.sD,697,746)*(1-SerraLens.ease(st.sD,961,1008))+
      SerraLens.ease(st.sD,1456,1488)*(1-SerraLens.ease(st.sD,1527,1550))+
      SerraLens.ease(st.sD,1083,1118)*(1-SerraLens.ease(st.sD,1145,1176))+
      SerraLens.ease(st.sD,1590,1624)*(1-SerraLens.ease(st.sD,1784,1811));
    if(plumb&&!dbg){
      const rad=Math.PI/180,pitch=cam.pitch*rad;
      const a=pitch*plumb*.77;
      const d=Math.exp(cam.lfr)/(2*Math.tan(Math.exp(cam.lf)*rad*.5));
      const step=d*(Math.cos(pitch)-Math.cos(pitch-a));
      cam.tx+=step*Math.sin(cam.yaw*rad);cam.tz+=step*Math.cos(cam.yaw*rad);
      cam.ty+=d*(Math.sin(pitch)-Math.sin(pitch-a));
      cam.pitch-=a/rad;
      cam.rise=Math.tan(a);
    }
    if (dbg) {
      const dx = WX(dbg.p[0]) - WX(dbg.look[0]), dy = dbg.p[2] - dbg.look[2], dz = WZ(dbg.p[1]) - WZ(dbg.look[1]), dist = Math.hypot(dx, dy, dz);
      cam.tx = WX(dbg.look[0]); cam.ty = dbg.look[2]; cam.tz = WZ(dbg.look[1]);
      cam.yaw = Math.atan2(dx, dz) * 180 / Math.PI; cam.pitch = Math.asin(dy / dist) * 180 / Math.PI; cam.roll = 0;
      cam.lf = Math.log(dbg.fov || 56); cam.lfr = Math.log(dist * 2 * Math.tan(((dbg.fov || 56) * Math.PI) / 360));
    }
  }
  window.__camKey = () => {
    const d = window.__cam; if (!d) return '';
    const v = new V3(WX(d.look[0]) - WX(d.p[0]), d.look[2] - d.p[2], WZ(d.look[1]) - WZ(d.p[1])).normalize();
    const t = [WX(d.p[0]) + v.x * 2.5, d.p[2] + v.y * 2.5, WZ(d.p[1]) + v.z * 2.5].map((n) => +n.toFixed(2));
    return `t: [${t.join(', ')}], yaw: ${(Math.atan2(-v.x, -v.z) * 180 / Math.PI).toFixed(1)}, pitch: ${(Math.asin(-v.y) * 180 / Math.PI).toFixed(1)}, fov: ${d.fov || 56}, dist: 2.5`;
  };

  FX.experience({
    keys: KEYS,
    post: { fadeCol: [0.937, 0.922, 0.886], paperCol: [0.937, 0.922, 0.886], inkCol: [0.13, 0.13, 0.14], paperOn: 1, ink: 1, chroma: 0, halation: 0.05, grainPaper: 0 },   // no lens fringe: it drew a red line down a pier and violet ones on the wall tops
    // preMsaa with P.inkAA: ink edges that keep their place inside a pixel, so an outline moves in quarter
    // pixels and not in whole ones.
    postOptions: compact ? { preScale: 1, preMsaa: 0, msaa: 0 } : { preScale: 1.0, preMsaa: new URLSearchParams(location.search).get('ink') === 'old' ? 0 : 4, holdMsaa: +(new URLSearchParams(location.search).get('ss') || 0) },
    // full retina resolution, so the plan's hairlines stay crisp (the engine steps down by itself if frames get slow)
    // renderScale 0.5 only parks the engine's automatic step-down: frame() sets the real size from a pixel budget
    options: { scrollScale: 0.80, scrollWeight: 0.88, camWeight: 9.0, parallax: 0.6, endFlat: 0, renderScale: 0.5, maxRenderDPR: 2 },
    heroFade: 34,
    // The host uses SerraRoute.TRACK for both the forecourt and return.
    build, frame, camera,
  });
})();
