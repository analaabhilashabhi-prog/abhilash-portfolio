import { useEffect, useRef } from 'react';

/*
 * A ball of paint: blue water with cream and fire flowing through it, drawn by a fragment
 * shader. The paint drifts slowly on its own; `step` (0..n) turns it to a new pattern, the
 * change eased over ~0.6s, so each reason has its own swirl. Without WebGL, a CSS gradient
 * ball shows instead (the canvas's background).
 */

const VERT = `attribute vec2 p; varying vec2 uv; void main(){ uv = p; gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `
precision highp float;
varying vec2 uv;
uniform float t;      // seconds
uniform float stepv;  // eased step
uniform float res;

vec3 hash3(vec3 p){
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
  return -1. + 2. * fract(sin(p) * 43758.5453123);
}
float noise(vec3 p){
  vec3 i = floor(p), f = fract(p);
  vec3 u = f * f * (3. - 2. * f);
  return mix(mix(mix(dot(hash3(i), f), dot(hash3(i + vec3(1,0,0)), f - vec3(1,0,0)), u.x),
                 mix(dot(hash3(i + vec3(0,1,0)), f - vec3(0,1,0)), dot(hash3(i + vec3(1,1,0)), f - vec3(1,1,0)), u.x), u.y),
             mix(mix(dot(hash3(i + vec3(0,0,1)), f - vec3(0,0,1)), dot(hash3(i + vec3(1,0,1)), f - vec3(1,0,1)), u.x),
                 mix(dot(hash3(i + vec3(0,1,1)), f - vec3(0,1,1)), dot(hash3(i + vec3(1,1,1)), f - vec3(1,1,1)), u.x), u.y), u.z);
}
float fbm(vec3 p){
  float v = 0., a = .5;
  for (int i = 0; i < 3; i++) { v += a * noise(p); p = p * 2.02 + 17.3; a *= .5; }
  return v;
}
// The hot side: a thin plum edge, red, orange, gold, then wide cream and white.
vec3 fire(float x){
  vec3 c0 = vec3(.24, .09, .55), c1 = vec3(.84, .18, .12), c2 = vec3(1., .52, .10),
       c3 = vec3(1., .83, .34), c4 = vec3(1., .95, .83), c5 = vec3(1., .99, .96);
  if (x < .10) return mix(c0, c1, x / .10);
  if (x < .22) return mix(c1, c2, (x - .10) / .12);
  if (x < .36) return mix(c2, c3, (x - .22) / .14);
  if (x < .55) return mix(c3, c4, (x - .36) / .19);
  return mix(c4, c5, clamp((x - .55) / .45, 0., 1.));
}
void main(){
  float r = length(uv);
  if (r > 1.) { gl_FragColor = vec4(0.); return; }
  float a = stepv * 1.2566 + t * .015;           // a fifth of a turn per step
  mat2 rot = mat2(cos(a), -sin(a), sin(a), cos(a));
  vec2 p = rot * uv;
  vec3 o = vec3(stepv * 3.7, stepv * 1.9, t * .03);
  vec3 q0 = vec3(p * .72, 0.) + o;
  // two rounds of warping: the paint folds over itself in long filaments
  vec2 q = vec2(fbm(q0), fbm(q0 + vec3(5.2, 1.3, 2.8)));
  vec3 q1 = q0 + 2.6 * vec3(q, 0.);
  vec2 w = vec2(fbm(q1 + vec3(1.7, 9.2, 0.)), fbm(q1 + vec3(8.3, 2.8, 0.)));
  float v = fbm(q0 + 3.4 * vec3(w, 0.));
  // how much of the ball runs hot changes with each step
  float bias = .1 * sin(stepv * 2.3 + 1.1) + .02;
  float h = v * 2.2 + .5 + bias;
  // the cool side: deep electric blue with lighter azure streaks running through it
  float streak = fbm(q1 * 2.2 + vec3(3.1, 7.7, t * .05));
  vec3 deep = vec3(.05, .21, .82), azure = vec3(.24, .58, .98);
  vec3 cool = mix(deep, azure, smoothstep(-.05, .3, streak) * .8 + smoothstep(.3, .5, h) * .35);
  vec3 col = h < .5 ? cool : fire((h - .5) / .5);
  col = mix(cool, col, smoothstep(.49, .515, h));
  // soft at the very edge, the paint thinning to white
  col = mix(col, vec3(1.), smoothstep(.9, 1., r) * .45);
  float edge = 1. - smoothstep(.955, 1., r);
  gl_FragColor = vec4(col * edge, edge);
}`;

export function PaintBall({ step, className }: { step: number; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useRef(step);
  useEffect(() => { target.current = step; }, [step]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    // no MSAA: one full-screen quad has no edges for it to smooth, only a cost per pixel
    const gl = el.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true, powerPreference: 'high-performance' });
    if (!gl) return;
    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(sh));
      return sh;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uT = gl.getUniformLocation(prog, 't');
    const uStep = gl.getUniformLocation(prog, 'stepv');
    const uRes = gl.getUniformLocation(prog, 'res');
    el.classList.add('is-gl');

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let shown = target.current;
    let visible = false;
    let raf = 0;
    let last = performance.now();
    const t0 = last;

    // The ball's size comes from a ResizeObserver, never read inside the frame (a read there
    // forces the page's style and layout mid-frame). The paint is soft noise with a feathered
    // edge, so it renders at 0.8 of the screen's pixels and the browser scales it up unseen.
    let cssW = el.clientWidth;
    const size = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1) * 0.8;
      const w = Math.max(1, Math.round(cssW * dpr));
      if (el.width !== w) { el.width = w; el.height = w; gl.viewport(0, 0, w, w); }
    };
    size();
    const ro = new ResizeObserver(([entry]) => {
      cssW = entry.contentRect.width;
      size();
      kick();
    });
    ro.observe(el);
    const draw = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // ease toward the current step: quick start, long soft landing
      shown += (target.current - shown) * (1 - Math.exp(-dt * 6));
      if (Math.abs(target.current - shown) < 0.001) shown = target.current;
      size();
      gl.uniform1f(uT, reduced.matches ? 0 : (now - t0) / 1000);
      gl.uniform1f(uStep, shown);
      gl.uniform1f(uRes, el.width);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (visible && !document.hidden && (!reduced.matches || shown !== target.current)) raf = requestAnimationFrame(draw);
    };
    const kick = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(draw); } };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) kick();
    });
    io.observe(el);
    const poke = window.setInterval(() => { if (shown !== target.current) kick(); }, 120);
    document.addEventListener('visibilitychange', kick);
    raf = requestAnimationFrame(draw);
    return () => {
      visible = false;
      io.disconnect();
      ro.disconnect();
      window.clearInterval(poke);
      document.removeEventListener('visibilitychange', kick);
      cancelAnimationFrame(raf);
      raf = 0;
      gl.deleteProgram(prog);
      gl.deleteBuffer(buf);
    };
  }, []);

  return <canvas ref={canvas} className={className} aria-hidden="true" />;
}
