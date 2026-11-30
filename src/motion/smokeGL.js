// Minimal raw-WebGL "ink smoke" renderer shared by ShaderWipe and HoverSmoke.
// One fullscreen triangle; a domain-warped fbm noise front decides where the
// `to` colour has replaced the `from` colour (reference P7 / P10).

const VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`

const FRAG = `
precision highp float;
varying vec2 v_uv;
uniform vec2 u_res;
uniform float u_time;
uniform float u_progress;
uniform vec3 u_from;
uniform vec3 u_to;
uniform vec2 u_mouse;
uniform float u_mode;      // 0 = vertical wipe (top first), 1 = radial bloom from u_origin
uniform vec2 u_origin;
uniform float u_alpha;     // 1 = opaque wipe, <1 = transparent overlay of u_to
uniform float u_steps;     // >0 quantizes the mask

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 6; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}
void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(u_res.y, 1.0);
  vec2 p = uv * vec2(aspect, 1.0) * 2.2;
  float t = u_time;
  vec2 q = vec2(fbm(p + vec2(0.0, t * 0.05)), fbm(p + vec2(5.2, 1.3) - t * 0.04));
  vec2 r = vec2(fbm(p + 3.0 * q + vec2(1.7, 9.2) + u_mouse * 0.5), fbm(p + 3.0 * q + vec2(8.3, 2.8)));
  float n = fbm(p + 2.5 * r);

  float edge;
  if (u_mode < 0.5) {
    edge = (1.0 - uv.y) + (n - 0.5) * 0.9;
  } else {
    vec2 d = (uv - u_origin) * vec2(aspect, 1.0);
    edge = length(d) * 0.75 + (n - 0.5) * 0.7;
  }
  float cutoff = mix(-0.5, 1.5, u_progress);
  float m = 1.0 - smoothstep(cutoff - 0.09, cutoff + 0.09, edge);
  if (u_steps > 0.0) m = floor(m * u_steps + 0.5) / u_steps;

  if (u_alpha < 1.0) {
    gl_FragColor = vec4(u_to, m * u_alpha);
  } else {
    float front = m * (1.0 - m) * 4.0;
    vec3 col = mix(u_from, u_to, m) + (u_to - u_from) * front * (n - 0.5) * 0.18;
    gl_FragColor = vec4(col, 1.0);
  }
}`

export function hexToRgb(hex) {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

function compile(gl, type, src) {
  const s = gl.createShader(type)
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s)
    return null
  }
  return s
}

/** Returns a renderer or null when WebGL is unavailable. */
export function createSmoke(canvas, { transparent = false, maxSize = 1800 } = {}) {
  const gl = canvas.getContext('webgl', { alpha: transparent, premultipliedAlpha: false, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null
  const vs = compile(gl, gl.VERTEX_SHADER, VERT)
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG)
  if (!vs || !fs) return null
  const prog = gl.createProgram()
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)

  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, 'a_pos')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  if (transparent) {
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  }

  const u = {}
  ;['u_res', 'u_time', 'u_progress', 'u_from', 'u_to', 'u_mouse', 'u_mode', 'u_origin', 'u_alpha', 'u_steps']
    .forEach(name => { u[name] = gl.getUniformLocation(prog, name) })

  const state = {
    progress: 0, from: [0, 0, 0], to: [1, 1, 1], mouse: [0, 0], mode: 0,
    origin: [0.5, 0.5], alpha: transparent ? 0.92 : 1, steps: 0,
  }

  function resize() {
    const rect = canvas.getBoundingClientRect()
    const scale = Math.min(1, maxSize / Math.max(rect.width, 1))
    const w = Math.max(1, Math.round(rect.width * scale))
    const h = Math.max(1, Math.round(rect.height * scale))
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    gl.viewport(0, 0, w, h)
  }

  function render(time) {
    gl.uniform2f(u.u_res, canvas.width, canvas.height)
    gl.uniform1f(u.u_time, time)
    gl.uniform1f(u.u_progress, state.progress)
    gl.uniform3fv(u.u_from, state.from)
    gl.uniform3fv(u.u_to, state.to)
    gl.uniform2fv(u.u_mouse, state.mouse)
    gl.uniform1f(u.u_mode, state.mode)
    gl.uniform2fv(u.u_origin, state.origin)
    gl.uniform1f(u.u_alpha, state.alpha)
    gl.uniform1f(u.u_steps, state.steps)
    if (transparent) {
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  function destroy() {
    gl.deleteBuffer(buf)
    gl.deleteProgram(prog)
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }

  resize()
  return { state, resize, render, destroy }
}
