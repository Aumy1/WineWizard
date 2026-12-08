// Procedural 3D wine bottle and glass (three.js). Loaded on demand by wine-3d.jsx.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const smooth = t => t * t * (3 - 2 * t);

// Bordeaux-style bottle profile as [radius, height] pairs; base at y = 0.
function bottleProfile(scale = 1) {
  const pts = [[0, 0], [.42, 0], [.48, .015], [.5, .06]];
  for (let k = 0; k <= 8; k++) pts.push([.5, .06 + 1.64 * k / 8]);
  for (let k = 1; k <= 18; k++) { const t = k / 18; pts.push([.5 - .345 * smooth(t), 1.7 + .85 * t]); }
  pts.push([.155, 2.95], [.172, 2.98], [.172, 3.08], [.15, 3.12], [0, 3.12]);
  return pts.map(([r, y]) => new THREE.Vector2(r * scale, y));
}

// Tulip glass: foot, stem, then bowl. Returns radius at bowl parameter u (0..1).
const bowlY = u => 1.12 + 1.45 * u;
const bowlR = u => .6 * Math.pow(Math.sin(Math.min(1, u * 1.55) * Math.PI / 2), .7) * (1 - .22 * Math.max(0, (u - .55) / .45));
function glassProfile() {
  const pts = [[0, 0], [.46, 0], [.47, .015], [.42, .03], [.1, .07], [.04, .14], [.035, .5], [.035, .95], [.05, 1.05], [.11, 1.12]];
  for (let k = 1; k <= 28; k++) { const u = k / 28; pts.push([Math.max(.11, bowlR(u)), bowlY(u)]); }
  return pts.map(([r, y]) => new THREE.Vector2(r, y));
}
function liquidProfile(level) {
  const pts = [[0, bowlY(.03)]];
  for (let k = 1; k <= 14; k++) { const u = .03 + (level - .03) * k / 14; pts.push([bowlR(u) * .95, bowlY(u)]); }
  pts.push([0, bowlY(level)]);
  return pts.map(([r, y]) => new THREE.Vector2(r, y));
}

function labelTexture({ name, grape, vintage, accent }) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#f6f0e6'; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = accent; g.lineWidth = 6; g.strokeRect(36, 36, c.width - 72, c.height - 72);
  g.fillStyle = '#1c1c1e'; g.textAlign = 'center';
  const font = (weight, size) => `${weight} ${size}px -apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", sans-serif`;
  g.font = font(600, 30); g.fillText('WINEWIZARD', 512, 116);
  // Keep text on the ~half of the label that faces the viewer.
  const fit = (text, max) => { let t = text; while (t.length > 1 && g.measureText(t).width > max) t = t.slice(0, -2) + '…'; return t; };
  let size = 92; g.font = font(700, size);
  const full = String(name || grape || 'Your bottle').trim();
  while (g.measureText(full).width > 560 && size > 52) { size -= 4; g.font = font(700, size); }
  const title = fit(full, 560);
  g.fillText(title, 512, 270);
  g.font = font(500, 40); g.fillStyle = '#6b6b70';
  g.fillText(fit([name && grape ? grape : '', vintage].filter(Boolean).join(' · ') || 'From label to lab', 560), 512, 360);
  g.fillStyle = accent; g.beginPath(); g.arc(512, 430, 10, 0, Math.PI * 2); g.fill();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

function shadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(0,0,0,.45)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function makeBottle(state) {
  const group = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: state.glass, roughness: .06, metalness: 0, transmission: .92, thickness: .35, ior: 1.5, clearcoat: 1, clearcoatRoughness: .05, attenuationColor: new THREE.Color(state.glass), attenuationDistance: .6, side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.LatheGeometry(bottleProfile(), 96), glass);
  const wine = new THREE.MeshPhysicalMaterial({ color: state.liquid, roughness: .35, envMapIntensity: .45 });
  const fill = 2.05, shoulder = (.5 - .345 * smooth((fill - 1.7) / .85)) * .93;
  const liquidPts = bottleProfile(.93).filter(v => v.y < fill).concat([new THREE.Vector2(shoulder, fill), new THREE.Vector2(0, fill)]);
  const liquid = new THREE.Mesh(new THREE.LatheGeometry(liquidPts, 64), wine);
  liquid.position.y = .03;
  const labelMat = new THREE.MeshStandardMaterial({ map: labelTexture(state), roughness: .7 });
  const label = new THREE.Mesh(new THREE.CylinderGeometry(.506, .506, .82, 96, 1, true, -Math.PI * .62, Math.PI * 1.24), labelMat);
  label.position.y = .95;
  const foilMat = new THREE.MeshStandardMaterial({ color: state.accent, metalness: .85, roughness: .32 });
  const foil = new THREE.Mesh(new THREE.CylinderGeometry(.178, .166, .5, 48), foilMat);
  foil.position.y = 2.88;
  const top = new THREE.Mesh(new THREE.CircleGeometry(.178, 48), foilMat); top.rotation.x = -Math.PI / 2; top.position.y = 3.131;
  group.add(liquid, body, label, foil, top);
  return { group, glass, wine, labelMat, foilMat };
}

