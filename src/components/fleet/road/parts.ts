import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Point = [number, number, number];
export type Surface = (u: number, v: number) => Point;
export const sides = [-1, 1] as const;
export const { clamp, lerp } = THREE.MathUtils;
export const tau = 2 * Math.PI;

const finish = (color: string, roughness: number, metalness = 0, glow = 0) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    side: THREE.DoubleSide,
    emissive: color,
    emissiveIntensity: glow,
  });

function finishes() {
  return {
    paint: finish('#eef3f7', 0.26, 0.22),
    porcelain: finish('#fafbfc', 0.36, 0.06),
    pressed: finish('#e2eaf0', 0.31, 0.2),
    canvas: finish('#e1eaf2', 0.77),
    blue: finish('#00ace1', 0.23, 0.33),
    navy: finish('#123459', 0.28, 0.37),
    black: finish('#0c1016', 0.84),
    rubber: finish('#24262a', 0.78),
    tread: finish('#16181c', 0.85),
    trim: finish('#262c33', 0.45, 0.1),
    seam: finish('#4c565e', 0.5),
    steel: finish('#808d99', 0.39, 0.68),
    satin: finish('#c3ccd3', 0.3, 0.61),
    chrome: finish('#ecf2f8', 0.16, 0.92),
    glass: finish('#142433', 0.115, 0.38),
    glazing: new THREE.MeshStandardMaterial({
      color: '#344e64',
      roughness: 0.12,
      metalness: 0.22,
      envMapIntensity: 2.6,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.64,
      depthWrite: false,
    }),
    mirror: finish('#89a6bb', 0.08, 0.85),
    led: finish('#eefaff', 0.15, 0.34, 0.75),
    red: finish('#d01422', 0.2, 0.27, 0.12),
    amber: finish('#ff8d18', 0.25, 0.18, 0.26),
  };
}
export type Finish = keyof ReturnType<typeof finishes>;
export type Coating = Finish | THREE.Material;

/** Metres. X points towards the nose, Y up, ground at zero.
 * Bake transforms once and batch static details by finish to keep orbiting inexpensive. */
export class Parts {
  private batches = new Map<THREE.Material, THREE.BufferGeometry[]>();
  readonly materials = finishes();
  readonly group = new THREE.Group();

  add(geometry: THREE.BufferGeometry, finish: Coating, at?: Point) {
    if (at) geometry.translate(...at);
    const material = typeof finish === 'string' ? this.materials[finish] : finish;
    if (!this.batches.has(material)) this.batches.set(material, []);
    // RoundedBoxGeometry has no index. Retain indexing on the much denser swept surfaces.
    if (!geometry.index) geometry.setIndex(Array.from({ length: geometry.attributes.position.count }, (_, i) => i));
    this.batches.get(material)!.push(geometry);
  }

  build() {
    for (const [material, parts] of this.batches) {
      const geometry = parts.length === 1 ? parts[0] : mergeGeometries(parts);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = !material.transparent;
      mesh.receiveShadow = !material.transparent;
      this.group.add(mesh);
      if (parts.length > 1) parts.forEach((p) => p.dispose());
    }
    this.batches.clear();
    return this.group;
  }

  box(at: Point, size: Point, finish: Coating, radius = 0, pitch = 0) {
    if (size.some((value) => value <= 0)) return;
    const geometry = radius
      ? new RoundedBoxGeometry(...size, radius > 0.05 ? 3 : 1, radius)
      : new THREE.BoxGeometry(...size);
    if (pitch) geometry.rotateZ(pitch);
    this.add(geometry, finish, at);
  }

  disc(at: Point, radius: number, width: number, finish: Coating, axis: 'x' | 'y' | 'z' = 'z', segments = 32) {
    const geometry = new THREE.CylinderGeometry(radius, radius, width, segments);
    if (axis === 'x') geometry.rotateZ(Math.PI / 2);
    if (axis === 'z') geometry.rotateX(Math.PI / 2);
    this.add(geometry, finish, at);
  }

  bar(a: Point, b: Point, radius: number, finish: Coating, segments = 8) {
    const start = new THREE.Vector3(...a),
      end = new THREE.Vector3(...b);
    const direction = end.clone().sub(start);
    const geometry = new THREE.CylinderGeometry(radius, radius, direction.length(), segments);
    geometry.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()),
    );
    this.add(geometry, finish, start.lerp(end, 0.5).toArray());
  }

  line(points: Point[], radius: number, finish: Coating) {
    for (let i = 1; i < points.length; i++) this.bar(points[i - 1], points[i], radius, finish, 6);
  }

  surface(cols: number, rows: number, point: Surface, finish: Coating) {
    const vertices: number[] = [],
      uv: number[] = [],
      indices: number[] = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const u = i / cols,
          v = j / rows;
        vertices.push(...point(u, v));
        uv.push(u, v);
        if (i && j) {
          const d = j * (cols + 1) + i,
            c = d - 1,
            b = d - cols - 1,
            a = b - 1;
          indices.push(a, b, c, b, d, c);
        }
      }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    this.add(geometry, finish);
  }
}

export function artwork(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  if (typeof document === 'undefined') return new THREE.MeshBasicMaterial();
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d');
  if (c) draw(c);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.48,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}

export function makeWordmark() {
  return artwork(1024, 176, (c) => {
    c.save();
    c.translate(0, 6);
    c.scale(6.6, 6.6);
    const gradient = c.createLinearGradient(4, 19, 20, 5);
    ['#facc15', '#22c55e', '#3b82f6', '#ef4444', '#f97316'].forEach((color, i) => gradient.addColorStop(i / 4, color));
    c.fillStyle = gradient;
    c.fill(
      new Path2D(
        'M12 1.75C13.35 6.65 17.35 10.65 22.25 12C17.35 13.35 13.35 17.35 12 22.25C10.65 17.35 6.65 13.35 1.75 12C6.65 10.65 10.65 6.65 12 1.75Z',
      ),
    );
    c.restore();
    c.font = 'bold 125px Arial, sans-serif';
    c.fillStyle = '#123155';
    c.fillText('Freightbook', 164, 130);
    c.fillStyle = '#00a7d8';
    c.fillText('.ai', 164 + c.measureText('Freightbook').width, 130);
  });
}

export function numberPlate(parts: Parts, x: number, y: number, direction: number, plate?: string | null) {
  const width = 0.52;
  parts.box([x, y, 0], [0.035, 0.134, width + 0.025], 'trim', 0.01);
  parts.box([x + direction * 0.02, y, 0], [0.009, 0.113, width], 'porcelain');
  parts.box([x + direction * 0.026, y, direction * 0.238], [0.005, 0.112, 0.044], 'navy');
  if (!plate) return;
  const label = artwork(512, 104, (c) => {
    c.font = 'bold 83px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillStyle = '#14191e';
    c.fillText(plate.slice(0, 24), 256, 83, 500);
  });
  parts.surface(1, 1, (u, v) => [x + direction * 0.028, y + (v - 0.5) * 0.101, direction * (0.196 - u * 0.44)], label);
}
