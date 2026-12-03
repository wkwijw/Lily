
"use strict";

// ================================================
// LILY — PROCEDURAL 3D BOTANICAL EXPERIENCE
// Three.js 0.170.0
// ================================================

const container = document.getElementById("scene-container");

const loading = document.getElementById("loading");
const errorBox = document.getElementById("error-message");
const errorDetail = document.getElementById("error-detail");

const bloomButton = document.getElementById("bloom-btn");
const pauseButton = document.getElementById("pause-btn");
const resetButton = document.getElementById("reset-btn");
const retryButton = document.getElementById("retry-btn");

const slider = document.getElementById("bloom-slider");
const progressValue = document.getElementById("progress-value");

let THREE;
let OrbitControls;

let scene;
let camera;
let renderer;
let controls;
let flower;

let petals = [];
let leaves = [];
let stamens = [];

let bloomProgress = 0;
let targetProgress = 0;

let paused = false;
let animationRunning = false;

let clock;
let animationFrame = 0;
let resizeObserver;

let initialCameraPosition;
let initialCameraTarget;

const TAU = Math.PI * 2;

// ================================================
// 1. INITIALIZATION
// ================================================

async function initialize() {

    try {

        loading.classList.remove("hidden");
        errorBox.hidden = true;

        bloomProgress = 0;
        targetProgress = 0;
        paused = false;
        animationRunning = false;

        // Load both modules through the import map.
        const modules = await Promise.all([
            import("three"),
            import(
                "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js"
            )
        ]);

        THREE = modules[0];
        OrbitControls = modules[1].OrbitControls;

        createScene();
        createLighting();
        createMaterials();
        createFlower();
        createGround();
        createControls();
        createRendererEvents();

        clock = new THREE.Clock();

        updateBloom(0);

        loading.classList.add("hidden");

        // Begin opening automatically.
        targetProgress = 1;
        animationRunning = true;

        bloomButton.textContent = "✦ Bloom flower";
        pauseButton.textContent = "Pause";

        animate();

    } catch (error) {

        console.error("LILY initialization failed:", error);

        loading.classList.add("hidden");

        errorBox.hidden = false;

        errorDetail.textContent =
            error.message || "Please check your internet connection.";

    }
}

// ================================================
// 2. SCENE
// ================================================

function createScene() {

    scene = new THREE.Scene();

    scene.background = new THREE.Color(0x11151b);

    scene.fog = new THREE.FogExp2(
        0x11151b,
        0.025
    );

    camera = new THREE.PerspectiveCamera(
        38,
        container.clientWidth / container.clientHeight,
        0.1,
        100
    );

    camera.position.set(6.8, 5.4, 9.5);

    camera.lookAt(0, 2.8, 0);

    renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance"
    });

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 1.5)
    );

    renderer.setSize(
        container.clientWidth,
        container.clientHeight
    );

    renderer.outputColorSpace = THREE.SRGBColorSpace;

    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    renderer.toneMappingExposure = 1.2;

    renderer.shadowMap.enabled = true;

    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    flower = new THREE.Group();

    scene.add(flower);
}

// ================================================
// 3. LIGHTING
// ================================================

function createLighting() {

    const hemisphere = new THREE.HemisphereLight(
        0xe8e6f5,
        0x27372b,
        2
    );

    scene.add(hemisphere);

    const keyLight = new THREE.DirectionalLight(
        0xffe8dd,
        3
    );

    keyLight.position.set(5, 9, 6);

    keyLight.castShadow = true;

    keyLight.shadow.mapSize.set(1024, 1024);

    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 9;
    keyLight.shadow.camera.bottom = -4;

    scene.add(keyLight);

    const fillLight = new THREE.PointLight(
        0xe4b6d3,
        65,
        18
    );

    fillLight.position.set(-4, 4, 3);

    scene.add(fillLight);

    const rimLight = new THREE.PointLight(
        0xa5c9e5,
        55,
        18
    );

    rimLight.position.set(3, 5, -5);

    scene.add(rimLight);
}

// ================================================
// 4. MATERIALS
// ================================================

let stemMaterial;
let leafMaterial;
let centerMaterial;
let pollenMaterial;
let petalMaterials;

