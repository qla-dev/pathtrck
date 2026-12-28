import * as T from 'three';
import { cargoUnit, type CargoView, type DistributionUnit, type LoadDistribution } from '../loadDistribution';
import type { VehicleModelData } from '../vehicleModelSpec';
import { roadLayout, type Layout, type Spec } from './layout';
import { Parts, sides } from './parts';

function bay(layout: Layout) {
  const { integral, w, front, cabLength, cargoFront, back, height, deck, radius } = layout;
  // Keep the cab, chassis and wheel arches opaque even on a one-piece panel van.
  const nose = integral ? front - cabLength * .90 : cargoFront;
  const floor = integral ? radius * 2 + .04 : deck + (layout.spec.body === 'flatbed' ? .1 : .045);
  const rear = back + (integral ? .16 : .075);
  return { nose, floor, rear, length: nose - rear, width: w * (integral ? 1.72 : 1.89), height: height - floor - .09 };
}

const paint = (color: string) => new T.MeshStandardMaterial({ color, roughness: .82 });

/** Layout values are for rendering only. Package coordinates come from the distribution source. */
function cargoGeometry(space: ReturnType<typeof bay>, data: LoadDistribution) {
  const p = new Parts();
  const timber = paint('#ad7844'), paper = paint('#cb955c'), label = paint('#f8f6e9'), tape = paint('#ecc58c');
  const ink = paint('#4d4539'), kraft = paint('#d5a46b');
  const colors = new Map<string, T.MeshStandardMaterial>();
  const { length, height, width, floor, nose } = space;
  p.box([nose - length / 2, floor, 0], [length, .052, width + .07], 'seam');
  p.box([nose - .024, floor + height / 2, 0], [.05, height, width], 'satin');
  for (const side of sides) {
    p.box([nose - length / 2, floor + .026, side * width / 2], [length, .042, .042], 'steel');
  }

  function piece(unit: DistributionUnit, start: number, span: number) {
    const x = nose - (start + span / 2) * length;
    const z = (.5 - unit.z - unit.width / 2) * width;
    const y = floor + .027 + unit.y * height;
    const l = span * length * .965, h = unit.height * height * .985, w = unit.width * width * .98;
    if (Math.min(l, h, w) <= .001) return;
    if (!colors.has(unit.color)) colors.set(unit.color, paint(unit.color));
    const color = colors.get(unit.color)!;
    if (unit.shape === 'pipe' || unit.shape === 'drum') {
      const pipe = unit.shape === 'pipe';
      const r = Math.min(w, pipe ? h : l) / 2;
      p.disc([x, y + h / 2, z], r, pipe ? l : h, color, pipe ? 'x' : 'y');
      for (const side of sides) {
        p.disc([x + (pipe ? l * .34 * side : 0), y + h / 2 + (pipe ? 0 : h * .32 * side), z],
          r * 1.01, Math.min(.03, (pipe ? l : h) / 6), 'steel', pipe ? 'x' : 'y');
      }
      return;
    }

    const skid = unit.shape === 'pallet' ? Math.min(.14, h * .17) : 0;
    if (skid) {
      for (const shift of [-.42, 0, .42]) {
        p.box([x + shift * l, y + skid * .4, z], [l * .134, skid * .8, w], timber);
      }
      p.box([x, y + skid * .89, z], [l, skid * .22, w], tape);
    }
    const layers = data.source === 'plan' ? 1 : Math.max(1, Math.round((h - skid) / .49));
    const step = (h - skid) / layers;
    for (let layer = 0; layer < layers; layer++) {
      const cy = y + skid + step * (layer + .5);
      p.box([x, cy, z], [l, step * .976, w], data.source === 'plan' ? color : layer % 2 ? kraft : paper);
      for (const side of sides) {
        const face = z + side * (w / 2 + .003);
        p.box([x + .185 * l, cy, face], [l * .065, step * .99, .005], tape);
        const tag = Math.min(.19, step * .38);
        p.box([x - .248 * l, cy + .065 * step, face], [l * .25, tag, .007], label);
        if (layers > 1 && data.units.length < 20) {
          for (const mark of [-.08, -.063, -.03, -.006, .036, .051, .084]) {
            p.box([x + (mark - .248) * l, cy + .03 * step, face + side * .005],
              [l * (mark > 0 ? .009 : .015), tag * .36, .002], ink);
          }
          p.box([x - .268 * l, cy + .16 * step, face + side * .005], [l * .14, .01, .002], ink);
        }
      }
    }
    for (const side of sides) {
      p.box([x, y + skid + step * .19, z + side * (w / 2 + .008)], [l, step * .108, .005], color);
    }
  }
  for (const unit of data.units.slice(0, 300)) {
    const count = data.source === 'plan' ? 1 : Math.max(1, Math.round(unit.length * length / 1.1));
    const span = unit.length / count;
    for (let i = 0; i < count; i++) piece(unit, unit.x + i * span, span);
  }
  const group = p.build();
  group.name = 'cargo';
  return group;
}

