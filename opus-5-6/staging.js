/* ==========================================================================
   Lintel / Casa Serra: the staging.

   Everything a stager would bring into the house: seating, tables, lamps, rugs,
   cushions, art, plants, sculpture, the bath, the garden. scene.js builds the
   architecture, then calls LINTEL_STAGE once.

   Two kinds of things:
   - furniture goes into the house batch (B). It joins the ink pass, so it is an
     outline while its room is still a drawing.
   - decor goes into one batch per zone (dec('living')). It stays out of the ink
     pass and hidden until its room starts to turn real, so the drawing stays
     clean and the staging arrives with the materials.

   Plan coordinates as in scene.js: x east, y south, metres. z is height.
   ========================================================================== */
window.LINTEL_STAGE = async function (A) {
  'use strict';
  const { THREE, FX, M, B, WX, WZ, drawable, sets, scene, own, colliders, ROOMS } = A;
  const V3 = THREE.Vector3;
  const rgb = (r, g, b) => new THREE.Color().setRGB(r, g, b);
  const P = (o) => new THREE.MeshStandardMaterial(o);
  const D = (m, o) => drawable(m, 'none', o);

  /* ---------- materials ------------------------------------------------------- */
  const walnut = FX.blankSurface(), leather = FX.blankSurface();
  Object.assign(M, {
    // the scans are greyer and paler than the woods and cloths they stand for, so each is tinted in linear colour
    walnut: D(FX.pbr(walnut, { size: 0.5, color: rgb(0.74, 0.5, 0.33), env: 0.75, roughness: 0.8 }), { sat: 1.0 }),      // 0.5 m a tile: at 1.3 the figure of the veneer was the size of a dinner plate
    oakFin: drawable(FX.pbr(sets.oak, { size: 1.3, color: rgb(1.25, 1.08, 0.9), env: 0.9, rotate: Math.PI / 2 }), 'timber', { room: 'ext', sat: 0.55 }),
    oakBench: drawable(FX.pbr(sets.oak, { size: 1.3, color: rgb(1.25, 1.08, 0.9), env: 0.9 }), 'none', { room: 'ext', sat: 0.55 }),   // the same oak, grain along the seat
    oakConsole: drawable(FX.pbr(sets.oak, { size: 1.5, color: rgb(0.82, 0.62, 0.46), env: 0.7 }), 'none', { sat: 0.5 }),               // the entrance's console: a darker, smoked oak
    rugDark: D(FX.pbr(sets.wool, { size: 0.5, color: rgb(0.62, 0.54, 0.46), env: 0.25, normal: 2.2 }), { sat: 0.25 }),                    // the living's rug: a deep taupe wool
    steel: D(P({ color: 0xbdbcb7, metalness: 1, roughness: 0.3, envMapIntensity: 1.1 })),                                                // brushed steel
    walnutFine: D(FX.pbr(walnut, { size: 0.26, color: rgb(0.74, 0.5, 0.33), env: 0.7, roughness: 0.8 }), { sat: 1.0 }),                                   // for things you stand right next to
    lacq: D(P({ color: 0x8d8576, roughness: 0.5, envMapIntensity: 0.6 })),
    bayGlow: D(P({ color: 0xe9dcc6, emissive: 0xffd6a2, emissiveIntensity: 0.5, roughness: 0.9 })),
    leather: D(FX.pbr(leather, { size: 0.8, color: rgb(2.7, 2.3, 1.9), env: 0.55, roughness: 0.8 }), { sat: 0.8 }),
    boucle: D(FX.pbr(sets.wool, { size: 0.42, color: rgb(3.7, 3.42, 2.95), env: 0.3, normal: 1.7 }), { sat: 0.1 }),
    charcoal: D(FX.pbr(sets.linen, { size: 0.6, color: rgb(0.6, 0.58, 0.56), env: 0.3 }), { sat: 0 }),
    ochre: D(FX.pbr(sets.linen, { size: 0.6, color: rgb(1.7, 1.18, 0.56), env: 0.3 }), { sat: 0 }),
    rust: D(FX.pbr(sets.linen, { size: 0.6, color: rgb(1.3, 0.52, 0.34), env: 0.3 }), { sat: 0 }),
    sage: D(FX.pbr(sets.linen, { size: 0.6, color: rgb(1.0, 1.08, 0.86), env: 0.3 }), { sat: 0 }),
    linenW: D(FX.pbr(sets.linen, { size: 0.7, color: rgb(2.3, 2.22, 2.08), env: 0.35 }), { sat: 0 }),
    wool: D(FX.pbr(sets.wool, { size: 0.7, color: rgb(3.3, 3.02, 2.55), env: 0.3, normal: 1.4 }), { sat: 0.1 }),
    brass: D(P({ color: 0xb08a52, metalness: 1, roughness: 0.32, envMapIntensity: 1.2 })),
    black: D(P({ color: 0x1b1a19, metalness: 0.35, roughness: 0.5, envMapIntensity: 0.7 })),
    ceramic: D(P({ color: 0xece6da, roughness: 0.4, envMapIntensity: 0.7 })),
    clay: D(P({ color: 0xb06a46, roughness: 0.85 })),
    stoneW: D(P({ color: 0xf1ede4, roughness: 0.42, envMapIntensity: 0.8 })),
    inkObj: D(P({ color: 0x25221f, roughness: 0.55, envMapIntensity: 0.6 })),
    glow: D(P({ color: 0x2a2018, emissive: 0xffd39a, emissiveIntensity: 3.4, roughness: 1 })),
    glowSoft: D(P({ color: 0xcdb99a, emissive: 0xffc98a, emissiveIntensity: 0.34, roughness: 0.9 })),                      // a shade that glows, not a white cut-out
    rugTaupe: D(FX.pbr(sets.wool, { size: 0.5, color: rgb(2.25, 1.98, 1.66), env: 0.25, normal: 2.2 }), { sat: 0.1 }),
    ember: D(P({ color: 0x1a0f0a, emissive: 0xff6a22, emissiveIntensity: 2.6, roughness: 1 })),
    flame: D(P({ color: 0x1a0f0a, emissive: 0xffb24a, emissiveIntensity: 3.4, roughness: 1 })),
    lemon: D(P({ color: 0xe6c236, roughness: 0.6 })),
    foliage: D(P({ color: 0x55653f, roughness: 0.75, envMapIntensity: 0.4 }), { noRing: true }),
    foliageL: D(P({ color: 0x8a9466, roughness: 0.8, envMapIntensity: 0.4 }), { noRing: true }),
    straw: D(P({ color: 0xc9b98c, roughness: 0.9 }), { noRing: true }),
    lav: D(P({ color: 0x9d96ad, roughness: 0.95, envMapIntensity: 0.3 }), { noRing: true }),
    sageLeaf: D(P({ color: 0x7c8768, roughness: 0.95, envMapIntensity: 0.3 }), { noRing: true }),
    twig: D(P({ color: 0x5a4a3a, roughness: 0.9 }), { noRing: true }),
    boxLeaf: D(P({ color: 0x4b5a33, roughness: 0.92, envMapIntensity: 0.3 }), { noRing: true, macro: 0.35 }),
    white: D(P({ color: 0xf6f3ee, roughness: 0.7 })),
    sheer: D(P({ color: 0xf3efe7, roughness: 0.95, envMapIntensity: 0.3 })),
    plinthW: D(P({ color: 0xe7e3db, roughness: 0.82, envMapIntensity: 0.5 })),
    soilDark: D(P({ color: 0x2a2119, roughness: 1, envMapIntensity: 0.2 })),
    // firewood: bark with long fissures round each log, and its cut ends with rings, checks and a darker rim
    logBark: D(new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.3, map: FX.canvasTex(256, 512, (g, w, h) => {
      const r = FX.rng(77); g.fillStyle = '#3a2f26'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { const x = r() * w, y = r() * h, l = 20 + r() * 120; g.strokeStyle = ['#2a221c', '#4d4136', '#5e5245', '#1f1914', '#6b6153'][(r() * 5) | 0]; g.lineWidth = 1 + r() * 4; g.globalAlpha = 0.5 + r() * 0.5; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + (r() - 0.5) * 8, y + l * 0.3, x + (r() - 0.5) * 8, y + l * 0.6, x + (r() - 0.5) * 10, y + l); g.stroke(); }
      g.globalAlpha = 0.25; for (let i = 0; i < 60; i++) { g.fillStyle = '#8a8676'; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 10, 6 + r() * 20, 0, 0, 6.3); g.fill(); }
      g.globalAlpha = 1; }, { repeat: true }) })),
    logEnd: D(new THREE.MeshStandardMaterial({ roughness: 0.9, envMapIntensity: 0.25, map: FX.canvasTex(256, 256, (g, w, h) => {
      const r = FX.rng(91), cx = w / 2 + 6, cy = h / 2 - 4;
      g.fillStyle = '#2b2119'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#b8936a'; g.beginPath(); g.arc(cx, cy, w * 0.43, 0, 6.3); g.fill();
      for (let k = 1; k < 26; k++) { g.strokeStyle = k % 3 ? 'rgba(120,84,52,0.45)' : 'rgba(96,64,40,0.6)'; g.lineWidth = 1 + r() * 1.5; g.beginPath(); g.ellipse(cx, cy, k * 4.2 + r() * 2, k * 4.0 + r() * 2, r(), 0, 6.3); g.stroke(); }
      g.fillStyle = '#6e4e33'; g.beginPath(); g.arc(cx, cy, 5, 0, 6.3); g.fill();
      g.strokeStyle = 'rgba(40,28,18,0.8)'; for (let k = 0; k < 4; k++) { const a = r() * 6.28; g.lineWidth = 1.5 + r() * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8); g.lineTo(cx + Math.cos(a) * (40 + r() * 60), cy + Math.sin(a) * (40 + r() * 60)); g.stroke(); }
    }) })),
    sofaWool: D(FX.pbr(sets.wool, { size: 0.3, color: rgb(3.25, 2.95, 2.5), env: 0.25, normal: 2.6 }), { sat: 0.18 }),   // the living pit's sofa: an oatmeal boucle with deep loops
    tubStone: D(P({ color: 0xf3f0ea, roughness: 0.3, envMapIntensity: 0.8 })),                                          // the tub and the basins: a white stone, honed to a soft sheen                                          // gallery plinths: a matt white, no joints
    showerFloor: D(P({ color: 0x625446, roughness: 0.86, envMapIntensity: 0.42 })),                                     // non-slip fluted & bush-hammered spa stone shower tray
    glazeBlack: D(P({ color: 0x1b1918, roughness: 0.2, envMapIntensity: 0.95 })),                                       // a black glaze with a shine
    taupe: D(FX.pbr(sets.wool, { size: 0.42, color: rgb(1.95, 1.66, 1.36), env: 0.3, normal: 1.6 }), { sat: 0.15 }),    // the bed's headboard
    shade: D(P({ color: 0xe9dcc6, emissive: 0xffc68a, emissiveIntensity: 0.24, roughness: 0.92, side: THREE.DoubleSide })),   // a pleated linen shade with the bulb behind it
    sheerLinen: D(FX.pbr(sets.linen, { size: 0.5, color: rgb(2.45, 2.36, 2.22), env: 0.3, normal: 0.8 }), { sat: 0 }),   // curtain linen
    kitchenCab: D(FX.pbr(sets.oak, { size: 0.92, color: rgb(0.83, 0.647, 0.47), env: 0.75, roughness: 0.55 }), { sat: 0.6 }),
    ovenGlass: D(P({ color: 0x121110, roughness: 0.1, envMapIntensity: 1.15 })),
    counterStone: D(P({ color: 0xf1ece3, roughness: 0.16, envMapIntensity: 0.9 })),
    flutedBowl: D(P({ color: 0xd8cebe, roughness: 0.44, envMapIntensity: 0.65 })),
    orange: D(P({ color: 0xe66818, roughness: 0.32 })),
    pear: D(P({ color: 0x8ea038, roughness: 0.38 })),
    apple: D(P({ color: 0xb82e1e, roughness: 0.24 })),
    figFruit: D(P({ color: 0x361832, roughness: 0.48 })),
    plume: D(P({ color: 0xe6d8b4, roughness: 0.88, envMapIntensity: 0.45 }), { noRing: true }),
    flwWhite: D(P({ color: 0xf6f2ea, roughness: 0.52, envMapIntensity: 0.55 }), { noRing: true }),
    flwViolet: D(P({ color: 0x8c72c2, roughness: 0.58, envMapIntensity: 0.48 }), { noRing: true }),
    flwCoral: D(P({ color: 0xd48496, roughness: 0.56, envMapIntensity: 0.50 }), { noRing: true }),
    flwGold: D(P({ color: 0xe4d4e2, roughness: 0.54, envMapIntensity: 0.52 }), { noRing: true }),
    flwCenter: D(P({ color: 0x8c9658, roughness: 0.68, envMapIntensity: 0.38 }), { noRing: true }),
  });
  M.sheerLinen.emissive.setRGB(0.3, 0.28, 0.25);              // a sheer lets the window's light through: lit from behind, it is not a dark sheet
  M.bathSheer = D(FX.pbr(sets.linen, { size: 0.5, color: rgb(2.45, 2.36, 2.22), env: 0.3, normal: 0.8 }), { sat: 0 });
  M.bathSheer.emissive.setRGB(0.3, 0.28, 0.25);
  M.bathSheerPaper = D(FX.pbr(sets.linen, { size: 0.5, color: rgb(2.45, 2.36, 2.22), env: 0.3, normal: 0.8 }), { sat: 0 });
  M.bathSheerPaper.emissive.setRGB(0.3, 0.28, 0.25);
  Object.assign(M, {
    bk1: D(P({ color: 0xe9e2d4, roughness: 0.8 })), bk2: D(P({ color: 0x2c2a28, roughness: 0.8 })), bk3: D(P({ color: 0xb8452a, roughness: 0.8 })), bk4: D(P({ color: 0x8c8676, roughness: 0.8 })),
  });
  if (!M.mocha) { M.mocha = M.charcoal.clone(); M.mocha.onBeforeCompile = M.charcoal.onBeforeCompile; M.mocha.customProgramCacheKey = M.charcoal.customProgramCacheKey; M.mocha.userData = Object.assign({}, M.charcoal.userData); }
  [['sculptBronze', 'brass'], ['sculptDark', 'bronze']].forEach(([k, f]) => { if (M[k]) return; const o = M[f]; M[k] = o.clone(); M[k].onBeforeCompile = o.onBeforeCompile; M[k].customProgramCacheKey = o.customProgramCacheKey; M[k].userData = Object.assign({}, o.userData); });

  // the box balls' small leaves: a dense speckle of light and dark leaves with dark gaps between clumps, a little shine
  { const m = M.boxLeaf, b = m.onBeforeCompile, k = m.customProgramCacheKey;
    m.onBeforeCompile = (sh, r) => { b(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      { vec3 p = vDrawW; float l = vn(p * 60.0), l2 = vn(p * 22.0 + 4.0), gap = smoothstep(0.3, 0.08, vn(p * 28.0 + 9.0));
        diffuseColor.rgb *= (0.6 + 0.6 * l) * (0.78 + 0.32 * l2) * (1.0 - 0.6 * gap); roughnessFactor = 0.5 + 0.4 * (1.0 - l); }`); };
    m.customProgramCacheKey = () => k() + '-leaves'; }
  /* ---------- helpers ---------------------------------------------------------- */
  /*
     ---------- whole things --------------------------------------------------------- Every piece added in this
     file carries the middle of the thing it belongs to, and the fill turns it from drawing to material in one
     go when it reaches that point (see "whole" in scene.js). A piece on its own uses its own middle. thing(x,
     y, fn) gives everything added inside fn one middle: a bed with its pillows, a plant with its leaves, a lamp
     with its shade. Anything longer than 6.5 m (a garden wall, a water trough) stays with the room's tiles. The
     middle travels in the colour attribute, which no material here uses: x, z, and 2 plus its height (so what
     hangs from a ceiling arrives with the ceiling, not with the floor under it).
  */
  let THING = null;
  // (h: the height the thing counts as standing at, for the order of the fill. On the floor unless said: a pendant says the ceiling.)
  const thing = (x, y, fn, h) => { const was = THING; THING = THING || [WX(x), WZ(y), h == null ? 0.3 : h]; const r = fn(); THING = was; return r; };
  // scanned(fn): what fn adds turns real tile by tile, like a wall, with the fill's orange line running over
  // it. For a fitted piece too big to arrive in one go.
  const SCAN = 'scan';
  const scanned = (fn) => { const was = THING; THING = SCAN; const r = fn(); THING = was; return r; };
  const mark = (g, c) => { const n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = 2 + Math.min(8, Math.max(0, c[2] || 0)); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; };
  const tagged = (bt) => {
    const add0 = bt.add.bind(bt);
    bt.add = (mat, geo, m) => {
      const g = geo.index && !geo.attributes.normal ? geo.toNonIndexed() : geo.clone();
      if (!g.attributes.normal) g.computeVertexNormals();
      if (m) g.applyMatrix4(m);
      let c = THING;
      if (c === SCAN) c = null;
      else if (!c) { g.computeBoundingBox(); const b = g.boundingBox; if (Math.max(b.max.x - b.min.x, b.max.z - b.min.z) <= 6.5) c = [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, (b.min.y + b.max.y) / 2]; }
      if (c) mark(g, c);
      return add0(mat, g, null, true);
    };
    return bt;
  };
  tagged(B);
  const DEC = {};
  const dec = (zone) => DEC[zone] || (DEC[zone] = tagged(new FX.Batch()));
  const _cylCache = new Map();
  const _unitBall = new THREE.SphereGeometry(1, 26, 16);
  const _unitRod = new THREE.CylinderGeometry(1, 1, 1, 8);
  const _sprigBall = new THREE.SphereGeometry(0.035, 6, 5);
  const box = (bt, mat, x0, y0, x1, y1, z0, z1, r) =>
    bt.add(M[mat], FX.bevelBox(x1 - x0, z1 - z0, y1 - y0, r == null ? 0.01 : r), FX.M(WX((x0 + x1) / 2), (z0 + z1) / 2, WZ((y0 + y1) / 2)));
  // a box turned about its own middle (rot about the vertical, tilt about its width)
  const rbox = (bt, mat, cx, cy, z0, z1, w, d, r, rot, tilt) =>
    bt.add(M[mat], FX.bevelBox(w, z1 - z0, d, r == null ? 0.01 : r), FX.M(WX(cx), (z0 + z1) / 2, WZ(cy), tilt || 0, rot || 0, 0, 1, 1, 1, 'YXZ'));
  const cyl = (bt, mat, x, y, z0, z1, r0, r1, seg) => {
    const rt = r1 == null ? r0 : r1, h = z1 - z0, sg = seg || 28;
    const key = `${rt.toFixed(4)}|${r0.toFixed(4)}|${h.toFixed(4)}|${sg}`;
    let cg = _cylCache.get(key);
    if (!cg) {
      if (_cylCache.size > 400) _cylCache.clear();
      cg = new THREE.CylinderGeometry(rt, r0, h, sg);
      _cylCache.set(key, cg);
    }
    return bt.add(M[mat], cg, FX.M(WX(x), (z0 + z1) / 2, WZ(y)));
  };
  const ball = (bt, mat, x, y, z, r, sy, sx, sz) =>
    bt.add(M[mat], _unitBall, FX.M(WX(x), z, WZ(y), 0, 0, 0, r * (sx || 1), r * (sy || 1), r * (sz || sx || 1)));
  const lathe = (bt, mat, x, y, z, pts, sx, sz) =>
    bt.add(M[mat], new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 36), FX.M(WX(x), z, WZ(y), 0, 0, 0, sx || 1, 1, sz || sx || 1));
  // a thin rod between two points (x, y, z)
  const _rodP = new V3(), _rodQ = new V3(), _rodD = new V3(), _rodUp = new V3(0, 1, 0), _rodQuat = new THREE.Quaternion(), _rodSc = new V3();
  const rod = (bt, mat, a, b, r) => {
    _rodP.set(WX(a[0]), a[2], WZ(a[1])); _rodQ.set(WX(b[0]), b[2], WZ(b[1]));
    _rodD.subVectors(_rodQ, _rodP); const l = _rodD.length() || 1e-4;
    const m = new THREE.Matrix4().compose(_rodP.add(_rodQ).multiplyScalar(0.5), _rodQuat.setFromUnitVectors(_rodUp, _rodD.multiplyScalar(1 / l)), _rodSc.set(r, l, r));
    bt.add(M[mat], _unitRod, m);
  };
  const R = FX.rng(2026), R0 = R;
  const VASE = [[0.0, 0], [0.09, 0], [0.13, 0.08], [0.15, 0.22], [0.11, 0.38], [0.055, 0.5], [0.05, 0.56], [0.065, 0.6]];
  const URN = [[0.0, 0], [0.16, 0], [0.26, 0.12], [0.3, 0.3], [0.24, 0.5], [0.15, 0.6], [0.17, 0.66]];
  const BOWL = [[0.0, 0], [0.07, 0], [0.16, 0.04], [0.21, 0.1], [0.2, 0.1], [0.15, 0.05], [0.0, 0.03]];
  const POT = [[0.0, 0], [0.2, 0], [0.27, 0.3], [0.3, 0.5], [0.27, 0.5], [0.0, 0.46]];
  // (the profile is rounded through its points and turned in 48 steps: with seven straight stretches and 36 steps a
  // ceramic lamp base showed its facets)
  const vase = (bt, mat, x, y, z, s, pts) => bt.add(M[mat], new THREE.LatheGeometry(new THREE.SplineCurve((pts || VASE).map(([r, h]) => new THREE.Vector2(r * s, h * s))).getPoints(30).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y)), 48), FX.M(WX(x), z, WZ(y)));
  // dry branches standing in a vase
  const branches = (bt, x, y, z, h, n, mat) => thing(x, y, () => {
    for (let i = 0; i < n; i++) {
      const a = R() * 6.28, lean = 0.12 + R() * 0.3, hh = h * (0.7 + R() * 0.4);
      const tip = [x + Math.cos(a) * lean * hh, y + Math.sin(a) * lean * hh, z + hh];
      rod(bt, mat || 'twig', [x, y, z], tip, 0.006);
      for (let k = 0; k < 3; k++) {
        const t = 0.45 + R() * 0.5, b = [x + (tip[0] - x) * t, y + (tip[1] - y) * t, z + hh * t], a2 = R() * 6.28;
        rod(bt, mat || 'twig', b, [b[0] + Math.cos(a2) * 0.12, b[1] + Math.sin(a2) * 0.12, b[2] + 0.1 + R() * 0.1], 0.004);
      }
    }
  });
  // olive sprigs in a vase: twigs with small leaf blobs
  const sprigs = (bt, x, y, z, h, n) => thing(x, y, () => {
    for (let i = 0; i < n; i++) {
      const a = R() * 6.28, lean = 0.2 + R() * 0.35, hh = h * (0.65 + R() * 0.45);
      const tip = [x + Math.cos(a) * lean * hh, y + Math.sin(a) * lean * hh, z + hh];
      rod(bt, 'twig', [x, y, z], tip, 0.005);
      for (let k = 0; k < 7; k++) {
        const t = 0.35 + R() * 0.65;
        bt.add(M[R() < 0.5 ? 'foliage' : 'foliageL'], _sprigBall,
          FX.M(WX(x + (tip[0] - x) * t + (R() - 0.5) * 0.08), z + hh * t + (R() - 0.5) * 0.06, WZ(y + (tip[1] - y) * t + (R() - 0.5) * 0.08), R() * 3, R() * 3, 0, 1.9, 0.5, 0.8));
      }
    }
  });
  // a vessel with a wide shoulder and a narrow neck
  const AMPHORA = [[0.0, 0], [0.1, 0], [0.17, 0.07], [0.2, 0.19], [0.17, 0.32], [0.09, 0.41], [0.065, 0.47], [0.08, 0.52]];
  const books = (bt, x, y, z, n, rot) => thing(x, y, () => { let zz = z; for (let i = 0; i < n; i++) { const h = 0.028 + R() * 0.02; rbox(bt, ['bk1', 'bk2', 'bk3', 'bk4'][(R() * 4) | 0], x, y, zz, zz + h, 0.3 - i * 0.02, 0.22 - i * 0.015, 0.003, (rot || 0) + (R() - 0.5) * 0.3); zz += h; } return zz; });
  const cushion = (bt, mat, cx, cy, z, w, h, d, rot, tilt) => rbox(bt, mat, cx, cy, z, z + h, w, d, Math.min(w, h, d) * 0.42, rot, tilt);
  // a pendant: a thin rod from the ceiling to a glowing globe, or a brass dome with a glowing disc under it
  const pendant = (bt, x, y, zTop, z, r, kind) => thing(x, y, () => {
    // Stepped architectural ceiling canopy & two-stage suspension rod
    cyl(bt, 'black', x, y, zTop - 0.010, zTop - 0.003, 0.070, 0.072, 36);                       // recessed dark ceiling shadow ring
    cyl(bt, 'brass', x, y, zTop - 0.038, zTop - 0.009, 0.050, 0.064, 36);                       // flared spun-brass ceiling canopy
    bt.add(M.brass, new THREE.TorusGeometry(0.062, 0.004, 12, 36), FX.M(WX(x), zTop - 0.011, WZ(y), Math.PI / 2, 0, 0));
    cyl(bt, 'brass', x, y, zTop - 0.058, zTop - 0.038, 0.015, 0.022, 24);                       // machined brass strain-relief collar
    cyl(bt, 'black', x, y, zTop - 0.074, zTop - 0.058, 0.010, 0.012, 20);                       // thermal reveal grommet
    cyl(bt, 'brass', x, y, zTop - 0.340, zTop - 0.074, 0.0068, 0.0068, 16);                     // upper spun-brass drop sleeve
    cyl(bt, 'brass', x, y, zTop - 0.358, zTop - 0.338, 0.0105, 0.0105, 20);                     // intermediate brass coupler ring
    cyl(bt, 'black', x, y, z + r * 0.96, zTop - 0.358, 0.0052, 0.0052, 16);                     // slender suspension stem
    if (kind === 'dome') {
      // Tiered spun-brass finial neck atop the golden dome
      cyl(bt, 'brass', x, y, z + r * 0.96, z + r * 1.18, 0.046, 0.018, 28);                     // flared brass neck cone
      cyl(bt, 'black', x, y, z + r * 1.18, z + r * 1.22, 0.016, 0.016, 24);                     // dark reveal ring
      cyl(bt, 'brass', x, y, z + r * 1.22, z + r * 1.30, 0.019, 0.012, 24);                     // top brass finial cap
      // Outer satin-polished spun-gold hemisphere, warm white inner reflector, and double-rolled brass equator bezel
      bt.add(M.brass, new THREE.SphereGeometry(r, 64, 28, 0, Math.PI * 2, 0, Math.PI * 0.51), FX.M(WX(x), z, WZ(y)));
      bt.add(M.white, new THREE.SphereGeometry(r * 0.976, 56, 24, 0, Math.PI * 2, 0, Math.PI * 0.50), FX.M(WX(x), z - 0.002, WZ(y)));
      bt.add(M.brass, new THREE.TorusGeometry(r, 0.0082, 14, 72), FX.M(WX(x), z, WZ(y), Math.PI / 2, 0, 0));
      bt.add(M.brass, new THREE.TorusGeometry(r * 0.955, 0.0045, 12, 64), FX.M(WX(x), z + 0.006, WZ(y), Math.PI / 2, 0, 0));
      // Inner concentric brass reflector cuff & luminous frosted opal-glass diffuser globe
      cyl(bt, 'brass', x, y, z + r * 0.36, z + r * 0.54, r * 0.58, r * 0.48, 36);
      ball(bt, 'glowSoft', x, y, z + r * 0.14, r * 0.52, 0.66);
      ball(bt, 'glow', x, y, z + r * 0.24, r * 0.28, 0.55);
    } else if (kind === 'drum') {
      cyl(bt, 'glowSoft', x, y, z - r * 0.7, z + r * 0.7, r, r, 28);
      cyl(bt, 'brass', x, y, z + r * 0.7, z + r * 0.7 + 0.02, r * 1.02, r * 1.02, 28);
    } else ball(bt, 'glowSoft', x, y, z, r);
  }, zTop - 0.1);
  // a leafy plant in a pot: a stem and broad leaves
  const plant = (bt, x, y, z, h, potMat, s) => thing(x, y, () => {
    lathe(bt, potMat || 'ceramic', x, y, z, POT.map(([r, hh]) => [r * (s || 1), hh * (s || 1)]));
    const z0 = z + 0.46 * (s || 1);
    rod(bt, 'twig', [x, y, z0], [x + 0.04, y, z0 + h], 0.014);
    for (let i = 0; i < 16; i++) {
      const t = 0.3 + (i / 16) * 0.7, a = i * 2.4, l = 0.26 + R() * 0.12;
      bt.add(M[i % 3 ? 'foliage' : 'foliageL'], new THREE.SphereGeometry(l, 18, 10),
        FX.M(WX(x + Math.cos(a) * l * 0.9), z0 + h * t, WZ(y + Math.sin(a) * l * 0.9), 0.5 + R() * 0.5, -a, 0, 1, 0.07, 0.5, 'YXZ'));
    }
  });
  // Tall grass or an agave, as blades that taper to a point and arch outward. A blade is a strip of six
  // segments, grown up its own y and bent toward its z, then turned to its place. A wide spread makes an agave:
  // few, broad, stiff leaves with a little curl. A narrow one makes grass: many thin blades that arch over. The
  // shared random numbers are drawn exactly as before (three a blade), so nothing else in the house moves; the
  // blade's own shape comes from its index.
  const bladeGeo = (len, w, arch, curl) => {
    const S = 6, pos = [], idx = [];
    for (let k = 0; k <= S; k++) {
      const t = k / S, ww = w * Math.pow(1 - t, 0.85) * (1 - 0.25 * Math.pow(1 - t, 6)), yy = len * (t - arch * 0.35 * t * t), zz = len * arch * t * t;
      pos.push(-ww / 2, yy, zz - curl * ww, ww / 2, yy, zz - curl * ww, 0, yy, zz + curl * ww * 0.6);   // left, right, and a midrib a little forward: a leaf with a fold
      if (k) { const o = (k - 1) * 3; idx.push(o, o + 3, o + 2, o + 2, o + 3, o + 5, o + 2, o + 5, o + 1, o + 1, o + 5, o + 4); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  const clump = (bt, x, y, z, h, n, mat, spread, rnd) => thing(x, y, () => {
    const R = rnd || R0, sp = spread || 0.5, agave = sp >= 0.8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + R(), lean = sp * (0.3 + R() * 0.7), hh = h * (0.6 + R() * 0.5);
      const v = ((i * 7919) % 97) / 97;                                                    // this blade's own number, from its index
      const g = agave ? bladeGeo(hh * 0.95, 0.07 + 0.05 * v, 0.12 + 0.12 * v, 0.25) : bladeGeo(hh * 1.05, 0.016 + 0.012 * v, 0.35 + 0.35 * v, 0.15);
      bt.add(M[mat], g, FX.M(WX(x), z, WZ(y), 0, -a + Math.PI / 2, 0, 1, 1, 1, 'YXZ').multiply(new THREE.Matrix4().makeRotationX(lean * (agave ? 0.75 : 0.6))));
    }
  });
  // a curtain gathered into folds along a wall line (axis 'v': along y at x = c, 'h': along x at y = c)
  // A curtain hung in ripple folds along a wall line (axis 'v': along y at x = c, 'h': along x at y = c): even waves 12 cm
  // apart, a little irregular, a heavier hem that kicks out, in a linen with a weave, on a slim track at the top.
  const curtain = (zone, axis, c, a, b, z0, z1) => {
    const n = Math.max(12, Math.round((b - a) / 0.02)), g = new THREE.PlaneGeometry(b - a, z1 - z0, n, 8), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = (p.getY(i) + (z1 - z0) / 2) / (z1 - z0), low = Math.pow(1 - v, 6);
      p.setZ(i, Math.sin(u * 52.4 + 0.3 * Math.sin(u * 7.1)) * (0.05 + 0.012 * low) + Math.sin(u * 9 + 1) * 0.012 + low * 0.025);
    }
    g.computeVertexNormals(); FX.uvMetres(g);
    const bt = dec(zone);
    bt.add(M.sheerLinen, g, FX.M(WX(axis === 'v' ? c : (a + b) / 2), (z0 + z1) / 2, WZ(axis === 'v' ? (a + b) / 2 : c), 0, axis === 'v' ? Math.PI / 2 : 0, 0));
    if (axis === 'v') box(bt, 'black', c - 0.035, a - 0.05, c + 0.035, b + 0.05, z1, z1 + 0.035, 0.003); else box(bt, 'black', a - 0.05, c - 0.035, b + 0.05, c + 0.035, z1, z1 + 0.035, 0.003);
  };
  // a pleated lampshade: an open drum whose wall runs in and out n times (r0 at the bottom, r1 at the top)
  const pleatGeo = (r0, r1, h, n) => {
    const g = new THREE.CylinderGeometry(r1, r0, h, n * 4, 1, true), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = 1 + 0.05 * Math.abs(Math.sin(Math.atan2(z, x) * n / 2)); p.setX(i, x * k); p.setZ(i, z * k); }
    g.computeVertexNormals(); return g;
  };
  // a lounge chair: tailored cognac leather or outdoor linen seat and tilted back cushions on a sculpted timber frame. rot 0 faces south (+y)
  const lounge = (bt, cx, cy, rot, mat, frame) => thing(cx, cy, () => {
    const c = Math.cos(rot || 0), s = Math.sin(rot || 0), at = (dx, dy) => [cx + dx * c + dy * s, cy - dx * s + dy * c], fr = frame || 'walnut';
    [-0.36, 0.36].forEach((dx) => {
      tleg(bt, fr, [...at(dx, 0.33), 0], [...at(dx, 0.3), 0.52], 0.016, 0.024);
      tleg(bt, fr, [...at(dx, -0.34), 0], [...at(dx, -0.28), 0.22], 0.016, 0.025);
      tleg(bt, fr, [...at(dx, -0.28), 0.2], [...at(dx, -0.37), 0.75], 0.024, 0.017);
      const qFootF = at(dx, 0.33), qFootB = at(dx, -0.34);
      cyl(bt, 'brass', qFootF[0], qFootF[1], 0, 0.026, 0.017, 0.016, 12);
      cyl(bt, 'brass', qFootB[0], qFootB[1], 0, 0.026, 0.017, 0.016, 12);
      const qR = at(dx, 0.01), qA = at(dx, -0.01);
      rbox(bt, fr, qR[0], qR[1], 0.17, 0.225, 0.044, 0.64, 0.012, rot);
      rbox(bt, fr, qA[0], qA[1], 0.51, 0.555, 0.090, 0.68, 0.02, rot, -0.03);
    });
    const qF = at(0, 0.28), qB = at(0, -0.27), qU = at(0, -0.35), qD = at(0, 0.01);
    rbox(bt, fr, qF[0], qF[1], 0.165, 0.215, 0.72, 0.045, 0.012, rot);
    rbox(bt, fr, qB[0], qB[1], 0.18, 0.23, 0.72, 0.045, 0.012, rot);
    rbox(bt, fr, qU[0], qU[1], 0.63, 0.72, 0.72, 0.038, 0.012, rot, -0.22);
    // Vertical sculpted timber back spindles connecting the lower back rail to the upper crest rail
    [-0.24, -0.08, 0.08, 0.24].forEach((dx) => {
      tleg(bt, fr, [...at(dx, -0.27), 0.22], [...at(dx, -0.35), 0.65], 0.011, 0.011);
    });
    rbox(bt, fr, qD[0], qD[1], 0.175, 0.205, 0.68, 0.58, 0.01, rot, -0.04);
    const qS = at(0, 0.03), qBk = at(0, -0.23);
    pillow(bt, mat, qS[0], qS[1], 0.2, 0.67, 0.67, 0.15, -Math.PI / 2, rot, true);
    pillow(bt, mat, qBk[0], qBk[1], 0.31, 0.66, 0.48, 0.14, -0.25, rot, true);
  });
  // a mound of lavender: grey-green leaf below, flower spikes above
  // A mound of lavender: a dense cushion of grey-green blades round a core, and flower spikes on thin stems above it.
  // It still makes the same draws from R as before, so the garden's layout after it stays where it was.
  const lavender = (bt, x, y, r, zBase = 0) => thing(x, y, () => {
    const L = FX.rng(Math.round(x * 997 + y * 131));
    // Preserve exact shared R() draw count (14 * 4 = 56 draws) so downstream random layout never shifts
    const rDraws = [];
    for (let i = 0; i < 14; i++) rDraws.push([R(), R(), R(), R()]);
    // Dense multi-tier rosette of arching silvery-sage botanical leaves (no solid green ball at base)
    clump(bt, x, y, zBase + 0.01, r * 1.05, 34, 'sageLeaf', 0.68, L);
    clump(bt, x, y, zBase + 0.02, r * 0.82, 18, 'foliageL', 0.54, L);
    // Multi-whorl botanical lavender spike along an arching stem
    const spike = (a, q, h, w, colKey) => {
      const sx = x + Math.cos(a) * q * 0.38, sy = y + Math.sin(a) * q * 0.38, sz = zBase + r * 0.16;
      const mx = x + Math.cos(a) * q * 0.78, my = y + Math.sin(a) * q * 0.78, mz = zBase + h * 0.56;
      const tx = x + Math.cos(a) * q * 1.12, ty = y + Math.sin(a) * q * 1.12, tz = zBase + h;
      rod(bt, 'sageLeaf', [sx, sy, sz], [mx, my, mz], 0.0032);
      rod(bt, 'sageLeaf', [mx, my, mz], [tx, ty, tz], 0.0026);
      const dx = tx - mx, dy = ty - my, dz = Math.max(0.04, tz - mz), len = Math.hypot(dx, dy, dz) || 1;
      const ux = dx / len, uy = dy / len, uz = dz / len;
      // 4 stacked verticillaster floret whorls tapering to the spike apex
      for (let wIdx = 0; wIdx < 4; wIdx++) {
        const tW = (wIdx / 3.2) * w * 3.4;
        const wx = tx + ux * tW, wy = ty + uy * tW, wz = tz + uz * tW;
        const wr = w * (1.08 - wIdx * 0.17);
        ball(bt, wIdx === 3 ? 'flwViolet' : colKey, wx, wy, wz, wr, 1.35);
      }
    };
    for (let i = 0; i < 14; i++) {
      const [r0, r1, r2, r3] = rDraws[i];
      const a = r0 * 6.28, q = Math.sqrt(r1) * r * 0.85;
      spike(a, q, r * (1.05 + r2 * 0.38), Math.max(0.012, r * (0.055 + r3 * 0.032)), i % 3 === 0 ? 'flwViolet' : 'lav');
    }
    for (let i = 0; i < 16; i++) {
      const a = L() * 6.28, q = Math.sqrt(L()) * r * 0.85;
      spike(a, q, r * (1.02 + L() * 0.40), Math.max(0.012, r * (0.055 + L() * 0.032)), i % 2 === 0 ? 'lav' : 'flwViolet');
    }
    clump(bt, x, y, zBase + r * 0.28, r * 1.15, 6, 'lav', 0.65, L);
  });
  // Tall ornamental fountain/pampas grass with arching green-and-straw blades and feathery cream-gold plume ribbons
  const tallGrass = (bt, x, y, z, h, n, rnd) => thing(x, y, () => {
    const Rg = rnd || FX.rng(Math.round(x * 743 + y * 317));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + (Rg() - 0.5) * 0.42, lean = 0.28 + Rg() * 0.42, hh = h * (0.68 + Rg() * 0.44);
      const v = ((i * 7919) % 97) / 97;
      const g = bladeGeo(hh, 0.020 + 0.014 * v, 0.38 + 0.34 * v, 0.18);
      bt.add(M[i % 3 === 0 ? 'straw' : i % 2 === 0 ? 'foliage' : 'foliageL'], g,
        FX.M(WX(x), z, WZ(y), 0, -a + Math.PI / 2, 0, 1, 1, 1, 'YXZ').multiply(new THREE.Matrix4().makeRotationX(lean * 0.58)));
      // Feathery cream-gold plume panicles arching gracefully above the fountain of blades
      if (i % 3 === 0) {
        const pg = bladeGeo(hh * 1.18, 0.030 + 0.014 * v, 0.34 + 0.26 * v, 0.24);
        bt.add(M.plume, pg,
          FX.M(WX(x), z + 0.02, WZ(y), 0, -a + 0.08 + Math.PI / 2, 0, 1, 1, 1, 'YXZ').multiply(new THREE.Matrix4().makeRotationX(lean * 0.50)));
      }
    }
  });
  // Blooming Mediterranean garden flower cluster: lush basal leaf rosette + 2-segment arching stems + 3D cupped double-corolla blossoms
  // A petal here spans a few pixels on the pass beside the pergola.
  // Keep both corollas and smooth normals with 36 triangles per petal.
  const PETAL_GEO = new THREE.SphereGeometry(1, 6, 4);
  const flowerCluster = (bt, x, y, z, r, colMat, rnd) => thing(x, y, () => {
    const Rf = rnd || FX.rng(Math.round(x * 613 + y * 887));
    clump(bt, x, y, z, r * 1.50, 22, 'foliage', 0.58, Rf);
    clump(bt, x, y, z, r * 1.28, 16, 'sageLeaf', 0.52, Rf);
    const nBlossoms = 12 + Math.floor(Rf() * 5);
    const matMain = M[colMat || 'flwWhite'] || M.flwWhite;
    const matInner = colMat === 'flwViolet' ? M.lav : colMat === 'flwCoral' ? M.flwGold : M.flwWhite;
    for (let i = 0; i < nBlossoms; i++) {
      const a = (i / nBlossoms) * 6.283 + (Rf() - 0.5) * 0.42;
      const dist = (0.28 + 0.72 * Math.sqrt(Rf())) * r * 0.90;
      const bx = x + Math.cos(a) * dist * 0.28, by = y + Math.sin(a) * dist * 0.28;
      const mx = x + Math.cos(a) * dist * 0.68, my = y + Math.sin(a) * dist * 0.68;
      const tx = x + Math.cos(a) * dist, ty = y + Math.sin(a) * dist;
      const h = z + r * (0.82 + Rf() * 0.52);
      const mh = z + (h - z) * 0.56 + 0.02;
      // Gracefully arching 2-segment botanical stem + green sepal calyx cup
      rod(bt, 'foliage', [bx, by, z + 0.02], [mx, my, mh], 0.0036);
      rod(bt, 'foliage', [mx, my, mh], [tx, ty, h], 0.0028);
      const bScale = 0.024 + Rf() * 0.010;
      const tiltX = (Rf() - 0.5) * 0.28, tiltZ = (Rf() - 0.5) * 0.28;
      bt.add(M.foliage, PETAL_GEO, FX.M(WX(tx), h - 0.004, WZ(ty), tiltX, 0, tiltZ, bScale * 0.42, bScale * 0.36, bScale * 0.42));
      // Subtle botanical pistil heart
      bt.add(M.flwCenter, PETAL_GEO, FX.M(WX(tx), h + 0.005, WZ(ty), tiltX, 0, tiltZ, bScale * 0.34, bScale * 0.28, bScale * 0.34));
      // Outer ring of 5 upward-cupped ovate petals
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * 6.283 + a * 0.3;
        const px = tx + Math.cos(pa) * bScale * 0.86, py = ty + Math.sin(pa) * bScale * 0.86;
        bt.add(matMain, PETAL_GEO, FX.M(WX(px), h + 0.003, WZ(py), tiltX * 0.4 + 0.32 * Math.sin(pa), -pa, tiltZ * 0.4 + 0.32 * Math.cos(pa), bScale * 0.82, bScale * 0.22, bScale * 0.56));
      }
      // Inner staggered ring of 5 steeper cupped petals for lush 3D floral volume
      for (let p = 0; p < 5; p++) {
        const pa = ((p + 0.5) / 5) * 6.283 + a * 0.3;
        const px = tx + Math.cos(pa) * bScale * 0.52, py = ty + Math.sin(pa) * bScale * 0.52;
        bt.add(matInner, PETAL_GEO, FX.M(WX(px), h + 0.008, WZ(py), tiltX * 0.4 + 0.52 * Math.sin(pa), -pa, tiltZ * 0.4 + 0.52 * Math.cos(pa), bScale * 0.58, bScale * 0.20, bScale * 0.42));
      }
    }
  });
  // A lounger, its head to the north at y0 and its foot 2 m south, x its west edge: sculpted Burmese teak perimeter chassis with
  // chamfered corner legs, brass wheel casters at the head, slatted teak deck and reclined backrest with ratchet struts, plush
  // piped mattress and backrest cushions, cylindrical neck bolster, and neatly folded spa towels at the foot.
  const lounger = (d, x, y0, towel) => thing(x + 0.375, y0 + 1, () => {
    const cx = x + 0.375;
    // Four standard sculpted Burmese teak corner legs with brushed-brass foot caps
    [[x + 0.05, y0 + 0.12], [x + 0.70, y0 + 0.12], [x + 0.05, y0 + 1.88], [x + 0.70, y0 + 1.88]].forEach(([lx, ly]) => {
      box(B, 'teak', lx - 0.028, ly - 0.028, lx + 0.028, ly + 0.028, 0.018, 0.21, 0.006);
      box(B, 'brass', lx - 0.029, ly - 0.029, lx + 0.029, ly + 0.029, 0, 0.020, 0.003);
    });
    // Perimeter Burmese teak chassis rails and cross-stretchers
    box(B, 'teak', x, y0, x + 0.055, y0 + 2.0, 0.175, 0.248, 0.010);
    box(B, 'teak', x + 0.695, y0, x + 0.75, y0 + 2.0, 0.175, 0.248, 0.010);
    box(B, 'teak', x + 0.05, y0, x + 0.70, y0 + 0.06, 0.175, 0.248, 0.010);
    box(B, 'teak', x + 0.05, y0 + 1.94, x + 0.70, y0 + 2.0, 0.175, 0.248, 0.010);
    box(B, 'black', x + 0.055, y0 + 0.06, x + 0.695, y0 + 1.94, 0.185, 0.238, 0.004);
    // Reclined slatted teak backrest frame & twin angled teak support struts
    rbox(B, 'teak', cx, y0 + 0.36, 0.38, 0.415, 0.66, 0.64, 0.010, 0, 0.58);
    [-0.24, 0.24].forEach((dx) => tleg(B, 'teak', [cx + dx, y0 + 0.48, 0.23], [cx + dx, y0 + 0.26, 0.46], 0.012, 0.014));
    // Plush tailored piped mattress cushion & reclined backrest cushion (using pillowGeo firm cushion loft)
    pillow(B, 'linenW', cx, y0 + 1.28, 0.245, 0.71, 1.42, 0.125, -Math.PI / 2, 0, true);
    pillow(B, 'linenW', cx, y0 + 0.33, 0.275, 0.71, 0.66, 0.115, 0.58 - Math.PI / 2, 0, true);
    // Fluffy contoured headrest pillow & soft folded spa towel at the foot
    pillow(d, towel || 'rust', cx, y0 + 0.27, 0.44, 0.50, 0.28, 0.13, 0.58 - Math.PI / 2, 0, 'sham');
    pillow(d, towel || 'rust', cx, y0 + 1.68, 0.362, 0.52, 0.32, 0.055, -Math.PI / 2, 0, true);
  });
  const lantern = (d, x, y) => {
    box(d, 'bronze', x - 0.12, y - 0.12, x + 0.12, y + 0.12, 0, 0.03, 0.004); box(d, 'bronze', x - 0.125, y - 0.125, x + 0.125, y + 0.125, 0.44, 0.47, 0.004);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(d, 'bronze', x + a * 0.106 - 0.012, y + b * 0.106 - 0.012, x + a * 0.106 + 0.012, y + b * 0.106 + 0.012, 0.03, 0.44, 0.002));
    d.add(M.bronze, new THREE.TorusGeometry(0.05, 0.007, 8, 24), FX.M(WX(x), 0.51, WZ(y)));
    cyl(d, 'white', x, y, 0.03, 0.2, 0.045, 0.045, 18); cyl(d, 'glow', x, y, 0.2, 0.235, 0.006, 0.012, 8);
  };
  // A counter stool: a cognac leather seat on a walnut shell, a low back on the side away from the counter,
  // four slim bronze legs and a footrest ring.
  // A counter stool:
  // four tapered walnut legs splayed a little, a walnut seat with a cognac leather cushion on it, a low curved back in walnut
  // on two posts, and a brass footrest round the legs. It faces north, to the island.
  const tleg = (bt, mat, a, b, r0, r1) => {
    const p = new V3(WX(a[0]), a[2], WZ(a[1])), q = new V3(WX(b[0]), b[2], WZ(b[1])), dv = q.clone().sub(p), l = dv.length();
    const m = new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), dv.normalize()), new V3(1, 1, 1));
    bt.add(M[mat], new THREE.CylinderGeometry(r1, r0, l, 14), m);
  };
  // A backrest bent round the sitter in one piece of wood: an arc of a circle radius R, its two ends at the posts (half a
  // chord w/2 either side, at plan offset s * yEnd behind the seat's middle), t thick, from z0 to z1, its edges eased.
  const curvedBack = (bt, mat, x, y, s, w, yEnd, R, t, z0, z1) => {
    const phi = Math.asin(Math.min(0.99, w / 2 / R)), cy = s * (yEnd - R * Math.cos(phi)), N = 18, sh = new THREE.Shape();
    const P = (a, rr) => new THREE.Vector2(rr * Math.sin(a), -(cy + s * rr * Math.cos(a)));     // (u, v): plan x, minus plan y
    for (let i = 0; i <= N; i++) { const a = -phi + (2 * phi * i) / N, p = P(a, R); i ? sh.lineTo(p.x, p.y) : sh.moveTo(p.x, p.y); }
    for (let i = N; i >= 0; i--) { const a = -phi + (2 * phi * i) / N, p = P(a, R - t); sh.lineTo(p.x, p.y); }
    const e = 0.004, g = new THREE.ExtrudeGeometry(sh, { depth: z1 - z0 - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelSegments: 2 });
    bt.add(M[mat], g, new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(WX(x), z0 + e, WZ(y)));
  };
  let STOOL_BACK = null;
  const stoolBackGeo = () => {
    if (STOOL_BACK) return STOOL_BACK;
    const NU = 40, NV = 22, pos = [], idx = [], uv = [];
    for (let i = 0; i <= NU; i++) {
      const u = (i / NU) * 2 - 1, au = Math.abs(u);
      const th = u * 0.58 * Math.PI;
      const rx = 0.204, ry = 0.194;
      const cx = rx * Math.sin(th), cy = -0.012 + ry * Math.cos(th);
      const tx = rx * Math.cos(th), ty = -ry * Math.sin(th), tl = Math.hypot(tx, ty) || 1;
      const nx = -ty / tl, ny = tx / tl;
      const tipTaper = Math.pow(Math.max(0.02, 1 - Math.pow(au, 5.5)), 0.42);
      const zBot = 0.624 + 0.012 * u * u;
      const zTop = 0.908 - 0.142 * Math.pow(au, 1.55);
      const zm = 0.5 * (zBot + zTop), hh = 0.5 * (zTop - zBot) * tipTaper;
      const ht = 0.029 * Math.pow(Math.max(0.05, 1 - 0.52 * u * u), 0.35) * tipTaper;
      for (let j = 0; j <= NV; j++) {
        const phi = (j / NV) * Math.PI * 2;
        const cv = Math.cos(phi), sv = Math.sin(phi);
        const cvP = Math.sign(cv) * Math.pow(Math.abs(cv), 0.80);
        const svP = Math.sign(sv) * Math.pow(Math.abs(sv), 0.78);
        const hFrac = 0.5 * (svP + 1);
        const lean = (0.028 * (1 - 0.55 * u * u)) * hFrac;
        const seamTuck = cv > 0 ? -0.0025 * Math.exp(-u * u / 0.006) * cv : 0.003 * (1 - u * u) * (-cv);
        const radOff = cvP * ht + lean + seamTuck;
        pos.push(cx + nx * radOff, zm + svP * hh, cy + ny * radOff);
        uv.push(0.5, 0.5);
      }
    }
    for (let i = 0; i < NU; i++) {
      for (let j = 0; j < NV; j++) {
        const k = i * (NV + 1) + j;
        idx.push(k, k + NV + 1, k + 1, k + 1, k + NV + 1, k + NV + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return (STOOL_BACK = g);
  };
  const stool = (bt, x, y) => thing(x, y, () => {
    const SH = 0.61;
    // Four sculpted tapered dark-walnut legs splayed from the under-seat cradle to the floor
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) =>
      tleg(bt, 'chairWood', [x + sx * 0.205, y + sy * 0.198, 0], [x + sx * 0.162, y + sy * 0.156, SH - 0.015], 0.015, 0.025)
    );
    // Sculpted dark-walnut under-seat apron ring and cross stretcher rails
    cyl(bt, 'chairWood', x, y - 0.005, SH - 0.036, SH + 0.002, 0.214, 0.202, 36);
    rbox(bt, 'chairWood', x, y - 0.005, SH - 0.034, SH - 0.006, 0.36, 0.034, 0.005, 0.78, 0);
    rbox(bt, 'chairWood', x, y - 0.005, SH - 0.034, SH - 0.006, 0.36, 0.034, 0.005, -0.78, 0);
    // Plush tailored cognac saddle-leather seat cushion with perimeter welt piping
    cyl(bt, 'leather', x, y - 0.006, SH, SH + 0.052, 0.214, 0.208, 36);
    ball(bt, 'leather', x, y - 0.006, SH + 0.048, 0.210, 0.12, 1.01, 0.98);
    bt.add(M.leather, new THREE.TorusGeometry(0.210, 0.0075, 12, 40), FX.M(WX(x), SH + 0.005, WZ(y - 0.006), Math.PI / 2, 0, 0));
    // Sculpted wrap-around cognac saddle-leather bucket backrest shell
    bt.add(M.leather, stoolBackGeo(), FX.M(WX(x), 0, WZ(y)));
    // Continuous circular brushed-brass footrest ring with radial mounting spokes at z = 0.235 m
    const fz = 0.235;
    bt.add(M.brass, new THREE.TorusGeometry(0.188, 0.0095, 14, 48), FX.M(WX(x), fz, WZ(y), Math.PI / 2, 0, 0));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) =>
      rod(bt, 'brass', [x + sx * 0.125, y + sy * 0.122, fz], [x + sx * 0.165, y + sy * 0.160, fz], 0.0065)
    );
  });

  /* ---------- art ---------------------------------------------------------------- */
  const PAL = ['#ece4d6', '#1f1b18', '#b8452a', '#c9a15a', '#8b8674', '#d9cdb8', '#3d3a33', '#6f7a5a', '#f4efe6'];
  /*
     Paintings: oil on canvas, one series. Each is a few fields of colour, bands of a landscape or the soft
     stacked blocks of a colour field, laid on in thousands of short brush strokes. A stroke is a handful of
     bristle lines that each carry a little more or less paint, so it shows its tooth. Where two fields meet,
     strokes from both cross the line, so no edge is ruled. Then a few accents: a horizon, a sun, one gesture.
  */
  const PAINTS = [
    { bands: [[0, '#d8cebc'], [0.58, '#b8ab96']], wave: 0.005, blocks: [[0.10, 0.08, 0.56, 0.52, '#efe6d5'], [0.60, 0.08, 0.90, 0.36, '#b8562e'], [0.60, 0.40, 0.90, 0.91, '#26201b'], [0.10, 0.56, 0.56, 0.91, '#d29544']], line: [0.54, '#26201b'] },
    { bands: [[0, '#ddd6c7'], [0.52, '#8b8373'], [0.80, '#3a352e']], wave: 0.010, blocks: [[0.12, 0.09, 0.88, 0.46, '#c8bca6'], [0.12, 0.52, 0.62, 0.88, '#4e473c'], [0.66, 0.52, 0.88, 0.88, '#b89458']], line: [0.49, '#ece5d8'] },
    { bands: [[0, '#97482b']], blocks: [[0.10, 0.08, 0.90, 0.50, '#c5652f'], [0.10, 0.56, 0.90, 0.92, '#38221a']], line: [0.53, '#e6cdb5'] },
    { bands: [[0, '#2c333c'], [0.56, '#151920']], wave: 0.004, blocks: [[0.14, 0.10, 0.86, 0.50, '#38424e'], [0.18, 0.60, 0.82, 0.89, '#1c212a']], line: [0.56, '#d8d0bc'] },
    { bands: [[0, '#ece6da'], [0.60, '#d0c9bc'], [0.68, '#e9e3d6']], blocks: [[0.12, 0.10, 0.88, 0.54, '#f3ede2'], [0.16, 0.62, 0.84, 0.88, '#c5bdb0']], gesture: '#1e1b19' },
    { bands: [[0, '#d8a84e'], [0.60, '#9e5f2e'], [0.82, '#4a3223']], wave: 0.012, blocks: [[0.12, 0.09, 0.88, 0.52, '#e0b35a'], [0.12, 0.58, 0.56, 0.89, '#8c4c22'], [0.60, 0.58, 0.88, 0.89, '#382519']], line: [0.55, '#f2dfc0'] },
    { bands: [[0, '#8e8981']], blocks: [[0.12, 0.08, 0.88, 0.42, '#d9d3c5'], [0.12, 0.48, 0.88, 0.92, '#393734']], line: [0.45, '#b8965a'] },
    { bands: [[0, '#5d1d18']], blocks: [[0.1, 0.08, 0.9, 0.54, '#201413'], [0.1, 0.61, 0.9, 0.92, '#8d2a1f']] },                               // ember
    { bands: [[0, '#dcdcd6'], [0.42, '#b9c0c0'], [0.5, '#8f9897'], [0.58, '#cfc8b8'], [0.8, '#a39a88']], wave: 0.015, line: [0.5, '#eeeae0'] },   // mist (over the bedroom's chest)
    { bands: [[0, '#ddd2be'], [0.38, '#c5a46c'], [0.68, '#8d5b34'], [0.88, '#36271d']], wave: 0.022, blocks: [[0.08, 0.12, 0.46, 0.56, '#ede4d3'], [0.50, 0.12, 0.92, 0.48, '#b66836'], [0.08, 0.62, 0.60, 0.88, '#4a372a'], [0.64, 0.54, 0.92, 0.88, '#d4a359']], line: [0.58, '#241c17'], gesture: '#281f19' }, // field (the bedroom's ledge)
  ];
  const paint = (g, W, H, P, r) => {
    const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), rgbS = (c, k) => `rgb(${c.map((v) => Math.max(0, Math.min(255, Math.round(v * k)))).join(',')})`;
    const ph = r() * 6.28, jit = () => (r() - 0.5) * 0.024;
    const at = (u, v, j) => {
      let c = P.bands[0][1]; const vw = v + (P.wave || 0.008) * Math.sin(u * 7 + ph) + (P.wave || 0.008) * 0.5 * Math.sin(u * 19 + ph * 2) + (j ? jit() : 0);
      P.bands.forEach(([v0, col]) => { if (vw >= v0) c = col; });
      (P.blocks || []).forEach(([a, b, c2, d2, col]) => { const e = j ? jit() : 0; if (u > a + e && u < c2 - e && v > b + e && v < d2 - e) c = col; });
      (P.blobs || []).forEach(([x, y, rx, ry, col]) => { if (((u - x) / rx) ** 2 + ((v - y) / ry) ** 2 < 1 + (j ? jit() * 12 : 0)) c = col; });
      if (P.sun && Math.hypot((u - P.sun[0]) * W / H, v - P.sun[1]) < P.sun[2] + (j ? jit() * 0.6 : 0)) c = P.sun[3];
      return c;
    };
    // the ground, in cells, then softened
    const cs = Math.max(6, Math.round(W / 60));
    for (let y = 0; y < H; y += cs) for (let x = 0; x < W; x += cs) { g.fillStyle = at(x / W, y / H, false); g.fillRect(x, y, cs + 1, cs + 1); }
    g.save(); g.filter = `blur(${Math.round(W / 70)}px)`; g.drawImage(g.canvas, 0, 0); g.restore();
    g.lineCap = 'round';
    const bristle = (x, y, len, wid, ang, col, alpha) => {
      const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx, n = 5, c = hex(col), k0 = 0.94 + r() * 0.12;
      g.globalAlpha = alpha * (0.45 + r() * 0.55);
      g.strokeStyle = rgbS(c, k0 * (0.95 + r() * 0.1));
      g.lineWidth = Math.max(1, (wid / n) * 1.7);
      g.beginPath();
      for (let i = 0; i < n; i++) {
        const o = (i / (n - 1) - 0.5) * wid, l = len * (0.7 + r() * 0.3), s0 = (r() - 0.5) * len * 0.15;
        g.moveTo(x + nx * o - dx * (l / 2 - s0), y + ny * o - dy * (l / 2 - s0));
        g.quadraticCurveTo(x + nx * (o + wid * 0.15 * (r() - 0.5)), y + ny * (o + wid * 0.15 * (r() - 0.5)), x + nx * o + dx * (l / 2 + s0), y + ny * o + dy * (l / 2 + s0));
      }
      g.stroke();
      if (r() < 0.18) { g.globalAlpha = 0.18; g.strokeStyle = rgbS(c, 1.25); g.lineWidth = Math.max(1, wid * 0.12); g.beginPath(); g.moveTo(x + nx * wid * 0.45 - dx * len * 0.4, y + ny * wid * 0.45 - dy * len * 0.4); g.lineTo(x + nx * wid * 0.45 + dx * len * 0.4, y + ny * wid * 0.45 + dy * len * 0.4); g.stroke(); }
    };
    const N = Math.round((W * H) / 240);
    for (let i = 0; i < N; i++) {
      const u = r(), v = r(), col = at(u, v, true), big = r() < 0.25;
      bristle(u * W, v * H, W * (big ? 0.12 + r() * 0.1 : 0.04 + r() * 0.07), W * (big ? 0.03 + r() * 0.02 : 0.012 + r() * 0.018), (r() - 0.5) * 0.22 + (r() < 0.08 ? 1.57 : 0), col, 0.55 + r() * 0.4);
    }
    if (P.line) { const c = P.line[1]; for (let x = 0.08; x < 0.92; x += 0.012) bristle(x * W, (P.line[0] + Math.sin(x * 9 + ph) * 0.002) * H, W * 0.05, H * 0.006, (r() - 0.5) * 0.08, c, 0.84); }
    if (P.gesture) {
      // one sweep of a loaded brush across the canvas, along a smooth curve, running dry on the way
      const cv = new THREE.SplineCurve([[0.12, 0.55], [0.32, 0.45], [0.56, 0.5], [0.76, 0.58], [0.88, 0.5]].map(([u, v]) => new THREE.Vector2(u * W, v * H)));
      for (let t = 0; t < 1; t += 0.003) {
        const q = cv.getPoint(t), d = cv.getTangent(t);
        bristle(q.x, q.y, W * 0.04, W * (0.1 - 0.05 * t), Math.atan2(d.y, d.x), P.gesture, (1 - t * 0.6) * (r() < 0.1 + t * 0.45 ? 0.15 : 0.9));
      }
    }
    // the weave of the canvas, under everything that sits on top
    g.globalAlpha = 0.05; g.fillStyle = '#000'; for (let x = 0; x < W; x += 3) g.fillRect(x, 0, 1, H); for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);
    g.globalAlpha = 1;
  };
  const _artCache = new Map();
  const artTex = (kind, w, h, seed) => {
    const cKey = `${kind}|${w}|${h}|${seed || 0}`;
    if (_artCache.has(cKey)) return _artCache.get(cKey);
    const outTex = FX.canvasTex(w, h, (g) => {
    if (kind === 'paint') { paint(g, w, h, PAINTS[(seed || 0) % PAINTS.length], FX.rng(100 + (seed || 0))); return; }        // (0 to 6 hang in the gallery, 8 and 9 in the bedroom)
    const r = FX.rng(seed || 1);
    if (kind === 'field') {
      // Full-bleed museum-grade organic soak-stain, wet-in-wet diffusion, and palette-knife impasto on raw Belgian linen
      const G = 128, Perm = new Float32Array(G * G);
      for (let i = 0; i < G * G; i++) Perm[i] = r();
      const n2 = (x, y) => {
        const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
        const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
        const x0 = xi & 127, x1 = (x0 + 1) & 127, y0 = (yi & 127) << 7, y1 = ((yi + 1) & 127) << 7;
        const a = Perm[y0 + x0], b = Perm[y0 + x1], c = Perm[y1 + x0], d = Perm[y1 + x1];
        return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
      };
      const fbm = (x, y) => 0.54 * n2(x, y) + 0.30 * n2(x * 2.13 + 11.7, y * 2.13 + 5.3) + 0.16 * n2(x * 4.41 + 23.1, y * 4.41 + 19.8);
      const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

      const img = g.createImageData(w, h), D = img.data;
      // Stain layers: [cx, cy, rx, ry, cosA, sinA, rCol, gCol, bCol, rDeep, gDeep, bDeep, alpha, warp, freq, seed]
      const mkStain = (cx, cy, rx, ry, ang, col, deep, alpha, warp, freq, seed) => [
        cx, cy, rx, ry, Math.cos(ang), Math.sin(ang), col[0], col[1], col[2], deep[0], deep[1], deep[2], alpha, warp, freq, seed
      ];
      const stains = [
        // 1. Broad atmospheric warm parchment & raw-sienna sizing wash flowing across the linen
        mkStain(0.48, 0.46, 0.52, 0.46, -0.45, [204, 180, 146], [168, 138, 102], 0.58, 0.52, 1.9, 3.1),
        // 2. Luminous golden-ochre & warm amber mineral soak sweeping upper-right to center-left
        mkStain(0.54, 0.34, 0.40, 0.30, 0.42, [196, 140, 72], [156, 98, 40], 0.76, 0.54, 2.2, 9.4),
        // 3. Flowing Venetian terracotta & burnt-sienna organic stain (upper-left through center-right)
        mkStain(0.40, 0.40, 0.38, 0.29, -0.48, [160, 68, 38], [114, 38, 18], 0.84, 0.56, 2.4, 17.2),
        // 4. Luminous warm chalk-ivory & pale flax mineral water-bloom (interleaving organically through the center)
        mkStain(0.56, 0.48, 0.32, 0.22, -0.35, [234, 225, 208], [206, 192, 168], 0.68, 0.58, 2.7, 21.5),
        // 5. Warm rust-sienna & raw-umber organic wash (lower-right flow)
        mkStain(0.62, 0.66, 0.33, 0.25, 0.34, [146, 74, 44], [102, 42, 22], 0.76, 0.50, 2.5, 25.8),
        // 6. Deep smoked walnut-umber soak-stain (lower-left & center-bottom organic mass)
        mkStain(0.38, 0.65, 0.39, 0.28, 0.26, [62, 46, 35], [34, 23, 16], 0.88, 0.54, 2.3, 33.5),
        // 7. Fluid sumi-charcoal & espresso-slate organic core (meandering through the middle & lower-left)
        mkStain(0.43, 0.55, 0.31, 0.23, -0.38, [32, 27, 24], [16, 13, 11], 0.90, 0.58, 2.6, 42.1),
        // 8. Translucent warm sepia-ash veil bridging upper-center and left
        mkStain(0.32, 0.30, 0.28, 0.22, 0.52, [112, 92, 74], [74, 58, 44], 0.62, 0.52, 2.8, 51.6),
        // 9. Secondary warm ochre-sand mineral bloom lifting the lower-center transition
        mkStain(0.52, 0.60, 0.26, 0.19, -0.28, [208, 164, 106], [166, 118, 64], 0.64, 0.56, 3.0, 60.3),
      ];

      for (let py = 0; py < h; py++) {
        const v = py / h;
        const wy = Math.sin(py * 1.45);
        for (let px = 0; px < w; px++) {
          const u = px / w;
          const wx = Math.sin(px * 1.45);
          // Unprimed Belgian linen ground with slub weave and warm flax variation
          const lCloud = fbm(u * 2.4 + 1.2, v * 2.4 + 3.4);
          const lSlub = (wx * (0.6 + 0.5 * n2(u * 3.5, v * 48.0)) + wy * (0.6 + 0.5 * n2(u * 48.0, v * 3.5))) * 3.0;
          const lGrain = (n2(u * 85.0, v * 85.0) - 0.5) * 6.5;
          let R = 232 - lCloud * 15 + lSlub + lGrain;
          let Gc = 223 - lCloud * 17 + lSlub + lGrain;
          let B = 207 - lCloud * 19 + lSlub + lGrain;

          // Shared two-octave curl/fluid warp field for organic liquid flow
          const w1x = fbm(u * 2.1 + 4.1, v * 2.1 + 1.7) - 0.5;
          const w1y = fbm(u * 2.1 + 8.9, v * 2.1 + 6.3) - 0.5;

          for (let s = 0; s < stains.length; s++) {
            const st = stains[s];
            const wf = st[14], sd = st[15], wa = st[13];
            // Coarse bounding check before evaluating stain warp octaves
            if (Math.abs(u - st[0]) > st[2] * 1.65 + wa * 0.45 && Math.abs(v - st[1]) > st[3] * 1.65 + wa * 0.45) continue;
            const w2x = fbm(u * wf + sd, v * wf + sd * 0.7) - 0.5;
            const w2y = fbm(u * wf + sd + 5.2, v * wf + sd * 0.7 + 9.1) - 0.5;
            const uw = u + wa * (0.56 * w1x + 0.44 * w2x);
            const vw = v + wa * (0.56 * w1y + 0.44 * w2y);
            const dx = uw - st[0], dy = vw - st[1];
            const rx = (dx * st[4] - dy * st[5]) / st[2];
            const ry = (dx * st[5] + dy * st[4]) / st[3];
            const r0 = Math.hypot(rx, ry);
            if (r0 >= 1.34) continue;
            const cap = (n2(uw * 18.0 + sd, vw * 18.0 + sd) - 0.5) * 0.08;
            const d = r0 + cap;
            if (d >= 1.296) continue;

            // Variable wet-in-wet diffusion vs crisp capillary dry-linen stop along each stain's coastline
            const wetZone = sstep(0.28, 0.70, fbm(uw * 3.0 + sd * 0.4, vw * 3.0 + sd * 0.6));
            const aa = 0.016 + 0.28 * wetZone;
            if (d < 1.0 + aa) {
              const edge = 1.0 - sstep(1.0 - aa, 1.0 + aa * 0.35, d);
              // Subtle one-sided downhill capillary pooling only where the liquid hits dry linen
              const dryStop = (1.0 - wetZone) * sstep(-0.15, 0.55, dy * 2.8 + rx * 0.4);
              const dr = d - 0.95;
              const pool = Math.exp(-(dr * dr) / 0.0020) * dryStop * 0.24;
              // Rich internal mineral wash with organic pigment granulation
              const gran = fbm(uw * 6.0 + sd * 1.3, vw * 6.0 + sd * 0.9);
              const body = 0.74 + 0.26 * gran;
              const wgt = Math.min(1, (body + pool) * st[12] * edge);
              const deepMix = Math.min(1, (1.0 - gran) * 0.42 + pool * 1.05);
              const sr = st[6] + (st[9] - st[6]) * deepMix;
              const sg = st[7] + (st[10] - st[7]) * deepMix;
              const sb = st[8] + (st[11] - st[8]) * deepMix;
              const mulR = (R * sr) / 234, mulG = (Gc * sg) / 226, mulB = (B * sb) / 212;
              const Mix = s === 3 || s === 8 ? 0.72 : 0.52;
              const tgtR = mulR * (1 - Mix) + sr * Mix;
              const tgtG = mulG * (1 - Mix) + sg * Mix;
              const tgtB = mulB * (1 - Mix) + sb * Mix;
              R += (tgtR - R) * wgt;
              Gc += (tgtG - Gc) * wgt;
              B += (tgtB - B) * wgt;
            }
          }

          const idx = (py * w + px) * 4;
          D[idx] = Math.max(0, Math.min(255, R));
          D[idx + 1] = Math.max(0, Math.min(255, Gc));
          D[idx + 2] = Math.max(0, Math.min(255, B));
          D[idx + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);

      // Subtle mineral pigment spatter along the organic stain transitions
      const S = w / 768;
      for (let i = 0; i < 320; i++) {
        const sx = (0.16 + 0.68 * r()) * w, sy = (0.14 + 0.72 * r()) * h, sr = (0.5 + 1.6 * r()) * S;
        g.globalAlpha = 0.10 + 0.22 * r();
        g.fillStyle = ['#1e1915', '#8e381e', '#b87c38', '#efe6d4', '#4a3d32'][(r() * 5) | 0];
        g.beginPath(); g.arc(sx, sy, sr, 0, 6.28); g.fill();
      }
      g.globalAlpha = 1;
      return;
    }
    const m = Math.round(Math.min(w, h) * 0.085);
    g.fillStyle = '#f6f2ea'; g.fillRect(0, 0, w, h);                        // the mat
    g.save(); g.beginPath(); g.rect(m, m, w - 2 * m, h - 2 * m); g.clip();
    g.fillStyle = PAL[0]; g.fillRect(0, 0, w, h);
    const W = w - 2 * m, H = h - 2 * m;
    if (kind === 'sun') { g.fillStyle = PAL[1]; g.fillRect(m + W * 0.12, m + H * 0.08, W * 0.76, H * 0.36); g.fillStyle = PAL[2]; g.beginPath(); g.arc(w / 2, m + H * 0.7, W * 0.2, 0, 6.3); g.fill(); }
    else if (kind === 'bars') { g.fillStyle = PAL[6]; for (let k = 0; k < 7; k++) g.fillRect(m + W * 0.12, m + H * (0.1 + k * 0.105), W * 0.76, H * 0.045); g.fillStyle = PAL[3]; g.fillRect(m + W * 0.12, m + H * 0.86, W * 0.76, H * 0.04); }
    else if (kind === 'arcs') { g.strokeStyle = PAL[1]; g.lineWidth = Math.max(2, W * 0.006); for (let k = 1; k < 13; k++) { g.beginPath(); g.arc(m + W * 0.5, m + H * 0.98, W * 0.07 * k, Math.PI, 0); g.stroke(); } g.fillStyle = PAL[2]; g.beginPath(); g.arc(m + W * 0.5, m + H * 0.3, W * 0.07, 0, 6.3); g.fill(); }
    else if (kind === 'grid') { for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) { g.fillStyle = [PAL[3], PAL[5], PAL[2], PAL[4], PAL[8], PAL[6]][(r() * 6) | 0]; g.fillRect(m + W * (0.1 + i * 0.136), m + H * (0.07 + j * 0.098), W * 0.11, H * 0.075); } }
    else if (kind === 'horizon') { const bands = ['#e9dfcf', '#dccfb9', '#c9b48f', '#a9a58f', '#7f8a86', '#58656a']; bands.forEach((c, k) => { g.fillStyle = c; g.fillRect(m, m + H * (0.3 + k * 0.1), W, H * 0.12); }); g.fillStyle = '#efe7da'; g.fillRect(m, m, W, H * 0.32); g.fillStyle = PAL[2]; g.beginPath(); g.arc(m + W * 0.7, m + H * 0.26, H * 0.07, 0, 6.3); g.fill(); }
    else if (kind === 'stroke') { g.strokeStyle = PAL[1]; g.lineCap = 'round'; for (let k = 0; k < 5; k++) { g.lineWidth = W * (0.03 + r() * 0.05); g.beginPath(); const x0 = m + W * (0.15 + r() * 0.2), y0 = m + H * (0.15 + k * 0.16); g.moveTo(x0, y0); g.bezierCurveTo(x0 + W * 0.3, y0 - H * 0.1 * r(), x0 + W * 0.4, y0 + H * 0.12 * r(), x0 + W * (0.45 + r() * 0.2), y0 + H * 0.03); g.stroke(); } }
    else if (kind === 'plan') {
      g.fillStyle = '#efe9dd'; g.fillRect(m, m, W, H);
      const k = Math.min(W / 70, H / 58), ox = m + (W - 62 * k) / 2, oy = m + (H - 50 * k) / 2;
      g.strokeStyle = PAL[1]; g.lineWidth = Math.max(2, k * 0.35);
      ROOMS.forEach((rm) => { if (!rm.outdoor) g.strokeRect(ox + rm.r[0] * k, oy + rm.r[1] * k, (rm.r[2] - rm.r[0]) * k, (rm.r[3] - rm.r[1]) * k); });
      g.lineWidth = Math.max(1, k * 0.12); g.strokeRect(ox + 21 * k, oy + 8 * k, 20 * k, 24 * k); g.strokeRect(ox + 41 * k, oy + 41 * k, 21 * k, 9 * k);
      g.fillStyle = PAL[2]; g.beginPath(); g.arc(ox + 30 * k, oy + 18 * k, k * 1.2, 0, 6.3); g.fill();
    }
    // Two abstract works for the living. First a sun and a red dot, then colour fields and brushstrokes that
    // still had hard edges. Now no edge at all: paint laid on soft, through a blur.
    // veil: deep earth colours that drift into each other, a warm light breaking through near the top.
    // gesture: a pale ground, one broad sweep of a dark wash, smoke-like, and a rust bloom under it.
    else if (kind === 'veil' || kind === 'gesture') {
      const S = W / 330, blob = (x, y, rx, ry, a, col, alpha, blur) => { g.save(); g.filter = `blur(${Math.round(blur * S)}px)`; g.globalAlpha = alpha; g.fillStyle = col;
        g.beginPath(); g.ellipse(m + W * x, m + H * y, W * rx, H * ry, a, 0, 6.3); g.fill(); g.restore(); };
      if (kind === 'veil') {
        g.fillStyle = '#8a5a40'; g.fillRect(m, m, W, H);
        blob(0.5, 0.8, 0.7, 0.3, 0.1, '#2b211d', 0.6, 40); blob(0.35, 0.55, 0.45, 0.22, -0.3, '#8a3a24', 0.75, 45);
        blob(0.68, 0.42, 0.4, 0.2, 0.4, '#a14a2a', 0.6, 50); blob(0.55, 0.22, 0.5, 0.2, 0.05, '#d8a65e', 0.9, 38);
        blob(0.45, 0.16, 0.3, 0.1, 0.0, '#f3dcae', 0.75, 26); blob(0.2, 0.9, 0.3, 0.12, 0.2, '#6d5a48', 0.5, 35);
        for (let k = 0; k < 30; k++) blob(r(), r(), 0.04 + r() * 0.12, 0.02 + r() * 0.06, r() * 3, ['#3b2f29', '#b0532e', '#c79a55', '#7a4a35'][(r() * 4) | 0], 0.12, 14);
      } else {
        g.fillStyle = '#e9e1d2'; g.fillRect(m, m, W, H);
        blob(0.55, 0.45, 0.5, 0.36, -0.5, '#cdbb9a', 0.55, 50); blob(0.4, 0.7, 0.3, 0.16, 0.3, '#a4512f', 0.45, 34);
        for (let k = 0; k < 26; k++) { const t = k / 25; blob(0.15 + t * 0.7, 0.62 - Math.sin(t * 2.6) * 0.3, 0.06 + 0.05 * Math.sin(t * 3.1), 0.035, -0.6 + t, '#24201c', 0.22, 10); }
        for (let k = 0; k < 14; k++) { const t = k / 13; blob(0.3 + t * 0.5, 0.25 + t * 0.08, 0.05, 0.02, 0.2, '#4a4038', 0.15, 8); }
      }
    }
    else if (kind === 'dots') { for (let k = 0; k < 60; k++) { g.fillStyle = k % 9 ? PAL[1] : PAL[2]; g.beginPath(); g.arc(m + W * (0.08 + r() * 0.84), m + H * (0.06 + r() * 0.88), W * (0.008 + r() * 0.02), 0, 6.3); g.fill(); } }
    else if (kind === 'ochre') { g.fillStyle = PAL[3]; g.fillRect(m + W * 0.1, m + H * 0.08, W * 0.8, H * 0.4); g.fillStyle = PAL[5]; g.fillRect(m + W * 0.1, m + H * 0.52, W * 0.8, H * 0.14); g.fillStyle = PAL[7]; g.fillRect(m + W * 0.1, m + H * 0.7, W * 0.8, H * 0.22); }
    else { g.fillStyle = PAL[1]; g.fillRect(m + W * 0.1, m + H * 0.08, W * 0.8, H * 0.84); g.fillStyle = PAL[2]; g.beginPath(); g.arc(m + W * 0.5, m + H * 0.5, W * 0.16, 0, 6.3); g.fill(); }
    // canvas tooth
    g.globalAlpha = 0.07; for (let i = 0; i < 1400; i++) { g.fillStyle = i % 2 ? '#fff' : '#000'; g.fillRect(r() * w, r() * h, 2, 9); }
    g.restore();
    });
    _artCache.set(cKey, outTex);
    return outTex;
  };
  // a framed work on a wall. wall: which way the wall faces you from ('E' = on an east wall, facing west)
  const art = (zone, kind, wall, u, c, z, w, h, frame, seed) => thing(wall === 'E' || wall === 'W' ? c : u, wall === 'E' || wall === 'W' ? u : c, () => {
    const px = kind === 'paint' || kind === 'field' ? 384 : Math.round(256 * Math.min(2.4, Math.max(1, w))), tex = artTex(kind, px, Math.round((px * h) / w), seed);
    const cMat = drawable(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.84, envMapIntensity: 0.42 }), 'none', { side: THREE.FrontSide });
    // Add tactile woven Belgian linen thread relief, impasto brushstroke sheen, and gallery spotlight glow to the painted canvas
    { const before = cMat.onBeforeCompile, keyB = cMat.customProgramCacheKey;
      cMat.onBeforeCompile = (sh, r) => {
        before(sh, r);
        sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          float cLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          roughnessFactor = clamp(0.62 + 0.28 * smoothstep(0.25, 0.75, cLum), 0.52, 0.94);`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { float wvX = sin(vDrawW.z * 920.0) * cos(vDrawW.y * 920.0);
            float imp = dot(diffuseColor.rgb, vec3(0.333)) * 0.0022 + wvX * 0.00018;
            normal = normalize(normal + vec3(dFdx(imp), dFdy(imp), 0.0) * 18.0); }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          if (vDrawW.x > 13.0) {
            float pyPlan = vDrawW.z + 24.0;
            float spotC = 0.0;
            if (vDrawW.x < 15.0) {
              float pIdx = clamp(floor((pyPlan - 9.4) / 3.0), 0.0, 6.0);
              float dyS = pyPlan - (10.9 + pIdx * 3.0);
              float dzS = vDrawW.y - 1.78;
              spotC = exp(-(dyS * dyS * 1.45 + dzS * dzS * 1.15));
            } else if (vDrawW.x > 20.5 && pyPlan > 38.5) {
              float dyS = pyPlan - 39.85;
              float dzS = vDrawW.y - 1.88;
              spotC = 1.25 * exp(-(dyS * dyS * 2.2 + dzS * dzS * 1.55));
            }
            totalEmissiveRadiance += diffuseColor.rgb * vec3(1.10, 0.94, 0.72) * (0.24 * spotC);
          }`);
      };
      cMat.customProgramCacheKey = () => keyB() + '-canvasImpastoSpot2';
    }
    const m = new THREE.Mesh(mark(new THREE.PlaneGeometry(w, h), THING), cMat);
    const e = 0.054, t = 0.032, f = frame || 'walnut';
    if (wall === 'E') { m.rotation.y = -Math.PI / 2; m.position.set(WX(c - e), z, WZ(u)); }
    else if (wall === 'W') { m.rotation.y = Math.PI / 2; m.position.set(WX(c + e), z, WZ(u)); }
    else if (wall === 'N') { m.position.set(WX(u), z, WZ(c + e)); }
    else { m.rotation.y = Math.PI; m.position.set(WX(u), z, WZ(c - e)); }
    scene.add(m); own([m], zone); m.castShadow = true;
    const bt = dec(zone), s = wall === 'E' || wall === 'S' ? -1 : 1, along = wall === 'E' || wall === 'W';
    const slab = (mat, du, dz, lu, lz, a0, a1, r) => { const d0 = c + s * a0, d1 = c + s * a1;
      if (along) box(bt, mat, Math.min(d0, d1), u + du - lu / 2, Math.max(d0, d1), u + du + lu / 2, z + dz - lz / 2, z + dz + lz / 2, r);
      else box(bt, mat, u + du - lu / 2, Math.min(d0, d1), u + du + lu / 2, Math.max(d0, d1), z + dz - lz / 2, z + dz + lz / 2, r); };
    slab('bk2', 0, 0, w, h, 0.012, e - 0.002, 0.003);                                                  // raw-linen stretcher return edge
    const g = 0.014, W2 = w + 2 * g, H2 = h + 2 * g;                                                    // deep museum shadow gap round the canvas
    slab('black', 0, 0, W2 + 0.010, H2 + 0.010, 0.001, 0.016, 0.002);                                    // recessed shadow tray flush against the wall
    // inner warm brushed-brass sight-edge fillet lining the floating frame
    const tb = 0.008, Wb = W2 + 2 * tb, Hb = H2 + 2 * tb;
    const barB = (du, dz, lu, lz) => slab('brass', du, dz, lu, lz, 0.006, e + 0.006, 0.0018);
    barB(0, H2 / 2 + tb / 2, Wb, tb); barB(0, -H2 / 2 - tb / 2, Wb, tb); barB(-W2 / 2 - tb / 2, 0, tb, H2); barB(W2 / 2 + tb / 2, 0, tb, H2);
    // outer architectural floating frame moulding with crisp mitered reveal
    const bar = (du, dz, lu, lz) => slab(f, du, dz, lu, lz, 0.001, e + 0.014, 0.0035);
    bar(0, Hb / 2 + t / 2, Wb + 2 * t, t); bar(0, -Hb / 2 - t / 2, Wb + 2 * t, t); bar(-Wb / 2 - t / 2, 0, t, Hb); bar(Wb / 2 + t / 2, 0, t, Hb);
  });
  /* ---------- soft things: pillows and bedding ---------------------------------------
     A box reads as a block of foam. A pillow is plump in the middle and thin at the seam,
     and a duvet has a little life in its surface and a soft edge. */
  // (firm: a sofa's or armchair's box cushion with a vertical gusset border up to 0.34 * t, rounded welt shoulders, and a soft crown)
  // (miter: -1 or +1 to bevel one end of a backrest cushion at 45 degrees where two runs meet in a corner)
  const pillowGeo = (w, h, t, firm, cx, cy, mat, miter) => {
    const isSoft = !firm || firm === 'sham';
    const g = new THREE.BoxGeometry(w, h, t, isSoft ? 32 : 20, isSoft ? 28 : 20, isSoft ? 14 : 10), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / (w / 2), v = p.getY(i) / (h / 2), w0 = p.getZ(i) / (t / 2);
      if (isSoft) {
        // Seamless C1-continuous 3D down pillow: blends Nowell's analytical cube-to-sphere depth roll (sw) with
        // a true sewn-pillow silhouette (74% rectangular plan + 26% spherical rounding + pinched corner ears)
        // so the 12 BoxGeometry edges vanish while preserving natural down-pillow proportions and soft corner ears
        const u2 = u * u, v2 = v * v, w2 = w0 * w0;
        const su = u * Math.sqrt(Math.max(0.01, 1 - 0.5 * v2 - 0.5 * w2 + (v2 * w2) / 3));
        const sv = v * Math.sqrt(Math.max(0.01, 1 - 0.5 * u2 - 0.5 * w2 + (u2 * w2) / 3));
        const sw = w0 * Math.sqrt(Math.max(0.01, 1 - 0.5 * u2 - 0.5 * v2 + (u2 * v2) / 3));
        // Keep true pillow width/height silhouette with rounded edge wrap and soft pinched corners
        const edgeWrap = 1 - 0.065 * (1 - w2) * (1 - 0.65 * u2 * v2);
        const rx = (u * 0.74 + su * 0.26) * edgeWrap;
        const ry = (v * 0.74 + sv * 0.26) * edgeWrap;
        const rx2 = rx * rx, ry2 = ry * ry;
        const asym = (cx > 47.25 ? 1 : -1) * 0.010 * Math.sin(u * 2.4 + v * 1.9);
        // Plump lower belly & soft pinched down-pillow corner ears
        const earX = 1 + 0.032 * (1 - ry2) - 0.018 * ry * (1 - ry2) + 0.058 * u2 * v2 * (1 - 0.45 * w2) + asym;
        const earY = 1 + 0.052 * u2 * v2 * (1 - 0.45 * w2);
        const vTop = Math.max(0, ry), vBot = Math.max(0, -ry);
        const topDip = (-0.048 * Math.exp(-rx2 * 3.6) + 0.028 * Math.sin(Math.min(1, Math.abs(rx)) * Math.PI * 0.88)) * (h / 2) * Math.pow(vTop, 1.25);
        const botSag = (-0.022 * (1 - rx2) + 0.018 * rx2) * (h / 2) * Math.pow(vBot, 1.25);
        // Smooth 3D down loft across all 6 faces with gravity belly and subtle fabric gather
        const zLoft = Math.sign(sw) * Math.pow(Math.abs(sw), 0.72);
        const gravityBelly = 1 - 0.08 * ry + 0.06 * (1 - ry2);
        const centerCrease = 1 - 0.08 * Math.exp(-rx2 * 5.0) * Math.max(0, ry + 0.20);
        const pleats = 1 + 0.024 * Math.sin(rx * 6.5 + 0.4) * Math.cos(ry * 5.0 - 0.3) * (1 - 0.65 * Math.abs(sw));
        const xNew = (w / 2) * rx * earX;
        const yNew = (h / 2) * ry * earY + topDip + botSag;
        const zNew = (t / 2) * zLoft * gravityBelly * centerCrease * pleats;
        p.setXYZ(i, xNew, yNew, zNew);
      } else {
        const f = Math.pow(Math.max(0, (1 - u * u) * (1 - v * v)), 0.22);
        const pinch = 1 - 0.036 * u * u * v * v + 0.012 * (1 - w0 * w0) - 0.016 * Math.pow(Math.abs(w0), 4) * (1 - f);
        let x = p.getX(i) * pinch, y = p.getY(i) * pinch, z = p.getZ(i) * (0.68 + 0.32 * f);
        if (miter) {
          const tc = Math.max(0, Math.min(1, 0.5 * (1 + miter * u)));
          x -= miter * tc * (z + t * 0.42);
        }
        p.setXYZ(i, x, y, z);
      }
    }
    g.computeVertexNormals();
    if (isSoft) {
      // Weld normals across BoxGeometry shoulder seams so the 3D down roll shades continuously around the edges
      const nrm = g.attributes.normal, map = new Map();
      for (let i = 0; i < p.count; i++) {
        const k = `${Math.round(p.getX(i) * 2000)},${Math.round(p.getY(i) * 2000)},${Math.round(p.getZ(i) * 2000)}`;
        let b = map.get(k); if (!b) { b = [0, 0, 0, []]; map.set(k, b); }
        b[0] += nrm.getX(i); b[1] += nrm.getY(i); b[2] += nrm.getZ(i); b[3].push(i);
      }
      map.forEach((b) => {
        if (b[3].length < 2) return;
        const l = Math.hypot(b[0], b[1], b[2]) || 1, nx = b[0] / l, ny = b[1] / l, nz = b[2] / l;
        for (const i of b[3]) nrm.setXYZ(i, nx, ny, nz);
      });
    }
    const lk = window.LINTEL_HOUSE;                                       // (a room in code puts the cushion's seam in its UV, see house-looks.js)
    return (lk && lk.pillowUv(g, cx, cy, mat, t, firm === true)) || FX.uvMetres(g);
  };
  // z is what it rests on, lean tips it back toward the north (0 stands, -1.4 lies almost flat), rot turns it
  const pillow = (bt, mat, cx, cy, z, w, h, t, lean, rot, firm, miter) =>
    bt.add(M[mat], pillowGeo(w, h, t, firm, cx, cy, mat, miter), FX.M(WX(cx), z + (h / 2) * Math.cos(lean || 0) + (t / 2) * Math.abs(Math.sin(lean || 0)), WZ(cy), lean || 0, rot || 0, 0, 1, 1, 1, 'YXZ'));
  // a slab of cloth lying flat: w along x, l along y, t thick. Its top rolls gently and its edge rounds off
  const softSlab = (w, t, l, amp, seed) => {
    const g = new THREE.BoxGeometry(w, t, l, 22, 1, 22), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < 0) continue;
      const x = p.getX(i), z = p.getZ(i);
      const e = Math.min(1, (w / 2 - Math.abs(x)) / 0.1) * Math.min(1, (l / 2 - Math.abs(z)) / 0.1), es = e * e * (3 - 2 * e);
      p.setY(i, p.getY(i) - (1 - es) * t * 0.42 + es * amp * (Math.sin(x * 6.3 + seed) * Math.sin(z * 4.1 + seed * 2) + 0.6 * Math.sin(x * 2.2 + z * 5.3 + seed)));
    }
    g.computeVertexNormals();
    return FX.uvMetres(g);
  };
  const cloth = (bt, mat, cx, cy, z, w, t, l, amp, seed) => bt.add(M[mat], softSlab(w, t, l, amp == null ? 0.01 : amp, seed || 1), FX.M(WX(cx), z + t / 2, WZ(cy)));

  /* A sheet of cloth laid over a block: flat on top with a little life in it, rolling over the block's edges with
     radius r, then hanging, its corners rounded, the hanging part falling in folds that deepen on the way down.
     w across the block, l along it, hang: how far it falls past [west, east, south, north]. */
  const drapeGeo = (w, l, r, hang, amp, puff, seed) => {
    const [hW, hE, hS, hN] = hang, U = w + hW + hE, V = l + hS + hN;
    const nu = Math.max(12, Math.ceil(U / 0.024)), nv = Math.max(12, Math.ceil(V / 0.024));
    const g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position, uv = g.attributes.uv;
    const sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
    for (let iy = 0; iy <= nv; iy++) for (let ix = 0; ix <= nu; ix++) {
      const i = iy * (nu + 1) + ix, u = -(w / 2 + hW) + (ix / nu) * U, v = -(l / 2 + hN) + (iy / nv) * V;
      const dx = Math.max(0, Math.abs(u) - w / 2), dy = Math.max(0, Math.abs(v) - l / 2), e0 = Math.hypot(dx, dy);
      let e = e0;
      if (dx > 0 && dy > 0) { const hx = u < 0 ? hW : hE, hy = v < 0 ? hN : hS; e = Math.min(e0, hx > 0 && hy > 0 ? 1 / Math.hypot(dx / e0 / hx, dy / e0 / hy) : 0); }
      const a = Math.min(e / r, Math.PI / 2), out = r * Math.sin(a), down = r * (1 - Math.cos(a)) + Math.max(0, e - r * Math.PI / 2);
      const nx = e0 > 0 ? (dx / e0) * Math.sign(u) : 0, ny = e0 > 0 ? (dy / e0) * Math.sign(v) : 0;
      const along = u * Math.abs(ny) + v * Math.abs(nx);                                    // where you are along the edge it hangs from
      const fold = amp * sm((e - r * 0.45) / 0.20) * (0.42 + 1.15 * Math.min(1, down / 0.28)) * (0.55 * Math.sin(along * 7.8 + seed) + 0.32 * Math.sin(along * 17.5 + seed * 2.3) + 0.13 * Math.cos(along * 29.0 - seed));
      const baffle = puff * 0.38 * Math.abs(Math.cos(u * 7.1)) * Math.abs(Math.cos(v * 6.5));
      const top = (1 - sm(e / r)) * (puff * (0.55 * Math.sin(u * 4.8 + seed) * Math.sin(v * 4.1 + seed * 1.7) + 0.35 * Math.sin(u * 2.2 + v * 3.0 + seed)) + baffle);
      const hem = sm((e - r * 1.8) / 0.18) * 0.014 * Math.sin(along * 5.4 + seed * 3.1);
      p.setXYZ(i, Math.max(-w / 2, Math.min(w / 2, u)) + nx * (out + fold), -down + top + hem, Math.max(-l / 2, Math.min(l / 2, v)) + ny * (out + fold));
      uv.setXY(i, u, v);
    }
    g.computeVertexNormals();
    return g;
  };
  // cx, cy: the middle of the block it lies on, z: the block's top
  const drape = (bt, mat, cx, cy, z, w, l, r, hang, amp, puff, seed) => bt.add(M[mat], drapeGeo(w, l, r, hang, amp == null ? 0.012 : amp, puff == null ? 0.008 : puff, seed || 1), FX.M(WX(cx), z, WZ(cy)));

  const plinth = (bt, x, y, h, s) => box(bt, 'travBlock', x - (s || 0.26), y - (s || 0.26), x + (s || 0.26), y + (s || 0.26), 0, h, 0.008);

  const lights = [];
  let flameMat = null;
  // Flames, as quads that face the room: tongues that narrow, lean and tear off upward. One clock (FLAME_U) for every
  // fire in the house: scene.js sets it once a frame through the material it is handed back (flame).
  const FLAME_U = { uTime: { value: 0 } };
  const flameShader = () => new THREE.ShaderMaterial({
    uniforms: FLAME_U,
    vertexShader: 'attribute float aSeed; varying vec2 vUv; varying float vSeed; void main() { vUv = uv; vSeed = aSeed; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; varying vec2 vUv; varying float vSeed;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
      float fbm(vec2 p) { return 0.55 * n2(p) + 0.3 * n2(p * 2.1 + 3.7) + 0.15 * n2(p * 4.3 + 9.1); }
      void main() {
        float y = vUv.y, t = uTime * 1.15 + vSeed * 5.0;
        float sway = (fbm(vec2(y * 2.2 - t * 1.05, vSeed)) - 0.5) * 0.95 * y;
        float x = (vUv.x - 0.5) * 2.0 + sway;
        float w = pow(1.0 - y, 0.68) * (0.58 + 0.32 * fbm(vec2(vSeed * 3.1, t * 0.65)));
        float body = 1.0 - smoothstep(0.18, 1.0, abs(x) / max(w, 0.03));
        float SubTongue = 0.5 + 0.5 * sin(x * 9.5 + fbm(vec2(x * 2.4, y * 3.0 - t * 1.8)) * 4.2 + vSeed);
        float lick = fbm(vec2(x * 3.4 + vSeed * 2.0, y * 3.8 - t * 2.4)) * (0.75 + 0.25 * SubTongue);
        float f = body * smoothstep(0.18, 0.68, lick + (1.0 - y) * 0.74) * smoothstep(0.0, 0.05, y) * (1.0 - smoothstep(0.58, 1.0, y));
        float core = body * (1.0 - smoothstep(0.0, 0.42, abs(x))) * (1.0 - smoothstep(0.08, 0.52, y));
        vec3 col = mix(vec3(0.98, 0.20, 0.02), vec3(1.0, 0.76, 0.28), smoothstep(0.18, 0.82, f * (1.3 - y * 0.65)));
        col = mix(col, vec3(1.0, 0.96, 0.78), core * 0.65);
        gl_FragColor = vec4(col * f * 1.95, 1.0);
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneMinusDstAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  // A sheet of fire for a linear firebox: x along the box, y up. The height of the fire wanders along it at two scales, the
  // tongues are ridges that drift and sway, the body tears upward, the root is blue and the ends fade.
  const flameSheet = () => new THREE.ShaderMaterial({
    uniforms: FLAME_U,
    vertexShader: 'attribute float aSeed; varying vec2 vUv; varying float vSeed; void main() { vUv = uv; vSeed = aSeed; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; varying vec2 vUv; varying float vSeed;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
      float fbm(vec2 p) { return 0.55 * n2(p) + 0.3 * n2(p * 2.1 + 3.7) + 0.15 * n2(p * 4.3 + 9.1); }
      void main() {
        float t = uTime * 1.15 + vSeed * 7.0, u = vUv.x, v = vUv.y;
        float hgt = 0.3 + 0.5 * fbm(vec2(u * 6.0 + vSeed * 3.0, t * 0.5)) + 0.3 * fbm(vec2(u * 17.0 - t * 0.35, vSeed + t * 0.2));
        float sway = (fbm(vec2(u * 9.0 + vSeed, v * 2.5 - t * 1.4)) - 0.5) * 0.06 * v;
        float tongue = 0.5 + 0.5 * sin((u + sway) * 62.0 + fbm(vec2(u * 5.0, t * 0.7)) * 7.0 + vSeed);
        float y = v / max(hgt, 0.05), lick = fbm(vec2((u + sway) * 22.0, v * 4.5 - t * 2.4));
        float f = 1.0 - smoothstep(0.3, 1.0, y + (lick - 0.5) * 0.7 - (tongue - 0.5) * 0.35 * smoothstep(0.15, 0.6, y));
        f *= smoothstep(0.0, 0.05, v) * smoothstep(0.0, 0.05, u) * smoothstep(0.0, 0.05, 1.0 - u);
        vec3 col = mix(vec3(0.95, 0.2, 0.02), vec3(1.0, 0.82, 0.45), smoothstep(0.2, 0.9, f * (1.35 - y * 0.85)));
        col = mix(col, vec3(0.3, 0.45, 1.0), (1.0 - smoothstep(0.0, 0.09, v)) * 0.55);
        gl_FragColor = vec4(col * f * 1.25, 1.0);
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneMinusDstAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  // A lamp is a place where light comes from, not a light of its own: scene.js keeps four real lights and moves them
  // to whichever lamps are near the camera (see lampPool). far: from how far off it still matters (metres).
  const lamp = (zone, x, y, z, color, k, dist, fire, far) => lights.push({ l: { intensity: 0 }, zone, k, fire: fire ? 'bowl' : null, x: WX(x), y: z, z: WZ(y), color, dist: dist || 7, decay: 1.7, far });

  /* ================= the front of the house ======================================= */
  {
    // The interior still uses these metals and the same stone as the court.
    M.sconceFrame = M.sconceFrame || D(P({ color: 0x2c241e, metalness: 0.85, roughness: 0.36, envMapIntensity: 1.0 }));
    M.glowLine = M.glowLine || D(P({ color: 0x2a2018, emissive: 0xffdcae, emissiveIntensity: 1.7, roughness: 1 }));
    // The two open bays, cars and drive now share the planting in forecourt.js.
  }

  // The foyer and its garden now share a single model in foyer.js.
  // The custom room is built and shaded in living.js. Keep the full-height
  // sheers and advance the original decorative seed for the other rooms.
  {
    books(tagged(new FX.Batch()), 14.6, 12.6, -0.1, 3, 0.04);
    sprigs(tagged(new FX.Batch()), 16.05, 12.6, 0.36, 0.7, 5);
    books(tagged(new FX.Batch()), 20.0, 10.55, 0.46, 2, 0.6);
    A.cap(9.13, 10, 9.95, 15, 0, 4.55);
    colliders.push({ id: 'fire', box: new THREE.Box3(new V3(WX(9.13), 0, WZ(10)), new V3(WX(9.95), 4.5, WZ(15))) });
    curtain('living', 'v', 20.72, 15.6, 16.6, 0.02, 4.42); curtain('living', 'v', 20.72, 8.3, 9.0, 0.02, 4.42);
  }

  /* ================= kitchen and dining =============================================== */
  {
    const d = dec('kitchen');
    // K1 uses its own seed. Advance the shared sequence by the former
    // fruit and four olive shoots to leave later rooms unchanged.
    for (let i=0;i<21+4*(3+7*7);i++) R();
    {
      const {island:[x,z,w,d],fronts:[a,b,c,e]}=SerraKitchenPlan;
      colliders.push({id:'island',box:new THREE.Box3(new V3(WX(x-w/2),0,WZ(z-d/2)),new V3(WX(x+w/2),.931,WZ(z+d/2)))});
      colliders.push({id:'tall',box:new THREE.Box3(new V3(WX(a),0,WZ(b)),new V3(WX(c),3.57,WZ(e)))});
    }
    // D1 uses a private botanical seed. Preserve the three previous
    // five-shoot sequences so no later room changes arrangement.
    for(let i=0;i<3*5*(3+7*7);i++)R();
    {
      const {table:[x,z,w,depth],top,lamp:[lx,lz,h]}=SerraDiningPlan;
      colliders.push({id:'dining',box:new THREE.Box3(new V3(WX(x-w/2),0,WZ(z-depth/2)),new V3(WX(x+w/2),top,WZ(z+depth/2)))});
      lamp('kitchen',lx,lz,h,0xffdbab,1.94,6);
    }
    lamp('kitchen', 10.35, 3.55, 1.48, 0xffd296, 0.55, 3.6);             // warm task fill outside the cooking alcove
    // W1 is drawn by vault.js. Retain the light spill on adjacent rooms
    // and the dark flacon used on the dressing counter.
    M.bottle=D(new THREE.MeshPhysicalMaterial({color:0x101c15,roughness:.1,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:1.45}));
    {
      const {table:[x,z,w,depth],top}=SerraWinePlan;
      colliders.push({id:'wine',box:new THREE.Box3(new V3(WX(x-w/2),0,WZ(z-depth/2)),new V3(WX(x+w/2),top,WZ(z+depth/2)))});
      lamp('kitchen', 26.95, 0.92, 2.05, 0xffd296, 2.15, 5.2);                                 // left spotlight wash on north wine wall
      lamp('kitchen', 27.00, 4.00, 2.15, 0xffd8a4, 2.55, 5.4);                                 // middle spotlight pool on central tasting table
      lamp('kitchen', 26.95, 7.08, 2.05, 0xffd296, 2.15, 5.2);                                 // right spotlight wash on south wine wall
    }
    // The ink landscape is now on the end wall of the paired landing.
  }

  // The guest suites, office and Bedroom 3 own their procedural batches.
  {
    // C5 owns the dry side and shower in shared-bath.js.
    // O4 and the landing share their own room batch.

  }

  // P4 and S4 are batched in stone-crossing.js with the two water bodies.

  // G1 owns the entire glazed hall in gallery.js.

  // The spring and the private wing now have independent seeded batches.
  // decor is landscape as far as the drawing goes: no ink pass, shown when its zone turns real
  // (a zone written as 'patio:cut' is the patio's, and is cut with the house: see the parasols)
  Object.keys(DEC).forEach((key) => { const [zone, flag] = key.split(':'); const ms = DEC[key].build(scene); own(ms, zone); ms.forEach((m) => { if (flag === 'see') { m.userData.noPrepass = true; return; } m.userData.decor = true; if (flag === 'cut') m.userData.cutWithHouse = true; }); });
  delete B.add;                                                        // the house batch goes back to scene.js as it came
  return { lights, flame: flameMat };
};
