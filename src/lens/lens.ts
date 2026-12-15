/*
  The Lens: one fragment shader that draws the hero.
  It shows two stereo "eyes" (intro), merges them, grows into a window,
  renders real VR180 footage with a perspective camera you can turn by dragging,
  and refocuses between slides. The picture is anchored to the canvas, so the
  window can shrink around it without the footage rescaling.
*/

const VERT = `
attribute vec2 a;
void main(){ gl_Position = vec4(a, 0.0, 1.0); }
`

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uDpr;
uniform sampler2D uTex0;
uniform sampler2D uTex1;
uniform vec4 uSrc0;       // mode (0 flat, 1 equirect), aspect, lon half-range, lat half-range (radians)
uniform vec4 uSrc1;
uniform float uMix;
uniform vec2 uLook;
uniform float uZoom;
uniform float uFov;
uniform float uEyes;
uniform float uLensR;
uniform float uBarrel;
uniform float uRim;
uniform vec4 uWin;
uniform float uRadius;
uniform float uFocus;
uniform float uBright;
uniform float uShade;
uniform float uTime;

float sdRoundBox(vec2 p, vec2 b, float r){
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec2 srcUV(vec2 p, vec4 src, float zoom, float eye){
  vec2 n = (p - uRes * 0.5) / (uRes * 0.5);
  float A = uRes.x / uRes.y;
  if (src.x < 0.5) {
    vec2 uv = p / uRes;
    float ia = src.y;
    if (A > ia) uv.y = 0.5 + (uv.y - 0.5) * (ia / A);
    else uv.x = 0.5 + (uv.x - 0.5) * (A / ia);
    uv = 0.5 + (uv - 0.5) / zoom + uLook * (1.0 - 1.0 / zoom) * 0.5;
    uv.x += eye * 0.02;
    return uv;
  }
  float fovH = uFov / zoom;
  float th = tan(fovH * 0.5);
  float tv = th / A;
  float fovV = 2.0 * atan(tv);
  float yawMax = max(0.0, src.z - fovH * 0.5);
  float pitchMax = max(0.0, src.w - fovV * 0.5);
  float yaw = uLook.x * yawMax + eye * 0.035;
  float pitch = -uLook.y * pitchMax;
  vec3 d = normalize(vec3(n.x * th, -n.y * tv, 1.0));
  float cp = cos(pitch), sp = sin(pitch);
  d = vec3(d.x, d.y * cp + d.z * sp, -d.y * sp + d.z * cp);
  float cy = cos(yaw), sy = sin(yaw);
  d = vec3(d.x * cy + d.z * sy, d.y, -d.x * sy + d.z * cy);
  float lon = atan(d.x, d.z);
  float lat = asin(clamp(d.y, -1.0, 1.0));
  return vec2(0.5 + lon / (2.0 * src.z), 0.5 - lat / (2.0 * src.w));
}

vec3 sampleSrc(sampler2D t, vec2 uv){
  vec2 e = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  return texture2D(t, clamp(uv, 0.0, 1.0)).rgb * e.x * e.y;
}

vec3 tex(vec2 p, float eye){
  float z0 = uZoom * (1.0 + uMix * 0.07);
  float z1 = uZoom * (1.07 - uMix * 0.07);
  if (uMix < 0.001) return sampleSrc(uTex0, srcUV(p, uSrc0, z0, eye));
  if (uMix > 0.999) return sampleSrc(uTex1, srcUV(p, uSrc1, z1, eye));
  vec3 a = sampleSrc(uTex0, srcUV(p, uSrc0, z0, eye));
  vec3 b = sampleSrc(uTex1, srcUV(p, uSrc1, z1, eye));
  return mix(a, b, smoothstep(0.0, 1.0, uMix));
}

vec3 scene(vec2 p, vec2 c, float rn, float eye){
  vec2 d = p - c;
  float r2 = dot(d, d) / (rn * rn);
  float ca = 0.012 * r2 * (0.4 + uBarrel * 2.0);
  vec3 col;
  col.r = tex(c + d * (1.0 + (uBarrel + ca) * r2), eye).r;
  col.g = tex(c + d * (1.0 + uBarrel * r2), eye).g;
  col.b = tex(c + d * (1.0 + (uBarrel - ca) * r2), eye).b;
  return col;
}

vec3 blurred(vec2 p, vec2 c, float rn, float eye){
  if (uFocus < 0.002) return scene(p, c, rn, eye);
  vec3 acc = scene(p, c, rn, eye) * 0.5;
  float rad = uFocus * 18.0;
  for (int i = 0; i < 8; i++){
    float fi = float(i);
    float a = fi * 2.39996;
    float r = sqrt((fi + 0.5) / 8.0) * rad;
    vec2 q = p + vec2(cos(a), sin(a)) * r;
    vec2 d = q - c;
    acc += tex(c + d * (1.0 + uBarrel * dot(d, d) / (rn * rn)), eye);
  }
  return acc / 8.5;
}

float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 tl = uWin.xy;
  vec2 br = uRes - uWin.zw;
  vec2 wc = (tl + br) * 0.5;
  vec2 ws = br - tl;
  float dWin = sdRoundBox(p - wc, ws * 0.5, uRadius);
  float aWin = clamp(0.5 - dWin, 0.0, 1.0);
  if (aWin <= 0.0) { gl_FragColor = vec4(0.0); return; }

  vec2 c = uRes * 0.5;
  float sep = uEyes * uRes.x * 0.17;
  vec2 eL = c - vec2(sep, 0.0);
  vec2 eR = c + vec2(sep, 0.0);
  float dL = length(p - eL);
  float dR = length(p - eR);
  float mL = smoothstep(uLensR + 1.0, uLensR - 1.0, dL);
  float mR = smoothstep(uLensR + 1.0, uLensR - 1.0, dR);
  float m = max(mL, mR);
  if (m <= 0.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, aWin * step(0.5, uRim)); return; }

  float rn = min(uLensR, length(uRes) * 0.5);
  vec3 cL = mL > 0.0 ? blurred(c + (p - eL), c, rn, -uEyes) : vec3(0.0);
  vec3 cR = (uEyes < 0.001) ? cL : (mR > 0.0 ? blurred(c + (p - eR), c, rn, uEyes) : vec3(0.0));
  cL *= 1.0 - smoothstep(0.62, 1.0, dL / max(uLensR, 1.0)) * 0.55 * uRim;
  cR *= 1.0 - smoothstep(0.62, 1.0, dR / max(uLensR, 1.0)) * 0.55 * uRim;
  vec3 col = max(cL * mL, cR * mR);
  float gL = smoothstep(uLensR - 3.0, uLensR - 0.5, dL) * mL;
  float gR = smoothstep(uLensR - 3.0, uLensR - 0.5, dR) * mR;
  float lit = 0.55 + 0.45 * clamp(-(p.y - c.y) / max(uLensR, 1.0), -1.0, 1.0);
  col += vec3(max(gL, gR) * 0.32 * lit * uRim);

  vec2 uv01 = (p - tl) / ws;
  float shade = smoothstep(0.4, 1.0, uv01.y) * 0.72 + smoothstep(0.55, 0.0, uv01.x) * smoothstep(0.25, 1.0, uv01.y) * 0.3;
  float vign = smoothstep(1.25, 0.35, length((uv01 - 0.5) * vec2(1.0, 1.25)));
  col *= mix(1.0, (1.0 - shade) * mix(0.72, 1.0, vign), uShade);
  col *= uBright;
  col += (hash(p + uTime) - 0.5) / 255.0;
  float a = aWin * m;
  gl_FragColor = vec4(col * a, a);
}
`

export type Source = { mode: 0 | 1; aspect: number; lon: number; lat: number }

export type LensState = {
  look: [number, number]
  zoom: number
  fov: number
  eyes: number
  lensR: number
  barrel: number
  rim: number
  win: [number, number, number, number]
  radius: number
  focus: number
  bright: number
  shade: number
  mix: number
}

const NAMES = ['uRes', 'uDpr', 'uTex0', 'uTex1', 'uSrc0', 'uSrc1', 'uMix', 'uLook', 'uZoom', 'uFov', 'uEyes', 'uLensR', 'uBarrel', 'uRim', 'uWin', 'uRadius', 'uFocus', 'uBright', 'uShade', 'uTime']

export class Lens {
  gl: WebGLRenderingContext
  u: Record<string, WebGLUniformLocation | null> = {}
  tex: [WebGLTexture, WebGLTexture]
  src: [Source, Source] = [
    { mode: 0, aspect: 16 / 9, lon: 1, lat: 1 },
    { mode: 0, aspect: 16 / 9, lon: 1, lat: 1 },
  ]
  w = 0
  h = 0
  dpr = 1
  canvas: HTMLCanvasElement

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const opts: WebGLContextAttributes = { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: 'high-performance' }
    const gl = (canvas.getContext('webgl2', opts) ?? canvas.getContext('webgl', opts)) as WebGLRenderingContext | null
    if (!gl) throw new Error('no webgl')
    this.gl = gl
    const sh = (type: number, text: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, text)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader')
      return s
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link')
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'a')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    for (const n of NAMES) this.u[n] = gl.getUniformLocation(prog, n)
    this.tex = [this.makeTex(), this.makeTex()]
    gl.uniform1i(this.u.uTex0, 0)
    gl.uniform1i(this.u.uTex1, 1)
  }

  private makeTex() {
    const gl = this.gl
    const t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]))
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    return t
  }

  /** upload an image or the current video frame into a slot */
  upload(slot: 0 | 1, el: HTMLImageElement | HTMLVideoElement, src?: Source) {
    const gl = this.gl
    gl.activeTexture(slot === 0 ? gl.TEXTURE0 : gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, this.tex[slot])
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el)
    if (src) this.src[slot] = src
  }

  swap() {
    this.tex = [this.tex[1], this.tex[0]]
    this.src = [this.src[1], this.src[0]]
  }

  resize() {
    const r = this.canvas.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.max(1, Math.round(r.width))
    const h = Math.max(1, Math.round(r.height))
    if (w === this.w && h === this.h && dpr === this.dpr) return
    this.w = w
    this.h = h
    this.dpr = dpr
    this.canvas.width = Math.round(w * dpr)
    this.canvas.height = Math.round(h * dpr)
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    // setting width/height clears the buffer; repaint now so the browser never composites an empty frame
    if (this.last) this.draw(this.last.s, this.last.t)
  }

  last: { s: LensState; t: number } | null = null

  draw(s: LensState, time: number) {
    this.last = { s, t: time }
    const gl = this.gl
    const u = this.u
    gl.uniform2f(u.uRes, this.w, this.h)
    gl.uniform1f(u.uDpr, this.dpr)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, this.tex[0])
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, this.tex[1])
    const [a, b] = this.src
    gl.uniform4f(u.uSrc0, a.mode, a.aspect, a.lon, a.lat)
    gl.uniform4f(u.uSrc1, b.mode, b.aspect, b.lon, b.lat)
    gl.uniform1f(u.uMix, s.mix)
    gl.uniform2f(u.uLook, s.look[0], s.look[1])
    gl.uniform1f(u.uZoom, s.zoom)
    gl.uniform1f(u.uFov, s.fov)
    gl.uniform1f(u.uEyes, s.eyes)
    gl.uniform1f(u.uLensR, s.lensR)
    gl.uniform1f(u.uBarrel, s.barrel)
    gl.uniform1f(u.uRim, s.rim)
    gl.uniform4f(u.uWin, ...s.win)
    gl.uniform1f(u.uRadius, s.radius)
    gl.uniform1f(u.uFocus, s.focus)
    gl.uniform1f(u.uBright, s.bright)
    gl.uniform1f(u.uShade, s.shade)
    gl.uniform1f(u.uTime, (time % 1000) / 1000)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

export function loadImage(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image()
    i.decoding = 'async'
    i.onload = () => res(i)
    i.onerror = rej
    i.src = src
  })
}

/* Average colour of an image, used to tint the page around the hero */
export function averageColor(img: HTMLImageElement): [number, number, number] {
  const c = document.createElement('canvas')
  c.width = 24
  c.height = 14
  const x = c.getContext('2d', { willReadFrequently: true })!
  x.drawImage(img, 0, 0, 24, 14)
  const d = x.getImageData(0, 0, 24, 14).data
  let r = 0, g = 0, b = 0, n = 0
  for (let i = 0; i < d.length; i += 4) {
    const l = Math.max(d[i], d[i + 1], d[i + 2])
    const w = 0.15 + l / 255
    r += d[i] * w
    g += d[i + 1] * w
    b += d[i + 2] * w
    n += w
  }
  r /= n; g /= n; b /= n
  const avg = (r + g + b) / 3
  const k = 1.5
  const cl = (v: number) => Math.max(0, Math.min(255, Math.round(avg + (v - avg) * k)))
  return [cl(r), cl(g), cl(b)]
}
