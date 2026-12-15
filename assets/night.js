/* Layl Pro - "Golden night journey".
 * One Earth turns as you scroll through the day. The line between day and night
 * sweeps across it, a gold ring marks the five prayers (live times for where you
 * are), and in the last third of the night gold lights rise on the dark side. */
import * as THREE from 'three';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t, smooth = (t) => t * t * (3 - 2 * t);
const chapters = $$('.dayline .ch'), dayline = $('#dayline'), sky = $('.d3sky'), canvas = $('#scene');

function dayPos() {
  const mid = innerHeight * .5, first = chapters[0].getBoundingClientRect().top;
  if (mid < first) return -1 + clamp(1 - (first - mid) / innerHeight);
  for (let i = 0; i < chapters.length; i++) { const r = chapters[i].getBoundingClientRect(); if (mid < r.bottom) return i + clamp((mid - r.top) / r.height); }
  return 6 + clamp((mid - dayline.getBoundingClientRect().bottom) / innerHeight);
}
let lastCh = -2;
function pageState(d) {
  const r = dayline.getBoundingClientRect();
  sky.style.opacity = r.top < innerHeight * .2 && r.bottom > innerHeight * .6 ? 1 : 0;
  const ch = d < 0 ? -1 : Math.min(5, Math.floor(d));
  if (ch !== lastCh) { lastCh = ch; chapters.forEach((c, i) => c.classList.toggle('is-here', i === ch)); }
}

if (chapters.length && canvas) {
  let renderer = null;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: innerWidth >= 860, alpha: true, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }
  if (!renderer) { const l = () => { pageState(dayPos()); requestAnimationFrame(l); }; l(); }
  else build(renderer);
}

