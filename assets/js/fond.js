// Fond animé « aurore » : des voiles de lumière qui ondulent lentement (WebGL).
// Il suit le thème clair ou sombre du site. Sans WebGL, le dégradé CSS du <body> reste affiché.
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
    uniform float dark;
    uniform vec3 baseA, baseB, tint0, tint1, tint2;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
    }
    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
      return v;
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / r;
      vec2 q = uv; q.x *= r.x / r.y;
      vec3 col = mix(baseA, baseB, uv.y);

      // Trois voiles de lumière, chacun avec sa couleur, qui ondulent à leur rythme
      for (int i = 0; i < 3; i++) {
        float fi = float(i);
        float x = q.x * 1.3 + fi * 1.7;
        float wave = fbm(vec2(x * 1.2 + t * 0.05, fi * 3.1 + t * 0.03));
        float center = 0.55 + 0.25 * sin(x * 1.4 + t * 0.12 + fi) + 0.2 * (wave - 0.5);
        float band = exp(-pow((uv.y - center) * 2.2, 2.0)) * smoothstep(0.1, 0.75, fbm(vec2(x * 2.2, t * 0.08 + fi)));
        float rays = 0.65 + 0.35 * fbm(vec2(q.x * 14.0 + fi * 5.0, t * 0.15));
        vec3 tint = fi < 0.5 ? tint0 : (fi < 1.5 ? tint1 : tint2);
        col = mix(col, tint, clamp(band * rays * mix(1.6, 0.85, dark), 0.0, 0.95));
      }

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

  // Couleurs des deux thèmes : fond (bas, haut) puis les trois voiles
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const themes = {
    light: { baseA: "#eef1ec", baseB: "#e6eaf7", tint0: "#88c5b0", tint1: "#9aa7e3", tint2: "#c5b4e1" },
    dark:  { baseA: "#0b1715", baseB: "#0e1526", tint0: "#1d6f5a", tint1: "#34449a", tint2: "#5b3f90" },
  };
  const names = ["baseA", "baseB", "tint0", "tint1", "tint2"];
  const uni = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(prog, n)]));
  const uDark = gl.getUniformLocation(prog, "dark");
  const uRes = gl.getUniformLocation(prog, "r");
  const uTime = gl.getUniformLocation(prog, "t");

  const isDark = () => document.documentElement.dataset.theme === "dark";
  let mixDark = isDark() ? 1 : 0;

  // Rendu en basse résolution : le dégradé est flou par nature, c'est invisible et bien plus léger.
  const scale = 0.4;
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
  let running = false;

  function draw(now) {
    // Passage en douceur d'un thème à l'autre
    const target = isDark() ? 1 : 0;
    mixDark += (target - mixDark) * (still ? 1 : 0.08);
    if (Math.abs(target - mixDark) < 0.001) mixDark = target;
    names.forEach((n) => {
      const a = hex(themes.light[n]), b = hex(themes.dark[n]);
      gl.uniform3fv(uni[n], a.map((v, i) => v + (b[i] - v) * mixDark));
    });
    gl.uniform1f(uDark, mixDark);
    gl.uniform1f(uTime, 20 + (now - start) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (!still || mixDark !== target) requestAnimationFrame(draw);
    else running = false;
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(draw); } }
  kick();
  // Animations réduites : une seule image, redessinée seulement quand le thème change
  document.addEventListener("themechange", kick);
})();