function createMaterials() {

    stemMaterial = new THREE.MeshStandardMaterial({
        color: 0x4e7952,
        roughness: 0.65
    });

    leafMaterial = new THREE.MeshPhysicalMaterial({
        color: 0x668d5d,
        roughness: 0.36,
        clearcoat: 0.45,
        side: THREE.DoubleSide
    });

    petalMaterials = [
        new THREE.MeshPhysicalMaterial({
            color: 0xffe7ef,
            roughness: 0.32,
            metalness: 0,
            transmission: 0.04,
            thickness: 0.3,
            clearcoat: 0.8,
            clearcoatRoughness: 0.25,
            side: THREE.DoubleSide
        }),

        new THREE.MeshPhysicalMaterial({
            color: 0xf2bfd3,
            roughness: 0.34,
            metalness: 0,
            transmission: 0.03,
            thickness: 0.25,
            clearcoat: 0.65,
            side: THREE.DoubleSide
        })
    ];

    centerMaterial = new THREE.MeshStandardMaterial({
        color: 0xe5ad55,
        roughness: 0.4,
        metalness: 0.15
    });

    pollenMaterial = new THREE.MeshStandardMaterial({
        color: 0xf0c45e,
        roughness: 0.45
    });
}

// ================================================
// 5. CUSTOM CURVED PETAL GEOMETRY
// ================================================

function makePetalGeometry(length, width) {

    const lengthSegments = 48;
    const widthSegments = 24;

    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= lengthSegments; i++) {

        const t = i / lengthSegments;

        const envelope = Math.pow(
            Math.sin(Math.PI * t),
            0.78
        );

        const currentWidth =
            0.018 + width * envelope;

        for (let j = 0; j <= widthSegments; j++) {

            const v = j / widthSegments * 2 - 1;

            const x = v * currentWidth;

            const y = length * t;

            const z =
                0.12 * Math.sin(Math.PI * t) +
                0.18 * v * v * Math.sin(Math.PI * t);

            positions.push(x, y, z);

            uvs.push(
                j / widthSegments,
                t
            );
        }
    }

    for (let i = 0; i < lengthSegments; i++) {

        for (let j = 0; j < widthSegments; j++) {

            const a = i * (widthSegments + 1) + j;
            const b = a + widthSegments + 1;

            indices.push(
                a, a + 1, b,
                a + 1, b + 1, b
            );
        }
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(positions, 3)
    );

    geometry.setAttribute(
        "uv",
        new THREE.Float32BufferAttribute(uvs, 2)
    );

    geometry.setIndex(indices);

    geometry.computeVertexNormals();

    return geometry;
}

// ================================================
// 6. PETAL VEINS
// ================================================

function createVeins(parent, length, width) {

    const material = new THREE.MeshBasicMaterial({
        color: 0xc87f9f,
        transparent: true,
        opacity: 0.42
    });

    // Central vein
    const points = [];

    for (let i = 0; i <= 16; i++) {

        const t = i / 16;

        points.push(
            new THREE.Vector3(
                0,
                length * t,
                0.14 * Math.sin(Math.PI * t) + 0.006
            )
        );
    }

    const geometry = new THREE.BufferGeometry()
        .setFromPoints(points);

    const line = new THREE.Line(geometry, material);

    parent.add(line);

    // Fine side veins
    for (let side of [-1, 1]) {

        for (let i = 3; i <= 7; i++) {

            const t = i / 10;

            const spread = width *
                Math.pow(Math.sin(Math.PI * t), 0.78);

            const start = new THREE.Vector3(
                0,
                length * t,
                0.14 * Math.sin(Math.PI * t) + 0.008
            );

            const end = new THREE.Vector3(
                side * spread * 0.82,
                length * (t + 0.11),
                0.14 * Math.sin(Math.PI * t) + 0.015
            );

            const veinGeometry = new THREE.BufferGeometry()
                .setFromPoints([start, end]);

            parent.add(
                new THREE.Line(veinGeometry, material)
            );
        }
    }
}

// ================================================
// 7. STEM
// ================================================

function createStem() {

    const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.08, 1.0, 0),
        new THREE.Vector3(-0.06, 2.1, 0),
        new THREE.Vector3(0, 3.2, 0)
    ]);

    const geometry = new THREE.TubeGeometry(
        curve,
        64,
        0.065,
        12,
        false
    );

    const stem = new THREE.Mesh(
        geometry,
        stemMaterial
    );

    stem.castShadow = true;
    stem.receiveShadow = true;

    flower.add(stem);
}

// ================================================
// 8. LEAVES
// ================================================

function createLeaf(angle, height, scale, tilt) {

    const group = new THREE.Group();

    const geometry = makePetalGeometry(
        1.9,
        0.32
    );

    const mesh = new THREE.Mesh(
        geometry,
        leafMaterial
    );

    mesh.scale.setScalar(scale);

    mesh.rotation.z = tilt;

    mesh.castShadow = true;
    mesh.receiveShadow = true;

    group.add(mesh);

    group.position.set(0, height, 0);

    group.rotation.y = angle;

    flower.add(group);

    leaves.push({
        group,
        baseRotation: angle,
        phase: leaves.length * 1.3
    });
}

