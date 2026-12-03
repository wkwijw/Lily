
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ==========================================
// 1. SCENE SETUP
// ==========================================

const container = document.getElementById('scene-container');
const loading = document.getElementById('loading');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc9e3);
scene.fog = new THREE.Fog(0x9bc9e3, 13, 35);

const camera = new THREE.PerspectiveCamera(
  42,
  container.clientWidth / container.clientHeight,
  0.1,
  100
);

camera.position.set(7, 5.2, 10);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false
});

renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 5;
controls.maxDistance = 17;
controls.maxPolarAngle = Math.PI * 0.48;
controls.target.set(0, 3.3, 0);

// ==========================================
// 2. LIGHTING
// ==========================================

scene.add(new THREE.HemisphereLight(0xdaf0ff, 0x55734a, 2.0));

const sunlight = new THREE.DirectionalLight(0xfff2d9, 3.2);
sunlight.position.set(-5, 10, 7);
sunlight.castShadow = true;
sunlight.shadow.mapSize.set(2048, 2048);
scene.add(sunlight);

const fillLight = new THREE.DirectionalLight(0xc3e8ff, 1.3);
fillLight.position.set(5, 5, -5);
scene.add(fillLight);

// ==========================================
// 3. MATERIALS
// ==========================================

const groundMaterial = new THREE.MeshStandardMaterial({
  color: 0x64894c,
  roughness: 1
});

const stemMaterial = new THREE.MeshStandardMaterial({
  color: 0x477b39,
  roughness: 0.8
});

const leafMaterial = new THREE.MeshStandardMaterial({
  color: 0x4f913d,
  roughness: 0.65,
  side: THREE.DoubleSide
});

const petalMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xfffaf0,
  roughness: 0.32,
  metalness: 0,
  transmission: 0.08,
  thickness: 0.35,
  side: THREE.DoubleSide
});

const pollenMaterial = new THREE.MeshStandardMaterial({
  color: 0xf6b92e,
  roughness: 0.6
});

// ==========================================
// 4. GROUND
// ==========================================

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(100, 100),
  groundMaterial
);

ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.08;
ground.receiveShadow = true;
scene.add(ground);

// ==========================================
// 5. MOUNTAINS
// ==========================================

function createMountain(x, z, height, width, color) {
  const geometry = new THREE.ConeGeometry(
    width,
    height,
    5,
    2
  );

  const material = new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness: 1
  });

  const mountain = new THREE.Mesh(geometry, material);
  mountain.position.set(x, height / 2 - 0.05, z);
  mountain.rotation.y = Math.random() * 2;
  scene.add(mountain);

  return mountain;
}

createMountain(-11, -12, 9, 6, 0x7698a4);
createMountain(-4, -14, 7, 5, 0x8eacb1);
createMountain(5, -13, 10, 7, 0x7295a0);
createMountain(13, -12, 8, 6, 0x8ba9a9);

// ==========================================
// 6. CLOUDS
// ==========================================

const clouds = [];

function createCloud(x, y, z, scale) {
  const group = new THREE.Group();

  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1
  });

  for (let i = 0; i < 5; i++) {
    const cloud = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.45 + Math.random() * 0.35,
        12,
        10
      ),
      material
    );

    cloud.position.set(
      (i - 2) * 0.48,
      Math.random() * 0.25,
      Math.random() * 0.25
    );

    group.add(cloud);
  }

  group.position.set(x, y, z);
  group.scale.setScalar(scale);

  scene.add(group);
  clouds.push(group);
}

createCloud(-8, 8, -10, 1.5);
createCloud(3, 9, -12, 1.2);
createCloud(12, 7, -9, 1.4);

// ==========================================
// 7. FLOWER GROUP
// ==========================================

const flower = new THREE.Group();
flower.position.set(0, 0, 0);
scene.add(flower);

// Stem
const stemCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0.02, 1.1, 0),
  new THREE.Vector3(-0.05, 2.4, 0),
  new THREE.Vector3(0.1, 3.4, 0)
]);

