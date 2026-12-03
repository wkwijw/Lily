
import * as THREE from "three";

const host = document.querySelector("#experience");
const loading = document.querySelector("#loading");
const windButton = document.querySelector("#windButton");
const pauseButton = document.querySelector("#pauseButton");
const pollenSlider = document.querySelector("#pollenSlider");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb8d8e7);
scene.fog = new THREE.FogExp2(0xc5dfe5, 0.012);

const camera = new THREE.PerspectiveCamera(
  38, innerWidth / innerHeight, 0.1, 180
);
camera.position.set(0, 4.1, 17.8);
camera.lookAt(0, 3.4, 0);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false,
  powerPreference: "high-performance"
});

renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

host.prepend(renderer.domElement);

// LIGHTING
scene.add(new THREE.HemisphereLight(0xe9f7ff, 0x647b50, 2));

const sun = new THREE.DirectionalLight(0xfff0d5, 3);
sun.position.set(-7, 12, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

const material = (color, roughness = 0.85) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness,
    side: THREE.DoubleSide
  });

// ENVIRONMENT
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(150, 150),
  material(0x52734a)
);

ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.15;
ground.receiveShadow = true;
scene.add(ground);

const sky = new THREE.Mesh(
  new THREE.SphereGeometry(90, 32, 18),
  new THREE.MeshBasicMaterial({
    color: 0xb8d8e7,
    side: THREE.BackSide
  })
);

sky.position.y = 18;
scene.add(sky);

// MOUNTAINS
function mountainLayer(z, baseY, color, peaks, width) {
  const points = [new THREE.Vector2(-width, baseY)];

  for (let i = 0; i < peaks; i++) {
    const x = -width + (i + 0.5) * (2 * width / peaks);
    const h = baseY + 2.2 + Math.random() * 3.5;

    points.push(new THREE.Vector2(x, h));
    points.push(
      new THREE.Vector2(
        x + width / peaks * 0.5,
        baseY + Math.random()
      )
    );
  }

  points.push(
    new THREE.Vector2(width, baseY),
    new THREE.Vector2(-width, baseY)
  );

  const shape = new THREE.Shape(points);

  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide
    })
  );

  mesh.position.z = z;
  scene.add(mesh);
}

mountainLayer(-34, 0.2, 0x91b7c1, 12, 55);
mountainLayer(-27, -0.1, 0x739e9b, 15, 55);
mountainLayer(-20, -0.4, 0x527e70, 18, 55);

// CLOUDS
const clouds = [];

const cloudMaterial = new THREE.MeshStandardMaterial({
  color: 0xf5fbf5,
  roughness: 1,
  transparent: true,
  opacity: 0.78
});

for (let i = 0; i < 7; i++) {
  const cloud = new THREE.Group();

  for (let j = 0; j < 5; j++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.65 + Math.random() * 0.45,
        12,
        9
      ),
      cloudMaterial
    );

    puff.position.set(
      (j - 2) * 0.65,
      Math.random() * 0.35,
      Math.random() * 0.35
    );

    puff.scale.y = 0.55;
    cloud.add(puff);
  }

  cloud.position.set(
    -17 + i * 6,
    9 + Math.random() * 3,
    -25
  );

  scene.add(cloud);
  clouds.push(cloud);
}

// STEM
function tubeFrom(points, radius, mat, segments = 40) {
  const curve = new THREE.CatmullRomCurve3(points);

  const mesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, segments, radius, 8, false),
    mat
  );

  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);

  return mesh;
}

const stemPoints = [];

for (let i = 0; i <= 12; i++) {
  const t = i / 12;

  stemPoints.push(
    new THREE.Vector3(
      0.22 * Math.sin(t * 1.6),
      0.12 + t * 4.55,
      0.12 * Math.sin(t * 2.4)
    )
  );
}

tubeFrom(stemPoints, 0.075, material(0x477d45), 50);

// LILY FLOWER
const flower = new THREE.Group();
flower.position.set(0.22, 4.55, 0);
scene.add(flower);

