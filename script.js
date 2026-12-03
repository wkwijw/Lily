
import * as THREE from "three";

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bcbea);
scene.fog = new THREE.Fog(0x9bcbea, 16, 55);

const camera = new THREE.PerspectiveCamera(
  42,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 3.2, 12.5);
camera.lookAt(0, 2.5, 0);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

document.querySelector("#experience").prepend(renderer.domElement);

// --------------------------------------------------
// LIGHTING
// --------------------------------------------------

scene.add(new THREE.HemisphereLight(0xe7f6ff, 0x526b3e, 2));

const sunlight = new THREE.DirectionalLight(0xfff1d6, 3.2);
sunlight.position.set(-5, 10, 6);
sunlight.castShadow = true;
sunlight.shadow.mapSize.set(1024, 1024);
scene.add(sunlight);

const fillLight = new THREE.DirectionalLight(0xb4dcff, 1.2);
fillLight.position.set(6, 5, -5);
scene.add(fillLight);

// --------------------------------------------------
// MATERIALS
// --------------------------------------------------

const groundMaterial = new THREE.MeshStandardMaterial({
  color: 0x537b43,
  roughness: 1
});

const grassMaterial = new THREE.MeshStandardMaterial({
  color: 0x426e38,
  roughness: 0.95
});

const petalMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xf8e9e6,
  roughness: 0.38,
  metalness: 0,
  side: THREE.DoubleSide,
  clearcoat: 0.25,
  clearcoatRoughness: 0.3
});

const petalBackMaterial = new THREE.MeshStandardMaterial({
  color: 0xdba9b5,
  roughness: 0.6,
  side: THREE.DoubleSide
});

const greenMaterial = new THREE.MeshStandardMaterial({
  color: 0x347243,
  roughness: 0.85
});

// --------------------------------------------------
// GROUND
// --------------------------------------------------

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(100, 100),
  groundMaterial
);

ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.12;
ground.receiveShadow = true;
scene.add(ground);

// --------------------------------------------------
// MOUNTAINS
// --------------------------------------------------

function createMountain(x, height, width, z, color) {
  const geometry = new THREE.ConeGeometry(width, height, 5);
  const material = new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness: 1
  });

  const mountain = new THREE.Mesh(geometry, material);
  mountain.position.set(x, height / 2 - 0.1, z);
  mountain.rotation.y = 0.3;
  scene.add(mountain);

  return mountain;
}

createMountain(-10, 7, 5, -13, 0x7599a9);
createMountain(-5, 5, 4, -12, 0x91b3bd);
createMountain(0, 7.5, 5, -15, 0x779eac);
createMountain(6, 6, 4, -13, 0x91b2bd);
createMountain(11, 8, 5, -14, 0x6f97a8);

// --------------------------------------------------
// CLOUDS
// --------------------------------------------------

const clouds = [];

function createCloud(x, y, z, scale) {
  const group = new THREE.Group();

  const cloudMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1
  });

  for (let i = 0; i < 7; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 12, 10),
      cloudMaterial
    );

    puff.position.set(
      (Math.random() - 0.5) * 2.2,
      Math.random() * 0.55,
      (Math.random() - 0.5) * 0.5
    );

    puff.scale.set(
      1.4,
      0.75 + Math.random() * 0.3,
      0.8
    );

    group.add(puff);
  }

  group.position.set(x, y, z);
  group.scale.setScalar(scale);
  scene.add(group);
  clouds.push(group);
}

createCloud(-7, 8, -10, 1.1);
createCloud(2, 9, -12, 0.8);
createCloud(8, 7.8, -11, 1.2);

// --------------------------------------------------
// STEM
// --------------------------------------------------

function createStem() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.08, 0.8, 0),
    new THREE.Vector3(0.03, 1.8, 0),
    new THREE.Vector3(0.1, 3, 0)
  ]);

  const geometry = new THREE.TubeGeometry(curve, 32, 0.065, 8, false);
  const stem = new THREE.Mesh(geometry, greenMaterial);
  stem.castShadow = true;
  scene.add(stem);
}

// --------------------------------------------------
// LILY LEAVES
// --------------------------------------------------

const leaves = [];