const stemGeometry = new THREE.TubeGeometry(
  stemCurve,
  32,
  0.065,
  10,
  false
);

const stem = new THREE.Mesh(stemGeometry, stemMaterial);
stem.castShadow = true;
flower.add(stem);

// ==========================================
// 8. LEAVES
// ==========================================

const leaves = [];

function createLeaf(height, direction, length) {
  const group = new THREE.Group();

  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(
    length * 0.55, 0.35,
    length, 0.12
  );
  shape.quadraticCurveTo(
    length * 0.65, -0.04,
    0, 0
  );

  const geometry = new THREE.ShapeGeometry(shape, 24);

  const mesh = new THREE.Mesh(geometry, leafMaterial);
  mesh.castShadow = true;
  mesh.position.z = 0.01;
  group.add(mesh);

  const vein = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0.025),
      new THREE.Vector3(length, 0.12, 0.025)
    ]),
    new THREE.LineBasicMaterial({ color: 0x9ab96b })
  );

  group.add(vein);

  group.position.set(0, height, 0);
  group.rotation.y = direction;
  group.rotation.x = -0.3;

  flower.add(group);
  leaves.push(group);
}

createLeaf(0.8, 0.2, 1.5);
createLeaf(1.5, 3.1, 1.35);
createLeaf(2.3, -0.7, 1.1);

// ==========================================
// 9. LILY PETALS
// ==========================================

const petalPivots = [];

function createPetalGeometry() {
  const positions = [];
  const uvs = [];
  const indices = [];

  const rows = 24;
  const columns = 16;

  for (let i = 0; i <= rows; i++) {
    const t = i / rows;

    const width =
      Math.sin(Math.PI * Math.pow(t, 0.85)) *
      (0.18 + 0.48 * t);

    for (let j = 0; j <= columns; j++) {
      const u = (j / columns) * 2 - 1;

      const x = width * u;

      const z = t * 1.25;

      const y =
        0.16 * Math.sin(t * Math.PI) +
        0.12 * Math.pow(u, 2) * Math.sin(t * Math.PI);

      positions.push(x, y, z);
      uvs.push(j / columns, t);
    }
  }

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < columns; j++) {
      const a = i * (columns + 1) + j;
      const b = a + columns + 1;

      indices.push(a, b, a + 1);
      indices.push(b, b + 1, a + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );

  geometry.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(uvs, 2)
  );

  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return geometry;
}

const petalGeometry = createPetalGeometry();

for (let i = 0; i < 6; i++) {
  const pivot = new THREE.Group();

  pivot.position.set(0, 3.45, 0);
  pivot.rotation.y = (i / 6) * Math.PI * 2;
  pivot.rotation.x = -1.35;

  const petal = new THREE.Mesh(
    petalGeometry,
    petalMaterial
  );

  petal.castShadow = true;
  petal.receiveShadow = true;

  pivot.add(petal);
  flower.add(pivot);

  petalPivots.push(pivot);
}

// ==========================================
// 10. FLOWER CENTRE
// ==========================================

const centre = new THREE.Mesh(
  new THREE.SphereGeometry(0.16, 24, 16),
  new THREE.MeshStandardMaterial({
    color: 0xe6c36d,
    roughness: 0.65
  })
);

centre.position.set(0, 3.48, 0);
flower.add(centre);

// Stamens
const stamens = [];

for (let i = 0; i < 6; i++) {
  const angle = i / 6 * Math.PI * 2;

  const stamen = new THREE.Group();

  const filament = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.018, 0.026, 0.55, 8
    ),
    new THREE.MeshStandardMaterial({
      color: 0xf0d17b
    })
  );

  filament.position.y = 0.28;
  stamen.add(filament);

  const anther = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 12, 10),
    pollenMaterial
  );

  anther.scale.set(0.8, 1.3, 0.8);
  anther.position.y = 0.57;
  stamen.add(anther);

  stamen.position.set(
    Math.cos(angle) * 0.12,
    3.48,
    Math.sin(angle) * 0.12
  );

  stamen.rotation.z = Math.cos(angle) * 0.28;
  stamen.rotation.x = Math.sin(angle) * 0.28;

  flower.add(stamen);
  stamens.push(stamen);
}

