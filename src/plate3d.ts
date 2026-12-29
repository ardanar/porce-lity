import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';

export type PlateForm = 'flat' | 'deep' | 'bowl';

// Half-profiles (radius, height) from bottom centre, around the outside, over the rim, back to the inner centre.
const PROFILES: Record<PlateForm, [number, number][]> = {
  // each starts with a recessed base and a distinct foot ring, visible when the plate is turned over
  flat: [
    [0, 0.05], [0.48, 0.05], [0.505, 0.03], [0.52, 0.004], [0.535, 0], [0.585, 0], [0.6, 0.004], [0.615, 0.03],
    [0.64, 0.055], [0.9, 0.08], [0.99, 0.135],
    [1.0, 0.17], [0.975, 0.185], [0.945, 0.155], [0.9, 0.115], [0.6, 0.105], [0, 0.105],
  ],
  deep: [
    [0, 0.05], [0.34, 0.05], [0.365, 0.03], [0.38, 0.004], [0.395, 0], [0.445, 0], [0.46, 0.004], [0.475, 0.03],
    [0.5, 0.065], [0.78, 0.17], [0.95, 0.295],
    [1.0, 0.335], [0.975, 0.35], [0.93, 0.305], [0.74, 0.18], [0.45, 0.11], [0, 0.105],
  ],
  bowl: [
    [0, 0.05], [0.24, 0.05], [0.262, 0.03], [0.276, 0.004], [0.29, 0], [0.335, 0], [0.35, 0.004], [0.364, 0.03],
    [0.39, 0.075], [0.6, 0.25], [0.74, 0.465],
    [0.78, 0.6], [0.755, 0.615], [0.72, 0.475], [0.57, 0.28], [0.33, 0.14], [0, 0.125],
  ],
};

// inner radius of each foot ring: the back stamp sits inside it
export const FOOT_INNER: Record<PlateForm, number> = { flat: 0.48, deep: 0.34, bowl: 0.24 };

/** Debossed back stamp (no ink): the emblem drives a bump map and a slightly darker tone. */
export function stampTextures(onReady: (map: THREE.Texture, bump: THREE.Texture) => void) {
  const img = new Image();
  img.onload = () => {
    const size = 512;
    const draw = (ink: string) => {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d')!;
      g.fillStyle = '#fff';
      g.fillRect(0, 0, size, size);
      // tint the emblem (black on transparent) with the ink colour, centred in the disc
      const w = size * 0.8, h = (w * img.height) / img.width;
      const t = document.createElement('canvas');
      t.width = w; t.height = h;
      const tg = t.getContext('2d')!;
      tg.drawImage(img, 0, 0, w, h);
      tg.globalCompositeOperation = 'source-in';
      tg.fillStyle = ink;
      tg.fillRect(0, 0, w, h);
      g.drawImage(t, (size - w) / 2, (size - h) / 2);
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      // reads upright when the plate is turned over with the "see the base" button
      tex.center.set(0.5, 0.5);
      tex.rotation = Math.PI;
      return tex;
    };
    const map = draw('#c9c4be');
    map.colorSpace = THREE.SRGBColorSpace;
    onReady(map, draw('#000'));
  };
  img.src = '/img/emblem.png';
}

/** The smoothed half-profile that the lathe turns into a plate. */
export function plateProfile(form: PlateForm) {
  const pts = PROFILES[form].map(([x, y]) => new THREE.Vector3(x, y, 0));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
  return curve.getPoints(160).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
}

export function buildGeometry(form: PlateForm) {
  const geo = new THREE.LatheGeometry(plateProfile(form), 160);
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

  const under = new THREE.DirectionalLight(0xfff1e6, 0.6);
  under.position.set(-1.2, -2.5, 2);
  scene.add(under);
  scene.add(new THREE.HemisphereLight(0xfff6ee, 0xe9d8c4, 0.35));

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

  // back stamp: a disc just under the recessed base, sharing the plate colour
  const stampMat = new THREE.MeshPhysicalMaterial({ roughness: 0.6, clearcoat: 0.6, clearcoatRoughness: 0.2, bumpScale: 1.2, transparent: false });
  stampMat.color = material.color;
  const stamp = new THREE.Mesh(new THREE.CircleGeometry(1, 72), stampMat);
  stamp.rotation.x = Math.PI / 2;
  stamp.visible = false;
  spin.add(stamp);
  const placeStamp = () => {
    mesh.geometry.computeBoundingBox();
    const r = FOOT_INNER[form] * 0.9;
    stamp.scale.set(r, r, 1);
    stamp.position.y = mesh.geometry.boundingBox!.min.y + 0.05 - 0.002;
  };
  placeStamp();
  stampTextures((map, bump) => {
    stampMat.map = map;
    stampMat.bumpMap = bump;
    stampMat.needsUpdate = true;
    stamp.visible = true;
  });

  // drag to rotate with inertia
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let velY = 0.004;
  const TOP = 0.18;
  const BASE = Math.PI + 0.5; // upside down, base tipped toward the camera
  let targetTilt = TOP;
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
    // touch drags are short on phones: give them more turn per pixel
    const k = e.pointerType === 'touch' ? 0.016 : 0.008;
    velY = dx * k;
    targetTilt = THREE.MathUtils.clamp(targetTilt + dy * 0.008, -0.4, Math.PI + 0.8);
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
    /** Turn the plate over to show its foot ring, or back. Returns true when the base is showing. */
    toggleBase() {
      const showBase = targetTilt < Math.PI / 2;
      targetTilt = showBase ? BASE : TOP;
      velY += 0.05;
      return showBase;
    },
    setForm(next: PlateForm) {
      if (next === form) return;
      form = next;
      gsap.timeline()
        .to(spin.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.45, ease: 'power3.in' })
        .add(() => {
          mesh.geometry.dispose();
          mesh.geometry = buildGeometry(next);
          placeStamp();
        })
        .to(spin.scale, { x: 1, y: 1, z: 1, duration: 1.1, ease: 'elastic.out(1, 0.6)' });
      velY += 0.2;
    },
  };
}
