import * as THREE from 'three';

/** Linear HDR studio panorama. Broad softboxes provide moving reflections on the
 * windscreen, shoulders and rims without a network dependency or a visible skybox. */
export function studioLighting(scene: THREE.Scene, span: number) {
  const width = 512,
    height = 256;
  const pixels = new Uint16Array(width * height * 4);
  const half = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < height; j++) {
    const elevation = (j / height - 0.5) * Math.PI;
    for (let i = 0; i < width; i++) {
      const phi = (i / width) * Math.PI * 2;
      const ceiling = Math.max(0, Math.sin(elevation));
      const horizon = Math.exp(-((elevation - 0.105) ** 2) * 44);
      let light = elevation < 0 ? 0.19 + 0.23 * Math.abs(elevation) : 0.18 + 0.57 * ceiling + 0.28 * horizon;
      const strip = (angle: number, y: number, length: number, thickness: number) => {
        const distance = Math.acos(Math.cos(phi - angle));
        return Math.exp(-((distance / length) ** 8) - (Math.abs(elevation - y) / thickness) ** 8);
      };
      light +=
        4.4 * strip(1.1, 0.67, 0.75, 0.132) +
        3 * strip(4.74, 0.97, 0.86, 0.137) +
        2.7 * strip(3.48, 0.333, 0.323, 0.101) +
        3.7 * strip(5.74, 0.378, 0.34, 0.079) +
        2.9 * strip(2.54, 0.78, 0.172, 0.625) +
        1.6 * strip(0.33, 0.21, 0.361, 0.09);
      const pos = (j * width + i) * 4;
      pixels[pos] = half(light * (0.965 - 0.136 * horizon));
      pixels[pos + 1] = half(light);
      pixels[pos + 2] = half(light * (1.045 + 0.216 * horizon));
      pixels[pos + 3] = half(1);
    }
  }
  const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  scene.environment = texture;
  scene.environmentIntensity = 0.8;
  const key = new THREE.DirectionalLight('#fff5e9', 1.89);
  key.position.set(0.61 * span, 1.13 * span, -0.46 * span);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  const extent = span * 0.745;
  Object.assign(key.shadow.camera, { left: -extent, right: extent, bottom: -extent, top: extent, far: span * 4 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.00018;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 3;
  const rim = new THREE.DirectionalLight('#dcebff', 1.26);
  rim.position.set(-span, 0.69 * span, 0.82 * span);
  scene.add(key, rim, new THREE.HemisphereLight('#f3f9ff', '#c8cfdb', 0.383));
  return () => {
    key.shadow.dispose();
    texture.dispose();
  };
}

/** Bake contact falloff under each independent chassis and each tyre. */
export function contactShadows(scene: THREE.Scene, group: THREE.Group) {
  group.traverse((child) => {
    const shape = child.userData.footprint;
    if (!shape) return;
    const { length, width, axles, radius } = shape;
    const xSize = length + width * 1.61,
      zSize = width * 2.42;
    const cols = 384,
      rows = 160;
    const pixels = new Uint8Array(cols * rows * 4);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const x = (i / cols - 0.5) * xSize,
          z = Math.abs((j / rows - 0.5) * zSize);
        const d = Math.max(0, Math.abs(x) - length * 0.387) ** 2 + Math.max(0, z - width * 0.293) ** 2;
        let opacity = 0.46 * Math.exp(-d * 3.2) + 0.168 * Math.exp(-d * 1.01);
        for (const axis of axles) {
          const distance = ((x - axis) * 0.735) ** 2 + (z - width * 0.5 + radius * 0.375) ** 2;
          opacity += 0.8 * Math.exp(-distance * 22) + 0.31 * Math.exp(-distance * 5);
        }
        const index = (j * cols + i) * 4;
        pixels[index] = 4;
        pixels[index + 1] = 9;
        pixels[index + 2] = 13;
        pixels[index + 3] = Math.min(254, opacity * 255);
      }
    const map = new THREE.DataTexture(pixels, cols, rows);
    map.magFilter = map.minFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(xSize, zSize),
      new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.copy(child.getWorldPosition(new THREE.Vector3()));
    shadow.position.y = -0.007;
    scene.add(shadow);
  });
}
