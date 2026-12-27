import { useEffect, useRef } from 'react';
import { introPending } from './intro';
import { PIECES, POSES, gathered, makePieces, type Piece } from './orbFigures';

/*
 * The hero's orb: one body of polished black, alive in the instrument panel. It rests as an orb,
 * and for each service it pulls itself together and flows into that service's form (orbFigures.ts),
 * then moves in it. As the orb it has a gaze: it meets the cursor, glances about when left alone,
 * blinks, and shuts its eyes to change. It leans and swells toward the hand, a click makes it flinch.
 *
 * On the light page it throws its own shadow, whatever form it has taken.
 *
 * The body is not a mesh but a field of fourteen pieces that melt together (a raymarched distance
 * field in plain WebGL2), which is what lets it part, join and stay solid throughout. Each pixel
 * only meets the pieces its own ray can reach, and resolution follows what the machine can hold at
 * full frame rate. Drawing stops off screen and in background tabs. Without WebGL2,
 * onReady(false) lets the panel fall back to its dots.
 */

/* The drawing is this much larger than its place in the layout, so the shadow has room to fall. */
const SPAN = 1.36;

const VERT = `#version 300 es
void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
precision highp int;
#define N ${PIECES}
#define SPAN ${SPAN.toFixed(2)}
#define FOV 0.268
uniform vec2 uRes;
uniform float uTime, uMelt, uWobble, uScale, uLift, uLight, uTouch, uCast;
uniform sampler2D uShade; // the shadow, drawn first and small
uniform int uCount;
uniform vec4 uPos[N];   // centre, rounding
uniform vec4 uHalf[N];  // half size, disc
uniform mat3 uTurn[N];  // world to piece
uniform vec3 uBore[3];
uniform mat3 uView;     // body to world
uniform vec3 uSquash;
uniform vec3 uHand;     // the cursor, in the body's own space
uniform vec3 uLamp;     // the light that follows it, in the world
uniform vec4 uEyes;     // where the orb looks (yaw, pitch), how open, how far apart
out vec4 outColor;

int L[N];
int C = 0;

float piece(int i, vec3 p) {
  vec4 a = uPos[i], b = uHalf[i];
  vec3 v = p - a.xyz;
  if (b.x + b.y + b.z < 0.0005) return length(v) - a.w;
  v = uTurn[i] * v;
  vec3 q = abs(v) - b.xyz;
  float box = length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
  float d = box;
  if (b.w > 0.001) {
    vec2 w = vec2(length(v.xy) - b.x, abs(v.z) - b.z);
    d = mix(box, length(max(w, 0.0)) + min(max(w.x, w.y), 0.0), b.w);
  }
  return d - a.w;
}

float field(vec3 p0) {
  vec3 p = p0 / uSquash;
  float d = 1e3;
  for (int j = 0; j < C; j++) {
    float e = piece(L[j], p);
    float h = max(uMelt - abs(d - e), 0.0) / uMelt;
    d = min(d, e) - h * h * uMelt * 0.25;
  }
  for (int k = 0; k < 3; k++) {
    if (uBore[k].z > -0.35) {
      float e = uBore[k].z - length(p.xy - uBore[k].xy);
      float h = max(0.05 - abs(d - e), 0.0) / 0.05;
      d = max(d, e) + h * h * 0.0125;
    }
  }
  if (uWobble > 0.0005) {
    float t = uTime;
    d += uWobble * (sin(p.x * 3.1 + t * 0.9) * sin(p.y * 2.7 - t * 0.7) * sin(p.z * 2.9 + t * 0.6)
       + 0.5 * sin(p.x * 1.7 - t * 0.5 + p.y * 2.3) * sin(p.z * 2.1 + t * 0.8));
  }
  vec3 c = p - uHand;
  d -= uTouch * exp(-dot(c, c) * 5.0);
  return d * min(uSquash.x, min(uSquash.y, uSquash.z));
}

vec3 normalAt(vec3 p) {
  vec3 n = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec3 e = 0.5773 * (2.0 * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.0);
    n += e * field(p + e * max(0.0022, 1.4 / uRes.y));
  }
  return normalize(n);
}

float pane(vec2 uv, vec2 c, vec2 s, float soft) {
  vec2 q = smoothstep(s + soft, s - soft, abs(uv - c));
  return q.x * q.y;
}

/* The room the black reflects: dark, with wide lights hung behind silk, so it reads as satin rather
   than chrome: one overhead, one down the right, a breath of light far left and toward the hand. */
vec3 room(vec3 r) {
  vec3 c = vec3(0.0015) + vec3(0.016, 0.017, 0.02) * smoothstep(-0.2, 1.0, r.y);
  if (r.y > 0.02) c += vec3(1.0, 1.0, 1.02) * 0.42 * pane(r.xz / r.y, vec2(-0.45, 0.3), vec2(0.6, 0.34), 0.42);
  if (r.x > 0.02) c += vec3(0.95, 0.98, 1.05) * 0.34 * pane(r.yz / r.x, vec2(0.25, 0.36), vec2(0.8, 0.12), 0.22);
  if (r.x < -0.02) c += vec3(0.85, 0.92, 1.0) * 0.05 * pane(r.yz / -r.x, vec2(0.0, 0.15), vec2(0.8, 0.26), 0.3);
  float l = max(dot(r, uLamp), 0.0);
  return c + vec3(0.04) * pow(l, 9.0);
}

/* The pieces a ray can reach, and the stretch of it worth walking. */
void gather(vec3 ro, vec3 rd, float reach, out float tn, out float tf) {
  vec3 so = ro / uSquash, sd = rd / uSquash;
  float aa = dot(sd, sd);
  C = 0; tn = 1e3; tf = 0.0;
  for (int i = 0; i < uCount; i++) {
    vec3 v = so - uPos[i].xyz;
    float R = length(uHalf[i].xyz) + uPos[i].w + reach;
    float b = dot(v, sd), q = b * b - aa * (dot(v, v) - R * R);
    if (q > 0.0) {
      q = sqrt(q);
      L[C++] = i;
      tn = min(tn, (-b - q) / aa);
      tf = max(tf, (-b + q) / aa);
    }
  }
}

/* The shadow the form throws on the page, as if the page were a wall just behind it: from each point
   of the wall a ray goes up to the light, and how nearly it is stopped is how dark the point is. */
float shade(vec2 uv) {
  vec3 light = normalize(vec3(-0.3, 0.25, 1.0));
  vec3 ro = transpose(uView) * (vec3(uv * 1.39, -1.15) - vec3(0.0, uLift, 0.0)) / uScale;
  vec3 rd = transpose(uView) * light;
  float tn, tf;
  gather(ro, rd, uMelt + 0.2, tn, tf);
  if (C == 0) return 0.0;
  float t = max(tn, 0.02), open = 1.0;
  for (int i = 0; i < 40; i++) {
    float d = field(ro + rd * t);
    open = min(open, 11.0 * d / t);
    t += clamp(d * 0.85, 0.03, 0.3);
    if (open < -1.0 || t > tf) break;
  }
  open = clamp(open, -1.0, 1.0);
  float lit = 0.25 * (1.0 + open) * (1.0 + open) * (2.0 - open);
  // nothing is cut off where the drawing ends
  vec2 rim = smoothstep(vec2(SPAN), vec2(SPAN - 0.22), abs(uv));
  return (1.0 - lit) * rim.x * rim.y;
}

void main() {
  vec2 at = gl_FragCoord.xy / uRes, uv = (at * 2.0 - 1.0) * SPAN;
  if (uCast > 0.5) { outColor = vec4(shade(uv)); return; }
  vec3 eye = vec3(0.0, 0.0, 5.2), dir = normalize(vec3(uv * FOV, -1.0));
  vec4 bg = vec4(0.0);
  if (uLight > 0.01) {
    float dither = fract(sin(dot(gl_FragCoord.xy, vec2(39.346, 11.135))) * 43758.5453) - 0.5;
    bg.a = max(texture(uShade, at).r * 0.3 * uLight + dither / 255.0, 0.0);
  }
  vec3 ro = transpose(uView) * (eye - vec3(0.0, uLift, 0.0)) / uScale;
  vec3 rd = transpose(uView) * dir;
  float tn, tf;
  gather(ro, rd, uMelt * 1.1 + 0.02 + uWobble * 1.5 + uTouch, tn, tf);
  if (C == 0) { outColor = bg; return; }

  float px = 2.0 * FOV * SPAN / uRes.y, t = tn, best = 1e3, tb = tn;
  bool hit = false;
  for (int i = 0; i < 56; i++) {
    float d = field(ro + rd * t);
    if (d < 0.0009) { hit = true; break; }
    if (d / t < best) { best = d / t; tb = t; }
    t += max(d * 0.88, px * t * 0.35); // never stalls beside an edge: it goes on to what is behind
    if (t > tf) break;
  }
  // the silhouette: a ray that only just misses still takes a share of the edge
  float cover = 1.0;
  if (!hit) {
    cover = 1.0 - smoothstep(0.0, px * 1.3, best);
    if (cover < 0.004) { outColor = bg; return; }
    t = tb;
  }

  vec3 p = ro + rd * t;
  vec3 nb = normalAt(p);
  vec3 n = normalize(uView * nb);
  float facing = clamp(-dot(n, dir), 0.0, 1.0);
  vec3 r = reflect(dir, n), rb = reflect(rd, nb);
  // what stands in the way of the reflection is black too
  float clear = 1.0;
  for (int i = 1; i <= 3; i++) {
    float s = 0.1 * float(i * i);
    clear = min(clear, field(p + nb * 0.01 + rb * s) / (s * 0.4));
  }
  clear = smoothstep(0.0, 1.0, clear);
  float fres = pow(1.0 - facing, 5.0);
  vec3 col = room(r) * (0.62 + 0.38 * fres) * mix(0.05, 1.0, clear);
  // the edge: a cool thin rim on the dark page, barely there on the light one
  float edge = pow(1.0 - facing, 3.2);
  col += mix(vec3(0.36, 0.385, 0.43), vec3(0.035, 0.037, 0.042), uLight) * edge * mix(0.35, 1.0, clear);

  // the eyes: two slim lights under the surface
  if (uEyes.z > 0.01) {
    vec3 w = normalize(uView * p);
    float cy = cos(uEyes.x), sy = sin(uEyes.x), cp = cos(uEyes.y), sp = sin(uEyes.y);
    w = vec3(w.x * cy - w.z * sy, w.y, w.x * sy + w.z * cy);
    w = vec3(w.x, w.y * cp - w.z * sp, w.y * sp + w.z * cp);
    if (w.z > 0.0) {
      vec2 e = vec2(abs(w.x) - uEyes.w, w.y);
      float open = 0.112 * uEyes.z, wide = 0.05 + 0.012 * (1.0 - min(uEyes.z, 1.0));
      e.y = max(abs(e.y) - open, 0.0) * mix(3.0, 1.0, min(uEyes.z * 1.6, 1.0));
      float d = length(e) - wide;
      float on = smoothstep(0.0, 0.12, uEyes.z);
      col = mix(col, vec3(0.93, 0.95, 1.0), smoothstep(0.012, -0.012, d) * on);
      col += vec3(0.5, 0.56, 0.68) * 0.09 * exp(-max(d, 0.0) * 15.0) * on;
    }
  }

  col = col * (1.0 + col * 0.16) / (1.0 + col * 0.32);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  col = clamp(col + grain / 255.0, 0.0, 1.0);
  outColor = vec4(col * cover, cover + bg.a * (1.0 - cover));
}`;

