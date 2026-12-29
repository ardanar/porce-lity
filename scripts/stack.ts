// Renders two plates on a transparent background: the lower one face up, the upper one turned over
// on top of it so its foot ring and back stamp show.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildGeometry, FOOT_INNER, stampTextures } from '../src/plate3d';

const params = new URLSearchParams(location.search);
const color = new THREE.Color('#' + (params.get('c') ?? '975f60'));

const canvas = document.querySelector('canvas')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.85;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.4;

const camera = new THREE.PerspectiveCamera(24, window.innerWidth / window.innerHeight, 0.1, 50);
const elev = THREE.MathUtils.degToRad(52);
camera.position.set(0, Math.sin(elev) * 7, Math.cos(elev) * 7);
camera.lookAt(0, 0.1, 0);

const key = new THREE.DirectionalLight(0xfff4e8, 2.4);
key.position.set(-2.6, 3.2, 0.4);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.radius = 4;
key.shadow.bias = -0.0004;
key.shadow.camera.left = key.shadow.camera.bottom = -2;
key.shadow.camera.right = key.shadow.camera.top = 2;
scene.add(key);
const fill = new THREE.DirectionalLight(0xfff1e6, 0.5);
fill.position.set(2, 1.5, 2.5);
scene.add(fill);
scene.add(new THREE.HemisphereLight(0xfff6ee, 0xe9d8c4, 0.3));

function grain() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const img = g.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 200 + Math.random() * 55;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  return tex;
}
const g = grain();
const glazed = new THREE.MeshPhysicalMaterial({
  color, roughness: 0.5, roughnessMap: g, bumpMap: g, bumpScale: 0.3,
  clearcoat: 0.9, clearcoatRoughness: 0.1, side: THREE.DoubleSide,
});

const geo = buildGeometry('flat'); // centred on the origin
geo.computeBoundingBox();
const h = geo.boundingBox!.max.y - geo.boundingBox!.min.y;

const plate = () => {
  const m = new THREE.Mesh(geo, glazed);
  m.castShadow = m.receiveShadow = true;
  return m;
};

const lower = plate();
scene.add(lower);

// the upper plate rests rim-down on the lower one, pushed toward the camera so the face below still shows
const upper = new THREE.Group();
upper.add(plate());
const stampMat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, clearcoat: 0.6, clearcoatRoughness: 0.2, bumpScale: 1.2 });
const stamp = new THREE.Mesh(new THREE.CircleGeometry(FOOT_INNER.flat * 0.9, 72), stampMat);
stamp.rotation.x = Math.PI / 2;
stamp.position.y = geo.boundingBox!.min.y + 0.05 - 0.002;
stamp.receiveShadow = true;
upper.add(stamp);
upper.rotation.x = Math.PI;
const tilt = new THREE.Group();
tilt.add(upper);
tilt.position.set(0.5, h * 1.02, 0.6);
tilt.rotation.set(0.05, THREE.MathUtils.degToRad(Number(params.get('turn') ?? 0)), -0.04);
scene.add(tilt);

stampTextures((map, bump) => {
  // the stamp's own rotation already reads upright once the plate is turned over
  map.rotation = bump.rotation = 0;
  stampMat.map = map;
  stampMat.bumpMap = bump;
  stampMat.needsUpdate = true;
  renderer.render(scene, camera);
  document.body.dataset.done = '1';
});
