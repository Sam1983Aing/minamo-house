// Reuse the fitted sleeves, lapels, collars and hanger curves of the house.
// Bake each in metres into the same cloth batch as the folded towels.
globalThis.SerraTailor=function(batch,compact){
    const {K}=SerraInterior,WX=x=>x,WZ=z=>z;
    const FX={rng:SerraEntry.random,M:(x,y,z,a=0,b=0,c=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(a,b,c)).scale(new THREE.Vector3(sx,sy,sz)).setPosition(x,y,z),
      mul:(a,b)=>new THREE.Matrix4().multiplyMatrices(a,b)};
    const M={brass:K.brass,inkObj:K.metal,cotton:K.white,walnut:K.cedar,fabric:K.cloth};
    const V = THREE.Vector3;
    // a mesh from a grid of points fn(u, v), u and v from 0 to 1, wrap: v closes into a ring. Turned to face outward (from its
    // middle, or along dir for a flat piece)
    const outward = (g, dir) => {
      g.computeVertexNormals();
      const p = g.attributes.position, n = g.attributes.normal; let cx = 0, cy = 0, cz = 0, s = 0;
      for (let i = 0; i < p.count; i++) { cx += p.getX(i); cy += p.getY(i); cz += p.getZ(i); }
      cx /= p.count; cy /= p.count; cz /= p.count;
      for (let i = 0; i < p.count; i++) s += dir ? n.getX(i) * dir[0] + n.getY(i) * dir[1] + n.getZ(i) * dir[2] : (p.getX(i) - cx) * n.getX(i) + (p.getY(i) - cy) * n.getY(i) + (p.getZ(i) - cz) * n.getZ(i);
      if (s < 0) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } g.index.needsUpdate = true; g.computeVertexNormals(); }
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.count * 2), 2));
      return g;
    };
    const grid = (nu, nv, fn, wrap, dir) => {
      const row = wrap ? nv : nv + 1, pos = [], idx = [];
      for (let i = 0; i <= nu; i++) for (let j = 0; j < row; j++) pos.push(...fn(i / nu, j / nv));
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * row + j, b = a + row, a1 = i * row + (j + 1) % row, b1 = a1 + row; idx.push(a, b, a1, b, b1, a1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      return outward(g, dir);
    };
    // a box with every edge rounded to r and its points spread over the rounding (bevelBox keeps them in a thin strip): soft things
    const softBox = (w, h, dd, r, nx, ny, nz) => {
      r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, dd / 2 - 1e-4);
      const g = new THREE.BoxGeometry(w, h, dd, nx || 6, ny || 4, nz || 5), p = g.attributes.position, nr = g.attributes.normal;
      const ix = w / 2 - r, iy = h / 2 - r, iz = dd / 2 - r, v = new V(), c = new V(), o = new V();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        c.set(Math.max(-ix, Math.min(ix, v.x)), Math.max(-iy, Math.min(iy, v.y)), Math.max(-iz, Math.min(iz, v.z)));
        o.copy(v).sub(c); if (o.lengthSq() < 1e-12) o.fromBufferAttribute(nr, i); else o.normalize();
        nr.setXYZ(i, o.x, o.y, o.z); p.setXYZ(i, c.x + o.x * r, c.y + o.y * r, c.z + o.z * r);
      }
      return g;
    };
    // a rod between two points given in a piece's own space (m)
    const segL = (bt, mat, m, a, b, r) => {
      const p = new V(...a), q = new V(...b), dv = q.clone().sub(p), l = dv.length();
      bt.add(M[mat], new THREE.CylinderGeometry(r, r, l, 6), FX.mul(m, new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), dv.normalize()), new V(1, 1, 1))));
    };
                                              // (numbers of its own, not the shared R)

    // ---- clothes on hangers ----
    // Built about the neck: across the shoulders along plan y, thickness along x (the rail's way), hanging down.
    // Camera looks East (+worldX, which is -localX in m) from x ~ 51, so the visible leading edge of every hanging
    // garment is -localX and +localZ (toward the corridor center at y = 33.5).
    const GT = {
      shirt:    { len: 0.78, W: 0.212, T: 0.056, drop: 0.062, sl: 0.71, slW: 0.046, slT: 0.024, collar: 0.052, flare: 0.018, waist: 0.018, shirt: true },
      jacket:   { len: 0.77, W: 0.236, T: 0.078, drop: 0.042, sl: 0.70, slW: 0.055, slT: 0.032, collar: 0.064, flare: 0.012, waist: 0.028, lapel: true },
      coat:     { len: 1.08, W: 0.246, T: 0.088, drop: 0.046, sl: 0.76, slW: 0.060, slT: 0.036, collar: 0.072, flare: 0.032, waist: 0.020, lapel: true },
      dress:    { len: 1.15, W: 0.150, T: 0.046, drop: 0.024, sl: 0,    collar: 0,     flare: 0.140, waist: 0.028, dress: true },
      trousers: { len: 0.56, W: 0.165, T: 0.050, drop: 0,     sl: 0,    collar: 0,     flare: -0.022, waist: 0, bar: true },
    };
    // x, y: the rail in plan, z: the rail's height
    const garment = (bt, mat, x, y, z, type, seed) => {
      const G = GT[type], r = FX.rng(seed), ph = r() * 6.28, ph2 = r() * 6.28, ph3 = r() * 6.28;
      const amp = 0.008 + r() * 0.008;
      // Angle hangers organically and vary pitch/roll/length so they never read as a rigid soldier line
      const yaw = (G.bar ? 0.08 : 0.14) + (r() - 0.5) * 0.24;
      const pitch = (r() - 0.5) * 0.042, roll = (r() - 0.5) * 0.038;
      const len = G.len * (0.92 + r() * 0.15);
      const m = FX.M(WX(x), z - 0.065, WZ(y), pitch, yaw, roll);

      // Brass hook over the rail
      bt.add(M.brass, new THREE.TorusGeometry(0.018, 0.0028, 7, 16, Math.PI * 1.15), FX.mul(m, FX.M(0, 0.065, 0.002, 0, Math.PI / 2, -0.15)));

      // 1. Sculpted warm-walnut coat hanger visibly rising above the garment neck and shoulders
      const hW = G.W * 0.96, hDrop = Math.max(0.042, G.drop * 0.88);
      bt.add(M.walnut, grid(14, 10, (ui, vj) => {
        const u = ui * 2 - 1, a = vj * Math.PI * 2, arch = Math.pow(Math.abs(u), 1.32);
        const rad = (0.010 + 0.005 * (1 - Math.abs(u)) + (G.lapel ? 0.005 * Math.pow(Math.abs(u), 1.4) : 0)) * Math.sqrt(Math.max(0, 1 - u * u * 0.82));
        const sweepX = -0.009 * arch;
        return [sweepX + Math.sin(a) * rad * 0.88, 0.024 - hDrop * arch + Math.cos(a) * rad * 0.78, u * hW];
      }, true), m);
      bt.add(M.brass, new THREE.CylinderGeometry(0.0055, 0.0072, 0.016, 12), FX.mul(m, FX.M(0, 0.032, 0)));
      segL(bt, 'brass', m, [0, 0.036, 0], [0, 0.065, 0.020], 0.0026);

      // 2. Main garment body with soft S-curve corridor profile and deep 3D fabric flutes (no rigid straight edges)
      const bodyY0 = -0.014;
      const Wt = (t) => G.W + G.flare * Math.pow(t, 1.25) - G.waist * Math.sin(Math.PI * Math.min(1, t / 0.76));
      const top = (u) => bodyY0 - G.drop * Math.pow(Math.abs(u), 1.35);
      const NR = compact ? 22 : len > 0.95 ? 62 : 52, lean = r() - 0.5;
      // The last three rings turn the hem: a rounded edge, then the lining going back up inside.
      const tOf = (ti) => { const i = Math.round(ti * NR), end = NR - 3; return i <= end ? Math.pow(i / end, 1.16) * 0.994 : i === end + 1 ? 1 : i === end + 2 ? 0.996 : 0.955; };
      bt.add(M[mat], grid(NR, compact?22:76, (ti, aj) => {
        const inside = ti * NR > NR - 1.5 ? (ti > 1 - 1e-9 ? 0.80 : 0.84) : 1, t = tOf(ti), a = aj * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        const u = Math.sign(ca) * Math.pow(Math.abs(ca), 0.58);
        // Organic S-curve wave along the corridor-facing & wall-facing edges so the vertical profile is never a straight ruler line
        const edgeWaveZ = (0.014 * Math.sin(t * Math.PI * 1.45 + ph) + 0.007 * Math.cos(t * 6.8 + ph2)) * Math.pow(Math.abs(u), 1.1) * Math.sin(t * Math.PI * 0.92);
        const hemRound = (t > 0.93 ? 1 - 0.022 * Math.pow((t - 0.93) / 0.07, 2) * Math.pow(Math.abs(u), 6) : 1) * (inside < 1 ? 0.985 : 1);
        const acr = u * Wt(t) * hemRound + edgeWaveZ;
        const chestLoft = 1 + 0.28 * Math.exp(-Math.pow((t - 0.16) / 0.18, 2)) * (1 - 0.5 * u * u);
        const drapeLoft = 1 + 0.18 * Math.sin(t * Math.PI) * (0.5 + 0.5 * Math.cos(acr * 18 + ph3));
        const tk = G.T * chestLoft * drapeLoft * Math.sqrt(Math.min(1, (t * len) / 0.028)) * (1 - 0.35 * u * u) * (1 + 0.22 * t * t) * inside;
        const fold = amp * Math.pow(t, 0.85) * (0.86 * Math.sin(acr * 23 + ph + 0.6 * Math.sin(t * 3.1 + ph2)) + 0.40 * Math.sin(acr * 47 + ph2 + t * 0.9) + 0.24 * Math.cos(t * 6.5 + ph3));
        const frontOverlap = sa < 0 && Math.abs(u) < 0.28 ? -0.0055 * Math.exp(-Math.pow((u - 0.04) / 0.15, 2)) : 0;
        const shirtTail = G.shirt && t > 0.78 ? -0.026 * Math.cos(u * Math.PI) * Math.pow((t - 0.78) / 0.22, 1.3) : 0;
        const hemWave = t > 0.84 ? (G.dress ? 0.016 : 0.009) * Math.sin(acr * 20 + ph2) * ((t - 0.84) / 0.16) : 0;
        const swayX = -0.016 * Math.sin(t * Math.PI * 0.88) + lean * 0.020 * t;
        return [Math.sign(sa) * Math.pow(Math.abs(sa), 0.65) * tk / 2 + fold + frontOverlap + swayX, top(u) * (1 - t * 0.82) - t * len + hemWave + shirtTail, acr];
      }, true), m);

      // 3. Full-length tailored sleeves that blend smoothly from the shoulder to the wrist cuff (eliminating the stair-step notch)
      if (G.sl) [-1, 1].forEach((sd) => {
        const slLen = len * (0.89 + (r() - 0.5) * 0.06);
        const c0 = sd * (Wt(0.03) - G.slW * 0.58), y0 = top(0.90) - 0.004, x0 = -G.T * 0.27 + (sd > 0 ? -0.008 : 0.002);
        const SR = compact ? 18 : 50, bend = 0.35 + 0.5 * r();
        bt.add(M[mat], grid(SR, compact ? 14 : 34, (ti, aj) => {
          // The cuff is open: the cloth turns over a rounded edge and goes back up inside the sleeve.
          const i = Math.round(ti * SR), end = SR - 3, over = i - end;
          const t = over <= 0 ? Math.pow(i / end, 0.92) * 0.992 : over === 1 ? 1 : over === 2 ? 0.996 : 0.93;
          const a = aj * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
          const cap = Math.sqrt(Math.min(1, t / 0.03)) * (over === 1 ? 0.97 : over > 1 ? 0.88 : 1);
          const cuff = G.shirt && t > 0.86 && t < 0.97 ? 1.14 : 1.0;
          const wv = G.slW * (1.14 - 0.34 * t) * cap * cuff, tv = G.slT * (1.10 - 0.16 * t) * cap * cuff;
          const elbowBendX = -0.028 * Math.sin(t * Math.PI * 0.86) + amp * 0.9 * Math.sin(t * 7.5 + ph + sd);
          // Smoothly drape inward as the sleeve falls so its outer edge flows naturally into the hem without a sharp step
          const naturalHangZ = sd * (0.016 * Math.sin(t * Math.PI * 0.82) - 0.024 * Math.pow(t, 1.25) + 0.006 * Math.cos(t * 6 + ph2));
          // Cloth stacks a little at the elbow and above the cuff, more on the inside of the bend than on the outside.
          const near = (c, w) => Math.exp(-Math.pow((t - c) / w, 2));
          const stack = (near(bend * 0.6 + 0.28, 0.09) + 0.7 * near(0.88, 0.05)) * (0.55 - 0.45 * ca * sd);
          const crease = 0.0035 * Math.sin(t * 13 + ph2) * Math.sin(t * Math.PI) + 0.0030 * stack * Math.sin(t * 92 + 1.7 * sa + ph3);
          return [x0 + sa * tv + elbowBendX + crease, y0 - t * slLen, c0 + naturalHangZ + ca * wv];
        }, true), m);
      });

      // 4. Tailoring details around the neck, chest, and cuffs
      if (G.shirt) {
        bt.add(M.inkObj, new THREE.CylinderGeometry(0.038, 0.028, 0.042, 14), FX.mul(m, FX.M(-0.005, -0.016, 0, 0, 0, 0.12, 0.58, 1, 0.95)));
        bt.add(M[mat], new THREE.TorusGeometry(G.collar, 0.013, 8, 22), FX.mul(m, FX.M(-0.003, -0.004, 0, Math.PI / 2, 0.08, 0, 0.56, 1.04, 1.06)));
        [-1, 1].forEach((sd) => {
          bt.add(M[mat], softBox(0.016, 0.062, 0.038, 0.004, 2, 2, 2), FX.mul(m, FX.M(-G.T * 0.46, -0.034, sd * 0.036, sd * 0.24, -sd * 0.28, 0.26)));
        });
        bt.add(M[mat], softBox(0.008, len * 0.84, 0.028, 0.002, 1, 4, 1), FX.mul(m, FX.M(-G.T * 0.50 - 0.005, -len * 0.46, 0, 0, 0, -0.016)));
        for (let b = 0; b < 5; b++) {
          const by = -0.10 - b * (len * 0.14);
          bt.add(M.cotton, new THREE.CylinderGeometry(0.0045, 0.0045, 0.0028, 10), FX.mul(m, FX.M(-G.T * 0.52 - 0.007, by, 0, 0, 0, Math.PI / 2)));
        }
      } else if (G.lapel) {
        bt.add(M.inkObj, new THREE.CylinderGeometry(0.046, 0.032, 0.068, 14), FX.mul(m, FX.M(-0.008, -0.028, 0, 0, 0, 0.14, 0.60, 1, 0.96)));
        bt.add(M[mat], new THREE.TorusGeometry(G.collar, 0.016, 8, 24, Math.PI * 1.35), FX.mul(m, FX.M(-0.002, -0.004, 0, Math.PI / 2, 0, -Math.PI * 0.68, 0.58, 1.05, 1.06)));
        [-1, 1].forEach((sd) => {
          bt.add(M[mat], softBox(0.016, 0.25, 0.048, 0.004, 2, 4, 2), FX.mul(m, FX.M(-G.T * 0.48 - 0.004, -0.14, sd * 0.040, -sd * 0.16, -sd * 0.18, 0.08)));
          bt.add(M[mat], softBox(0.012, 0.030, 0.098, 0.003, 1, 1, 2), FX.mul(m, FX.M(-G.T * 0.40 - 0.006, -len * 0.64, sd * G.W * 0.52, 0, -sd * 0.12, 0)));
        });
        const nb = type === 'coat' ? 3 : 2;
        for (let b = 0; b < nb; b++) {
          bt.add(M.inkObj, new THREE.CylinderGeometry(0.008, 0.008, 0.0038, 12), FX.mul(m, FX.M(-G.T * 0.50 - 0.008, -0.28 - b * 0.11, 0.006, 0, 0, Math.PI / 2)));
        }
      } else if (G.dress) {
        [-1, 1].forEach((sd) => {
          bt.add(M[mat], new THREE.TorusGeometry(0.024, 0.0045, 6, 16, Math.PI * 1.1), FX.mul(m, FX.M(-0.004, 0.004, sd * G.W * 0.72, 0, Math.PI / 2, 0)));
        });
        bt.add(M[mat], softBox(G.T * 0.90, 0.024, (G.W - G.waist) * 1.86, 0.004, 2, 1, 2), FX.mul(m, FX.M(-0.006, -len * 0.34, 0)));
      }
    };
    // a rail between two posts, with a round flange at each end

    return (x,z,h,type,tone,seed)=>{
      const bt={add(k,geo,m){geo.applyMatrix4(m);batch.add(geo,k,k===K.cloth?tone:0,0,0,0)}};
      garment(bt,'fabric',x,z,h,type,seed)
    };
};
