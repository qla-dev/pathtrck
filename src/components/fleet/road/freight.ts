import * as THREE from 'three';
import { clamp, lerp, Parts, sides, tau, type Coating, type Point } from './parts';
import type { Layout } from './layout';

function doorGear(p: Parts, l: Layout) {
  const { back, deck, w, height } = l;
  const h = height - deck;
  const x = back - 0.016;
  for (const side of sides) {
    p.box([x, deck + h * 0.5, side * w * 0.484], [0.046, h - 0.182, w * 0.95], 'satin', 0.017);
    p.box([x - 0.022, deck + h * 0.5, side * w * 0.484], [0.033, h - 0.239, w * 0.892], 'porcelain', 0.015);
    for (const z of [0.19, 0.763]) {
      p.disc([x - 0.078, deck + h * 0.5, side * z * w], 0.023, h - 0.133, 'steel', 'y', 12);
      p.box([x - 0.092, deck + 0.418, side * (z * w - 0.083)], [0.054, 0.083, 0.228], 'steel', 0.01);
      for (const v of [0.087, 0.341, 0.751, 0.919]) {
        p.box([x - 0.087, deck + h * v, side * z * w], [0.062, 0.042, 0.103], 'satin');
      }
    }
    for (const v of [0.136, 0.408, 0.674, 0.884]) {
      p.box([x - 0.058, deck + h * v, side * w * 0.906], [0.045, 0.072, 0.205], 'steel', 0.01);
    }
    p.box([x - 0.015, deck + h * 0.5, side * w * 0.983], [0.074, h - 0.053, 0.057], 'steel');
    p.box([x - 0.058, deck + h * 0.5, side * w * 0.983], [0.016, h - 0.053, 0.039], 'red');
  }
}

function refrigeration(p: Parts, l: Layout) {
  const { cargoFront: x, height, w } = l;
  const y = height - 0.64;
  p.box([x + 0.178, y, 0], [0.417, 1.175, w * 1.275], 'porcelain', 0.095);
  p.box([x + 0.395, y - 0.128, 0], [0.041, 0.527, w * 1.15], 'trim', 0.02);
  for (let i = 0; i < 9; i++) p.box([x + 0.422, y - 0.32 + i * 0.05, 0], [0.016, 0.013, w * 1.113], 'seam');
  for (const side of sides) {
    p.disc([x + 0.219, height - 0.04, side * w * 0.287], 0.167, 0.022, 'trim', 'y');
    for (let i = 1; i < 4; i++) {
      const ring = new THREE.TorusGeometry(i * 0.04, 0.006, 4, 24);
      ring.rotateX(Math.PI / 2);
      p.add(ring, 'steel', [x + 0.219, height - 0.025, side * w * 0.287]);
    }
    p.box([x + 0.213, y + 0.147, side * w * 0.639], [0.241, 0.374, 0.018], 'trim', 0.009);
    for (let i = 0; i < 6; i++)
      p.box([x + 0.213, y + 0.004 + i * 0.058, side * w * 0.651], [0.237, 0.017, 0.024], 'steel');
  }
}