function build(renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 860 ? 1.25 : 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 100);
  cam.position.set(0, 0, 7.2);
  const tl = new THREE.TextureLoader();
  const tex = (n) => { const t = tl.load('assets/' + n); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

  /* stars */
  const N = 1800, sp = new Float32Array(N * 3), sz = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const u = Math.random() * 2 - 1, th = Math.random() * 6.283, r = 30 + Math.random() * 20, s = Math.sqrt(1 - u * u);
    sp[i * 3] = s * Math.cos(th) * r; sp[i * 3 + 1] = u * r; sp[i * 3 + 2] = -Math.abs(s * Math.sin(th) * r); sz[i] = Math.random();
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aS', new THREE.BufferAttribute(sz, 1));
  const starMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 } },
    vertexShader: 'attribute float aS;varying float vA;uniform float uT;void main(){vA=.35+.65*abs(sin(uT*.6+aS*40.));gl_PointSize=1.+aS*2.2;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vec3(1.,.95,.85),vA*(1.-d*2.));}' });
  scene.add(new THREE.Points(sg, starMat));

  /* the Earth */
  const world = new THREE.Group(); scene.add(world);
  const earthMat = new THREE.ShaderMaterial({
    uniforms: { day: { value: tex('earth2-day.jpg') }, night: { value: tex('earth2-night.png') }, spec: { value: tex('earth2-spec.jpg') }, sun: { value: new THREE.Vector3(1, 0, 0) }, glow: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'varying vec2 vU;varying vec3 vN;varying vec3 vV;void main(){vU=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: [
      'uniform sampler2D day,night,spec;uniform vec3 sun;uniform float glow,uT;varying vec2 vU;varying vec3 vN;varying vec3 vV;',
      'void main(){vec3 N=normalize(vN),L=normalize(sun),V=normalize(vV);float l=dot(N,L);',
      'float m=smoothstep(-.08,.14,l);',
      'vec3 d=texture2D(day,vU).rgb;d=pow(d,vec3(.92))*1.35;',
      'float w=texture2D(spec,vU).r;',
      'vec3 H=normalize(L+V);float sp=pow(max(dot(N,H),0.),60.)*w*.55;',
      'vec3 lit=d*(.08+1.05*pow(max(l,0.),.75))+vec3(1.,.95,.85)*sp*max(l,0.);',
      'vec3 n=texture2D(night,vU).rgb;vec3 city=pow(n,vec3(1.6))*vec3(1.,.78,.45)*(2.2+glow*1.5);',
      'vec3 dark=d*vec3(.05,.07,.12)+vec3(.006,.012,.03)+city;',
      'vec3 col=mix(dark,lit,m);',
      'float ln=exp(-pow(l/.018,2.)),gw=exp(-pow(l/.11,2.));float bead=pow(.5+.5*sin(vU.y*70.-uT*1.6),6.);vec3 gold=vec3(1.,.78,.38);col+=gold*(gw*.16+ln*(.55+1.1*bead));',
      'float f=pow(1.-max(dot(N,V),0.),2.5);float day=smoothstep(.0,.5,l);',
      'col+=vec3(.25,.45,.85)*.10*day;col=mix(col,vec3(.5,.72,1.),f*.6*day);',
      'gl_FragColor=vec4(col,1.);}'].join('\n') });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 96), earthMat);
  earth.rotation.z = .41; world.add(earth);
  const cloudMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    uniforms: { map: { value: tex('earth2-clouds.png') }, sun: earthMat.uniforms.sun },
    vertexShader: 'varying vec2 vU;varying vec3 vN;void main(){vU=uv;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D map;uniform vec3 sun;varying vec2 vU;varying vec3 vN;void main(){float c=texture2D(map,vU).a;float l=dot(normalize(vN),normalize(sun));float lit=smoothstep(-.1,.3,l);gl_FragColor=vec4(vec3(1.)*(.05+.95*lit),c*.55*lit);}' });
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(1.008, 72, 72), cloudMat); earth.add(clouds);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(1.035, 64, 64), new THREE.ShaderMaterial({
    transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { sun: earthMat.uniforms.sun },
    vertexShader: 'varying vec3 vN;varying vec3 vW;void main(){vN=normalize(normalMatrix*normal);vW=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 sun;varying vec3 vN;varying vec3 vW;void main(){float r=1.-abs(dot(vN,vec3(0,0,1.)));float i=pow(r,6.)*3.;float lit=smoothstep(-.05,.55,dot(vW,normalize(sun)));gl_FragColor=vec4(vec3(.35,.6,1.)*i*(.04+.96*lit),1.);}' }));
  world.add(atm);

  /* Tahajjud lights: gold points over places where people pray, shown only on the night side */
  const spots = [[21.4,39.8],[24.7,46.7],[25.3,51.5],[3.1,101.7],[-6.2,106.8],[30,31.2],[41,29],[33.6,73],[24.9,67],[23.8,90.4],[51.5,-.1],[48.9,2.3],[43.7,-79.4],[40.7,-74],[33.5,-7.6],[6.5,3.4],[9,38.7],[1.3,103.8],[35.7,51.4],[36.2,37.2],[31.9,35.9],[-1.3,36.8],[12,8.5],[28.6,77.2],[52.5,13.4]];
  const LN = 420, lp = new Float32Array(LN * 3), lr = new Float32Array(LN);
  for (let i = 0; i < LN; i++) {
    const s = spots[i % spots.length], la = (s[0] + (Math.random() - .5) * 9) * Math.PI / 180, lo = (s[1] + (Math.random() - .5) * 12) * Math.PI / 180, r = 1.006;
    // three.js sphere uv: longitude 0 sits at +x rotated; this matches SphereGeometry's mapping
    lp[i * 3] = -r * Math.cos(la) * Math.cos(lo + Math.PI) ; lp[i * 3 + 1] = r * Math.sin(la); lp[i * 3 + 2] = r * Math.cos(la) * Math.sin(lo + Math.PI);
    lr[i] = Math.random();
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('aR', new THREE.BufferAttribute(lr, 1));
  const lightMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uOn: { value: 0 }, sun: earthMat.uniforms.sun },
    vertexShader: 'attribute float aR;uniform float uT,uOn;uniform vec3 sun;varying float vA;void main(){vec3 n=normalize(mat3(modelMatrix)*position);float dark=smoothstep(.05,-.25,dot(n,normalize(sun)));float show=step(aR,uOn);vA=dark*show*(.55+.45*sin(uT*2.+aR*30.));vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=(5.+aR*6.)*(7./-mv.z);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;float g=exp(-d*d*18.);gl_FragColor=vec4(vec3(1.,.8,.45)*g,g*vA);}' });
  earth.add(new THREE.Points(lg, lightMat));

  /* gold prayer ring with live times */
  const T = window.LAYL_TIMES || {};
  const PR = [['Fajr', T.fajr || '05:52'], ['Dhuhr', T.dhuhr || '13:09'], ['Asr', T.asr || '16:23'], ['Maghrib', T.maghrib || '19:12'], ['Isha', T.isha || '20:22'], ['Tahajjud', 'last third']];
  const ring = new THREE.Group(); ring.visible = false;
  const RR = 1.6;
  ring.add(new THREE.Mesh(new THREE.TorusGeometry(RR, .004, 8, 256), new THREE.MeshBasicMaterial({ color: 0xd9b26a, transparent: true, opacity: .5 })));
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,240,200,1)'); r.addColorStop(.25, 'rgba(245,200,120,.8)'); r.addColorStop(1, 'rgba(217,178,106,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const label = (a, b) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const draw = () => { g.clearRect(0, 0, 512, 160); g.textAlign = 'center'; g.fillStyle = '#f6efe0'; g.font = '600 54px Outfit, sans-serif'; g.fillText(a, 256, 66);
      g.fillStyle = '#d9b26a'; g.font = '500 40px Inter, sans-serif'; g.fillText(b, 256, 124); t.needsUpdate = true; };
    draw(); if (document.fonts) document.fonts.ready.then(draw);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: .4 })); s.scale.set(.74, .23, 1); return s;
  };
  const marks = PR.map((p, i) => {
    const a = Math.PI * .5 - i * (Math.PI * 2 / 6), x = Math.cos(a) * RR, y = Math.sin(a) * RR;
    const dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    dot.position.set(x, y, 0); dot.scale.setScalar(.14); ring.add(dot);
    const l = label(p[0], p[1]); l.position.set(x * 1.24, y * 1.24, 0); ring.add(l);
    return { dot, l, a };
  });

  /* a soft sun far away */
  const sunS = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .9 }));
  sunS.scale.setScalar(2.4); scene.add(sunS);

  const narrow = () => innerWidth < 860;
  function resize() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let sd = dayPos(), wx = narrow() ? 0 : 1.35, wy = 0, ws = 1;
  const t0 = performance.now(), sunV = new THREE.Vector3();
  function frame(now) {
    const r0 = dayline.getBoundingClientRect();
    if (r0.bottom < -innerHeight || r0.top > innerHeight * 2) { sky.style.opacity = 0; requestAnimationFrame(frame); return; }
    const t = (now - t0) / 1000, d = dayPos(); sd += (d - sd) * (reduce ? 1 : .08); pageState(d);
    // the sun: rising at Fajr, high at Dhuhr, low at Asr, setting at Maghrib, behind the Earth for Isha and the night
    const K = [-1.25, -.15, .55, 1.45, 2.5, 3.1], k = Math.max(0, Math.min(4.999, sd)), ki = Math.floor(k);
    const sunA = lerp(K[ki], K[ki + 1], smooth(k - ki));
    sunV.set(Math.sin(sunA), .22, Math.cos(sunA)).normalize();
    earthMat.uniforms.sun.value.copy(sunV);
    sunS.position.copy(sunV).multiplyScalar(18); sunS.material.opacity = clamp(.9 - Math.max(0, sd - 3.0) * 1.3, 0, .9);
    earth.rotation.y = -1.2 + sd * .55 + t * .012; clouds.rotation.y = t * .004;
    const night = smooth(clamp(sd - 4.6));
    earth.rotation.y += night * 1.35;
    earthMat.uniforms.glow.value = night; earthMat.uniforms.uT.value = t; lightMat.uniforms.uT.value = t; lightMat.uniforms.uOn.value = night; starMat.uniforms.uT.value = t;
    // the Earth sits right of the text, then comes to the centre for the night
    const tx = narrow() ? 0 : lerp(1.4, .2, night), ty = narrow() ? lerp(-.3, -.4, night) : 0, ts = narrow() ? .78 : lerp(1, 1.3, night);
    wx = lerp(wx, tx, .08); wy = lerp(wy, ty, .08); ws = lerp(ws, ts, .08);
    world.position.set(wx, wy, 0); world.scale.setScalar(ws);
    // the ring turns so the current prayer sits at the top
    const ch = Math.floor(clamp(sd + .5, 0, 5.99));
    ring.rotation.z = lerp(ring.rotation.z, ch * (Math.PI * 2 / 6), .06);
    marks.forEach((m, i) => {
      const on = i === ch && sd > -.4;
      m.dot.scale.setScalar(lerp(m.dot.scale.x, on ? .34 : .13, .12));
      m.l.material.opacity = lerp(m.l.material.opacity, on ? 1 : .55, .1);
    });
    if (sky.style.opacity !== '0') renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
