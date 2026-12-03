
async function startLily() {
  const THREE = await import(
    "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js"
  );

  const $ = id => document.getElementById(id);

  const container = $("scene-container");
  const loading = $("loading");
  const slider = $("bloomSlider");
  const progress = $("progressValue");
  const status = $("statusText");
  const view = $("viewLabel");
  const bloomButton = $("bloomButton");
  const resetButton = $("resetButton");

  if (!container || !slider || !bloomButton || !resetButton) {
    throw new Error("Required Lily interface elements are missing.");
  }

  // ==========================================
  // SCENE AND CAMERA
  // ==========================================

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#91c7e8");
  scene.fog = new THREE.FogExp2("#b1d1d6", 0.009);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 180);
  camera.position.set(0, 3.7, 10.5);
  camera.lookAt(0, 2.0, -3);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance"
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  container.appendChild(renderer.domElement);

  // ==========================================
  // NATURAL LIGHTING
  // ==========================================

  scene.add(new THREE.HemisphereLight(
    0xdcefff,
    0x425c35,
    2.0
  ));

  const sunlight = new THREE.DirectionalLight(
    0xffedce,
    3.1
  );

  sunlight.position.set(-5, 9, 5);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(1024, 1024);
  sunlight.shadow.camera.left = -8;
  sunlight.shadow.camera.right = 8;
  sunlight.shadow.camera.top = 9;
  sunlight.shadow.camera.bottom = -5;
  sunlight.shadow.bias = -0.0002;

  scene.add(sunlight);

  const skyFill = new THREE.DirectionalLight(
    0xb9dcff,
    1.0
  );

  skyFill.position.set(5, 5, -5);
  scene.add(skyFill);

  // ==========================================
  // SKY
  // ==========================================

  const skyGeometry = new THREE.SphereGeometry(100, 32, 20);

  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,

    vertexShader: `
      varying vec3 vDirection;

      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix *
          modelViewMatrix *
          vec4(position, 1.0);
      }
    `,

    fragmentShader: `
      varying vec3 vDirection;

      void main() {
        float h = normalize(vDirection).y;

        vec3 horizon = vec3(0.76, 0.86, 0.89);
        vec3 middle = vec3(0.37, 0.65, 0.85);
        vec3 upper = vec3(0.16, 0.40, 0.68);

        vec3 sky = mix(
          horizon,
          middle,
          smoothstep(-0.12, 0.32, h)
        );

        sky = mix(
          sky,
          upper,
          smoothstep(0.32, 0.9, h)
        );

        gl_FragColor = vec4(sky, 1.0);
      }
    `
  });

  scene.add(new THREE.Mesh(skyGeometry, skyMaterial));

  // ==========================================
  // PROCEDURAL MOUNTAINS
  // ==========================================

  function mountainHeight(x, peak, spread, seed) {
    const distance = Math.abs(x - peak);

    const main = Math.max(
      0,
      1 - distance / spread
    );

    const variation =
      Math.sin(x * 0.38 + seed) * 0.7 +
      Math.sin(x * 0.91 + seed * 2) * 0.3;

    return main * 5.8 + variation * main * 1.2;
  }

  function createMountainLayer(z, color, peaks, opacity = 1) {
    const width = 100;
    const depth = 8;
    const nx = 150;
    const nz = 8;

    const positions = [];
    const colors = [];
    const indices = [];

    const base = new THREE.Color(color);
    const top = base.clone().lerp(
      new THREE.Color("#dce9e6"),
      0.28
    );

    for (let j = 0; j <= nz; j++) {
      const v = j / nz;

      for (let i = 0; i <= nx; i++) {
        const u = i / nx;
        const x = (u - 0.5) * width;

        let height = 0;

        for (const p of peaks) {
          height = Math.max(
            height,
            mountainHeight(x, p[0], p[1], p[2])
          );
        }

        const y = height * (1 - v) + 0.03;
        const worldZ = z - v * depth;

        positions.push(x, y, worldZ);

        const c = base.clone().lerp(
          top,
          THREE.MathUtils.clamp(height / 7, 0, 1) * 0.75
        );

        colors.push(c.r, c.g, c.b);
      }
    }

    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i;
        const b = a + nx + 1;

        indices.push(a, b, a + 1);
        indices.push(b, b + 1, a + 1);
      }
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3)
    );

    geometry.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(colors, 3)
    );

    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 1,
      flatShading: true,
      transparent: opacity < 1,
      opacity,
      side: THREE.DoubleSide
    });

    const mountain = new THREE.Mesh(geometry, material);
    mountain.receiveShadow = true;
    scene.add(mountain);
  }

  createMountainLayer(
    -29,
    "#839eaa",
    [
      [-28, 13, 1],
      [-10, 10, 3],
      [10, 14, 5],
      [31, 11, 8]
    ],
    0.68
  );

  createMountainLayer(
    -20,
    "#718b80",
    [
      [-34, 11, 2],
      [-15, 13, 4],
      [5, 11, 6],
      [28, 13, 9]
    ]
  );

  // ==========================================
  // CLOUDS
  // ==========================================

  const clouds = [];

  const cloudMaterial = new THREE.MeshStandardMaterial({
    color: "#fffefa",
    roughness: 1,
    transparent: true,
    opacity: 0.84
  });

  function createCloud(x, y, z, scale) {
    const cloud = new THREE.Group();

    const pieces = [
      [-0.65, 0, 0, 0.75],
      [0, 0.2, 0, 1],
      [0.65, 0.05, 0, 0.75],
      [0.25, -0.12, 0.1, 0.7]
    ];

    for (const p of pieces) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(p[3], 14, 10),
        cloudMaterial
      );

      puff.position.set(p[0], p[1], p[2]);
      puff.scale.y = 0.58;
      cloud.add(puff);
    }

    cloud.position.set(x, y, z);
    cloud.scale.setScalar(scale);

    scene.add(cloud);
    clouds.push(cloud);
  }

  createCloud(-8, 9, -17, 1.2);
  createCloud(5, 8, -20, 0.85);
  createCloud(12, 10, -28, 1.1);
  createCloud(-14, 7, -25, 0.75);

  // ==========================================
  // MEADOW GROUND
  // ==========================================

  const groundGeometry = new THREE.PlaneGeometry(
    100,
    100,
    80,
    80
  );

  groundGeometry.rotateX(-Math.PI / 2);

  const groundPositions =
    groundGeometry.attributes.position;

  const groundColors = [];

  const groundBase = new THREE.Color("#385f32");
  const groundLight = new THREE.Color("#83a95b");

  for (let i = 0; i < groundPositions.count; i++) {
    const x = groundPositions.getX(i);
    const z = groundPositions.getZ(i);

    const variation =
      Math.sin(x * 0.3) *
      Math.cos(z * 0.23) * 0.5 + 0.5;

    const c = groundBase.clone().lerp(
      groundLight,
      variation * 0.24
    );

    groundColors.push(c.r, c.g, c.b);
  }

  groundGeometry.setAttribute(
    "color",
    new THREE.Float32BufferAttribute(groundColors, 3)
  );

  const ground = new THREE.Mesh(
    groundGeometry,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 1
    })
  );

  ground.position.set(0, -0.04, -12);
  ground.receiveShadow = true;
  scene.add(ground);

  // ==========================================
  // WIND-ANIMATED GRASS
  // ==========================================

  function createGrassGeometry() {
    const positions = [
      -0.055, 0, 0,
       0.055, 0, 0,
       0.025, 0.55, 0,

      -0.055, 0, 0,
       0.025, 0.55, 0,
      -0.025, 0.55, 0
    ];

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3)
    );

    geometry.computeVertexNormals();

    return geometry;
  }

  const grassGeometry = createGrassGeometry();

  const grassMaterial = new THREE.MeshStandardMaterial({
    color: "#719c49",
    side: THREE.DoubleSide,
    roughness: 0.92
  });

  // Wind animation added to the vertex shader.
  grassMaterial.onBeforeCompile = shader => {
    shader.uniforms.uWindTime = { value: 0 };

    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      `
        #include <common>
        uniform float uWindTime;
      `
    );

    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
        #include <begin_vertex>

        float grassHeight = max(position.y, 0.0);

        float windWave = sin(
          uWindTime * 1.6 +
          instanceMatrix[3].x * 0.8 +
          instanceMatrix[3].z * 0.45
        );

        transformed.x +=
          windWave * grassHeight * grassHeight * 0.15;

        transformed.z +=
          cos(uWindTime * 1.2 +
          instanceMatrix[3].x * 0.4) *
          grassHeight * grassHeight * 0.055;
      `
    );

    grassMaterial.userData.shader = shader;
  };

  grassMaterial.customProgramCacheKey = () => "lily-grass-wind-v1";

  const grassCount = 2200;

  const grass = new THREE.InstancedMesh(
    grassGeometry,
    grassMaterial,
    grassCount
  );

  grass.frustumCulled = false;

  const dummy = new THREE.Object3D();
  const grassColor = new THREE.Color();

  for (let i = 0; i < grassCount; i++) {
    const x = (Math.random() - 0.5) * 28;
    const z = (Math.random() - 0.5) * 26;

    dummy.position.set(x, 0, z);

    dummy.rotation.y = Math.random() * Math.PI;

    const scale = 0.55 + Math.random() * 1.15;

    dummy.scale.set(
      scale,
      scale,
      scale
    );

    dummy.updateMatrix();
    grass.setMatrixAt(i, dummy.matrix);

    grassColor.setHSL(
      0.20 + Math.random() * 0.08,
      0.3 + Math.random() * 0.25,
      0.25 + Math.random() * 0.18
    );

    grass.setColorAt(i, grassColor);
  }

  grass.instanceMatrix.needsUpdate = true;

  if (grass.instanceColor) {
    grass.instanceColor.needsUpdate = true;
  }

  scene.add(grass);

  // ==========================================
  // LILY FLOWER
  // ==========================================

  const flower = new THREE.Group();
  flower.position.set(0, 0, 0);
  scene.add(flower);

  const up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const targetQuaternion = new THREE.Quaternion();

  // ==========================================
  // NATURAL PETAL GEOMETRY
  // ==========================================

  function createPetalGeometry(length, width) {
    const positions = [];
    const colors = [];
    const indices = [];

    const rows = 42;
    const cols = 30;

    const base = new THREE.Color("#c5a384");
    const middle = new THREE.Color("#f1e4cf");
    const tip = new THREE.Color("#fff9ec");
    const vein = new THREE.Color("#d8b58e");

    for (let j = 0; j <= rows; j++) {
      const v = j / rows;

      const shape = Math.pow(
        Math.sin(Math.PI * v),
        0.72
      );

      for (let i = 0; i <= cols; i++) {
        const u = i / cols * 2 - 1;
        const edge = Math.abs(u);

        const x = u * width * shape *
          (0.85 + v * 0.15);

        const y = v * length;

        const z =
          0.095 * u * u * shape +
          0.045 * (1 - edge) * shape +
          0.014 * Math.sin(v * Math.PI * 5) * edge;

        positions.push(x, y, z);

        const c = base.clone().lerp(
          middle,
          Math.min(1, v * 2.3)
        );

        c.lerp(
          tip,
          Math.max(0, (v - 0.68) * 2.6)
        );

        c.lerp(
          vein,
          Math.max(0, 1 - edge * 5) *
          (1 - v) * 0.2
        );

        colors.push(c.r, c.g, c.b);
      }
    }

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const a = j * (cols + 1) + i;
        const b = a + cols + 1;

        indices.push(
          a, b, a + 1,
          b, b + 1, a + 1
        );
      }
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3)
    );

    geometry.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(colors, 3)
    );

    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    return geometry;
  }

  const petalMaterial = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.48,
    clearcoat: 0.3,
    clearcoatRoughness: 0.42
  });

  const petals = [];

  function createPetal(angle, length, width, inner, index) {
    const pivot = new THREE.Group();

    pivot.position.y = 2.9;
    pivot.rotation.y = angle;

    const petal = new THREE.Mesh(
      createPetalGeometry(length, width),
      petalMaterial
    );

    petal.castShadow = true;
    petal.receiveShadow = true;

    pivot.add(petal);
    flower.add(pivot);

    petals.push({
      pivot,
      angle,
      inner,
      index
    });
  }

  for (let i = 0; i < 6; i++) {
    createPetal(
      i / 6 * Math.PI * 2,
      1.95,
      0.59,
      false,
      i
    );
  }

  for (let i = 0; i < 3; i++) {
    createPetal(
      i / 3 * Math.PI * 2 + 0.48,
      1.65,
      0.47,
      true,
      i + 6
    );
  }

  // ==========================================
  // GREEN SEPALS
  // ==========================================

  const greenMaterial = new THREE.MeshStandardMaterial({
    color: "#527d3c",
    roughness: 0.7,
    side: THREE.DoubleSide
  });

  for (let i = 0; i < 3; i++) {
    const sepal = new THREE.Group();

    sepal.position.y = 2.85;

    const mesh = new THREE.Mesh(
      createPetalGeometry(1.15, 0.21),
      greenMaterial
    );

    sepal.add(mesh);

    const a = i / 3 * Math.PI * 2;

    const dir = new THREE.Vector3(
      Math.cos(a) * 0.7,
      0.7,
      Math.sin(a) * 0.7
    ).normalize();

    sepal.quaternion.setFromUnitVectors(up, dir);

    flower.add(sepal);
  }

  // ==========================================
  // STEM
  // ==========================================

  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.04, 0.8, 0),
    new THREE.Vector3(-0.035, 1.8, 0.02),
    new THREE.Vector3(0, 2.9, 0)
  ]);

  const stem = new THREE.Mesh(
    new THREE.TubeGeometry(stemCurve, 48, 0.052, 12, false),
    new THREE.MeshStandardMaterial({
      color: "#46713b",
      roughness: 0.7
    })
  );

  stem.castShadow = true;
  flower.add(stem);

  // ==========================================
  // LEAVES
  // ==========================================

  const leaves = [];

  function createLeaf(y, angle, length, width) {
    const group = new THREE.Group();

    group.position.y = y;

    const leafMaterial = new THREE.MeshStandardMaterial({
      color: "#5b8b42",
      roughness: 0.65,
      side: THREE.DoubleSide
    });

    const leaf = new THREE.Mesh(
      createPetalGeometry(length, width),
      leafMaterial
    );

    leaf.castShadow = true;
    group.add(leaf);

    const dir = new THREE.Vector3(
      Math.cos(angle) * 0.9,
      0.28,
      Math.sin(angle) * 0.9
    ).normalize();

    group.quaternion.setFromUnitVectors(up, dir);

    flower.add(group);
    leaves.push({ group, angle });
  }

  createLeaf(0.65, 0.5, 1.5, 0.32);
  createLeaf(1.25, 3.35, 1.3, 0.29);
  createLeaf(1.8, 1.2, 0.95, 0.22);

  // ==========================================
  // GOLDEN FLOWER CENTRE
  // ==========================================

  const heart = new THREE.Group();
  heart.position.y = 2.92;
  flower.add(heart);

  const goldenMaterial = new THREE.MeshStandardMaterial({
    color: "#d7a54e",
    roughness: 0.43,
    metalness: 0.06
  });

  const centre = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 24, 20),
    goldenMaterial
  );

  centre.scale.set(1, 0.7, 1);
  heart.add(centre);

  const stamens = new THREE.Group();
  heart.add(stamens);

  const stamenMaterial = new THREE.MeshStandardMaterial({
    color: "#c99a46",
    roughness: 0.5
  });

  const pollenHeadMaterial = new THREE.MeshStandardMaterial({
    color: "#e6b755",
    roughness: 0.6
  });

  for (let i = 0; i < 6; i++) {
    const angle = i / 6 * Math.PI * 2;

    const x = Math.cos(angle) * 0.11;
    const z = Math.sin(angle) * 0.11;

    const filament = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.018, 0.47, 8),
      stamenMaterial
    );

    filament.position.set(x, 0.23, z);
    stamens.add(filament);

    const anther = new THREE.Mesh(
      new THREE.SphereGeometry(0.052, 14, 12),
      pollenHeadMaterial
    );

    anther.position.set(x * 1.2, 0.47, z * 1.2);
    anther.scale.set(0.8, 1.4, 0.8);

    stamens.add(anther);
  }

  // ==========================================
  // POLLEN DISPERSION SYSTEM
  // ==========================================

  const pollenCount = 260;

  const pollenPositions = new Float32Array(
    pollenCount * 3
  );

  const pollenVelocities = [];
  const pollenActive = new Array(pollenCount).fill(false);

  for (let i = 0; i < pollenCount; i++) {
    pollenPositions[i * 3] = 0;
    pollenPositions[i * 3 + 1] = -100;
    pollenPositions[i * 3 + 2] = 0;

    pollenVelocities.push(new THREE.Vector3());
  }

  const pollenGeometry = new THREE.BufferGeometry();

  pollenGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(pollenPositions, 3)
  );

  const pollenMaterial = new THREE.PointsMaterial({
    color: "#f5cb65",
    size: 0.055,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    sizeAttenuation: true
  });

  const pollen = new THREE.Points(
    pollenGeometry,
    pollenMaterial
  );

  scene.add(pollen);

  function releasePollen() {
    for (let i = 0; i < pollenCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.35 + Math.random() * 1.25;

      pollenActive[i] = true;

      pollenPositions[i * 3] =
        (Math.random() - 0.5) * 0.35;

      pollenPositions[i * 3 + 1] =
        3.35 + Math.random() * 0.35;

      pollenPositions[i * 3 + 2] =
        (Math.random() - 0.5) * 0.35;

      pollenVelocities[i].set(
        Math.cos(angle) * speed * 0.55 + 0.15,
        0.25 + Math.random() * 1.3,
        Math.sin(angle) * speed * 0.55
      );
    }

    pollenGeometry.attributes.position.needsUpdate = true;
  }

  function updatePollen(delta, time) {
    for (let i = 0; i < pollenCount; i++) {
      if (!pollenActive[i]) continue;

      const velocity = pollenVelocities[i];

      velocity.y -= delta * 0.35;

      velocity.x += delta * (
        0.12 + Math.sin(time * 1.1 + i) * 0.06
      );

      velocity.z += delta * (
        Math.sin(time * 0.8 + i * 0.3) * 0.08
      );

      pollenPositions[i * 3] += velocity.x * delta;
      pollenPositions[i * 3 + 1] += velocity.y * delta;
      pollenPositions[i * 3 + 2] += velocity.z * delta;

      if (
        pollenPositions[i * 3 + 1] < 0 ||
        pollenPositions[i * 3 + 1] > 10 ||
        Math.abs(pollenPositions[i * 3]) > 10 ||
        Math.abs(pollenPositions[i * 3 + 2]) > 10
      ) {
        pollenActive[i] = false;
        pollenPositions[i * 3 + 1] = -100;
      }
    }

    pollenGeometry.attributes.position.needsUpdate = true;
  }

  // ==========================================
  // FLOWER BLOOM CONTROL
  // ==========================================

  let targetBloom = 0;
  let currentBloom = 0;
  let pollenReleased = false;

  function setBloom(value) {
    const amount = THREE.MathUtils.clamp(
      Number(value) || 0,
      0,
      100
    );

    targetBloom = amount / 100;
    slider.value = String(amount);

    progress.textContent = `${Math.round(amount)}%`;

    if (amount < 3) {
      status.textContent = "RESTING";
      view.textContent = "01 — CLOSED";
      bloomButton.innerHTML = "<span>✦</span> BLOOM FLOWER";
    } else if (amount < 97) {
      status.textContent = "BLOOMING";
      view.textContent = "02 — UNFOLDING";
      bloomButton.innerHTML = "<span>✦</span> COMPLETE BLOOM";
    } else {
      status.textContent = "FULL BLOOM";
      view.textContent = "03 — FULL BLOOM";
      bloomButton.innerHTML = "<span>✦</span> FULLY BLOOMED";
    }

    if (amount < 5) {
      pollenReleased = false;
    }
  }

  slider.addEventListener("input", event => {
    setBloom(event.target.value);
  });

  bloomButton.addEventListener("click", () => {
    setBloom(100);
  });

  resetButton.addEventListener("click", () => {
    setBloom(0);
    rotationX = 0;
    rotationY = 0;
  });

  // ==========================================
  // WIND AND INTERACTION
  // ==========================================

  let rotationY = 0;
  let rotationX = 0;

  let dragging = false;
  let previousX = 0;
  let previousY = 0;

  const canvas = renderer.domElement;

  canvas.addEventListener("pointerdown", event => {
    dragging = true;
    previousX = event.clientX;
    previousY = event.clientY;

    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener("pointermove", event => {
    if (!dragging) return;

    const dx = event.clientX - previousX;
    const dy = event.clientY - previousY;

    rotationY += dx * 0.008;

    rotationX = THREE.MathUtils.clamp(
      rotationX + dy * 0.004,
      -0.35,
      0.35
    );

    previousX = event.clientX;
    previousY = event.clientY;
  });

  function stopDrag() {
    dragging = false;
  }

  canvas.addEventListener("pointerup", stopDrag);
  canvas.addEventListener("pointercancel", stopDrag);
  canvas.addEventListener("lostpointercapture", stopDrag);

  // ==========================================
  // RESIZING
  // ==========================================

  function resize() {
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  // ==========================================
  // MAIN ANIMATION
  // ==========================================

  const clock = new THREE.Clock();

  let frameId = 0;
  let lastTime = 0;

  function animate(now) {
    frameId = requestAnimationFrame(animate);

    const delta = lastTime === 0
      ? 0.016
      : Math.min((now - lastTime) / 1000, 0.05);

    lastTime = now;

    const time = clock.getElapsedTime();

    // Smooth flower opening.
    currentBloom = THREE.MathUtils.damp(
      currentBloom,
      targetBloom,
      2.2,
      delta
    );

    const bloom = currentBloom;

    // Release pollen when the bloom begins to open.
    if (bloom > 0.18 && !pollenReleased) {
      releasePollen();
      pollenReleased = true;
    }

    // Animate each petal.
    for (const item of petals) {
      const openingAngle = THREE.MathUtils.lerp(
        0.045,
        item.inner ? 1.43 : 1.32,
        bloom
      );

      const radial = Math.sin(openingAngle);

      direction.set(
        Math.cos(item.angle) * radial,
        Math.cos(openingAngle),
        Math.sin(item.angle) * radial
      ).normalize();

      targetQuaternion.setFromUnitVectors(
        up,
        direction
      );

      const breeze = Math.sin(
        time * 1.15 + item.angle
      ) * 0.018 * bloom;

      const twist = new THREE.Quaternion().setFromAxisAngle(
        up,
        breeze
      );

      targetQuaternion.multiply(twist);

      item.pivot.quaternion.slerp(
        targetQuaternion,
        1 - Math.exp(-delta * 4)
      );
    }

    // Subtle flower movement in the wind.
    flower.position.x =
      Math.sin(time * 0.65) * 0.035;

    flower.rotation.z =
      Math.sin(time * 0.9) * 0.012;

    flower.rotation.y = rotationY;
    flower.rotation.x = rotationX;

    // Wind moves the meadow.
    const grassShader = grassMaterial.userData.shader;

    if (grassShader) {
      grassShader.uniforms.uWindTime.value = time;
    }

    // Cloud movement.
    for (const cloud of clouds) {
      cloud.position.x += delta * 0.12;

      if (cloud.position.x > 18) {
        cloud.position.x = -18;
      }
    }

    // Pollen physics.
    updatePollen(delta, time);

    renderer.render(scene, camera);
  }

  frameId = requestAnimationFrame(animate);

  loading.classList.add("hidden");

  // Clean up.
  window.addEventListener("beforeunload", () => {
    cancelAnimationFrame(frameId);
    observer.disconnect();
    renderer.dispose();
  }, { once: true });
}

function showError(error) {
  console.error("LILY ERROR:", error);

  const loading = document.getElementById("loading");

  if (loading) {
    loading.classList.remove("hidden");

    loading.innerHTML = `
      <div class="error-mark">!</div>
      <span>GARDEN INITIALIZATION FAILED</span>
      <small>
        Check your internet connection and browser WebGL2 support.
        Reload the page to try again.
      </small>
    `;
  }
}

startLily().catch(showError);
