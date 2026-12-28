import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { buildGarageFleet, FLEET_SLOTS } from './garageFleet';
import { autoPlan, planningRestriction, readPlan, revalidate, validEquipment, vehicleEquipment, type Cargo } from './model';

const van = {
  id: 17, make: 'Mercedes-Benz', model: 'Sprinter', registration_number: 'VAN-17', capacity_kg: 1280,
  features: {
    resource_type: 'cargo_van', body_type_code: 'panel_van',
    cargo_length_m: '3,45', cargo_width_m: 1.76, cargo_height_m: 1.89,
  },
};

test('the planner keeps a vehicle identity and requires door clearances for a closed body', () => {
  const input = JSON.stringify(van);
  const incomplete = vehicleEquipment(van);
  assert.equal(incomplete.vehicleId, '17');
  assert.equal(incomplete.registration, van.registration_number);
  assert.equal(incomplete.length, 3.45);
  assert.equal(incomplete.doorWidth, 0);
  assert.ok(!validEquipment(incomplete));
  const ready = vehicleEquipment({...van, features:{...van.features,door_width_m:'1,53',door_height_m:'1.73'}});
  assert.ok(validEquipment(ready));
  assert.ok(!validEquipment({...ready, doorWidth:1.8}));
  assert.ok(!validEquipment({...ready, doorHeight:2}));
  assert.equal(JSON.stringify(van), input);
});

test('open platforms, tractors, and special bodies have distinct planning rules', () => {
  const vehicle = (body_type_code:string) => ({...van,features:{...van.features,body_type_code,door_width_m:1.3,door_height_m:1.55}});
  const platform = vehicleEquipment({...van, features:{...van.features,body_type_code:'flatbed'}});
  assert.equal(platform.openTop,true);
  assert.equal(platform.doorWidth, platform.width);
  assert.ok(validEquipment(platform));
  assert.equal(planningRestriction(vehicle('none')),'selectTrailer');
  for(const body of ['tanker','silo','car_transporter']) {
    assert.equal(planningRestriction(vehicle(body)),'unsupportedBody');
    assert.ok(!validEquipment(vehicleEquipment(vehicle(body))));
  }
  assert.ok(!validEquipment(vehicleEquipment({...vehicle('box'),capacity_kg:120000})));
});

test('saved van plans retain measurements and check existing cargo against the doors and payload', () => {
  const equipment = vehicleEquipment({
    ...van, features: { ...van.features, door_width_m: 1.53, door_height_m: 1.73 },
  });
  const unit: Cargo = {
    id: 'pallet', name: 'Pallet', shape: 'pallet', length: 1.2, width: .8, height: 1.4, weight: 720,
    x: 0, y: 0, z: 0, placed: true, stackable: false, color: '#abcdef',
    customer: '', pickup: '', delivery: '', documents: '',
  };
  const cargo = [unit, { ...unit, id: 'overweight', x: 1.2 }, { ...unit, id: 'tall', weight: 50, height: 1.8, x: 1.2 }];
  const plan = readPlan(JSON.parse(JSON.stringify({ version: 1, name: 'Van', equipment, cargo })));
  assert.ok(plan);
  assert.deepEqual(plan.equipment, equipment);
  assert.deepEqual(plan.cargo.map(c => c.placed), [true, false, false]);
  assert.deepEqual(autoPlan(plan.cargo, equipment).map(c => c.placed), [true, false, false]);
  assert.equal(revalidate([unit], { ...equipment, doorWidth: .7 })[0].placed, false);
  assert.ok(cargo.every(c => c.placed));
});

test('garage parking is independent of planning data and respects its six physical bays', () => {
  const {document,Path2D} = globalThis;
  const ctx = {
    fillRect(){},save(){},translate(){},scale(){},restore(){},fill(){},fillText(){},beginPath(){},roundRect(){},
    measureText:()=>({width:200}),createLinearGradient:()=>({addColorStop(){}}),
  };
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>ctx})},Path2D:class{}});
  try {
    const rows = [van,...['tanker','none','flatbed','silo','box','box'].map((body_type_code,i)=>({
      id:18+i,registration_number:'TRK-'+i,features:{body_type_code,resource_type:body_type_code==='none'?'tractor_unit':'rigid_truck'},
    }))];
    const {parts} = buildGarageFleet(rows);
    assert.equal(parts.length,FLEET_SLOTS);
    assert.deepEqual(parts.map(p=>p.item.key),rows.slice(0,FLEET_SLOTS).map(v=>'vehicle:'+v.id));
    for(const part of parts) {
      assert.ok(!validEquipment(part.item.equipment));
      assert.ok(part.centre.y>0 && Number.isFinite(part.centre.y));
      assert.equal(part.object.userData.garageKey, part.item.key);
    }
  } finally { Object.assign(globalThis,{document,Path2D}); }
});
