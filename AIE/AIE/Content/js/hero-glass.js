/* SAIRH home hero: light through fluted glass. Three lights (one per track) drift behind glass ribs.
   In the Light theme the same lights tint a pale pane; the pointer's light stays coloured in both.
   Hover or focus a track and its light swells. The light area follows the mouse or finger and glides back to the right.
   Falls back to the still poster (CSS background) with a soft CSS spotlight that follows the pointer too. */
(function () {
  'use strict';
  var hero = document.getElementById('glHero');
  if (!hero) return;
  var cv = hero.querySelector('.gl-canvas');
  var root = document.documentElement;
  function isLight() { return root.getAttribute('data-theme') === 'light' ? 1 : 0; }
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rtl = document.documentElement.dir === 'rtl';
  var coarse = window.matchMedia('(pointer: coarse)').matches;
  var T0 = 14, SCALE = coarse ? 0.45 : 0.6, FPS = coarse ? 20 : 30; /* phones: the light drifts slowly, fewer redraws are enough */
  var target = [0, 0, 0], boost = [0, 0, 0], ptr = [0.78, 0.57], ptrT = [0.78, 0.57], fol = 0, folT = 0, leaveT = 0;
  var gl = null, prog = null, loc = {}, w = 0, h = 0, t = T0, last = 0, running = false, raf = 0, seen = true;

  var conn = navigator.connection || {};
  var weak = conn.saveData || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);

  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FS = 'precision mediump float;uniform vec2 uR;uniform float uT,uF;uniform vec3 uB;uniform vec2 uP;uniform float uK,uL;' +
    'float bl(vec2 p,vec2 c,vec2 r){vec2 d=(p-c)/r;return exp(-dot(d,d));}' +
    'void main(){vec2 uv=gl_FragCoord.xy/uR;uv.y=1.-uv.y;if(uF<0.)uv.x=1.-uv.x;float asp=uR.x/uR.y;' +
    'float N=clamp(uR.x/(uR.y>uR.x?22.:30.),12.,56.);' +
    'float x=uv.x*N,f=fract(x),id=floor(x),l=f-.5;' +
    'float sx=uv.x+l*(1./N)*2.1+sin(id*12.9898)*.004;' +
    'vec2 q=vec2(sx*asp,uv.y);float t=uT;vec2 o=vec2((uP.x-.78)*asp,uP.y-.57)*uK;' +
    'vec2 a=vec2(asp*(.80+.05*sin(t*.13))+o.x,.30+.12*sin(t*.09+1.)+o.y);' +
    'vec2 b=vec2(asp*(.64+.06*sin(t*.11+2.))+o.x,.74+.10*sin(t*.08)+o.y);' +
    'vec2 c=vec2(asp*(.90+.04*sin(t*.07+4.))+o.x,.66+.12*sin(t*.10+3.)+o.y);' +
    'vec2 r=vec2(.30,.78);' +
    'vec3 CA=vec3(.15,.40,.95),CB=vec3(.08,.76,.80),CC=vec3(.52,.38,1.);' +
    'vec3 col=CA*bl(q,a,r*(1.+.3*uB.x))*(.85+uB.x*.6)+CB*bl(q,b,r*(1.+.3*uB.y))*(.75+uB.y*.6)+CC*bl(q,c,r*(1.+.3*uB.z))*(.75+uB.z*.6);' +
    'float e=smoothstep(0.,.10,f)*smoothstep(1.,.90,f);' +
    'float hi=smoothstep(.0,.03,f)*(1.-smoothstep(.03,.14,f));' +
    'if(uL>.5){vec3 base=vec3(.933,.957,.990);' +
    'float wa=bl(q,a,r*(1.+.3*uB.x))*(.85+uB.x*.6),wb=bl(q,b,r*(1.+.3*uB.y))*(.75+uB.y*.6),wc=bl(q,c,r*(1.+.3*uB.z))*(.75+uB.z*.6);' +
    'vec3 lc=mix(base,vec3(.30,.55,.99),clamp(wa*.72,0.,.82));lc=mix(lc,vec3(.30,.85,.90),clamp(wb*.55,0.,.72));lc=mix(lc,vec3(.62,.50,1.),clamp(wc*.55,0.,.72));' +
    'lc*=.945+.055*e;lc+=hi*.10;' +
    'lc=mix(base,lc,mix(.14+.50*uK,1.,smoothstep(.10,.72,uv.x)));' +
    'gl_FragColor=vec4(lc,1.);return;}' +
    'col=col*(.50+.50*e)+hi*col*.55+hi*.015;' +
    'col*=mix(.16+.44*uK,1.,smoothstep(.10,.70,uv.x));' +
    'col*=mix(.55,1.,smoothstep(.0,.30,uv.y)*smoothstep(1.,.78,uv.y)+.35);' +
    'col=vec3(.016,.031,.086)+col*.98;col=col/(1.+col*.4);' +
    'gl_FragColor=vec4(col,1.);}';

  function sh(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  }

  function init() {
    try { gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); } catch (e) { gl = null; }
    if (!gl) return false;
    var v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
    if (!v || !f) return false;
    prog = gl.createProgram();
    gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var p = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    ['uR', 'uT', 'uF', 'uB', 'uP', 'uK', 'uL'].forEach(function (n) { loc[n] = gl.getUniformLocation(prog, n); });
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); stop(); hero.classList.remove('gl-live'); });
    return true;
  }

  function size() {
    var r = hero.getBoundingClientRect();
    var s = Math.min(window.devicePixelRatio || 1, 1) * SCALE;
    w = Math.max(2, Math.round(r.width * s)); h = Math.max(2, Math.round(r.height * s));
    cv.width = w; cv.height = h; gl.viewport(0, 0, w, h);
  }

  function draw() {
    gl.uniform2f(loc.uR, w, h); gl.uniform1f(loc.uT, t); gl.uniform1f(loc.uF, rtl ? -1 : 1);
    gl.uniform3f(loc.uB, boost[0], boost[1], boost[2]); gl.uniform2f(loc.uP, ptr[0], ptr[1]); gl.uniform1f(loc.uK, fol); gl.uniform1f(loc.uL, isLight());
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function settled() {
    return Math.abs(boost[0] - target[0]) + Math.abs(boost[1] - target[1]) + Math.abs(boost[2] - target[2]) < 0.004 &&
      Math.abs(fol - folT) < 0.004 && Math.abs(ptr[0] - ptrT[0]) + Math.abs(ptr[1] - ptrT[1]) < 0.003;
  }

  function frame(now) {
    raf = 0;
    if (!running) return;
    if (now - last >= 1000 / FPS) {
      var dt = Math.min(now - last, 100) / 1000; last = now;
      if (!reduce) t += dt * 0.55;
      ptr[0] += (ptrT[0] - ptr[0]) * Math.min(1, dt * 4); ptr[1] += (ptrT[1] - ptr[1]) * Math.min(1, dt * 4);
      fol += (folT - fol) * Math.min(1, dt * (folT > fol ? 3.5 : 1.7));
      for (var i = 0; i < 3; i++) boost[i] += (target[i] - boost[i]) * Math.min(1, dt * 5);
      draw();
      if (reduce && settled()) { running = false; spot(); return; }
    }
    raf = requestAnimationFrame(frame);
  }

  function start() { if (!gl || running || !seen || document.hidden) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

  function aim(i) { target = [i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0]; if (gl) start(); }
  function rest() { target = [0, 0, 0]; if (gl) start(); }

  var live = !weak && init();
  var tracks = hero.querySelectorAll('[data-light]');
  Array.prototype.forEach.call(tracks, function (a, i) {
    a.addEventListener('pointerenter', function () { aim(i); });
    a.addEventListener('pointerleave', rest);
    a.addEventListener('focus', function () { aim(i); });
    a.addEventListener('blur', rest);
  });

  if (live) {
    size(); t = T0; draw(); hero.classList.add('gl-live');
    if ('MutationObserver' in window) new MutationObserver(function () { draw(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    if ('ResizeObserver' in window) new ResizeObserver(function () { size(); draw(); }).observe(hero);
    new IntersectionObserver(function (en) { seen = en[en.length - 1].isIntersecting; seen ? start() : stop(); }).observe(hero);
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    /* on phones and tablets the light holds its picture while the page is scrolled, so the scrolling has the whole frame */
    if (window.matchMedia('(pointer: coarse)').matches) {
      var moving = 0;
      window.addEventListener('scroll', function () {
        if (!moving) stop();
        clearTimeout(moving); moving = setTimeout(function () { moving = 0; if (!reduce) start(); }, 180);
      }, { passive: true });
    }
    if (!reduce) start();
  }

  /* The light area follows the mouse or a finger over the hero, then glides back to the right (also with Reduced Motion: it answers the visitor). */
  var spotEl = null;
  if (!live) { spotEl = document.createElement('div'); spotEl.className = 'gl-spot'; spotEl.setAttribute('aria-hidden', 'true'); hero.insertBefore(spotEl, hero.firstChild); }
  function spot() { if (spotEl) { spotEl.style.setProperty('--lx', ((rtl ? 1 - ptrT[0] : ptrT[0]) * 100).toFixed(1) + '%'); spotEl.style.setProperty('--ly', (ptrT[1] * 100).toFixed(1) + '%'); spotEl.style.opacity = folT ? '1' : '0'; } }
  function follow(cx, cy) {
    var r = hero.getBoundingClientRect(); if (!r.width) return;
    clearTimeout(leaveT);
    var px = (cx - r.left) / r.width, py = (cy - r.top) / r.height;
    ptrT = [rtl ? 1 - px : px, py]; folT = 1;
    if (gl) start(); spot();
  }
  function release(delay) {
    clearTimeout(leaveT);
    leaveT = setTimeout(function () { ptrT = [0.78, 0.57]; folT = 0; if (gl) start(); spot(); }, delay);
  }
  hero.addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') follow(e.clientX, e.clientY); }, { passive: true });
  hero.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') release(1200); }, { passive: true });
  hero.addEventListener('touchstart', function (e) { var t = e.touches[0]; if (t) follow(t.clientX, t.clientY); }, { passive: true });
  hero.addEventListener('touchmove', function (e) { var t = e.touches[0]; if (t) follow(t.clientX, t.clientY); }, { passive: true });
  hero.addEventListener('touchend', function () { release(1500); }, { passive: true });
  hero.addEventListener('touchcancel', function () { release(1500); }, { passive: true });

  /* Get the app bar on phones: shows once the big button has scrolled away, hides at the download section. */
  var bar = document.querySelector('.gl-sticky'), btn = hero.querySelector('.gl-app'), dl = document.getElementById('qr-section'), ph = document.getElementById('pd');
  if (bar && btn && 'IntersectionObserver' in window) {
    var btnGone = false, atDl = false, atPh = false;
    var upd = function () { bar.classList.toggle('on', btnGone && !atDl && !atPh); };
    if (ph) new IntersectionObserver(function (en) { atPh = en[en.length - 1].isIntersecting; upd(); }, { threshold: 0.25 }).observe(ph);
    new IntersectionObserver(function (en) { var e0 = en[en.length - 1]; btnGone = !e0.isIntersecting && e0.boundingClientRect.top < 0; upd(); }).observe(btn);
    if (dl) new IntersectionObserver(function (en) { atDl = en[en.length - 1].isIntersecting; upd(); }).observe(dl);
    /* it steps away while the page is scrolled down (reading) and comes back on scroll up or when scrolling stops */
    var lastY = window.pageYOffset, idle = 0;
    window.addEventListener('scroll', function () {
      var y = window.pageYOffset;
      if (y > lastY + 8) bar.classList.add('down'); else if (y < lastY - 8) bar.classList.remove('down');
      lastY = y; clearTimeout(idle); idle = setTimeout(function () { bar.classList.remove('down'); }, 900);
    }, { passive: true });
  }
})();