function makePetalGeometry(length, width, cup, twist) {
  const vertices = [];
  const indices = [];
  const uvs = [];

  const rows = 32;
  const cols = 20;

  for (let i = 0; i <= rows; i++) {
    const v = i / rows;

    const taper = Math.pow(
      Math.sin(Math.PI * (0.08 + v * 0.92)),
      0.58
    ) * (0.82 + 0.18 * v);

    for (let j = 0; j <= cols; j++) {
      const u = j / cols * 2 - 1;
      const w = width * taper *
        (1 - 0.18 * Math.pow(Math.abs(u), 2));

      const x = u * w;
      const y = v * length;
      const z =
        cup * u * u +
        0.12 * Math.sin(v * Math.PI) * (1 - u * u) +
        twist * u * v;

      vertices.push(x, y, z);
      uvs.push(j / cols, v);

      if (i < rows && j < cols) {
        const a = i * (cols + 1) + j;
        const b = a + cols + 1;

        indices.push(a, b, a + 1);
        indices.push(b, b + 1, a + 1);
      }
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

const petalMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xfff4ee,
  roughness: 0.42,
  side: THREE.DoubleSide,
  clearcoat: 0.22,
  clearcoatRoughness: 0.5,
  sheen: 0.45,
  sheenColor: 0xf4a6ad
});

const petals = [];

for (let i = 0; i < 6; i++) {
  const pivot = new THREE.Group();

  pivot.rotation.y = i * Math.PI / 3 + 0.16;
  pivot.rotation.x = -0.34 + (i % 2) * 0.13;

  const mesh = new THREE.Mesh(
    makePetalGeometry(
      2,
      0.56,
      0.3,
      (i % 2 ? 1 : -1) * 0.13
    ),
    petalMaterial.clone()
  );

  mesh.material.color.setHSL(
    0.985 + (i % 3) * 0.008,
    0.28,
    0.91 - (i % 2) * 0.025
  );

  mesh.position.y = -0.16;
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  pivot.add(mesh);
  flower.add(pivot);
  petals.push(pivot);

  // PETAL VEINS
  const veinMaterial = new THREE.MeshBasicMaterial({
    color: 0xe7b7b7,
    transparent: true,
    opacity: 0.26
  });

  for (let k = -2; k <= 2; k++) {
    const points = [];

    for (let n = 0; n <= 12; n++) {
      const v = 0.08 + n / 12 * 0.82;

      const taper = Math.pow(
        Math.sin(Math.PI * (0.08 + v * 0.92)),
        0.58
      ) * 0.82;

      const u = k * 0.12 * (0.4 + v);

      points.push(
        new THREE.Vector3(
          u * 0.56 * taper,
          v * 2,
          0.3 * u * u + 0.008
        )
      );
    }

    const vein = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points),
        18,
        0.0045,
        4
      ),
      veinMaterial
    );

    mesh.add(vein);
  }
}

// FLOWER CENTER
const center = new THREE.Mesh(
  new THREE.SphereGeometry(0.22, 24, 16),
  material(0xe9c56a, 0.48)
);

center.scale.set(1, 0.45, 1);
center.position.y = 0.02;
flower.add(center);

// STAMENS AND ANTHERS
const stamenMaterial = material(0xe9d4a1, 0.48);
const antherMaterial = new THREE.MeshStandardMaterial({
  color: 0xd99a32,
  roughness: 0.7
});

for (let i = 0; i < 6; i++) {
  const angle = i * Math.PI / 3;

  const end = new THREE.Vector3(
    Math.cos(angle) * 0.72,
    0.42 + (i % 2) * 0.08,
    Math.sin(angle) * 0.72
  );

  const filament = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.026, end.length(), 8),
    stamenMaterial
  );

  filament.position.copy(end.clone().multiplyScalar(0.5));
  filament.position.y += 0.02;

  filament.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    end.clone().normalize()
  );

  flower.add(filament);

  const anther = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.075, 0.16, 4, 8),
    antherMaterial
  );

  anther.position.copy(end);
  anther.rotation.z = -0.35;
  flower.add(anther);
}

// LEAVES
const leaves = [];

