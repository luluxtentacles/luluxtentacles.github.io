// Device quality tiers for the outside world. Boot probes the GPU with a short
// fill-rate trial, folds in deviceMemory and screen size, then picks one of
// three tiers. `?quality=light|reduced|full` overrides; an explicit choice is
// remembered in localStorage and auto-detection is skipped next time.
// The trial is skipped under tests and whenever WebGL2 is unavailable.
export const QUALITY_LEVELS = ['light', 'reduced', 'full'];
const STORE_KEY = 'silent-vesper-quality';
const FLOPS_PER_FRAME = 1024 * 512 * 64 * 32 / 1e9;
let currentTier = 'full';
let cachedInfo = null;

export function qualityIndex(level) {
  const i = QUALITY_LEVELS.indexOf(level);
  return i < 0 ? 2 : i;
}

export function lowerQuality(a, b) {
  return QUALITY_LEVELS[Math.min(qualityIndex(a), qualityIndex(b))];
}

export function getQualityTier() { return currentTier; }

export function qualityCaps(level = currentTier, touch = false) {
  if (level === 'full') {
    return {
      level: 'full', antialias: true, shadows: true, shadowType: 'soft', bloom: !touch, rain: 1,
      pixelRatio: { world: touch ? 1.05 : 1.35, lens: touch ? 1.1 : 1.35, composerW: 1.2, composerL: 1.3 },
    };
  }
  if (level === 'reduced') {
    return {
      level: 'reduced', antialias: true, shadows: true, shadowType: 'basic', bloom: !touch, rain: 0.65,
      pixelRatio: { world: touch ? 1.0 : 1.15, lens: touch ? 1.0 : 1.25, composerW: 1.0, composerL: 1.05 },
    };
  }
  return {
    level: 'light', antialias: false, shadows: false, shadowType: 'basic', bloom: false, rain: 0.4,
    pixelRatio: { world: 1, lens: 1, composerW: 1, composerL: 1 },
  };
}

// Reference fill-rate trial: a 64-iteration feedback loop rendered through a
// small RGBA8 target, synchronously read back so the time is real GPU work.
function timeGraphics(gl) {
  const vs = `#version 300 es
    void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;
  const fs = `#version 300 es
    precision highp float; uniform vec4 a, b; out vec4 colour;
    void main() {
      vec4 p = gl_FragCoord.xyxy * .001;
      for (int i = 0; i < 64; i++) { p = p * a + b; p = p.yzwx * b + a; p = p * a + p.wxyz; p = p.zwxy * b + a; }
      colour = fract(p);
    }`;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const tex = gl.createTexture();
  const px = new Uint8Array(4);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 1024, 512);
  gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.uniform4f(gl.getUniformLocation(prog, 'a'), .51, .47, .43, .39);
  gl.uniform4f(gl.getUniformLocation(prog, 'b'), .31, .27, .23, .19);
  gl.viewport(0, 0, 1024, 512);
  const run = (n) => {
    const t0 = performance.now();
    for (let i = 0; i < n; i++) gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return performance.now() - t0;
  };
  run(1);
  const one = Math.max(1, run(1));
  const frames = Math.max(1, Math.min(12, Math.floor(18 / one)));
  return frames * FLOPS_PER_FRAME / (Math.max(1, run(frames)) / 1000);
}

export function benchmarkGpu() {
  if (typeof document === 'undefined' || typeof performance === 'undefined') return null;
  let canvas, gl;
  try {
    canvas = document.createElement('canvas');
    gl = canvas.getContext('webgl2', { powerPreference: 'high-performance', antialias: false, depth: false });
    if (!gl) return null;
    return Math.round(timeGraphics(gl));
  } catch (e) {
    return null;
  } finally {
    try { gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch (e) { /* ignore */ }
  }
}

// memory in GB, speed in estimated GFLOPS, recentChip null/false for older
// small devices. Same thresholds the reference game uses.
export function levelForDevice({ memory, recentChip, speed, smallScreen }) {
  const device = memory
    ? (memory <= 2 ? 'light' : memory <= 4 ? 'reduced' : 'full')
    : (recentChip === false ? (smallScreen ? 'light' : 'reduced') : 'full');
  const perf = !speed ? 'full' : speed < 140 ? 'light' : speed < 330 ? 'reduced' : 'full';
  return lowerQuality(device, perf);
}

function readStoredChoice() {
  try { return localStorage.getItem(STORE_KEY) || ''; } catch (e) { return ''; }
}

function readParamChoice() {
  try {
    const q = new URLSearchParams(typeof location !== 'undefined' ? location.search : '').get('quality');
    return QUALITY_LEVELS.includes(q) ? q : '';
  } catch (e) { return ''; }
}

export function detectQualityTier({ touch = false } = {}) {
  if (cachedInfo) return cachedInfo.level;
  const forced = readParamChoice();
  let level;
  let source = 'forced';
  let speed = null;
  let memory = null;
  let smallScreen = false;
  let recentChip = null;
  if (forced) {
    level = forced;
  } else {
    const stored = readStoredChoice();
    if (QUALITY_LEVELS.includes(stored)) {
      level = stored;
      source = 'stored';
    } else {
      source = 'auto';
      try { memory = navigator.deviceMemory || null; } catch (e) { memory = null; }
      try { smallScreen = Math.max(screen.width, screen.height) < 700; } catch (e) { smallScreen = false; }
      try {
        const ua = navigator.userAgent || '';
        if (/iPhone|iPad|Mac/.test(ua)) {
          const c = document.createElement('canvas');
          const g = c.getContext('webgl2');
          const astc = g?.getExtension('WEBGL_compressed_texture_astc');
          recentChip = !!astc?.getSupportedProfiles().includes('hdr');
        }
      } catch (e) { recentChip = null; }
      if (typeof globalThis !== 'undefined' && globalThis.__SV_TEST__) speed = null;
      else speed = benchmarkGpu();
      level = levelForDevice({ memory, recentChip, speed, smallScreen });
      // A touch device without a measured GPU still gets one step down.
      if (touch && !speed && level === 'full' && smallScreen) level = 'reduced';
    }
  }
  currentTier = level;
  cachedInfo = { level, source, speed, memory, smallScreen, recentChip };
  return level;
}

export function setQualityTier(level, { persist = false } = {}) {
  if (!QUALITY_LEVELS.includes(level)) return currentTier;
  currentTier = level;
  if (cachedInfo) cachedInfo.level = level;
  if (persist) { try { localStorage.setItem(STORE_KEY, level); } catch (e) { /* ignore */ } }
  return currentTier;
}

export function qualityInfo() { return cachedInfo; }
