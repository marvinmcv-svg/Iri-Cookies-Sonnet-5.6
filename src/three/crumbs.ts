/**
 * Cookie crumbs that burst from behind the hero cookie each time the wheel turns.
 * Units are CSS pixels; the loop only runs while crumbs are in the air.
 */
import * as THREE from "three";

const COUNT = 46;

export function createCrumbs(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2000);
  camera.position.z = 1000;
  scene.add(new THREE.HemisphereLight("#fff4e0", "#4a2410", 2.6));
  const sun = new THREE.DirectionalLight("#ffffff", 1.4);
  sun.position.set(-1, 2, 2);
  scene.add(sun);

  const geometry = new THREE.IcosahedronGeometry(1, 0);
  const material = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true });
  const mesh = new THREE.InstancedMesh(geometry, material, COUNT);
  const colors = ["#d99a4e", "#b87434", "#f0c985", "#4a2110"].map((c) => new THREE.Color(c));
  for (let n = 0; n < COUNT; n++) mesh.setColorAt(n, colors[n % colors.length]);
  mesh.visible = false;
  scene.add(mesh);

  const bits = Array.from({ length: COUNT }, () => ({ x: 0, y: 0, vx: 0, vy: 0, size: 1, spin: 0 }));
  const dummy = new THREE.Object3D();
  let frame = 0;
  let age = 0;
  let last = 0;
  let height = 1;

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    height = h;
    renderer.setSize(w, h, false);
    Object.assign(camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 });
    camera.updateProjectionMatrix();
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas);
  resize();

  const tick = (now: number) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    age += dt;
    bits.forEach((b, n) => {
      b.vy -= height * 2.2 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      dummy.position.set(b.x, b.y, 0);
      dummy.rotation.set(age * b.spin, age * b.spin * 0.7, n);
      dummy.scale.setScalar(b.size * Math.max(0, 1 - age / 1.3));
      dummy.updateMatrix();
      mesh.setMatrixAt(n, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.visible = age < 1.3;
    renderer.render(scene, camera);
    if (mesh.visible) frame = requestAnimationFrame(tick);
  };

  return {
    burst() {
      const radius = height * 0.3;
      bits.forEach((b) => {
        const a = Math.random() * Math.PI * 2;
        const speed = height * (0.5 + Math.random() * 0.9);
        Object.assign(b, {
          x: Math.cos(a) * radius,
          y: Math.sin(a) * radius,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed + height * 0.35,
          size: 3 + Math.random() * Math.random() * 12,
          spin: 4 + Math.random() * 8,
        });
      });
      cancelAnimationFrame(frame);
      age = 0;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    },
    dispose() {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      geometry.dispose();
      material.dispose();
      mesh.dispose();
      renderer.dispose();
    },
  };
}