function createLeaf(angle, length, height, width) {
  const group = new THREE.Group();

  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(width * 0.55, height * 0.6, width, height);
  shape.quadraticCurveTo(width * 0.2, height * 1.25, -width, height * 0.55);
  shape.quadraticCurveTo(-width * 0.3, height * 0.15, 0, 0);

  const geometry = new THREE.ShapeGeometry(shape, 16);
  const leaf = new THREE.Mesh(geometry, greenMaterial);
  leaf.scale.set(1, length, 1);
  leaf.rotation.x = -Math.PI / 2;
  leaf.rotation.z = angle;
  leaf.position.y = 0.5;
  leaf.castShadow = true;

  group.add(leaf);

  group.position.set(0, 0.35, 0);
  scene.add(group);
  leaves.push({ group, angle });
}

createLeaf(-0.9, 1.5, 0.8, 0.5);
createLeaf(1.4, 1.2, 0.7, 0.45);
createLeaf(2.7, 1.3, 0.7, 0.4);

createStem();

// --------------------------------------------------
// FLOWER PETAL GEOMETRY
// --------------------------------------------------

function createPetalGeometry() {
  const vertices = [];
  const indices = [];
  const uvs = [];

  const rows = 24;
  const columns = 12;

  for (let i = 0; i <= rows; i++) {
    const v = i / rows;

    for (let j = 0; j <= columns; j++) {
      const u = j / columns;
      const angle = (u - 0.5) * Math.PI;

      const width = Math.sin(Math.PI * v) * 0.62 + 0.035;
      const x = Math.sin(angle) * width;

      const y = v * 2.1;

      const z =
        Math.sin(v * Math.PI) * 0.25 +
        Math.cos(angle) * 0.12 * v;

      vertices.push(x, y, z);
      uvs.push(u, v);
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
    "position",
    new THREE.Float32BufferAttribute(vertices, 3)
  );
  geometry.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute(uvs, 2)
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return geometry;
}

const flower = new THREE.Group();
flower.position.set(0, 3, 0);
scene.add(flower);

const petalGeometry = createPetalGeometry();
const petals = [];
const petalMeshes = [];

for (let i = 0; i < 6; i++) {
  const pivot = new THREE.Group();

  const mesh = new THREE.Mesh(
    petalGeometry,
    [petalMaterial, petalBackMaterial]
  );

  mesh.position.y = 0;
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  pivot.add(mesh);
  pivot.rotation.y = (i / 6) * Math.PI * 2;

  flower.add(pivot);

  petals.push(pivot);
  petalMeshes.push(mesh);
}

// --------------------------------------------------
// FLOWER CENTRE
// --------------------------------------------------

const centre = new THREE.Mesh(
  new THREE.SphereGeometry(0.32, 24, 20),
  new THREE.MeshStandardMaterial({
    color: 0xe9a92c,
    roughness: 0.65
  })
);

centre.scale.set(1, 0.7, 1);
centre.position.set(0, 0.14, 0);
flower.add(centre);

const stamens = [];

for (let i = 0; i < 7; i++) {
  const angle = (i / 7) * Math.PI * 2;

  const group = new THREE.Group();

  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.035, 0.65, 8),
    new THREE.MeshStandardMaterial({ color: 0xd5a53a })
  );

  rod.position.y = 0.35;
  group.add(rod);

  const anther = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0xdba32e,
      roughness: 0.85
    })
  );

  anther.scale.set(0.7, 1.5, 0.7);
  anther.position.y = 0.7;
  group.add(anther);

  group.position.set(
    Math.cos(angle) * 0.19,
    0.2,
    Math.sin(angle) * 0.19
  );

  flower.add(group);
  stamens.push(group);
}

// --------------------------------------------------
// GRASS
// --------------------------------------------------

const grassBlades = [];

for (let i = 0; i < 380; i++) {
  const blade = new THREE.Mesh(
    new THREE.ConeGeometry(
      0.045 + Math.random() * 0.04,
      0.45 + Math.random() * 0.65,
      4
    ),
    grassMaterial
  );

  const x = (Math.random() - 0.5) * 20;
  const z = (Math.random() - 0.5) * 13;

  blade.position.set(x, 0.2, z);
  blade.rotation.z = (Math.random() - 0.5) * 0.5;
  blade.rotation.x = (Math.random() - 0.5) * 0.5;
  blade.castShadow = true;

  scene.add(blade);

  grassBlades.push({
    blade,
    initialRotation: blade.rotation.z,
    phase: Math.random() * Math.PI * 2
  });
}

// --------------------------------------------------
// POLLEN PARTICLES
// --------------------------------------------------

const pollenCount = 420;
const pollenGeometry = new THREE.BufferGeometry();
const pollenPositions = new Float32Array(pollenCount * 3);
const pollenData = [];

