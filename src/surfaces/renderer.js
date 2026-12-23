/**
 * Ray marcher implicito in WebGL1 / GLSL ES 1.00.
 *
 * Un solo contesto e un solo canvas: lo Studio e le miniature lo condividono.
 *
 * Per ogni pixel: intersezione del raggio con la sfera ||p|| ≤ R, avanzamento con passo di Taubin
 * α·|F|/|∇F|, cattura dei cambi di segno, bisezione, scarto dei poli. Rette, raggi e punti
 * singolari sono intersecati analiticamente (capsule e sfere) e composti in ordine di profondità.
 */

const VERTEX = `
attribute vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const fragmentShader = (equationGLSL, maxSegments, maxPoints) => `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uRes;
uniform vec2 uShift;
uniform vec3 uEye, uRight, uUp, uFwd;
uniform float uTanFov, uR, uA, uB, uC, uStepScale, uOpacity, uLevels, uLevelStep;
uniform int uSteps;
uniform vec4 uCut;
uniform vec3 uSegA[${maxSegments}];
uniform vec3 uSegB[${maxSegments}];
uniform int uSegCount;
uniform int uAxisStart;
uniform vec3 uPts[${maxPoints}];
uniform int uPtCount;
uniform float uLineRadius, uPointRadius;

float gBad;
${equationGLSL}

const vec3 PORCELAIN = vec3(0.80, 0.815, 0.80);
const vec3 PETROL = vec3(0.028, 0.245, 0.315);
const vec3 BRASS = vec3(0.87, 0.70, 0.40);
const vec3 IVORY = vec3(0.95, 0.93, 0.86);

/* Illuminazione da studio, solidale alla camera: key morbida, fill blu, rim e Fresnel petrolio. */
vec3 light(vec3 base, vec3 n, vec3 v, float gloss){
  vec3 key = normalize(-0.55 * uRight + 0.70 * uUp - 0.55 * uFwd);
  vec3 fill = normalize(0.80 * uRight - 0.35 * uUp - 0.30 * uFwd);
  float nv = clamp(dot(n, v), 0.0, 1.0);
  float wrap = clamp((dot(n, key) + 0.35) / 1.35, 0.0, 1.0);
  float back = clamp(dot(n, fill), 0.0, 1.0);
  float hemi = 0.5 + 0.5 * n.z;
  vec3 col = base * (mix(vec3(0.075, 0.095, 0.15), vec3(0.20, 0.23, 0.28), hemi)
                     + wrap * wrap * vec3(0.92, 0.89, 0.83)
                     + back * vec3(0.06, 0.14, 0.32));
  vec3 h = normalize(key + v);
  col += vec3(1.0, 0.97, 0.90) * (pow(max(dot(n, h), 0.0), 56.0) * 0.30 + pow(max(dot(n, h), 0.0), 9.0) * 0.055) * gloss;
  float fres = pow(1.0 - nv, 3.0);
  col += BRASS * fres * 0.2;
  col += vec3(0.10, 0.22, 0.46) * pow(1.0 - nv, 2.0) * clamp(dot(n, uRight), 0.0, 1.0) * 0.5;
  return col;
}

vec3 shade(vec3 p, vec3 rd, float t){
  vec3 g = G(p);
  float len = length(g);
  vec3 n = len > 1e-9 ? g / len : -rd;
  bool inner = dot(n, -rd) < 0.0;
  if (inner) n = -n;               // entrambe le facce illuminate: niente cavità nere
  vec3 base = inner ? PETROL : PORCELAIN;
  vec3 col = light(base, n, -rd, inner ? 0.75 : 1.0);

  if (uLevels > 0.5) {             // curve di livello x, y, z incise, larghe circa un pixel
    float px = 2.0 * uTanFov * t / min(uRes.x, uRes.y);
    vec3 q = abs(fract(p / uLevelStep + 0.5) - 0.5) * uLevelStep;
    vec3 slope = max(sqrt(max(vec3(1.0) - n * n, 0.0)), vec3(0.12));
    vec3 d = q / slope;
    float ink = 1.0 - smoothstep(0.55 * px, 1.45 * px, min(d.x, min(d.y, d.z)));
    col = mix(col, inner ? BRASS : PETROL * 0.8, ink * 0.75);
  }

  // filo sul bordo del taglio sferico
  float rim = smoothstep(0.987, 0.998, length(p) / uR);
  col = mix(col, BRASS * 0.9, rim * 0.6);
  return col;
}

