import * as THREE from 'three';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const NOLOCK = params.has('nolock');
const ARENA = 48;
const EYE = 1.7;

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rnd = mulberry(7731);
const R = (a, b) => a + Math.random() * (b - a);

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x131a26, 0.017);
const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.05, 400);
camera.rotation.order = 'YXZ';
scene.add(camera);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// ---------- textures ----------
function canvasTex(size, draw, rep) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function speckle(ctx, s, n, light, dark) {
  for (let i = 0; i < n; i++) {
    const v = Math.random();
    ctx.fillStyle = v < .5 ? `rgba(${dark},${Math.random() * .25})` : `rgba(${light},${Math.random() * .2})`;
    const r = Math.random() * 2 + .5; ctx.fillRect(Math.random() * s, Math.random() * s, r, r);
  }
}
const concreteTex = (rep) => canvasTex(512, (ctx, s) => {
  ctx.fillStyle = '#5d636b'; ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(${Math.random() < .5 ? '20,24,30' : '140,146,152'},${Math.random() * .12})`; ctx.beginPath(); ctx.arc(Math.random() * s, Math.random() * s, 20 + Math.random() * 70, 0, 7); ctx.fill(); }
  speckle(ctx, s, 9000, '200,205,210', '10,12,16');
  ctx.strokeStyle = 'rgba(15,18,22,.35)'; ctx.lineWidth = 1;
  for (let i = 0; i < 7; i++) { ctx.beginPath(); let x = Math.random() * s, y = Math.random() * s; ctx.moveTo(x, y); for (let j = 0; j < 8; j++) { x += R(-30, 30); y += R(-30, 30); ctx.lineTo(x, y); } ctx.stroke(); }
  ctx.strokeStyle = 'rgba(10,12,16,.5)'; ctx.lineWidth = 2; ctx.strokeRect(0, 0, s, s); ctx.beginPath(); ctx.moveTo(s / 2, 0); ctx.lineTo(s / 2, s); ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2); ctx.stroke();
}, rep);
const containerTex = (col) => canvasTex(256, (ctx, s) => {
  ctx.fillStyle = col; ctx.fillRect(0, 0, s, s);
  for (let x = 0; x < s; x += 16) { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(x, 0, 5, s); ctx.fillStyle = 'rgba(255,255,255,.09)'; ctx.fillRect(x + 6, 0, 2, s); }
  speckle(ctx, s, 3000, '255,255,255', '0,0,0');
  for (let i = 0; i < 14; i++) { ctx.fillStyle = `rgba(110,55,20,${Math.random() * .35})`; ctx.fillRect(Math.random() * s, Math.random() * s, Math.random() * 30, Math.random() * 6); }
}, [1, 1]);
const crateTex = canvasTex(256, (ctx, s) => {
  ctx.fillStyle = '#7a5a34'; ctx.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 32) { ctx.fillStyle = `rgba(0,0,0,${.1 + Math.random() * .15})`; ctx.fillRect(0, y, s, 3); }
  speckle(ctx, s, 4000, '255,220,160', '20,10,0');
  ctx.strokeStyle = '#4a3320'; ctx.lineWidth = 14; ctx.strokeRect(7, 7, s - 14, s - 14);
  ctx.beginPath(); ctx.moveTo(10, 10); ctx.lineTo(s - 10, s - 10); ctx.moveTo(s - 10, 10); ctx.lineTo(10, s - 10); ctx.stroke();
}, [1, 1]);

// ---------- sky ----------
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: {},
  vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 p;void main(){float h=clamp(p.y,0.,1.);vec3 hor=vec3(.16,.2,.29);vec3 top=vec3(.015,.025,.06);vec3 c=mix(hor,top,pow(h,.55));c+=vec3(.25,.12,.08)*pow(1.-h,8.)*.5;gl_FragColor=vec4(c,1.);}'
}));
scene.add(sky);
{
  const g = new THREE.BufferGeometry(); const pts = [];
  for (let i = 0; i < 700; i++) { const a = Math.random() * 6.283, e = Math.acos(Math.random() * .95); pts.push(Math.sin(e) * Math.cos(a) * 280, Math.cos(e) * 280 + 5, Math.sin(e) * Math.sin(a) * 280); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, sizeAttenuation: false, fog: false })));
  const moon = new THREE.Mesh(new THREE.CircleGeometry(12, 32), new THREE.MeshBasicMaterial({ color: 0xdde6ff, fog: false }));
  moon.position.set(-120, 150, 120); moon.lookAt(0, 0, 0); scene.add(moon);
}

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0x7088b8, 0x241d17, 0.65));
const moonLight = new THREE.DirectionalLight(0xb4c4f0, 1.5);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
Object.assign(moonLight.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 160 });
moonLight.shadow.bias = -0.0004; moonLight.shadow.normalBias = 0.04;
scene.add(moonLight, moonLight.target);

// ---------- world ----------
const colliders = [];   // {x,z,hx,hz,h}
const worldMeshes = []; // for ray tests (static)
const lamps = [];

const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ map: concreteTex([150, 150]), roughness: .95, color: 0x9aa0a8 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground); worldMeshes.push(ground);

function addBox(x, z, w, d, h, mat, y0 = 0, collide = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y0 + h / 2, z); m.castShadow = m.receiveShadow = true;
  scene.add(m); worldMeshes.push(m);
  if (collide) colliders.push({ x, z, hx: w / 2, hz: d / 2, h: y0 + h });
  return m;
}
// perimeter walls
const wallMat = new THREE.MeshStandardMaterial({ map: concreteTex([14, 2]), roughness: .9, color: 0xb0b6be });
const WT = 3, WH = 7;
addBox(0, -ARENA - WT / 2, ARENA * 2 + WT * 2, WT, WH, wallMat);
addBox(0, ARENA + WT / 2, ARENA * 2 + WT * 2, WT, WH, wallMat);
addBox(-ARENA - WT / 2, 0, WT, ARENA * 2, WH, wallMat);
addBox(ARENA + WT / 2, 0, WT, ARENA * 2, WH, wallMat);
// wall top trim lights (red hazard strip)
{ const strip = new THREE.MeshBasicMaterial({ color: 0xff3322 });
  for (const [x, z, w, d] of [[0, -ARENA + .05, ARENA * 2, .12], [0, ARENA - .05, ARENA * 2, .12], [-ARENA + .05, 0, .12, ARENA * 2], [ARENA - .05, 0, .12, ARENA * 2]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, .14, d), strip); m.position.set(x, 4.2, z); scene.add(m); } }

const placed = [{ x: 0, z: 0, r: 9 }];
function free(x, z, r) { return placed.every(p => Math.hypot(p.x - x, p.z - z) > p.r + r) && Math.abs(x) < ARENA - 4 && Math.abs(z) < ARENA - 4; }
const contCols = ['#8a2b25', '#2d5a7a', '#c88a1c', '#3b6b3a', '#6a6f76'];
const contMats = contCols.map(c => new THREE.MeshStandardMaterial({ map: containerTex(c), roughness: .55, metalness: .45 }));
const crateMat = new THREE.MeshStandardMaterial({ map: crateTex, roughness: .85 });
const barrierMat = new THREE.MeshStandardMaterial({ map: concreteTex([2, 1]), roughness: .9, color: 0xc0c4c8 });
let tries = 0, count = 0;
while (count < 40 && tries++ < 800) {
  const x = (rnd() * 2 - 1) * (ARENA - 5), z = (rnd() * 2 - 1) * (ARENA - 5);
  const t = rnd();
  if (t < .3) { const hz = rnd() < .5; const w = hz ? 6 : 2.4, d = hz ? 2.4 : 6; if (!free(x, z, 3.4)) continue;
    addBox(x, z, w, d, 2.6, contMats[Math.floor(rnd() * contMats.length)]); placed.push({ x, z, r: 3.4 });
    if (rnd() < .25 && false) {} }
  else if (t < .6) { const s = rnd() < .35 ? 1.1 : 1.7 + rnd() * .6; if (!free(x, z, 1.5)) continue;
    addBox(x, z, s, s, s, crateMat); placed.push({ x, z, r: 1.5 });
    if (s < 1.2 && rnd() < .5) addBox(x + .1, z, .8, .8, .8, crateMat, s); }
  else if (t < .85) { const hz = rnd() < .5; const w = hz ? 4.2 : .9, d = hz ? .9 : 4.2; if (!free(x, z, 2.4)) continue;
    addBox(x, z, w, d, 1.15, barrierMat); placed.push({ x, z, r: 2.4 }); }
  else { if (!free(x, z, 1.4)) continue;
    addBox(x, z, 1.5, 6, 1.5, barrierMat); placed.push({ x, z, r: 1.6 }); }
  count++;
}
// lamp poles
const poleMat = new THREE.MeshStandardMaterial({ color: 0x20252b, roughness: .6, metalness: .7 });
const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe2a8 });
const lampSpots = [[-ARENA + 3, -ARENA + 3], [ARENA - 3, -ARENA + 3], [-ARENA + 3, ARENA - 3], [ARENA - 3, ARENA - 3], [0, -ARENA + 3], [0, ARENA - 3], [-ARENA + 3, 0], [ARENA - 3, 0], [0, 0]];
lampSpots.forEach(([x, z], i) => {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.08, .12, 6.5, 8), poleMat); pole.position.set(x, 3.25, z); pole.castShadow = true; scene.add(pole);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), bulbMat); bulb.position.set(x, 6.6, z); scene.add(bulb);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(.9, .1, .1), poleMat); arm.position.set(x, 6.65, z); scene.add(arm);
  if (i !== 8 || true) { const L = new THREE.PointLight(i % 3 === 2 ? 0xff7a4a : 0xffd9a0, 35, 28, 1.6); L.position.set(x, 6.3, z); scene.add(L); lamps.push({ L, base: 35, seed: Math.random() * 100, flick: i % 2 === 0 }); }
  colliders.push({ x, z, hx: .15, hz: .15, h: 6.5 });
});
// ground decals: hazard lines in the middle
{ const m = new THREE.MeshBasicMaterial({ color: 0x9a7d1a }); const ring = new THREE.Mesh(new THREE.RingGeometry(7.6, 8, 64), m); ring.rotation.x = -Math.PI / 2; ring.position.y = .02; scene.add(ring); }

function resolveCircle(p, r, feet) {
  for (const b of colliders) {
    if (feet !== undefined && feet >= b.h - 0.05) continue;
    const cx = Math.max(b.x - b.hx, Math.min(p.x, b.x + b.hx));
    const cz = Math.max(b.z - b.hz, Math.min(p.z, b.z + b.hz));
    let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
    if (d2 < r * r) {
      if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
      else { const ox = b.hx - Math.abs(p.x - b.x), oz = b.hz - Math.abs(p.z - b.z); if (ox < oz) p.x += (p.x > b.x ? 1 : -1) * (ox + r); else p.z += (p.z > b.z ? 1 : -1) * (oz + r); }
    }
  }
  const lim = ARENA - r; p.x = Math.max(-lim, Math.min(lim, p.x)); p.z = Math.max(-lim, Math.min(lim, p.z));
}
function groundAt(x, z, feet) {
  let g = 0;
  for (const b of colliders) if (b.h <= feet + 0.4 && Math.abs(x - b.x) < b.hx + .25 && Math.abs(z - b.z) < b.hz + .25) g = Math.max(g, b.h);
  return g;
}

// ---------- audio ----------
let AC = null, master = null, noiseBuf = null;
function initAudio() {
  if (AC) return;
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = 0.55; master.connect(AC.destination);
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 1.5, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // ambient wind/hum
    const n = AC.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
    const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 280;
    const g = AC.createGain(); g.gain.value = 0.07; n.connect(f); f.connect(g); g.connect(master); n.start();
    const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 48; const og = AC.createGain(); og.gain.value = .025; o.connect(og); og.connect(master); o.start();
  } catch (e) { AC = null; }
}
function noise(dur, freq, q, gain, type = 'bandpass', pan = 0, freqEnd) {
  if (!AC) return; const t = AC.currentTime;
  const s = AC.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = .7 + Math.random() * .6;
  const f = AC.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur); f.Q.value = q;
  const g = AC.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * .5, dur + .05);
}
function tone(freq, dur, gain, type = 'sine', freqEnd) {
  if (!AC) return; const t = AC.currentTime;
  const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t); if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
  const g = AC.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
}
const SFX = {
  rifle() { noise(.14, 2600, .7, .9, 'bandpass', 0, 600); noise(.22, 300, .5, .8, 'lowpass'); tone(130, .12, .5, 'square', 45); },
  pistol() { noise(.12, 3200, .8, .8, 'bandpass', 0, 900); noise(.18, 420, .5, .7, 'lowpass'); tone(190, .1, .5, 'square', 70); },
  shotgun() { noise(.35, 1800, .5, 1.1, 'bandpass', 0, 250); noise(.4, 220, .5, 1.1, 'lowpass'); tone(90, .25, .8, 'sawtooth', 30); },
  enemyShot() { noise(.16, 1500, .8, .45, 'bandpass', 0, 400); tone(240, .1, .2, 'square', 90); },
  reload() { tone(900, .04, .25, 'square'); setTimeout(() => tone(500, .05, .25, 'square'), 450); setTimeout(() => { tone(700, .05, .3, 'square'); noise(.06, 3000, 2, .3); }, 1300); },
  dry() { tone(1200, .03, .2, 'square'); },
  hit() { tone(1800, .05, .25, 'triangle'); },
  head() { tone(2400, .09, .35, 'triangle'); tone(1200, .12, .25, 'sine'); },
  kill() { noise(.3, 500, 1, .5, 'lowpass'); tone(160, .25, .4, 'sawtooth', 50); },
  hurt() { noise(.25, 200, .6, .9, 'lowpass'); tone(80, .25, .6, 'sine', 40); },
  pickup() { tone(660, .08, .3, 'triangle'); setTimeout(() => tone(990, .1, .3, 'triangle'), 70); },
  wave() { tone(110, 1.1, .5, 'sawtooth', 70); tone(165, 1.1, .3, 'sawtooth', 100); },
  swap() { noise(.07, 2000, 1.5, .3); },
  die() { tone(200, 1.5, .6, 'sawtooth', 30); noise(1.2, 300, .5, .8, 'lowpass', 0, 60); },
  step() { noise(.07, 180, .7, .15, 'lowpass'); },
};

// ---------- weapons ----------
const WEAPONS = {
  rifle:   { name: 'ASSAULT RIFLE', auto: true,  interval: .092, dmg: 22, pellets: 1, spread: .010, mag: 30, reserve: 120, reload: 1.8, kick: .011, sfx: 'rifle',   bloom: .5 },
  pistol:  { name: 'SIDEARM .45',    auto: false, interval: .19,  dmg: 42, pellets: 1, spread: .003, mag: 12, reserve: 72,  reload: 1.2, kick: .02,  sfx: 'pistol',  bloom: .6 },
  shotgun: { name: 'PUMP SHOTGUN',   auto: false, interval: .85,  dmg: 14, pellets: 9, spread: .058, mag: 6,  reserve: 30,  reload: 2.3, kick: .06,  sfx: 'shotgun', bloom: 1.5 },
};
const ORDER = ['rifle', 'pistol', 'shotgun'];
const gunMat = new THREE.MeshStandardMaterial({ color: 0x4a515a, roughness: .5, metalness: .3 });
const gunMat2 = new THREE.MeshStandardMaterial({ color: 0x6b737e, roughness: .55, metalness: .3 });
const woodMat = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: .7 });
const accentMat = new THREE.MeshBasicMaterial({ color: 0xff3322 });
function bx(w, h, d, x, y, z, mat = gunMat) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }
function cyl(r, l, x, y, z, mat = gunMat) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 12), mat); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); return m; }
function buildGun(id) {
  const g = new THREE.Group();
  if (id === 'rifle') {
    g.add(bx(.06, .09, .5, 0, 0, 0), bx(.05, .05, .3, 0, .005, -.38, gunMat2), cyl(.014, .3, 0, .01, -.62), bx(.05, .14, .07, 0, -.11, .02), bx(.045, .11, .09, 0, -.11, -.1, gunMat2),
      bx(.05, .07, .22, 0, -.02, .3, woodMat), bx(.03, .04, .12, 0, .075, -.05, gunMat2), bx(.012, .03, .012, 0, .075, -.45, gunMat2), bx(.008, .008, .08, .031, .02, -.2, accentMat));
  } else if (id === 'pistol') {
    g.add(bx(.05, .07, .26, 0, 0, 0, gunMat2), cyl(.012, .1, 0, .005, -.17), bx(.045, .13, .06, 0, -.095, .08), bx(.012, .02, .012, 0, .045, -.12), bx(.012, .02, .012, 0, .045, .1));
  } else {
    g.add(bx(.06, .08, .5, 0, 0, 0, gunMat2), cyl(.022, .62, 0, .03, -.45), cyl(.025, .5, 0, -.02, -.4), bx(.05, .06, .18, 0, -.045, -.3, woodMat), bx(.05, .13, .08, 0, -.08, .12, woodMat), bx(.05, .08, .22, 0, -.03, .34, woodMat), bx(.01, .012, .012, 0, .062, -.74, accentMat));
  }
  g.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, .01, id === 'pistol' ? -.24 : id === 'shotgun' ? -.76 : -.78); g.add(muzzle); g.userData.muzzle = muzzle;
  return g;
}
const gunRoot = new THREE.Group(); gunRoot.scale.setScalar(.72); gunRoot.position.set(.26, -.25, -.5); camera.add(gunRoot);
const guns = {}; for (const id of ORDER) { guns[id] = buildGun(id); guns[id].visible = false; gunRoot.add(guns[id]); }
const flashTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(.25, 'rgba(255,200,90,.85)'); g.addColorStop(.6, 'rgba(255,110,30,.25)'); g.addColorStop(1, 'rgba(255,80,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  x.strokeStyle = 'rgba(255,220,120,.8)'; x.lineWidth = 3; for (let i = 0; i < 6; i++) { const a = i * 1.05; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.cos(a) * 62, 64 + Math.sin(a) * 62); x.stroke(); } return new THREE.CanvasTexture(c); })();
const flashMat = new THREE.MeshBasicMaterial({ map: flashTex, transparent: true, opacity: 1, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false });
const flash = new THREE.Mesh(new THREE.PlaneGeometry(.22, .22), flashMat); flash.visible = false; flash.frustumCulled = false;
const vmLight = new THREE.PointLight(0xaabbff, 6, 3, 1.5); vmLight.position.set(0, .4, .2); camera.add(vmLight);
const flashLight = new THREE.PointLight(0xffb060, 0, 14, 1.8); camera.add(flashLight); flashLight.position.set(.25, -.15, -1);

// ---------- game state ----------
const G = {
  state: 'menu', paused: false, wave: 0, kills: 0, score: 0, best: +(localStorage.getItem('deadsector_best') || 0),
  hp: 100, pos: new THREE.Vector3(0, EYE, 0), vel: new THREE.Vector3(), yaw: Math.PI, pitch: 0, kick: 0, onGround: true,
  cur: 'rifle', ammo: {}, nextShot: 0, reloading: 0, swapT: 0, bloom: 0, firing: false, bob: 0, shake: 0, breakT: 0, spawnQ: [], spawnT: 0, lastStep: 0,
  enemies: [], pickups: [], particles: [], tracers: [], fireHeld: false, time: 0,
};
const keys = {};
function resetAmmo() { for (const id of ORDER) G.ammo[id] = { mag: WEAPONS[id].mag, res: WEAPONS[id].reserve }; }
function equip(id) {
  if (!WEAPONS[id] || G.cur === id && guns[id].visible) return;
  for (const k of ORDER) guns[k].visible = k === id;
  G.cur = id; G.reloading = 0; G.swapT = .25; SFX.swap();
  guns[id].userData.muzzle.add(flash);
  flash.position.set(0, 0, -.05);
  updateHUD();
}

// ---------- effects ----------
const partGeo = new THREE.BoxGeometry(.05, .05, .05);
const partMats = { spark: new THREE.MeshBasicMaterial({ color: 0xffb050 }), blood: new THREE.MeshBasicMaterial({ color: 0xaa1515 }), dust: new THREE.MeshBasicMaterial({ color: 0x9aa0a8 }) };
function burst(pos, kind, n, spd, normal) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(partGeo, partMats[kind]); m.position.copy(pos); scene.add(m);
    const v = new THREE.Vector3(R(-1, 1), R(-.2, 1.2), R(-1, 1)).multiplyScalar(spd * R(.4, 1)); if (normal) v.addScaledVector(normal, spd * .8);
    G.particles.push({ m, v, life: R(.25, .6) });
  }
}
const tracerGeo = new THREE.BoxGeometry(.018, .018, 1);
const tracerMatP = new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: .9, depthWrite: false });
const tracerMatE = new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: .9, depthWrite: false });
function tracer(a, b, enemy) {
  const len = a.distanceTo(b); if (len < .5) return;
  const m = new THREE.Mesh(tracerGeo, enemy ? tracerMatE : tracerMatP); m.position.copy(a).lerp(b, .5); m.scale.z = len; m.lookAt(b); scene.add(m);
  G.tracers.push({ m, life: .07 });
}

// ---------- enemies ----------
const ENEMY = {
  grunt:   { hp: 70,  speed: 4.4, scale: 1.0,  color: 0x5f7a52, eye: 0xff2a1a, dmg: 9,  pts: 100, melee: true },
  shooter: { hp: 55,  speed: 3.0, scale: 1.0,  color: 0x56608f, eye: 0x33aaff, dmg: 11, pts: 150, melee: false },
  brute:   { hp: 380, speed: 2.6, scale: 1.55, color: 0x8a3f3f, eye: 0xffaa00, dmg: 28, pts: 400, melee: true },
};
function makeEnemy(type, x, z) {
  const cfg = ENEMY[type]; const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: cfg.color, roughness: .75, metalness: .15, emissive: 0x000000 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: .6, metalness: .1, emissive: 0x000000 });
  const eye = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: cfg.eye, emissiveIntensity: 2.2 });
  const parts = [];
  const add = (mesh, head) => { mesh.castShadow = true; mesh.userData.head = !!head; parts.push(mesh); return mesh; };
  const torso = add(bx(.74, .82, .42, 0, 1.2, 0, skin)); const vest = add(bx(.78, .5, .46, 0, 1.28, 0, dark)); const pelvis = add(bx(.56, .26, .36, 0, .72, 0, dark));
  const head = add(bx(.36, .38, .36, 0, 1.82, 0, skin), true); const helm = add(bx(.4, .2, .4, 0, 1.96, 0, dark), true); const visor = add(bx(.3, .07, .05, 0, 1.84, .19, eye), true);
  g.add(torso, vest, pelvis, head, helm, visor);
  const mkLimb = (w, h, d, px, py, mat) => { const piv = new THREE.Group(); piv.position.set(px, py, 0); const m = add(bx(w, h, d, 0, -h / 2 + .05, 0, mat)); piv.add(m); g.add(piv); return piv; };
  const armL = mkLimb(.2, .72, .2, -.5, 1.55, skin), armR = mkLimb(.2, .72, .2, .5, 1.55, skin);
  const legL = mkLimb(.26, .75, .28, -.18, .76, dark), legR = mkLimb(.26, .75, .28, .18, .76, dark);
  if (!cfg.melee) { const gun = add(bx(.08, .1, .55, 0, -.55, .3, dark)); armR.add(gun); armR.rotation.x = -1.3; }
  g.scale.setScalar(cfg.scale); g.position.set(x, 0, z);
  scene.add(g);
  const e = { type, cfg, g, parts, skin, dark, armL, armR, legL, legR, eye, hp: cfg.hp, maxHp: cfg.hp, phase: Math.random() * 6, r: .5 * cfg.scale, atk: R(.3, .9), stuck: 0, side: 1, dead: false, deadT: 0, flashT: 0, charge: 0, shotT: R(1, 2.5), pos: g.position, last: new THREE.Vector3(x, 0, z), strafe: Math.random() < .5 ? 1 : -1 };
  parts.forEach(p => p.userData.enemy = e);
  G.enemies.push(e); return e;
}
function killEnemy(e, head) {
  e.dead = true; e.deadT = 0; G.kills++; G.score += e.cfg.pts + (head ? 50 : 0);
  SFX.kill(); burst(new THREE.Vector3(e.pos.x, 1.2 * e.cfg.scale, e.pos.z), 'blood', 18, 4);
  if (Math.random() < (e.type === 'brute' ? 1 : .3)) spawnPickup(e.pos.x, e.pos.z, Math.random() < .5 ? 'health' : 'ammo');
  showHit(true);
}
function targets() { const t = worldMeshes.slice(); for (const e of G.enemies) if (!e.dead) t.push(...e.parts); return t; }
const ray = new THREE.Raycaster();

// ---------- pickups ----------
const pkGeo = new THREE.BoxGeometry(.5, .5, .5);
const pkMats = { health: new THREE.MeshStandardMaterial({ color: 0x20c040, emissive: 0x108030, emissiveIntensity: 1.5 }), ammo: new THREE.MeshStandardMaterial({ color: 0xe0b020, emissive: 0x906010, emissiveIntensity: 1.5 }) };
function spawnPickup(x, z, kind) {
  const m = new THREE.Mesh(pkGeo, pkMats[kind]); m.position.set(x, .6, z); m.castShadow = true; scene.add(m);
  G.pickups.push({ m, kind, life: 28, t: Math.random() * 6 });
}

// ---------- HUD ----------
function updateHUD() {
  const w = WEAPONS[G.cur], a = G.ammo[G.cur];
  $('wname').textContent = w.name; $('ammo').innerHTML = `${a.mag} <small>/ ${a.res}</small>`;
  $('hpn').textContent = Math.max(0, Math.ceil(G.hp)); $('hpfill').style.width = Math.max(0, G.hp) + '%';
  $('wave').textContent = G.wave; $('kills').textContent = G.kills; $('score').textContent = G.score;
  $('best').textContent = 'BEST WAVE ' + G.best;
}
let hitTimer = 0;
function showHit(kill) { const h = $('hit'); h.className = kill ? 'kill' : ''; h.style.opacity = 1; clearTimeout(hitTimer); hitTimer = setTimeout(() => h.style.opacity = 0, 160); }
let msgTimer = 0;
function msg(t) { const m = $('msg'); m.textContent = t; m.style.opacity = 1; clearTimeout(msgTimer); msgTimer = setTimeout(() => m.style.opacity = 0, 1500); }
function banner(t, s, ms = 2400) { $('banner').textContent = t; $('sub').textContent = s || ''; $('banner').style.opacity = 1; $('sub').style.opacity = s ? 1 : 0; setTimeout(() => { $('banner').style.opacity = 0; $('sub').style.opacity = 0; }, ms); }

// ---------- shooting ----------
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), tmpD = new THREE.Vector3();
function fire() {
  const w = WEAPONS[G.cur], a = G.ammo[G.cur];
  if (G.reloading > 0 || G.swapT > 0 || G.time < G.nextShot) return;
  if (a.mag <= 0) { SFX.dry(); G.nextShot = G.time + .25; if (a.res > 0) reload(); else msg('NO AMMO'); return; }
  camera.updateMatrixWorld(true);
  a.mag--; G.nextShot = G.time + w.interval; SFX[w.sfx]();
  const origin = camera.getWorldPosition(new THREE.Vector3());
  const muzzle = guns[G.cur].userData.muzzle.getWorldPosition(new THREE.Vector3());
  const spreadMul = 1 + G.bloom + (G.vel.length() > 5 ? .8 : 0) + (G.onGround ? 0 : 1.5);
  const list = targets();
  for (let i = 0; i < w.pellets; i++) {
    camera.getWorldDirection(tmpD);
    const sp = w.spread * spreadMul * (w.pellets > 1 ? 1 : 1);
    tmpD.x += R(-sp, sp); tmpD.y += R(-sp, sp); tmpD.z += R(-sp, sp); tmpD.normalize();
    ray.set(origin, tmpD); ray.far = 120;
    const hits = ray.intersectObjects(list, false);
    let end;
    if (hits.length) {
      const h = hits[0]; end = h.point;
      const e = h.object.userData.enemy;
      if (e) {
        const head = h.object.userData.head; const dmg = w.dmg * (head ? 2.2 : 1) * (w.pellets > 1 ? Math.max(.35, 1 - h.distance / 28) : 1);
        e.hp -= dmg; e.flashT = .09; burst(h.point, 'blood', head ? 7 : 4, 3);
        if (e.hp <= 0) killEnemy(e, head); else { showHit(false); head ? SFX.head() : SFX.hit(); }
      } else {
        const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
        burst(h.point, 'spark', 4, 2.5, n); burst(h.point, 'dust', 2, 1.2, n);
      }
    } else end = origin.clone().addScaledVector(tmpD, 80);
    if (i < 3 || w.pellets === 1) tracer(muzzle, end, false);
  }
  // recoil
  G.kick += w.kick * (1 + Math.random() * .4); G.yaw += R(-.004, .004) * (w.kick * 40); G.bloom = Math.min(2.5, G.bloom + w.bloom * .35);
  G.gunKick = Math.min(1, (G.gunKick || 0) + (w.pellets > 1 ? 1 : .45));
  flash.visible = true; flash.rotation.z = Math.random() * 6; flash.scale.setScalar(R(.8, 1.3) * (w.pellets > 1 ? 1.7 : 1)); flashLight.intensity = 60; G.flashT = .045;
  updateHUD();
}
function reload() {
  const w = WEAPONS[G.cur], a = G.ammo[G.cur];
  if (G.reloading > 0 || a.mag >= w.mag || a.res <= 0) return;
  G.reloading = w.reload; SFX.reload(); msg('RELOADING');
}
function finishReload() {
  const w = WEAPONS[G.cur], a = G.ammo[G.cur]; const need = w.mag - a.mag, take = Math.min(need, a.res); a.mag += take; a.res -= take; updateHUD();
}

// ---------- player damage ----------
function hurtPlayer(d) {
  if (G.state !== 'play') return;
  G.hp -= d; G.shake = Math.min(1, G.shake + d / 25); SFX.hurt();
  const v = $('vig'); v.style.opacity = Math.min(1, .5 + d / 30); setTimeout(() => v.style.opacity = Math.max(0, 1 - G.hp / 100) * .55, 120);
  updateHUD();
  if (G.hp <= 0) die();
}
function die() {
  G.state = 'dead'; SFX.die(); document.exitPointerLock?.();
  if (G.wave > G.best) { G.best = G.wave; localStorage.setItem('deadsector_best', G.best); }
  $('menu').style.display = 'flex';
  $('menu').querySelector('h1').innerHTML = 'YOU <span>DIED</span>';
  $('tag').innerHTML = `WAVE ${G.wave} &nbsp;|&nbsp; ${G.kills} KILLS &nbsp;|&nbsp; SCORE ${G.score}<br>BEST WAVE ${G.best}`;
  $('gobtn').textContent = 'CLICK TO TRY AGAIN';
}

// ---------- waves ----------
function startWave() {
  G.wave++; const n = 4 + G.wave * 3; G.spawnQ = [];
  const brutes = G.wave >= 3 ? Math.min(4, Math.floor((G.wave - 1) / 2)) : 0;
  for (let i = 0; i < n; i++) {
    const shooterChance = G.wave >= 2 ? Math.min(.45, .15 + G.wave * .05) : 0;
    G.spawnQ.push(Math.random() < shooterChance ? 'shooter' : 'grunt');
  }
  for (let i = 0; i < brutes; i++) G.spawnQ.splice(Math.floor(Math.random() * G.spawnQ.length), 0, 'brute');
  G.spawnT = 1.5; G.breakT = 0; SFX.wave(); banner('WAVE ' + G.wave, `${G.spawnQ.length} HOSTILES`); updateHUD();
}
function spawnOne(type) {
  for (let t = 0; t < 30; t++) {
    const side = Math.floor(Math.random() * 4), u = R(-ARENA + 3, ARENA - 3), edge = ARENA - 2.5;
    const x = side < 2 ? (side ? edge : -edge) : u, z = side < 2 ? u : (side === 2 ? edge : -edge);
    if (Math.hypot(x - G.pos.x, z - G.pos.z) < 24) continue;
    const p = { x, z }; resolveCircle(p, .6); return makeEnemy(type, p.x, p.z);
  }
  return makeEnemy(type, -ARENA + 3, -ARENA + 3);
}

function updateEnemies(dt) {
  const px = G.pos.x, pz = G.pos.z;
  for (let i = G.enemies.length - 1; i >= 0; i--) {
    const e = G.enemies[i];
    if (e.dead) {
      e.deadT += dt; e.g.rotation.x = -Math.min(1.5, e.deadT * 4); e.g.position.y = Math.max(-.2, -e.deadT * .1);
      if (e.deadT > 3) { scene.remove(e.g); G.enemies.splice(i, 1); }
      continue;
    }
    if (e.flashT > 0) { e.flashT -= dt; const v = e.flashT > 0 ? 0xaa2222 : 0x000000; e.skin.emissive.setHex(v); }
    const dx = px - e.pos.x, dz = pz - e.pos.z, dist = Math.hypot(dx, dz);
    let ang = Math.atan2(dx, dz), speed = e.cfg.speed * (1 + Math.min(.5, G.wave * .03));
    let move = 1;
    if (!e.cfg.melee) {
      // shooters keep distance, strafe, charge and fire
      if (dist < 11) move = -.7; else if (dist < 17) { move = 0; }
      e.shotT -= dt;
      if (e.charge > 0) {
        e.charge -= dt; e.eye.emissiveIntensity = 2 + (.55 - e.charge) * 10; move = 0;
        if (e.charge <= 0) { e.eye.emissiveIntensity = 2.2; shooterFire(e); e.shotT = R(1.4, 2.6); }
      } else if (e.shotT <= 0 && dist < 38 && losClear(e)) { e.charge = .55; }
      if (move === 0) { const sa = ang + Math.PI / 2 * e.strafe; e.pos.x += Math.sin(sa) * speed * .5 * dt; e.pos.z += Math.cos(sa) * speed * .5 * dt; if (Math.random() < .005) e.strafe *= -1; }
    }
    // steering with simple stuck avoidance
    let steer = ang;
    if (e.stuck > 0) { e.stuck -= dt; steer += e.side * 1.2; }
    e.last.copy(e.pos);
    const sp = speed * move; e.pos.x += Math.sin(steer) * sp * dt; e.pos.z += Math.cos(steer) * sp * dt;
    resolveCircle(e.pos, e.r, 0);
    // avoid other enemies
    for (const o of G.enemies) if (o !== e && !o.dead) { const ddx = e.pos.x - o.pos.x, ddz = e.pos.z - o.pos.z, d = Math.hypot(ddx, ddz), m = e.r + o.r; if (d < m && d > 1e-4) { e.pos.x += ddx / d * (m - d) * .5; e.pos.z += ddz / d * (m - d) * .5; } }
    const moved = Math.hypot(e.pos.x - e.last.x, e.pos.z - e.last.z);
    if (move !== 0 && moved < Math.abs(sp) * dt * .35 && e.stuck <= 0) { e.stuck = R(.5, 1.1); e.side = Math.random() < .5 ? 1 : -1; }
    e.g.rotation.y = Math.atan2(dx, dz);
    // anim
    e.phase += moved * 2.4 / e.cfg.scale; const sw = Math.sin(e.phase) * .8;
    e.legL.rotation.x = sw; e.legR.rotation.x = -sw;
    if (e.cfg.melee) { const near = dist < 5; e.armL.rotation.x = near ? -1.4 + Math.sin(G.time * 12) * .2 : -sw * .9; e.armR.rotation.x = near ? -1.4 - Math.sin(G.time * 12) * .2 : sw * .9; }
    else e.armL.rotation.x = -sw * .5;
    e.g.position.y = Math.abs(Math.sin(e.phase)) * .06;
    // melee attack
    if (e.cfg.melee) { e.atk -= dt; if (dist < 1.5 * e.cfg.scale + .5 && e.atk <= 0) { e.atk = .9; hurtPlayer(e.cfg.dmg); } }
  }
}
function losClear(e) {
  const from = new THREE.Vector3(e.pos.x, 1.5, e.pos.z), to = G.pos.clone(); const dir = to.clone().sub(from); const d = dir.length(); dir.normalize();
  ray.set(from, dir); ray.far = d; return ray.intersectObjects(worldMeshes, false).length === 0;
}
function shooterFire(e) {
  const from = new THREE.Vector3(e.pos.x, 1.5, e.pos.z).addScaledVector(new THREE.Vector3(Math.sin(e.g.rotation.y), 0, Math.cos(e.g.rotation.y)), .6);
  const to = G.pos.clone(); to.y -= .25; const dir = to.clone().sub(from); const d = dir.length(); dir.normalize();
  const acc = Math.max(.25, .8 - d / 60 - (G.vel.length() > 5 ? .25 : 0));
  SFX.enemyShot();
  ray.set(from, dir); ray.far = d; const blocked = ray.intersectObjects(worldMeshes, false)[0];
  let end = to;
  if (blocked) { end = blocked.point; burst(end, 'spark', 3, 2); }
  else if (Math.random() < acc) hurtPlayer(e.cfg.dmg);
  else { end = to.clone().add(new THREE.Vector3(R(-2, 2), R(-1, 1), R(-2, 2))); }
  tracer(from, end, true);
}

// ---------- main update ----------
function update(dt) {
  G.time += dt;
  // look kick decay
  G.kick *= Math.pow(.001, dt * .8); G.bloom *= Math.pow(.02, dt);
  G.shake *= Math.pow(.01, dt);
  // movement
  const f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  const sprint = keys.ShiftLeft && f > 0 && G.reloading <= 0;
  const maxS = sprint ? 9.5 : 6.2;
  const wish = new THREE.Vector3(s, 0, -f); if (wish.lengthSq() > 0) wish.normalize();
  wish.applyAxisAngle(new THREE.Vector3(0, 1, 0), G.yaw).multiplyScalar(maxS);
  const k = G.onGround ? 14 : 3;
  G.vel.x += (wish.x - G.vel.x) * Math.min(1, k * dt); G.vel.z += (wish.z - G.vel.z) * Math.min(1, k * dt);
  if (keys.Space && G.onGround) { G.vel.y = 7.2; G.onGround = false; }
  G.vel.y -= 22 * dt;
  G.pos.x += G.vel.x * dt; G.pos.z += G.vel.z * dt; G.pos.y += G.vel.y * dt;
  const feet = G.pos.y - EYE;
  resolveCircle(G.pos, .45, feet);
  const gh = groundAt(G.pos.x, G.pos.z, feet);
  if (G.pos.y - EYE <= gh) { if (!G.onGround && G.vel.y < -6) SFX.step(); G.pos.y = gh + EYE; G.vel.y = Math.max(0, G.vel.y); G.onGround = true; } else if (G.pos.y - EYE > gh + .05) G.onGround = false;
  const hs = Math.hypot(G.vel.x, G.vel.z);
  if (G.onGround && hs > 1) { G.bob += dt * hs * 1.5; if (Math.sin(G.bob) < -.98 && G.time - G.lastStep > .25) { G.lastStep = G.time; SFX.step(); } } else G.bob += dt * 1;
  // weapon timers
  if (G.swapT > 0) G.swapT -= dt;
  if (G.reloading > 0) { G.reloading -= dt; if (G.reloading <= 0) finishReload(); }
  if (G.fireHeld && (WEAPONS[G.cur].auto || !G.firedThis)) { fire(); G.firedThis = true; }
  if (G.flashT > 0) { G.flashT -= dt; if (G.flashT <= 0) { flash.visible = false; flashLight.intensity = 0; } }
  G.gunKick = Math.max(0, (G.gunKick || 0) - dt * 7);
  // camera
  camera.position.copy(G.pos); camera.position.y += Math.sin(G.bob * 2) * .035 * Math.min(1, hs / 6) * (G.onGround ? 1 : 0);
  camera.position.x += R(-1, 1) * G.shake * .08; camera.position.z += R(-1, 1) * G.shake * .08;
  camera.rotation.set(Math.max(-1.5, Math.min(1.5, G.pitch + G.kick)), G.yaw, G.shake * R(-.03, .03));
  const targetFov = sprint && hs > 6 ? 82 : 75; camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8); camera.updateProjectionMatrix();
  // viewmodel sway
  const gk = G.gunKick || 0, reloadP = G.reloading > 0 ? Math.sin(Math.PI * (1 - G.reloading / WEAPONS[G.cur].reload)) : 0, swapP = Math.max(0, G.swapT) / .25;
  gunRoot.position.set(.26 + Math.sin(G.bob) * .008 * (hs / 6) + (sprint ? -.06 : 0), -.25 - gk * .015 + Math.abs(Math.cos(G.bob)) * .008 * (hs / 6) - reloadP * .2 - swapP * .3 - (sprint ? .06 : 0), -.5 + gk * .08);
  gunRoot.rotation.set(gk * .06 + reloadP * .6 + swapP * .5, (sprint ? .5 : 0), reloadP * -.4);
  $('cross').style.transform = `scale(${1 + G.bloom * .9 + (hs > 5 ? .5 : 0)})`;
  // sun follows player
  moonLight.position.set(G.pos.x - 30, 50, G.pos.z + 20); moonLight.target.position.set(G.pos.x, 0, G.pos.z);
  sky.position.copy(G.pos);
}
function updateWorld(dt) {
  for (const l of lamps) { l.L.intensity = l.base * (l.flick ? (.8 + .2 * Math.sin(G.time * 3 + l.seed) * Math.sin(G.time * 17 + l.seed) + (Math.random() < .01 ? -.5 : 0)) : 1); }
  for (let i = G.particles.length - 1; i >= 0; i--) { const p = G.particles[i]; p.life -= dt; p.v.y -= 9 * dt; p.m.position.addScaledVector(p.v, dt); if (p.life <= 0 || p.m.position.y < 0) { scene.remove(p.m); G.particles.splice(i, 1); } }
  for (let i = G.tracers.length - 1; i >= 0; i--) { const t = G.tracers[i]; t.life -= dt; if (t.life <= 0) { scene.remove(t.m); G.tracers.splice(i, 1); } }
  for (let i = G.pickups.length - 1; i >= 0; i--) {
    const p = G.pickups[i]; p.life -= dt; p.t += dt; p.m.rotation.y += dt * 2; p.m.position.y = .6 + Math.sin(p.t * 3) * .12;
    if (G.state === 'play' && Math.hypot(p.m.position.x - G.pos.x, p.m.position.z - G.pos.z) < 1.6) {
      if (p.kind === 'health') { if (G.hp >= 100) continue; G.hp = Math.min(100, G.hp + 30); msg('+30 HEALTH'); }
      else { for (const id of ORDER) G.ammo[id].res += Math.ceil(WEAPONS[id].mag * (id === 'rifle' ? 1 : .8)); msg('AMMO RESUPPLIED'); }
      SFX.pickup(); scene.remove(p.m); G.pickups.splice(i, 1); updateHUD(); continue;
    }
    if (p.life <= 0) { scene.remove(p.m); G.pickups.splice(i, 1); }
  }
}
function updateWaves(dt) {
  if (G.spawnQ.length) {
    G.spawnT -= dt; const alive = G.enemies.filter(e => !e.dead).length;
    if (G.spawnT <= 0 && alive < 10 + G.wave) { spawnOne(G.spawnQ.shift()); G.spawnT = Math.max(.35, 1.1 - G.wave * .06); }
  } else if (G.enemies.every(e => e.dead)) {
    if (G.breakT <= 0) { G.breakT = 6; G.hp = Math.min(100, G.hp + 20); for (const id of ORDER) G.ammo[id].res += Math.ceil(WEAPONS[id].mag * .5); banner('WAVE ' + G.wave + ' CLEARED', 'RESUPPLY +20 HP', 2800); updateHUD(); }
    G.breakT -= dt; if (G.breakT <= 0) startWave();
  }
}

// ---------- input ----------
function startGame() {
  initAudio(); if (AC && AC.state === 'suspended') AC.resume();
  if (G.state !== 'play') {
    // fresh run
    for (const e of G.enemies) scene.remove(e.g); G.enemies.length = 0;
    for (const p of G.pickups) scene.remove(p.m); G.pickups.length = 0;
    G.hp = 100; G.wave = 0; G.kills = 0; G.score = 0; G.pos.set(0, EYE, 0); G.vel.set(0, 0, 0); G.yaw = Math.PI; G.pitch = 0; G.kick = 0; G.spawnQ = []; G.breakT = 0;
    resetAmmo(); G.state = 'play'; equip('rifle'); guns.rifle.visible = true; startWave(); G.swapT = 0;
    $('vig').style.opacity = 0;
  }
  G.paused = false; $('menu').style.display = 'none';
  if (!NOLOCK) renderer.domElement.requestPointerLock?.();
  updateHUD();
}
$('menu').addEventListener('click', startGame);
document.addEventListener('pointerlockchange', () => {
  if (NOLOCK) return;
  if (document.pointerLockElement !== renderer.domElement && G.state === 'play') {
    G.paused = true; $('menu').style.display = 'flex'; $('menu').querySelector('h1').innerHTML = 'DEAD<span>SECTOR</span>'; $('tag').textContent = 'PAUSED'; $('gobtn').textContent = 'CLICK TO RESUME';
  }
});
document.addEventListener('mousemove', e => {
  if (G.state !== 'play' || G.paused) return;
  if (!NOLOCK && document.pointerLockElement !== renderer.domElement) return;
  G.yaw -= e.movementX * .0022; G.pitch -= e.movementY * .0022; G.pitch = Math.max(-1.45, Math.min(1.45, G.pitch));
});
document.addEventListener('mousedown', e => { if (e.button === 0 && G.state === 'play' && !G.paused) { G.fireHeld = true; G.firedThis = false; } });
document.addEventListener('mouseup', e => { if (e.button === 0) { G.fireHeld = false; G.firedThis = false; } });
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (G.state !== 'play' || G.paused) return;
  if (e.code === 'KeyR') reload();
  if (e.code === 'Digit1') equip('rifle'); if (e.code === 'Digit2') equip('pistol'); if (e.code === 'Digit3') equip('shotgun');
  if (e.code === 'Space') e.preventDefault();
});
document.addEventListener('keyup', e => { keys[e.code] = false; });
document.addEventListener('wheel', e => { if (G.state !== 'play' || G.paused) return; const i = ORDER.indexOf(G.cur); equip(ORDER[(i + (e.deltaY > 0 ? 1 : 2)) % 3]); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; G.fireHeld = false; });

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (G.state === 'play' && !G.paused) { update(dt); updateEnemies(dt); updateWaves(dt); }
  else if (G.state === 'menu') { G.time += dt; camera.position.set(Math.cos(G.time * .1) * 20, 8, Math.sin(G.time * .1) * 20); camera.lookAt(0, 1.5, 0); sky.position.copy(camera.position); gunRoot.visible = false; }
  else if (G.state === 'dead') { updateEnemies(dt); camera.rotation.z += (.9 - camera.rotation.z) * dt * 3; camera.position.y += (.5 - camera.position.y) * dt * 3; }
  if (G.state === 'play') gunRoot.visible = true;
  updateWorld(dt);
  renderer.render(scene, camera);
}
resetAmmo(); equip('rifle'); guns.rifle.visible = true; updateHUD();
requestAnimationFrame(frame);

// test hook
function sim(sec){const n=Math.round(sec*30);for(let i=0;i<n;i++){const dt=1/30;if(G.state==='play'){update(dt);updateEnemies(dt);updateWaves(dt);}else if(G.state==='dead')updateEnemies(dt);updateWorld(dt);}}
window.__g = { sim, G, THREE, scene, camera, startGame, makeEnemy, fire, spawnOne, hurtPlayer, killEnemy, equip, reload, ENEMY, WEAPONS, colliders };
