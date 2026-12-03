
"use strict";

// ==============================================
// LILY 2.0 — REALISTIC PROCEDURAL 3D FLOWER
// Three.js 0.170.0
// ==============================================

let THREE;
let OrbitControls;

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

let scene, camera, renderer, controls, clock;
let flower, petals = [], leaves = [];
let animationFrame, resizeObserver;

let bloom = 0;
let targetBloom = 0;
let paused = false;
let animating = false;

let initialPosition;
let initialTarget;

const TAU = Math.PI * 2;

// ==============================================
// 1. INITIALIZE
// ==============================================

async function initialize() {

    try {
        loading.classList.remove("hidden");
        errorBox.hidden = true;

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
        createBotanicalModel();
        createGround();
        createCameraControls();
        createEvents();

        clock = new THREE.Clock();

        updateBloom(0);

        loading.classList.add("hidden");

        targetBloom = 1;
        animating = true;
        paused = false;

        pauseButton.textContent = "Pause";

        animate();

    } catch (error) {

        console.error("LILY 2.0:", error);

        loading.classList.add("hidden");
        errorBox.hidden = false;

        errorDetail.textContent =
            error.message || "Unable to initialize 3D scene.";
    }
}

// ==============================================
// 2. SCENE AND RENDERER
// ==============================================

function createScene() {

    scene = new THREE.Scene();

    scene.background = new THREE.Color(0x10141b);

    scene.fog = new THREE.FogExp2(
        0x10141b,
        0.018
    );

    camera = new THREE.PerspectiveCamera(
        36,
        container.clientWidth / container.clientHeight,
        0.1,
        100
    );

    camera.position.set(6.5, 5.4, 9.5);

    renderer = new THREE.WebGLRenderer({
        antialias: true,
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

    renderer.toneMappingExposure = 1.25;

    renderer.shadowMap.enabled = true;

    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    flower = new THREE.Group();

    scene.add(flower);
}

// ==============================================
// 3. CINEMATIC LIGHTING
// ==============================================

function createLighting() {

    scene.add(
        new THREE.HemisphereLight(
            0xffedf1,
            0x263b2c,
            2.1
        )
    );

    const key = new THREE.DirectionalLight(
        0xffe8dc,
        3.4
    );

    key.position.set(5, 9, 6);

    key.castShadow = true;

    key.shadow.mapSize.set(1024, 1024);

    scene.add(key);

    const fill = new THREE.PointLight(
        0xe9b9d5,
        55,
        18
    );

    fill.position.set(-4, 4, 3);

    scene.add(fill);

    const rim = new THREE.PointLight(
        0xb6d4ec,
        65,
        18
    );

    rim.position.set(2, 6, -5);

    scene.add(rim);

    const lower = new THREE.PointLight(
        0x9eaf80,
        15,
        12
    );

    lower.position.set(-2, 1, 3);

    scene.add(lower);
}

// ==============================================
// 4. BOTANICAL MATERIALS
// ==============================================

let stemMaterial;
let leafMaterial;
let pollenMaterial;
let centerMaterial;
let veinMaterial;
let spotMaterial;
let petalMaterials;

function createMaterials() {

    stemMaterial = new THREE.MeshStandardMaterial({
        color: 0x416b45,
        roughness: 0.7
    });

    leafMaterial = new THREE.MeshPhysicalMaterial({
        color: 0x638c59,
        roughness: 0.32,
        clearcoat: 0.65,
        clearcoatRoughness: 0.25,
        side: THREE.DoubleSide
    });

    pollenMaterial = new THREE.MeshStandardMaterial({
        color: 0xd6a13d,
        roughness: 0.4
    });

    centerMaterial = new THREE.MeshStandardMaterial({
        color: 0xb99b43,
        roughness: 0.38
    });

    veinMaterial = new THREE.MeshStandardMaterial({
        color: 0xd28da6,
        roughness: 0.65
    });

    spotMaterial = new THREE.MeshStandardMaterial({
        color: 0xc97f9b,
        roughness: 0.8
    });

    petalMaterials = [
        new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            vertexColors: true,
            roughness: 0.3,
            metalness: 0,
            transmission: 0.035,
            thickness: 0.35,
            clearcoat: 0.8,
            clearcoatRoughness: 0.25,
            side: THREE.DoubleSide
        })
    ];
}

// ==============================================
// 5. PETAL SURFACE MATHEMATICS
// ==============================================