// ================================================
// 9. CREATE PETALS
// ================================================

function createPetal(index, inner) {

    const group = new THREE.Group();

    const length = inner ? 1.95 : 2.2;

    const width = inner ? 0.43 : 0.5;

    const geometry = makePetalGeometry(
        length,
        width
    );

    const mesh = new THREE.Mesh(
        geometry,
        petalMaterials[index % 2]
    );

    mesh.castShadow = true;
    mesh.receiveShadow = true;

    group.add(mesh);

    createVeins(group, length, width);

    group.position.set(0, 3.2, 0);

    const angle = index * TAU / 6;

    group.rotation.order = "YXZ";

    group.rotation.y = angle;

    flower.add(group);

    petals.push({
        group,
        mesh,
        inner,
        phase: index * 0.12,
        length
    });
}

// ================================================
// 10. STAMENS AND FLOWER CENTER
// ================================================

function createRod(start, end, radius, material) {

    const direction = new THREE.Vector3()
        .subVectors(end, start);

    const geometry = new THREE.CylinderGeometry(
        radius * 0.7,
        radius,
        direction.length(),
        12
    );

    const mesh = new THREE.Mesh(
        geometry,
        material
    );

    mesh.position.copy(start)
        .add(end)
        .multiplyScalar(0.5);

    mesh.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        direction.normalize()
    );

    mesh.castShadow = true;

    flower.add(mesh);

    return mesh;
}

function createCenter() {

    const center = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 24, 24),
        centerMaterial
    );

    center.position.set(0, 3.28, 0);

    center.scale.set(1, 0.8, 1);

    flower.add(center);

    const directions = [
        [-0.55, 0.7],
        [-0.25, 0.95],
        [0.25, 0.95],
        [0.55, 0.7],
        [-0.7, 0.3],
        [0.7, 0.3]
    ];

    directions.forEach(([x, z]) => {

        const start = new THREE.Vector3(
            0, 3.3, 0
        );

        const end = new THREE.Vector3(
            x,
            3.9 + Math.abs(x) * 0.15,
            z
        );

        const rod = createRod(
            start,
            end,
            0.025,
            goldMaterialForStamen()
        );

        const anther = new THREE.Mesh(
            new THREE.SphereGeometry(0.065, 16, 16),
            pollenMaterial
        );

        anther.position.copy(end);

        anther.scale.set(1, 0.7, 1);

        flower.add(anther);

        stamens.push({
            rod,
            anther
        });
    });

    const pistilStart = new THREE.Vector3(
        0, 3.3, 0
    );

    const pistilEnd = new THREE.Vector3(
        0, 4.12, 0
    );

    createRod(
        pistilStart,
        pistilEnd,
        0.035,
        centerMaterial
    );
}

function goldMaterialForStamen() {
    return new THREE.MeshStandardMaterial({
        color: 0xc79a42,
        roughness: 0.45
    });
}

// ================================================
// 11. COMPLETE FLOWER
// ================================================

function createFlower() {

    createStem();

    createLeaf(0.6, 0.9, 1.0, -0.9);
    createLeaf(3.4, 1.65, 0.9, -0.85);
    createLeaf(5.0, 0.55, 0.75, -0.95);

    for (let i = 0; i < 6; i++) {

        createPetal(i, false);
    }

    createCenter();
}

// ================================================
// 12. GROUND
// ================================================

function createGround() {

    const ground = new THREE.Mesh(
        new THREE.CircleGeometry(5, 64),
        new THREE.MeshStandardMaterial({
            color: 0x151d1a,
            roughness: 0.9
        })
    );

    ground.rotation.x = -Math.PI / 2;

    ground.position.y = -0.035;

    ground.receiveShadow = true;

    scene.add(ground);
}

// ================================================
// 13. CAMERA CONTROLS
// ================================================

function createControls() {

    controls = new OrbitControls(
        camera,
        renderer.domElement
    );

    controls.enableDamping = true;

    controls.dampingFactor = 0.055;

    controls.enableZoom = true;

    controls.minDistance = 5;
    controls.maxDistance = 17;

    controls.minPolarAngle = 0.3;
    controls.maxPolarAngle = Math.PI * 0.85;

    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.55;

    controls.target.set(0, 2.8, 0);

    controls.update();

    initialCameraPosition = camera.position.clone();

    initialCameraTarget = controls.target.clone();
}

// ================================================
// 14. BLOOM ANIMATION
// ================================================

function smoothStep(t) {

    return t * t * (3 - 2 * t);
}