for (let i = 0; i < pollenCount; i++) {
  pollenPositions[i * 3] = (Math.random() - 0.5) * 7;
  pollenPositions[i * 3 + 1] = Math.random() * 5;
  pollenPositions[i * 3 + 2] = (Math.random() - 0.5) * 6;

  pollenData.push({
    x: pollenPositions[i * 3],
    y: pollenPositions[i * 3 + 1],
    z: pollenPositions[i * 3 + 2],
    speed: 0.15 + Math.random() * 0.45,
    phase: Math.random() * Math.PI * 2
  });
}

pollenGeometry.setAttribute(
  "position",
  new THREE.BufferAttribute(pollenPositions, 3)
);

const pollenMaterial = new THREE.PointsMaterial({
  color: 0xf5cb61,
  size: 0.055,
  transparent: true,
  opacity: 0.9,
  sizeAttenuation: true
});

const pollen = new THREE.Points(pollenGeometry, pollenMaterial);
scene.add(pollen);

// --------------------------------------------------
// SMALL FLOATING POLLEN NEAR FLOWER
// --------------------------------------------------

const flecks = [];

for (let i = 0; i < 55; i++) {
  const fleck = new THREE.Mesh(
    new THREE.SphereGeometry(0.025, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xffd46d })
  );

  fleck.position.set(
    (Math.random() - 0.5) * 1.5,
    3 + Math.random() * 1.5,
    (Math.random() - 0.5) * 1.5
  );

  scene.add(fleck);

  flecks.push({
    mesh: fleck,
    phase: Math.random() * Math.PI * 2
  });
}

// --------------------------------------------------
// CONTROLS
// --------------------------------------------------

const windButton = document.querySelector("#windButton");
const soundButton = document.querySelector("#soundButton");
const pauseButton = document.querySelector("#pauseButton");
const pollenSlider = document.querySelector("#pollenSlider");
const windValue = document.querySelector("#windValue");

let windEnabled = true;
let paused = false;
let windStrength = 0.45;

windButton.addEventListener("click", () => {
  windEnabled = !windEnabled;
  windButton.textContent = windEnabled ? "Wind: On" : "Wind: Off";
});

pollenSlider.addEventListener("input", () => {
  windStrength = Number(pollenSlider.value) / 100;

  windValue.textContent =
    windStrength < 0.25 ? "Gentle breeze" :
    windStrength < 0.7 ? "Natural breeze" :
    "Strong breeze";
});

pauseButton.addEventListener("click", () => {
  paused = !paused;
  pauseButton.textContent = paused ? "Play" : "Pause";
});

// --------------------------------------------------
// PROCEDURAL NATURE AUDIO
// --------------------------------------------------

let audioContext = null;
let audioEnabled = false;
let windGain = null;
let noiseSource = null;
let nextBirdTime = 0;

async function startNatureAudio() {
  if (!audioContext) {
    audioContext = new AudioContext();

    const buffer = audioContext.createBuffer(
      1,
      audioContext.sampleRate * 3,
      audioContext.sampleRate
    );

    const data = buffer.getChannelData(0);

    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    noiseSource = audioContext.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    const filter = audioContext.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 450;

    const modulation = audioContext.createOscillator();
    const modulationGain = audioContext.createGain();
    modulation.frequency.value = 0.16;
    modulationGain.gain.value = 130;

    modulation.connect(modulationGain);
    modulationGain.connect(filter.frequency);

    windGain = audioContext.createGain();
    windGain.gain.value = 0.025;

    noiseSource.connect(filter);
    filter.connect(windGain);
    windGain.connect(audioContext.destination);

    noiseSource.start();
    modulation.start();
  }

  await audioContext.resume();

  audioEnabled = audioContext.state === "running";
  soundButton.textContent = audioEnabled ? "♫ Sound on" : "♫ Sound off";
}

function playBirdChirp() {
  if (!audioEnabled || !audioContext) return;

  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = "sine";

  oscillator.frequency.setValueAtTime(
    1800 + Math.random() * 600,
    now
  );

  oscillator.frequency.exponentialRampToValueAtTime(
    2600,
    now + 0.12
  );

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.025, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

  oscillator.connect(gain);
  gain.connect(audioContext.destination);

  oscillator.start(now);
  oscillator.stop(now + 0.22);
}

soundButton.addEventListener("click", async () => {
  try {
    if (!audioEnabled) {
      await startNatureAudio();
    } else {
      audioEnabled = false;
      await audioContext.suspend();
      soundButton.textContent = "♫ Sound off";
    }
  } catch (error) {
    console.error("Audio could not start:", error);
    soundButton.textContent = "Audio unavailable";
  }
});

// --------------------------------------------------
// INTERACTION
// --------------------------------------------------

