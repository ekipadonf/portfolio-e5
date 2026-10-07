// Fond animé : dégradé maillé qui ondule lentement (WebGL).
// Si WebGL n'est pas disponible, le dégradé CSS du <body> reste affiché.
(function () {
  const canvas = document.createElement("canvas");
  canvas.className = "fond";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);

  const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
  if (!gl) { canvas.remove(); return; }

  const vert = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";
  const frag = `
    precision mediump float;
    uniform vec2 r;
    uniform float t;
    uniform vec3 c0, c1, c2, c3, c4;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

    float weight(vec2 uv, vec2 p) {
      float d = distance(uv, p);
      return 1.0 / (d * d * d + 0.004);
    }

    void main() {
      float a = r.x / r.y;
      vec2 uv = gl_FragCoord.xy / r;
      uv.x *= a;

      // Ondulation du « tissu »
      uv += 0.06 * vec2(sin(uv.y * 3.1 + t * 0.35), cos(uv.x * 2.7 - t * 0.28));
      uv += 0.03 * vec2(sin(uv.y * 7.0 - t * 0.2), cos(uv.x * 6.0 + t * 0.25));

      vec2 p0 = vec2((0.15 + 0.12 * sin(t * 0.13)) * a, 0.85 + 0.10 * cos(t * 0.11));
      vec2 p1 = vec2((0.85 + 0.10 * cos(t * 0.09)) * a, 0.75 + 0.12 * sin(t * 0.15));
      vec2 p2 = vec2((0.55 + 0.20 * sin(t * 0.07)) * a, 0.40 + 0.15 * cos(t * 0.12));
      vec2 p3 = vec2((0.10 + 0.10 * cos(t * 0.10)) * a, 0.15 + 0.10 * sin(t * 0.08));
      vec2 p4 = vec2((0.90 + 0.08 * sin(t * 0.14)) * a, 0.10 + 0.12 * cos(t * 0.10));

      float w0 = weight(uv, p0), w1 = weight(uv, p1), w2 = weight(uv, p2), w3 = weight(uv, p3), w4 = weight(uv, p4);
      vec3 col = (c0 * w0 + c1 * w1 + c2 * w2 + c3 * w3 + c4 * w4) / (w0 + w1 + w2 + w3 + w4);

      // Léger grain pour éviter les bandes de couleur
      col += (hash(gl_FragCoord.xy + t) - 0.5) / 160.0;
      gl_FragColor = vec4(col, 1.0);
    }`;

  function shader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, vert));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return; }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const colors = ["#b9e6c9", "#94d6bf", "#a8b6f7", "#f9c6ad", "#d6c4f5"];
  colors.forEach((c, i) => gl.uniform3fv(gl.getUniformLocation(prog, "c" + i), hex(c)));

  const uRes = gl.getUniformLocation(prog, "r");
  const uTime = gl.getUniformLocation(prog, "t");

  // Rendu en basse résolution : le dégradé est flou par nature, c'est invisible et bien plus léger.
  const scale = 0.35;
  function resize() {
    canvas.width = Math.max(1, Math.round(innerWidth * scale));
    canvas.height = Math.max(1, Math.round(innerHeight * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
  }
  resize();
  addEventListener("resize", resize);

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const start = performance.now();
  function draw(now) {
    gl.uniform1f(uTime, 20 + (now - start) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!still) requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();
