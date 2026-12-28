import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import * as T from 'three';
import { buildVehicleModel } from './buildVehicleModel';
import { activeDistribution, cargoUnit, matchingPlan, plannedDistribution } from './loadDistribution';
import { createCargoView } from './road/cargoView';
import { browserPlanKey } from '../planning/model';

const loads = {
  '3': { weightKg: 11280, loads: 2, items: [
    { id: '1', name: 'A', weightKg: 6000 },
    { id: '2', name: 'B', weightKg: 5280 },
  ] },
};

test('tracking uses shipment weights and distinguishes missing measurements from an empty truck', () => {
  const active = activeDistribution(loads, '3', 24000);
  assert.equal(active.weight, 11280);
  assert.equal(active.units.length, 2);
  assert.equal(active.units[1].x, .25);
  assert.equal(active.units[1].length, .22);
  assert.equal(activeDistribution({}, '3', 24000).weight, 0);
  assert.equal(activeDistribution(null, '3', 24000).weight, null);
  const unknown = { ...loads['3'], items: [...loads['3'].items, { id: '3', name: 'C', weightKg: null }] };
  assert.equal(activeDistribution({ '3': unknown }, '3', 24000).weight, null);
  assert.equal(activeDistribution(loads, '3', 0).units[0].length, 6000/11280);
});

test('a scoped saved plan only supplies placed cargo for the matching vehicle', () => {
  const e = { truck: true, vehicleId: '3', registration: 'ABC', length: 4, width: 2,
    height: 2, payload: 1500, doorWidth: 1.8, doorHeight: 1.8 };
  const unit = { name: 'A', shape: 'box', color: '#345678', length: 1, width: .5, height: 1,
    weight: 200, x: 2, y: 0, z: 1, placed: true };
  const json = JSON.stringify({version:1, name:'Demo', equipment:e, cargo:[
    { ...unit, id:'A' }, { ...unit, id:'B', placed:false }, { ...unit, id:'C', x:4.1 },
  ]});
  assert.equal(browserPlanKey(1, 8), 'freightbook-loading-plan-v1-1-8');
  assert.notEqual(browserPlanKey(1, 8), browserPlanKey(1, 9));
  assert.notEqual(browserPlanKey(1, 8), browserPlanKey(2, 8));
  assert.equal(matchingPlan(json, '4', 'ABC'), null);
  assert.equal(matchingPlan('{', '3', 'ABC'), null);
  const plan = plannedDistribution(matchingPlan(json, '3', 'ABC')!);
  assert.equal(plan.weight, 200);
  assert.deepEqual(plan.units.map(u => [u.x, u.y, u.z, u.length, u.width, u.height]), [[.5,0,.5,.25,.25,.5]]);
});

test('see-through mode preserves the tractor and operates on the attached trailer only', () => {
  const tractor = { features:{resource_type:'tractor_unit',body_type_code:'none'} };
  assert.equal(cargoUnit(tractor), null);
  const vehicle = { ...tractor, linked_trailers:[{ features:{resource_type:'semi_trailer',body_type_code:'box'} }] };
  const { group, spec } = buildVehicleModel(vehicle);
  const trailer = group.children.find(child => child instanceof T.Group)!;
  const original = trailer.children.slice();
  const show = createCargoView(group, vehicle, spec);
  const data = activeDistribution(loads, '3', 24000);
  show('through', data);
  assert.ok(group.children.every(m => m.visible));
  assert.ok(original.every(m => !m.visible));
  assert.ok(trailer.getObjectByName('cargo')?.visible);
  group.updateMatrixWorld(true);
  const { min, max } = new T.Box3().setFromObject(trailer.getObjectByName('cargo')!);
  const half = trailer.userData.footprint.length / 2;
  assert.ok(min.x >= trailer.position.x - half && max.x <= trailer.position.x + half + .01);
  assert.ok(max.x - min.x > half);
  show('solid', data);
  assert.ok(original.every(m => m.visible));
  assert.ok(!trailer.getObjectByName('cargo')?.visible);
});

test('cargo walls fade, lift and reverse without moving or rebuilding the load', () => {
  const vehicle = { features: { resource_type: 'rigid_truck', body_type_code: 'curtainsider' } };
  const { group, spec } = buildVehicleModel(vehicle);
  const show = createCargoView(group, vehicle, spec);
  const data = activeDistribution(loads, '3', 24000);
  assert.equal(show('through', data), false);
  const shell = group.getObjectByName('cargo-shell')!;
  const cargo = group.getObjectByName('cargo')!;
  const position = cargo.getWorldPosition(new T.Vector3());
  const panel = shell.children.find(mesh => mesh instanceof T.Mesh && !mesh.material.map) as T.Mesh;
  const wall = panel.material as T.Material;
  const clear = wall.opacity;
  assert.equal(show('solid', data, .4), true);
  assert.ok(wall.opacity > clear && wall.opacity < 1);
  assert.equal(show('through', data), false);
  assert.equal(wall.opacity, clear);
  assert.equal(show('open', data, .4), true);
  const halfway = shell.position.y;
  assert.ok(shell.visible && halfway > 0);
  assert.equal(show('through', data, .5), true);
  assert.ok(shell.position.y > 0 && shell.position.y < halfway);
  assert.equal(show('open', data), false);
  assert.ok(!shell.visible && cargo.visible);
  assert.equal(show('solid', data, .4), true);
  assert.ok(shell.visible && shell.position.y > halfway);
  assert.equal(group.getObjectByName('cargo'), cargo);
  assert.deepEqual(cargo.getWorldPosition(new T.Vector3()), position);
  assert.equal(show('solid', data), false);
  assert.ok(!shell.visible && !cargo.visible);
});
