import * as THREE from 'three';

export function initialView(angle: string) {
  switch (angle) {
    case 'front':
      return new THREE.Vector3(1, 0.066, 0);
    case 'rear':
      return new THREE.Vector3(-1, 0.215, -0.64);
    case 'side':
      return new THREE.Vector3(0, 0.087, -1);
    default:
      return new THREE.Vector3(0.812, 0.268, -1);
  }
}

/** Reduce the static mesh to a tight set of support points once. Unlike the
 * corners of a single bounding box this accounts for a van's sloping nose. */
export function silhouette(group: THREE.Group, bounds: THREE.Box3) {
  const cells = new Map<number, THREE.Box3>();
  const point = new THREE.Vector3();
  const size = bounds.getSize(new THREE.Vector3());
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const position = object.geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld);
      const x = Math.floor((31 * (point.x - bounds.min.x)) / size.x);
      const y = Math.floor((7 * (point.y - bounds.min.y)) / size.y);
      const key = x * 16 + y;
      if (!cells.has(key)) cells.set(key, new THREE.Box3());
      cells.get(key)!.expandByPoint(point);
    }
  });
  const center = bounds.getCenter(new THREE.Vector3());
  const points: THREE.Vector3[] = [];
  for (const { min, max } of cells.values()) {
    for (const x of [min.x, max.x])
      for (const y of [min.y, max.y])
        for (const z of [min.z, max.z]) {
          points.push(new THREE.Vector3(x, y, z).sub(center));
        }
  }
  return { center, points };
}

/** Solve the perspective frustum in the current orbit direction, including
 * the depth of the closest wheel. Optical shift recentres asymmetric views. */
export function frameVehicle(
  camera: THREE.PerspectiveCamera,
  { center, points }: ReturnType<typeof silhouette>,
  padding: number,
) {
  const direction = camera.position.clone().sub(center).normalize();
  const right = new THREE.Vector3().crossVectors(camera.up, direction).normalize();
  const up = new THREE.Vector3().crossVectors(direction, right);
  const ty = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) / padding;
  const tx = ty * camera.aspect;
  let near = 0,
    far = 0;
  for (const point of points) {
    const x = point.dot(right) / tx,
      y = point.dot(up) / ty,
      z = point.dot(direction);
    near = Math.max(near, z + camera.near);
    far = Math.max(far, z + Math.max(Math.abs(x), Math.abs(y)));
  }
  // Solve against projected extents. A near bumper and a distant trailer can have
  // very different perspective scales, particularly in head-on views.
  let shiftX = 0,
    shiftY = 0;
  for (let i = 0; i <= 10; i++) {
    const distance = i === 0 ? far : (near + far) * 0.5;
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const point of points) {
      const depth = distance - point.dot(direction);
      const x = point.dot(right) / depth,
        y = point.dot(up) / depth;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    if (maxX - minX > 2 * tx || maxY - minY > 2 * ty) {
      near = distance;
    } else {
      far = distance;
      shiftX = (minX + maxX) / (2 * tx * padding);
      shiftY = (minY + maxY) / (2 * ty * padding);
    }
  }
  camera.position.copy(center).addScaledVector(direction, far);
  camera.lookAt(center);
  camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[8] = shiftX;
  camera.projectionMatrix.elements[9] = shiftY;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
