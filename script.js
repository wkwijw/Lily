
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js';

// ==========================================
// 1. BASIC SCENE SETUP
// ==========================================

const container = document.getElementById('scene-container');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090d12);

const camera = new THREE.PerspectiveCamera(
    38,
    container.clientWidth / container.clientHeight,
    0.1,
    100
);

camera.position.set(7, 6.2, 10);
camera.lookAt(0, 3.2, 0);

const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
});

renderer.setSize(
    container.clientWidth,
    container.clientHeight
);

renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.75)
);

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

container.appendChild(renderer.domElement);

// ==========================================
// 2. CAMERA CONTROLS
// ==========================================

const controls = new OrbitControls(
    camera,
    renderer.domElement
);

controls.enableDamping = true;
controls.dampingFactor = 0.055;

controls.enableZoom = true;
controls.minDistance = 5;
controls.maxDistance = 18;

controls.maxPolarAngle = Math.PI * 0.88;
controls.target.set(0, 3.1, 0);

controls.autoRotate = true;
controls.autoRotateSpeed = 0.65;

// ==========================================
// 3. LIGHTING
// ==========================================

const ambient = new THREE.HemisphereLight(
    0xc6d4ed,
    0x293526,
    1.7
);

scene.add(ambient);

const keyLight = new THREE.DirectionalLight(
    0xffe4d7,
    3.2
);

keyLight.position.set(5, 9, 6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);

scene.add(keyLight);

const fillLight = new THREE.PointLight(
    0xd6a8ce,
    75,
    20
);

fillLight.position.set(-5, 4, 2);
scene.add(fillLight);

const rimLight = new THREE.PointLight(
    0xa4c4df,
    55,
    20
);

rimLight.position.set(3, 5, -5);
scene.add(rimLight);

// ==========================================
// 4. MATERIALS
// ==========================================

const stemMaterial = new THREE.MeshStandardMaterial({
    color: 0x527b51,
    roughness: 0.65
});

const leafMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x648b57,
    roughness: 0.36,
    metalness: 0.0,
    side: THREE.DoubleSide
});

const petalMaterials = [
    new THREE.MeshPhysicalMaterial({
        color: 0xffe5ee,
        roughness: 0.27,
        metalness: 0,
        transmission: 0.12,
        thickness: 0.35,
        clearcoat: 0.8,
        clearcoatRoughness: 0.22,
        side: THREE.DoubleSide
    }),

    new THREE.MeshPhysicalMaterial({
        color: 0xf3c2d5,
        roughness: 0.3,
        metalness: 0,
        transmission: 0.09,
        thickness: 0.3,
        clearcoat: 0.65,
        side: THREE.DoubleSide
    })
];

const goldMaterial = new THREE.MeshStandardMaterial({
    color: 0xd6a23e,
    roughness: 0.35,
    metalness: 0.3
});

const flower = new THREE.Group();
scene.add(flower);

// ==========================================
// 5. PROCEDURAL PETAL GEOMETRY
// ==========================================

function createPetalGeometry(length, width) {

    const segments = 40;
    const widthSegments = 20;

    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= segments; i++) {

        const t = i / segments;

        const shape = Math.pow(
            Math.sin(Math.PI * t),
            0.8
        );

        const currentWidth =
            0.025 + width * shape;

        for (let j = 0; j <= widthSegments; j++) {

            const v = (j / widthSegments) * 2 - 1;

            const x = t * length;

            const z = v * currentWidth;

            const y =
                Math.sin(Math.PI * t) * 0.32
                - Math.pow(t, 3) * 0.15
                + (1 - v * v) *
                  Math.sin(Math.PI * t) * 0.08;

            positions.push(x, y, z);

            uvs.push(t, (v + 1) / 2);
        }
    }

    for (let i = 0; i < segments; i++) {

        for (let j = 0; j < widthSegments; j++) {

            const a = i * (widthSegments + 1) + j;
            const b = a + widthSegments + 1;

            indices.push(
                a, b, a + 1,
                b, b + 1, a + 1
            );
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

// ==========================================
// 6. CREATE THE STEM
// ==========================================

const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 1.2, 0),
    new THREE.Vector3(-0.08, 2.4, 0),
    new THREE.Vector3(0, 3.3, 0)
]);