function enclosure(p: Parts, l: Layout, brand: Coating) {
  const { cargoFront: end, back, w, deck, height, cargoLength: len, spec } = l;
  const h = height - deck,
    mid = (end + back) / 2;
  const curtain = spec.body === 'curtain',
    container = spec.body === 'container';
  const ribs = Math.max(2, Math.round(len / (container ? 0.264 : 0.54)));
  p.box([mid, deck + h * 0.5, 0], [len, h, w * 2 - 0.083], curtain ? 'canvas' : 'porcelain', 0.031);
  for (const side of sides) {
    const z = side * w;
    const skin = (u: number, v: number) => {
      const wave = tau * ribs * u;
      const fold =
        Math.sin(wave + 0.77 * Math.sin(v * 6.5)) * 0.012 + 0.019 * Math.cos(wave * 2 + v * 2) * (1 - v) ** 4;
      return z + side * (curtain ? fold : container ? Math.cos(wave) * 0.023 : -0.038);
    };
    if (curtain || container) {
      p.surface(
        ribs * 8,
        curtain ? 16 : 1,
        (u, v) => [back + len * u, deck + h * v, skin(u, v)],
        curtain ? 'canvas' : 'pressed',
      );
    }
    const markWidth = Math.min(len * 0.677, h * 2.62);
    const logoSurface = (u: number, v: number): Point => {
      const t = 0.5 + (side * (u - 0.5) * markWidth) / len;
      const y = 0.562 + ((v - 0.5) * markWidth * 0.172) / h;
      return [back + t * len, deck + y * h, skin(t, y) + side * (container ? 0.015 : 0.008)];
    };
    p.surface(ribs * 7, 6, logoSurface, brand);
    for (const [offset, thickness, finish] of [
      [0.109, 0.104, 'navy'],
      [0.214, 0.036, 'blue'],
    ] as const) {
      p.surface(
        ribs * 10,
        2,
        (u, v) => {
          const t = offset + thickness * v;
          return [back + u * len, deck + t * h, skin(u, t) + side * 0.009];
        },
        finish,
      );
    }
    for (const x of [back + 0.028, end - 0.028]) {
      p.box([x, deck + h * 0.5, z], [0.099, h, 0.108], 'satin', 0.014);
      p.box([x, deck + h * 0.5, z + side * 0.054], [0.033, h - 0.17, 0.011], x < mid ? 'red' : 'amber');
    }
    p.box([mid, height - 0.037, z], [len + 0.04, 0.088, 0.113], 'satin', 0.018);
    p.box([mid, height - 0.083, z], [len, 0.024, 0.062], 'seam');
    p.box([mid, deck + 0.041, z], [len, 0.086, 0.117], 'steel', 0.015);
    if (curtain) {
      for (let i = 0; i < ribs; i++) {
        const x = back + (len * (i + 0.5)) / ribs;
        const strap = l.code === 'tarpaulin' ? h * 0.39 : 0.27;
        p.box([x, deck + strap / 2, z + side * 0.03], [0.045, strap, 0.028], 'trim');
        p.box([x, deck + 0.113, z + side * 0.052], [0.068, 0.14, 0.044], 'satin', 0.009);
        p.box([x, deck + 0.132, z + side * 0.076], [0.042, 0.073, 0.009], 'trim');
      }
    }
    if (spec.body === 'reefer') {
      for (let i = 0; i < 4; i++) p.box([mid, deck + 0.135 + i * 0.034, z], [len - 0.093, 0.012, 0.029], 'satin');
    }
    if (l.code === 'swap_body') {
      for (const x of [back + 0.86, end - 0.79]) p.box([x, deck - 0.113, z], [1.39, 0.088, 0.092], 'steel');
    }
  }
  doorGear(p, l);
  if (spec.body === 'reefer') refrigeration(p, l);
}