function petalSurface(t, v, length, width) {

    const envelope = Math.pow(
        Math.sin(Math.PI * t),
        0.72
    );

    const halfWidth =
        0.018 + width * envelope;

    const x = v * halfWidth;

    const y = length * t;

    // Curved and gently folded petal surface.
    const z =
        0.10 * Math.sin(Math.PI * t)
        + 0.19 * v * v * envelope
        - 0.055 * Math.sin(Math.PI * t * 1.4);

    return new THREE.Vector3(x, y, z);
}

// ==============================================
// 6. HIGH DETAIL PETAL GEOMETRY
// ==============================================

function createPetalGeometry(length, width, index) {

    const rows = 64;
    const columns = 32;

    const positions = [];
    const colors = [];
    const uvs = [];
    const indices = [];

    const baseColor = new THREE.Color(0xf1b7cc);
    const middleColor = new THREE.Color(0xf9e3e9);
    const tipColor = new THREE.Color(0xfff7f7);

    for (let i = 0; i <= rows; i++) {

        const t = i / rows;

        for (let j = 0; j <= columns; j++) {

            const v = j / columns * 2 - 1;

            const point = petalSurface(
                t, v, length, width
            );

            positions.push(
                point.x,
                point.y,
                point.z
            );

            let color;

            if (t < 0.25) {

                color = baseColor.clone().lerp(
                    middleColor,
                    t / 0.25
                );

            } else {

                color = middleColor.clone().lerp(
                    tipColor,
                    (t - 0.25) / 0.75
                );
            }

            // Very subtle individual petal variation.
            const variation =
                0.025 * Math.sin(t * 19 + index) *
                Math.cos(v * 7);

            color.multiplyScalar(1 + variation);

            colors.push(
                color.r,
                color.g,
                color.b
            );

            uvs.push(
                j / columns,
                t
            );
        }
    }

    for (let i = 0; i < rows; i++) {

        for (let j = 0; j < columns; j++) {

            const a = i * (columns + 1) + j;
            const b = a + columns + 1;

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
        "color",
        new THREE.Float32BufferAttribute(colors, 3)
    );

    geometry.setAttribute(
        "uv",
        new THREE.Float32BufferAttribute(uvs, 2)
    );

    geometry.setIndex(indices);

    geometry.computeVertexNormals();

    return geometry;
}

// ==============================================
// 7. FINE PETAL VEINS
// ==============================================

function createPetalVeins(parent, length, width) {

    // Central vein and smaller branching veins.
    const centralPoints = [];

    for (let i = 0; i <= 28; i++) {

        const t = 0.08 + i / 28 * 0.85;

        const p = petalSurface(
            t, 0, length, width
        );

        p.z += 0.009;

        centralPoints.push(p);
    }

    const centralCurve = new THREE.CatmullRomCurve3(
        centralPoints
    );

    const central = new THREE.Mesh(
        new THREE.TubeGeometry(
            centralCurve,
            40,
            0.008,
            5,
            false
        ),
        veinMaterial
    );

    parent.add(central);

    for (const side of [-1, 1]) {

        for (let k = 0; k < 6; k++) {

            const t = 0.22 + k * 0.105;

            const points = [
                petalSurface(t, 0, length, width),
                petalSurface(t + 0.055, side * 0.48, length, width),
                petalSurface(t + 0.12, side * 0.88, length, width)
            ];

            points.forEach(p => p.z += 0.011);

            const curve = new THREE.CatmullRomCurve3(
                points
            );

            const branch = new THREE.Mesh(
                new THREE.TubeGeometry(
                    curve,
                    12,
                    0.0045,
                    4,
                    false
                ),
                veinMaterial
            );

            parent.add(branch);
        }
    }
}

// ==============================================
// 8. NATURAL PETAL MARKINGS
// ==============================================

function createPetalSpots(parent, length, width, index) {

    const geometry = new THREE.SphereGeometry(
        0.012,
        7,
        6
    );

    for (let i = 0; i < 13; i++) {

        const t = 0.09 + Math.random() * 0.16;

        const v = (Math.random() - 0.5) * 0.75;

        const point = petalSurface(
            t, v, length, width
        );

        const spot = new THREE.Mesh(
            geometry,
            spotMaterial
        );

        const size = 0.65 + Math.random() * 0.7;

        spot.scale.set(
            size,
            size * 0.65,
            size
        );

        spot.position.copy(point);

        spot.position.z += 0.018;

        parent.add(spot);
    }
}

// ==============================================
// 9. CREATE INDIVIDUAL PETALS
// ==============================================

function createPetal(index) {

    const group = new THREE.Group();

    const inner = index % 2 === 1;

    const length = inner ? 2.0 : 2.25;

    const width = inner ? 0.44 : 0.53;

    const geometry = createPetalGeometry(
        length,
        width,
        index
    );

    const mesh = new THREE.Mesh(
        geometry,
        petalMaterials[0]
    );

    mesh.castShadow = true;
    mesh.receiveShadow = true;

    group.add(mesh);

    createPetalVeins(
        group,
        length,
        width
    );

    createPetalSpots(
        group,
        length,
        width,
        index
    );

    group.position.set(0, 3.25, 0);

    // Alternate petal directions.
    const angle = index * TAU / 6;

    group.rotation.order = "YXZ";

    group.rotation.y = angle;

    flower.add(group);

    petals.push({
        group,
        inner,
        length,
        phase: index * 0.19,
        angle
    });
}

// ==============================================
// 10. CURVED STEM
// ==============================================

function createStem() {

    const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.08, 0.9, 0),
        new THREE.Vector3(-0.08, 2.0, 0),
        new THREE.Vector3(0, 3.25, 0)
    ]);

    const mesh = new THREE.Mesh(
        new THREE.TubeGeometry(
            curve,
            64,
            0.065,
            12,
            false
        ),
        stemMaterial
    );

    mesh.castShadow = true;

    flower.add(mesh);
}

