import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';

export type PlateForm = 'flat' | 'deep' | 'bowl';

// Half-profiles (radius, height) from bottom centre, around the outside, over the rim, back to the inner centre.
const PROFILES: Record<PlateForm, [number, number][]> = {
  flat: [
    [0, 0.03], [0.5, 0.03], [0.56, 0.005], [0.62, 0.005], [0.66, 0.04], [0.9, 0.07], [0.99, 0.13],
    [1.0, 0.165], [0.975, 0.18], [0.945, 0.15], [0.9, 0.105], [0.6, 0.095], [0, 0.095],
  ],
  deep: [
    [0, 0.03], [0.36, 0.03], [0.4, 0.005], [0.46, 0.005], [0.5, 0.05], [0.78, 0.16], [0.95, 0.29],
    [1.0, 0.33], [0.975, 0.345], [0.93, 0.3], [0.74, 0.17], [0.45, 0.1], [0, 0.095],
  ],
  bowl: [
    [0, 0.03], [0.26, 0.03], [0.29, 0.0], [0.34, 0.0], [0.38, 0.06], [0.6, 0.24], [0.74, 0.46],
    [0.78, 0.6], [0.755, 0.615], [0.72, 0.47], [0.57, 0.27], [0.33, 0.13], [0, 0.11],
  ],
};

function buildGeometry(form: PlateForm) {
  const pts = PROFILES[form].map(([x, y]) => new THREE.Vector3(x, y, 0));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
  const profile = curve.getPoints(160).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
  const geo = new THREE.LatheGeometry(profile, 160);
  geo.computeVertexNormals();
  geo.center();
  return geo;
}

function grainTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 200 + Math.random() * 55;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  return tex;
}

export function initPlate(canvas: HTMLCanvasElement, initialColor: string) {
  const host = canvas.parentElement!;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 1.55, 3.1);
  camera.lookAt(0, 0, 0);

  const key = new THREE.DirectionalLight(0xfff4e8, 1.6);
  key.position.set(1.8, 3.2, 1.4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 8;
  key.shadow.camera.left = key.shadow.camera.bottom = -2;
  key.shadow.camera.right = key.shadow.camera.top = 2;
  scene.add(key);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.16 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.32;
  floor.receiveShadow = true;
  scene.add(floor);

  const grain = grainTexture();
  const material = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialColor),
    roughness: 0.55,
    roughnessMap: grain,
    bumpMap: grain,
    bumpScale: 0.35,
    clearcoatRoughness: 0.12,
    clearcoat: 0.85,
    side: THREE.DoubleSide,
  });

  const spin = new THREE.Group();
  const tilt = new THREE.Group();
  tilt.add(spin);
  scene.add(tilt);
  tilt.rotation.x = 0.18;

  let form: PlateForm = 'flat';
  const mesh = new THREE.Mesh(buildGeometry(form), material);
  mesh.castShadow = true;
  spin.add(mesh);

  // drag to rotate with inertia
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let velY = 0.004;
  let targetTilt = 0.18;
  canvas.style.touchAction = 'pan-y';
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    velY = dx * 0.008;
    targetTilt = THREE.MathUtils.clamp(targetTilt + dy * 0.006, -0.35, 1.25);
  });
  const end = () => (dragging = false);
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w / h < 1 ? 3.9 : 3.1;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(host);
  resize();

  let visible = true;
  new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(host);

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    if (!visible) return;
    const t = clock.getElapsedTime();
    spin.rotation.y += velY;
    if (!dragging) velY += (0.004 - velY) * 0.03;
    tilt.rotation.x += (targetTilt - tilt.rotation.x) * 0.08;
    tilt.position.y = Math.sin(t * 1.2) * 0.03;
    renderer.render(scene, camera);
  });

  // intro
  gsap.from(spin.scale, { x: 0.6, y: 0.6, z: 0.6, duration: 1.6, ease: 'expo.out' });
  gsap.from(spin.rotation, { y: -Math.PI, duration: 2, ease: 'expo.out' });

  return {
    setColor(hex: string) {
      const c = new THREE.Color(hex);
      gsap.to(material.color, { r: c.r, g: c.g, b: c.b, duration: 1.1, ease: 'power3.inOut' });
      velY += 0.12;
    },
    setForm(next: PlateForm) {
      if (next === form) return;
      form = next;
      gsap.timeline()
        .to(spin.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.45, ease: 'power3.in' })
        .add(() => {
          mesh.geometry.dispose();
          mesh.geometry = buildGeometry(next);
        })
        .to(spin.scale, { x: 1, y: 1, z: 1, duration: 1.1, ease: 'elastic.out(1, 0.6)' });
      velY += 0.2;
    },
  };
}
