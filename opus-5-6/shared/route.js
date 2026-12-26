// Preserve the walk's canonical vh stops, including the front doorway and the
// living-room rest. The opening has a continuous lens path across its first three marks.
(function(host){
  const DEG=Math.PI/180;
  const KEYS = [
    { id: 'hero', t: [-.82, 0, .03], yaw: 0, pitch: 90, fov: 2.1, frame: 59.1, hold: 24, go: 115 },
    { id: 'lens', t: [-14.75, 0, -4], yaw: 0, pitch: 64, fov: 36, dist: 46, go: 90 },
    // glide in low over the forecourt, the door growing ahead
    { id: 'approach', t: [-14.75, 2.6, 2], yaw: 0, pitch: 13.6, fov: 44, dist: 12.35, go: 78 },
    { id: 'door', t: [-15, .635, 2], yaw: 0, pitch: 4.5, fov: 47, dist: 12.8, hold: 58, go: 85 },
    // rest: the entrance hall (v10's stop 01, its card hold of 150 is 64 in v11: nothing to read now)
    { id: 'hall', t: [-15, 2.14, -9.32], yaw: 0, pitch: -3.4, fov: 59, dist: 9.8, hold: 64, go: 66 },
    // Pass the maple on its open side and ease toward the guest door.
    { id: 'hallIn', focus: 4.5, t: [-19.22, 1.54, -4.52], yaw: 63, pitch: 1.5, fov: 61, dist: 2.35, go: 58 },
    { id: 'guest2Door', focus: 4.5, t: [-21.18, 1.5, -4.35], yaw: 91, pitch: 2.5, fov: 58, dist: 1.3, go: 34 },
    // The legacy guest2 key times A5, the first guest room in the walk.
    { id: 'guest2', focus: 4.5, t: [-22.94, 1.27, -3.26], yaw: 147.1, pitch: 11.0, fov: 58, dist: 1.2, hold: 50, go: 46 },
    // turn round in the doorway
    { id: 'guest2Out', focus: 4.5, t: [-19.29, 1.52, -3.9], yaw: 255.6, pitch: 1.5, fov: 58, dist: 1.2, go: 40 },
    // back through the opening into the entrance
    { id: 'hallOut', focus: 4.5, t: [-17.02, 1.54, -2.66], yaw: 298.4, pitch: 0.6, fov: 58, dist: 1.2, go: 44 },
    // facing the living room through the clear portal
    { id: 'entranceBack', focus: 4.5, t: [-15.53, 1.67, -4.08], yaw: 353.8, pitch: -1.5, fov: 58, dist: 2.5, go: 105 },
    // Keep the kitchen and subsequent bookmarks. Reuse the old travel
    // span for the right-hand bay and cross the sill at standing height.
    { id: 'salonSill', t: [-12.89, 1.08, -9.99], yaw: 331, pitch: 6, fov: 58, dist: 4, go: 88 },
    { id: 'windowSeats', t: [-10.33, .68, -12.06], yaw: 316, pitch: 8, fov: 53, dist: 5.2, hold: 52, go: 88 },
    { id: 'salonTurn', t: [-12.87, 1.02, -11.64], yaw: 389, pitch: 7, fov: 62, dist: 4, go: 82 },
    { id: 'living', t: [-17.5, 1.25, -13], yaw: 414.3, pitch: 2.3, fov: 58, dist: 8.75, hold: 48, go: 78 },
    // through the wide opening, gliding past the kitchen island to the dining table
    { id: 'kitchen', focus: 4.8, t: [-14.35, 1.53, -17.45], yaw: 366.5, pitch: 1.3, fov: 56, dist: 2.5, hold: 42, go: 70 },
    // The old target keys preserve the timing and pitch. passage() positions
    // the eye through the paired openings while leaving the room rests intact.
    { id: 'guestDoor', focus: 4.5, t: [-23.13, 1.45, -14.08], yaw: 457, pitch: 2.2, fov: 58, dist: 2.5, go: 62 },
    // timing guide for the garden, moon and twin beds
    { id: 'guestTurn', focus: 4.5, t: [-27.81, 1.25, -10.13], yaw: 516, pitch: 6.1, fov: 58, dist: 2.5, go: 48 },
    // NEW REST: guest on the north side, from the window. The door now leads to the paired landing.
    { id: 'guest', focus: 4.5, t: [-25.86, 1.26, -11.03], yaw: 629.6, pitch: 5.4, fov: 56, dist: 2.5, hold: 55, go: 64 },
    // back out through the door, looking up through the wide opening into the kitchen
    { id: 'guestOut', focus: 4.5, t: [-18.71, 1.46, -15.87], yaw: 667.3, pitch: 2.1, fov: 58, dist: 2.5, go: 52 },
    // into the kitchen's west end, turning to the media room's door
    { id: 'kitchenWest', focus: 4.5, t: [-20.01, 1.44, -17.85], yaw: 787.8, pitch: 2.4, fov: 58, dist: 2.5, go: 40 },
    // at the media room's door (a short orbit, dist 1.2, so the turns here stay inside the doorway)
    { id: 'mediaDoor', focus: 4.5, t: [-21.44, 1.51, -18.45], yaw: 801.9, pitch: 2.0, fov: 58, dist: 1.2, go: 36 },
    // The media timing stays here. The S2 rail below sets its actual eye. behind
    { id: 'media', focus: 4.5, t: [-22.808, 1.48, -19.238], yaw: 773.1, pitch: 1.0, fov: 58, dist: 1.2, hold: 50, go: 50 },
    // turn round in the doorway and walk east down the kitchen to the dining table
    { id: 'mediaOut', focus: 4.5, t: [-18.96, 1.5, -18.41], yaw: 636.4, pitch: 2.4, fov: 56, dist: 1.2, go: 64 },
    // rest: the dining room and the kitchen (v10's stop 02)
    { id: 'dining', focus: 5, t: [-11.282, 1.5, -18.428], yaw: 662.1, pitch: 1.5, fov: 56, dist: 2.5, hold: 64, go: 85 },
    // then on along the table to the wine room behind its glass, and round to the right, out to the patio
    { id: 'wine', focus: 4.6, t: [-4.953, 1.463, -19.239], yaw: 650.98, pitch: 1.72, fov: 58.7, dist: 2.5, hold: 38, go: 75 },
    // out through the sliding door: the sky arrives
    { id: 'slide', focus: 9, t: [-6.15, 1.58, -13.6], yaw: 540, pitch: 0.6, fov: 56, dist: 2, go: 70 },
    { id: 'patio', focus: 9.5, t: [-3.7, 1.76, -9.57], yaw: 582.8, pitch: -3.6, fov: 54, dist: 2.5, hold: 48, go: 88 },
    // rest: the olive court (v10's stop 03)
    { id: 'olive', focus: 5.6, t: [2.85, 2.04, -6.74], yaw: 470.1, pitch: -10.2, fov: 58, dist: 2.5, hold: 64, go: 92 },
    { id: 'turn', focus: 6, t: [10.7, 1.58, -12.0], yaw: 270, pitch: 0.5, fov: 56, dist: 2.5, go: 56 },
    // Preserve historic stop keys. The O4 rail uses the patio landing.
    // Across the patio threshold to the independent east landing
    { id: 'galIn', focus: 4.5, t: [12.5, 1.49, -15.9], yaw: 360, pitch: 1.3, fov: 58, dist: 2.5, go: 52 },
    // O4. Keep the original key names for saved tours.
    { id: 'library', focus: 4.5, t: [10.66, 1.14, -18.46], yaw: 415.3, pitch: 8.3, fov: 58, dist: 2.5, hold: 50, go: 56 },
    // Back out of the office and along the landing
    { id: 'libToStudy', focus: 4.5, t: [7.66, 1.49, -17.96], yaw: 444.7, pitch: 2.9, fov: 58, dist: 1.2, go: 36 },
    // N2. Settle on the western triptych between the two windows.
    { id: 'study', focus: 4.5, t: [6.31, 1.43, -18.79], yaw: 423.8, pitch: 4.1, fov: 58, dist: 1.0, hold: 50, go: 44 },
    // turn round in the doorway
    { id: 'studyOut', focus: 4.5, t: [8.59, 1.51, -18.25], yaw: 264.2, pitch: 2.2, fov: 58, dist: 1.0, go: 52 },
    // Through the landing to the gallery, facing south
    { id: 'libOut', focus: 4.5, t: [12.5, 1.49, -14.1], yaw: 180, pitch: 1.3, fov: 56, dist: 2.5, go: 48 },
    // the gallery: twenty metres straight down Z
    { id: 'gallery', focus: 7, t: [12.4, 1.58, -9.5], yaw: 180, pitch: 0.4, fov: 46, dist: 2.5, hold: 0, go: 155 },
    { id: 'galleryEnd', focus: 5, t: [12.48, 1.54, 7.15], yaw: 180, pitch: 0.6, fov: 54, dist: 2.5, go: 72 },
    // the master suite: in at the corner, round past the makeup vanity desk, mirror, plant, and door-side vase to the bed
    { id: 'bedIn', focus: 6, t: [15.52, 1.54, 13.78], yaw: 252, pitch: 0.4, fov: 56, dist: 2.5, go: 72 },
    // rest: the master bedroom (v10's stop 04)
    { id: 'bedroom', focus: 5.7, t: [17.23, 1.12, 11.35], yaw: 360, pitch: -2.2, fov: 48, dist: 2.5, hold: 64, go: 74 },
    // through the dressing room to the bath
    { id: 'dressDoor', focus: 4, t: [22.5, 1.58, 9.5], yaw: 270, pitch: 0.5, fov: 58, dist: 2.5, go: 48 },
    { id: 'dressMid', focus: 4.5, t: [26.3, 1.56, 9.5], yaw: 267, pitch: 1, fov: 58, dist: 2.5, go: 76 },
    { id: 'dress', focus: 4, t: [25.82, 1.5, 11.94], yaw: 200, pitch: 2, fov: 58, dist: 2.5, go: 92 },
    // just inside the door, looking across the room's diagonal: the tub against the garden glass, the vanity down the west wall
    { id: 'bath', focus: 5.75, t: [24.55, 1.26, 13.78], yaw: 132.4, pitch: 1.5, fov: 56, dist: 2.5, hold: 44, go: 32 },
    // turn left toward the open garden doorway and walk cleanly through its center
    { id: 'bathTurn', focus: 5.5, t: [26.35, 1.34, 16.65], yaw: 172, pitch: 1.8, fov: 57, dist: 2.5, go: 32 },
    { id: 'bathDoor', focus: 5.5, t: [26.20, 1.40, 19.35], yaw: 164, pitch: 2.4, fov: 58, dist: 2.5, go: 28 },
    // The east path clears the two armchairs before curving around the spring.
    { id: 'garden', focus: 5.5, t: [26.03, 1.46, 20.63], yaw: 140.9, pitch: 3.0, fov: 58, dist: 2.5, hold: 35, go: 98 },
    // View from the southern stepping stones back to the primary suite.
    { id: 'gardenHouse', focus: 9.0, t: [23.80, 1.56, 25.35], yaw: 12, pitch: 1.0, fov: 58, dist: 2.5, hold: 70, go: 76 },
    // Continue west past the spillway and the shaded pavilion.
    { id: 'gardenGazebo', focus: 9.0, t: [19.10, 1.54, 24.85], yaw: 10, pitch: 1.0, fov: 58, dist: 2.5, hold: 24, go: 68 },
    // glide past the gazebo and master bedroom wing out onto the open grass
    { id: 'wingGrass', focus: 8.5, t: [9.80, 1.46, 18.20], yaw: 50, pitch: 1.4, fov: 56, dist: 2.5, go: 60 },
    // the dry garden crossing
    { id: 'openGrass', focus: 10.0, t: [5.40, 1.44, 13.00], yaw: 54, pitch: 1.8, fov: 55, dist: 2.5, go: 64 },
    // walk west on the strip between the pool coping and the garden
    { id: 'pool', focus: 8, t: [-0.2, 1.22, 4.10], yaw: 74, pitch: 2.4, fov: 55, dist: 7.4, hold: 55, go: 90 },
    // round the pine to cross the arrival walk
    { id: 'forecourt', focus: 10.75, t: [-14.83, 1.868, 1.3], yaw: 17, pitch: -0.5, fov: 52, dist: 10.75, go: 76 },
    // Settle across from both bays with the entrance on the right.
    { id: 'front', focus: 19.6, t: [-20.33, 1.654, 5], yaw: 1.77, pitch: 4.56, fov: 46, dist: 21.2, hold: 95 },
  ];


    const K = KEYS.map((k) => {
      const frame = k.frame != null ? k.frame : k.dist * 2 * Math.tan((k.fov * DEG) / 2);
      return Object.assign({}, k, { lf: Math.log(k.fov), lfr: Math.log(frame), roll: k.roll || 0 });
    });
    let acc = 0;
    K.forEach((k) => {
      k.h0 = acc; acc += (k.hold || 0) * 0.80; k.h1 = acc;
      acc += (k.go || 0) * 0.80; k.g1 = acc;
    });
    const KEY = {};
    K.forEach((k, i) => { KEY[k.id] = i; });
    const LAST = K.length - 1;
    // All earlier bookmarks stay put. The final 18 vh hold the same
    // drawing as the first frame, including after a native End key.
    const start=K[LAST].h1;
    const RETURN={start,scan:start+24,clear:start+94,flat:start+260};
    const TRACK=RETURN.flat+18+100;

    const clamp01=x=>Math.max(0, Math.min(1,x)), smooth=x=>x*x*(3-2*x);
    function catmull(p0, p1, p2, p3, t) {
      const t2 = t * t, t3 = t2 * t;
      return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
    }
    function mapScroll(s) {
      if (s <= 0) return { idx: 0, push: 0, key: 0, phase: 'hold', f: 0 };
      for (let i = 0; i <= LAST; i++) {
        const k = K[i];
        if (s < k.h0) break;
        if (k.h1 > k.h0 && s <= k.h1) return { idx: i, push: (s - k.h0) / (k.h1 - k.h0), key: i, phase: 'hold', f: (s - k.h0) / (k.h1 - k.h0) };
      }
      let a = 0;
      for (let i = 0; i <= LAST; i++) if (K[i].hold && K[i].h1 <= s) a = i;
      if (a >= LAST) return { idx: LAST, push: 1, key: LAST, phase: 'hold', f: 1 };
      let b = a + 1;
      while (b < LAST && !K[b].hold) b++;
      const s0 = K[a].h1, s1 = K[b].h0;
      const f = clamp01((s - s0) / (s1 - s0));
      const e = 0.5 - 0.5 * Math.cos(Math.PI * f);
      const se = s0 + e * (s1 - s0);
      let i = a;
      while (i < b - 1 && se > K[i].g1) i++;
      const span = K[i].g1 - K[i].h1;
      const lf = span > 0 ? clamp01((se - K[i].h1) / span) : 1;
      return { idx: i + lf, push: 1 - smooth(clamp01(f / 0.35)), key: a, phase: 'go', f, to: b };
    }

    function sampleKeys(idx, out) {
      idx = Math.max(0, Math.min(LAST, idx || 0));
      const i = Math.min(LAST - 1, Math.floor(idx)), f = idx - i;
      const k0 = K[Math.max(0, i - 1)], k1 = K[i], k2 = K[i + 1], k3 = K[Math.min(LAST, i + 2)];
      const c = (sel) => catmull(sel(k0), sel(k1), sel(k2), sel(k3), f);
      out.tx = c((k) => k.t[0]); out.ty = c((k) => k.t[1]); out.tz = c((k) => k.t[2]);
      out.yaw = c((k) => k.yaw); out.pitch = c((k) => k.pitch); out.roll = c((k) => k.roll);
      // Curve around the gravel lip on both traversals. The width of
      // the guest opening and all its scroll stops stay fixed.
      const approach=idx-KEY.hallIn,returning=idx-KEY.guest2;
      if(approach>0&&approach<1.30)
        out.tz+=.464*smooth(clamp01(approach/.73))*smooth(clamp01((1.30-approach)/.47));
      if(returning>0&&returning<1.46)
        out.tz+=.205*smooth(clamp01(returning/.67))*smooth(clamp01((1.46-returning)/.44));
      out.lf = c((k) => k.lf); out.lfr = c((k) => k.lfr);
      return out;
    }
    // Positions are the eye in plan metres. Through this small shared
    // landing an orbit about a distant target would send the lens through
    // the pier. Pass the two real 1.10 m openings on their centrelines.
    const inSuite=[
      [1148,15.83,8.89,366],[1156,15.57,8.86,377],[1168,14.17,8.15,405],
      [1180,12.04,7.16,442],[1187,10.581,7.09,448.35],
      // Square up to the two leaves of the pine before turning south.
      [1190,10.008,7.097,449.2],[1192,9.667,7.1,450],
      [1194,9.465,7.099,453],[1196.5,9.277,7.086,460.8],
      [1205,8.46,7.01,499.1],
      [1213,8.04,7.59,534],[1221,8.02,8.83,545],[1227,7.39,9.376,541],
      [1235,5.77,9.606,526],[1243,5.389,11.812,538]
    ];
    const outSuite=[
      [1336,2.83,12.285,630],[1348,3.16,12.1,633],[1359,4.11,11.5,645],
      [1371,5.553,9.767,660],[1381,7.304,9.369,694],[1391,8.028,8.358,719],
      [1400,8.012,7.52,717],[1412,7.944,7.074,699],[1434,7.974,6.61,712],
      [1448,8.027,6.073,735],[1467,8.04,5.42,763],[1489.6,8.08,5.519,773]
    ];
    // S2. Round the east chaise, look back from the north glass and
    // return along the clear edge. Only the landing is shared with B4.
    // Walk straight through the foyer. The first turn stays on the
    // raised floor behind the south sofa. Look through both chairs
    // before tracing the edge of the pit across to the triptych.
    // Plan x,z, eye, yaw, downward pitch, vertical field and phone pan.
    const salonWalk=[
      [660,11.33,21.43,1.55,287,.7,58,-11.4],
      [671,12.28,21.971,1.56,307.4,0,59,-9.2],
      [685,13.65,21.601,1.575,334.95,-.7,60,-5.1],
      [701,14.85,20.19,1.57,354.7,1.8,60,-.7],
      [721,15.2,18.68,1.55,357,3.9,60,0],
      [740,15.24,17.36,1.512,350,5.7,60,-3],
      [756,15.27,16.55,1.47,340,6.8,59,-4],
      [774,15.364,16.04,1.396,322,8.1,56,-6],
      [799,15.676,15.754,1.313,308.6,8.5,52,-3],
      [824,16.066,15.669,1.246,307.76,8.5,49,-1],
      [850,16.551,15.66,1.222,310.73,8.47,49.5,-.55],
      [875,17.151,15.684,1.263,316,8.72,53,-.2],
      [896,17.926,15.736,1.351,331,8.41,58,.4],
      [915,18.496,15.862,1.417,353,8.21,61,3],
      [938,19.115,16.04,1.49,380,7.47,62,8],
      [963,19.548,16.12,1.562,402.12,5.93,61,14],
      [985,19.69,16.159,1.59,411.4,3.53,59,18],
      [1005,19.628,16.122,1.598,414.09,2.43,58.06,18.89],
      [1029,19.5,15.942,1.594,414.75,2.3,58,19]
    ];
    // Pass the fireplace and come round the island on its open side.
    // Preserve the westward line of travel to the two-door landing.
    // Pass the section of the sofa below the eye and approach the
    // island while looking across the stool backs toward the niche.
    // One horizon and a small forward drift through the resting view.
    const oakIsland=[
      [1059,19.24,15.713,1.578,414.64,2.18,57.92,0],
      [1072,17.85,14.906,1.502,399.1,2.11,58,0],
      [1083,16.78,12.885,1.483,383.6,2.24,58,-1],
      [1096,16.77,10.051,1.535,384.3,2.89,58.12,-2],
      [1106,17.18,8.535,1.572,395.75,4.27,55.49,-3],
      [1116,17.638,7.734,1.598,404.36,6.35,49.85,-3],
      [1125,17.756,7.416,1.614,408.16,7.395,45.1,-2],
      [1131,17.741,7.339,1.616,408.56,7.56,44.25,-1],
      [1138,17.685,7.305,1.613,408.59,7.51,44.4,0],
      [1145,17.411,7.251,1.601,410.02,7.18,45.74,1],
      [1153,16.595,7.149,1.577,414.21,6.33,49.61,1],
      [1161,15.329,7.036,1.562,422.54,4.76,54.89,1],
      [1172,13.247,7.055,1.58,437.11,2.41,56.97,2],
      [1184,11.38,7.022,1.59,449,1,56.54,0]
    ];
    const cinema=[
      [1391,8.028,8.358,1.53,719,2,58,0],
      [1400,8.012,7.52,1.53,720,2,58,0],
      [1414,8.015,6.481,1.526,729,3,59,0],
      [1426,7.968,5.163,1.499,751,4.4,61,5],
      [1441,7.485,3.48,1.418,790,6.6,65,7],
      [1456,7.033,1.757,1.383,830,6.6,67,4],
      [1469,6.446,.877,1.635,858,7.3,66,2],
      [1486,5.972,.496,1.716,875.64,10.59,65.1,3],
      [1497,5.813,.459,1.728,876.21,11.12,64.7,4],
      [1518,5.674,.534,1.742,876.76,11.44,64.53,5],
      [1528,5.833,.739,1.732,880.07,11.45,64.4,6],
      [1539,6.618,1.701,1.536,888,5.33,64,3],
      [1550,7.499,3.578,1.528,903,3.9,62,3],
      [1561,7.938,5.489,1.537,916,2.9,59,5],
      [1568,8.089,6.603,1.53,940,2.2,58,10],
      [1573,8.609,7.071,1.519,965,2.2,57,10],
      [1580,10.17,7.094,1.514,990,2.2,57,2],
      [1590,13.035,6.699,1.53,1001,2.3,56,0],
      [1600,15.16,6.63,1.53,1015,2.4,56,0]
    ];
    // Follow the free strip along the south side, settle at the east
    // end looking back at K1, then let the wine display enter from the right.
    const dining=[
      [1581,10.44,7.065,1.515,-88,2.21,57,2],
      [1591,13.278,6.733,1.538,-78.1,2.4,56,1],
      [1599,15.624,6.599,1.549,-69,2.75,55.9,3],
      [1609,18.231,6.748,1.524,-48,4.25,56,2],
      [1618,20.68,6.941,1.563,-9,6.84,60.9,-1],
      [1626,22.581,7.23,1.624,24,6.54,60.12,-6],
      [1634,23.82,7.213,1.519,44.016,5.21,58.68,-4],
      [1646,24.531,7.044,1.469,52.93,4.23,57.91,-8],
      [1654,24.566,7.009,1.466,53.19,4.15,57.99,-8],
      [1666,24.247,6.996,1.492,49.372,4.91,58.32,-7],
      [1675,23.654,7.019,1.562,37.028,5.7,58.37,-5],
      [1684,23.038,6.705,1.54,12.979,6.375,58.6,1],
      [1695,22.598,6.327,1.519,-27.52,3.56,59.91,0],
      [1708,22.372,6.049,1.519,-54.3,1.6,58,0],
      [1721,22.303,5.809,1.515,-62,1.53,57.83,0],
      [1734,22.35,5.59,1.51,-69,1.5,58,0]
    ];
    // Both tracks use the original stops. Positions describe eyes on dry
    // ground, with a final column for the portrait pan around that eye.
    // Time, x, z, height, heading, pitch, field of view, portrait offset.
    const crossing=[
      [1812,23.94,8.91,1.59,541,1,56,0],
      [1831,23.76,10.43,1.58,553,3,57,0],
      [1850,22.61,11.83,1.58,578,4,61,1],
      [1875,22.03,13.14,1.54,596,6.7,64,2],
      [1896,21.96,13.77,1.51,604,7.3,65,7],
      [1924,21.91,14.63,1.44,601,10,64,10],
      [1940,21.82,16.84,1.535,594,10,62,14],
      [1954,21.87,19.45,1.40,600,11,65,9],
      [1966,22.57,21.36,1.46,642,11,67,4],
      [1980,24.21,22.49,1.44,683,10,65,0],
      [1996,25.34,22.67,1.4,701,10.4,62,3],
      [2021,25.78,22.51,1.314,703,9.15,58,-7],
      [2035,25.98,22.06,1.26,696,12.5,57,-6],
      [2046,26.23,21.48,1.14,677,20,56,-3],
      [2054,27.17,22.033,1.32,673,17.8,59,0],
      [2071,30.88,22.31,1.49,694,11,59,0],
      [2087,35.71,22.21,1.55,714,7,58,0],
      [2098,38.51,21.61,1.57,719,4,58,0],
      // The continuous glass wall sends the walk to the head of the gallery.
      [2112,39.12,17.24,1.56,710,2,59,0],
      [2126,39.28,12.538,1.546,712,3,60,-2],
      [2135,39.97,9.103,1.529,706,2,61,-4],
      [2140,40.086,7.998,1.524,710,2.9,63,-4],
      [2147,40.408,7.147,1.512,655,3.4,65,-2],
      [2155,41.59,7.054,1.49,685,3.8,61,1],
      [2165,42.724,7.044,1.48,715,4.3,64,1],
      [2174,42.91,6.345,1.456,735,4.48,65,3],
      [2181,42.871,5.754,1.422,748,5.8,64,6],
      [2194,42.631,5.393,1.37,751,6.83,67,7],
      [2206,42.62,5.551,1.31,748,5.4,69,7],
      [2220,42.655,5.742,1.303,742,3.7,69,10],
      [2226.4,42.649,5.749,1.298,741.3,3.42,69,10],
      [2240,42.617,5.727,1.312,743,3.46,69,9],
      [2251,42.566,5.69,1.342,758,6.52,67,4],
      [2261,42.784,5.839,1.424,781,6.08,64,1],
      [2268,42.926,6.437,1.504,802,4.2,66,0],
      [2277,42.126,7.047,1.52,809,2.7,61,0],
      [2286,40.129,7.083,1.523,810,2.3,60,0],
      [2296,38.067,7.054,1.507,808,3.4,61,0],
      [2304,36.821,7.051,1.422,798,4.43,61,1],
      [2311,35.732,6.608,1.38,788,4.5,61,1],
      [2318,34.898,5.604,1.307,793.68,3.33,64,2],
      [2327,35.006,4.413,1.233,805.26,1.33,65.3,1],
      [2340,35.086,4.026,1.213,809.78,.23,65.83,0],
      [2356,35.073,3.997,1.206,810.035,.22,65.67,0],
      // N2. Keep the bed rest. Turn across the garden from the clear
      // aisle at the foot of the bench, then pass the partition on the right.
      [2361,35.046,4.017,1.224,807.18,.41,65.84,0],
      [2368,34.651,4.103,1.309,783.33,.71,67,1],
      [2375,33.826,4.067,1.447,736.55,.62,68.7,2],
      [2382,33.054,3.963,1.542,679.42,-.37,71,1],
      [2389,32.817,4.025,1.56,637.9,-1.32,73,0],
      [2392,32.868,4.183,1.558,639.94,-1.1,72.8,0],
      [2397,33.503,5.129,1.514,650.53,.74,69,0],
      [2402,34.828,6.664,1.491,651.72,2.7,64,0],
      [2408,37.28,7.074,1.52,637.25,3.2,61,0],
      [2416,38.65,7.062,1.55,631,2.3,62,0],
      [2430,41.94,7.023,1.55,596,2,62,-1],
      [2441,42.491,7.43,1.54,548,1.9,61,-1],
      [2455,42.429,8.29,1.522,540,1.5,58,0],
      [2475.2,42.418,8.62,1.541,540.88,.31,61.9,1],
      [2491,42.363,10.715,1.535,545.2,.47,54,7],
      [2504,42.292,12.736,1.551,547.5,.55,53,9],
      [2518,42.316,15.6,1.557,542.8,.72,53,4],
      [2532,42.31,18.875,1.564,546.6,1.1,54,7],
      [2547,42.382,22.509,1.568,543.3,1.42,53,5],
      [2558,42.437,24.92,1.577,539.8,1.31,52,2],
      [2566,42.474,26.63,1.59,543,1,52,0]
    ];
    const swim=[
      // Round the south end of the pergola. Let the bend lead the eye to
      // the three stones before turning north to the pool.
      [3350,49.132,49.834,1.512,25,2.43,56,0],
      [3366,47.469,49.761,1.517,26,2.53,58,1],
      [3381,45.053,49.467,1.541,30,2.53,59,0],
      [3391,42.305,48.47,1.562,30,3.08,60,-2],
      [3401,40.501,45.156,1.551,42,4.23,61,-1],
      [3410,40.28,41.457,1.529,65.74,4.17,62,1],
      [3416,40.338,38.879,1.48,88.13,4.5,61,2.4],
      [3420,40.39,38.39,1.46,94.78,4.65,60,2.6],
      [3427,39.772,38.39,1.433,95.1,6.36,59,2],
      [3435,37.69,38.575,1.396,96.8,9.13,57,-1],
      [3445,34.192,39.508,1.475,91.69,10.77,56,0],
      [3453,31.232,39.741,1.62,64.32,9.09,58,1.5],
      [3461,30.673,37.373,1.629,30.85,8.46,60,0],
      // Follow the dogleg of the stepping stones between the two maples.
      [3471,28.43,35.46,1.562,11,6.82,59,-4],
      [3482,26.89,34.04,1.528,-15,6.47,58,0],
      [3494,25.66,32.41,1.48,-37,7.45,57,3],
      [3506,25.43,31.37,1.43,-54,9.1,56,4],
      [3524,24.53,31.24,1.32,-62,10.8,55,4],
      [3546,23.06,31.19,1.31,-65,10.1,55,4],
      [3561,22.38,31.63,1.446,-52,6.8,55,2],
      [3577,21.84,33.29,1.556,-21,3.9,55,0],
      [3591,20.67,34.98,1.58,9,1.6,54,0],
      [3603,18.88,35.71,1.606,23,.55,53,0],
      [3618.4,16.605,36.27,1.68,18.5,.49,53,-3],
      // Pass the axis of the red door before opening the frame to the west.
      [3632,14.827,37.82,1.792,10.5,1.28,54,-4],
      [3648,13.084,39.99,2.04,5.93,2.43,54,-2],
      [3666,11.747,42.81,2.433,4.1,3.36,52,0],
      [3685,10.84,45.94,2.847,2.74,4.19,50,0],
      [3708,10.419,49.031,3.205,1.96,4.55,47.48,0],
      [3738,10.35,51,3.41,1.77,4.56,46,0],
      [3755.2,10.35,51,3.41,1.77,4.56,46,0]
    ];
    // Leave the gallery through the centre of its existing opening.
    // Travel straight through the portal, then pan from chaise to desk to bed.
    // Walk round the foot of the platform, then cross the east jamb.
    const autumn=[
      [2566,42.474,26.63,1.59,183,1,52,0],
      [2580,42.49,29.433,1.58,180.5,1.7,54,0],
      [2592,42.5,32.29,1.554,180,2.6,57,0],
      [2604,42.5,34.38,1.527,183,3.1,61,0],
      [2617,42.58,35.62,1.492,201,3.9,64,1],
      [2630,42.757,36.353,1.426,233,4.3,66,2],
      [2646,43.061,37.078,1.394,267,4.1,66,1],
      [2662,43.68,37.87,1.376,295,3.4,65,2],
      [2677,44.535,38.373,1.39,319,2.4,63,1],
      [2696,46.08,38.632,1.402,345,1.42,61,0],
      [2715,47.174,38.734,1.405,359.42,.4,60,0],
      [2740,47.21,38.697,1.394,359.91,.41,59.2,0],
      [2766,47.25,38.627,1.395,360.12,.52,59.3,0],
      [2781,47.581,38.55,1.417,356.27,.68,59,-1],
      [2795,48.395,38.225,1.45,348.4,1.33,58.6,-3],
      [2808,48.942,37.248,1.484,342.69,2.26,57.57,-3],
      [2820,49.392,35.71,1.512,338.15,2.49,58.27,-2],
      [2831,49.861,34.45,1.546,317.2,1.47,58.81,-1],
      [2842,50.347,33.749,1.597,282.2,.88,59,0],
      [2853,51.215,33.506,1.552,270,.79,60,0],
      [2874,51.797,33.47,1.49,271.33,1.15,60.4,1],
      [2896,52.285,33.494,1.463,271.8,1.46,60,.84],
      [2924,53.271,33.505,1.417,270,1.45,58.3,0],
      [2937,53.65,33.521,1.473,268,1.36,59,-1],
      [2948,54.718,33.531,1.481,253,2,60,-3],
      [2958,55.672,33.563,1.487,217,2.18,60,-5],
      [2968,56.126,34.419,1.471,170,1.714,59,-2],
      [2980,56.337,35.624,1.371,135,1.593,56,0],
      [2995,56.42,36.038,1.391,129.01,2.184,57,0],
      [3015.2,56.366,36.126,1.394,128.721,2.044,57,4],
      [3034,56.284,36.169,1.382,128.717,2.18,57,4],
      [3045,56.278,36.429,1.371,132.473,2.516,56,5],
      [3058,56.439,37.482,1.407,158.423,2.72,57,1],
      [3070,56.535,39.433,1.484,174.076,2.27,57,0],
      [3082,56.645,41.091,1.515,166.21,2.541,58,0],
      [3093,56.965,42.17,1.476,160,4.7,59,-2],
      [3104,57.735,42.895,1.39,144,6.7,58,-3],
      [3120.4,58.643,43.54,1.263,125.81,6.15,55,-1],
      [3136,59.341,44.155,1.242,114.3,6.31,56,0],
      [3150,60.364,44.65,1.286,103.1,6.8,56,0],
      [3164,60.665,46.633,1.263,89,6.4,55,1],
      [3178,60.756,49.117,1.292,64,5.16,54,3],
      [3189,59.478,50.487,1.342,42,4.12,53,4],
      [3203,57.022,51.862,1.422,21,2.816,51,4],
      [3220,54.441,51.918,1.386,3.21,1.395,46.1,5.31],
      [3230,54.258,51.945,1.368,2.81,1.311,45.56,5.4],
      [3252,54.187,51.896,1.362,2.89,1.361,45.48,5.57],
      [3272,54.331,51.472,1.359,6,3.14,49,7],
      [3293,53.611,50.21,1.109,14.9,5.76,52,5],
      [3307,52.627,49.762,1.216,7.3,4.832,53.4,3],
      [3321,50.736,49.819,1.384,9,2.2,55,1],
      [3330,49.86,49.805,1.431,18.58,1.968,56.1,0],
      [3350,49.132,49.834,1.512,25,2.43,56,0],
      [3370,47.553,49.644,1.49,27,2.75,58,0],
      [3382,45.67,49.684,1.535,30.27,2.64,59,0],
      [3395,41.4,47.659,1.544,33.37,3.29,60,0],
      [3409,40.29,41.819,1.53,61,4.34,62,0]
    ];
    // B4. Cross the landing jamb before panning right to the garden.
    // Take in the south wall and its moon from the central aisle. The
    // bathroom stays closed here. Ease back between the two seats and
    // drift along the glass before the north wall and the return.
    const indigo=[
      [1206,8.388,7.046,1.55,503.68,1.6,61.18,0],
      [1213,8.04,7.59,1.542,528,2.48,58.16,-3],
      [1218,8.044,8.36,1.532,521.6,3.02,58,-5],
      [1222,7.958,8.964,1.526,507.5,3.64,59,-4],
      [1227,7.39,9.376,1.518,487.5,3.14,59,-7],
      [1235,6.16,9.78,1.5,473,1.63,57,-9.6],
      [1242,5.48,9.989,1.477,472.5,2.54,57.5,-8.1],
      [1249,4.979,10.535,1.442,480,3.92,59,-3.45],
      [1256,4.44,11.223,1.43,504,5,60,1],
      [1262,4.564,11.635,1.43,531.5,4.27,59,0],
      [1269,5.135,11.695,1.455,554,1.27,56,-4],
      [1274,5.302,11.659,1.476,563,0.4,55,-6],
      [1280,4.688,11.681,1.49,580,0.59,56,-6],
      [1289,3.143,11.772,1.515,611,1.74,55.6,-4],
      [1297,2.307,11.876,1.551,624.82,2.17,57.54,-1.8],
      [1304,1.995,11.953,1.556,627.36,2.25,57.8,-1.16],
      [1313,2.048,12.027,1.528,628.18,2.29,57.1,-1.08],
      [1325,2.241,12.155,1.472,629.02,2.32,56.5,-.74],
      [1331,2.443,12.217,1.455,630,2.1,55.5,-.6],
      [1336,2.645,12.288,1.45,632.5,2,54.6,0],
      [1346,3.168,12.273,1.449,648,1.6,54,2],
      [1356,3.591,11.707,1.463,672,1.53,56,2],
      [1363,4.33,10.868,1.487,679,2.8,57,2],
      [1371,5.553,9.767,1.509,682,4.1,57,1],
      [1381,7.304,9.369,1.528,694,3.3,57,0],
      [1391,8.028,8.358,1.546,719,2.42,57.8,0]
    ];
    function roomRail(s,c,aspect,rail){
      const finish=rail===swim?smooth(clamp01((s-3622)/116)):0;
      let i=0;
      while(i+2<rail.length&&s>=rail[i+1][0])i++;
      const p=rail[Math.max(i-1,0)],a=rail[i],b=rail[i+1],q=rail[Math.min(i+2,rail.length-1)];
      const h=b[0]-a[0],u=clamp01((s-a[0])/h);
      function sample(j){
        // Zero both tangents during the closing hold, including a reverse scroll.
        const m=rail===swim&&a[0]>=3738?0:(b[j]-p[j])/(b[0]-p[0]);
        const n=rail===swim&&b[0]>=3738?0:(q[j]-a[j])/(q[0]-a[0]);
        return a[j]+smooth(u)*(b[j]-a[j])+h*u*(1-u)*((1-u)*m-u*n);
      }
      const w=smooth(clamp01((s-rail[0][0])/15))*(rail===swim?1:smooth(clamp01((rail.at(-1)[0]-s)/14)));
      const d=Math.exp(c.lfr)/(2*Math.tan(Math.exp(c.lf)*DEG*.5));
      const dx=d*Math.cos(c.pitch*DEG),px=c.tx+dx*Math.sin(c.yaw*DEG),
        py=c.ty+d*Math.sin(c.pitch*DEG),pz=c.tz+dx*Math.cos(c.yaw*DEG);
      const portrait=1-smooth(clamp01((aspect-.49)/.58));
      const target=sample(4)+sample(7)*portrait;
      // Unwrap the return at 360 so the hall never takes the long turn.
      const yaw=c.yaw+360*Math.round((target-c.yaw)/360);
      c.yaw=yaw+w*(target-yaw);
      // Match the foreground move and the phone lens to the rest shot.
      const settle=rail===salonWalk?smooth(clamp01((s-948)/57)):0;
      c.pitch+=w*(sample(5)+4*portrait*(1-finish)*(1-settle)-c.pitch);
      // The general mobile lens compensates vertically. Give the last
      // composition enough horizontal room for both wings as well.
      const narrow=clamp01((1.48-aspect)/1.03);
      // A narrow phone crops both sling chairs. Open the lens while
      // both are in view and keep the same physical aisle on all screens.
      const seats=rail===salonWalk?smooth(clamp01((s-750)/62))*(1-smooth(clamp01((s-868)/58))):0;
      const bayWidth=seats*(portrait*10.8+3.1*clamp01((.47-aspect)/.1));
      // The narrow view follows the tap toward the cabinets. Keep both
      // sides of the sink in frame with the same position in plan.
      const ash=rail===oakIsland?smooth(clamp01((s-1099)/29))*(1-smooth(clamp01((s-1141)/36))):0;
      const islandWidth=ash*narrow*16;
      // Give portrait phones room for both bed feet and the garden seats.
      const twinWidth=rail===indigo?11*narrow*smooth(clamp01((s-1216)/15))*(1-smooth(clamp01((s-1341)/26))):0;
      const suiteWidth=rail===autumn?13*narrow*smooth(clamp01((s-2592)/30))*(1-smooth(clamp01((s-2770)/34))):0;
      c.lf+=w*(Math.log(sample(6)+suiteWidth+bayWidth+islandWidth+twinWidth-portrait*4*(1-settle)+finish*(portrait*4+12*narrow))-c.lf);
      const distance=d+(3.36-d)*w;
      c.lfr=Math.log(2*distance*Math.tan(Math.exp(c.lf)*DEG*.5));
      const forward=distance*Math.cos(c.pitch*DEG);
      c.tx=px+w*(sample(1)-30-px)-forward*Math.sin(c.yaw*DEG);
      c.tz=pz+w*(sample(2)+finish*5.82*narrow-24-pz)-forward*Math.cos(c.yaw*DEG);
      c.ty=py+w*(sample(3)+finish*.744*narrow-py)-distance*Math.sin(c.pitch*DEG);
    }
    // A5, the first suite off the foyer. Start the left pan at the jamb.
    // Pass the bed on the north, then turn right from the tea chairs.
    // Keep yaw unwrapped all the way back into the hall, even on rewind.
    const guestWalk=[
      [450,15.216,20.839,1.783,31,-1,61,0],
      [465,13.09,20.439,1.625,61,1,60,0],
      [478,11.032,20.105,1.557,77,2.3,59,0],
      [485,9.86,19.79,1.54,86,3.6,61,0],
      [490,9.035,19.616,1.531,94,4.8,64,3],
      [496,8.125,19.43,1.465,115,6.8,70,10],
      [501,7.51,19.30,1.431,130,7.4,70,7],
      [508,6.49,19.216,1.408,157,7.1,66,3],
      [515,5.28,19.29,1.382,177.5,5.9,61,1],
      [518,4.88,19.41,1.38,178,5.7,61,0],
      [525,4.852,19.59,1.397,156,7,66,0],
      [534,4.813,20.224,1.401,112,8.7,65,-3],
      [540,4.716,20.73,1.391,90,7.1,61,0],
      [545,4.541,20.861,1.395,75,8.2,62,0],
      [551,4.437,20.636,1.414,40,8.6,65,0],
      [555,4.422,20.214,1.446,17,7.6,66,0],
      [561,5.145,19.371,1.487,0,6,64,3],
      // Clear the writing chair and the open oak leaf, then square up
      // to the south opening of C5. The other bedroom stays private.
      [567,5.979,18.385,1.512,24,5.7,62,2],
      [574,5.61,17.315,1.506,56,6.4,62,2],
      [578,4.957,16.828,1.479,69,6.3,63,0],
      [581,4.441,16.775,1.46,59,6.8,65.2,6.6],
      [585,4.175,17.065,1.367,41.96,5.91,73.2,16.3],
      [588,3.966,17.049,1.349,34.75,5.62,71.86,11.9],
      [594,3.434,16.988,1.324,6.53,5.29,64.46,4.45],
      [597,3.31,16.946,1.314,0,5.14,62.25,0],
      // Turn toward the open door from the vanity. Cross the same clear
      // centreline facing out, then let the dresser lead back to the hall.
      [600,3.184,16.911,1.333,-14,5.46,63,0],
      [605,3.135,16.813,1.389,-45,6.1,65,0],
      [610,3.621,16.746,1.442,-74,6.25,64,0],
      [615,4.547,16.756,1.479,-99,6.44,62,0],
      [620,5.735,17.46,1.503,-130,6.52,65,-2],
      [626,6.678,18.699,1.473,-143,6.18,64,-2],
      [631,7.831,19.39,1.449,-133,5.3,63,-1],
      [635,8.875,19.655,1.488,-116,3.76,60,0],
      [642,9.63,20.05,1.56,-102.75,1.37,58,0]
    ];
    function passage(s,c,aspect){
      if(s>RETURN.start)return host.SerraLens.depart(s-RETURN.start,aspect,c);
      originalPassage(s,c,aspect);
      if(s>450&&s<642)roomRail(s,c,aspect,guestWalk);
      if(s>2566&&s<3409)roomRail(s,c,aspect,autumn);
      if(s>660&&s<1029)roomRail(s,c,aspect,salonWalk);
      if(s>1059&&s<1184)roomRail(s,c,aspect,oakIsland);
      if(s>1206&&s<1391)roomRail(s,c,aspect,indigo);
      if(s>1391&&s<1600)roomRail(s,c,aspect,cinema);
      if(s>1581&&s<1734)roomRail(s,c,aspect,dining);
    }
    function originalPassage(s,c,aspect){
      if(s>1812&&s<2566)return roomRail(s,c,aspect,crossing);
      if(s>3350)return roomRail(s,c,aspect,swim);
      const path=s>=1148&&s<1243?inSuite:s>=1336&&s<1418?outSuite:null;
      const portrait=1-smooth(clamp01((aspect-.47)/.6));
      // At the living rest the eye stays fixed. Portrait follows the maple
      // and artwork first, then reveals the teapot and the stools on exit.
      const rest=smooth(clamp01((s-957)/49))*(1-smooth(clamp01((s-1053)/42)));
      if(!path&&!rest)return;
      const d=Math.exp(c.lfr)/(2*Math.tan(Math.exp(c.lf)*DEG*.5));
      const len=d*Math.cos(c.pitch*DEG);
      let x=c.tx+len*Math.sin(c.yaw*DEG)+30,z=c.tz+len*Math.cos(c.yaw*DEG)+24;
      if(path){
        let i=0;
        while(i+2<path.length&&s>=path[i+1][0])i++;
        const p=path[Math.max(0,i-1)],a=path[i],b=path[i+1],q=path[Math.min(path.length-1,i+2)];
        const h=b[0]-a[0],u=(s-a[0])/h,blend=smooth(u);
        function v(j){
          const m=(b[j]-p[j])/(b[0]-p[0]),n=(q[j]-a[j])/(q[0]-a[0]);
          return a[j]+blend*(b[j]-a[j])+h*u*(1-u)*((1-u)*m-u*n);
        }
        const w=smooth(clamp01((s-path[0][0])/11))*smooth(clamp01((path[path.length-1][0]-s)/12));
        x+=w*(v(1)-x);z+=w*(v(2)-z);c.yaw+=w*(v(3)-c.yaw);
      }else if(portrait){
        c.yaw+=portrait*rest*(19-16*smooth(clamp01((s-1022)/37)));
      }
      if(s>1176&&s<1214){
        // Keep the floor and the ceiling in view on a wide screen.
        // Use the same eye on every device and leave the physical door clear.
        const weight=smooth(clamp01((s-1176)/16))*smooth(clamp01((1214-s)/20));
        const y=c.ty+d*Math.sin(c.pitch*DEG);
        const width=smooth(clamp01((aspect-.84)/.58));
        c.pitch+=weight*(.89-c.pitch);
        c.lf+=weight*(Math.log(55.3+12.5*width)-c.lf);
        c.lfr=Math.log(2*d*Math.tan(Math.exp(c.lf)*DEG*.5));
        c.ty=y-d*Math.sin(c.pitch*DEG);
        const reach=d*Math.cos(c.pitch*DEG);
        c.tx=x-30-reach*Math.sin(c.yaw*DEG);c.tz=z-24-reach*Math.cos(c.yaw*DEG);
        return;
      }
      c.tx=x-30-len*Math.sin(c.yaw*DEG);c.tz=z-24-len*Math.cos(c.yaw*DEG);
    }
    host.SerraRoute={K,KEY,LAST,TRACK,RETURN,mapScroll,sampleKeys,passage};
})(globalThis);