// ==========================================
// 11. GRASS
// ==========================================

const grassBlades = [];

const grassMaterial = new THREE.MeshStandardMaterial({
  color: 0x75a34f,
  side: THREE.DoubleSide
});

const grassGeometry = new THREE.BufferGeometry();

const grassPositions = [];

for (let i = 0; i < 900; i++) {
  const x = (Math.random() - 0.5) * 22;
  const z = (Math.random() - 0.5) * 22;

  if (Math.abs(x) < 1.1 && Math.abs(z) < 1.1) {
    continue;
  }

  const height = 0.2 + Math.random() * 0.5;
  const width = 0.025;

  const base = grassPositions.length / 3;

  grassPositions.push(
    x - width, 0, z,
    x + width, 0, z,
    x, height, z
  );

  grassBlades.push({
    base,
    x,
    z,
    height,
    phase: Math.random() * Math.PI * 2
  });
}

const grassIndices = [];

for (let i = 0; i < grassPositions.length / 3; i += 3) {
  grassIndices.push(i, i + 1, i + 2);
}

grassGeometry.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(grassPositions, 3)
);

grassGeometry.setIndex(grassIndices);
grassGeometry.computeVertexNormals();

const grass = new THREE.Mesh(
  grassGeometry,
  grassMaterial
);

scene.add(grass);

// ==========================================
// 12. POLLEN PARTICLES
// ==========================================

const pollenCount = 260;

const pollenPositions = new Float32Array(pollenCount * 3);
const pollenSpeeds = [];
const pollenPhases = [];

for (let i = 0; i < pollenCount; i++) {
  pollenPositions[i * 3] = 0;
  pollenPositions[i * 3 + 1] = 0;
  pollenPositions[i * 3 + 2] = 0;

  pollenSpeeds.push(0.3 + Math.random() * 0.8);
  pollenPhases.push(Math.random() * Math.PI * 2);
}

const pollenGeometry = new THREE.BufferGeometry();

pollenGeometry.setAttribute(
  'position',
  new THREE.BufferAttribute(pollenPositions, 3)
);

const pollenParticles = new THREE.Points(
  pollenGeometry,
  new THREE.PointsMaterial({
    color: 0xffd65b,
    size: 0.045,
    transparent: true,
    opacity: 0,
    sizeAttenuation: true
  })
);

flower.add(pollenParticles);

// ==========================================
// 13. SMALL FLOWER DETAILS
// ==========================================

const pollenSeeds = [];

for (let i = 0; i < 20; i++) {
  const seed = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 6, 6),
    pollenMaterial
  );

  flower.add(seed);
  pollenSeeds.push(seed);
}

// ==========================================
// 14. BLOOM SYSTEM
// ==========================================

let bloom = 0;
let targetBloom = 0;
let playing = true;
let previousTime = 0;
let elapsed = 0;

const slider = document.getElementById('bloomSlider');
const progressText = document.getElementById('progressText');
const progressFill = document.getElementById('progressFill');

const stageTitle = document.getElementById('stageTitle');
const stageDescription = document.getElementById('stageDescription');

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function setBloom(value) {
  targetBloom = THREE.MathUtils.clamp(value, 0, 1);
  slider.value = Math.round(targetBloom * 100);
}