// ==============================================
// 11. NATURAL LEAVES
// ==============================================

function createLeaf(angle, height, scale, tilt) {

    const group = new THREE.Group();

    const geometry = createPetalGeometry(
        1.85,
        0.34,
        0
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
        phase: leaves.length * 1.7,
        original: angle
    });
}

// ==============================================
// 12. STAMENS AND POLLEN
// ==============================================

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
        direction.clone().normalize()
    );

    mesh.castShadow = true;

    flower.add(mesh);

    return mesh;
}

function createCenter() {

    const center = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 24, 24),
        centerMaterial
    );

    center.position.set(0, 3.3, 0);

    center.scale.set(1, 0.8, 1);

    flower.add(center);

    const directions = [
        [-0.55, 0.65],
        [-0.28, 0.95],
        [0.28, 0.95],
        [0.55, 0.65],
        [-0.68, 0.3],
        [0.68, 0.3]
    ];

    directions.forEach(([x, z]) => {

        const start = new THREE.Vector3(
            0, 3.32, 0
        );

        const end = new THREE.Vector3(
            x,
            3.92 + Math.abs(x) * 0.1,
            z
        );

        createRod(
            start,
            end,
            0.022,
            pollenMaterial
        );

        const anther = new THREE.Mesh(
            new THREE.SphereGeometry(0.07, 16, 16),
            pollenMaterial
        );

        anther.position.copy(end);

        anther.scale.set(1.25, 0.65, 0.8);

        flower.add(anther);

        // Tiny pollen grains around each anther.
        for (let i = 0; i < 5; i++) {

            const grain = new THREE.Mesh(
                new THREE.SphereGeometry(0.013, 6, 6),
                pollenMaterial
            );

            grain.position.set(
                end.x + (Math.random() - 0.5) * 0.09,
                end.y + (Math.random() - 0.5) * 0.07,
                end.z + (Math.random() - 0.5) * 0.09
            );

            flower.add(grain);
        }
    });

    createRod(
        new THREE.Vector3(0, 3.32, 0),
        new THREE.Vector3(0, 4.2, 0),
        0.035,
        centerMaterial
    );

    const stigma = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 20, 20),
        centerMaterial
    );

    stigma.position.set(0, 4.2, 0);

    flower.add(stigma);
}

// ==============================================
// 13. BUILD BOTANICAL MODEL
// ==============================================

function createBotanicalModel() {

    createStem();

    createLeaf(0.7, 0.85, 1.0, -0.8);
    createLeaf(3.4, 1.6, 0.9, -0.8);
    createLeaf(5.1, 0.5, 0.8, -0.85);

    for (let i = 0; i < 6; i++) {
        createPetal(i);
    }

    createCenter();
}

// ==============================================
// 14. GROUND
// ==============================================

function createGround() {

    const ground = new THREE.Mesh(
        new THREE.CircleGeometry(5, 64),
        new THREE.MeshStandardMaterial({
            color: 0x18211c,
            roughness: 0.95
        })
    );

    ground.rotation.x = -Math.PI / 2;

    ground.position.y = -0.04;

    ground.receiveShadow = true;

    scene.add(ground);
}

// ==============================================
// 15. CAMERA
// ==============================================

