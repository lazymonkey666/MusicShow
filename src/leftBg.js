/**
 * ReactBits · MicroSlats（Backgrounds）的纯 JS / 原生 WebGL2 移植。
 *
 * 原版：https://reactbits.dev/backgrounds/micro-slats （React + ogl）
 * 这里保留官方 GLSL 原文，只用一个极简 WebGL2 渲染器替代 ogl，
 * 并裁掉「流体交互」那几个 pass（需要半浮点纹理），只留 field + slat。
 *
 * 用途：作为左侧文案区的底板，向右渐隐，和右侧 AMLL 背景自然衔接。
 */

const PRESETS = {
  swell: {
    scale: 1.5,
    speed: 0.6,
    direction: 250,
    chop: 0.55,
    stretch: 0,
    glint: 0.7,
    contrast: 1.25,
    perspective: 0.55,
    fog: 0.55
  },
  tide: {
    scale: 1.3,
    speed: 0.5,
    direction: 262,
    chop: 0.2,
    stretch: 0.12,
    glint: 0.45,
    contrast: 1.1,
    perspective: 0.5,
    fog: 0.4
  },
  storm: {
    scale: 0.55,
    speed: 1.6,
    direction: 236,
    chop: 1,
    stretch: 0.3,
    glint: 1.3,
    contrast: 1.8,
    perspective: 0.8,
    fog: 0.35
  },
  signal: {
    scale: 0.85,
    speed: 1.2,
    direction: 180,
    chop: 0.6,
    stretch: 0.85,
    glint: 0.25,
    contrast: 1.2,
    perspective: 0,
    fog: 0
  }
};

const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

const hexToRgba = (value, fallback) => {
  const m = /^#?([\da-f]{3,8})$/i.exec(String(value).trim());
  if (!m) return fallback;
  let hex = m[1];
  if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
  const n = parseInt(hex.slice(0, 6), 16);
  const a = hex.length >= 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, a];
};

/* ------------------------------------------------------------ 着色器（官方原文） */
const passVertex = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const fieldFragment = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform vec4 uGrid;
uniform vec2 uOrigin;
uniform vec2 uSlat;
uniform float uTime;
uniform float uScale;
uniform float uDirection;
uniform float uChop;
uniform float uStretch;
uniform float uGlint;
uniform float uContrast;
uniform float uPerspective;
uniform float uFog;
uniform float uIntro;
uniform sampler2D tVelocity;
uniform sampler2D tInk;
uniform vec2 uFluidTexel;
uniform float uFluid;
uniform float uInk;
uniform float uLean;
out vec4 fragColor;

const float TURN[4] = float[4](0.0, -0.95, 0.78, 1.62);
const float LENGTH[4] = float[4](2.6, 1.7, 1.12, 0.76);
const float HEIGHT[4] = float[4](1.0, 0.75, 0.5, 0.3);
const float SHIFT[4] = float[4](0.0, 2.3, 4.1, 1.1);