function vessel(p: Parts, l: Layout, mark: Coating) {
  const { back, cargoFront: end, cargoLength: len, deck, w, height } = l;
  const silo = l.spec.body === 'silo';
  const r = Math.min(w * 0.956, (height - deck) * 0.445);
  const y = deck + r + 0.065,
    mid = back + len / 2,
    cap = Math.min(len * 0.115, r * 0.39);
  const span = len - 2 * cap;
  const bottom = y - r,
    top = y + r;
  const tank = new THREE.CylinderGeometry(r, r, span, 64, 1, true);
  tank.rotateZ(Math.PI / 2);
  p.add(tank, 'satin', [mid, y, 0]);
  // Leave one uninterrupted bay for the wordmark on both sides of the tank.
  const outerBand = span * 0.4755;
  const innerBand = Math.min(span * 0.306, r * 2);
  const logo = innerBand * 1.62;
  const bandsPerEnd = Math.max(1, Math.ceil((outerBand - innerBand) / 1.55));
  for (const side of sides) {
    for (let i = 0; i <= bandsPerEnd; i++) {
      const x = mid + side * lerp(innerBand, outerBand, i / bandsPerEnd);
      const band = new THREE.TorusGeometry(r, 0.029, 8, 56);
      band.rotateY(Math.PI / 2);
      p.add(band, i === bandsPerEnd ? 'blue' : 'steel', [x, y, 0]);
    }
    p.surface(
      52,
      12,
      (u, v) => {
        const a = v * Math.PI * 0.5;
        return [
          mid + side * (span / 2 + cap * Math.sin(a)),
          y + Math.cos(u * tau) * r * Math.cos(a),
          Math.sin(u * tau) * r * Math.cos(a),
        ];
      },
      'satin',
    );
    p.surface(
      4,
      14,
      (u, v) => {
        const a = ((v - 0.5) * logo * 0.172) / r;
        return [mid + side * (u - 0.5) * logo, y + Math.sin(a) * (r + 0.006), side * Math.cos(a) * (r + 0.006)];
      },
      mark,
    );
    p.bar([back + cap, top + 0.177, side * 0.255], [end - cap, top + 0.177, side * 0.255], 0.017, 'steel');
    p.bar(
      [back + 0.101, deck - 0.046, side * w * 0.952],
      [end - 0.209, deck - 0.046, side * w * 0.952],
      0.064,
      'satin',
    );
  }
  const count = clamp(Math.round(len / 2), 2, 6);
  for (let i = 0; i <= count; i++) {
    const x = mid + lerp(-outerBand, outerBand, i / count);
    for (const side of sides) p.bar([x, top, side * 0.255], [x, top + 0.177, side * 0.255], 0.014, 'steel');
    if (i === count) continue;
    const hatch = x + outerBand / count;
    p.disc([hatch, top + 0.061, 0], 0.223, 0.085, 'steel', 'y');
    p.disc([hatch, top + 0.108, 0], 0.208, 0.024, 'satin', 'y');
    if (silo) {
      const cone = new THREE.CylinderGeometry(Math.min(0.72, (span / count) * 0.46), 0.121, 0.823, 24);
      p.add(cone, 'satin', [hatch, bottom - 0.026, 0]);
      p.box([hatch, bottom - 0.421, 0], [0.298, 0.103, 0.262], 'navy');
    }
  }
  p.box([mid, top + 0.019, 0], [span, 0.064, 0.513], 'steel');
  for (const side of sides)
    p.bar([back - 0.082, deck, side * 0.205], [back - 0.082, top + 0.15, side * 0.205], 0.026, 'steel');
  for (let i = 0; i <= 9; i++)
    p.bar(
      [back - 0.082, lerp(deck, top, i / 9), -0.204],
      [back - 0.082, lerp(deck, top, i / 9), 0.204],
      0.017,
      'satin',
    );
}

