import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import * as THREE from 'three';
import { vehicleModelSpec, type VehicleModelData } from './vehicleModelSpec';
import { buildVehicleModel } from './buildVehicleModel';
import { frameVehicle, initialView, silhouette } from './road/framing';
import { roadLayout } from './road/layout';

const sprinter = { make: 'Mercedes-Benz', model: 'Sprinter', vehicle_type: 'Truck' };
const van = (wheelbase_variant: string, roof_variant: string) =>
  vehicleModelSpec({
    ...sprinter,
    features: { resource_type: 'cargo_van', body_type_code: 'panel_van', wheelbase_variant, roof_variant },
  });

test('recognises legacy van series and preserves registered chassis cab bodies', () => {
  assert.equal(vehicleModelSpec(sprinter).body, 'van');
  assert.equal(vehicleModelSpec(sprinter, true).body, 'van');
  assert.equal(vehicleModelSpec({ features: { resource_type: 'cargo_van' } }).body, 'van');
  const box = { ...sprinter, features: { resource_type: 'cargo_van', body_type_code: 'box' } };
  const l = roadLayout(box, vehicleModelSpec(box));
  assert.equal(l.spec.body, 'box');
  assert.equal(l.bonnet, true);
  assert.equal(l.integral, false);
  assert.equal(vehicleModelSpec({ features: { resource_type: 'tractor_unit' } }).body, 'tractor');
});

test('L and H variants independently affect only missing dimensions', () => {
  const short = van('L1', 'H1'),
    tall = van('L1', 'H3'),
    extended = van('L4', 'H1');
  assert.equal(short.length, tall.length);
  assert.ok(short.height < tall.height);
  assert.equal(short.height, extended.height);
  assert.ok(short.length < extended.length);
  const recorded = vehicleModelSpec({
    ...sprinter,
    features: { wheelbase_variant: 'L4', roof_variant: 'H3', length_m: 5.87, height_m: 2.41 },
  });
  assert.equal(recorded.length, 5.87);
  assert.equal(recorded.height, 2.41);
});

test('truck, van and linked trailer stay inside the frame throughout an orbit', () => {
  const tractor = {
    make: 'Volvo',
    model: 'FH Aero',
    features: { resource_type: 'tractor_unit', body_type_code: 'none', axle_configuration: '6x4' },
  };
  const vehicles: VehicleModelData[] = [
    sprinter,
    tractor,
    {
      ...tractor,
      linked_trailers: [
        { features: { resource_type: 'semi_trailer', body_type_code: 'refrigerated', axle_configuration: '3_axles' } },
      ],
    },
    {
      make: 'MAN',
      model: 'TGX',
      features: { resource_type: 'rigid_truck', body_type_code: 'tipper', axle_configuration: '8x4' },
    },
  ];
  for (const vehicle of vehicles) {
    const { group, spec } = buildVehicleModel(vehicle);
    const bounds = new THREE.Box3().setFromObject(group);
    const fit = silhouette(group, bounds);
    const camera = new THREE.PerspectiveCamera(22, 1, 0.035, 1500);
    assert.ok(Math.abs(bounds.min.y) < 0.001, 'only tyres touch the road');
    assert.equal(group.userData.footprint.axles.length, spec.axles);
    assert.ok(group.children.length <= 26, 'details are batched by material');
    assert.equal(group.children.filter((child) => child instanceof THREE.Group).length, spec.trailers);
    for (const aspect of [862 / 304, 440 / 304, 328 / 192]) {
      camera.aspect = aspect;
      for (const view of ['front', 'side', 'rear', 'perspective', 'overhead']) {
        const direction = view === 'overhead' ? new THREE.Vector3(-0.1, 1, 0.05) : initialView(view);
        camera.position.copy(fit.center).add(direction);
        frameVehicle(camera, fit, 1.14);
        camera.updateMatrixWorld();
        for (const point of fit.points) {
          const { x, y, z } = point.clone().add(fit.center).project(camera);
          assert.ok(Math.abs(x) < 0.89 && Math.abs(y) < 0.89 && Math.abs(z) < 1, `${spec.body}, ${view}, ${aspect}`);
        }
      }
    }
    group.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        child.material.dispose();
      }
    });
  }
});
