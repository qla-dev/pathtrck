import { buildCab } from './cab';
import { freight } from './freight';
import { roadLayout, type Layout, type Spec } from './layout';
import { makeWordmark, numberPlate, Parts, sides, type Coating } from './parts';
import { runningGear } from './runningGear';
import { vehicleModelSpec, type VehicleModelData } from '../vehicleModelSpec';

function rearAssembly(p: Parts, l: Layout, coupled: boolean) {
  const { back, w, deck, tractor, semi, front, vehicle } = l;
  const y = deck - 0.312;
  if (l.integral) {
    numberPlate(p, back - 0.031, l.cabH * 0.261, -1, vehicle.registration_number);
    return;
  }
  p.box([back, y, 0], [0.158, 0.249, w * 1.95], 'trim', 0.034);
  numberPlate(p, back - 0.091, y, -1, vehicle.registration_number);
  if (!tractor) p.box([back - 0.035, 0.422, 0], [0.124, 0.132, w * 1.895], 'satin', 0.019);
  for (const side of sides) {
    p.box([back + 0.088, (y + 0.441) / 2, side * w * 0.519], [0.204, Math.max(0.069, y - 0.39), 0.097], 'trim');
    p.box([back - 0.094, y, side * w * 0.741], [0.064, 0.168, w * 0.403], 'red', 0.023);
    p.box([back - 0.129, y, side * w * 0.852], [0.015, 0.123, 0.096], 'amber', 0.006);
    p.box([back - 0.129, y, side * w * 0.636], [0.014, 0.089, 0.078], 'led');
    if (semi) {
      const foot = coupled ? deck - 0.697 : 0.031;
      const leg = deck - foot - 0.077;
      p.box([front - 2.342, foot + leg / 2, side * w * 0.673], [0.149, leg, 0.137], 'seam');
      p.box([front - 2.342, foot, side * w * 0.673], [0.307, 0.061, 0.276], 'trim');
    }
    if (vehicle.features?.resource_type === 'trailer') {
      p.bar([front - 0.041, deck - 0.197, side * 0.737], [front + 0.586, deck - 0.261, 0], 0.072, 'trim');
    }
  }
}

function unit(layout: Layout, wordmark: Coating, coupled = false) {
  const p = new Parts();
  runningGear(p, layout);
  if (!layout.trailerAsset) buildCab(p, layout, wordmark);
  if (!layout.integral && !layout.tractor) freight(p, layout, wordmark);
  rearAssembly(p, layout, coupled);
  const group = p.build();
  group.name = layout.spec.body;
  group.userData.footprint = {
    length: layout.length,
    width: layout.w * 2,
    axles: layout.axles,
    radius: layout.radius,
  };
  return group;
}

export function roadVehicle(vehicle: VehicleModelData, spec: Spec, simplified: boolean) {
  const mark = makeWordmark();
  const layout = roadLayout(vehicle, spec);
  const group = unit(layout, mark);
  const trailers =
    vehicle.linked_trailers ??
    Array.from({ length: spec.trailers }, (): VehicleModelData => ({
      features: {
        resource_type: layout.tractor ? 'semi_trailer' : 'trailer',
        body_type: spec.trailerBody,
        width_m: layout.w * 2,
        height_m: layout.height,
      },
    }));
  let back = layout.back;
  trailers.forEach((trailer, index) => {
    const coupled = layout.tractor && index === 0;
    const data = {
      ...trailer,
      linked_trailers: [],
      features: { resource_type: coupled ? 'semi_trailer' : 'trailer', ...trailer.features },
    };
    const next = roadLayout(data, vehicleModelSpec(data, simplified));
    const child = unit(next, mark, true);
    const nose = coupled && next.semi ? layout.cabBack - (next.spec.body === 'reefer' ? 0.57 : 0.32) : back - 0.64;
    child.position.x = nose - next.front;
    group.add(child);
    back = nose - next.length;
  });
  return { group, spec };
}
