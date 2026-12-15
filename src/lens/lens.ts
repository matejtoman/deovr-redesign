/*
  The Lens: one fragment shader that draws the hero.
  It can show two stereo "eyes" (intro), merge them, grow into a window,
  pan the image when you drag (look around), and refocus between slides.
*/

const VERT = `
attribute vec2 a;
void main(){ gl_Position = vec4(a, 0.0, 1.0); }
`

const FRAG = `
precision highp float;
uniform vec2 uRes;        // css px
uniform float uDpr;
uniform sampler2D uTex0;
uniform sampler2D uTex1;
uniform float uAR0;
uniform float uAR1;
uniform float uMix;       // 0 = tex0, 1 = tex1
uniform vec2 uLook;       // -1..1
uniform float uZoom;
uniform float uEyes;      // 1 = two eyes apart, 0 = merged
uniform float uLensR;     // css px
uniform float uBarrel;
uniform float uRim;       // lens rim vignette strength
uniform vec4 uWin;        // insets l t r b in css px
uniform float uRadius;
uniform float uFocus;     // 0 sharp .. 1 soft
uniform float uBright;
uniform float uShade;     // legibility gradient
uniform float uTime;

float sdRoundBox(vec2 p, vec2 b, float r){
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec2 coverUV(vec2 uv01, float wa, float ia, float zoom){
  vec2 uv = uv01;
  if (wa > ia) uv.y = 0.5 + (uv01.y - 0.5) * (ia / wa);
  else uv.x = 0.5 + (uv01.x - 0.5) * (wa / ia);
  uv = 0.5 + (uv - 0.5) / zoom + uLook * (1.0 - 1.0 / zoom) * 0.5;
  return uv;
}

vec3 tex(vec2 uv01, float wa, float ch){
  // ch picks a channel offset for chromatic aberration via caller
  float z0 = uZoom * (1.0 + uMix * 0.07);
  float z1 = uZoom * (1.07 - uMix * 0.07);
  if (uMix < 0.001) return texture2D(uTex0, coverUV(uv01, wa, uAR0, z0)).rgb;
  if (uMix > 0.999) return texture2D(uTex1, coverUV(uv01, wa, uAR1, z1)).rgb;
  vec3 a = texture2D(uTex0, coverUV(uv01, wa, uAR0, z0)).rgb;
  vec3 b = texture2D(uTex1, coverUV(uv01, wa, uAR1, z1)).rgb;
  return mix(a, b, smoothstep(0.0, 1.0, uMix));
}

// Sample the scene as seen through a lens centred at ec, for a window centre c and size ws.
vec3 scene(vec2 p, vec2 ec, vec2 c, vec2 ws, float parallax){
  float rn = min(uLensR, length(ws) * 0.5);
  vec2 d = p - ec;
  float r2 = dot(d, d) / (rn * rn);
  float wa = ws.x / ws.y;
  vec2 base = c - ws * 0.5;
  vec3 col;
  // chromatic aberration grows with distance from the lens centre
  float ca = 0.012 * r2 * (0.4 + uBarrel * 2.0);
  vec2 pr = c + d * (1.0 + (uBarrel + ca) * r2);
  vec2 pg = c + d * (1.0 + uBarrel * r2);
  vec2 pb = c + d * (1.0 + (uBarrel - ca) * r2);
  vec2 sh = vec2(parallax, 0.0);
  col.r = tex((pr - base) / ws + sh, wa, 0.0).r;
  col.g = tex((pg - base) / ws + sh, wa, 1.0).g;
  col.b = tex((pb - base) / ws + sh, wa, 2.0).b;
  return col;
}

vec3 sceneFast(vec2 p, vec2 ec, vec2 c, vec2 ws, float parallax){
  float rn = min(uLensR, length(ws) * 0.5);
  vec2 d = p - ec;
  float r2 = dot(d, d) / (rn * rn);
  vec2 pg = c + d * (1.0 + uBarrel * r2);
  return tex((pg - (c - ws * 0.5)) / ws + vec2(parallax, 0.0), ws.x / ws.y, 1.0);
}

vec3 blurred(vec2 p, vec2 ec, vec2 c, vec2 ws, float parallax){
  if (uFocus < 0.002) return scene(p, ec, c, ws, parallax);
  vec3 acc = scene(p, ec, c, ws, parallax) * 0.5;
  float rad = uFocus * 18.0;
  for (int i = 0; i < 8; i++){
    float fi = float(i);
    float a = fi * 2.39996;
    float r = sqrt((fi + 0.5) / 8.0) * rad;
    acc += sceneFast(p + vec2(cos(a), sin(a)) * r, ec, c, ws, parallax);
  }
  return acc / 8.5;
}

float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 tl = uWin.xy;
  vec2 br = uRes - uWin.zw;
  vec2 c = (tl + br) * 0.5;
  vec2 ws = br - tl;
  float dWin = sdRoundBox(p - c, ws * 0.5, uRadius);
  float aWin = clamp(0.5 - dWin, 0.0, 1.0);
  if (aWin <= 0.0) { gl_FragColor = vec4(0.0); return; }

  float sep = uEyes * ws.x * 0.17;
  vec2 eL = c - vec2(sep, 0.0);
  vec2 eR = c + vec2(sep, 0.0);
  float dL = length(p - eL);
  float dR = length(p - eR);
  float mL = smoothstep(uLensR + 1.0, uLensR - 1.0, dL);
  float mR = smoothstep(uLensR + 1.0, uLensR - 1.0, dR);
  float m = max(mL, mR);
  if (m <= 0.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, aWin * step(0.5, uRim)); return; }

  float par = uEyes * 0.022;
  // each eye shows the image centred in its own lens
  vec3 cL = mL > 0.0 ? blurred(c + (p - eL), c, c, ws, -par) : vec3(0.0);
  vec3 cR = (uEyes < 0.001) ? cL : (mR > 0.0 ? blurred(c + (p - eR), c, c, ws, par) : vec3(0.0));
  cL *= 1.0 - smoothstep(0.62, 1.0, dL / max(uLensR, 1.0)) * 0.55 * uRim;
  cR *= 1.0 - smoothstep(0.62, 1.0, dR / max(uLensR, 1.0)) * 0.55 * uRim;
  vec3 col = max(cL * mL, cR * mR);
  // thin glass edge on each lens, it catches light from the top
  float gL = smoothstep(uLensR - 3.0, uLensR - 0.5, dL) * mL;
  float gR = smoothstep(uLensR - 3.0, uLensR - 0.5, dR) * mR;
  float lit = 0.55 + 0.45 * clamp(-(p.y - c.y) / max(uLensR, 1.0), -1.0, 1.0);
  col += vec3(max(gL, gR) * 0.32 * lit * uRim);

  // legibility: darken lower left where copy sits, keep the top clean
  vec2 uv01 = (p - tl) / ws;
  float shade = smoothstep(0.42, 1.0, uv01.y) * 0.72 + smoothstep(0.55, 0.0, uv01.x) * smoothstep(0.3, 1.0, uv01.y) * 0.28;
  float vign = smoothstep(1.25, 0.35, length((uv01 - 0.5) * vec2(1.0, 1.25)));
  col *= mix(1.0, (1.0 - shade) * mix(0.72, 1.0, vign), uShade);
  col *= uBright;
  col += (hash(p + uTime) - 0.5) / 255.0;
  float a = aWin * m;
  gl_FragColor = vec4(col * a, a);
}
`