function updateBloom(value) {

    bloomProgress = THREE.MathUtils.clamp(
        value,
        0,
        1
    );

    const eased = smoothStep(bloomProgress);

    petals.forEach((petal) => {

        const closedAngle = petal.inner ? 0.02 : 0.02;

        const openAngle = petal.inner ? 1.02 : 1.12;

        const angle = THREE.MathUtils.lerp(
            closedAngle,
            openAngle,
            eased
        );

        // Each petal unfolds in its own radial direction.
        petal.group.rotation.z = angle;

        // Small natural differences between petals.
        petal.group.rotation.x =
            Math.sin(petal.phase) * eased * 0.06;

        // Slight variation in final petal shape.
        petal.mesh.scale.y =
            0.92 + eased * 0.08;

    });

    // Flower center becomes more prominent as the flower opens.
    stamens.forEach((item) => {

        const scale = 0.12 + eased * 0.88;

        item.rod.scale.setScalar(scale);

        item.anther.scale.set(
            scale,
            scale,
            scale
        );

    });

    slider.value = Math.round(
        bloomProgress * 100
    );

    progressValue.textContent =
        `${Math.round(bloomProgress * 100)}%`;
}

// ================================================
// 15. BUTTONS
// ================================================

bloomButton.addEventListener("click", () => {

    paused = false;

    animationRunning = true;

    targetProgress = 1;

    controls.autoRotate = true;

    pauseButton.textContent = "Pause";
});

pauseButton.addEventListener("click", () => {

    paused = !paused;

    pauseButton.textContent =
        paused ? "Resume" : "Pause";
});

resetButton.addEventListener("click", () => {

    targetProgress = 0;

    animationRunning = false;

    paused = false;

    updateBloom(0);

    camera.position.copy(initialCameraPosition);

    controls.target.copy(initialCameraTarget);

    controls.autoRotate = true;

    controls.update();

    pauseButton.textContent = "Pause";
});

slider.addEventListener("input", () => {

    const value = Number(slider.value) / 100;

    targetProgress = value;

    animationRunning = false;

    paused = false;

    updateBloom(value);

    pauseButton.textContent = "Pause";
});

// ================================================
// 16. RESPONSIVE RESIZING
// ================================================

function resizeScene() {

    if (!renderer || !camera) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    if (width <= 0 || height <= 0) return;

    camera.aspect = width / height;

    camera.updateProjectionMatrix();

    renderer.setSize(width, height, false);

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 1.5)
    );
}

function createRendererEvents() {

    resizeObserver = new ResizeObserver(resizeScene);

    resizeObserver.observe(container);

    window.addEventListener("orientationchange", resizeScene);
}

// ================================================
// 17. MAIN RENDER LOOP
// ================================================

function animate() {

    animationFrame = requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);

    const elapsed = clock.elapsedTime;

    if (!paused && animationRunning) {

        const difference =
            targetProgress - bloomProgress;

        const step = delta * 0.24;

        if (Math.abs(difference) > 0.0005) {

            const direction = Math.sign(difference);

            const nextValue = bloomProgress +
                direction * Math.min(
                    Math.abs(difference),
                    step
                );

            updateBloom(nextValue);

        } else {

            updateBloom(targetProgress);

            animationRunning = false;
        }
    }

    // Gentle natural stem and leaf movement.
    if (!paused) {

        flower.rotation.y =
            Math.sin(elapsed * 0.35) * 0.025;

        leaves.forEach((leaf) => {

            leaf.group.rotation.z =
                Math.sin(
                    elapsed * 0.65 + leaf.phase
                ) * 0.018;

        });

    }

    controls.update();

    renderer.render(scene, camera);
}

// ================================================
// 18. CLEANUP AND RETRY
// ================================================

function cleanup() {

    cancelAnimationFrame(animationFrame);

    if (resizeObserver) {
        resizeObserver.disconnect();
    }

    if (controls) {
        controls.dispose();
    }

    if (renderer) {

        renderer.dispose();

        if (renderer.domElement.parentNode) {
            renderer.domElement.parentNode.removeChild(
                renderer.domElement
            );
        }
    }

    if (scene) {

        scene.traverse((object) => {

            if (object.geometry) {
                object.geometry.dispose();
            }

            if (object.material) {

                const materials = Array.isArray(object.material)
                    ? object.material
                    : [object.material];

                materials.forEach((material) => {
                    material.dispose();
                });
            }
        });
    }

    petals = [];
    leaves = [];
    stamens = [];

    bloomProgress = 0;
    targetProgress = 0;

    paused = false;
    animationRunning = false;
}

retryButton.addEventListener("click", () => {

    cleanup();

    initialize();
});

// ================================================
// 19. START APPLICATION
// ================================================

initialize();
