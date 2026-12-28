import * as T from 'three';
import { buildVehicleModel } from '../fleet/buildVehicleModel';
import type { FleetVehicle } from './garageFleet';
import type { Equipment } from './model';

/** Display geometry only. The measured loading floor and cargo coordinates stay independent. */
export function vehicleExterior(vehicle: FleetVehicle, equipment: Equipment, ground: number) {
  const { group } = buildVehicleModel({ ...vehicle, linked_trailers: [] });
  group.rotation.y = Math.PI;
  const bounds = new T.Box3().setFromObject(group);
  const size = bounds.getSize(new T.Vector3());
  const middle = bounds.getCenter(new T.Vector3());
  const rear = equipment.length / 2 + .15;
  group.position.set(rear - bounds.max.x, ground - bounds.min.y, -middle.z);
  const centre = middle.add(group.position);
  const view = (aspect: number, tan: number) => {
    const direction = new T.Vector3(-.68, .42, 1).normalize();
    const right = new T.Vector3().crossVectors(T.Object3D.DEFAULT_UP, direction).normalize();
    const up = new T.Vector3().crossVectors(direction, right);
    // Allow room for the toolbars above and below the vehicle in both orientations.
    let distance = 0;
    for (const x of [-.5, .5]) for (const y of [-.5, .5]) for (const z of [-.5, .5]) {
      const corner = new T.Vector3(x, y, z).multiply(size);
      const width = Math.abs(corner.dot(right)) / (tan * aspect * .81);
      const height = Math.abs(corner.dot(up)) / (tan * .64);
      distance = Math.max(distance, corner.dot(direction) + Math.max(width, height));
    }
    return { target: centre, position: centre.clone().addScaledVector(direction, distance) };
  };
  return { group, view, vehicle, equipment, size, centre };
}