function makeGlass(state) {
  const group = new THREE.Group();
  // Thin crystal: reflective and mostly see-through (no transmission pass, so it
  // looks the same on every GPU and shows the wine inside).
  const crystal = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0, metalness: 0, transparent: true, opacity: .18, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide });
  const shell = new THREE.Mesh(new THREE.LatheGeometry(glassProfile(), 96), crystal);
  shell.renderOrder = 2;
  const stemMat = new THREE.MeshPhysicalMaterial({ color: '#f4f6f8', roughness: .02, transparent: true, opacity: .55, clearcoat: 1, envMapIntensity: 2 });
  const stem = new THREE.Mesh(new THREE.LatheGeometry(glassProfile().filter(v => v.y <= 1.12), 64), stemMat);
  const wine = new THREE.MeshPhysicalMaterial({ color: state.liquid, roughness: .18, clearcoat: .5, clearcoatRoughness: .1, envMapIntensity: .45 });
  const liquid = new THREE.Mesh(new THREE.LatheGeometry(liquidProfile(.38), 64), wine);
  const surface = new THREE.Mesh(new THREE.CircleGeometry(bowlR(.38) * .95, 64), wine);
  surface.rotation.x = -Math.PI / 2; surface.position.y = bowlY(.38);
  const bubbles = new THREE.Group();
  const bubbleMat = new THREE.MeshStandardMaterial({ color: '#fff6d8', roughness: .1, emissive: '#5a4a20' });
  const bubbleGeo = new THREE.SphereGeometry(.012, 8, 6);
  for (let k = 0; k < 40; k++) {
    const b = new THREE.Mesh(bubbleGeo, bubbleMat);
    b.userData = { a: Math.random() * Math.PI * 2, r: Math.random() * .3, phase: Math.random(), speed: .25 + Math.random() * .35 };
    bubbles.add(b);
  }
  group.add(stem, liquid, surface, bubbles, shell);
  return { group, wine, bubbles, crystal, surface };
}

export function createWineScene(canvas, initial) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, .04).texture;
  room.dispose?.();
  const key = new THREE.DirectionalLight('#fff4e8', 2.2); key.position.set(3, 5, 4);
  const rim = new THREE.DirectionalLight('#c8d8ff', 1.2); rim.position.set(-4, 3, -3);
  scene.add(key, rim, new THREE.AmbientLight('#ffffff', .25));

  let state = { ...initial };
  const parts = {};
  const stage = new THREE.Group(); scene.add(stage);
  const hasBottle = state.objects.includes('bottle'), hasGlass = state.objects.includes('glass');
  if (hasBottle) { parts.bottle = makeBottle(state); stage.add(parts.bottle.group); }
  if (hasGlass) { parts.glass = makeGlass(state); stage.add(parts.glass.group); }
  if (hasBottle && hasGlass) { parts.bottle.group.position.x = -.55; parts.glass.group.position.set(.62, 0, .45); parts.glass.group.scale.setScalar(.92); }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .002; shadow.scale.set(hasBottle && hasGlass ? 3.4 : 2, hasBottle && hasGlass ? 2.2 : 2, 1);
  stage.add(shadow);

  const camera = new THREE.PerspectiveCamera(30, 1, .1, 50);
  const targetY = hasBottle ? 1.5 : 1.35;
  camera.position.set(0, targetY + 1.2, hasBottle && hasGlass ? 7.4 : 6.2);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, targetY, 0);
  controls.enableZoom = false; controls.enablePan = false; controls.enableDamping = true;
  controls.minPolarAngle = Math.PI * .3; controls.maxPolarAngle = Math.PI * .55;
  controls.autoRotate = !state.reducedMotion; controls.autoRotateSpeed = 1.4;
  canvas.style.touchAction = 'pan-y'; // keep page scrolling on phones; horizontal drag rotates
  controls.update();

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w / h < .8 ? 38 : 30; camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize); ro.observe(canvas); resize();

  const timer = new THREE.Timer();
  let running = false, frame = 0;
  const tick = () => {
    if (!running) return;
    frame = requestAnimationFrame(tick);
    timer.update(); const t = timer.getElapsed();
    controls.update();
    if (parts.glass) {
      const show = state.sparkling;
      parts.glass.bubbles.visible = show;
      if (show) for (const b of parts.glass.bubbles.children) {
        const { a, r, phase, speed } = b.userData;
        const u = .05 + ((phase + t * speed * .3) % 1) * .32;
        const rr = Math.min(r, bowlR(u) * .85);
        b.position.set(Math.cos(a) * rr, bowlY(u), Math.sin(a) * rr);
      }
      if (!state.reducedMotion) parts.glass.surface.position.y = bowlY(.38) + Math.sin(t * 1.7) * .004;
    }
    renderer.render(scene, camera);
  };
  const setRunning = on => {
    if (on === running) return;
    running = on;
    if (on) { timer.reset?.(); tick(); } else cancelAnimationFrame(frame);
  };

  const update = next => {
    const prev = state; state = { ...state, ...next };
    if (parts.bottle) {
      parts.bottle.wine.color.set(state.liquid);
      parts.bottle.glass.color.set(state.glass);
      parts.bottle.glass.attenuationColor.set(state.glass);
      parts.bottle.foilMat.color.set(state.accent);
      if (prev.name !== state.name || prev.grape !== state.grape || prev.vintage !== state.vintage || prev.accent !== state.accent) {
        parts.bottle.labelMat.map.dispose();
        parts.bottle.labelMat.map = labelTexture(state); parts.bottle.labelMat.needsUpdate = true;
      }
    }
    if (parts.glass) parts.glass.wine.color.set(state.liquid);
    controls.autoRotate = !state.reducedMotion;
    if (!running) renderer.render(scene, camera);
  };

  const dispose = () => {
    setRunning(false); ro.disconnect(); controls.dispose(); timer.dispose?.();
    scene.traverse(o => { o.geometry?.dispose(); const m = o.material; if (m) { m.map?.dispose(); m.dispose(); } });
    scene.environment?.dispose(); pmrem.dispose(); renderer.dispose();
  };
  renderer.render(scene, camera);
  return { update, setRunning, dispose };
}