function updateBloom() {
  bloom = THREE.MathUtils.damp(
    bloom,
    targetBloom,
    3.5,
    0.016
  );

  const open = smoothstep(bloom);

  // Petals unfold individually.
  petalPivots.forEach((pivot, i) => {
    const offset = Math.sin(i * 2.4) * 0.035;

    const closedAngle = -1.35 + offset;
    const openAngle = 0.06 + offset;

    pivot.rotation.x = THREE.MathUtils.lerp(
      closedAngle,
      openAngle,
      open
    );

    pivot.rotation.z =
      Math.sin(elapsed * 0.8 + i) * 0.018 * open;
  });

  // Centre grows into view.
  centre.scale.setScalar(0.15 + open * 0.85);

  stamens.forEach((stamen, i) => {
    stamen.scale.setScalar(0.08 + open * 0.92);
    stamen.rotation.z =
      Math.cos(elapsed + i) * 0.03 * open;
  });

  // Stem growth illusion.
  stem.scale.y = 0.08 + 0.92 * smoothstep(
    THREE.MathUtils.clamp(bloom * 1.7, 0, 1)
  );

  leaves.forEach((leaf, i) => {
    const growth = smoothstep(
      THREE.MathUtils.clamp(bloom * 2.1 - i * 0.15, 0, 1)
    );

    leaf.scale.setScalar(growth);
    leaf.rotation.z =
      Math.sin(elapsed * 0.9 + i) * 0.035 * growth;
  });

  // Pollen becomes visible after petals open.
  pollenParticles.material.opacity = open * 0.9;

  progressText.textContent = Math.round(bloom * 100) + '%';
  progressFill.style.width = (bloom * 100) + '%';

  if (bloom < 0.18) {
    stageTitle.textContent = 'A new beginning';
    stageDescription.textContent =
      'A little bud begins its journey.';
  } else if (bloom < 0.48) {
    stageTitle.textContent = 'Growing towards the light';
    stageDescription.textContent =
      'The stem rises and the leaves unfold.';
  } else if (bloom < 0.82) {
    stageTitle.textContent = 'The first signs of life';
    stageDescription.textContent =
      'The delicate petals begin to open.';
  } else {
    stageTitle.textContent = 'A beautiful lily in bloom';
    stageDescription.textContent =
      'A little world filled with life and light.';
  }
}

slider.addEventListener('input', () => {
  setBloom(Number(slider.value) / 100);
});

document.getElementById('bloomButton').addEventListener(
  'click',
  () => {
    playing = true;
    setBloom(1);
  }
);

document.getElementById('pauseButton').addEventListener(
  'click',
  () => {
    playing = !playing;

    document.getElementById('pauseButton').textContent =
      playing ? 'Ⅱ Pause' : '▶ Resume';
  }
);

document.getElementById('replayButton').addEventListener(
  'click',
  () => {
    playing = true;
    setBloom(0);

    document.getElementById('pauseButton').textContent =
      'Ⅱ Pause';
  }
);

// ==========================================
// 15. POLLEN MOVEMENT
// ==========================================

function updatePollen(time, delta) {
  const positions =
    pollenParticles.geometry.attributes.position.array;

  const open = smoothstep(bloom);

  for (let i = 0; i < pollenCount; i++) {
    const index = i * 3;

    const phase = pollenPhases[i];

    positions[index] +=
      Math.sin(time * 1.3 + phase) * delta * 0.18 * open;

    positions[index + 1] +=
      pollenSpeeds[i] * delta * 0.3 * open;

    positions[index + 2] +=
      Math.cos(time + phase) * delta * 0.15 * open;

    if (positions[index + 1] > 5.8) {
      positions[index] = (Math.random() - 0.5) * 1.2;
      positions[index + 1] = 3.5;
      positions[index + 2] = (Math.random() - 0.5) * 1.2;
    }
  }

  pollenParticles.geometry.attributes.position.needsUpdate = true;
}

// ==========================================
// 16. WIND AND CLOUD MOVEMENT
// ==========================================