const stemGeometry = new THREE.TubeGeometry(
    stemCurve,
    50,
    0.065,
    12,
    false
);

const stem = new THREE.Mesh(
    stemGeometry,
    stemMaterial
);

stem.castShadow = true;
stem.receiveShadow = true;

flower.add(stem);

// ==========================================
// 7. CREATE LEAVES
// ==========================================

function createLeaf(angle, height, scale) {

    const leafGroup = new THREE.Group();

    const geometry = createPetalGeometry(
        2.0,
        0.35
    );

    const leaf = new THREE.Mesh(
        geometry,
        leafMaterial
    );

    leaf.scale.set(scale, scale, scale);

    leaf.rotation.z = 0.16;

    leaf.castShadow = true;
    leaf.receiveShadow = true;

    leafGroup.add(leaf);

    leafGroup.position.set(0, height, 0);

    leafGroup.rotation.y = angle;

    flower.add(leafGroup);

    return leafGroup;
}

const leaves = [
    createLeaf(0.7, 1.05, 1),
    createLeaf(3.3, 1.7, 0.85),
    createLeaf(5.1, 0.7, 0.75)
];

// ==========================================
// 8. CREATE SIX INDIVIDUAL PETALS
// ==========================================

const petals = [];

function createPetal(angle, inner, index) {

    const group = new THREE.Group();

    const length = inner ? 2.05 : 2.3;
    const width = inner ? 0.43 : 0.49;

    const geometry = createPetalGeometry(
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

    group.position.set(0, 3.3, 0);

    group.rotation.order = 'YXZ';

    group.userData = {
        angle: angle,
        inner: inner,
        phase: index * 0.13
    };

    flower.add(group);
    petals.push(group);

    return group;
}

// Three outer petals
for (let i = 0; i < 3; i++) {

    createPetal(
        (i / 3) * Math.PI * 2,
        false,
        i
    );
}

// Three inner petals
for (let i = 0; i < 3; i++) {

    createPetal(
        (i / 3) * Math.PI * 2 + Math.PI / 3,
        true,
        i + 3
    );
}

// ==========================================
// 9. FLOWER CENTER AND STAMENS
// ==========================================

const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 24, 24),
    goldMaterial
);

center.position.set(0, 3.36, 0);
center.scale.set(1, 0.8, 1);

flower.add(center);

function createRod(start, end, radius, material) {

    const direction = new THREE.Vector3()
        .subVectors(end, start);

    const geometry = new THREE.CylinderGeometry(
        radius * 0.65,
        radius,
        direction.length(),
        12
    );

    const rod = new THREE.Mesh(
        geometry,
        material
    );

    rod.position.copy(start).add(end).multiplyScalar(0.5);

    rod.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        direction.normalize()
    );

    flower.add(rod);

    return rod;
}

const stamenDirections = [
    [-0.5, 0.7],
    [-0.22, 0.95],
    [0.22, 0.95],
    [0.5, 0.7],
    [-0.65, 0.35],
    [0.65, 0.35]
];

stamenDirections.forEach(([x, z]) => {

    const start = new THREE.Vector3(
        0,
        3.36,
        0
    );

    const end = new THREE.Vector3(
        x,
        4.0 + Math.abs(x) * 0.1,
        z
    );

    createRod(
        start,
        end,
        0.025,
        goldMaterial
    );

    const anther = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 16, 16),
        goldMaterial
    );

    anther.position.copy(end);

    flower.add(anther);
});

// Central pistil
const pistilMaterial = new THREE.MeshStandardMaterial({
    color: 0xb9a34c,
    roughness: 0.4
});

createRod(
    new THREE.Vector3(0, 3.35, 0),
    new THREE.Vector3(0, 4.18, 0),
    0.035,
    pistilMaterial
);

// ==========================================
// 10. GROUND AND ATMOSPHERE
// ==========================================

