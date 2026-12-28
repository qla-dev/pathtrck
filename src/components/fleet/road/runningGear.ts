import { Parts, sides, tau, type Point } from './parts';
import type { Layout } from './layout';

function wheel(p: Parts, x: number, r: number, side: number, face: number, dual: boolean, steering: boolean) {
  const width = r * 0.605;
  const at = (depth: number, dx = 0, dy = 0): Point => [x + dx * r, r * (1 + dy), side * (face + depth * r)];
  // Turned profiles for the tyre carcass, recessed tread channels and a rolled rim lip.
  function turn(profile: [number, number][], material: 'rubber' | 'satin' | 'chrome' | 'tread', inset = 0) {
    p.surface(
      48,
      profile.length - 1,
      (u, v) => {
        const [radius, depth] = profile[Math.round(v * (profile.length - 1))];
        return at(depth + inset, Math.cos(u * tau) * radius, Math.sin(u * tau) * radius);
      },
      material,
    );
  }
  for (let i = 0; i < (dual ? 2 : 1); i++) {
    turn(
      [
        [0.55, -0.6],
        [0.83, -0.62],
        [0.94, -0.585],
        [0.995, -0.53],
        [1, -0.43],
        [0.977, -0.418],
        [1, -0.4],
        [1, -0.32],
        [0.977, -0.305],
        [1, -0.29],
        [1, -0.21],
        [0.977, -0.195],
        [1, -0.18],
        [0.997, -0.075],
        [0.981, -0.032],
        [0.941, -0.008],
        [0.8, 0.018],
        [0.67, 0.01],
        [0.605, -0.018],
        [0.57, -0.06],
      ],
      'rubber',
      -i * 0.66,
    );
    p.disc(at(-0.34 - i * 0.66), r * 0.61, width * 0.87, 'tread');
  }
  turn(
    [
      [0.9, 0.003],
      [0.91, 0.004],
      [0.914, 0.001],
    ],
    'tread',
  );
  turn(
    [
      [0.72, 0.017],
      [0.734, 0.02],
      [0.74, 0.011],
    ],
    'tread',
  );
  turn(
    [
      [0.55, -0.07],
      [0.58, -0.01],
      [0.615, 0.009],
      [0.631, 0.006],
      [0.625, -0.014],
      [0.594, -0.05],
    ],
    'chrome',
  );
  const disk = steering ? 0.045 : -0.095;
  turn(
    [
      [0.59, -0.03],
      [0.55, -0.06],
      [0.515, disk - 0.03],
      [0.49, disk],
      [0.3, disk + 0.025],
      [0.25, disk + 0.06],
      [0, disk + 0.06],
    ],
    'satin',
  );
  const holes = r > 0.39 ? 10 : 12;
  for (let i = 0; i < holes; i++) {
    const a = (tau * i) / holes;
    p.disc(at(disk + 0.012, 0.419 * Math.cos(a), 0.419 * Math.sin(a)), r * 0.071, r * 0.015, 'trim', 'z', 12);
    if (r <= 0.39 && i % 2) continue;
    const x = 0.258 * Math.cos(a),
      y = 0.258 * Math.sin(a);
    p.disc(at(disk + 0.055, x, y), r * 0.048, r * 0.036, 'seam', 'z', 8);
    p.disc(at(disk + 0.085, x, y), r * 0.033, r * 0.035, 'chrome', 'z', 6);
  }
  p.disc(at(disk + 0.08), r * 0.196, r * 0.09, 'steel');
  p.disc(at(disk + 0.132), r * 0.164, r * 0.026, 'chrome');
  p.disc(at(disk + 0.148), r * 0.102, r * 0.01, 'trim');
}

function mudguard(p: Parts, x: number, r: number, edge: number, side: number, depth: number) {
  for (const lip of [true, false]) {
    p.surface(
      28,
      1,
      (u, v) => {
        const a = u * Math.PI;
        const radius = r * (lip ? 1.085 + v * 0.11 : 1.195);
        return [x + Math.cos(a) * radius, r + Math.sin(a) * radius, side * (edge - (lip ? 0 : v * depth))];
      },
      'trim',
    );
  }
  p.box([x - r * 1.15, r * 0.7, side * (edge - depth / 2)], [0.035, r, depth], 'tread');
}