function createLeaf(angle, height, length, width) {
  const group = new THREE.Group();

  group.position.set(0, height, 0);
  group.rotation.y = angle;

  const vertices = [];
  const indices = [];

  const rows = 24;
  const cols = 8;

  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const w = width * Math.pow(Math.sin(Math.PI * t), 0.8);

    for (let j = 0; j <= cols; j++) {
      const u = j / cols * 2 - 1;

      vertices.push(
        u * w,
        t * length,
        0.13 * Math.sin(t * Math.PI) + 0.1 * u * u
      );

      if (i < rows && j < cols) {
        const a = i * (cols + 1) + j;
        const b = a + cols + 1;

        indices.push(a, a + 1, b);
        indices.push(a + 1, b + 1, b);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3)
  );

  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const leaf = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      color: 0x4f8a4b,
      roughness: 0.76,
      side: THREE.DoubleSide
    })
  );

  leaf.castShadow = true;
  group.add(leaf);

  const ribPoints = [
    new THREE.Vector3(0, 0, 0.025),
    new THREE.Vector3(0, length * 0.5, 0.15),
    new THREE.Vector3(0, length, 0.01)
  ];

  group.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(ribPoints),
        20,
        0.012,
        5
      ),
      material(0x8eae63)
    )
  );

  scene.add(group);
  leaves.push(group);
}

createLeaf(-1, 0.75, 2.8, 0.48);
createLeaf(1, 1.15, 2.35, 0.43);
createLeaf(2.55, 0.5, 2, 0.36);

// GRASS
const grass = [];

const grassMaterials = [
  material(0x648b4b),
  material(0x78994f),
  material(0x456f45),
  material(0x8a9d5b)
];

for (let i = 0; i < 330; i++) {
  const x = (Math.random() - 0.5) * 31;
  const z = 2 + Math.random() * 13;
  const h = 0.35 + Math.random() * 1.3;

  const blade = new THREE.Mesh(
    new THREE.ConeGeometry(0.07, h, 4),
    grassMaterials[i % grassMaterials.length]
  );

  blade.position.set(x, h / 2 - 0.1, z);
  blade.rotation.z = (Math.random() - 0.5) * 0.35;

  scene.add(blade);

  grass.push({
    blade,
    phase: Math.random() * Math.PI * 2,
    strength: 0.05 + Math.random() * 0.16
  });
}

// FLOATING POLLEN
const pollenCount = 420;
const pollenPositions = new Float32Array(pollenCount * 3);
const pollenData = [];

for (let i = 0; i < pollenCount; i++) {
  const x = (Math.random() - 0.5) * 15;
  const y = Math.random() * 8;
  const z = Math.random() * 9 - 2;

  pollenPositions.set([x, y, z], i * 3);

  pollenData.push({
    x, y, z,
    phase: Math.random() * 10,
    speed: 0.25 + Math.random() * 0.65
  });
}

const pollenGeometry = new THREE.BufferGeometry();

pollenGeometry.setAttribute(
  "position",
  new THREE.BufferAttribute(pollenPositions, 3)
);

const pollenMaterial = new THREE.PointsMaterial({
  color: 0xf5d47c,
  size: 0.045,
  transparent: true,
  opacity: 0.9,
  sizeAttenuation: true,
  depthWrite: false
});

const pollen = new THREE.Points(
  pollenGeometry,
  pollenMaterial
);

scene.add(pollen);

// CLOSER POLLEN FLECKS
const flecks = [];

for (let i = 0; i < 28; i++) {
  const fleck = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 7, 6),
    new THREE.MeshBasicMaterial({
      color: 0xf7d98b,
      transparent: true,
      opacity: 0.72
    })
  );

  fleck.position.set(
    (Math.random() - 0.5) * 9,
    Math.random() * 7,
    1 + Math.random() * 4
  );

  scene.add(fleck);

  flecks.push({
    mesh: fleck,
    phase: Math.random() * 8,
    speed: 0.35 + Math.random() * 0.45
  });
}

// INTERACTION
let windEnabled = true;
let paused = false;
let pollenAmount = 1;
let pointerX = 0;
let pointerY = 0;
let breeze = 0;

const clock = new THREE.Clock();

