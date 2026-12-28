import * as T from 'three';

import { buildVehicleModel } from '../fleet/buildVehicleModel';
import { vehicleEquipment, type Equipment } from './model';

/** One of the company's own vehicles, as the vehicles API returns it. */
export type FleetVehicle = Record<string, unknown>;
export type GarageItem =
  | { kind: 'vehicle'; key: string; vehicle: FleetVehicle; equipment: Equipment }
  | { kind: 'container'; key: string; equipment: Equipment };

/** A pickable thing in the garage: its meshes, what it is, and the point a camera frames. */
export type GaragePart = { object: T.Object3D; item: GarageItem; centre: T.Vector3; materials: T.MeshStandardMaterial[] };

/**
 * Parking bays along the garage's outer side, in the garage's own frame (x along the room, z across it,
 * -z the outer wall). Two bays along x, three rows across, the outer row as far in from the wall as the
 * warehouse's outer racks; vehicles stand nose to the hall, with a walkway between rows so a mechanic can
 * reach every truck from the side.
 */
const BAYS = [-15, -10.5, -6].flatMap(z => [-8.5, 8.5].map(x => ({ x, z })));
export const FLEET_SLOTS = BAYS.length;
/** The registration on a plate that floats above the truck, like the scene's other labels. */
const plateSprite = (text: string) => {
  const font = 'bold 44px sans-serif', canvas = document.createElement('canvas'), ctx = canvas.getContext('2d')!;
  ctx.font = font; canvas.width = Math.ceil(ctx.measureText(text).width) + 48; canvas.height = 76;
  ctx.fillStyle = '#132638'; ctx.beginPath(); ctx.roundRect(0, 0, canvas.width, 76, 18); ctx.fill();
  ctx.font = font; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, canvas.width / 2, 40);
  const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(new T.SpriteMaterial({ map: texture, depthTest: false }));
  sprite.renderOrder = 10; sprite.scale.set(.4 * canvas.width / 76, .4, 1);
  return sprite;
};

/** Parking a vehicle needs its exterior only. Its interior is checked when the user plans a load. */
export function buildGarageFleet(vehicles: FleetVehicle[]) {
  const group = new T.Group(), parts: GaragePart[] = [];
  vehicles.slice(0, FLEET_SLOTS).forEach((vehicle, i) => {
    const bay = BAYS[i], equipment = vehicleEquipment(vehicle);
    // One physical unit per bay. A separately registered trailer has its own place in the list.
    const { group: exterior } = buildVehicleModel({ ...vehicle, linked_trailers: [] });
    const bounds = new T.Box3().setFromObject(exterior);
    const size = bounds.getSize(new T.Vector3()), middle = bounds.getCenter(new T.Vector3());
    const scale = Math.min(1, 15.4 / size.x, 3.2 / size.z, 4.6 / size.y);
    const height = size.y * scale;
    exterior.scale.setScalar(scale);
    exterior.position.set(-middle.x * scale, -bounds.min.y * scale, -middle.z * scale);
    const materials: T.MeshStandardMaterial[] = [];
    exterior.traverse(object => {
      if (!(object instanceof T.Mesh)) return;
      const m = object.material;
      if (m instanceof T.MeshStandardMaterial && !m.transparent && m.emissiveIntensity === 0) {
        m.emissive.set(0xffffff);
        materials.push(m);
      }
    });
    const parked = new T.Group();
    const plate = plateSprite(equipment.registration || '—');
    plate.position.set(0, height + .7, 0);
    parked.add(exterior, plate);
    parked.position.set(bay.x, 0, bay.z);
    const key = 'vehicle:' + String(vehicle.id);
    parked.userData.garageKey = key;
    group.add(parked);
    parts.push({
      object: parked, item: { kind: 'vehicle', key, vehicle, equipment },
      centre: new T.Vector3(bay.x, height / 2, bay.z), materials,
    });
  });
  return { group, parts };
}