type Vec3 = [number, number, number];
type Quat = [number, number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const inOut = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
// leaves gently, arrives a breath past its mark and eases back
const settle = (x: number) => inOut(x * 1.2) + 0.035 * Math.sin(Math.PI * clamp01((x - 0.5) / 0.5)) ** 2;

/* dst = a flowing into b; `k` carries the places, `s` the sizes */
function blend(dst: Piece, a: Piece, b: Piece, k: number, s: number) {
  for (let i = 0; i < 3; i++) {
    dst.p[i] = mix(a.p[i], b.p[i], k);
    dst.h[i] = Math.max(0, mix(a.h[i], b.h[i], s));
  }
  dst.r = Math.max(0.004, mix(a.r, b.r, s));
  dst.disc = mix(a.disc, b.disc, s);
  let dot = 0;
  for (let i = 0; i < 4; i++) dot += a.q[i] * b.q[i];
  let len = 0;
  const q = dst.q;
  for (let i = 0; i < 4; i++) { q[i] = mix(dot < 0 ? -a.q[i] : a.q[i], b.q[i], s); len += q[i] * q[i]; }
  len = Math.sqrt(len) || 1;
  for (let i = 0; i < 4; i++) q[i] /= len;
}
const copy = (dst: Piece[], src: Piece[]) => {
  for (let i = 0; i < PIECES; i++) {
    const a = dst[i], b = src[i];
    a.p = [...b.p] as Vec3; a.h = [...b.h] as Vec3; a.q = [...b.q] as Quat; a.r = b.r; a.disc = b.disc;
  }
};

const GATHER = 0.6, UNFOLD = 1.5, STAGGER = 0.026;
const TOTAL = GATHER + UNFOLD + STAGGER * PIECES;

type Props = { shape: number; className?: string; onReady?: (ok: boolean) => void; onAdvance?: () => void };

export function Sculpture({ shape, className, onReady, onAdvance }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const want = useRef(shape);
  const ready = useRef(onReady);
  const advance = useRef(onAdvance);
  const wake = useRef<() => void>(() => {});
  useEffect(() => { want.current = shape; wake.current(); }, [shape]);
  useEffect(() => { ready.current = onReady; advance.current = onAdvance; }, [onReady, onAdvance]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });
      if (!gl) { ready.current?.(false); return; }
      el.appendChild(canvas);
      cleanup = () => { gl.getExtension('WEBGL_lose_context')?.loseContext(); canvas.remove(); };

      // Compiled off the main thread where the browser can, so the page's entrance is not held up.
      const parallel = gl.getExtension('KHR_parallel_shader_compile');
      const program = gl.createProgram();
      const shaders = ([[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const).map(([type, source]) => {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s);
        return s;
      });
      gl.linkProgram(program);
      if (parallel) {
        while (!disposed && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await new Promise((done) => setTimeout(done, 30));
      }
      if (disposed) return;
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        if (import.meta.env.DEV) console.error(shaders.map((s) => gl.getShaderInfoLog(s)).join('\n'), gl.getProgramInfoLog(program));
        cleanup(); cleanup = () => {};
        ready.current?.(false);
        return;
      }
      gl.useProgram(program);
      gl.bindVertexArray(gl.createVertexArray());
      gl.disable(gl.BLEND);
      const at = (name: string) => gl.getUniformLocation(program, name);
      const u = {
        res: at('uRes'), time: at('uTime'), melt: at('uMelt'), wobble: at('uWobble'), scale: at('uScale'), lift: at('uLift'),
        light: at('uLight'), touch: at('uTouch'), cast: at('uCast'), shade: at('uShade'), count: at('uCount'),
        pos: at('uPos[0]'), half: at('uHalf[0]'), turn: at('uTurn[0]'), bore: at('uBore[0]'),
        view: at('uView'), squash: at('uSquash'), hand: at('uHand'), lamp: at('uLamp'), eyes: at('uEyes'),
      };

      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const small = matchMedia('(max-width: 767px)').matches;

      // ---- the body
      const now = makePieces(), from = makePieces(), ball = makePieces(), goal = makePieces(), mid = makePieces()[0];
      let current = 0, since = TOTAL; // seconds into the change of form
      const body = { melt: 0.26, wobble: 0.03, yaw: 0, pitch: 0, bores: [[0, 0, -0.4], [0, 0, -0.4], [0, 0, -0.4]] as Vec3[] };
      let held = { ...body };
      POSES[0](now, 0, { x: 0, on: 0 });
      const pos = new Float32Array(PIECES * 4), half = new Float32Array(PIECES * 4), turn = new Float32Array(PIECES * 9), bore = new Float32Array(9);

      // jelly: the whole body squashes and stretches, as a spring
      let squash = 0, squashV = 0;
      let presence = 0, gate = introPending() ? 0 : 1;
      const pointer = { x: 0, y: 0, tx: 0, ty: 0, on: 0, aim: 0 };
      let live = false, visible = true, frame = 0, last = 0, clock = 0, light = 0;

      // While it changes form the melt is costly and the eye is on the motion: those frames are drawn
      // smaller on a side sheet and enlarged, sharpening again as the form settles.
      const sheet = gl.createFramebuffer(), sketch = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, sketch);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, 1, 1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sheet);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, sketch);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);

      // The shadow is soft, so a small sheet holds all of it.
      const DARK = small ? 160 : 256;
      const dark = gl.createTexture(), darkSheet = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, dark);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, DARK, DARK);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, darkSheet);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, dark, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.uniform1i(u.shade, 0);

      // ---- resolution: as sharp as the machine can hold
      // (drawn finer than the screen where there is room, which keeps the thin highlights clean)
      const cap = small ? 1.5 : Math.min(1.5, Math.max(1.35, window.devicePixelRatio || 1));
      const floor = small ? 0.8 : 1; // below this the edges show
      let density = Math.min(cap, 1.3), ceiling = cap, sum = 0, ticks = 0, quick = 0, swift = false, odd = false;
      const size = () => {
        const r = el.getBoundingClientRect();
        // the panel scales as the page scrolls: take its layout size, not its drawn one
        const w = Math.min(small ? 760 : 940, Math.round((el.offsetWidth || r.width) * density * SPAN));
        if (!w || (canvas.width === w && canvas.height === w)) return;
        canvas.width = canvas.height = w;
        gl.bindRenderbuffer(gl.RENDERBUFFER, sketch);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, w);
        if (live) render();
      };
      const pace = (ms: number) => {
        // a change of sharpness must not land in the middle of a change of form
        if (ms > 100 || clock < 1.5 || since < TOTAL) return;
        sum += ms; ticks++;
        if (ms < 9.5) quick++;
        if (ticks < 45) return;
        const mean = sum / ticks;
        if (quick > 6) swift = true; // a screen faster than 60 frames a second: keep up with it
        const slow = swift ? 14.5 : 19.5, easy = swift ? 9.5 : 17.4;
        sum = ticks = quick = 0;
        if (mean > slow && density > floor) { ceiling = Math.max(floor, density * 0.94); density = Math.max(floor, density * 0.84); size(); }
        else if (mean < easy) {
          // a slow spell is not held against it for good
          ceiling = Math.min(cap, ceiling * 1.004);
          if (density < ceiling * 0.95) { density = Math.min(ceiling, density * 1.1); size(); }
        }
      };

      const pose = () => {
        const next = (POSES[current] ?? POSES[0])(goal, clock, { x: pointer.x * 1.3, on: pointer.on });
        const settled = since >= TOTAL;
        if (settled) copy(now, goal);
        else {
          gathered(ball);
          const g = inOut(since / GATHER);
          for (let i = 0; i < PIECES; i++) {
            const local = (since - GATHER * 0.72 - i * STAGGER) / UNFOLD;
            blend(mid, from[i], ball[i], g, g);
            blend(now[i], mid, goal[i], settle(local), inOut(local * 1.3));
          }
        }
        // while it changes it is at its most liquid
        const g = settled ? 1 : inOut(since / GATHER), o = settled ? 1 : inOut((since - GATHER) / (UNFOLD * 0.95));
        const flow = (a: number, m: number, b: number) => mix(mix(a, m, g), b, o);
        body.melt = flow(held.melt, 0.26, next.melt);
        body.wobble = flow(held.wobble, 0.035, next.wobble);
        const turnTo = held.yaw + Math.atan2(Math.sin(next.yaw - held.yaw), Math.cos(next.yaw - held.yaw));
        body.yaw = settled ? next.yaw : mix(held.yaw, turnTo, inOut(since / (TOTAL * 0.8)));
        body.pitch = flow(held.pitch, 0, next.pitch);
        const drill = settled ? 1 : inOut((since - GATHER - 0.7) / 0.7), fill = settled ? 1 : inOut(since / (GATHER * 0.6));
        for (let k = 0; k < 3; k++) {
          const a = held.bores[k], b = next.bores[k], out = drill > 0;
          body.bores[k] = out ? [b[0], b[1], mix(-0.4, b[2], drill)] : [a[0], a[1], mix(a[2], -0.4, fill)];
        }
        return settled ? next.count : PIECES;
      };

      const render = () => {
        const count = pose();
        for (let i = 0; i < PIECES; i++) {
          const a = now[i];
          pos.set(a.p, i * 4); pos[i * 4 + 3] = a.r;
          half.set(a.h, i * 4); half[i * 4 + 3] = a.disc;
          // the inverse turn, column by column
          const [x, y, z, w] = a.q, o = i * 9;
          turn[o] = 1 - 2 * (y * y + z * z); turn[o + 1] = 2 * (x * y - z * w); turn[o + 2] = 2 * (x * z + y * w);
          turn[o + 3] = 2 * (x * y + z * w); turn[o + 4] = 1 - 2 * (x * x + z * z); turn[o + 5] = 2 * (y * z - x * w);
          turn[o + 6] = 2 * (x * z - y * w); turn[o + 7] = 2 * (y * z + x * w); turn[o + 8] = 1 - 2 * (x * x + y * y);
        }
        for (let k = 0; k < 3; k++) bore.set(body.bores[k], k * 3);

        const s = presence, e = s <= 0 ? 0 : s >= 1 ? 1 : 1 + 2.2 * (s - 1) ** 3 + 1.2 * (s - 1) ** 2;
        const yaw = body.yaw + pointer.x * 0.34 + (1 - e) * 1.2, pitch = body.pitch + pointer.y * 0.3;
        const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch);
        // body to world = pitch * yaw, in columns
        const view = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
        const lift = (1 - e) * -0.35 + (reduced ? 0 : Math.sin(clock * 0.9) * 0.018) + 0.13;
        const hand: Vec3 = [pointer.x * 1.3, -pointer.y * 1.3 - lift, 0.62];
        const toBody = (v: Vec3): Vec3 => [
          view[0] * v[0] + view[1] * v[1] + view[2] * v[2],
          view[3] * v[0] + view[4] * v[1] + view[5] * v[2],
          view[6] * v[0] + view[7] * v[1] + view[8] * v[2],
        ];
        const lx = 0.25 + pointer.x * 1.1, ly = 0.35 - pointer.y * 1.1, ll = Math.hypot(lx, ly, 1.15);
        const tall = 1 + squash, wide = 1 / Math.sqrt(tall);

        const full = canvas.width;
        const ease = since >= TOTAL ? 0 : Math.min(inOut(since / 0.25), 1 - inOut((since - TOTAL * 0.62) / (TOTAL * 0.38)));
        const px = Math.max(1, Math.round(full * (1 - 0.36 * ease)));
        gl.uniform1f(u.time, clock % 1000);
        gl.uniform1f(u.melt, body.melt);
        gl.uniform1f(u.wobble, body.wobble);
        gl.uniform1f(u.scale, Math.max(0.001, 1.04 * e));
        gl.uniform1f(u.lift, lift);
        gl.uniform1f(u.light, light);
        // only a soft form gives under the hand; blocks and gears keep their edges
        gl.uniform1f(u.touch, pointer.on * 0.085 * clamp01((body.melt - 0.075) / 0.1));
        gl.uniform1i(u.count, count);
        gl.uniform4fv(u.pos, pos);
        gl.uniform4fv(u.half, half);
        gl.uniformMatrix3fv(u.turn, false, turn);
        gl.uniform3fv(u.bore, bore);
        gl.uniformMatrix3fv(u.view, false, view);
        gl.uniform3f(u.squash, wide, tall, wide);
        gl.uniform4f(u.eyes, gaze.x * 0.62, gaze.y * -0.5, gaze.open, 0.215 - 0.02 * Math.abs(gaze.x));
        gl.uniform3fv(u.hand, toBody(hand));
        gl.uniform3f(u.lamp, lx / ll, ly / ll, 1.15 / ll);
        if (s > 0.001 && light) {
          gl.bindTexture(gl.TEXTURE_2D, null);
          gl.bindFramebuffer(gl.FRAMEBUFFER, darkSheet);
          gl.viewport(0, 0, DARK, DARK);
          gl.uniform2f(u.res, DARK, DARK);
          gl.uniform1f(u.cast, 1);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.bindTexture(gl.TEXTURE_2D, dark);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, px < full ? sheet : null);
        gl.viewport(0, 0, px, px);
        gl.uniform2f(u.res, px, px);
        gl.uniform1f(u.cast, 0);
        if (s > 0.001) gl.drawArrays(gl.TRIANGLES, 0, 3);
        else { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
        if (px < full) {
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sheet);
          gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
          gl.blitFramebuffer(0, 0, px, px, 0, 0, full, full, gl.COLOR_BUFFER_BIT, gl.LINEAR);
        }
      };

      /* The gaze: it meets the cursor when there is one; left alone it glances at the name, at the
         reader, at the services below. It blinks, and shuts its eyes to change. */
      const gaze = { x: -0.5, y: 0, open: 0, blink: 2.2, idle: 0, glance: 0 };
      const GLANCES = [[0, 0.02], [-0.85, -0.05], [-0.8, 0.12], [0.05, 0], [-0.35, 0.8], [0.45, -0.35]];
      const watch = (dt: number) => {
        gaze.idle += dt;
        gaze.glance += dt;
        const hand = gaze.idle < 2.6;
        const g = GLANCES[Math.floor(gaze.glance / 1.9) % GLANCES.length];
        const tx = hand ? pointer.tx : g[0], ty = hand ? pointer.ty : g[1];
        const quickly = 1 - Math.exp(-dt * 9);
        gaze.x += (tx - gaze.x) * quickly;
        gaze.y += (ty - gaze.y) * quickly;
        gaze.blink -= dt;
        if (gaze.blink < -0.17) gaze.blink = 1.8 + Math.random() * 3.4;
        const awake = current === 0 && since > TOTAL * 0.86 && presence > 0.9;
        const shut = gaze.blink < 0;
        const open = !awake || shut ? 0 : 0.86 + 0.24 * pointer.on - Math.min(0.5, Math.abs(squash) * 4);
        gaze.open += (open - gaze.open) * (1 - Math.exp(-dt * (awake && !shut ? 13 : 26)));
      };

      const change = () => {
        if (want.current === current) return;
        copy(from, now);
        held = { ...body, bores: body.bores.map((b) => [...b] as Vec3) };
        current = want.current;
        since = 0;
        squashV -= 0.9; // it crouches before it goes
      };

      const tick = (time: number) => {
        frame = 0;
        // On a fast screen a form that is only holding needs half the frames; a change gets them all.
        const calm = swift && since >= TOTAL && want.current === current;
        if (calm && (odd = !odd)) { if (visible) frame = requestAnimationFrame(tick); return; }
        const raw = time - last, dt = Math.min(0.05, raw / 1000);
        last = time;
        clock += dt;
        const before = since;
        since += dt;
        change();
        if (before < GATHER && since >= GATHER) squashV += 1.7; // and springs up
        squashV += (-squash * 95 - squashV * 9) * dt;
        squash = Math.max(-0.3, Math.min(0.35, squash + squashV * dt));
        presence += (gate - presence) * Math.min(1, dt * 2.6);
        if (gate - presence < 0.002) presence = gate;
        pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 3.4);
        pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 3.4);
        pointer.on += (pointer.aim - pointer.on) * Math.min(1, dt * 3);
        watch(dt);
        render();
        pace(calm ? raw / 2 : raw);
        if (visible) frame = requestAnimationFrame(tick);
      };
      const run = () => {
        if (!live) return;
        if (reduced) { current = want.current; since = TOTAL; presence = 1; clock = 2; gaze.x = -0.2; gaze.open = current === 0 ? 0.9 : 0; render(); return; }
        if (!frame && visible) { last = performance.now(); frame = requestAnimationFrame(tick); }
      };
      wake.current = run;

      const tone = () => { light = document.documentElement.dataset.theme === 'light' ? 1 : 0; if (live) render(); };
      const lift = () => { gate = 1; run(); };
      const section = el.closest('section') ?? el;
      const move = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        gaze.idle = 0;
        // a quick hand passing close makes it quiver
        if (pointer.on > 0.4) squashV += Math.max(-0.12, Math.min(0.12, e.movementY * -0.004 + Math.abs(e.movementX) * -0.002));
        const r = el.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * 2 - 1, y = ((e.clientY - r.top) / r.height) * 2 - 1;
        pointer.tx = Math.max(-1, Math.min(1, x));
        pointer.ty = Math.max(-1, Math.min(1, y));
        pointer.aim = Math.hypot(x, y) < 1.25 ? 1 : 0;
      };
      const leave = () => { pointer.tx = 0; pointer.ty = 0; pointer.aim = 0; };
      const click = () => { squashV -= 1.5; advance.current?.(); };

      window.addEventListener('pm:intro-done', lift, { once: true });
      section.addEventListener('pointermove', move as EventListener);
      section.addEventListener('pointerleave', leave);
      el.addEventListener('click', click);
      const resize = new ResizeObserver(size);
      resize.observe(el);
      const theme = new MutationObserver(tone);
      theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      let onScreen = true;
      const look = () => {
        visible = onScreen && !document.hidden;
        if (visible) run(); else { cancelAnimationFrame(frame); frame = 0; }
      };
      const seen = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; look(); });
      seen.observe(el);
      document.addEventListener('visibilitychange', look);
      const lost = (e: Event) => { e.preventDefault(); live = false; cancelAnimationFrame(frame); ready.current?.(false); };
      canvas.addEventListener('webglcontextlost', lost);

      cleanup = () => {
        live = false;
        cancelAnimationFrame(frame);
        wake.current = () => {};
        window.removeEventListener('pm:intro-done', lift);
        section.removeEventListener('pointermove', move as EventListener);
        section.removeEventListener('pointerleave', leave);
        el.removeEventListener('click', click);
        document.removeEventListener('visibilitychange', look);
        canvas.removeEventListener('webglcontextlost', lost);
        resize.disconnect(); theme.disconnect(); seen.disconnect();
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        canvas.remove();
      };

      tone();
      size();
      live = true;
      ready.current?.(true);
      run();
    })().catch(() => ready.current?.(false));

    return () => { disposed = true; cleanup(); };
  }, []);

  return <div ref={host} className={className} aria-hidden="true" />;
}
