// Common geometry, shading and procedural canvas helpers.
window.FX = window.FX || {};
(function (FX) {
  'use strict';

  const V3 = THREE.Vector3;
  FX.DEG = Math.PI / 180;

  /* ---------- small helpers ------------------------------------------------ */
  FX.rng = function (seed) {
    let a = (seed * 2654435761) >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  FX.clamp01 = (x) => Math.max(0, Math.min(1, x));
  FX.smooth = (x) => { x = FX.clamp01(x); return x * x * (3 - 2 * x); };
  FX.lerp = (a, b, t) => a + (b - a) * t;
  FX.range = (x, a, b) => FX.clamp01((x - a) / (b - a));
  FX.easeInOut = (x) => { x = FX.clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  FX.easeOut = (x) => 1 - Math.pow(1 - FX.clamp01(x), 3);

  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new V3(), _p = new V3();
  FX.M = function (x, y, z, rx, ry, rz, sx, sy, sz, order) {
    _e.set(rx || 0, ry || 0, rz || 0, order || 'XYZ');
    return new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e),
      _s.set(sx || 1, sy == null ? sx || 1 : sy, sz == null ? sx || 1 : sz));
  };
  FX.mul = (a, b) => new THREE.Matrix4().multiplyMatrices(a, b);

  /* ---------- geometry ----------------------------------------------------- */

  // Planar UVs in metres, projected along each vertex's dominant normal axis.
  FX.uvMetres = function (geo, ox, oy) {
    const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
    ox = ox || 0; oy = oy || 0;
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (ay >= ax && ay >= az) uv.setXY(i, x + ox, (n.getY(i) > 0 ? -z : z) + oy);
      else if (ax >= az) uv.setXY(i, (n.getX(i) > 0 ? -z : z) + ox, y + oy);
      else uv.setXY(i, (n.getZ(i) > 0 ? x : -x) + ox, y + oy);
    }
    uv.needsUpdate = true;
    return geo;
  };

  // Box with a small rounded bevel. Real edges are never razor sharp, and the
  // bevel is what lets a plain box catch a highlight like cast concrete does.
  const _bevelCache = new Map();
  FX.bevelBox = function (w, h, d, r, opts) {
    r = Math.min(r == null ? 0.02 : r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
    const ox = (opts && opts.ox) || 0, oy = (opts && opts.oy) || 0;
    const key = ox === 0 && oy === 0 ? `${w.toFixed(4)}|${h.toFixed(4)}|${d.toFixed(4)}|${r.toFixed(4)}` : null;
    if (key) {
      const hit = _bevelCache.get(key);
      if (hit) return hit.clone();
    }
    // one extra segment at each end becomes the thin bevel strip
    const seg = (s) => Math.max(1, Math.min(24, Math.round(s / 1.5))) + 2;
    const kx = seg(w), ky = seg(h), kz = seg(d);
    const g0 = new THREE.BoxGeometry(w, h, d, kx, ky, kz);
    const remap = (a, half, k) => {
      const i = Math.round((a + half) / ((2 * half) / k));
      const lim = half - r;
      if (i <= 0) return -half;
      if (i >= k) return half;
      if (i === 1) return -lim;
      if (i === k - 1) return lim;
      return -lim + ((i - 1) / (k - 2)) * 2 * lim;
    };
    const p = g0.attributes.position, nrm = g0.attributes.normal;
    const ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r;
    const v = new V3(), c = new V3(), o = new V3();
    for (let i = 0; i < p.count; i++) {
      v.set(remap(p.getX(i), w / 2, kx), remap(p.getY(i), h / 2, ky), remap(p.getZ(i), d / 2, kz));
      c.set(Math.max(-ix, Math.min(ix, v.x)), Math.max(-iy, Math.min(iy, v.y)), Math.max(-iz, Math.min(iz, v.z)));
      o.copy(v).sub(c);
      if (o.lengthSq() < 1e-12) o.fromBufferAttribute(nrm, i); else o.normalize();
      nrm.setXYZ(i, o.x, o.y, o.z);
      p.setXYZ(i, c.x + o.x * r, c.y + o.y * r, c.z + o.z * r);
    }
    FX.uvMetres(g0, ox, oy);
    const g = g0;
    if (key) {
      if (_bevelCache.size > 600) _bevelCache.clear();
      _bevelCache.set(key, g);
      return g.clone();
    }
    return g;
  };

  FX.plane = function (w, h, sx, sy) {
    const g = new THREE.PlaneGeometry(w, h, sx || 1, sy || 1);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h);
    return g;
  };

  FX.colorize = function (geo, fn) {
    const p = geo.attributes.position, pa = p.array, n = p.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const i3 = i * 3, v = fn(pa[i3], pa[i3 + 1], pa[i3 + 2]);
      c[i3] = v[0]; c[i3 + 1] = v[1]; c[i3 + 2] = v[2];
    }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return geo;
  };

  FX.noise3 = function (x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = x - xi, yf = y - yi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    const b = xi * 127.1 + yi * 311.7 + zi * 74.7;
    let s;
    s = Math.sin(b) * 43758.5453; const h000 = s - Math.floor(s);
    s = Math.sin(b + 127.1) * 43758.5453; const h100 = s - Math.floor(s);
    s = Math.sin(b + 311.7) * 43758.5453; const h010 = s - Math.floor(s);
    s = Math.sin(b + 438.8) * 43758.5453; const h110 = s - Math.floor(s);
    s = Math.sin(b + 74.7) * 43758.5453; const h001 = s - Math.floor(s);
    s = Math.sin(b + 201.8) * 43758.5453; const h101 = s - Math.floor(s);
    s = Math.sin(b + 386.4) * 43758.5453; const h011 = s - Math.floor(s);
    s = Math.sin(b + 513.5) * 43758.5453; const h111 = s - Math.floor(s);
    const x00 = h000 + (h100 - h000) * u, x10 = h010 + (h110 - h010) * u;
    const x01 = h001 + (h101 - h001) * u, x11 = h011 + (h111 - h011) * u;
    const y0 = x00 + (x10 - x00) * v, y1 = x01 + (x11 - x01) * v;
    return y0 + (y1 - y0) * w;
  };

  // A boulder: displaced icosphere, flattened, with metre UVs.
  let _ico4Base = null;
  FX.boulder = function (r, seed, flat) {
    if (!_ico4Base) _ico4Base = new THREE.IcosahedronGeometry(1, 4);
    const g = _ico4Base.clone();
    const p = g.attributes.position, pa = p.array, uv = g.attributes.uv, uva = uv.array;
    const fl = flat || 0.7;
    for (let i = 0, n = p.count; i < n; i++) {
      const i3 = i * 3, vx0 = pa[i3], vy0 = pa[i3 + 1], vz0 = pa[i3 + 2];
      const ns = FX.noise3(vx0 * 0.9 + seed, vy0 * 0.9, vz0 * 0.9) * 0.6 + FX.noise3(vx0 * 2.6, vy0 * 2.6 + seed, vz0 * 2.6) * 0.3 +
        FX.noise3(vx0 * 7, vy0 * 7, vz0 * 7 + seed) * 0.1;
      const sc = r * (0.72 + ns * 0.55);
      const x = vx0 * sc, y = vy0 * sc * fl, z = vz0 * sc;
      pa[i3] = x; pa[i3 + 1] = y; pa[i3 + 2] = z;
      const i2 = i * 2;
      uva[i2] = Math.atan2(z, x) * r; uva[i2 + 1] = y + x * 0.3;
    }
    g.computeVertexNormals();
    return g;
  };

  /* merge many geometries (world transforms baked) into one per material */
  function merge(list) {
    let n = 0, elements = 0, indexed = false, coloured = false;
    for (const g of list) {
      const count = g.attributes.position.count;
      n += count;
      elements += g.index ? g.index.count : count;
      if (g.index) indexed = true;
      if (g.attributes.color) coloured = true;
    }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    // Keep the original hard edges, UV seams and triangle order. A plain white
    // batch only needs one byte per channel, object centres still need floats.
    const col = coloured ? new Float32Array(n * 3) : new Uint8Array(n * 3).fill(255);
    const idx = indexed ? (n < 65535 ? new Uint16Array(elements) : new Uint32Array(elements)) : null;
    let o = 0, j = 0;
    for (const g of list) {
      const a = g.attributes, c = a.position.count;
      pos.set(a.position.array, o * 3);
      nor.set(a.normal.array, o * 3);
      if (a.uv) uv.set(a.uv.array, o * 2);
      if (a.color) col.set(a.color.array, o * 3);
      else if (coloured) col.fill(1, o * 3, (o + c) * 3);
      if (idx) {
        if (g.index) {
          const indices = g.index.array;
          for (let k = 0; k < indices.length; k++) idx[j++] = o + indices[k];
        } else for (let k = 0; k < c; k++) idx[j++] = o + k;
      }
      o += c;
    }
    const m = new THREE.BufferGeometry();
    if (idx) m.setIndex(new THREE.BufferAttribute(idx, 1));
    m.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    m.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    m.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    m.setAttribute('color', new THREE.BufferAttribute(col, 3, !coloured));
    m.computeBoundingSphere();
    m.computeBoundingBox();
    return m;
  }
  FX.Batch = class {
    constructor() { this.groups = new Map(); }
    add(mat, geo, m, ownGeo) {
      const g = geo.index && !geo.attributes.normal ? geo.toNonIndexed() : (ownGeo ? geo : geo.clone());
      if (!g.attributes.normal) g.computeVertexNormals();
      if (m) g.applyMatrix4(m);
      let e = this.groups.get(mat);
      if (!e) this.groups.set(mat, (e = []));
      e.push(g);
      return this;
    }
    build(parent, opts) {
      opts = opts || {};
      const meshes = [];
      for (const [mat, list] of this.groups) {
        const mesh = new THREE.Mesh(merge(list), mat);
        list.length = 0;
        mesh.castShadow = opts.cast !== false;
        mesh.receiveShadow = opts.receive !== false;
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        parent.add(mesh);
        meshes.push(mesh);
      }
      this.groups.clear();
      return meshes;
    }
  };

  // Older base materials keep these slots until the procedural surface
  // is assigned by room. No file loading takes place.
  FX.blankSurface = () => ({ diff: null, nor: null, arm: null });

  FX.pbr = function (set, o) {
    o = o || {};
    const rep = 1 / (o.size || 2);
    const tex = (t) => {
      if (!t) return null;
      const c = t.clone();
      c.repeat.set(rep * (o.stretchX || 1), rep * (o.stretchY || 1));
      if (o.rotate) { c.rotation = o.rotate; c.center.set(0.5, 0.5); }
      c.needsUpdate = true;
      return c;
    };
    const m = new THREE.MeshStandardMaterial({
      map: tex(set.diff), normalMap: tex(set.nor), roughnessMap: tex(set.arm), aoMap: tex(set.arm),
      color: new THREE.Color(o.color == null ? 0xffffff : o.color),
      roughness: o.roughness == null ? 1 : o.roughness,
      metalness: o.metalness || 0,
      envMapIntensity: o.env == null ? 1 : o.env,
      aoMapIntensity: o.ao == null ? 1 : o.ao,
      vertexColors: !!o.vertexColors,
      side: o.side || THREE.FrontSide,
    });
    m.normalScale.set(o.normal == null ? 1 : o.normal, o.normal == null ? 1 : o.normal);
    return m;
  };

  // Desaturate and break up tiling on any standard material (world-space noise).
  FX.tweak = function (mat, o) {
    const sat = o.sat == null ? 1 : o.sat, macro = o.macro || 0, scale = o.scale || 0.35, gain = o.gain || 1;
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = 'varying vec3 vTwW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vec4 twp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          twp = instanceMatrix * twp;
        #endif
        vTwW = (modelMatrix * twp).xyz;`);
      sh.fragmentShader = `varying vec3 vTwW;
        float twn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          float n = dot(i, vec3(1.0, 57.0, 113.0));
          vec4 a = fract(sin(vec4(n, n + 1.0, n + 57.0, n + 58.0)) * 43758.5453);
          vec4 b = fract(sin(vec4(n + 113.0, n + 114.0, n + 170.0, n + 171.0)) * 43758.5453);
          vec4 c = mix(a, b, f.z); vec2 d = mix(c.xy, c.zw, f.y); return mix(d.x, d.y, f.x); }
      ` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114))), diffuseColor.rgb, ${sat.toFixed(3)}) * ${gain.toFixed(3)};
        diffuseColor.rgb *= 1.0 + ${macro.toFixed(3)} * ((twn(vTwW * ${scale.toFixed(3)}) - 0.5) * 0.9 + (twn(vTwW * ${(scale * 4.8).toFixed(3)}) - 0.5) * 0.35);`);
    };
    mat.customProgramCacheKey = () => `tweak-${sat}-${macro}-${scale}-${gain}-${mat.map ? 1 : 0}`;
    return mat;
  };

  /* ---------- canvas helpers for small painted things ------------------------ */
  FX.canvasTex = function (w, h, draw, opts) {
    const c = FX.surface();
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = opts && opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    if (opts && opts.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
})(window.FX);

// All textures are generated locally. Drawing in a worker needs no document.
window.FX.surface = () => typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1,1) : document.createElement('canvas');