let pointerX = 0;
let pointerY = 0;

window.addEventListener("pointermove", (event) => {
  pointerX = (event.clientX / window.innerWidth - 0.5) * 2;
  pointerY = (event.clientY / window.innerHeight - 0.5) * 2;
});

// --------------------------------------------------
// ANIMATION
// --------------------------------------------------

const clock = new THREE.Clock();

const bloomDuration = 7;
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);

  if (paused) {
    renderer.render(scene, camera);
    return;
  }

  const delta = Math.min(clock.getDelta(), 0.05);
  elapsed += delta;

  const t = elapsed;
  const wind = windEnabled ? windStrength : 0;

  // Smooth bloom progression
  const progress = THREE.MathUtils.clamp(t / bloomDuration, 0, 1);
  const bloomEase = progress * progress * (3 - 2 * progress);

  // Open the petals gradually
  petals.forEach((petal, i) => {
    const spread = -1.25 + bloomEase * 1.05;

    petal.rotation.x = spread + Math.sin(t * 0.5 + i) * 0.025 * bloomEase;
    petal.rotation.z = Math.sin(t * 0.6 + i * 2) * 0.035 * bloomEase;

    const scale = THREE.MathUtils.lerp(0.08, 1, bloomEase);
    petalMeshes[i].scale.setScalar(scale);
  });

  // Gentle flower movement
  flower.rotation.z = Math.sin(t * 0.7) * 0.035 * wind;
  flower.rotation.x = Math.sin(t * 0.45) * 0.025 * wind;

  // Stamens move subtly
  stamens.forEach((stamen, i) => {
    stamen.rotation.z = Math.sin(t * 1.2 + i) * 0.035 * wind;
  });

  // Leaves respond to wind
  leaves.forEach((leaf, i) => {
    leaf.group.rotation.z =
      Math.sin(t * 0.8 + i * 2) * 0.09 * wind;
  });

  // Grass movement
  grassBlades.forEach((item) => {
    item.blade.rotation.z =
      item.initialRotation +
      Math.sin(t * 1.8 + item.phase) * 0.16 * wind;

    item.blade.rotation.x =
      Math.cos(t * 1.4 + item.phase) * 0.1 * wind;
  });

  // Clouds drift
  clouds.forEach((cloud, i) => {
    cloud.position.x += delta * (0.06 + i * 0.01);

    if (cloud.position.x > 15) {
      cloud.position.x = -15;
    }
  });

  // Pollen drifts in the wind
  const positions = pollen.geometry.attributes.position.array;

  for (let i = 0; i < pollenCount; i++) {
    const p = pollenData[i];

    p.x += delta * (p.speed * 0.55 + wind * 0.9);
    p.y += Math.sin(t * 1.5 + p.phase) * delta * 0.12;
    p.z += Math.cos(t + p.phase) * delta * 0.1;

    if (p.x > 5) {
      p.x = -3 + Math.random() * 1.5;
      p.y = 2.5 + Math.random() * 2;
      p.z = (Math.random() - 0.5) * 4;
    }

    positions[i * 3] = p.x;
    positions[i * 3 + 1] = p.y;
    positions[i * 3 + 2] = p.z;
  }

  pollen.geometry.attributes.position.needsUpdate = true;
  pollenMaterial.opacity = 0.45 + wind * 0.45;

  // Tiny pollen particles float around the flower
  flecks.forEach((item) => {
    item.mesh.position.x +=
      Math.sin(t + item.phase) * delta * 0.13 +
      delta * wind * 0.15;

    item.mesh.position.y +=
      Math.cos(t * 1.2 + item.phase) * delta * 0.1;

    item.mesh.position.z +=
      Math.sin(t * 0.8 + item.phase) * delta * 0.08;
  });

  // Audio ambience
  if (audioEnabled && t > nextBirdTime) {
    playBirdChirp();
    nextBirdTime = t + 4 + Math.random() * 5;
  }

  // Subtle camera movement
  camera.position.x += (pointerX * 0.35 - camera.position.x * 0.02) * delta;
  camera.position.y += ((3.2 - pointerY * 0.15) - camera.position.y) * delta * 0.35;
  camera.lookAt(0, 2.5, 0);

  renderer.render(scene, camera);
}

// --------------------------------------------------
// RESIZE
// --------------------------------------------------

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
});

// --------------------------------------------------
// START
// --------------------------------------------------

animate();

window.addEventListener("load", () => {
  setTimeout(() => {
    document.querySelector("#loading").classList.add("hidden");
  }, 700);
});