function updateEnvironment(time) {
  clouds.forEach((cloud, i) => {
    cloud.position.x += 0.002 + i * 0.0003;

    if (cloud.position.x > 18) {
      cloud.position.x = -18;
    }
  });

  grassBlades.forEach(blade => {
    const pos = grassGeometry.attributes.position.array;
    const movement =
      Math.sin(time * 1.8 + blade.phase) * 0.11;

    const index = blade.base * 3;

    pos[index + 6] = blade.x + movement;
    pos[index + 7] = blade.height;
    pos[index + 8] = blade.z;
  });

  grassGeometry.attributes.position.needsUpdate = true;

  leaves.forEach((leaf, i) => {
    leaf.rotation.y =
      Math.sin(time * 1.2 + i) * 0.045;
  });

  flower.rotation.z = Math.sin(time * 0.7) * 0.012;
}

// ==========================================
// 17. NATURAL AMBIENT AUDIO
// ==========================================

let audioContext = null;
let soundEnabled = false;
let windGain = null;
let birdTimer = null;

function startAudio() {
  if (audioContext) {
    audioContext.resume();
    return;
  }

  audioContext = new (
    window.AudioContext || window.webkitAudioContext
  )();

  // Wind noise.
  const bufferSize = audioContext.sampleRate * 2;
  const buffer = audioContext.createBuffer(
    1,
    bufferSize,
    audioContext.sampleRate
  );

  const data = buffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = audioContext.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;

  const filter = audioContext.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 450;

  windGain = audioContext.createGain();
  windGain.gain.value = 0.018;

  noise.connect(filter);
  filter.connect(windGain);
  windGain.connect(audioContext.destination);

  noise.start();

  // Gentle bird chirps.
  birdTimer = setInterval(() => {
    if (!soundEnabled || !audioContext) return;

    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(
      1600 + Math.random() * 600,
      now
    );

    oscillator.frequency.exponentialRampToValueAtTime(
      2400,
      now + 0.12
    );

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(now);
    oscillator.stop(now + 0.2);
  }, 2300);
}

function stopAudio() {
  if (windGain && audioContext) {
    windGain.gain.setTargetAtTime(
      0,
      audioContext.currentTime,
      0.1
    );
  }
}

document.getElementById('soundButton').addEventListener(
  'click',
  async () => {
    soundEnabled = !soundEnabled;

    if (soundEnabled) {
      startAudio();

      if (audioContext) {
        await audioContext.resume();

        if (windGain) {
          windGain.gain.setTargetAtTime(
            0.018,
            audioContext.currentTime,
            0.2
          );
        }
      }
    } else {
      stopAudio();
    }

    document.getElementById('soundIcon').textContent =
      soundEnabled ? '♫' : '♪';

    document.getElementById('soundLabel').textContent =
      soundEnabled ? 'Sound on' : 'Sound off';
  }
);

// ==========================================
// 18. CAMERA CONTROLS
// ==========================================

document.getElementById('cameraButton').addEventListener(
  'click',
  () => {
    camera.position.set(7, 5.2, 10);
    controls.target.set(0, 3.3, 0);
    controls.update();
  }
);

document.getElementById('fullscreenButton').addEventListener(
  'click',
  async () => {
    try {
      if (!document.fullscreenElement) {
        await document.getElementById('app').requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      console.warn('Fullscreen unavailable:', error);
    }
  }
);

// ==========================================
// 19. RESIZE
// ==========================================

function resize() {
  const width = container.clientWidth;
  const height = container.clientHeight;

  if (!width || !height) return;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
}

window.addEventListener('resize', resize);

// ==========================================
// 20. MAIN ANIMATION LOOP
// ==========================================

function animate(now) {
  requestAnimationFrame(animate);

  const delta = Math.min(
    (now - previousTime) / 1000 || 0,
    0.05
  );

  previousTime = now;

  if (playing) {
    elapsed += delta;
    updateBloom();
  }

  updateEnvironment(elapsed);
  updatePollen(elapsed, delta);

  controls.update();
  renderer.render(scene, camera);
}

// ==========================================
// 21. START
// ==========================================

updateBloom();
resize();

loading.style.display = 'none';

requestAnimationFrame(animate);

console.log('BOTANICA: Lily environment initialized.');
