/* 首页大理石背景 + 流动的金色细线（参考 React Bits 的 Flux Lines）
   细线沿着一片缓慢翻涌的“磁流体”流动；鼠标像磁铁，靠近的地方线条会被点亮、卷曲 */
{
  const IMG = 'img/marble.jpg';
  const W = 1920, H = 1080;

  // ---------- 想调手感改这里 ----------
  const P = {
    glow: 2.4,        // 光晕强度：线条周围的辉光
    sharpness: 0.6,   // 锐利度：越大线条边缘越硬
    rimWidth: 0.12,   // 光圈宽度：鼠标影响范围边缘那一圈亮环的粗细
    shimmer: 0.6,     // 闪烁：线条上流动的明暗变化
    lineWidth: 1.2,   // 线宽（像素）
    density: 14,      // 线条数量，越大越密
    radius: 0.1,      // 鼠标影响范围（相对屏幕高度）
    curl: 1.5,        // 鼠标附近线条卷曲的程度
    base: 0.12,       // 远离鼠标时线条的可见度（0 = 完全隐藏）
    speed: 1,         // 流动速度
    color: [0.71, 0.56, 0.33] // 线条颜色（RGB 0~1），现在是哑金色
  };

  const menu = document.getElementById('s-menu');
  const canvas = document.createElement('canvas');
  canvas.id = 'marble';
  canvas.width = W;
  canvas.height = H;
  menu.prepend(canvas);

  const gl = canvas.getContext('webgl2');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (!gl) { canvas.remove(); } // 不支持时只显示 CSS 里的静态大理石
  else start();

  function start() {
    const vs = `#version 300 es
      in vec2 aPos; out vec2 vUv;
      void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;
    const fs = `#version 300 es
      precision highp float;
      uniform sampler2D uTex;
      uniform vec2 uRes, uMouse;
      uniform float uTime, uActive;
      uniform float uGlow, uSharp, uRim, uShimmer, uLineW, uDensity, uRadius, uCurl, uBase;
      uniform vec3 uColor;
      in vec2 vUv; out vec4 o;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
        return v;
      }

      void main() {
        vec2 p = vUv * uRes / uRes.y;          // 以屏幕高度为 1 的坐标
        vec2 m = uMouse / uRes.y;
        vec2 d = p - m;
        float r = length(d);
        float infl = exp(-(r * r) / (uRadius * uRadius)) * uActive;   // 鼠标影响

        float ang = infl * uCurl;                                      // 鼠标附近的坐标被旋转 → 线条卷曲
        p = m + mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * d;

        float t = uTime * 0.05;                                        // 翻涌的流场
        vec2 q = vec2(fbm(p * 1.5 + vec2(0.0, t)), fbm(p * 1.5 + vec2(5.2, -t)));
        float k = fbm(p * 1.2 + 1.8 * q + t) * uDensity;

        float g = fwidth(k);                                           // 把线宽换算成像素
        float dist = abs(fract(k) - 0.5);
        float core = pow(1.0 - smoothstep(0.0, uLineW * g, dist), uSharp);
        float halo = exp(-dist / (g * 4.0)) * uGlow * 0.12;
        float sh = 1.0 + uShimmer * 0.6 * sin(uTime * 1.5 + k * 3.0);

        float ring = exp(-pow((r - uRadius) / max(uRim * 0.5, 0.001), 2.0)) * uActive * 0.6;
        float mask = clamp(uBase + infl + ring, 0.0, 1.3);

        float a = clamp((core + halo) * mask * sh, 0.0, 1.0);
        vec3 base = texture(uTex, vUv).rgb;
        o = vec4(mix(base, uColor, a * 0.85), 1.0);
      }`;

    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return; }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const U = n => gl.getUniformLocation(prog, n);
    gl.uniform2f(U('uRes'), W, H);
    gl.uniform1f(U('uGlow'), P.glow);
    gl.uniform1f(U('uSharp'), P.sharpness);
    gl.uniform1f(U('uRim'), P.rimWidth);
    gl.uniform1f(U('uShimmer'), P.shimmer);
    gl.uniform1f(U('uLineW'), P.lineWidth);
    gl.uniform1f(U('uDensity'), P.density);
    gl.uniform1f(U('uRadius'), P.radius);
    gl.uniform1f(U('uCurl'), P.curl);
    gl.uniform1f(U('uBase'), P.base);
    gl.uniform3fv(U('uColor'), P.color);
    const uTime = U('uTime'), uMouse = U('uMouse'), uActive = U('uActive');
    gl.viewport(0, 0, W, H);

    let ready = false;
    const img = new Image();
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      ready = true;
    };
    img.src = IMG;

    // 鼠标位置平滑跟随，离开首页时影响慢慢消失
    const target = { x: W / 2, y: H / 2 }, cur = { x: W / 2, y: H / 2 };
    let inside = false, active = 0;
    menu.addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect();
      target.x = (e.clientX - r.left) / r.width * W;
      target.y = H - (e.clientY - r.top) / r.height * H; // WebGL 的 y 轴向上
      inside = true;
    });
    menu.addEventListener('pointerleave', () => { inside = false; });

    const t0 = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      if (!ready || !menu.classList.contains('on')) return;
      const still = reduce.matches;
      cur.x += (target.x - cur.x) * 0.12;
      cur.y += (target.y - cur.y) * 0.12;
      active += ((inside && !still ? 1 : 0) - active) * 0.06;
      gl.uniform1f(uTime, still ? 0 : (now - t0) / 1000 * P.speed);
      gl.uniform2f(uMouse, cur.x, cur.y);
      gl.uniform1f(uActive, active);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    requestAnimationFrame(frame);
  }
}