const ground = new THREE.Mesh(
    new THREE.CircleGeometry(5, 64),
    new THREE.MeshStandardMaterial({
        color: 0x111b18,
        roughness: 0.9
    })
);

ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.04;
ground.receiveShadow = true;

scene.add(ground);

// ==========================================
// 11. BLOOM ANIMATION ENGINE
// ==========================================

let bloomProgress = 0;
let targetProgress = 0;

let isAnimating = true;
let isPaused = false;

const bloomButton = document.getElementById('bloomBtn');
const pauseButton = document.getElementById('pauseBtn');
const resetButton = document.getElementById('resetBtn');

const slider = document.getElementById('bloomSlider');
const progressValue = document.getElementById('progressValue');

const clock = new THREE.Clock();

function smoothStep(t) {
    return t * t * (3 - 2 * t);
}

function updateBloom(value) {

    bloomProgress = THREE.MathUtils.clamp(value, 0, 1);

    const eased = smoothStep(bloomProgress);

    petals.forEach((petal) => {

        const data = petal.userData;

        const closedAngle = data.inner ? 1.15 : 1.0;
        const openAngle = data.inner ? 0.02 : -0.08;

        const angle = THREE.MathUtils.lerp(
            closedAngle,
            openAngle,
            eased
        );

        petal.rotation.set(
            0,
            data.angle,
            angle,
            'YXZ'
        );

    });

    slider.value = Math.round(bloomProgress * 100);

    progressValue.textContent =
        `${Math.round(bloomProgress * 100)}%`;
}

bloomButton.addEventListener('click', () => {

    isPaused = false;
    isAnimating = true;

    targetProgress = 1;

    controls.autoRotate = true;

    pauseButton.textContent = 'Pause';
});

pauseButton.addEventListener('click', () => {

    isPaused = !isPaused;

    pauseButton.textContent =
        isPaused ? 'Resume' : 'Pause';

    if (!isPaused) {
        isAnimating = true;
    }
});

resetButton.addEventListener('click', () => {

    bloomProgress = 0;
    targetProgress = 0;

    isAnimating = false;
    isPaused = false;

    updateBloom(0);

    controls.reset();

    pauseButton.textContent = 'Pause';
});

slider.addEventListener('input', () => {

    const value = Number(slider.value) / 100;

    targetProgress = value;
    isAnimating = false;
    isPaused = false;

    updateBloom(value);

    pauseButton.textContent = 'Pause';
});

// ==========================================
// 12. RESIZE HANDLING
// ==========================================

function resizeScene() {

    const width = container.clientWidth;
    const height = container.clientHeight;

    if (!width || !height) return;

    camera.aspect = width / height;

    camera.updateProjectionMatrix();

    renderer.setSize(width, height);

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 1.75)
    );
}

const resizeObserver = new ResizeObserver(resizeScene);

resizeObserver.observe(container);

// ==========================================
// 13. MAIN RENDER LOOP
// ==========================================

function animate() {

    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    if (isAnimating && !isPaused) {

        const difference = targetProgress - bloomProgress;

        if (Math.abs(difference) > 0.001) {

            const direction = Math.sign(difference);

            const step = delta * 0.19;

            bloomProgress += direction *
                Math.min(Math.abs(difference), step);

            updateBloom(bloomProgress);

        } else {

            bloomProgress = targetProgress;
            updateBloom(bloomProgress);

            isAnimating = false;
        }
    }

    // Natural subtle movement
    flower.rotation.y =
        Math.sin(elapsed * 0.35) * 0.025;

    leaves.forEach((leaf, index) => {

        leaf.rotation.z =
            Math.sin(elapsed * 0.7 + index) * 0.025;
    });

    controls.update();

    renderer.render(scene, camera);
}

// ==========================================
// 14. START
// ==========================================

updateBloom(0);

animate();

// Start opening after scene initialization
setTimeout(() => {

    targetProgress = 1;
    isAnimating = true;

    document.getElementById('loading')
        .classList.add('hidden');

}, 900);