float hitSphere(vec3 ro, vec3 rd, vec3 c, float r){
  vec3 oc = ro - c;
  float b = dot(oc, rd);
  float h = b * b - dot(oc, oc) + r * r;
  if (h < 0.0) return -1.0;
  return -b - sqrt(h);
}

/* Intersezione raggio-capsula (I. Quilez). */
float hitCapsule(vec3 ro, vec3 rd, vec3 pa, vec3 pb, float r){
  vec3 ba = pb - pa;
  vec3 oa = ro - pa;
  float baba = dot(ba, ba);
  float bard = dot(ba, rd);
  float baoa = dot(ba, oa);
  float rdoa = dot(rd, oa);
  float oaoa = dot(oa, oa);
  float a = baba - bard * bard;
  float b = baba * rdoa - baoa * bard;
  float c = baba * oaoa - baoa * baoa - r * r * baba;
  float h = b * b - a * c;
  if (h < 0.0) return -1.0;
  float t = (-b - sqrt(h)) / max(a, 1e-6);
  float y = baoa + t * bard;
  if (y > 0.0 && y < baba) return t;
  vec3 oc = y <= 0.0 ? oa : ro - pb;
  b = dot(rd, oc);
  h = b * b - dot(oc, oc) + r * r;
  if (h > 0.0) return -b - sqrt(h);
  return -1.0;
}

