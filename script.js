
async function startLilyExperience() {

  // Load the pinned Three.js module.
  const THREE = await import(
    'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js'
  );

  // ==========================================
  // INTERFACE ELEMENTS
  // ==========================================

  const container = document.getElementById('scene-container');
  const loading = document.getElementById('loading');
  const slider = document.getElementById('bloomSlider');
  const progressValue = document.getElementById('progressValue');
  const statusText = document.getElementById('statusText');
  const viewLabel = document.getElementById('viewLabel');
  const bloomButton = document.getElementById('bloomButton');
  const resetButton = document.getElementById('resetButton');

  if (
    !container ||
    !loading ||
    !slider ||
    !progressValue ||
    !statusText ||
    !viewLabel ||
    !bloomButton ||
    !resetButton
  ) {
    throw new Error(
      'A required Lily interface element is missing. Check index.html.'
    );
  }

  // ==========================================
  // STATE
  // ==========================================

  let targetBloom = 0;
  let currentBloom = 0;

  let rotationY = 0;
  let rotationX = 0;

  let dragging = false;

  let previousX = 0;
  let previousY = 0;

  let lastFrameTime = 0;
  let frameId = 0;

  // ==========================================
  // SCENE AND CAMERA
  // ==========================================

  const scene = new THREE.Scene();

  scene.background = new THREE.Color('#08110b');

  scene.fog = new THREE.FogExp2(
    '#08110b',
    0.027
  );

  const camera = new THREE.PerspectiveCamera(
    34,
    1,
    0.1,
    100
  );

  camera.position.set(0, 4.0, 10.6);

  camera.lookAt(0, 2.45, 0);

  // ==========================================
  // RENDERER
  // ==========================================

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, 1.6)
  );

  renderer.setSize(
    container.clientWidth || 640,
    container.clientHeight || 560
  );

  renderer.outputColorSpace = THREE.SRGBColorSpace;

  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  renderer.toneMappingExposure = 1.18;

  renderer.shadowMap.enabled = true;

  renderer.domElement.setAttribute(
    'aria-label',
    'Interactive three-dimensional white lily. Drag to rotate.'
  );

  renderer.domElement.style.touchAction = 'pan-y';

  container.appendChild(renderer.domElement);

  // ==========================================
  // PROFESSIONAL STUDIO LIGHTING
  // ==========================================

  scene.add(
    new THREE.HemisphereLight(
      0xe8f1df,
      0x18271b,
      1.8
    )
  );

  const keyLight = new THREE.DirectionalLight(
    0xffe8c9,
    3.0
  );

  keyLight.position.set(4.5, 8, 5);

  keyLight.castShadow = true;

  keyLight.shadow.mapSize.set(1024, 1024);

  keyLight.shadow.camera.left = -5;
  keyLight.shadow.camera.right = 5;
  keyLight.shadow.camera.top = 7;
  keyLight.shadow.camera.bottom = -2;

  keyLight.shadow.bias = -0.0002;

  scene.add(keyLight);

  const fillLight = new THREE.PointLight(
    0xa7d39a,
    22,
    12
  );

  fillLight.position.set(-4, 3.5, 3);

  scene.add(fillLight);

  const rimLight = new THREE.PointLight(
    0xffd6a0,
    28,
    12
  );

  rimLight.position.set(1.5, 5.5, -4);

  scene.add(rimLight);

  // ==========================================
  // FLOWER ROOT
  // ==========================================

  const flower = new THREE.Group();

  scene.add(flower);

  const upAxis = new THREE.Vector3(0, 1, 0);

  const direction = new THREE.Vector3();

  const targetQuaternion = new THREE.Quaternion();

  // ==========================================
  // PROCEDURAL BOTANICAL GEOMETRY
  // ==========================================

  function makeBotanicalGeometry(
    length,
    width,
    palette
  ) {

    const positions = [];
    const colors = [];
    const indices = [];
    const uvs = [];

    const rows = 36;
    const columns = 28;

    const baseColor = new THREE.Color(palette.base);
    const middleColor = new THREE.Color(palette.middle);
    const tipColor = new THREE.Color(palette.tip);
    const edgeColor = new THREE.Color(palette.edge);

    for (let row = 0; row <= rows; row++) {

      const v = row / rows;

      const shape = Math.pow(
        Math.sin(Math.PI * v),
        0.72
      );

      const taper = 0.82 + v * 0.18;

      for (
        let column = 0;
        column <= columns;
        column++
      ) {

        const u = (column / columns) * 2 - 1;

        const edge = Math.abs(u);

        const x = u * width * shape * taper;

        const y = v * length;

        const centralRidge =
          0.045 * (1 - edge) * shape;

        const cup =
          0.075 * edge * edge * shape;

        const ripple =
          0.012 *
          Math.cos(u * Math.PI * 5) *
          shape *
          v;

        const z =
          centralRidge +
          cup +
          ripple;

        positions.push(x, y, z);

        // Natural colour gradient.
        const color = baseColor.clone();

        color.lerp(
          middleColor,
          Math.min(1, v * 2.0)
        );

        color.lerp(
          tipColor,
          Math.max(0, (v - 0.63) * 2.7)
        );

        color.lerp(
          edgeColor,
          Math.pow(edge, 3) * 0.36
        );

        colors.push(
          color.r,
          color.g,
          color.b
        );

        uvs.push(
          column / columns,
          v
        );
      }
    }

    // Triangle indices.
    for (let row = 0; row < rows; row++) {

      for (
        let column = 0;
        column < columns;
        column++
      ) {

        const a =
          row * (columns + 1) + column;

        const b = a + columns + 1;

        indices.push(
          a, a + 1, b,
          b, a + 1, b + 1
        );
      }
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        positions,
        3
      )
    );

    geometry.setAttribute(
      'color',
      new THREE.Float32BufferAttribute(
        colors,
        3
      )
    );

    geometry.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute(
        uvs,
        2
      )
    );

    geometry.setIndex(indices);

    geometry.computeVertexNormals();

    return geometry;
  }

  // ==========================================
  // MATERIALS
  // ==========================================

  const petalMaterial =
    new THREE.MeshPhysicalMaterial({

      vertexColors: true,

      side: THREE.DoubleSide,

      roughness: 0.48,

      metalness: 0,

      clearcoat: 0.22,

      clearcoatRoughness: 0.52

    });

  const leafMaterial =
    new THREE.MeshStandardMaterial({

      vertexColors: true,

      side: THREE.DoubleSide,

      roughness: 0.66

    });

  const petalPalette = {

    base: '#b99572',

    middle: '#eee0c8',

    tip: '#fff9eb',

    edge: '#d9bda1'

  };

  const leafPalette = {

    base: '#244b2d',

    middle: '#537e42',

    tip: '#86a95c',

    edge: '#315b35'

  };

  // ==========================================
  // PETAL VEINS
  // ==========================================

  function addVeins(
    parent,
    length,
    width,
    isLeaf = false
  ) {

    const veinColor = isLeaf
      ? '#b4cd82'
      : '#bf9b78';

    const centralPoints = [

      new THREE.Vector3(0, 0.08, 0.055),

      new THREE.Vector3(
        0,
        length * 0.32,
        0.068
      ),

      new THREE.Vector3(
        0,
        length * 0.68,
        0.055
      ),

      new THREE.Vector3(
        0,
        length * 0.91,
        0.018
      )

    ];

    const centralCurve =
      new THREE.CatmullRomCurve3(
        centralPoints
      );

    const centralVein = new THREE.Mesh(

      new THREE.TubeGeometry(
        centralCurve,
        24,
        isLeaf ? 0.009 : 0.006,
        5,
        false
      ),

      new THREE.MeshBasicMaterial({

        color: veinColor,

        transparent: true,

        opacity: isLeaf ? 0.42 : 0.34

      })

    );

    parent.add(centralVein);

    // Fine side veins.
    for (let side = -1; side <= 1; side += 2) {

      for (let n = 1; n <= 4; n++) {

        const v = 0.19 + n * 0.14;

        const spread =
          width * (0.26 + n * 0.055);

        const start = new THREE.Vector3(
          0,
          length * v,
          0.058
        );

        const end = new THREE.Vector3(
          side * spread,
          length * Math.min(v + 0.13, 0.88),
          0.035
        );

        const mid = new THREE.Vector3(
          side * spread * 0.48,
          length * (v + 0.055),
          0.055
        );

        const lineGeometry =
          new THREE.BufferGeometry().setFromPoints([
            start,
            mid,
            end
          ]);

        const line = new THREE.Line(

          lineGeometry,

          new THREE.LineBasicMaterial({

            color: veinColor,

            transparent: true,

            opacity: isLeaf ? 0.25 : 0.19

          })

        );

        parent.add(line);
      }
    }
  }

  // ==========================================
  // FLOWER PETALS
  // ==========================================

  const petalItems = [];

  function createPetal(
    angle,
    length,
    width,
    inner = false,
    index = 0
  ) {

    const pivot = new THREE.Group();

    pivot.position.set(
      0,
      3.22 + (inner ? 0.035 : 0),
      0
    );

    const geometry =
      makeBotanicalGeometry(
        length,
        width,
        petalPalette
      );

    const mesh = new THREE.Mesh(
      geometry,
      petalMaterial
    );

    mesh.castShadow = true;

    mesh.receiveShadow = true;

    pivot.add(mesh);

    addVeins(
      pivot,
      length,
      width,
      false
    );

    flower.add(pivot);

    petalItems.push({

      pivot,

      angle,

      inner,

      twist:
        (index % 2 === 0 ? 1 : -1) * 0.035,

      twistQuaternion:
        new THREE.Quaternion()

    });
  }

  // Six outer petals.
  for (let i = 0; i < 6; i++) {

    createPetal(
      (i / 6) * Math.PI * 2,
      1.95,
      0.58,
      false,
      i
    );
  }

  // Three inner petals.
  for (let i = 0; i < 3; i++) {

    createPetal(
      (i / 3) * Math.PI * 2 + 0.5,
      1.62,
      0.48,
      true,
      i + 6
    );
  }

  // ==========================================
  // GREEN SEPALS
  // ==========================================

  for (let i = 0; i < 3; i++) {

    const sepal = new THREE.Group();

    sepal.position.set(0, 3.17, 0);

    const sepalMesh = new THREE.Mesh(

      makeBotanicalGeometry(
        1.12,
        0.22,
        leafPalette
      ),

      leafMaterial

    );

    sepal.add(sepalMesh);

    const sepalAngle =
      (i / 3) * Math.PI * 2 + 0.3;

    const sepalDirection =
      new THREE.Vector3(

        Math.cos(sepalAngle) * 0.72,

        0.69,

        Math.sin(sepalAngle) * 0.72

      ).normalize();

    sepal.quaternion.setFromUnitVectors(
      upAxis,
      sepalDirection
    );

    flower.add(sepal);
  }

  // ==========================================
  // NATURAL STEM
  // ==========================================

  const stemCurve =
    new THREE.CatmullRomCurve3([

      new THREE.Vector3(0, 0, 0),

      new THREE.Vector3(0.025, 0.85, 0),

      new THREE.Vector3(-0.045, 1.8, 0.015),

      new THREE.Vector3(0, 3.22, 0)

    ]);

  const stem = new THREE.Mesh(

    new THREE.TubeGeometry(
      stemCurve,
      64,
      0.055,
      12,
      false
    ),

    new THREE.MeshStandardMaterial({

      color: '#426b3a',

      roughness: 0.72

    })

  );

  stem.castShadow = true;

  flower.add(stem);

  // ==========================================
  // LEAVES
  // ==========================================

  function createLeaf(
    y,
    angle,
    length,
    width
  ) {

    const leafPivot = new THREE.Group();

    leafPivot.position.set(0, y, 0);

    const leaf = new THREE.Mesh(

      makeBotanicalGeometry(
        length,
        width,
        leafPalette
      ),

      leafMaterial

    );

    leaf.castShadow = true;

    leafPivot.add(leaf);

    addVeins(
      leafPivot,
      length,
      width,
      true
    );

    const leafDirection =
      new THREE.Vector3(

        Math.cos(angle) * 0.91,

        0.24,

        Math.sin(angle) * 0.91

      ).normalize();

    leafPivot.quaternion.setFromUnitVectors(
      upAxis,
      leafDirection
    );

    flower.add(leafPivot);
  }

  createLeaf(0.68, 0.45, 1.42, 0.31);

  createLeaf(
    1.22,
    Math.PI + 0.25,
    1.28,
    0.29
  );

  createLeaf(1.78, 1.0, 0.96, 0.23);

  // ==========================================
  // GOLDEN FLOWER HEART
  // ==========================================

  const heart = new THREE.Group();

  heart.position.set(0, 3.25, 0);

  flower.add(heart);

  const heartCore = new THREE.Mesh(

    new THREE.SphereGeometry(
      0.17,
      28,
      20
    ),

    new THREE.MeshPhysicalMaterial({

      color: '#d4a34a',

      roughness: 0.35,

      metalness: 0.08

    })

  );

  heartCore.scale.set(1, 0.62, 1);

  heartCore.position.y = 0.035;

  heart.add(heartCore);

  // ==========================================
  // STAMENS
  // ==========================================

  const stamenGroup = new THREE.Group();

  stamenGroup.position.y = 0.04;

  heart.add(stamenGroup);

  const filamentMaterial =
    new THREE.MeshStandardMaterial({

      color: '#c79a4e',

      roughness: 0.5

    });

  const antherMaterial =
    new THREE.MeshStandardMaterial({

      color: '#dcae50',

      roughness: 0.58

    });

  for (let i = 0; i < 6; i++) {

    const angle =
      (i / 6) * Math.PI * 2;

    const x = Math.cos(angle) * 0.13;

    const z = Math.sin(angle) * 0.13;

    const filament = new THREE.Mesh(

      new THREE.CylinderGeometry(
        0.012,
        0.019,
        0.48,
        9
      ),

      filamentMaterial

    );

    filament.position.set(x, 0.25, z);

    filament.rotation.z =
      -Math.cos(angle) * 0.16;

    filament.rotation.x =
      Math.sin(angle) * 0.16;

    stamenGroup.add(filament);

    const anther = new THREE.Mesh(

      new THREE.SphereGeometry(
        0.052,
        14,
        12
      ),

      antherMaterial

    );

    anther.scale.set(
      0.75,
      1.35,
      0.75
    );

    anther.position.set(
      x * 1.25,
      0.51,
      z * 1.25
    );

    stamenGroup.add(anther);
  }

  // Central pistil.
  const pistilStem = new THREE.Mesh(

    new THREE.CylinderGeometry(
      0.018,
      0.025,
      0.57,
      10
    ),

    new THREE.MeshStandardMaterial({

      color: '#d0a04c',

      roughness: 0.48

    })

  );

  pistilStem.position.y = 0.31;

  stamenGroup.add(pistilStem);

  // Stigma.
  const stigma = new THREE.Mesh(

    new THREE.SphereGeometry(
      0.075,
      18,
      14
    ),

    new THREE.MeshStandardMaterial({

      color: '#e5bb69',

      roughness: 0.4

    })

  );

  stigma.position.y = 0.61;

  stigma.scale.set(1.15, 0.8, 1.15);

  stamenGroup.add(stigma);

  stamenGroup.visible = false;

  // ==========================================
  // GROUND
  // ==========================================

  const ground = new THREE.Mesh(

    new THREE.CircleGeometry(5, 72),

    new THREE.MeshStandardMaterial({

      color: '#101b13',

      roughness: 0.94

    })

  );

  ground.rotation.x = -Math.PI / 2;

  ground.position.y = -0.035;

  ground.receiveShadow = true;

  scene.add(ground);

  // ==========================================
  // FLOATING ATMOSPHERIC PARTICLES
  // ==========================================

  const particleCount = 115;

  const particlePositions =
    new Float32Array(particleCount * 3);

  for (let i = 0; i < particleCount; i++) {

    particlePositions[i * 3] =
      (Math.random() - 0.5) * 7;

    particlePositions[i * 3 + 1] =
      Math.random() * 5.7;

    particlePositions[i * 3 + 2] =
      (Math.random() - 0.5) * 4.5;
  }

  const particleGeometry =
    new THREE.BufferGeometry();

  particleGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(
      particlePositions,
      3
    )
  );

  const particleMaterial =
    new THREE.PointsMaterial({

      color: '#d7e6ba',

      size: 0.025,

      transparent: true,

      opacity: 0.56,

      depthWrite: false,

      sizeAttenuation: true

    });

  const particles = new THREE.Points(
    particleGeometry,
    particleMaterial
  );

  scene.add(particles);

  // ==========================================
  // BLOOM INTERFACE
  // ==========================================

  function updateStatus(value) {

    const percent = Math.round(value);

    progressValue.textContent =
      `${percent}%`;

    if (percent < 3) {

      statusText.textContent = 'RESTING';

      viewLabel.textContent = '01 — CLOSED';

      bloomButton.innerHTML =
        '<span>✦</span> BLOOM FLOWER';

    } else if (percent < 97) {

      statusText.textContent = 'BLOOMING';

      viewLabel.textContent = '02 — UNFOLDING';

      bloomButton.innerHTML =
        '<span>✦</span> COMPLETE BLOOM';

    } else {

      statusText.textContent = 'FULL BLOOM';

      viewLabel.textContent = '03 — FULL BLOOM';

      bloomButton.innerHTML =
        '<span>✦</span> FULLY BLOOMED';
    }
  }

  function setBloom(value) {

    const safeValue =
      THREE.MathUtils.clamp(
        Number(value) || 0,
        0,
        100
      );

    targetBloom = safeValue / 100;

    slider.value = String(safeValue);

    updateStatus(safeValue);
  }

  slider.addEventListener(
    'input',
    (event) => setBloom(event.target.value)
  );

  bloomButton.addEventListener(
    'click',
    () => setBloom(100)
  );

  resetButton.addEventListener(
    'click',
    () => {

      setBloom(0);

      rotationX = 0;

      rotationY = 0;

    }
  );

  // ==========================================
  // TOUCH AND MOUSE ROTATION
  // ==========================================

  const canvas = renderer.domElement;

  canvas.addEventListener(
    'pointerdown',
    (event) => {

      dragging = true;

      previousX = event.clientX;

      previousY = event.clientY;

      canvas.setPointerCapture(event.pointerId);

    }
  );

  canvas.addEventListener(
    'pointermove',
    (event) => {

      if (!dragging) return;

      const deltaX =
        event.clientX - previousX;

      const deltaY =
        event.clientY - previousY;

      rotationY += deltaX * 0.008;

      rotationX =
        THREE.MathUtils.clamp(
          rotationX + deltaY * 0.004,
          -0.32,
          0.32
        );

      previousX = event.clientX;

      previousY = event.clientY;

    }
  );

  function stopDragging() {
    dragging = false;
  }

  canvas.addEventListener(
    'pointerup',
    stopDragging
  );

  canvas.addEventListener(
    'pointercancel',
    stopDragging
  );

  canvas.addEventListener(
    'lostpointercapture',
    stopDragging
  );

  // ==========================================
  // RESPONSIVE RENDERING
  // ==========================================

  function resizeRenderer() {

    const width = Math.max(
      container.clientWidth,
      1
    );

    const height = Math.max(
      container.clientHeight,
      1
    );

    camera.aspect = width / height;

    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
  }

  const resizeObserver =
    new ResizeObserver(resizeRenderer);

  resizeObserver.observe(container);

  window.addEventListener(
    'orientationchange',
    resizeRenderer
  );

  // ==========================================
  // MAIN ANIMATION LOOP
  // ==========================================

  function animate(now) {

    frameId =
      window.requestAnimationFrame(animate);

    const delta =
      lastFrameTime === 0
        ? 0.016
        : Math.min(
            (now - lastFrameTime) / 1000,
            0.05
          );

    lastFrameTime = now;

    // Smooth blooming interpolation.
    currentBloom = THREE.MathUtils.damp(
      currentBloom,
      targetBloom,
      2.4,
      delta
    );

    const bloom = currentBloom;

    // Individually animate every petal.
    for (const item of petalItems) {

      const openAngle =
        THREE.MathUtils.lerp(
          0.055,
          item.inner ? 1.42 : 1.34,
          bloom
        );

      const radial = Math.sin(openAngle);

      direction.set(

        Math.cos(item.angle) * radial,

        Math.cos(openAngle),

        Math.sin(item.angle) * radial

      ).normalize();

      targetQuaternion.setFromUnitVectors(
        upAxis,
        direction
      );

      const gentleTwist =
        item.twist +
        Math.sin(now * 0.00055 + item.angle) *
        0.018 *
        bloom;

      item.twistQuaternion.setFromAxisAngle(
        upAxis,
        gentleTwist
      );

      targetQuaternion.multiply(
        item.twistQuaternion
      );

      item.pivot.quaternion.slerp(
        targetQuaternion,
        1 - Math.exp(-delta * 5)
      );
    }

    // Reveal the flower's golden centre.
    heart.scale.setScalar(
      0.82 + bloom * 0.18
    );

    stamenGroup.visible = bloom > 0.035;

    stamenGroup.scale.setScalar(
      Math.max(0.001, bloom)
    );

    // Subtle natural movement.
    flower.rotation.y = rotationY;

    flower.rotation.x = rotationX;

    flower.position.y =
      Math.sin(now * 0.0007) * 0.025;

    // Floating particles.
    particles.rotation.y += delta * 0.018;

    const positions =
      particleGeometry.attributes.position.array;

    for (let i = 0; i < particleCount; i++) {

      positions[i * 3 + 1] += delta * 0.10;

      if (positions[i * 3 + 1] > 5.9) {
        positions[i * 3 + 1] = 0;
      }
    }

    particleGeometry.attributes.position.needsUpdate =
      true;

    // Final render.
    renderer.render(scene, camera);
  }

  // ==========================================
  // INITIALIZE
  // ==========================================

  resizeRenderer();

  frameId =
    window.requestAnimationFrame(animate);

  loading.classList.add('hidden');

  // Clean up when leaving the page.
  window.addEventListener(
    'beforeunload',
    () => {

      window.cancelAnimationFrame(frameId);

      resizeObserver.disconnect();

      renderer.dispose();

    },
    { once: true }
  );
}

// ==========================================
// ERROR HANDLING
// ==========================================

function showLilyError(error) {

  console.error(
    'LILY 3D initialization failed:',
    error
  );

  const loading =
    document.getElementById('loading');

  if (loading) {

    loading.classList.remove('hidden');

    loading.innerHTML = `
      <div class="error-mark">!</div>
      <span>3D VIEW COULD NOT START</span>
      <small>
        Check your internet connection and
        open this page in an up-to-date browser.
      </small>
    `;
  }
}

// START THE EXPERIENCE
startLilyExperience().catch(showLilyError);
