/* ==========================================================================
   fx-post.js
   Photographic finishing for the fake-3D concepts. What turns textured boxes
   into something that reads as a photograph:

     prepass   view normals + linear depth (skips anything tagged noPrepass)
     ao        screen-space ambient occlusion, the contact shadows real
               corners always have and plain renders never do
     bloom     soft highlights and red halation, like film
     finish    ACES tone curve, grade (lift/gain, warmth, saturation), a
               vintage print mode, subtle depth of field, chromatic fringe,
               vignette and grain. Optional ink edges + paper for drawings.

   Paper mode: materials can write alpha = 1 to say "this pixel is still a
   drawing". The finish then shows paper there, with rgb.r read as the amount
   of hatching ink, and draws edge lines on it.
   ========================================================================== */
window.FX = window.FX || {};
(function (FX) {
  'use strict';

  const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

  const PRE_VS = `
    #include <common>
    #include <clipping_planes_pars_vertex>
    varying vec3 vN; varying float vZ;
    void main() {
      #include <beginnormal_vertex>
      #include <defaultnormal_vertex>
      #include <begin_vertex>
      #include <project_vertex>
      #include <clipping_planes_vertex>
      vN = normalize(transformedNormal);
      vZ = -mvPosition.z;
    }`;
  const PRE_FS = `
    #include <clipping_planes_pars_fragment>
    uniform float zBase;
    varying vec3 vN; varying float vZ;
    void main() {
      #include <clipping_planes_fragment>
      vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; gl_FragColor = vec4(n * 0.5 + 0.5, 1.0 / (1.0 + max(vZ - zBase, 0.0))); }`;

  // One bounce of light and the contact shadows, in a single half resolution pass. A spiral of taps
  // walks the depth buffer around each pixel. A near tap that stands in front closes the corner (alpha).
  // A lit tap that faces this surface sends its colour over (rgb), so a lampshade warms its wall,
  // the hearth its slab and a maple the floor under it. Paper and the gold scan send nothing.
  const AO_FS = `
    #define TAPS __TAPS__
    uniform sampler2D tPre; uniform sampler2D tLit; uniform vec2 res; uniform vec2 tanHalf; uniform vec2 lensOff; uniform float radius; uniform float bias; uniform float zBase;
    uniform float giRadius; uniform float gi; uniform float wide; uniform float beat;
    varying vec2 vUv;
    __DAY__
    // (the walk keeps its verticals straight with a shifted lens, so the middle of the picture is not where the lens points)
    vec3 viewPos(vec2 uv, float z) { return vec3((uv * 2.0 - 1.0 + lensOff) * tanHalf * z, -z); }
    void main() {
      vec4 pre = texture2D(tPre, vUv);
      if (pre.w < 1e-5) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
      float z = 1.0 / pre.w - 1.0 + zBase;
      vec3 n = normalize(pre.xyz * 2.0 - 1.0);
      vec3 p = viewPos(vUv, z);
      // a 4 by 4 set of rotations, which the blur below averages out exactly: no crawling grain. While the lens rests,
      // beat turns the whole set a little further each frame, and CALM adds the frames up.
      vec2 cell = mod(floor(vUv * res), 4.0);
      float order = fract(mod(cell.x * 4.0 + cell.y * 9.0 + cell.x * cell.y, 16.0) / 16.0 + beat * 0.61803);
      float turn = order * 6.2831853;
      float reach = max(radius, giRadius * gi);
      float pix = reach / (z * tanHalf.y) * 0.5;                    // the disc, as a share of the screen's height
      float scale = min(1.0, 0.42 / max(pix, 1e-4));                // close to the lens the disc stays on screen
      reach *= scale; pix *= scale;
      float day = daylight > 0.0 ? windowLight((eyeWorld * vec4(p, 1.0)).xyz, normalize(mat3(eyeWorld) * n)) : 1.0;
      if (pix * res.y < 1.5) { gl_FragColor = vec4(0.0, 0.0, 0.0, day); return; }
      float ar = res.y / res.x, occ = 0.0, shut = 0.0;
      float near = radius * (0.6 + 0.4 * clamp(z / 12.0, 0.0, 1.0)), near2 = near * near;
      vec3 bounce = vec3(0.0);
      for (int i = 0; i < TAPS; i++) {
        float t = (float(i) + 0.35 + 0.65 * order) / float(TAPS);
        float r = t * t;                                             // taps gather toward the contact
        float ang = float(i) * 2.3999632 + turn;
        vec2 uv = vUv + vec2(cos(ang) * ar, sin(ang)) * r * pix;
        if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) continue;
        vec4 q = texture2D(tPre, uv);
        if (q.w < 1e-5) continue;
        vec3 v = viewPos(uv, 1.0 / q.w - 1.0 + zBase) - p;
        float d2 = dot(v, v), d = sqrt(d2) + 1e-4;
        float c = dot(v, n) / d;
        float slope = bias + 0.004 * z;
        occ += clamp((dot(v, n) - slope) / (0.35 * d + slope), 0.0, 1.0) * clamp(1.0 - d2 / near2, 0.0, 1.0) * step(d2, near2);
        if (gi > 0.0 && c > 0.02) {
          vec4 lit = texture2D(tLit, uv);
          vec3 qn = normalize(q.xyz * 2.0 - 1.0);
          float face = max(0.12, -dot(qn, v) / d);                   // a glowing shade lights sideways as well
          // the piece of surface this tap stands for: its ring of the disc, over the square of the distance
          float area = 6.2831853 * r * reach * 2.0 * t * reach / float(TAPS);
          float form = min(c * face * area / (3.14159 * (d2 + 0.004)), 0.30);
          // what a neighbour covers of the room it also keeps from lighting this surface
          shut += form * clamp(1.0 - d2 / (reach * reach), 0.0, 1.0);
          bounce += min(lit.rgb, vec3(2.6)) * (1.0 - clamp(abs(lit.a), 0.0, 1.0)) * form;
        }
      }
      gl_FragColor = vec4(bounce, clamp(1.0 - occ * __AOK__ / float(TAPS), 0.0, 1.0) * (1.0 - wide * min(shut, 0.75)) * day);
    }`;

  // Polished floors. A floor is the one surface of a room that is always flat, level and looked at from a low angle,
  // so it needs no second camera: from each floor pixel the mirrored ray is walked across the depth buffer until it
  // passes behind something, and that something is what the floor shows. FLOORS boxes carry each room's own finish
  // (how strong, how rough). A rough floor tilts the ray a little, differently in each pixel of a 4 by 4 group and in
  // each layered frame, so a table leg is sharp where it stands and melts as it climbs, as on oiled oak.
  // rgb is the mirrored light times its share, alpha the share. A pixel that is no floor says -1.
  const MIRROR_FS = `
    uniform sampler2D tPre; uniform sampler2D tLit; uniform vec2 res; uniform vec2 tanHalf; uniform vec2 lensOff; uniform float zBase; uniform float beat;
    uniform mat4 eyeWorld; uniform vec4 flBox[FLOORS]; uniform vec4 flSkin[FLOORS];
    varying vec2 vUv;
    float zAt(vec2 uv) { float w = texture2D(tPre, uv).w; return w < 1e-5 ? 5000.0 : 1.0 / w - 1.0 + zBase; }
    vec2 onScreen(vec3 v) { return (v.xy / (max(-v.z, 1e-3) * tanHalf) - lensOff) * 0.5 + 0.5; }
    void main() {
      gl_FragColor = vec4(0.0, 0.0, 0.0, -1.0);
      vec4 pre = texture2D(tPre, vUv);
      if (pre.w < 1e-5) return;
      vec3 up = normalize(vec3(eyeWorld[0].y, eyeWorld[1].y, eyeWorld[2].y));       // the world's up, seen by the lens
      if (dot(normalize(pre.xyz * 2.0 - 1.0), up) < 0.96) return;
      float z = 1.0 / pre.w - 1.0 + zBase;
      vec3 p = vec3((vUv * 2.0 - 1.0 + lensOff) * tanHalf * z, -z), P = (eyeWorld * vec4(p, 1.0)).xyz;
      if (P.y < -0.03 || P.y > 0.026) return;
      vec4 skin = vec4(0.0);
      for (int i = 0; i < FLOORS; i++) {
        vec4 b = flBox[i];
        if (P.x > b.x && P.z > b.y && P.x < b.z && P.z < b.w) { skin = flSkin[i]; break; }
      }
      if (skin.x <= 0.0) return;
      gl_FragColor = vec4(0.0);
      vec3 V = normalize(p);
      vec2 cell = mod(floor(vUv * res), 4.0);
      float order = mod(cell.x * 4.0 + cell.y * 9.0 + cell.x * cell.y, 16.0) / 16.0;
      float a = fract(order + beat * 0.61803) * 6.2831853, q = sqrt(fract(order * 7.0 + beat * 0.38197 + 0.13));
      vec3 side = normalize(cross(up, V)), fore = cross(side, up);
      vec3 n = normalize(up + (side * cos(a) + fore * sin(a)) * q * skin.y);
      vec3 r = reflect(V, n);
      if (dot(r, up) < 0.004) r = normalize(r + up * (0.008 - dot(r, up)));
      float lost = 1.0 - max(dot(-V, up), 0.0);
      float share = skin.x * (skin.z + (1.0 - skin.z) * pow(lost, 3.5));
      if (share < 0.012) return;
      const float FAR = 16.0;
      float was = 0.0, d = 0.0, hit = 0.0, covered = 0.0, under = 0.0; vec2 uv = vUv;
      float phase = fract(order + beat * 0.75488);
      for (int i = 0; i < 34; i++) {
        float f = (float(i) + 0.25 + 0.75 * phase) / 34.0;
        d = FAR * f * f + 0.02;
        vec3 v = p + r * d;
        if (v.z > -0.05) break;
        uv = onScreen(v);
        if (uv.x < 0.0 || uv.x > 1.0 || uv.y > 1.0 || uv.y < 0.0) break;
        float behind = -v.z - zAt(uv);
        // The side of a sofa seen along its length runs away faster than the walk does, so a deep step behind it is
        // tried as well, and only counts when halving the step really ends on a surface. Without this the floor lost
        // the sofa's reflection in a strip along its foot, with a sawtooth where the strip began.
        if (behind > 0.004 + 0.003 * z && covered < 0.5 && behind < (d - was) * 1.5 + 1.4) {
          float lo = was, hi = d, gap = behind;
          for (int j = 0; j < 6; j++) {
            float mid = (lo + hi) * 0.5; vec3 m = p + r * mid; float g = -m.z - zAt(onScreen(m));
            if (g > 0.0) { hi = mid; gap = g; } else lo = mid;
          }
          if (gap < 0.05 + 0.012 * z || behind < (d - was) * 1.5 + 0.12) { d = hi; uv = onScreen(p + r * d); hit = 1.0; break; }
        }
        covered = step(0.5, behind);
        under += (d - was) * covered;
        was = d;
      }
      if (hit < 0.5) {
        // out past the glass: the sky, or a garden farther than the walk. A ray that ends its walk behind a wall has not
        // got out: sent on, it came up over the roof and laid a pane of sky on the garage floor.
        if (covered > 0.5) return;
        vec3 v = p + r * 60.0;
        if (v.z > -0.05) return;
        uv = onScreen(v);
        if (uv.x < 0.0 || uv.x > 1.0 || uv.y > 1.0 || uv.y < 0.0 || zAt(uv) < FAR) return;
        hit = 1.0;
      }
      vec2 rim = min(uv, 1.0 - uv);
      hit *= smoothstep(0.0, 0.07, rim.x) * smoothstep(0.0, 0.09, rim.y);
      // A ray that spent a metre behind something solid, a parked car, has met its underside, not the wall beyond it.
      vec4 lit = texture2D(tLit, uv) * vec4(vec3(1.0 - 0.9 * smoothstep(0.5, 1.3, under)), 1.0);
      share *= hit * (1.0 - clamp(abs(lit.a), 0.0, 1.0)) * (1.0 - smoothstep(0.019, 0.026, P.y));
      gl_FragColor = vec4(min(lit.rgb, vec3(3.0)) * share, share);
    }`;
  // One plane, so its blur needs no depth: it only keeps off whatever is no floor.
  const MIRROR_SOFT_FS = `
    uniform sampler2D tSrc; uniform vec2 dir;
    varying vec2 vUv;
    void main() {
      vec4 sum = texture2D(tSrc, vUv); float w = 1.0;
      if (sum.a < 0.0) { gl_FragColor = sum; return; }
      for (int i = 1; i <= 4; i++) {
        float k = i == 4 ? 0.5 : 1.0;                               // two whole groups of four, so the pattern cancels exactly
        vec4 a = texture2D(tSrc, vUv + dir * float(i)), b = texture2D(tSrc, vUv - dir * float(i));
        if (a.a >= 0.0) { sum += a * k; w += k; }
        if (b.a >= 0.0) { sum += b * k; w += k; }
      }
      gl_FragColor = sum / w;
    }`;

  // Soft, broad noise is what the frame layering cannot average: it lets go of whatever no longer fits between its
  // neighbours, and a blotch forty pixels wide always looks like news. So the light and the mirrored floor keep a plain
  // running average of their own. It counts only while the lens stands still. A texel marked -1 (no floor) is left out.
  const CALM_FS = `
    uniform sampler2D tSrc; uniform sampler2D tSum; uniform float share;
    varying vec2 vUv;
    void main() {
      vec4 now = texture2D(tSrc, vUv), sum = texture2D(tSum, vUv);
      gl_FragColor = share > 0.999 || sum.a < 0.0 ? now : now.a < 0.0 ? sum : mix(sum, now, share);
    }`;

  // Averages the 4 by 4 rotations without crossing an edge: a tap counts only if it lies on the same surface.
  const SOFT_FS = `
    uniform sampler2D tSrc; uniform sampler2D tPre; uniform vec2 dir; uniform float zBase;
    varying vec2 vUv;
    void main() {
      vec4 c0 = texture2D(tPre, vUv);
      if (c0.w < 1e-5) { gl_FragColor = texture2D(tSrc, vUv); return; }
      float z = 1.0 / c0.w; vec3 n = c0.xyz * 2.0 - 1.0;
      vec4 q1 = texture2D(tPre, vUv + dir), q2 = texture2D(tPre, vUv - dir);
      // the surface's own slope across the blur, so a floor seen at a grazing angle still counts as one plane
      float g1 = q1.w - c0.w, g2 = c0.w - q2.w, g = abs(g1) < abs(g2) ? g1 : g2;
      vec4 sum = texture2D(tSrc, vUv); float w = 1.0;
      for (int i = 1; i <= 3; i++) {
        float f = float(i), k = exp(-f * f * 0.13);
        for (int j = 0; j < 2; j++) {
          float sg = j == 0 ? f : -f;
          vec4 q = texture2D(tPre, vUv + dir * sg);
          float off = abs(q.w - c0.w - g * sg) * z;                  // relative depth step
          float a = k * exp(-off * 90.0) * pow(max(dot(q.xyz * 2.0 - 1.0, n), 0.0), 12.0);
          sum += texture2D(tSrc, vUv + dir * sg) * a; w += a;
        }
      }
      gl_FragColor = sum / w;
    }`;

  const POINT_FS = `
    uniform sampler2D tSrc; uniform vec2 full;
    varying vec2 vUv;
    void main() { gl_FragColor = texture2D(tSrc, (floor(vUv * full) + 0.5) / full); }`;
  const HALF_FS = `
    uniform sampler2D tSrc;
    varying vec2 vUv;
    // (a single bad value would be blurred into a block)
    void main() { vec4 c = texture2D(tSrc, vUv); gl_FragColor = vec4(min(max(c.rgb, 0.), 80.), c.a); }`;

  const BLUR_FS = `
    uniform sampler2D tSrc; uniform vec2 dir;
    varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tSrc, vUv) * 0.2270270270;
      c += (texture2D(tSrc, vUv + dir * 1.3846153846) + texture2D(tSrc, vUv - dir * 1.3846153846)) * 0.3162162162;
      c += (texture2D(tSrc, vUv + dir * 3.2307692308) + texture2D(tSrc, vUv - dir * 3.2307692308)) * 0.0702702703;
      gl_FragColor = c;
    }`;

  const BRIGHT_FS = `
    uniform sampler2D tSrc; uniform float threshold; uniform float exposure;
    ${window.SerraSurvey.spacing}
    varying vec2 vUv;
    void main() {
      vec4 scene = texture2D(tSrc, vUv);
      vec3 c = min(max(scene.rgb, 0.), 200.) * exposure;
      float a = max(0.,scene.a);
      float l = max(c.r, max(c.g, c.b));
      float k = smoothstep(threshold, threshold * 2.0 + 0.5, l);
      // Reuse the two bloom blurs' spare alpha. A half sine puts a zero
      // at each gold line, with unit slope in metres. Paper through a
      // doorway and finished surfaces contribute zero to both contours.
      const float kScan = 3.14159265/surveyGap;
      float dst = -4.*scene.a-1.2;
      float field = dst > -surveyGap ? sin(dst*kScan)/kScan : 0.;
      field *= 1.-smoothstep(1.32,1.55,dst);
      gl_FragColor = vec4(c * k * (1.0 - a), field);
    }`;

  // Sun shafts: march each view ray through the sun's shadow map and count how
  // much of it is in sunlight. Every opening casts its own shaft, mullions and all.
  const SHAFT_FS = `
    #include <packing>
    uniform sampler2D tPre; uniform sampler2D tShadow; uniform mat4 shadowMat; uniform mat4 camWorld;
    uniform vec2 tanHalf; uniform vec2 lensOff; uniform float zBase; uniform float maxDist; uniform vec3 sunDir;
    varying vec2 vUv;
    float sunAt(vec3 w) {
      vec4 sc = shadowMat * vec4(w, 1.0); vec3 s = sc.xyz / sc.w;
      if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0 || s.z > 1.0) return 1.0;
      return step(s.z - 0.0015, unpackRGBAToDepth(texture2D(tShadow, s.xy)));
    }
    void main() {
      vec4 pre = texture2D(tPre, vUv);
      float z = pre.w < 1e-5 ? maxDist : min(1.0 / pre.w - 1.0 + zBase, maxDist);
      vec2 f = mod(gl_FragCoord.xy, 4.0);
      float j = mod(f.x * 4.0 + f.y * 9.0 + f.x * f.y, 16.0) / 16.0;      // fixed dither, blurred away later
      float acc = 0.0;
      for (int i = 0; i < 24; i++) {
        float d = z * (float(i) + j) / 24.0;
        acc += sunAt((camWorld * vec4(vec3((vUv * 2.0 - 1.0 + lensOff) * tanHalf * d, -d), 1.0)).xyz);
      }
      vec3 rd = normalize(mat3(camWorld) * vec3((vUv * 2.0 - 1.0 + lensOff) * tanHalf, -1.0));
      float phase = 0.3 + 1.7 * pow(max(dot(rd, sunDir), 0.0), 6.0);   // brighter looking toward the sun
      gl_FragColor = vec4(acc / 24.0 * z * phase, 0.0, 0.0, 1.0);
    }`;

  const FINISH_FS = `
    uniform float tagAlive;
    uniform sampler2D tScene; uniform sampler2D tAO; uniform sampler2D tMirror; uniform float mirrorOn; uniform sampler2D tBloom; uniform sampler2D tBloom2; uniform sampler2D tPre;
    uniform vec2 res; uniform vec2 preTexel; uniform float time;
    uniform float exposure; uniform float contrast; uniform float saturation; uniform float warmth; uniform float tint;
    uniform vec3 lift; uniform vec3 gain;
    uniform float aoAmt; uniform float gi; uniform float paint; uniform vec2 aoTexel; uniform float bloomAmt; uniform float halation;
    uniform float vignette; uniform float grain; uniform float chroma; uniform float fadeBlack; uniform vec3 fadeCol; uniform float grainPaper;
    uniform float vintage; uniform float print;
    uniform float dof; uniform float focus;
    uniform float paperOn; uniform vec3 paperCol; uniform vec3 inkCol; uniform float ink; uniform float inkReal; uniform float paperTex;
    uniform float inkTele; uniform float pixAng;
    uniform sampler2D tShaft; uniform float shafts; uniform float shaftAmp; uniform vec3 shaftCol;
    uniform sampler2D tSunDust; uniform sampler2D tSunDustB; uniform float sunDust;
    uniform float usePre;
    uniform float cardOn; uniform float cardScale; uniform float cardRot; uniform vec2 cardCenter; uniform float cardBorder;
    uniform float cardFlip; uniform float cardUnroll; uniform vec2 cardPtr; uniform vec3 tableCol; uniform vec3 cardPaper;
    varying vec2 vUv;

    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
    uniform float zBase;
    float zOf(float w) { return w < 1e-5 ? 5000.0 : min(1.0 / w - 1.0 + zBase, 5000.0); }
    uniform float inkAA;
    // Opt in (inkAA, with a multisampled prepass, opts.preMsaa). The plain edge test below is all or nothing per
    // pixel, so a line can only move in whole pixels and every edge crawls while the camera moves. Here the line
    // keeps the place the edge really has inside the pixel. A multisampled prepass stores, in an edge pixel, the
    // mix of the two surfaces by coverage a. Across the three pixels round the edge the first difference of that
    // is (1 - a, 1, a) times the step, so dividing by the step leaves a two pixel line whose weight slides with a.
    // Normals take it as it is. Depth first loses the slope of the surface it lies on (the smaller of the two
    // slopes just outside), so a floor seen at a grazing angle stays clean.
    float edgeAxis(vec2 uv, vec2 d, float z0) {
      vec4 a1 = texture2D(tPre, uv + d), b1 = texture2D(tPre, uv - d), a2 = texture2D(tPre, uv + 2.0 * d), b2 = texture2D(tPre, uv - 2.0 * d);
      float dn = length(a1.xyz - b1.xyz), rn = max(length(a2.xyz - b2.xyz), dn);
      float en = dn / max(rn, 1e-4) * smoothstep(0.35, 0.75, rn);
      float so = a2.w - a1.w, si = b1.w - b2.w, m = abs(so) < abs(si) ? so : si;
      float dw = abs((a1.w - b1.w) - 2.0 * m), rw = max(abs((a2.w - b2.w) - 4.0 * m), dw);
      // whether the step is worth a line is judged in metres, as in the plain test
      float za1 = zOf(a1.w), zb1 = zOf(b1.w), za2 = zOf(a2.w), zb2 = zOf(b2.w);
      float zo = za2 - za1, zi = zb1 - zb2, mz = abs(zo) < abs(zi) ? zo : zi;
      float rz = max(abs((za2 - zb2) - 4.0 * mz), abs((za1 - zb1) - 2.0 * mz));
      // (a narrower band than the plain test: with coverage in the samples a wide band left small things half drawn)
      float g = smoothstep(0.006, 0.012, rz / max(z0, 0.5));
      if (inkTele > 0.0) g = max(g, inkTele * smoothstep(1.6, 2.6, rz / max(z0 * pixAng, 1e-5)));
      return max(en, dw / max(rw, 1e-12) * g);
    }

    uniform float returnScan;
    uniform mat4 surveyEye;
    uniform vec2 jitUv; uniform vec2 surveyLens; uniform vec2 lensOff;
    ${window.SerraSurvey.print}
    // The walk is drawn a little smaller than the screen. A plain stretch blends neighbours and every edge
    // goes soft, so the stretch is a Catmull-Rom curve (it keeps an edge as steep as it was drawn) and a local
    // sharpen that never goes past the darkest or brightest neighbour, so there are no halos and no crawling.
    uniform vec2 srcSize; uniform float sharpen;
    vec3 toned(vec2 uv) { vec3 c = max(texture2D(tScene, uv).rgb, 0.0); return c / (1.0 + max(c.r, max(c.g, c.b))); }
    vec3 sampleSharp(vec2 uv) {
      vec2 at = uv * srcSize, c0 = floor(at - 0.5) + 0.5, f = at - c0, px = 1.0 / srcSize;
      vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
      vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f);
      vec2 w12 = w1 + w2, p0 = (c0 - 1.0) * px, p12 = (c0 + w2 / w12) * px, p3 = (c0 + 2.0) * px;
      vec3 n = toned(vec2(p12.x, p0.y)), s = toned(vec2(p12.x, p3.y)), w = toned(vec2(p0.x, p12.y)), e = toned(vec2(p3.x, p12.y));
      vec3 m = toned(p12);
      float wn = w12.x * w0.y, ws = w12.x * w3.y, ww = w0.x * w12.y, we = w3.x * w12.y, wm = w12.x * w12.y;
      vec3 c = (n * wn + s * ws + w * ww + e * we + m * wm) / (wn + ws + ww + we + wm);
      vec3 lo = min(m, min(min(n, s), min(w, e))), hi = max(m, max(max(n, s), max(w, e)));
      // contrast adaptive: full strength on fine detail, little on an edge that is already hard
      vec3 room = min(lo, 1.0 - hi) / max(hi, 1e-3);
      float k = sharpen * sqrt(clamp(min(room.r, min(room.g, room.b)) , 0.0, 1.0));
      c = clamp(c + (c - 0.25 * (n + s + w + e)) * k, lo, hi);
      return c / max(1.0 - max(c.r, max(c.g, c.b)), 1e-3);
    }
    vec3 sampleScene(vec2 uv) {
      vec3 c = sharpen > 0.0 ? sampleSharp(uv) : texture2D(tScene, uv).rgb;
      if (chroma > 0.0) {
        vec2 d = (uv - 0.5) * chroma;
        c.r = texture2D(tScene, uv + d).r;
        c.b = texture2D(tScene, uv - d).b;
      }
      return c;
    }

    // a sun-faded 1960s colour print
    vec3 kodak(vec3 c) {
      c = pow(max(c, 0.0), vec3(0.95, 1.0, 1.1));
      float l = lum(c);
      c = mix(vec3(l), c, 0.82);
      c = mix(c, c * vec3(1.07, 1.0, 0.86), smoothstep(0.35, 0.95, l));
      c = mix(c, c * vec3(0.98, 1.0, 1.08), 1.0 - smoothstep(0.0, 0.35, l));
      c = c * 0.86 + vec3(0.07, 0.055, 0.04);
      c.g *= 0.985;
      return c;
    }

    vec3 deskSurface(vec2 uv) {
      vec2 asp = vec2(res.x / res.y, 1.0);
      vec2 px2 = uv * res;
      // Matte charcoal-slate architectural studio table (Forbo Desktop linoleum / honed basalt drafting surface, zero brown)
      float m1 = vnoise(px2 * 0.42);
      float m2 = vnoise(px2 * 0.11);
      float m3 = vnoise(uv * asp * 3.8);
      float pebble = (m1 - 0.5) * 0.045 + (m2 - 0.5) * 0.032 + (m3 - 0.5) * 0.04;
      vec3 baseDark = tableCol * 0.86;
      vec3 baseLight = tableCol * 1.16 + vec3(0.008, 0.010, 0.013);
      vec3 col = mix(baseDark, baseLight, clamp(0.5 + pebble * 3.2, 0.0, 1.0));
      // Swaying overhead architectural studio task lamp pool + warm secondary fill
      vec2 lampPos = vec2(0.57, 0.54) + cardPtr * vec2(0.055, 0.045);
      vec2 lampD = (uv - lampPos) * asp * vec2(0.72, 0.92);
      float lamp = exp(-dot(lampD, lampD) * 1.45);
      col *= 0.60 + 0.62 * lamp;
      col += vec3(0.024, 0.019, 0.014) * pow(lamp, 1.85);
      // Precision architectural cutting-mat 50mm grid hairlines and 10mm intersection micro-ticks
      vec2 gCoord = (uv - cardPtr * 0.0018) * asp * 11.0;
      vec2 gridP = abs(fract(gCoord) - 0.5);
      float majorLine = smoothstep(0.0065, 0.0, min(gridP.x, gridP.y));
      float crossTick = smoothstep(0.009, 0.0, min(gridP.x, gridP.y)) * step(max(gridP.x, gridP.y), 0.045);
      vec2 subP = abs(fract(gCoord * 5.0) - 0.5);
      float minorDot = smoothstep(0.025, 0.0, length(subP));
      float gridMask = (majorLine * 0.24 + crossTick * 0.36 + minorDot * 0.13) * (0.32 + 0.68 * lamp);
      col = mix(col, col + vec3(0.036, 0.038, 0.040), gridMask);
      return col;
    }

    void main() {
      vec2 uv = vUv;
      // Blueprint sheet resting at an angle on the architect's dark slate desk, with stacked under-sheet and live unroll tube
      float region = 0.0;                                        // 0 scene, 1 border, 2 desk/under-sheet, 3 unrolling tube
      vec3 flatCol = vec3(0.0);
      float sheetCurlShade = 1.0;
      vec2 sheetLocalUV = vec2(0.5);
      float sheetEdgeK = 0.0;
      if (cardOn > 0.5) {
        vec2 asp = vec2(res.x / res.y, 1.0);
        float edgeK = clamp(cardBorder / 0.034, 0.0, 1.0);
        sheetEdgeK = edgeK;
        // Top sheet center shifts gently with pointer & idle breathing for physical levitation parallax
        vec2 topCenter = cardCenter + cardPtr * vec2(0.0042, 0.0034) * edgeK;
        vec2 p = (vUv - topCenter) * asp;
        float topRot = cardRot + cardPtr.x * 0.0035 * edgeK;
        float cr = cos(-topRot), sr = sin(-topRot);
        p = vec2(cr * p.x - sr * p.y, sr * p.x + cr * p.y);
        p.x /= max(cardFlip, 1e-3);
        vec2 hs = 0.5 * asp * cardScale;
        float bw = cardBorder * cardScale;
        vec2 fullHs = hs + bw;
        vec2 dd = abs(p) - fullHs;
        float deckle = ((vnoise(p * 180.0) - 0.5) * 0.0032 + (vnoise(p * 40.0) - 0.5) * 0.0022) * cardScale * edgeK;
        float outer = max(dd.x, dd.y) + deckle;
        vec2 di = abs(p) - hs;
        float inner = max(di.x, di.y);

        // Unroll sweep along the sheet's local X axis (0 = bare desk, 1 = fully unrolled blueprint)
        float unroll = clamp(cardUnroll, 0.0, 1.0);
        float tubeR = mix(0.042, 0.014, unroll) * cardScale;
        float rollX = mix(-fullHs.x - tubeR * 1.6, fullHs.x + tubeR * 2.4, unroll);
        bool inRollSpanY = abs(p.y) <= fullHs.y + 0.006 * cardScale;

        // Second stacked architectural under-sheet (Sheet A-100, rotated +1.4 deg in opposite direction beneath the main sheet)
        vec2 underCenter = cardCenter + vec2(-0.013, -0.009) * edgeK - cardPtr * vec2(0.0026, 0.0020) * edgeK;
        vec2 pu = (vUv - underCenter) * asp;
        float uRot = 0.022 * edgeK - cardPtr.x * 0.002 * edgeK;
        float cru = cos(-uRot), sru = sin(-uRot);
        pu = vec2(cru * pu.x - sru * pu.y, sru * pu.x + cru * pu.y);
        vec2 underHs = fullHs * vec2(0.985, 0.975);
        vec2 ddu = abs(pu) - underHs;
        float deckleU = ((vnoise(pu * 160.0 + 7.3) - 0.5) * 0.0028) * cardScale * edgeK;
        float outerU = max(ddu.x, ddu.y) + deckleU;
        float underVisible = step(0.15, edgeK) * smoothstep(0.08, 0.35, unroll);

        if (unroll <= 0.001) {
          region = 2.0;
          flatCol = deskSurface(vUv);
        } else if (inRollSpanY && unroll < 0.996 && abs(p.x - rollX) <= tubeR) {
          // 3D rolled blueprint paper cylinder moving across the desk
          region = 3.0;
          float cylX = (p.x - rollX) / max(tubeR, 1e-4);
          float nz = sqrt(max(0.0, 1.0 - cylX * cylX));
          float lit = clamp(0.42 + 0.48 * (-0.32 * cylX + 0.94 * nz) + 0.18 * pow(nz, 4.0), 0.22, 1.06);
          float wrap = fract((asin(clamp(cylX, -0.99, 0.99)) + unroll * 18.0) * 1.4);
          float seam = smoothstep(0.04, 0.0, abs(wrap - 0.52)) * 0.22;
          float faintGrid = smoothstep(0.03, 0.0, min( abs(fract(p.y * 28.0) - 0.5), abs(fract(wrap * 6.0) - 0.5) )) * 0.08;
          flatCol = cardPaper * lit * (1.0 - seam - faintGrid);
        } else if (outer > 0.0 || p.x > rollX) {
          region = 2.0;
          flatCol = deskSurface(vUv);

          // 1. If pixel falls inside the stacked architectural under-sheet (Sheet A-100), render its warm vellum stock & CAD grid
          if (underVisible > 0.01 && outerU <= 0.0 && pu.x <= rollX - 0.012) {
            float uFibre = vnoise(pu * res * 0.18) * 0.04;
            vec3 uPaper = cardPaper * vec3(0.84, 0.82, 0.78) * (0.96 + uFibre);
            // Faint blueprint grid and border rule on the under-sheet
            vec2 ug = abs(fract(pu * 26.0) - 0.5);
            float uGrid = smoothstep(0.022, 0.0, min(ug.x, ug.y)) * 0.12;
            float uRule = 1.0 - smoothstep(0.001, 0.0022, abs(outerU + bw * 0.38));
            uPaper = mix(uPaper, inkCol, uGrid + uRule * 0.38);
            // Lit 3D paper thickness bevel along the under-sheet's outer cut edge
            float uRim = 1.0 - smoothstep(0.0, 2.2 / res.y, -outerU);
            uPaper += vec3(0.14, 0.13, 0.11) * uRim;
            flatCol = mix(flatCol, uPaper, underVisible);
          } else if (underVisible > 0.01 && outerU > 0.0) {
            // Warm rim glow and contact shadow around the under-sheet on the dark slate mat
            float uRimGlow = exp(-outerU * 85.0) * 0.055 * underVisible;
            flatCol += vec3(0.95, 0.65, 0.38) * uRimGlow;
          }

          // 2. Warm bounced-light halo & deep 3D elevation shadow cast by the top blueprint sheet onto the under-sheet and dark table
          vec2 shadowOff = vec2(0.009, -0.016) + cardPtr * vec2(0.0035, 0.0030);
          vec2 ps = (vUv - topCenter - shadowOff * edgeK) * asp;
          ps = vec2(cr * ps.x - sr * ps.y, sr * ps.x + cr * ps.y); ps.x /= max(cardFlip, 1e-3);
          vec2 ds = abs(ps) - fullHs;
          float so = max(ds.x, max(ds.y, ps.x - rollX));
          float contact = 1.0 - smoothstep(0.0, 0.008, max(outer, p.x - rollX));
          float umbra = 1.0 - smoothstep(0.0, 0.048, so);
          float penumbra = 1.0 - smoothstep(0.0, 0.11, so);
          flatCol *= 1.0 - (0.52 * contact + 0.36 * umbra + 0.16 * penumbra) * clamp(cardScale * 1.25, 0.0, 1.0) * edgeK;

          // Warm studio lamp rim-reflection on the dark table right outside the sunlit top/left paper edges
          float topLeftBias = clamp((-p.x / max(fullHs.x, 1e-3)) * 0.45 + (p.y / max(fullHs.y, 1e-3)) * 0.55, 0.0, 1.0);
          float tableHalo = exp(-max(outer, 0.0) * 62.0) * edgeK * unroll;
          flatCol += (vec3(0.96, 0.88, 0.74) * (0.048 + 0.055 * topLeftBias) + vec3(0.94, 0.34, 0.08) * 0.028) * tableHalo;

          // Extra shadow cast ahead of the unrolling cylinder onto the desk
          if (inRollSpanY && unroll < 0.996 && p.x > rollX + tubeR) {
            float dTube = p.x - (rollX + tubeR);
            flatCol *= 1.0 - 0.52 * exp(-dTube / max(tubeR * 1.8, 1e-4));
          }
        } else if (inner > 0.0) {
          region = 1.0;
          float age = smoothstep(bw * 0.25, 0.0, -outer) * 0.15 + vnoise(p * 30.0) * 0.032;
          flatCol = mix(cardPaper, cardPaper * vec3(0.93, 0.88, 0.79), age);
          // Crisp 3D lit paper cut-edge bevel along the outer perimeter of the top sheet
          float cutBevel = (1.0 - smoothstep(0.0, 2.4 / res.y, -outer)) * edgeK;
          float sunEdge = clamp((-p.x / max(fullHs.x, 1e-3)) * 0.4 + (p.y / max(fullHs.y, 1e-3)) * 0.6 + 0.35, 0.0, 1.0);
          flatCol = mix(flatCol, vec3(1.0, 0.99, 0.96), cutBevel * (0.45 + 0.45 * sunEdge));
          // Subtle corner curl lift shading at bottom-right of the sheet
          float brCorner = smoothstep(0.22, 0.0, length(p - vec2(fullHs.x, -fullHs.y)));
          flatCol *= 1.0 + 0.045 * brCorner * sin(time * 1.2) * edgeK;
          // Crisp architectural sheet border rule inside the cotton margin
          float rulePos = abs(inner - bw * 0.36);
          float ruleW = max(1.5 / res.y, 0.0012) * cardScale;
          float rule = 1.0 - smoothstep(ruleW * 0.5, ruleW * 1.4, rulePos);
          flatCol = mix(flatCol, inkCol, rule * 0.58);
          if (unroll < 0.996 && rollX - tubeR - p.x < tubeR * 2.2) {
            float dBehind = max(0.0, (rollX - tubeR) - p.x);
            flatCol *= 1.0 - 0.18 * exp(-dBehind / max(tubeR * 0.9, 1e-4));
          }
        } else {
          uv = p / (2.0 * hs) + 0.5;
          sheetLocalUV = uv;
          // Subtle traveling studio lamp sheen across the blueprint paper
          vec2 sheenD = uv - (vec2(0.48, 0.52) + cardPtr * 0.18);
          float paperSheen = exp(-dot(sheenD, sheenD) * 2.8) * 0.045 * edgeK;
          sheetCurlShade = 0.975 + paperSheen;
          if (unroll < 0.996 && rollX - tubeR - p.x < tubeR * 2.2) {
            float dBehind = max(0.0, (rollX - tubeR) - p.x);
            sheetCurlShade *= 1.0 - 0.18 * exp(-dBehind / max(tubeR * 0.9, 1e-4));
          }
        }
      }
      if (region > 0.5) {
        vec3 fc = flatCol;
        vec2 qq = vUv - 0.5; qq.x *= res.x / res.y;
        fc *= mix(1.0, smoothstep(1.25, 0.22, length(qq)), vignette * 0.45);
        fc += (hash(vUv * res + fract(time * 13.0) * 431.0) - 0.5) * grain;
        fc = mix(fc, fadeCol, fadeBlack);
        gl_FragColor = vec4(clamp(fc, 0.0, 1.0), 1.0);
        return;
      }
      vec4 sc = texture2D(tScene, uv);
      // (a plant leaves its reach in the wind here, see shared/sway.js)
      float windy = tagAlive * step(.0065, sc.a) * step(sc.a, .0125) * (sc.a < .0095 ? .20 + 125. * (sc.a - .0070) : .55 + 125. * (sc.a - .0100));
      if (sc.a > .0065 && sc.a < .0125) sc.a = 0.;
      vec3 hdr = sampleScene(uv);
      float paper = paperOn * max(0.,sc.a);

      // depth of field: small golden-angle gather, radius from distance to focus
      if (dof > 0.0 && usePre > 0.5) {
        float z = zOf(texture2D(tPre, uv).w);
        float coc = clamp(abs(z - focus) / max(z, 0.1) * dof, 0.0, 1.0);
        if (coc > 0.02) {
          vec3 acc = hdr; float wsum = 1.0;
          float r = coc * 9.0;
          for (int i = 0; i < 16; i++) {
            float fi = float(i) + 0.5;
            float a = fi * 2.39996;
            vec2 o = vec2(cos(a), sin(a)) * sqrt(fi / 16.0) * r / res;
            acc += texture2D(tScene, uv + o).rgb; wsum += 1.0;
          }
          hdr = acc / wsum;
        }
      }

      // contact shadows and the bounce go on before the tone curve, each half resolution texel
      // counted only as far as it belongs to this pixel's surface
      if (aoAmt > 0.0) {
        vec4 here = texture2D(tPre, uv);
        vec2 g = uv / aoTexel - 0.5, b0 = floor(g), fr = g - b0;
        vec4 lt = vec4(0.0), mir = vec4(0.0), flat_ = vec4(0.0); float ws = 1e-4, mws = 0.0;
        for (int j = 0; j < 4; j++) {
          vec2 o = vec2(mod(float(j), 2.0), floor(float(j) * 0.5));
          vec2 tuv = (b0 + o + 0.5) * aoTexel;
          vec4 q = texture2D(tPre, tuv);
          float same = 1e-3 + exp(-abs(q.w - here.w) / max(here.w, 1e-5) * 40.0) * pow(max(dot(q.xyz * 2.0 - 1.0, here.xyz * 2.0 - 1.0), 0.0), 6.0);
          vec2 m = mix(1.0 - fr, fr, o);
          float wt = m.x * m.y * same;
          lt += texture2D(tAO, tuv) * wt; ws += wt;
          if (mirrorOn > 0.0) { vec4 m4 = texture2D(tMirror, tuv); if (m4.a >= 0.0) { float b = m.x * m.y + 0.02; mir += m4 * b; flat_ += q * b; mws += b; } }
        }
        lt /= ws;
        // contact shadows only near the lens: far away the depth is too coarse and AO turns into stripes
        // (behind the gold line of a scan they grow in over its last metre. They used to snap on 1.2 m behind it, a hard
        // curve that followed the scan over every wall)
        float aoFar = (1.0 - smoothstep(90.0, 220.0, zOf(here.w))) * (1.0 - paper) * smoothstep(-0.22, 0.0, sc.a);
        // The scene keeps no separate albedo. Its hue at this pixel stands in for one.
        float hl = lum(hdr);
        // That stand-in is too generous to a dark skin, which took in three times the light it can and went grey. In the
        // rooms with a paint chosen by number (paint = 1) it is held to what the surface really returns.
        vec3 tone = hdr * mix(1.0 / (hl + 0.30), 0.67 / (hl * 0.35 + 0.80), paint);
        hdr *= mix(1.0, lt.a, aoAmt * aoFar);
        hdr += tone * lt.rgb * gi * aoFar;
        // what the polished floor shows of the room covers that much of the floor itself
        // (a texel that is no floor is left out rather than counted as nothing, or a thin inlay breaks into dashes)
        mir *= mirrorOn * aoFar / max(mws, 1e-5);
        if (mir.a > 0.004 && mws > 0.0) {
          // How much of this pixel, and of the four corners round it, really is that floor. The edge of a sofa in front
          // of it used to take the whole reflection from its neighbours and came out ragged, like a torn cut-out.
          flat_ /= mws;
          vec3 lie = normalize(flat_.xyz * 2.0 - 1.0);
          float whole = 0.0, self = 0.0;
          for (int j = 0; j < 5; j++) {
            vec2 o = j == 4 ? vec2(0.0) : vec2(j < 2 ? -0.7 : 0.7, mod(float(j), 2.0) < 0.5 ? -0.7 : 0.7);
            vec4 t = texture2D(tPre, uv + o / srcSize);
            self = smoothstep(0.90, 0.97, dot(normalize(t.xyz * 2.0 - 1.0), lie))
              * (1.0 - smoothstep(0.05, 0.12, abs(t.w - flat_.w) / max(flat_.w, 1e-5)));
            whole += 0.2 * self;                                       // (the last of the five is the pixel itself)
          }
          mir *= whole * self;
          // a joint, an inlay or an open pore is a gap in the polish: much darker than the floor round it, and it mirrors nothing
          vec2 off = 5.0 / srcSize;
          float round_ = 0.25 * (lum(texture2D(tScene, uv + vec2(off.x, 0.0)).rgb) + lum(texture2D(tScene, uv - vec2(off.x, 0.0)).rgb)
            + lum(texture2D(tScene, uv + vec2(0.0, off.y)).rgb) + lum(texture2D(tScene, uv - vec2(0.0, off.y)).rgb));
          mir *= smoothstep(0.22, 0.62, lum(texture2D(tScene, uv).rgb) / max(round_, 1e-4));
          hdr = hdr * (1.0 - min(mir.a, 1.0)) + mir.rgb;
        }
      }
      vec4 fine = texture2D(tBloom, uv), wide = texture2D(tBloom2, uv);
      vec3 bl = fine.rgb * 0.6 + wide.rgb * 0.8;
      hdr += bl * bloomAmt;
      hdr += bl * vec3(1.0, 0.25, 0.1) * halation;
      // sunlit air along the ray, saturating, so a whole sunny view turns hazy rather than white
      if (shafts > 0.0) hdr += shaftCol * (1.0 - exp(-texture2D(tShaft, uv).r * shafts)) * shaftAmp * (1.0 - paper);

      vec3 c = aces(hdr * exposure);
      c = pow(c, vec3(1.0 / 2.2));

      // grade
      c.r *= 1.0 + warmth * 0.08; c.b *= 1.0 - warmth * 0.1; c.g *= 1.0 + tint * 0.04;
      float l = lum(c);
      c = mix(vec3(l), c, saturation);
      c = (c - 0.5) * contrast + 0.5;
      c = lift + c * (gain - lift);
      if (vintage > 0.0) c = mix(c, kodak(c), vintage);

      // paper: drawing regions show paper with hatching and ink edges
      if (paperOn > 0.0) {
        float hatch = sc.a > 0.995 ? clamp(sc.r, 0.0, 1.0) : 0.0;
        float fibre = vnoise(uv * res * vec2(0.15, 0.55)) * 0.5 + vnoise(uv * res * 0.012) * 0.5;
        vec3 pc = paperCol * (1.0 - paperTex * (fibre - 0.5) * 0.12);
        pc = mix(pc, inkCol, hatch * 0.85);
        c = mix(c, pc, paper);
      }
      if (ink > 0.0 && usePre > 0.5) {
        vec2 t = preTexel;
        vec4 p0 = texture2D(tPre, uv);
        vec4 p1 = texture2D(tPre, uv + vec2(t.x, 0.0)), p2 = texture2D(tPre, uv - vec2(t.x, 0.0));
        vec4 p3 = texture2D(tPre, uv + vec2(0.0, t.y)), p4 = texture2D(tPre, uv - vec2(0.0, t.y));
        float nd = length(p1.xyz - p2.xyz) + length(p3.xyz - p4.xyz);
        float z0 = zOf(p0.w);
        // second derivative of depth: flat but grazing planes stay clean
        float zl = (abs(zOf(p1.w) + zOf(p2.w) - 2.0 * z0) + abs(zOf(p3.w) + zOf(p4.w) - 2.0 * z0)) / max(z0, 0.5);
        float e = clamp(smoothstep(0.35, 0.8, nd) + smoothstep(0.006, 0.014, zl), 0.0, 1.0);
        // telephoto: judge a depth step against the size of one pixel at that depth,
        // so a table seen from 1 km away still gets its outline
        if (inkTele > 0.0) {
          float zs = (abs(zOf(p1.w) + zOf(p2.w) - 2.0 * z0) + abs(zOf(p3.w) + zOf(p4.w) - 2.0 * z0)) / max(z0 * pixAng, 1e-5);
          e = max(e, inkTele * smoothstep(2.0, 6.0, zs));
        }
        if (inkAA > 0.5) e = clamp(length(vec2(edgeAxis(uv, vec2(t.x, 0.0), z0), edgeAxis(uv, vec2(0.0, t.y), z0))), 0.0, 1.0);
        e *= 1.0 - smoothstep(focus + 25.0, focus + 60.0, z0);
        float strength = ink * mix(inkReal, 1.0, paper);
        c = mix(c, inkCol, e * strength);
        if(sc.a<-.0001 && p0.w>.00001){
          vec3 pos=(surveyEye*vec4(vec3((uv*2.-1.+lensOff)*surveyLens,-1.)*z0,1.)).xyz+vec3(30.,0.,24.);
          vec3 n=mat3(surveyEye)*(p0.xyz*2.-1.);
          float ds=clamp(z0*surveyLens.y*2./res.y,.001,.09);
          float fibre=vnoise(uv*res*vec2(.15,.55))*.5+vnoise(uv*res*.012)*.5;
          vec3 page=mix(paperCol*(1.-paperTex*(fibre-.5)*.12),inkCol,e);
          // Fold about the midpoint to recover the nearest contour.
          // Retain the surface distance away from the two lines and
          // on distant surfaces where a pixel covers many centimetres.
          float dst=-4.*sc.a-1.2;
          float filtered=mix(fine.a,wide.a,.90);
          float offset=min(dst,surveyGap-dst);
          float weight=mix(.95,.52,smoothstep(.01,.03,ds))*(1.-smoothstep(.12,.43,abs(offset)));
          float soft=dst+(filtered-offset)*sign(.5*surveyGap-dst)*weight;
          c=surveyPrint(pos,n,page,c,soft,e,ds);
        }

        // Live architectural blueprint scan wave gliding across the 2D floor plan at rest on the Hero desk
        if (cardOn > 0.5 && sheetEdgeK > 0.15 && cardUnroll > 0.99) {
          float scanAxis = sheetLocalUV.x * 0.78 + (1.0 - sheetLocalUV.y) * 0.22;
          float scanPos = fract(time * 0.14) * 1.44 - 0.22;
          float distScan = scanPos - scanAxis;
          float scanLead = exp(-pow(distScan / 0.012, 2.0));
          float scanTrail = smoothstep(0.18, 0.0, distScan) * step(0.0, distScan);
          float inkMask = clamp(e * 1.15 + (1.0 - lum(c)) * 0.85, 0.0, 1.0);
          vec2 sg = abs(fract(sheetLocalUV * vec2(36.0, 22.0)) - 0.5);
          float cadGrid = smoothstep(0.025, 0.0, min(sg.x, sg.y));
          vec3 scanCol = vec3(0.94, 0.31, 0.06);
          c = mix(c, scanCol, (scanLead * 0.72 * inkMask + scanTrail * 0.22 * inkMask + scanLead * 0.14 + scanTrail * cadGrid * 0.10) * sheetEdgeK);
        }
      }

      // dust, drawn after the drawing: a sharp core plus a soft halo, screened on
      if (sunDust > 0.0) {
        vec3 d = texture2D(tSunDust, uv).rgb + texture2D(tSunDustB, uv).rgb * 0.8;
        c = 1.0 - (1.0 - c) * (1.0 - clamp(d * sunDust, 0.0, 1.0));
      }

      vec2 q = uv - 0.5; q.x *= res.x / res.y;
      c *= mix(1.0, smoothstep(1.15, 0.2, length(q)), vignette);
      if (print > 0.0) {
        // fine halftone screen and paper tooth, only really seen on the small card
        vec2 pp = mat2(0.7071, -0.7071, 0.7071, 0.7071) * (uv * res) / 3.2;
        float dotv = length(fract(pp) - 0.5);
        float ink2 = 1.0 - lum(c);
        float scr = smoothstep(ink2 * 0.62 + 0.04, ink2 * 0.62 - 0.06, dotv);
        c = mix(c, c * (0.92 + 0.16 * (1.0 - scr)), print);
        c *= 1.0 - print * 0.06 * (vnoise(uv * res * 0.4) - 0.5);
      }
      // grainPaper 0 keeps the moving grain off drawing regions, so a sheet of paper holds still
      c *= sheetCurlShade;
      c += (hash(uv * res + fract(time * 13.0) * 431.0) - 0.5) * grain * mix(1.0, grainPaper, paper);
      c = mix(c, fadeCol, fadeBlack);
      // Uncover the registered architectural model from the drive out.
      // Use the room survey's actual surface grid, with a projected front
      // so even the distant hills and the gaps between leaves return to paper.
      float coverage=1.;
      if(returnScan>0.) {
        vec4 hit=texture2D(tPre,uv);
        vec3 ray=(surveyEye*vec4((uv*2.-1.+lensOff)*surveyLens,-1.,0.)).xyz;
        bool solid=hit.a>.0001;
        float z=solid?zOf(hit.a):surveyEye[3].y/max(.02,-ray.y);
        vec3 point=surveyEye[3].xyz+z*ray+vec3(30.,0.,24.);
        vec3 n=solid?mat3(surveyEye)*(hit.xyz*2.-1.):vec3(0.,1.,0.);
        float side=(uv.x-.5)*min(res.x/res.y,2.);
        float bend=.19*side*side;
        float lift=solid?clamp(point.y,0.,5.):0.;
        float front=uv.y+bend-.015*lift+.004*sin(15.*side+uv.y*7.);
        float delta=(mix(-.14,1.34,returnScan)-front)*18.;
        float ds=clamp(z*surveyLens.y*2./res.y,.003,.116);
        vec3 page=vec3(.961,.945,.906);
        // Widen the spacing with altitude so individual intersections
        // remain distinct as the first bedrooms come into the frame.
        float spacing=.438;
        vec3 mesh=surveyPrint(point*spacing,n,page,c,delta,0.,ds*spacing);
        c=mix(c,mesh,smoothstep(-1.2,-.45,delta));
        coverage=1.-smoothstep(.44,1.49,delta);
      }
      // Water and fire mark themselves with a trace of alpha far too small to show. The pass that lays frames over
      // each other reads the mark and keeps only the last few there, or a swimming fish would lose its scales.
      float alive = tagAlive * step(.002, sc.a) * step(sc.a, .0065);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0)*coverage, windy > 0. ? windy : mix(coverage, 1.0 - alive, tagAlive));
    }`;

  // Every frame is drawn on a grid nudged by a fraction of a pixel, and this pass lays it over the frames before
  // it. The depth under each pixel says where that point stood a frame ago, so the earlier picture is carried
  // along with the camera instead of smeared. A few frames give a picture at the full resolution of the screen
  // from a smaller one, with every thin line, needle and thread smoothed. What has really changed (a leaf, a
  // ripple, a door) falls outside the range of its neighbours today and is let go at once.
  const HOLD_FS = `
    uniform sampler2D tCur; uniform sampler2D tHist; uniform sampler2D tDepth; uniform sampler2D tWas; uniform vec2 jitWas;
    uniform vec2 inSize; uniform vec2 outSize; uniform vec2 jit; uniform mat4 eye; uniform mat4 prevVP; uniform vec4 lensK;
    uniform vec2 clip; uniform float rest; uniform float fresh;
    ${window.SerraSway ? window.SerraSway.pass : 'vec3 swayed(vec3 w,float m){return vec3(0.);}'}
    varying vec2 vUv;
    vec3 enc(vec3 c) { return vec3(dot(c, vec3(.25, .5, .25)), .5 * (c.r - c.b), dot(c, vec3(-.25, .5, -.25))); }
    vec3 dec(vec3 c) { float t = c.x - c.z; return vec3(t + c.y, c.x + c.z, t - c.y); }
    // Catmull-Rom in five reads, so carrying the picture along does not soften it
    vec4 past(vec2 uv) {
      vec2 p = uv * outSize, b = floor(p - .5) + .5, f = p - b;
      vec2 w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f);
      vec2 m = w1 + w2, a = (b - 1.) / outSize, c = (b + w2 / m) / outSize, d = (b + 2.) / outSize;
      vec4 k = texture2D(tHist, c);
      float s1 = m.x * m.y, s2 = m.x * w0.y, s3 = w0.x * m.y, s4 = w3.x * m.y, s5 = m.x * w3.y;
      vec3 t = k.rgb * s1 + texture2D(tHist, vec2(c.x, a.y)).rgb * s2 + texture2D(tHist, vec2(a.x, c.y)).rgb * s3
        + texture2D(tHist, vec2(d.x, c.y)).rgb * s4 + texture2D(tHist, vec2(c.x, d.y)).rgb * s5;
      return vec4(max(t / (s1 + s2 + s3 + s4 + s5), 0.), k.a);
    }
    // three reads a side that pass exactly through the drawn pixels (Dodgson's quadratic)
    vec2 span3(vec2 x) { x = abs(x); return mix(1. - 2. * x * x, x * x - 2.5 * x + 1.5, step(.5, x)); }
    void main() {
      vec2 S = vUv * inSize + jit, base = floor(S) + .5, px = 1. / inSize, up = outSize / inSize;
      vec3 mu = vec3(0.), sq = vec3(0.), near = vec3(0.), soft = vec3(0.), lo = vec3(9.), hi = vec3(-9.);
      float wn = 0., front = 1.1, alive = 0., mark = 1.;
      for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) {
        vec2 o = vec2(float(i), float(j)), at = (base + o) * px, d = base + o - S, e = d * up;
        vec4 raw = texture2D(tCur, at);
        vec3 c = enc(raw.rgb);
        float deep = texture2D(tDepth, at).x;
        if (deep < front) { front = deep; mark = raw.a; }
        if (raw.a < .15 || raw.a > .85) alive += (1. - raw.a) / 9.;
        mu += c; sq += c * c; lo = min(lo, c); hi = max(hi, c);
        float a = exp(-2.3 * dot(e, e)); vec2 b2 = span3(d); float b = b2.x * b2.y;
        near += c * a; wn += a; soft += c * b;
      }
      mu /= 9.; soft = clamp(soft, lo, hi); near = near / max(wn, 1e-4);
      vec3 dev = sqrt(max(sq / 9. - mu * mu, 0.));
      float z = min(4000., clip.x * clip.y / (clip.y - front * (clip.y - clip.x)));
      vec4 stands = eye * vec4((vUv * 2. - 1. + lensK.zw) * lensK.xy * z, -z, 1.);
      if (mark > .15 && mark < .85) stands.xyz += swayed(stands.xyz, mark);
      vec4 was = prevVP * stands;
      vec2 at = was.xy / was.w * .5 + .5;
      float hold = fresh > .5 || was.w <= 0. || any(lessThan(at, vec2(0.))) || any(greaterThan(at, vec2(1.))) ? 0. : 1.;
      // What stood here a frame ago? If it was something nearer, this point has only now come out from behind it.
      vec2 o0 = at * inSize + jitWas - .5, oc = (floor(o0) + .5) * px, f = fract(o0);
      vec2 s0 = texture2D(tWas, oc).xy, s1 = texture2D(tWas, oc + vec2(px.x, 0.)).xy, s2 = texture2D(tWas, oc + vec2(0., px.y)).xy, s3 = texture2D(tWas, oc + px).xy;
      vec4 stood = vec4(s0.x, s1.x, s2.x, s3.x);
      vec4 same = smoothstep(vec4(.93), vec4(.97), (stood + .01) / was.w);
      float share = dot(same, vec4((1. - f.x) * (1. - f.y), f.x * (1. - f.y), (1. - f.x) * f.y, f.x * f.y));
      // And the other way round, something new in front. Today's depth is the nearest of nine pixels, so yesterday's has
      // to be as well (.y), or every outline before a far wall would start over each frame and stay jagged for good.
      float least = min(min(s0.y, s1.y), min(s2.y, s3.y));
      hold *= smoothstep(.35, .95, share) * (1. - (1. - rest) * smoothstep(1.08, 1.16, (least - .03) / was.w));
      vec4 h = past(at);
      vec3 old = enc(h.rgb);
      // Let go of what no longer fits between the neighbours.
      float g = mix(mix(1.15, 2.7, rest), .95, alive);
      vec3 half_ = dev * g + .0015, off = old - mu;
      vec3 q = abs(off) / half_;
      float over = max(q.x, max(q.y, q.z));
      if (over > 1.) old = mu + off / over;
      float kept = h.a * 32. * hold;
      kept = min(kept, mix(mix(8., 30., rest), 3.5, alive));
      kept *= 1. - .5 * smoothstep(1.3, 5., over);
      // A swimming fish has too few layers behind it to be put together pixel by pixel: each pixel would show the frame
      // that happened to land nearest, and an outline on the move turns into the teeth of a comb.
      float live = smoothstep(.80, 1., alive);         // (only well inside the water: along a bank or a trunk the layers must go on)
      float w = mix(max(wn, mix(.10, .03, rest)), .8, live);
      vec3 now = mix(soft, near, clamp(kept / 5., 0., 1.) * smoothstep(.02, .25, wn) * (1. - live));
      vec3 c = (old * kept + now * w) / (kept + w);
      gl_FragColor = vec4(clamp(dec(c), 0., 1.), min(32., kept + w) / 32.);
    }`;
  const FAR_FS = `
    uniform sampler2D tDepth; uniform vec2 clip; varying vec2 vUv;
    float far_(float d) { return min(4000., clip.x * clip.y / (clip.y - d * (clip.y - clip.x))); }
    void main() {
      ivec2 at = ivec2(gl_FragCoord.xy), top = textureSize(tDepth, 0) - 1;
      float d = texelFetch(tDepth, at, 0).x, m = d;
      for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) m = min(m, texelFetch(tDepth, clamp(at + ivec2(i, j), ivec2(0), top), 0).x);
      gl_FragColor = vec4(far_(d), far_(m), 0., 1.);
    }`;
  // The finished picture to the screen: edges brought up without halos, the trace of grain, and a dither that
  // keeps long gradients on plaster and sky free of steps.
  const SHOW_FS = `
    uniform sampler2D tHist; uniform vec2 outSize; uniform float sharpen; uniform float grain; uniform float time;
    varying vec2 vUv;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() {
      vec2 t = 1. / outSize;
      vec3 c = texture2D(tHist, vUv).rgb;
      vec3 a = texture2D(tHist, vUv + vec2(t.x, 0.)).rgb, b = texture2D(tHist, vUv - vec2(t.x, 0.)).rgb;
      vec3 d = texture2D(tHist, vUv + vec2(0., t.y)).rgb, e = texture2D(tHist, vUv - vec2(0., t.y)).rgb;
      vec3 lo = min(c, min(min(a, b), min(d, e))), hi = max(c, max(max(a, b), max(d, e)));
      vec3 room = sqrt(clamp(min(lo, 1. - hi) / max(hi, vec3(1e-3)), 0., 1.));
      float k = -min(room.g, min(room.r, room.b) + .25) * sharpen * .16;
      c = clamp((c + (a + b + d + e) * k) / (1. + 4. * k), min(lo, c), max(hi, c));
      float n = hash(gl_FragCoord.xy + fract(time * 13.) * 431.) + hash(gl_FragCoord.yx + fract(time * 7.) * 217.) - 1.;
      gl_FragColor = vec4(c + n * (grain * .5 + .5 / 255.), 1.);
    }`;
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

  const NO_DAY = 'uniform mat4 eyeWorld; uniform float daylight; float windowLight(vec3 P, vec3 N) { return 1.0; }';

  class Finisher {
    // the rooms and their windows (window-light.js)
    daylight(rooms, fall) {
      const w = window.SerraWindowLight.build(THREE, rooms, fall), U = this.mAO.uniforms;
      Object.assign(U, w.uniforms);
      this.mAO.fragmentShader = this.aoCode.replace('__DAY__', w.glsl);
      this.mAO.needsUpdate = true;
    }
    // floors: [{ box: [x0, z0, x1, z1], strong, rough }] in world metres
    floors(list) {
      const U = this.mMirror.uniforms, T = THREE;
      U.flBox.value = list.map((f) => new T.Vector4(...f.box));
      U.flSkin.value = list.map((f) => new T.Vector4(f.strong, f.rough, f.base, 0));
      this.mMirror.fragmentShader = MIRROR_FS.replace(/FLOORS/g, list.length);
      this.mMirror.needsUpdate = true;
      this.hasFloors = list.length > 0;
    }
    constructor(renderer, opts) {
      this.r = renderer;
      this.opts = Object.assign({ ao: true, pre: true, preScale: 0.5, msaa: 4 }, opts || {});
      this.quadScene = new THREE.Scene();
      this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
      this.quad.frustumCulled = false;
      this.quadScene.add(this.quad);
      const mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
      this.lensOff = { value: new THREE.Vector2() };
      this.mPoint = mk(POINT_FS, { tSrc: { value: null }, full: { value: new THREE.Vector2(1, 1) } });
      this.mHalf = mk(HALF_FS, { tSrc: { value: null } });
      this.preMat = new THREE.ShaderMaterial({ vertexShader: PRE_VS, fragmentShader: PRE_FS, side: THREE.DoubleSide, clipping: true, uniforms: { zBase: { value: 0 } } });
      const light = AO_FS.replace('__TAPS__', this.opts.preMsaa ? '16' : '10').replace('__AOK__', '4.2');
      this.aoCode = light;
      this.mAO = mk(light.replace('__DAY__', NO_DAY), { daylight: { value: 0 }, eyeWorld: { value: new THREE.Matrix4() }, tPre: { value: null }, tLit: { value: null }, res: { value: new THREE.Vector2() }, tanHalf: { value: new THREE.Vector2() }, lensOff: this.lensOff,
        radius: { value: 0.6 }, giRadius: { value: 1.8 }, gi: { value: 0 }, wide: { value: 0 }, beat: { value: 0 }, bias: { value: 0.006 }, zBase: { value: 0 } });
      this.mMirror = mk(MIRROR_FS.replace(/FLOORS/g, '1'), { tPre: { value: null }, tLit: { value: null }, res: { value: new THREE.Vector2() }, tanHalf: { value: new THREE.Vector2() }, lensOff: this.lensOff,
        zBase: { value: 0 }, beat: { value: 0 }, eyeWorld: { value: new THREE.Matrix4() }, flBox: { value: [new THREE.Vector4()] }, flSkin: { value: [new THREE.Vector4()] } });
      this.mMirrorSoft = mk(MIRROR_SOFT_FS, { tSrc: { value: null }, dir: { value: new THREE.Vector2() } });
      this.mSoft = mk(SOFT_FS, { tSrc: { value: null }, tPre: { value: null }, dir: { value: new THREE.Vector2() }, zBase: { value: 0 } });
      this.mBlur = mk(BLUR_FS, { tSrc: { value: null }, dir: { value: new THREE.Vector2() } });
      const M = () => ({ value: new THREE.Matrix4() }), V = () => ({ value: new THREE.Vector2() });
      this.mHold = mk(HOLD_FS, { tCur: { value: null }, tHist: { value: null }, tDepth: { value: null }, tWas: { value: null }, jitWas: V(), clip: V(), inSize: V(), outSize: V(), jit: V(), eye: M(), prevVP: M(),
        lensK: { value: new THREE.Vector4() }, rest: { value: 0 }, fresh: { value: 1 }, gales: { value: new THREE.Vector4() } });
      this.mFar = mk(FAR_FS, { tDepth: { value: null }, clip: V() });
      this.mShow = mk(SHOW_FS, { tHist: { value: null }, outSize: V(), sharpen: { value: 1 }, grain: { value: 0 }, time: { value: 0 } });
      this.mCalm = mk(CALM_FS, { tSrc: { value: null }, tSum: { value: null }, share: { value: 1 } }); this.calm = 0;
      this.hist = null; this.beat = 0; this.still = 0; this.wasVP = new THREE.Matrix4(); this.nowVP = new THREE.Matrix4(); this.lastEye = new THREE.Matrix4();
      this.mBright = mk(BRIGHT_FS, { tSrc: { value: null }, threshold: { value: 1.2 }, exposure: { value: 1 } });
      this.mFinish = mk(FINISH_FS, { tagAlive: { value: 0 },
        jitUv:{value:new THREE.Vector2()},
        returnScan:{value:0},surveyEye:{value:new THREE.Matrix4()},surveyLens:{value:new THREE.Vector2()},lensOff:this.lensOff,
        tScene: { value: null }, tAO: { value: null }, tMirror: { value: null }, mirrorOn: { value: 0 }, tBloom: { value: null }, tBloom2: { value: null }, tPre: { value: null },
        res: { value: new THREE.Vector2() }, preTexel: { value: new THREE.Vector2() }, time: { value: 0 },
        exposure: { value: 1 }, contrast: { value: 1 }, saturation: { value: 1 }, warmth: { value: 0 }, tint: { value: 0 },
        lift: { value: new THREE.Vector3(0, 0, 0) }, gain: { value: new THREE.Vector3(1, 1, 1) },
        srcSize: { value: new THREE.Vector2(1, 1) }, sharpen: { value: 0 },
        aoAmt: { value: 0.8 }, gi: { value: 0 }, paint: { value: 0 }, aoTexel: { value: new THREE.Vector2(1, 1) }, bloomAmt: { value: 0.25 }, halation: { value: 0.1 },
        vignette: { value: 0.35 }, grain: { value: 0.025 }, grainPaper: { value: 1 }, chroma: { value: 0.0015 }, fadeBlack: { value: 0 }, fadeCol: { value: new THREE.Vector3(0, 0, 0) },
        cardOn: { value: 0 }, cardScale: { value: 1 }, cardRot: { value: 0 }, cardCenter: { value: new THREE.Vector2(0.5, 0.5) }, cardBorder: { value: 0.04 },
        cardFlip: { value: 1 }, cardUnroll: { value: 1 }, cardPtr: { value: new THREE.Vector2(0, 0) }, tableCol: { value: new THREE.Vector3(0.115, 0.122, 0.132) }, cardPaper: { value: new THREE.Vector3(0.95, 0.93, 0.89) },
        vintage: { value: 0 }, print: { value: 0 }, dof: { value: 0 }, focus: { value: 10 },
        paperOn: { value: 0 }, paperCol: { value: new THREE.Vector3(0.95, 0.93, 0.88) }, inkCol: { value: new THREE.Vector3(0.12, 0.12, 0.13) },
        ink: { value: 0 }, inkReal: { value: 0 }, paperTex: { value: 1 }, usePre: { value: 1 },
        inkTele: { value: 0 }, pixAng: { value: 0.001 }, zBase: { value: 0 }, inkAA: { value: 0 },
        tShaft: { value: null }, shafts: { value: 0 }, shaftAmp: { value: 1 }, shaftCol: { value: new THREE.Vector3(1, 0.86, 0.68) },
        tSunDust: { value: null }, tSunDustB: { value: null }, sunDust: { value: 0 },
      });
      this.mShaft = mk(SHAFT_FS, { tPre: { value: null }, tShadow: { value: null }, shadowMat: { value: new THREE.Matrix4() },
        camWorld: { value: new THREE.Matrix4() }, tanHalf: { value: new THREE.Vector2() }, lensOff: this.lensOff, zBase: { value: 0 }, maxDist: { value: 30 },
        sunDir: { value: new THREE.Vector3(0, 1, 0) } });
      this.u = this.mFinish.uniforms;
      // opt in: set shaftLight to a shadow-casting DirectionalLight, dustScene to a scene of FX.dust points
      this.shaftLight = null;
      this.dustScene = null;
      this.targets = [];
      this.hidden = [];
    }
    // held: the frames are laid over each other, which smooths the edges, so the costly multisampling can go
    setSize(w, h, outW, outH, held = false) {
      const ss = held ? this.opts.holdMsaa || 0 : this.opts.msaa, ps = held ? 0 : this.opts.preMsaa || 0;
      this.held = held;
      this.targets.forEach((t) => t.dispose());
      const hf = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
      this.rtScene = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: ss, depthBuffer: true, depthTexture: !held ? null : new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
      const pw = Math.max(2, Math.round(w * this.opts.preScale)), ph = Math.max(2, Math.round(h * this.opts.preScale));
      // opt in (preMsaa): a multisampled prepass, read with linear filtering. It is what P.inkAA needs.
      const pf = ps ? THREE.LinearFilter : THREE.NearestFilter;
      this.rtPre = new THREE.WebGLRenderTarget(pw, ph, { type: THREE.HalfFloatType, depthBuffer: true, minFilter: pf, magFilter: pf, samples: ps });
      const aw = Math.max(2, Math.round(w / 2)), ah = Math.max(2, Math.round(h / 2));
      this.rtAO = new THREE.WebGLRenderTarget(aw, ah, hf);
      this.rtAO2 = new THREE.WebGLRenderTarget(aw, ah, hf);
      this.rtMir = new THREE.WebGLRenderTarget(aw, ah, { ...hf, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      this.rtMir2 = new THREE.WebGLRenderTarget(aw, ah, { ...hf, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      // The light pass gathers from half size copies: sixteen scattered reads in a small picture cost a third of
      // the same reads in the full one, and the result is half size anyway.
      this.rtPreH = new THREE.WebGLRenderTarget(aw, ah, { ...hf, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      this.rtLitH = new THREE.WebGLRenderTarget(aw, ah, hf);
      const bw = Math.max(2, Math.round(w / 4)), bh = Math.max(2, Math.round(h / 4));
      this.rtB1 = new THREE.WebGLRenderTarget(bw, bh, hf);
      this.rtB2 = new THREE.WebGLRenderTarget(bw, bh, hf);
      const cw = Math.max(2, Math.round(w / 10)), ch = Math.max(2, Math.round(h / 10));
      this.rtC1 = new THREE.WebGLRenderTarget(cw, ch, hf);
      this.rtC2 = new THREE.WebGLRenderTarget(cw, ch, hf);
      this.rtSh1 = new THREE.WebGLRenderTarget(aw, ah, hf);
      this.rtSh2 = new THREE.WebGLRenderTarget(aw, ah, hf);
      this.rtSunDust = new THREE.WebGLRenderTarget(w, h, hf);
      const dw = Math.max(2, Math.round(w / 6)), dh = Math.max(2, Math.round(h / 6));
      this.rtSunDustB = new THREE.WebGLRenderTarget(dw, dh, hf);
      this.rtSunDustB2 = new THREE.WebGLRenderTarget(dw, dh, hf);
      this.sunDustRes = new THREE.Vector2(w, h);
      this.targets = [this.rtScene, this.rtPre, this.rtAO, this.rtAO2, this.rtMir, this.rtMir2, this.rtPreH, this.rtLitH, this.rtB1, this.rtB2, this.rtC1, this.rtC2,
        this.rtSh1, this.rtSh2, this.rtSunDust, this.rtSunDustB, this.rtSunDustB2];
      const keep = { ...hf, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, two = (o) => [new THREE.WebGLRenderTarget(aw, ah, o), new THREE.WebGLRenderTarget(aw, ah, o)];
      this.sums = { ao: two(hf), mir: two(keep) };
      this.targets.push(...this.sums.ao, ...this.sums.mir);
      this.lit = this.shown = null; this.calm = 0;
      this.w = w; this.h = h; this.outW = outW; this.outH = outH;
      this.mAO.uniforms.res.value.set(aw, ah);
      this.mMirror.uniforms.res.value.set(aw, ah);
      this.u.res.value.set(outW, outH);
      this.u.srcSize.value.set(w, h);
      this.u.preTexel.value.set(1 / pw, 1 / ph);
      this.u.aoTexel.value.set(1 / aw, 1 / ah);
    }
    pass(mat, target) {
      this.quad.material = mat;
      this.r.setRenderTarget(target);
      this.r.render(this.quadScene, this.quadCam);
    }
    // the average of every frame since the lens came to rest
    settle(id, src) {
      const pair = this.sums[id], c = this.mCalm.uniforms;
      c.tSrc.value = src.texture; c.tSum.value = pair[0].texture; c.share.value = 1 / Math.min(this.calm, 48);
      this.pass(this.mCalm, pair[1]);
      pair.reverse();
      return pair[0];
    }
    blur(src, tmp, w, h, scale) {
      this.mBlur.uniforms.tSrc.value = src.texture;
      this.mBlur.uniforms.dir.value.set(scale / w, 0);
      this.pass(this.mBlur, tmp);
      this.mBlur.uniforms.tSrc.value = tmp.texture;
      this.mBlur.uniforms.dir.value.set(0, scale / h);
      this.pass(this.mBlur, src);
    }
    render(scene, camera, p) {
      const r = this.r;
      const hold = this.held && !!p.hold;
      const jx = hold ? halton(this.beat % 32 + 1, 2) - 0.5 : 0, jy = hold ? halton(this.beat % 32 + 1, 3) - 0.5 : 0;
      const proj = camera.projectionMatrix.elements, keep8 = proj[8], keep9 = proj[9];
      if (hold) {
        this.beat++;
        if (window.SerraPile) window.SerraPile.beat.value = this.beat % 32;
        this.nowVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        proj[8] -= 2 * jx / this.w; proj[9] -= 2 * jy / this.h;
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      }
      this.u.jitUv.value.set(jx / this.w, jy / this.h);
      this.lensOff.value.set(proj[8], proj[9]);
      // The porch normally skips depth. Re-enable it just for the wave,
      // otherwise the grid would sample the last interior's depth buffer.
      const needPre = this.opts.pre && (p.returnScan>0 || (p.ao || 0) > 0 || (p.ink || 0) > 0 || (p.dof || 0) > 0);
      // depth is stored relative to zBase, so a camera 1 km away keeps centimetre precision
      this.preMat.uniforms.zBase.value = this.mAO.uniforms.zBase.value = p.zBase || 0;
      if (needPre) {
        // normals + depth, background cleared to "far"
        const bg = scene.background, fog = scene.fog;
        scene.background = null; scene.fog = null;
        this.hidden.length = 0;
        scene.traverseVisible((o) => { if (o.userData.noPrepass) { this.hidden.push(o); } });
        this.hidden.forEach((o) => (o.visible = false));
        scene.overrideMaterial = this.preMat;
        const cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha();
        r.setClearColor(0x8080ff, 0);                     // alpha 0 decodes as "infinitely far"
        r.setRenderTarget(this.rtPre);
        r.clear();
        const ac = r.autoClear; r.autoClear = false;
        r.render(scene, camera);
        r.autoClear = ac;
        scene.overrideMaterial = null;
        this.hidden.forEach((o) => (o.visible = true));
        scene.background = bg; scene.fog = fog;
        r.setClearColor(cc, ca);
      }
      r.setRenderTarget(this.rtScene);
      r.clear();
      r.render(scene, camera);

      if (needPre && (p.ao || 0) > 0) {
        const t = Math.tan((camera.fov * Math.PI) / 360);
        this.mAO.uniforms.tanHalf.value.set(t * camera.aspect, t);
        this.mPoint.uniforms.tSrc.value = this.rtPre.texture;
        this.mPoint.uniforms.full.value.set(this.rtPre.width, this.rtPre.height);
        this.pass(this.mPoint, this.rtPreH);
        this.mHalf.uniforms.tSrc.value = this.rtScene.texture;
        this.pass(this.mHalf, this.rtLitH);
        this.mAO.uniforms.tPre.value = this.rtPreH.texture;
        this.mAO.uniforms.radius.value = p.aoRadius || 0.6;
        this.mAO.uniforms.tLit.value = this.rtLitH.texture;
        this.mAO.uniforms.gi.value = p.gi || 0;
        this.mAO.uniforms.giRadius.value = p.giRadius || 1.8;
        this.mAO.uniforms.wide.value = p.wide || 0;
        this.mAO.uniforms.daylight.value = p.daylight || 0;
        this.mAO.uniforms.eyeWorld.value.copy(camera.matrixWorld);
        // how many frames the lens has stood still
        let step = 1;
        if (hold && this.primed) { step = 0; for (let i = 0; i < 16; i++) step = Math.max(step, Math.abs(this.nowVP.elements[i] - this.wasVP.elements[i])); }
        this.calm = step < 2e-5 ? this.calm + 1 : 0;
        const turn = this.calm > 1 ? (this.calm - 1) % 64 : 0;
        this.mAO.uniforms.beat.value = turn;
        this.pass(this.mAO, this.rtAO);
        const soft = this.mSoft.uniforms;
        soft.tPre.value = this.rtPreH.texture;
        soft.tSrc.value = this.rtAO.texture; soft.dir.value.set(1 / this.rtAO.width, 0);
        this.pass(this.mSoft, this.rtAO2);
        soft.tSrc.value = this.rtAO2.texture; soft.dir.value.set(0, 1 / this.rtAO.height);
        this.pass(this.mSoft, this.rtAO);
        this.mirrored = this.hasFloors && (p.mirror || 0) > 0;
        if (this.mirrored) {
          const m = this.mMirror.uniforms, s = this.mMirrorSoft.uniforms;
          m.tPre.value = this.rtPreH.texture; m.tLit.value = this.rtLitH.texture; m.zBase.value = p.zBase || 0;
          m.tanHalf.value.copy(this.mAO.uniforms.tanHalf.value); m.eyeWorld.value.copy(camera.matrixWorld);
          m.beat.value = turn;
          this.pass(this.mMirror, this.rtMir);
          s.tSrc.value = this.rtMir.texture; s.dir.value.set(1 / this.rtMir.width, 0);
          this.pass(this.mMirrorSoft, this.rtMir2);
          s.tSrc.value = this.rtMir2.texture; s.dir.value.set(0, 1 / this.rtMir.height);
          this.pass(this.mMirrorSoft, this.rtMir);
        }
        this.lit = this.calm ? this.settle('ao', this.rtAO) : this.rtAO;
        if (this.mirrored) this.shown = this.calm ? this.settle('mir', this.rtMir) : this.rtMir;
      } else this.mirrored = false;
      // bloom at quarter and tenth resolution
      this.mBright.uniforms.tSrc.value = this.rtScene.texture;
      this.mBright.uniforms.threshold.value = p.bloomThreshold || 1.1;
      this.mBright.uniforms.exposure.value = p.exposure || 1;
      this.pass(this.mBright, this.rtB1);
      this.blur(this.rtB1, this.rtB2, this.rtB1.width, this.rtB1.height, 1.0);
      this.mBlur.uniforms.tSrc.value = this.rtB1.texture;
      this.mBlur.uniforms.dir.value.set(0, 0);
      this.pass(this.mBlur, this.rtC1);
      this.blur(this.rtC1, this.rtC2, this.rtC1.width, this.rtC1.height, 1.5);

      const u = this.u;
      u.tScene.value = this.rtScene.texture;
      const tangent=Math.tan(camera.fov*Math.PI/360);
      u.surveyLens.value.set(tangent*camera.aspect,tangent);
      u.surveyEye.value.copy(camera.matrixWorld);
      u.tAO.value = (this.lit || this.rtAO).texture;
      u.tBloom.value = this.rtB1.texture;
      u.tBloom2.value = this.rtC1.texture;
      u.tPre.value = this.rtPre.texture;
      u.usePre.value = needPre ? 1 : 0;
      u.sharpen.value = p.sharpen || 0;
      u.pixAng.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / this.rtPre.height;
      for (const k in p) {
        if (!u[k] || k === 'tScene') continue;
        const v = p[k];
        if (typeof v === 'number') u[k].value = v;
        else if (v && v.isVector3) u[k].value.copy(v);
        else if (v && v.isVector2) u[k].value.copy(v);
        else if (Array.isArray(v)) { if (v.length === 2) u[k].value.set(v[0], v[1]); else u[k].value.set(v[0], v[1], v[2]); }
      }
      u.aoAmt.value = needPre ? p.ao || 0 : 0;
      u.tMirror.value = (this.shown || this.rtMir).texture; u.mirrorOn.value = this.mirrored ? p.mirror : 0;

      // sun shafts, from the shadow map
      const L = this.shaftLight;
      if ((p.shafts || 0) > 0 && needPre && L && L.shadow && L.shadow.map) {
        const su = this.mShaft.uniforms, t = Math.tan((camera.fov * Math.PI) / 360);
        su.tPre.value = this.rtPre.texture; su.tShadow.value = L.shadow.map.texture;
        su.shadowMat.value.copy(L.shadow.matrix); su.camWorld.value.copy(camera.matrixWorld);
        su.tanHalf.value.set(t * camera.aspect, t); su.zBase.value = p.zBase || 0; su.maxDist.value = p.shaftDist || 30;
        su.sunDir.value.copy(L.position).sub(L.target.position).normalize();
        this.pass(this.mShaft, this.rtSh1);
        this.blur(this.rtSh1, this.rtSh2, this.rtSh1.width, this.rtSh1.height, 1.2);
        u.tShaft.value = this.rtSh1.texture;
      } else u.shafts.value = 0;

      // dust: its own scene, drawn into its own target, a blurred copy for the halo.
      // Named sunDust so pages that patch their own dust into this finisher (003) do not collide.
      if (this.dustScene && (p.sunDust || 0) > 0) {
        const pix = this.sunDustRes.y / (2 * Math.tan((camera.fov * Math.PI) / 360));
        this.dustScene.traverse((o) => {
          const du = o.material && o.material.uniforms;
          if (!du || !du.tPre) return;
          du.tPre.value = this.rtPre.texture; du.res.value.copy(this.sunDustRes);
          if (du.uPixel) du.uPixel.value = pix;
          if (du.zBase) du.zBase.value = p.zBase || 0;
          if (du.tSunShadow && L && L.shadow && L.shadow.map) { du.tSunShadow.value = L.shadow.map.texture; du.sunShadowMat.value.copy(L.shadow.matrix); }
        });
        const cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha();
        r.setRenderTarget(this.rtSunDust);
        r.setClearColor(0x000000, 1); r.clear();
        r.render(this.dustScene, camera);
        r.setClearColor(cc, ca);
        this.mBlur.uniforms.tSrc.value = this.rtSunDust.texture; this.mBlur.uniforms.dir.value.set(0, 0);
        this.pass(this.mBlur, this.rtSunDustB);
        this.blur(this.rtSunDustB, this.rtSunDustB2, this.rtSunDustB.width, this.rtSunDustB.height, 1.4);
        u.tSunDust.value = this.rtSunDust.texture; u.tSunDustB.value = this.rtSunDustB.texture;
      } else u.sunDust.value = 0;
      if (!hold) { this.primed = false; this.pass(this.mFinish, null); return; }
      proj[8] = keep8; proj[9] = keep9;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      const { outW, outH } = this;
      if (!this.hist || this.hist[0].width !== outW || this.hist[0].height !== outH) {
        if (this.hist) this.hist.forEach((t) => t.dispose());
        const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
        this.hist = [new THREE.WebGLRenderTarget(outW, outH, o), new THREE.WebGLRenderTarget(outW, outH, o)];
        this.primed = false;
      }
      if (!this.rtLook || this.rtLook.width !== this.w || this.rtLook.height !== this.h) {
        if (this.rtLook) { this.rtLook.dispose(); this.rtWas.dispose(); }
        this.rtWas = new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
        this.primed = false;
        this.rtLook = new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      }
      const grain = u.grain.value;
      u.grain.value = 0; u.sharpen.value = 0;
      u.tagAlive.value = 1;
      this.pass(this.mFinish, this.rtLook);
      u.tagAlive.value = 0;
      u.grain.value = grain;
      // how long the lens has stood still, 0 to 1
      let moved = 0;
      for (let i = 0; i < 16; i++) moved = Math.max(moved, Math.abs(this.nowVP.elements[i] - this.wasVP.elements[i]));
      this.still = moved < 2e-5 ? Math.min(1, this.still + 0.08) : 0;
      const a = this.mHold.uniforms;
      a.tCur.value = this.rtLook.texture; a.tHist.value = this.hist[0].texture; a.tDepth.value = this.rtScene.depthTexture; a.clip.value.set(camera.near, camera.far);
      a.inSize.value.set(this.w, this.h); a.outSize.value.set(outW, outH); a.jit.value.set(jx, jy);
      a.eye.value.copy(camera.matrixWorld); a.prevVP.value.copy(this.wasVP);
      a.lensK.value.set(1 / proj[0], 1 / proj[5], proj[8], proj[9]);
      a.rest.value = this.still; a.fresh.value = this.primed ? 0 : 1;
      a.tWas.value = this.rtWas.texture;
      const sway = window.SerraSway, g = a.gales.value;
      if (sway) { g.set(sway.clock.value, g.x, sway.front.value, g.z); if (!this.primed) { g.y = g.x; g.w = g.z; } }
      this.pass(this.mHold, this.hist[1]);
      a.jitWas.value.set(jx, jy);
      this.mFar.uniforms.tDepth.value = this.rtScene.depthTexture; this.mFar.uniforms.clip.value.set(camera.near, camera.far);
      this.pass(this.mFar, this.rtWas);
      this.hist.reverse();
      this.wasVP.copy(this.nowVP); this.primed = true;
      const o = this.mShow.uniforms;
      o.tHist.value = this.hist[0].texture; o.outSize.value.set(outW, outH); o.sharpen.value = p.sharpen || 0; o.grain.value = grain; o.time.value = p.time || 0;
      this.pass(this.mShow, null);
    }
  }
  FX.Finisher = Finisher;
})(window.FX);