function openBody(p: Parts, l: Layout) {
  const { back, cargoFront: end, cargoLength: len, w, deck, height, spec, code } = l;
  const mid = back + len / 2;
  const dump = spec.body === 'dump',
    carrier = spec.body === 'carrier';
  const bed = l.low ? deck - 0.41 : deck;
  if (code === 'container_chassis') {
    for (const x of [back + 0.119, mid, end - 0.119]) {
      p.box([x, deck, 0], [0.207, 0.14, w * 2], 'navy');
      for (const side of sides) p.box([x, deck + 0.101, side * w * 0.93], [0.11, 0.068, 0.132], 'amber');
    }
    return;
  }
  if (carrier) {
    for (const side of sides) {
      for (const y of [deck, height - 0.581]) {
        const pitch = y === deck ? 0.021 : -0.068;
        p.box([mid, y, side * w * 0.661], [len, 0.116, 0.58], 'satin', 0.024, pitch);
        p.box([mid, y, side * w * 0.959], [len, 0.156, 0.074], 'navy', 0.016, pitch);
        for (let i = 0; i < len / 0.204; i++) {
          const x = back + i * 0.204;
          p.box([x, y + (x - mid) * pitch + 0.057, side * w * 0.66], [0.068, 0.018, 0.458], 'seam', 0.006, pitch);
        }
      }
      for (const x of [back + 0.271, mid, end - 0.313]) {
        p.bar(
          [x, deck - 0.126, side * w * 0.961],
          [x + 0.192, height - 0.601 - (x - mid) * 0.068, side * w * 0.961],
          0.069,
          'navy',
        );
        p.bar(
          [x + (x > mid ? -0.711 : 0.711), deck, side * w * 0.962],
          [x + 0.071, height - 1.045, side * w * 0.962],
          0.041,
          'steel',
        );
      }
    }
    return;
  }
  if (l.low) {
    const gooseneck = l.semi ? Math.min(len * 0.31, 3.95) : 1.16;
    const step = end - gooseneck;
    const bogie = Math.min(end - 0.8, Math.max(...l.axles) + l.radius * 1.45);
    for (const [a, b, y] of [
      [back, bogie, deck],
      [bogie, step, bed],
      [step, end, 1.2],
    ]) {
      p.box([(a + b) / 2, y, 0], [b - a, 0.166, w * 2], 'steel', 0.025);
      for (const side of sides) p.box([(a + b) / 2, y, side * w], [b - a, 0.124, 0.076], 'navy', 0.017);
    }
    for (const x of [step, bogie]) p.box([x, (bed + deck) / 2, 0], [0.122, 0.654, w * 2], 'steel', 0.021);
    for (const side of sides) {
      p.box([back + 0.422, deck + 0.798, side * w * 0.71], [1.693, 0.127, 0.54], 'steel', 0.029, 1.103);
    }
    return;
  }
  p.box([mid, bed, 0], [len, 0.143, w * 2], 'steel', 0.025);
  if (!dump && code !== 'dropside') {
    for (let i = 0; i < 8; i++)
      p.box([mid, bed + 0.08, w * ((i + 0.5) / 4 - 1)], [len - 0.027, 0.023, w * 0.232], 'satin');
    p.box([end - 0.045, deck + 0.523, 0], [0.103, 1.04, w * 2], 'steel', 0.019);
    return;
  }
  const h = dump ? Math.min(1.77, (height - deck) * 0.76) : 0.429;
  const finish = dump ? 'navy' : 'satin';
  for (const side of sides) {
    p.box([mid, bed + h * 0.5, side * (w - 0.067)], [len, h, 0.11], finish, 0.036);
    p.box([mid, bed + h, side * (w - 0.034)], [len + 0.074, 0.093, 0.154], dump ? 'blue' : 'steel', 0.023);
    const count = Math.ceil(len / (dump ? 0.775 : 1.612));
    for (let i = 0; i <= count; i++) {
      const x = lerp(back + 0.119, end - 0.113, i / count);
      p.box([x, bed + h * 0.5, side * w], [0.087, h, 0.094], dump ? 'steel' : 'seam', 0.014, dump ? -0.083 : 0);
      p.box([x, bed + 0.072, side * (w + 0.023)], [0.179, 0.055, 0.095], 'satin', 0.012);
    }
  }
  for (const x of [back, end]) p.box([x, bed + h * 0.5, 0], [0.115, h, 2 * w], finish, 0.034);
  if (dump) {
    p.box([end, bed + h + 0.076, 0], [0.353, 0.135, w * 2], 'navy', 0.026);
    for (let i = -2; i <= 2; i++) p.box([back - 0.077, bed + h / 2, w * i * 0.407], [0.073, h, 0.101], 'steel', 0.019);
  }
}

export function freight(p: Parts, l: Layout, brand: Coating) {
  const { spec, cargoFront: end, back, deck, cargoLength: len, w } = l;
  if (spec.body === 'tanker' || spec.body === 'silo') vessel(p, l, brand);
  else if (spec.body === 'flatbed' || spec.body === 'carrier' || spec.body === 'dump') openBody(p, l);
  else enclosure(p, l, brand);
  if (!l.low)
    for (const side of sides) {
      const z = side * w;
      p.box([(end + back) / 2, deck - 0.062, z], [len, 0.144, 0.105], 'steel', 0.012);
      p.box([(end + back) / 2, deck - 0.052, z + side * 0.055], [len, 0.037, 0.011], 'satin');
      const count = Math.max(1, Math.ceil(len / 1.55));
      for (let i = 0; i < count; i++) {
        const x = back + ((i + 0.5) * len) / count;
        p.box([x, deck - 0.063, z + side * 0.065], [0.146, 0.079, 0.037], 'trim', 0.016);
        p.box([x, deck - 0.062, z + side * 0.086], [0.103, 0.045, 0.015], 'amber', 0.007);
      }
    }
  if (spec.tailLift) {
    p.box([back - 0.162, deck + 0.564, 0], [0.089, 1.213, w * 1.776], 'satin', 0.03);
    for (let i = 0; i < 8; i++) p.box([back - 0.211, deck + 0.062 + i * 0.141, 0], [0.014, 0.021, w * 1.76], 'steel');
  }
}