void main() {
  vec2 cell = floor(gl_FragCoord.xy);
  float row = uGrid.y - 1.0 - cell.y;
  vec2 center = uOrigin + vec2(cell.x, row) * uGrid.zw + uSlat * 0.5;
  float v = clamp(center.y / uSize.y, 0.0, 1.0);

  vec2 flow = vec2(0.0);
  float ink = 0.0;
  if (uFluid > 0.5) {
    vec2 fluidUv = clamp(vec2(center.x / uSize.x, 1.0 - center.y / uSize.y), 0.0, 1.0);
    flow = texture(tVelocity, fluidUv).xy * uFluidTexel * uSize;
    ink = texture(tInk, fluidUv).x;
  }

  float horizon = mix(8.0, 0.5, uPerspective);
  float depth = (1.0 + horizon) / (v + horizon);
  vec2 world = vec2((center.x - uSize.x * 0.5) / uSize.y * depth, (depth - 1.0) * horizon * 2.2);
  world -= flow * 0.00018 * depth;
  world /= max(uScale, 0.05);

  float meander = 0.55 * sin(dot(world, vec2(0.23, 0.41)) * 0.9 + uTime * 0.13)
    + 0.3 * sin(dot(world, vec2(-0.37, 0.19)) * 1.4 - uTime * 0.09);

  float steep = uChop * 0.45;
  float height = 0.0;
  float total = 0.0;
  for (int i = 0; i < 4; i++) {
    float angle = uDirection + TURN[i];
    vec2 heading = vec2(cos(angle), sin(angle));
    float k = 6.2831853 / LENGTH[i];
    float omega = sqrt(9.81 * k) * 0.35;
    float theta = k * dot(world, heading) - omega * uTime + SHIFT[i] + meander * (0.6 + 0.3 * float(i));
    height += HEIGHT[i] * (cos(theta) + steep * cos(2.0 * theta));
    total += HEIGHT[i] * (1.0 + steep);
  }
  float level = clamp(0.5 + 0.5 * height / (total * 0.85), 0.0, 1.0);
  float crest = smoothstep(0.6, 1.0, level);
  float glint = crest * crest * uGlint;

  float haze = mix(1.0, 1.0 - uFog, pow(1.0 - v, 1.4));
  float light = (pow(level, uContrast) + glint * 0.8) * haze;
  float glow = 1.0 - exp(-max(ink, 0.0) * uInk * 1.6);
  light = 1.0 - (1.0 - clamp(light, 0.0, 1.0)) * (1.0 - glow);

  float front = uIntro * 1.35;
  float reveal = 1.0 - smoothstep(front - 0.35, front, v);
  float sweep = exp(-pow((v - front + 0.22) / 0.07, 2.0)) * (1.0 - uIntro);
  light = (light + sweep * 0.8) * reveal;
  light = max(light, 0.045 * reveal);
  float span = mix(1.0 - uStretch, 1.0, level) + glow * 0.3;
  span = clamp(span, 0.08, 1.0) * mix(0.1, 1.0, reveal);
  float tint = clamp(max(glint * 1.4, glow * 0.9) + sweep, 0.0, 1.0);
  float lean = clamp(flow.x / 1400.0, -1.0, 1.0) * uLean * reveal;

  fragColor = vec4(clamp(light, 0.0, 1.0), span, tint, 0.5 + 0.5 * lean);
}
`;

const slatFragment = `#version 300 es
precision highp float;
uniform sampler2D tField;
uniform vec2 uSize;
uniform float uDpr;
uniform vec4 uGrid;
uniform vec2 uOrigin;
uniform vec2 uSlat;
uniform float uRound;
uniform float uTilt;
uniform vec3 uColor;
uniform vec3 uGlintColor;
uniform vec4 uBackground;
out vec4 fragColor;

