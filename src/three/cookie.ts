/**
 * The hero cookie: a mesh textured with a top-down photo of a real IriCookies Biscoff,
 * bitten as the visitor scrolls (the brand mark is a bitten cookie).
 */
import * as THREE from "three";

const SEG = 220;
const RINGS = 48;
const HEIGHT = 0.36;
const BOTTOM = -0.24;

/** Each bite is a cluster of circles, which leaves the scalloped edge of the logo. */
const BITES = [
  // Angles chosen so the bites end up facing the camera, showing the filling.
  { angle: -1.3, at: 0.12 },
  { angle: -3.1, at: 0.4 },
  { angle: 0.15, at: 0.68 },
].map((b) => ({
  ...b,
  circles: [
    { off: -0.28, d: 1.08, r: 0.32 },
    { off: 0, d: 1.0, r: 0.37 },
    { off: 0.28, d: 1.08, r: 0.32 },
  ].map((c) => ({ cx: Math.cos(b.angle + c.off) * c.d, cy: Math.sin(b.angle + c.off) * c.d, r: c.r })),
}));

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => 1 - Math.pow(1 - v, 4);
const baseRadius = (t: number) => 1 + 0.014 * Math.sin(3 * t + 1) + 0.01 * Math.sin(7 * t) + 0.006 * Math.sin(13 * t + 2);