export type LensState = {
  look: [number, number]
  zoom: number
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

export class Lens {
  gl: WebGLRenderingContext
  prog: WebGLProgram
  u: Record<string, WebGLUniformLocation | null> = {}
  tex: [WebGLTexture, WebGLTexture]
  ar: [number, number] = [16 / 9, 16 / 9]
  w = 0
  h = 0
  dpr = 1
  canvas: HTMLCanvasElement
  isGL2: boolean
  ok = true

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const opts: WebGLContextAttributes = { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: 'high-performance' }
    const gl2 = canvas.getContext('webgl2', opts) as WebGLRenderingContext | null
    const gl = gl2 ?? (canvas.getContext('webgl', opts) as WebGLRenderingContext | null)
    if (!gl) throw new Error('no webgl')
    this.isGL2 = !!gl2
    this.gl = gl
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader')
      return s
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link')
    this.prog = prog
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'a')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    for (const n of ['uRes', 'uDpr', 'uTex0', 'uTex1', 'uAR0', 'uAR1', 'uMix', 'uLook', 'uZoom', 'uEyes', 'uLensR', 'uBarrel', 'uRim', 'uWin', 'uRadius', 'uFocus', 'uBright', 'uShade', 'uTime'])
      this.u[n] = gl.getUniformLocation(prog, n)
    this.tex = [this.makeTex(), this.makeTex()]
    gl.uniform1i(this.u.uTex0, 0)
    gl.uniform1i(this.u.uTex1, 1)
  }

  private makeTex() {
    const gl = this.gl
    const t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([10, 9, 18, 255]))
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    return t
  }

  upload(slot: 0 | 1, img: HTMLImageElement) {
    const gl = this.gl
    gl.activeTexture(slot === 0 ? gl.TEXTURE0 : gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, this.tex[slot])
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
    if (this.isGL2) {
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    }
    this.ar[slot] = img.naturalWidth / img.naturalHeight
  }

  /* swap so the incoming image becomes slot 0 after a transition */
  swap() {
    this.tex = [this.tex[1], this.tex[0]]
    this.ar = [this.ar[1], this.ar[0]]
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
  }

  draw(s: LensState, time: number) {
    const gl = this.gl
    const u = this.u
    gl.uniform2f(u.uRes, this.w, this.h)
    gl.uniform1f(u.uDpr, this.dpr)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, this.tex[0])
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, this.tex[1])
    gl.uniform1f(u.uAR0, this.ar[0])
    gl.uniform1f(u.uAR1, this.ar[1])
    gl.uniform1f(u.uMix, s.mix)
    gl.uniform2f(u.uLook, s.look[0], s.look[1])
    gl.uniform1f(u.uZoom, s.zoom)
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
    const w = 0.3 + l / 255 // brighter pixels carry the mood
    r += d[i] * w
    g += d[i + 1] * w
    b += d[i + 2] * w
    n += w
  }
  r /= n; g /= n; b /= n
  // push saturation a little so the ambient light reads as colour, not grey
  const avg = (r + g + b) / 3
  const k = 1.5
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(avg + (v - avg) * k)))
  return [clamp(r), clamp(g), clamp(b)]
}
