/* The crest, brought to life: a rising sun with its rays, a sea of wave lines,
   and prints from each year sailing towards the viewer. Plain WebGL2. */
(async function () {
  const root = document.querySelector('.hero'), cv = document.getElementById('sea');
  if (!root || !cv) return;
  const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) { root.classList.add('no-gl'); return; }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const data = JSON.parse(document.getElementById('prints').textContent);

  const COMMON = `#version 300 es
  precision highp float;
  uniform vec4 uCam;   // x, y, focal, aspect
  uniform vec2 uShift; // where the horizon point sits on screen
  uniform float uT, uTravel;
  float wave(float x, float z){
    return .060*sin(x*1.5+uT*.9+z*.55)+.042*sin(x*2.7-uT*1.2+z*1.1)+.03*sin(z*1.9+uT*.8);
  }
  vec4 proj(vec3 p){ // p.z is distance ahead
    return vec4((p.x-uCam.x)*uCam.z/uCam.w+uShift.x*p.z,(p.y-uCam.y)*uCam.z+uShift.y*p.z,0.,p.z);
  }`;
  const prog = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const o = gl.createShader(t); gl.shaderSource(o, COMMON + s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.linkProgram(p);
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  };

  const sky = prog(`
  out vec2 v; void main(){ v=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(v,0.,1.); }`, `
  in vec2 v; out vec4 o; uniform float uRise, uR;
  void main(){
    float y=v.y-uShift.y;
    vec3 c=mix(vec3(.13,.36,.80),vec3(.043,.086,.36),smoothstep(.12,1.25,y));
    c=mix(vec3(.98,.60,.29),c,smoothstep(-.02,.34,y));
    vec2 q=vec2((v.x-uShift.x)*uCam.w,y-mix(-uR*1.2,uR*.30,uRise));
    float r=length(q), a=atan(q.x,q.y), px=fwidth(r);
    c+=vec3(.95,.55,.18)*.50*exp(-r*2.1)*uRise;
    // rays: long and short, as drawn on the school crest
    float n=3.14159/14., k=floor(a/n+.5), d=abs(sin(a-k*n))*r;
    float lng=mod(k,2.)<.5?1.:.45;
    float grow=smoothstep(.25,1.,uRise);
    float pulse=1.+.05*sin(uT*.8+k*1.7);
    float r0=uR*1.16, r1=r0+uR*1.0*lng*grow*pulse, w=uR*.024*(.7+.3*lng);
    float ray=(1.-smoothstep(w-px,w+px,d))*smoothstep(r0-px,r0+px,r)*(1.-smoothstep(r1-px,r1+px,r))*step(abs(a),1.65);
    c=mix(c,vec3(.25,.80,1.),ray*.92);
    float disc=1.-smoothstep(uR-px,uR+px,r);
    c=mix(c,mix(vec3(1.,.70,.26),vec3(1.,.93,.62),clamp(q.y/uR*.6+.5,0.,1.)),disc);
    float ring=1.-smoothstep(uR*.018,uR*.018+px,abs(r-uR*1.09));
    c=mix(c,vec3(.25,.80,1.),ring*.9*grow);
    o=vec4(c,1.);
  }`);

  const sea = prog(`
  layout(location=0) in vec2 g; out vec3 w; out float nx;
  void main(){
    float d=.42*pow(150.,g.y);
    float x=(g.x*1.12-uShift.x)*d*uCam.w/uCam.z+uCam.x;
    w=vec3(x,wave(x,d+uTravel),d); nx=g.x*1.12;
    gl_Position=proj(w);
  }`, `
  in vec3 w; in float nx; out vec4 o; uniform float uRise;
  void main(){
    float d=w.z, far=smoothstep(2.,38.,d);
    vec3 c=mix(vec3(.045,.085,.34),vec3(.13,.24,.60),far);
    float s=(d+uTravel)*2.1+.34*sin(w.x*2.2+uT*.9)+.16*sin(w.x*4.1-uT*.7);
    float aa=fwidth(s);
    float l=1.-smoothstep(.17-aa,.17+aa,abs(fract(s)-.5));
    l=mix(l,.30,smoothstep(.35,1.1,aa));
    vec3 or=mix(vec3(.96,.45,.06),vec3(1.,.66,.30),far);
    c=mix(c,or,l*mix(.80,.95,far));
    float gx=(nx-uShift.x)*uCam.w;
    float path=exp(-gx*gx*mix(7.,26.,far))*uRise;
    float gli=.5+.5*sin(d*7.+w.x*5.+uT*2.);
    c+=vec3(1.,.78,.40)*path*(.10+.30*gli*l);
    c=mix(c,vec3(1.,.66,.34),smoothstep(26.,62.,d)*.75);
    o=vec4(c,1.);
  }`);

  const pr = prog(`
  layout(location=0) in vec2 g; out vec2 uv; out float up;
  uniform vec3 uP; uniform vec3 uRot; uniform vec2 uSize; uniform float uMir;
  void main(){
    vec2 q=(g-.5)*uSize; uv=vec2(g.x,1.-g.y);
    float bend=.07*sin(g.x*3.4+uT*1.1+uP.x*4.)+.03*sin(g.y*3.+uT*.9);
    float c=cos(uRot.y), s=sin(uRot.y), cz=cos(uRot.z), sz=sin(uRot.z);
    vec2 r=mat2(cz,sz,-sz,cz)*q;
    vec3 p=vec3(r.x*c+bend*s,r.y,r.x*s-bend*c)+uP;
    up=p.y;
    if(uMir>.5) p.y=.22-p.y;
    gl_Position=proj(p);
  }`, `
  in vec2 uv; in float up; out vec4 o; uniform sampler2D uTex; uniform float uA, uMir;
  void main(){
    vec2 t=uv; if(uMir>.5) t.x+=.018*sin(uv.y*46.+uT*3.);
    vec4 c=texture(uTex,t);
    float a=uA; if(uMir>.5) a*=.42*smoothstep(1.5,.1,up);
    o=vec4(c.rgb*a,a);
  }`);

  const mesh = (nx, ny, sx) => {
    const v = [], ix = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(sx ? i / nx * 2 - 1 : i / nx, j / ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(ix), gl.STATIC_DRAW);
    return { vao, n: ix.length };
  };
  const seaM = mesh(150, 190, true), prM = mesh(16, 6, false), none = gl.createVertexArray();

  try { await Promise.race([document.fonts.load('60px "Rozha One"'), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
  const prints = data.map((d, i) => ({ ...d, i, a: 0, tex: null, box: null }));
  prints.forEach(p => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = 768; c.height = 660;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 768, 660);
      const W = 716, H = 516, k = Math.max(W / im.width, H / im.height), w = W / k, h = H / k;
      x.drawImage(im, (im.width - w) / 2, (im.height - h) * (p.fy ?? .5), w, h, 26, 26, W, H);
      x.fillStyle = '#12206B'; x.textBaseline = 'middle';
      x.font = '78px "Rozha One",serif'; x.fillText(p.year, 28, 604);
      const o = x.measureText(p.year).width;
      x.font = '500 34px Mukta,sans-serif'; x.fillText(p.label, 28 + o + 24, 608, 768 - o - 80);
      p.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, p.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      if (still) frame(0);
    };
    im.src = p.src;
  });

  let asp = 1, narrow = false, dpr = 1;
  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 1.75);
    cv.width = Math.max(2, cv.clientWidth * dpr); cv.height = Math.max(2, cv.clientHeight * dpr);
    asp = cv.width / cv.height; narrow = asp < 1.05; if (still) frame(0);
  };
  const SP = 2.5, LEN = SP * prints.length;
  let travel = 0, t = 0, last = 0, mx = 0, my = 0, tx = 0, ty = 0, rise = still ? 1 : 0, vis = true, boost = 0, hover = null, sy = scrollY;
  const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const waveJS = (x, z) => .060 * Math.sin(x * 1.5 + t * .9 + z * .55) + .042 * Math.sin(x * 2.7 - t * 1.2 + z * 1.1) + .03 * Math.sin(z * 1.9 + t * .8);

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    t += dt; rise = Math.min(1, rise + dt / 2.6); const e = 1 - Math.pow(1 - rise, 3);
    boost *= .93; travel += dt * (.42 * (hover ? .25 : 1) + boost) + (rise < 1 ? dt * (1 - e) * 5 : 0);
    mx += (tx - mx) * .045; my += (ty - my) * .045;
    const sc = Math.min(1, scrollY / (cv.clientHeight || 1));
    const F = narrow ? 1.75 : 1.9, camX = mx * .22, camY = .98 + sc * .9 - my * .10;
    const sx = (narrow ? 0 : .34) - mx * .03, hy = (narrow ? -.42 : -.26) - sc * .1;
    gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.BLEND);
    const use = o => { gl.useProgram(o.p); gl.uniform4f(o.u.uCam, camX, camY, F, asp); gl.uniform2f(o.u.uShift, sx, hy); gl.uniform1f(o.u.uT, t); gl.uniform1f(o.u.uTravel, travel % 6283.185); if (o.u.uRise) gl.uniform1f(o.u.uRise, e); };
    use(sky); gl.uniform1f(sky.u.uR, narrow ? .20 : .34); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3);
    use(sea); gl.bindVertexArray(seaM.vao); gl.drawElements(gl.TRIANGLES, seaM.n, gl.UNSIGNED_INT, 0);

    const list = prints.map(p => {
      const d = (((p.i * SP + 2.6 - travel) % LEN) + LEN) % LEN + 1.15, side = p.i % 2 ? -1 : 1;
      const x = narrow ? side * .42 : (side > 0 ? 1.16 : -.34) + .12 * Math.sin(p.i * 2.1);
      const y = (narrow ? .74 : .86) + .16 * Math.sin(p.i * 1.7) + waveJS(x, d + travel) * 1.3;
      const al = (side < 0 && !narrow ? smooth(3.1, 4.3, d) : smooth(1.7, 2.5, d)) * (1 - smooth(LEN - 9, LEN - 3, d)) * smooth(.15, .7, e);
      return { p, d, x, y, al, side };
    }).filter(o => o.p.tex && o.al > .004).sort((a, b) => b.d - a.d);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    use(pr); gl.bindVertexArray(prM.vao);
    const W = narrow ? 1.02 : 1.42, H = W * 660 / 768;
    for (const o of list) {
      gl.bindTexture(gl.TEXTURE_2D, o.p.tex);
      gl.uniform2f(pr.u.uSize, W, H); gl.uniform3f(pr.u.uP, o.x, o.y, o.d);
      gl.uniform3f(pr.u.uRot, 0, -o.side * .30 + .10 * Math.sin(t * .5 + o.p.i) + mx * .12, .045 * Math.sin(t * .7 + o.p.i * 2));
      gl.uniform1f(pr.u.uA, o.al);
      for (const m of [1, 0]) { gl.uniform1f(pr.u.uMir, m); gl.drawElements(gl.TRIANGLES, prM.n, gl.UNSIGNED_INT, 0); }
      const cx = (o.x - camX) * F / asp / o.d + sx, cy = (o.y - camY) * F / o.d + hy;
      o.box = [cx - W * .47 * F / asp / o.d, cx + W * .47 * F / asp / o.d, cy - H / 2 * F / o.d, cy + H / 2 * F / o.d];
    }
    frame.list = list; if (!frame.ok) { frame.ok = 1; cv.classList.add('ok'); }
  }
  const hit = ev => {
    const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * 2 - 1, y = 1 - (ev.clientY - r.top) / r.height * 2;
    return (frame.list || []).slice().reverse().find(o => o.al > .5 && o.d < 14 && x > o.box[0] && x < o.box[1] && y > o.box[2] && y < o.box[3]);
  };
  root.addEventListener('pointermove', ev => {
    if (ev.pointerType === 'touch') return;
    tx = ev.clientX / innerWidth * 2 - 1; ty = ev.clientY / innerHeight * 2 - 1;
    hover = ev.target === cv ? hit(ev) : null; cv.style.cursor = hover ? 'pointer' : '';
  });
  root.addEventListener('pointerleave', () => { tx = ty = 0; hover = null; });
  cv.addEventListener('click', ev => { const o = hit(ev); if (o) location.href = o.p.href; });
  addEventListener('scroll', () => { boost = Math.min(3, boost + Math.abs(scrollY - sy) * .006); sy = scrollY; }, { passive: true });
  new ResizeObserver(size).observe(cv); size();
  if (still) { travel = 0; requestAnimationFrame(frame); return; }
  let run = 0; const loop = n => { run = 0; if (!vis || document.hidden) return; frame(n); run = requestAnimationFrame(loop); };
  const go = () => { if (!run) { last = performance.now(); run = requestAnimationFrame(loop); } };
  new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis) go(); }).observe(cv);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) go(); }); go();
})();
