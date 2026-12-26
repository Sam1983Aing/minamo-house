/*
   Window light. How much of a room's own glazing each point of the room can see, and at what angle. Every pane
   is a rectangle of sky, so its light on a surface has an exact answer (Lambert, 1760): walk the four edges of
   the rectangle as seen from the point and add up the angles. Nothing is stored in a picture. The pass that
   already computes the contact shadows (fx-post.js) asks for it once per pixel at half resolution.
*/
(function (host) {
  'use strict';
  const PER = 6;
  const GLSL = `
    uniform mat4 eyeWorld; uniform float daylight;
    uniform vec4 dlRoom[DL_ROOMS]; uniform vec4 dlRef[DL_ROOMS]; uniform vec4 dlPane[DL_PANES]; uniform vec4 dlMore[DL_PANES];
    vec3 dlEdge(vec3 a, vec3 b) {
      vec3 c = cross(a, b); float s = length(c);
      return s < 1e-5 ? vec3(0.0) : c * (atan(s, dot(a, b)) / s);
    }
    float dlSeen(vec3 P, vec3 N, vec4 pane, vec4 more) {
      vec3 lo = pane.x < 0.5 ? vec3(pane.z, more.x, pane.y) : vec3(pane.y, more.x, pane.z);
      vec3 hi = pane.x < 0.5 ? vec3(pane.w, more.y, pane.y) : vec3(pane.y, more.y, pane.w);
      vec3 a = normalize(lo - P), b = normalize(vec3(hi.x, lo.y, hi.z) - P), c = normalize(hi - P), d = normalize(vec3(lo.x, hi.y, lo.z) - P);
      vec3 F = (dlEdge(a, b) + dlEdge(b, c) + dlEdge(c, d) + dlEdge(d, a)) / 6.2831853;
      if (dot(F, (lo + hi) * 0.5 - P) < 0.0) F = -F;
      float l = length(F);
      return max(0.0, (l * l + dot(F, N)) / (l + 1.0)) * more.z;
    }
    float windowLight(vec3 P, vec3 N) {
      for (int r = 0; r < DL_ROOMS; r++) {
        vec4 R = dlRoom[r];
        if (P.x < R.x || P.z < R.y || P.x > R.z || P.z > R.w || P.y > dlRef[r].y) continue;
        int first = int(dlRef[r].z + 0.5), count = int(dlRef[r].w + 0.5);
        if (count == 0) return 1.0;
        float seen = 0.0, off = 1.0;
        for (int i = 0; i < DL_PER; i++) {
          if (i >= count) break;
          vec4 pane = dlPane[first + i], more = dlMore[first + i];
          seen += dlSeen(P, N, pane, more);
          // a curtain or a frame in the window glows by itself, and in a doorway two rooms meet on one floor
          vec2 q = pane.x < 0.5 ? P.xz : P.zx;
          vec2 gap = vec2(max(max(pane.z - q.x, q.x - pane.w), 0.0), q.y - pane.y);
          off = min(off, smoothstep(0.35, more.z > 0.5 ? 1.15 : 2.2, length(gap)));
        }
        seen *= 1.0 + 0.10 * N.y;                                  // the sky is above, so floors take more of it than ceilings
        float g = pow(seen + 0.03, DL_FALL) / dlRef[r].x;
        return mix(1.0, clamp(g, 0.56, 1.20), off * daylight);
      }
      return 1.0;
    }`;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  const edge = (a, b) => { const c = cross(a, b), s = Math.hypot(...c); return s < 1e-5 ? [0, 0, 0] : c.map((v) => v * Math.atan2(s, dot(a, b)) / s); };
  function seenBy(P, N, w) {
    const lo = w.axis === 'h' ? [w.a, w.z0, w.c] : [w.c, w.z0, w.a], hi = w.axis === 'h' ? [w.b, w.z1, w.c] : [w.c, w.z1, w.b];
    const q = [lo, [hi[0], lo[1], hi[2]], hi, [lo[0], hi[1], lo[2]]].map((c) => unit(sub(c, P)));
    let F = [0, 0, 0];
    q.forEach((c, i) => { const e = edge(c, q[(i + 1) % 4]); F = F.map((v, k) => v + e[k] / 6.2831853); });
    if (dot(F, sub(lo.map((v, k) => (v + hi[k]) / 2), P)) < 0) F = F.map((v) => -v);
    const l = Math.hypot(...F);
    return Math.max(0, (l * l + dot(F, N)) / (l + 1)) * w.k;
  }
  // rooms: { box: [x0, z0, x1, z1], top, panes: [{ axis, c, a, b, z0, z1, k }] } in world metres
  function build(THREE, rooms, fall) {
    const V = (n) => Array.from({ length: n }, () => new THREE.Vector4());
    const total = Math.max(1, rooms.reduce((n, r) => n + Math.min(PER, r.panes.length), 0));
    const U = { daylight: { value: 0 }, eyeWorld: { value: new THREE.Matrix4() }, dlRoom: { value: V(rooms.length) }, dlRef: { value: V(rooms.length) },
      dlPane: { value: V(total) }, dlMore: { value: V(total) } };
    let k = 0;
    rooms.forEach((r, i) => {
      const [x0, z0, x1, z1] = r.box, panes = r.panes.slice().sort((a, b) => (b.b - b.a) * b.k - (a.b - a.a) * a.k).slice(0, PER);
      // the room's mean, over its floor, ceiling and walls
      let sum = 0, n = 0;
      const add = (P, N) => { let e = 0; panes.forEach((w) => { e += seenBy(P, N, w); }); sum += Math.pow(e * (1 + 0.10 * N[1]) + 0.03, fall); n++; };
      const at = (a, b, f) => a + (b - a) * f;
      for (let u = 0.1; u < 1; u += 0.2) for (let v = 0.1; v < 1; v += 0.2) {
        add([at(x0, x1, u), 0.02, at(z0, z1, v)], [0, 1, 0]); add([at(x0, x1, u), r.top - 0.02, at(z0, z1, v)], [0, -1, 0]);
        const y = at(0, r.top, v);
        add([x0 + 0.15, y, at(z0, z1, u)], [1, 0, 0]); add([x1 - 0.15, y, at(z0, z1, u)], [-1, 0, 0]);
        add([at(x0, x1, u), y, z0 + 0.15], [0, 0, 1]); add([at(x0, x1, u), y, z1 - 0.15], [0, 0, -1]);
      }
      U.dlRoom.value[i].set(x0, z0, x1, z1);
      U.dlRef.value[i].set(sum / n, r.top + 0.05, k, panes.length);
      panes.forEach((w) => { U.dlPane.value[k].set(w.axis === 'h' ? 0 : 1, w.c, w.a, w.b); U.dlMore.value[k].set(w.z0, w.z1, w.k, 0); k++; });
    });
    return { uniforms: U, glsl: GLSL.replace(/DL_ROOMS/g, rooms.length).replace(/DL_PANES/g, total).replace(/DL_PER/g, PER).replace(/DL_FALL/g, fall.toFixed(3)) };
  }
  host.SerraWindowLight = { build };
})(globalThis);