windButton.addEventListener("click", () => {
  windEnabled = !windEnabled;

  windButton.setAttribute("aria-pressed", String(windEnabled));

  windButton.querySelector("span:last-child").textContent =
    windEnabled ? "Wind on" : "Wind off";
});

pauseButton.addEventListener("click", () => {
  paused = !paused;

  pauseButton.setAttribute("aria-pressed", String(paused));

  pauseButton.querySelector("span:last-child").textContent =
    paused ? "Play" : "Pause";
});

pollenSlider.addEventListener("input", event => {
  pollenAmount = Number(event.target.value);
  pollen.visible = pollenAmount > 0;

  flecks.forEach(f => {
    f.mesh.visible = pollenAmount > 0;
  });
});

function updatePointer(x, y) {
  pointerX = (x / innerWidth - 0.5) * 2;
  pointerY = (y / innerHeight - 0.5) * 2;
}

addEventListener("pointermove", event => {
  updatePointer(event.clientX, event.clientY);
}, { passive: true });

// ANIMATION
function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.04);

  if (!paused) {
    const t = clock.elapsedTime;

    const breezeTarget = windEnabled
      ? 0.65 + Math.sin(t * 0.35) * 0.2 + pointerX * 0.22
      : 0;

    breeze += (breezeTarget - breeze) *
      Math.min(1, dt * 1.8);

    flower.rotation.z =
      Math.sin(t * 0.8) * 0.025 * breeze +
      pointerX * 0.012;

    flower.rotation.x = Math.sin(t * 0.55) * 0.018;

    petals.forEach((petal, i) => {
      petal.rotation.z =
        Math.sin(t * 0.65 + i) * 0.012 * breeze;
    });

    leaves.forEach((leaf, i) => {
      leaf.rotation.z =
        Math.sin(t * 0.7 + i * 1.7) * 0.045 * breeze;

      leaf.rotation.x =
        Math.sin(t * 0.48 + i) * 0.025 * breeze;
    });

    grass.forEach(g => {
      g.blade.rotation.z =
        Math.sin(t * 1.25 + g.phase) *
        g.strength * breeze;
    });

    clouds.forEach((cloud, i) => {
      cloud.position.x += dt * (0.12 + i * 0.008);

      if (cloud.position.x > 22) {
        cloud.position.x = -22;
      }
    });

    // POLLEN PHYSICS
    const positions = pollenGeometry.attributes.position.array;

    pollenData.forEach((p, i) => {
      p.x += dt * (0.18 + breeze * 0.45) *
        p.speed * pollenAmount;

      p.y += Math.sin(t * 0.8 + p.phase) * dt * 0.12 +
        dt * 0.025;

      p.z += Math.cos(t * 0.5 + p.phase) * dt * 0.04;

      if (p.x > 9) {
        p.x = -9 - Math.random() * 2;
        p.y = Math.random() * 7;
      }

      if (p.y > 8.5) p.y = 0.2;

      positions[i * 3] = p.x;
      positions[i * 3 + 1] = p.y;
      positions[i * 3 + 2] = p.z;
    });

    pollenGeometry.attributes.position.needsUpdate = true;

    flecks.forEach(f => {
      f.mesh.position.x +=
        dt * f.speed * (0.25 + breeze);

      f.mesh.position.y +=
        Math.sin(t + f.phase) * dt * 0.18;

      f.mesh.position.z +=
        Math.cos(t * 0.4 + f.phase) * dt * 0.04;

      if (f.mesh.position.x > 7) {
        f.mesh.position.x = -7;
      }
    });

    camera.position.x +=
      (pointerX * 0.38 - camera.position.x * 0.02) * dt;

    camera.position.y +=
      ((4.1 - pointerY * 0.16) - camera.position.y) *
      dt * 0.4;

    camera.lookAt(pointerX * 0.12, 3.4, 0);
  }

  renderer.render(scene, camera);
}

animate();

// RESPONSIVE
addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;

  camera.position.z = innerWidth < 650 ? 20.5 : 17.8;

  camera.updateProjectionMatrix();

  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
});

setTimeout(() => {
  loading.classList.add("done");
}, 700);