float pill(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 local = p - uOrigin;
  vec2 cell = floor(local / uGrid.zw);
  vec4 background = vec4(uBackground.rgb * uBackground.a, uBackground.a);
  vec4 slat = vec4(0.0);
  int reach = uTilt > 0.0 ? 1 : 0;
  for (int dx = -1; dx <= 1; dx++) {
    if (abs(dx) > reach) continue;
    vec2 neighbour = cell + vec2(float(dx), 0.0);
    if (neighbour.x < 0.0 || neighbour.y < 0.0 || neighbour.x >= uGrid.x || neighbour.y >= uGrid.y) continue;
    vec4 field = texelFetch(tField, ivec2(int(neighbour.x), int(uGrid.y - 1.0 - neighbour.y)), 0);
    vec2 offset = local - neighbour * uGrid.zw - uSlat * 0.5;
    float angle = (field.a - 0.5) * 2.0 * uTilt;
    float c = cos(angle);
    float s = sin(angle);
    vec2 turned = vec2(c * offset.x + s * offset.y, c * offset.y - s * offset.x);
    vec2 halfSize = vec2(uSlat.x * 0.5, uSlat.y * 0.5 * field.g);
    float radius = uRound * min(halfSize.x, halfSize.y);
    float alpha = clamp(0.5 - pill(turned, halfSize, radius) * uDpr, 0.0, 1.0) * field.r;
    if (alpha > slat.a) slat = vec4(mix(uColor, uGlintColor, field.b) * alpha, alpha);
  }
  fragColor = slat + background * (1.0 - slat.a);
}
`;

/* ------------------------------------------------------------ 极简 WebGL2 渲染器 */
function compile(gl, type, src) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error("MicroSlats shader:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

class Pass {
  constructor(gl, quad, fragment, uniforms) {
    this.gl = gl;
    this.uniforms = uniforms;
    const vs = compile(gl, gl.VERTEX_SHADER, passVertex);
    const fs = compile(gl, gl.FRAGMENT_SHADER, fragment);
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("MicroSlats link:", gl.getProgramInfoLog(program));
    }
    this.program = program;
    this.aLoc = gl.getAttribLocation(program, "position");
    this.quad = quad;

    this.active = [];
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(program, i);
      if (!info) continue;
      const name = info.name.replace(/\[0\]$/, "");
      this.active.push({
        name,
        type: info.type,
        location: gl.getUniformLocation(program, info.name)
      });
    }
  }

  draw(target) {
    const gl = this.gl;
    const w = target ? target.width : gl.drawingBufferWidth;
    const h = target ? target.height : gl.drawingBufferHeight;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(this.program);

    let unit = 0;
    for (const u of this.active) {
      const value = this.uniforms[u.name];
      if (value === undefined || value === null) continue;
      if (u.type === gl.SAMPLER_2D) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, value);
        gl.uniform1i(u.location, unit);
        unit += 1;
      } else if (u.type === gl.FLOAT) {
        gl.uniform1f(u.location, value);
      } else if (u.type === gl.FLOAT_VEC2) {
        gl.uniform2fv(u.location, value);
      } else if (u.type === gl.FLOAT_VEC3) {
        gl.uniform3fv(u.location, value);
      } else if (u.type === gl.FLOAT_VEC4) {
        gl.uniform4fv(u.location, value);
      }
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.enableVertexAttribArray(this.aLoc);
    gl.vertexAttribPointer(this.aLoc, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/* ------------------------------------------------------------ 对外接口 */
export function initLeftBackground({
  preset = "tide",
  color = "#7fb4ff",
  glintColor = "#ffffff",
  backgroundColor = "#00000000",
  slatWidth = 9,
  slatHeight = 26,
  gap = 4,
  roundness = 0.75,
  introDuration = 1.6,
  overrides = {}
} = {}) {
  const canvas = document.createElement("canvas");
  canvas.className = "left-bg";
  canvas.setAttribute("aria-hidden", "true");
  document.body.insertBefore(canvas, document.body.firstChild);

  const gl = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    powerPreference: "low-power"
  });
  if (!gl) {
    canvas.remove();
    return null;
  }

  gl.clearColor(0, 0, 0, 0);
  gl.disable(gl.DEPTH_TEST);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW
  );

  const blank = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, blank);
  gl.texImage2D(
    gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE,
    new Uint8Array([0, 0, 0, 0])
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  const settings = {
    ...PRESETS[preset],
    ...overrides,
    color: hexToRgba(color, [0.5, 0.7, 1, 1]),
    glintColor: hexToRgba(glintColor, [1, 1, 1, 1]),
    backgroundColor: hexToRgba(backgroundColor, [0, 0, 0, 0]),
    introDuration
  };

  const fieldUniforms = {
    uSize: [1, 1],
    uGrid: [1, 1, 1, 1],
    uOrigin: [0, 0],
    uSlat: [1, 1],
    uTime: 0,
    uScale: 1,
    uDirection: 0,
    uChop: 0.5,
    uStretch: 0.3,
    uGlint: 1,
    uContrast: 1,
    uPerspective: 0.7,
    uFog: 0.5,
    uIntro: 0,
    tVelocity: blank,
    tInk: blank,
    uFluidTexel: [1, 1],
    uFluid: 0,
    uInk: 1,
    uLean: 0
  };
  const fieldPass = new Pass(gl, quad, fieldFragment, fieldUniforms);

  const slatUniforms = {
    tField: blank,
    uSize: [1, 1],
    uDpr: 1,
    uGrid: [1, 1, 1, 1],
    uOrigin: [0, 0],
    uSlat: [1, 1],
    uRound: 1,
    uTilt: 0,
    uColor: [1, 1, 1],
    uGlintColor: [1, 1, 1],
    uBackground: [0, 0, 0, 0]
  };
  const slatPass = new Pass(gl, quad, slatFragment, slatUniforms);

  let fieldTarget = null;
  const makeTarget = (w, h) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { width: w, height: h, tex, fbo };
  };

  let width = 1;
  let height = 1;
  let dpr = 1;
  let raf = 0;
  let last = performance.now();
  let time = 0;
  let introClock = 0;
  let alive = true;
  let paused = false;
  let needsResize = true;
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  const layout = () => {
    const slatW = clamp(slatWidth, 1, 64);
    const slatH = clamp(slatHeight, 2, 240);
    const gapSize = clamp(gap, 0, 64);
    const pitchX = slatW + gapSize;
    const pitchY = slatH + gapSize;
    const cols = Math.min(2048, Math.ceil((width + gapSize) / pitchX) + 1);
    const rows = Math.min(2048, Math.ceil((height + gapSize) / pitchY) + 1);
    const originX = (width - (cols * pitchX - gapSize)) / 2;
    const originY = (height - (rows * pitchY - gapSize)) / 2;
    if (!fieldTarget || fieldTarget.width !== cols || fieldTarget.height !== rows) {
      fieldTarget = makeTarget(cols, rows);
      slatUniforms.tField = fieldTarget.tex;
    }
    return { slatW, slatH, grid: [cols, rows, pitchX, pitchY], origin: [originX, originY] };
  };

  const applyResize = () => {
    width = Math.max(1, window.innerWidth);
    height = Math.max(1, window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.5e6 / (width * height)));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    layout();
  };

  const frame = (now) => {
    raf = 0;
    if (!alive) return;
    if (needsResize) {
      needsResize = false;
      applyResize();
    }
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;

    if (!paused && !reducedMotion) time += dt * settings.speed;
    introClock = reducedMotion ? 1 : introClock + dt / Math.max(0.2, settings.introDuration);
    const il = Math.min(introClock, 1);
    const introEase = il < 0.5 ? 4 * il * il * il : 1 - Math.pow(-2 * il + 2, 3) / 2;

    const grid = layout();

    fieldUniforms.uSize = [width, height];
    fieldUniforms.uGrid = grid.grid;
    fieldUniforms.uOrigin = grid.origin;
    fieldUniforms.uSlat = [grid.slatW, grid.slatH];
    fieldUniforms.uTime = time;
    fieldUniforms.uScale = clamp(settings.scale, 0.05, 10);
    fieldUniforms.uDirection = (settings.direction * Math.PI) / 180;
    fieldUniforms.uChop = clamp(settings.chop, 0, 1.5);
    fieldUniforms.uStretch = clamp(settings.stretch, 0, 0.95);
    fieldUniforms.uGlint = Math.max(0, settings.glint);
    fieldUniforms.uContrast = clamp(settings.contrast, 0.2, 4);
    fieldUniforms.uPerspective = clamp(settings.perspective, 0, 1);
    fieldUniforms.uFog = clamp(settings.fog, 0, 1);
    fieldUniforms.uIntro = introEase;
    fieldPass.draw(fieldTarget);

    slatUniforms.uSize = [width, height];
    slatUniforms.uDpr = dpr;
    slatUniforms.uGrid = grid.grid;
    slatUniforms.uOrigin = grid.origin;
    slatUniforms.uSlat = [grid.slatW, grid.slatH];
    slatUniforms.uRound = clamp(roundness, 0, 1);
    slatUniforms.uColor = settings.color.slice(0, 3);
    slatUniforms.uGlintColor = settings.glintColor.slice(0, 3);
    slatUniforms.uBackground = settings.backgroundColor;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clear(gl.COLOR_BUFFER_BIT);
    slatPass.draw(null);

    if (!document.hidden) raf = requestAnimationFrame(frame);
  };

  const onResize = () => {
    needsResize = true;
  };
  window.addEventListener("resize", onResize);

  const onVisibility = () => {
    if (!document.hidden && !raf && alive) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  document.addEventListener("visibilitychange", onVisibility);

  last = performance.now();
  raf = requestAnimationFrame(frame);

  return {
    canvas,
    setColor(next) {
      settings.color = hexToRgba(next, settings.color);
    },
    setPreset(next) {
      Object.assign(settings, PRESETS[next] || {});
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.remove();
    }
  };
}