export function runningGear(p: Parts, l: Layout) {
  const { length, w, radius: r, deck, tractor, trailerAsset, cabBack, vanNose, integral, axles, low } = l;
  const railY = low ? 0.52 : integral ? r * 1.1 : deck - 0.23;
  for (const side of sides) {
    p.box([0, railY, side * w * 0.38], [length - 0.29, r * 0.61, 0.145], 'trim');
    p.box([0, railY - 0.08, side * w * 0.38], [length - 0.29, 0.04, 0.2], 'tread');
  }
  if (integral) p.box([0, railY, 0], [length - 0.45, 0.25, w * 1.28], 'tread', 0.04);
  axles.forEach((x, index) => {
    const inside = integral || (!trailerAsset && x > cabBack + r * 0.65);
    const steering = index < l.steerCount;
    const dual = !steering && !trailerAsset && !integral;
    const edge = (inside ? l.cabW : w) - 0.035;
    p.disc([x, r, 0], r * 0.2, 2 * edge - r, 'trim');
    p.disc([x, r, 0], r * 0.46, r * 0.8, 'tread', 'z', 16);
    for (const side of sides) {
      wheel(p, x, r, side, edge, dual, steering);
      if (!inside) mudguard(p, x, r, edge + 0.02, side, dual ? 0.66 : 0.37);
      p.box([x, r * 1.55, side * w * 0.41], [r * 1.6, r * 0.33, 0.16], 'tread');
    }
  });
  if (integral) return;
  const rear = Math.max(...axles.slice(l.steerCount));
  const from = rear + r * 1.36;
  const to = trailerAsset
    ? l.front - 2.51
    : Math.min(cabBack - 0.09, ...axles.slice(0, l.steerCount).map((x) => x - r * 1.29));
  const gap = to - from;
  if (gap > 0.35 && !low)
    for (const side of sides) {
      if (trailerAsset || gap > 2.45) {
        const z = side * (w - 0.09);
        for (const y of [0.43, 0.68]) p.box([from + gap / 2, y, z], [gap, 0.103, 0.052], 'satin', 0.014);
        for (const x of [from + 0.12, to - 0.12]) p.box([x, 0.69, z - side * 0.06], [0.075, 0.7, 0.05], 'trim');
        p.box([from + gap / 2, 0.718, side * w * 0.68], [Math.min(gap, 1.2), 0.49, 0.46], 'trim', 0.035);
      } else {
        const z = side * (w - 0.357),
          h = vanNose ? 0.39 : 0.574;
        const y = deck - h / 2 - 0.133;
        p.box([from + gap / 2, y, z], [gap, h, 0.56], 'satin', 0.108);
        for (const x of [from + gap * 0.22, to - gap * 0.22]) {
          p.box([x, y, z], [0.061, h + 0.018, 0.585], 'trim', 0.025);
          p.box([x, y, z + side * 0.294], [0.027, h - 0.035, 0.013], 'steel');
        }
        p.disc([to - gap * 0.37, y + h * 0.5, z + side * 0.17], 0.066, 0.05, 'trim', 'y');
      }
    }
  if (tractor) {
    p.box([l.fifthWheel, deck - 0.145, 0], [1.12, 0.13, 1.06], 'steel', 0.04);
    p.disc([l.fifthWheel, deck - 0.052, 0], 0.5, 0.095, 'trim', 'y');
    p.disc([l.fifthWheel, deck, 0], 0.12, 0.008, 'black', 'y');
    p.box([l.fifthWheel - 0.27, deck, 0], [0.45, 0.015, 0.108], 'black');
    for (let i = 0; i < 3; i++) {
      p.surface(
        84,
        6,
        (u, v) => {
          const turn = u * tau * 12,
            tube = v * tau;
          return [
            cabBack - 0.165 + Math.cos(turn) * (0.062 + 0.013 * Math.cos(tube)),
            deck + 0.07 + 0.72 * u + 0.013 * Math.sin(tube),
            (i - 1) * 0.2 + 0.062 * Math.sin(turn),
          ];
        },
        i === 1 ? 'red' : i === 2 ? 'amber' : 'trim',
      );
    }
  }
}
