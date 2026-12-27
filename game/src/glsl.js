// One fragment post-pass over the finished scene canvas: S-curve, split tone, god rays from the
// lantern, soft vignette, fine grain. The HUD is a separate canvas above this one. If WebGL is
// missing or the program will not link, the scene canvas is shown as drawn and the game is whole.
const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uLight;
uniform vec2 uRes;
uniform float uTime;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 uv = vUv;
  vec3 c = texture2D(uTex, uv).rgb;

  // S-curve: keep the lantern hot, push the stone down
  vec3 s = c * c * (3.0 - 2.0 * c);
  c = mix(c, s, 0.38);

  // split tone: warm highlights, cool shadows
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  vec3 warm = vec3(0.070, 0.030, -0.026);
  vec3 cool = vec3(-0.026, 0.004, 0.062);
  c += mix(cool, warm, smoothstep(0.18, 0.78, l));

  // god rays: march toward the lantern through the bright pixels
  vec2 dir = uLight - uv;
  vec2 stepv = dir * 0.030;
  vec2 p = uv;
  vec3 rays = vec3(0.0);
  float decay = 1.0;
  for (int i = 0; i < 18; i++) {
    p += stepv;
    vec3 t = texture2D(uTex, p).rgb;
    float b = max(0.0, dot(t, vec3(0.299, 0.587, 0.114)) - 0.52);
    rays += t * b * decay;
    decay *= 0.94;
  }
  c += rays * 0.06 * vec3(1.0, 0.74, 0.42);

  // soft vignette, about 20%
  vec2 q = uv - 0.5;
  float vig = 1.0 - 0.22 * pow(clamp(length(q) * 1.42, 0.0, 1.6), 2.1);
  c *= vig;

  // fine grain, at most 3%
  float g = hash(uv * uRes + fract(uTime) * 97.0) - 0.5;
  c += g * 0.028;

  gl_FragColor = vec4(c, 1.0);
}`;

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader');
  return sh;
}

/**
 * Returns { render(lightUv, time), ok }. When ok is false the caller shows the scene canvas
 * directly; the game never depends on this pass.
 */
function createPostPass(glCanvas, sceneCanvas) {
  let gl = null;
  try {
    gl = glCanvas.getContext('webgl', { preserveDrawingBuffer: true, antialias: false, alpha: false });
  } catch {
    gl = null;
  }
  if (!gl) return { ok: false, render() {} };
  let program;
  let tex;
  let uLight;
  let uRes;
  let uTime;
  try {
    program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'link');
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    uLight = gl.getUniformLocation(program, 'uLight');
    uRes = gl.getUniformLocation(program, 'uRes');
    uTime = gl.getUniformLocation(program, 'uTime');
  } catch {
    return { ok: false, render() {} };
  }

  return {
    ok: true,
    render(lightUv, time) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sceneCanvas);
      gl.uniform1i(gl.getUniformLocation(program, 'uTex'), 0);
      gl.uniform2f(uLight, lightUv.x, lightUv.y);
      gl.uniform2f(uRes, sceneCanvas.width, sceneCanvas.height);
      gl.uniform1f(uTime, time);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