function createCameraControls() {

    controls = new OrbitControls(
        camera,
        renderer.domElement
    );

    controls.enableDamping = true;

    controls.dampingFactor = 0.055;

    controls.enableZoom = true;

    controls.minDistance = 4.5;
    controls.maxDistance = 16;

    controls.minPolarAngle = 0.2;
    controls.maxPolarAngle = Math.PI * 0.85;

    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.5;

    controls.target.set(0, 2.8, 0);

    controls.update();

    initialPosition = camera.position.clone();

    initialTarget = controls.target.clone();
}

// ==============================================
// 16. BLOOM ANIMATION
// ==============================================

function smoothStep(t) {
    return t * t * (3 - 2 * t);
}

function updateBloom(value) {

    bloom = THREE.MathUtils.clamp(value, 0, 1);

    const eased = smoothStep(bloom);

    petals.forEach((petal, index) => {

        // Petals unfold from a more upright bud position
        // into outward-facing radial positions.

        const closed = 0.06;

        const open = petal.inner ? 1.12 : 1.26;

        const individual = THREE.MathUtils.clamp(
            eased + Math.sin(petal.phase) * 0.025 * eased,
            0,
            1
        );

        const opening = THREE.MathUtils.lerp(
            closed,
            open,
            smoothStep(individual)
        );

        // The local Y axis opens outward around the flower.
        petal.group.rotation.set(
            opening,
            petal.angle,
            Math.sin(petal.phase) * eased * 0.035,
            "YXZ"
        );

    });

    slider.value = Math.round(bloom * 100);

    progressValue.textContent =
        `${Math.round(bloom * 100)}%`;
}

// ==============================================
// 17. CONTROLS
// ==============================================

bloomButton.addEventListener("click", () => {

    paused = false;
    animating = true;
    targetBloom = 1;

    controls.autoRotate = true;

    pauseButton.textContent = "Pause";
});

pauseButton.addEventListener("click", () => {

    paused = !paused;

    pauseButton.textContent =
        paused ? "Resume" : "Pause";
});

resetButton.addEventListener("click", () => {

    paused = false;
    animating = false;

    targetBloom = 0;

    updateBloom(0);

    camera.position.copy(initialPosition);

    controls.target.copy(initialTarget);

    controls.autoRotate = true;

    controls.update();

    pauseButton.textContent = "Pause";
});

slider.addEventListener("input", () => {

    const value = Number(slider.value) / 100;

    paused = false;
    animating = false;

    targetBloom = value;

    updateBloom(value);

    pauseButton.textContent = "Pause";
});

// ==============================================
// 18. RESPONSIVE RESIZING
// ==============================================

function resizeScene() {

    if (!renderer || !camera) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    if (width <= 0 || height <= 0) return;

    camera.aspect = width / height;

    camera.updateProjectionMatrix();

    renderer.setSize(width, height);

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 1.5)
    );
}

function createEvents() {

    resizeObserver = new ResizeObserver(resizeScene);

    resizeObserver.observe(container);

    window.addEventListener("orientationchange", resizeScene);
}

// ==============================================
// 19. MAIN ANIMATION LOOP
// ==============================================

function animate() {

    animationFrame = requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);

    const elapsed = clock.elapsedTime;

    if (!paused && animating) {

        const difference = targetBloom - bloom;

        const step = delta * 0.22;

        if (Math.abs(difference) > 0.0005) {

            const next = bloom +
                Math.sign(difference) *
                Math.min(Math.abs(difference), step);

            updateBloom(next);

        } else {

            updateBloom(targetBloom);

            animating = false;
        }
    }

    if (!paused) {

        flower.rotation.y =
            Math.sin(elapsed * 0.3) * 0.025;

        leaves.forEach((leaf) => {

            leaf.group.rotation.z =
                Math.sin(elapsed * 0.65 + leaf.phase) * 0.018;
        });
    }

    controls.update();

    renderer.render(scene, camera);
}

// ==============================================
// 20. CLEANUP AND RETRY
// ==============================================

function cleanup() {

    cancelAnimationFrame(animationFrame);

    if (resizeObserver) {
        resizeObserver.disconnect();
    }

    if (controls) {
        controls.dispose();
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

                materials.forEach(material => {
                    material.dispose();
                });
            }
        });
    }

    if (renderer) {

        renderer.dispose();

        if (renderer.domElement.parentNode) {
            renderer.domElement.remove();
        }
    }

    petals = [];
    leaves = [];

    scene = null;
    renderer = null;
    camera = null;
    flower = null;
    controls = null;
}

retryButton.addEventListener("click", () => {

    cleanup();

    initialize();
});

// ==============================================
// 21. START
// ==============================================

initialize();