function seeded(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

/** Distance from the centre to the edge along angle t, after the bites taken so far. */
function edge(t: number, sizes: number[]) {
  let r = baseRadius(t);
  const dx = Math.cos(t);
  const dy = Math.sin(t);
  BITES.forEach((bite, i) => {
    if (sizes[i] <= 0) return;
    for (const c of bite.circles) {
      const rad = c.r * sizes[i];
      const along = c.cx * dx + c.cy * dy;
      const disc = along * along - (c.cx * c.cx + c.cy * c.cy - rad * rad);
      if (along > 0 && disc > 0) r = Math.min(r, along - Math.sqrt(disc));
    }
  });
  return r;
}

function grid(cols: number, rows: number) {
  const g = new THREE.BufferGeometry();
  const n = (cols + 1) * (rows + 1);
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  const index: number[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      const b = a + cols + 1;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  g.setIndex(index);
  return g;
}

/** Speckled dough, multiplied over the vertex colours of the sides. */
function crumbTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 128;
  const x = c.getContext("2d")!;
  x.fillStyle = "#e9e3da";
  x.fillRect(0, 0, c.width, c.height);
  const rnd = seeded(7);
  for (let i = 0; i < 2600; i++) {
    x.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${rnd() * 0.55})` : `rgba(90,45,10,${rnd() * 0.3})`;
    x.beginPath();
    x.ellipse(rnd() * c.width, rnd() * c.height, 1 + rnd() * 6, 1 + rnd() * 4, rnd() * 3, 0, Math.PI * 2);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.x = 2;
  return t;
}

/** Luminance of the photo, used to raise the biscuit and chips off the surface. */
function reliefSampler(img: HTMLImageElement) {
  const n = 128;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.filter = "blur(1.5px)";
  x.drawImage(img, 0, 0, n, n);
  const d = x.getImageData(0, 0, n, n).data;
  return (u: number, v: number) => {
    const i = (Math.min(n - 1, Math.floor((1 - v) * n)) * n + Math.min(n - 1, Math.floor(u * n))) * 4;
    return d[i + 3] > 200 ? (d[i] * 0.3 + d[i + 1] * 0.6 + d[i + 2] * 0.1) / 255 - 0.5 : 0;
  };
}

export async function createCookie(canvas: HTMLCanvasElement, photo: string) {
  const image = await new Promise<HTMLImageElement>((ok, fail) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = fail;
    i.src = photo;
  });
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  scene.add(new THREE.HemisphereLight(0xfff9f2, 0xd9a0a8, 2.3));
  const sun = new THREE.DirectionalLight(0xfff0dc, 1.5);
  sun.position.set(-2.5, 3, 4);
  scene.add(sun);

  const map = new THREE.Texture(image);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = renderer.capabilities.getMaxAnisotropy();
  map.needsUpdate = true;
  const crumb = crumbTexture();

  const top = grid(SEG, RINGS);
  const side = grid(SEG, 10);
  const bottom = grid(SEG, 1);
  const topMat = new THREE.MeshStandardMaterial({ map, roughness: 0.78, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.1 });
  const sideMat = new THREE.MeshStandardMaterial({ map: crumb, bumpMap: crumb, bumpScale: 5, vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
  const bottomMat = new THREE.MeshStandardMaterial({ color: 0xa8652a, roughness: 0.95, side: THREE.DoubleSide });

  const cookie = new THREE.Group();
  cookie.add(new THREE.Mesh(top, topMat), new THREE.Mesh(side, sideMat), new THREE.Mesh(bottom, bottomMat));
  const stage = new THREE.Group();
  stage.add(cookie);
  scene.add(stage);

  const relief = reliefSampler(image);
  const height = (s: number, x: number, y: number, u: number, v: number) =>
    HEIGHT * (0.3 + 0.7 * Math.sqrt(Math.max(0, 1 - Math.pow(s, 4)))) +
    relief(u, v) * 0.11 * (1 - Math.pow(s, 6)) +
    0.012 * Math.sin(x * 11) * Math.sin(y * 9);

  const crust = new THREE.Color("#b46f2c");
  const dough = new THREE.Color("#f0bf74");
  const filling = new THREE.Color("#8d430c");
  const tmp = new THREE.Color();

  function shape(sizes: number[]) {
    const tp = top.attributes.position as THREE.BufferAttribute;
    const tu = top.attributes.uv as THREE.BufferAttribute;
    const sp = side.attributes.position as THREE.BufferAttribute;
    const su = side.attributes.uv as THREE.BufferAttribute;
    const sc = side.attributes.color as THREE.BufferAttribute;
    const bp = bottom.attributes.position as THREE.BufferAttribute;
    for (let c = 0; c <= SEG; c++) {
      const t = ((c % SEG) / SEG) * Math.PI * 2;
      const rMax = baseRadius(t);
      const r = edge(t, sizes);
      const bitten = r < rMax - 0.004;
      const cos = Math.cos(t);
      const sin = Math.sin(t);
      let rimZ = 0;
      for (let k = 0; k <= RINGS; k++) {
        const rr = (k / RINGS) * r;
        const x = cos * rr;
        const y = sin * rr;
        // The texture is disc-mapped: the unbitten rim is the circle's edge.
        const u = 0.5 + (cos * rr) / rMax / 2;
        const v = 0.5 + (sin * rr) / rMax / 2;
        const z = height(rr / rMax, x, y, u, v);
        const i = k * (SEG + 1) + c;
        tp.setXYZ(i, x, y, z);
        tu.setXY(i, u, v);
        if (k === RINGS) rimZ = z;
      }
      for (let k = 0; k <= 10; k++) {
        const f = k / 10; // 0 top rim, 1 base
        // A bitten wall slopes outwards going down, so the filling faces the viewer.
        const slope = Math.min(0.13, (rMax - r) * 0.9) * f;
        const bulge = bitten
          ? slope + 0.022 * Math.sin(c * 1.7 + k * 2.3) * Math.sin(f * Math.PI)
          : 0.035 * Math.sin(f * Math.PI);
        const i = k * (SEG + 1) + c;
        sp.setXYZ(i, cos * (r + bulge), sin * (r + bulge), rimZ + (BOTTOM - rimZ) * f);
        su.setXY(i, c / SEG, 1 - f);
        if (bitten) {
          const wobble = 0.1 * Math.sin(c * 0.31) + 0.05 * Math.sin(c * 0.9);
          const gooey = clamp((0.26 - Math.abs(f - 0.52 - wobble)) * 9);
          tmp.copy(dough).lerp(filling, gooey);
          if (f < 0.1) tmp.lerp(crust, 0.8);
        } else tmp.copy(crust).lerp(dough, 0.25 * Math.sin(f * Math.PI));
        sc.setXYZ(i, tmp.r, tmp.g, tmp.b);
      }
      const base = r + (bitten ? Math.min(0.13, (rMax - r) * 0.9) : 0);
      bp.setXYZ(c, cos * base, sin * base, BOTTOM);
      bp.setXYZ(SEG + 1 + c, 0, 0, BOTTOM);
    }
    for (const g of [top, side, bottom]) {
      for (const a of Object.values(g.attributes)) a.needsUpdate = true;
      g.computeVertexNormals();
    }
  }

  // Crumbs fly from each bite. Positions are a pure function of scroll, so they rewind.
  const PER_BITE = 34;
  const crumbs = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ roughness: 0.9 }),
    BITES.length * PER_BITE,
  );
  const rnd = seeded(31);
  const seeds = BITES.flatMap((b) =>
    Array.from({ length: PER_BITE }, () => {
      const a = b.angle + (rnd() - 0.5) * 0.8;
      return {
        at: b.at,
        from: new THREE.Vector3(Math.cos(a) * 0.82, Math.sin(a) * 0.82, rnd() * 0.25),
        vel: new THREE.Vector3(Math.cos(a) * (0.3 + rnd() * 0.9), Math.sin(a) * (0.3 + rnd() * 0.9), rnd() * 0.9),
        size: 0.012 + rnd() * rnd() * 0.055,
        spin: rnd() * 9,
      };
    }),
  );
  const crumbColors = ["#d99a4e", "#b96f28", "#8d430c", "#efc681"].map((c) => new THREE.Color(c));
  seeds.forEach((_, i) => crumbs.setColorAt(i, crumbColors[i % crumbColors.length]));
  crumbs.frustumCulled = false;
  stage.add(crumbs);
  const dummy = new THREE.Object3D();

  let progress = 0;
  let shaped = "";
  const pointer = { x: 0, y: 0 };

  function update(time: number) {
    const sizes = BITES.map((b) => ease(clamp((progress - b.at) / 0.09)));
    const key = sizes.map((s) => s.toFixed(3)).join();
    if (key !== shaped) {
      shaped = key;
      shape(sizes);
    }
    seeds.forEach((s, i) => {
      const life = clamp((progress - s.at) / 0.3);
      dummy.position.copy(s.from).addScaledVector(s.vel, life);
      dummy.position.y -= life * life * 1.5;
      dummy.rotation.set(s.spin * life, s.spin * 0.7 * life, 0);
      dummy.scale.setScalar(life <= 0 || life >= 1 ? 0 : s.size * (1 - life * life));
      dummy.updateMatrix();
      crumbs.setMatrixAt(i, dummy.matrix);
    });
    crumbs.instanceMatrix.needsUpdate = true;
    stage.rotation.x = -0.66 + pointer.y * 0.12 + progress * 0.08;
    stage.rotation.y = pointer.x * 0.18 + Math.sin(time * 0.6) * 0.05;
    stage.position.y = Math.sin(time * 1.1) * 0.025;
    cookie.rotation.z = -0.3 + progress * 1.1;
    crumbs.rotation.z = cookie.rotation.z;
    renderer.render(scene, camera);
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the whole cookie in frame on tall and wide canvases alike.
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.z = 1.22 / (half * Math.min(1, camera.aspect));
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  let visible = true;
  const seen = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  seen.observe(canvas);
  let frame = 0;
  const loop = (ms: number) => {
    frame = requestAnimationFrame(loop);
    if (visible) update(ms / 1000);
  };
  frame = requestAnimationFrame(loop);

  return {
    setProgress: (p: number) => (progress = clamp(p)),
    point: (x: number, y: number) => Object.assign(pointer, { x, y }),
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      seen.disconnect();
      [top, side, bottom, crumbs.geometry].forEach((g) => g.dispose());
      [topMat, sideMat, bottomMat, crumbs.material as THREE.Material].forEach((m) => m.dispose());
      map.dispose();
      crumb.dispose();
      renderer.dispose();
    },
  };
}