void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes - uShift) * 2.0 / min(uRes.x, uRes.y);
  vec3 rd = normalize(uFwd + uTanFov * (uv.x * uRight + uv.y * uUp));
  vec3 ro = uEye;

  vec4 acc = vec4(0.0);            // colore premoltiplicato, composto davanti → dietro

  float b = dot(ro, rd);
  float disc = b * b - dot(ro, ro) + uR * uR;
  if (disc <= 0.0) { gl_FragColor = acc; return; }
  float t0 = max(-b - sqrt(disc), 0.0);
  float t1 = -b + sqrt(disc);

  // sezione: si conserva il semispazio dot(n, p) ≤ d
  float cutDen = dot(uCut.xyz, rd);
  float cutNum = uCut.w - dot(uCut.xyz, ro);
  if (abs(cutDen) > 1e-6) {
    float tc = cutNum / cutDen;
    if (cutDen > 0.0) t1 = min(t1, tc); else t0 = max(t0, tc);
  } else if (cutNum < 0.0) { gl_FragColor = acc; return; }
  if (t1 <= t0) { gl_FragColor = acc; return; }

  /* primitive sovrapposte: la più vicina */
  float tOver = 1e9;
  vec3 overColor = vec3(0.0);
  for (int i = 0; i < ${maxSegments}; i++) {
    if (i >= uSegCount) break;
    bool axis = i >= uAxisStart;
    float r = axis ? uLineRadius * 0.55 : uLineRadius;
    float t = hitCapsule(ro, rd, uSegA[i], uSegB[i], r);
    if (t > 0.0 && t < tOver && t >= t0 - r && t <= t1 + r) {
      vec3 p = ro + t * rd;
      vec3 ba = uSegB[i] - uSegA[i];
      vec3 n = normalize(p - uSegA[i] - ba * clamp(dot(p - uSegA[i], ba) / dot(ba, ba), 0.0, 1.0));
      tOver = t;
      overColor = axis ? vec3(0.30, 0.42, 0.58) : mix(BRASS, IVORY, 0.18) * (0.72 + 0.34 * clamp(dot(n, -rd), 0.0, 1.0));
    }
  }
  for (int i = 0; i < ${maxPoints}; i++) {
    if (i >= uPtCount) break;
    float t = hitSphere(ro, rd, uPts[i], uPointRadius);
    if (t > 0.0 && t < tOver && t >= t0 - uPointRadius && t <= t1 + uPointRadius) {
      vec3 n = normalize(ro + t * rd - uPts[i]);
      tOver = t;
      overColor = light(vec3(0.98, 0.95, 0.88), n, -rd, 1.0) + vec3(0.10, 0.09, 0.06);
    }
  }
  bool overDone = tOver > 1e8;

  /* ray marching */
  float minStep = uR * 0.0016;
  float maxStep = uR * 0.04;
  float t = t0;
  gBad = 0.0;
  float f = F(ro + rd * t);
  float bad = gBad;
  int layers = 0;

  for (int i = 0; i < 480; i++) {
    if (i >= uSteps || t >= t1 || acc.a > 0.985) break;
    float gradLength = length(G(ro + rd * t));
    float dt = clamp(uStepScale * abs(f) / (gradLength + 1e-6), minStep, maxStep);
    float tn = min(t + dt, t1);
    gBad = 0.0;
    float fn = F(ro + rd * tn);
    float badNext = gBad;

    if (bad < 0.5 && badNext < 0.5 && ((f < 0.0) != (fn < 0.0))) {
      float a = t;
      float bb = tn;
      float fa = f;
      float tm = 0.5 * (a + bb);
      float fm = 0.0;
      for (int k = 0; k < 10; k++) {
        tm = 0.5 * (a + bb);
        fm = F(ro + rd * tm);
        if ((fa < 0.0) != (fm < 0.0)) { bb = tm; } else { a = tm; fa = fm; }
      }
      // A uno zero vero |F| crolla; attraverso un polo invece cresce: quel salto si scarta.
      if (abs(fm) <= 0.5 * (abs(f) + abs(fn)) + 1e-6) {
        if (!overDone && tOver < tm) {
          acc.rgb += (1.0 - acc.a) * overColor;
          acc.a = 1.0;
          overDone = true;
          break;
        }
        float alpha = layers > 4 ? 1.0 : uOpacity;
        acc.rgb += (1.0 - acc.a) * alpha * shade(ro + rd * tm, rd, tm);
        acc.a += (1.0 - acc.a) * alpha;
        layers++;
      }
    }
    t = tn;
    f = fn;
    bad = badNext;
  }

  if (!overDone) {
    acc.rgb += (1.0 - acc.a) * overColor;
    acc.a = 1.0;
  }
  // compressione morbida delle alte luci
  vec3 col = acc.a > 0.0 ? acc.rgb / acc.a : vec3(0.0);
  col = mix(col, 1.0 - 0.18 * exp(-(col - 0.82) / 0.18), step(0.82, col));
  float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  gl_FragColor = vec4(clamp(col + dither / 255.0, 0.0, 1.0) * acc.a, acc.a);
}
`;

export class ShaderError extends Error {}

const normalize = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((x) => x / l);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export class Renderer {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'gl';
    const gl = this.canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    this.gl = gl;
    this.lost = false;
    this.onRestore = null;
    if (!gl) return;
    this.canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      this.lost = true;
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      this.lost = false;
      this.init();
      this.onRestore?.();
    });
    this.init();
  }

  get available() {
    return Boolean(this.gl);
  }

  init() {
    const { gl } = this;
    this.programs = new Map();
    const vectors = gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS) || 64;
    this.maxSegments = vectors >= 200 ? 36 : 14;
    this.maxPoints = vectors >= 200 ? 52 : 14;
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  }

  shader(type, source) {
    const { gl } = this;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      const log = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new ShaderError(`La GPU ha rifiutato lo shader: ${(log || 'errore sconosciuto').split('\n')[0]}`);
    }
    return shader;
  }

  /**
   * Compila (o recupera) il programma di un'equazione. Se fallisce lancia ShaderError
   * e i programmi già in uso restano intatti.
   */
  program(equation) {
    const cached = this.programs.get(equation.glsl);
    if (cached) return cached;
    const { gl } = this;
    const vs = this.shader(gl.VERTEX_SHADER, VERTEX);
    const fs = this.shader(gl.FRAGMENT_SHADER, fragmentShader(equation.glsl, this.maxSegments, this.maxPoints));
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.bindAttribLocation(program, 0, 'aPos');
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      const log = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      throw new ShaderError(`Collegamento dello shader fallito: ${log}`);
    }
    const locations = new Map();
    const entry = {
      program,
      at: (name) => {
        if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
        return locations.get(name);
      },
    };
    this.programs.set(equation.glsl, entry);
    // cache limitata: il calcolatore può generare molti programmi
    if (this.programs.size > 24) {
      const [key, old] = this.programs.entries().next().value;
      gl.deleteProgram(old.program);
      this.programs.delete(key);
    }
    return entry;
  }

  /**
   * scene = { equation, R, c | params: {a, b, c}, yaw, pitch, dist, maxSteps, stepScale, opacity,
   *           cut: {axis, value} | null, segments: [[a,b]], axisSegments: [[a,b]],
   *           points: [p], levels: bool, shift: [x,y] (frazioni del canvas) }
   */
  draw(scene, width, height) {
    if (!this.available || this.lost) return;
    const { gl, canvas } = this;
    const entry = this.program(scene.equation);
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(entry.program);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const { yaw, pitch, dist, R } = scene;
    const eye = [dist * Math.cos(pitch) * Math.cos(yaw), dist * Math.cos(pitch) * Math.sin(yaw), dist * Math.sin(pitch)];
    const fwd = normalize(eye.map((v) => -v));
    const right = normalize(cross(fwd, [0, 0, 1]));
    const up = cross(right, fwd);
    const u = entry.at;

    gl.uniform2f(u('uRes'), w, h);
    gl.uniform2f(u('uShift'), (scene.shift?.[0] || 0) * w, (scene.shift?.[1] || 0) * h);
    gl.uniform3fv(u('uEye'), eye);
    gl.uniform3fv(u('uFwd'), fwd);
    gl.uniform3fv(u('uRight'), right);
    gl.uniform3fv(u('uUp'), up);
    gl.uniform1f(u('uTanFov'), 0.37);
    gl.uniform1f(u('uR'), R);
    for (const name of ['a', 'b', 'c']) gl.uniform1f(u(`u${name.toUpperCase()}`), scene.params?.[name] ?? scene.c ?? 0);
    gl.uniform1f(u('uStepScale'), scene.stepScale || 0.6);
    gl.uniform1i(u('uSteps'), scene.maxSteps || 220);
    gl.uniform1f(u('uOpacity'), scene.opacity ?? 1);
    gl.uniform1f(u('uLevels'), scene.levels ? 1 : 0);
    gl.uniform1f(u('uLevelStep'), R > 3 ? 1 : R > 1.2 ? 0.25 : 0.1);

    const cut = [0, 0, 0, 1];
    if (scene.cut) {
      cut[{ x: 0, y: 1, z: 2 }[scene.cut.axis]] = 1;
      cut[3] = scene.cut.value;
    }
    gl.uniform4fv(u('uCut'), cut);

    const own = (scene.segments || []).slice(0, this.maxSegments);
    const axes = (scene.axisSegments || []).slice(0, this.maxSegments - own.length);
    const segments = [...own, ...axes];
    gl.uniform1i(u('uSegCount'), segments.length);
    gl.uniform1i(u('uAxisStart'), own.length);
    if (segments.length) {
      gl.uniform3fv(u('uSegA[0]'), new Float32Array(segments.flatMap((s) => s[0])));
      gl.uniform3fv(u('uSegB[0]'), new Float32Array(segments.flatMap((s) => s[1])));
    }
    const points = (scene.points || []).slice(0, this.maxPoints);
    gl.uniform1i(u('uPtCount'), points.length);
    if (points.length) gl.uniform3fv(u('uPts[0]'), new Float32Array(points.flat()));
    // spessori proporzionali alla distanza: restano costanti a schermo durante lo zoom
    gl.uniform1f(u('uLineRadius'), dist * 0.0019 * (scene.lineScale || 1));
    gl.uniform1f(u('uPointRadius'), dist * 0.0085);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Disegna fuori schermo e restituisce un data URL (toDataURL nello stesso tick del draw). */
  snapshot(scene, width, height) {
    this.draw(scene, width, height);
    return this.canvas.toDataURL('image/png');
  }
}