export function createCargoView(root: T.Group, vehicle: VehicleModelData, spec: Spec) {
  const unit = cargoUnit(vehicle, spec);
  const body = unit?.trailer ? root.children.find((child): child is T.Group => child instanceof T.Group) : root;
  if (!unit || !body) return () => false;
  const layout = roadLayout(unit.source, unit.spec);
  const space = bay(layout);
  type BodyMesh = T.Mesh<T.BufferGeometry, T.MeshStandardMaterial | T.MeshBasicMaterial>;
  const solid = body.children.filter((m): m is BodyMesh => m instanceof T.Mesh &&
    (m.material instanceof T.MeshStandardMaterial || m.material instanceof T.MeshBasicMaterial));
  const cut = new T.Group(), shell = new T.Group();
  shell.name = 'cargo-shell';
  const finishes: ((paint: number, opacity: number) => void)[] = [];
  const tint = new T.Color('#34b9ee');
  // Keep the clipping boundary just clear of the front face as it lifts.
  const cutX = space.nose + .002;
  const planes = [
    new T.Plane(new T.Vector3(1, 0, 0), -cutX - body.position.x),
    new T.Plane(new T.Vector3(0, -1, 0), space.floor),
  ];
  const inside = planes.map(plane => plane.clone().negate());
  // Fleet meshes are batched by finish. Split only the cargo envelope with complementary
  // clipping planes so the opaque and transparent passes share the original geometry.
  for (const mesh of solid) {
    const material = mesh.material.clone();
    material.clippingPlanes = planes;
    material.clipIntersection = true;
    material.clipShadows = true;
    const front = new T.Mesh(mesh.geometry, material);
    front.receiveShadow = front.castShadow = mesh.castShadow;
    cut.add(front);
    const wall = mesh.material.clone();
    wall.clippingPlanes = inside;
    wall.transparent = true;
    const panel = new T.Mesh(mesh.geometry, wall);
    // Paint the decals last and fade them before the cargo becomes visible.
    if (wall.map) panel.renderOrder = 1;
    const glassAlpha = material.color.getHSL({ h: 0, s: 0, l: 0 }).l > .65 ? .14 : .35;
    finishes.push((paint, opacity) => {
      wall.color.copy(material.color).lerp(tint, .62 * (1 - paint));
      const alpha = wall.map ? T.MathUtils.smoothstep(paint, .78, 1) : T.MathUtils.lerp(glassAlpha, material.opacity, paint);
      wall.opacity = opacity * alpha;
      wall.depthWrite = material.depthWrite && paint > .5;
      panel.visible = wall.opacity > .001;
    });
    shell.add(panel);
  }
  if (unit.spec.body !== 'flatbed') {
    const rails = new Parts();
    for (const side of sides) {
      const z = side * (space.width / 2 + .025);
      const top = space.floor + space.height;
      rails.box([space.nose - space.length / 2, top, z], [space.length, .04, .048], 'steel');
      for (const x of [space.nose, space.rear]) {
        rails.box([x, top - space.height / 2, z], [.046, space.height, .046], 'satin');
      }
    }
    const frame = rails.build();
    for (const rail of [rails.materials.steel, rails.materials.satin]) {
      rail.transparent = true;
      rail.depthWrite = false;
      finishes.push((paint, opacity) => { rail.opacity = opacity * (1 - paint); });
    }
    frame.children.forEach(rail => { rail.castShadow = false; });
    shell.add(frame);
  }
  body.add(cut, shell);
  let previous: LoadDistribution | undefined, cargo: T.Group | undefined;
  let paint = 1, raised = 0;
  // Step from the last rendered pose so reversing a switch never restarts the motion.
  return (view: CargoView, data: LoadDistribution, speed = 1) => {
    const approach = (from: number, to: number) => {
      const next = T.MathUtils.lerp(from, to, speed);
      return Math.abs(to - next) < .005 ? to : next;
    };
    const open = view === 'open' ? 1 : 0;
    const finish = open ? paint : view === 'solid' ? 1 : 0;
    paint = raised === 1 ? finish : approach(paint, finish);
    raised = approach(raised, open);
    const reveal = paint < 1 || raised > 0;
    solid.forEach(m => { m.visible = !reveal; });
    cut.visible = reveal;
    shell.visible = reveal && raised < 1;
    if (shell.visible) {
      const lift = T.MathUtils.smoothstep(raised, 0, 1);
      shell.position.y = lift * layout.height * 1.3;
      shell.scale.setScalar(1 + lift * .08);
      // Clipping planes are in world space. Follow the moving body without lifting the cab.
      inside[0].constant = body.position.x + cutX * shell.scale.x;
      inside[1].constant = -(space.floor * shell.scale.y + shell.position.y);
      const opacity = 1 - T.MathUtils.smoothstep(lift, .35, 1);
      for (const apply of finishes) apply(paint, opacity);
    }
    if (previous !== data && reveal) {
      if (cargo) {
        body.remove(cargo);
        cargo.traverse(mesh => {
          if (mesh instanceof T.Mesh) { mesh.geometry.dispose(); mesh.material.dispose(); }
        });
      }
      cargo = cargoGeometry(space, data);
      body.add(cargo);
      previous = data;
    }
    if (cargo) cargo.visible = reveal;
    return paint !== finish || raised !== open;
  };
}
