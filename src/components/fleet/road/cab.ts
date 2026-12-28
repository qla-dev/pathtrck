import { lerp, Parts, sides, type Coating, type Point } from './parts';
import type { Layout } from './layout';
import { cabShell, type Shell } from './shell';
import { frontDetails } from './fascia';
import { interior } from './interior';

function windscreen(p: Parts, l: Layout, s: Shell) {
  const { face, belt, upper } = s;
  p.surface(
    48,
    16,
    (u, v) => {
      const t = (2 * u - 1) * 0.961;
      return face(t, lerp(belt, upper, v), 0.008 + 0.033 * (1 - t * t) * Math.sin(v * Math.PI));
    },
    'glazing',
  );
  for (const side of sides) {
    p.surface(
      6,
      18,
      (u, v) => {
        const round = 0.048 * ((1 - v) ** 16 + v ** 16);
        return face(side * lerp(0.926 - round, 0.966, u), lerp(belt, upper, v), 0.018);
      },
      'trim',
    );
  }
  s.strip(belt, 0.064, 0.947, 'trim', 0.023);
  s.strip(upper - 0.049, 0.049, 0.947, 'trim', 0.023);
  const count = l.bonnet ? 2 : 3;
  for (let i = 0; i < count; i++) {
    const middle = ((i - (count - 1) / 2) * 1.68) / count;
    p.bar(face(middle - 0.25, belt + 0.033, 0.05), face(middle, belt + 0.115, 0.064), 0.012, 'trim');
    p.surface(
      18,
      1,
      (u, v) => face(middle + ((u - 0.5) * 1.53) / count, belt + 0.11 + 0.054 * (u - 0.5) + v * 0.021, 0.07),
      'black',
    );
  }
  if (l.style.brow && !l.bonnet) {
    p.surface(46, 4, (u, v) => face((u * 2 - 1) * 0.993, upper - 0.073 + 0.143 * v, 0.092 - 0.063 * v), 'trim');
    for (const side of sides) {
      p.surface(8, 1, (u, v) => face(side * (0.76 + 0.105 * u), upper + 0.025 + 0.025 * v, 0.058), 'led');
    }
  }
}

function mirror(p: Parts, l: Layout, s: Shell, side: number) {
  const { belt, upper, section, sweep } = s;
  const van = l.bonnet;
  const x = section(belt).nose - sweep - 0.105;
  const y = belt + (upper - belt) * (van ? 0.17 : 0.4);
  const z = side * (l.cabW + (van ? 0.173 : 0.224));
  const height = van ? 0.271 : 0.475;
  const arm: Point = [x, y - height * 0.38, z];
  p.bar([x - 0.043, belt - 0.017, side * l.cabW * 0.934], arm, van ? 0.034 : 0.043, 'trim');
  if (!van) {
    p.bar([x, y + 0.33, z], [x, y - 0.407, z], 0.027, 'trim');
    p.bar([x, y + 0.33, z], [x - 0.25, upper - 0.06, side * l.cabW * 0.9], 0.027, 'trim');
    p.box([x, y - 0.35, z], [0.14, 0.163, 0.233], 'trim', 0.044);
    p.box([x - 0.072, y - 0.35, z], [0.015, 0.114, 0.186], 'mirror', 0.007);
  }
  p.box([x, y, z], [0.143, height, van ? 0.186 : 0.235], 'trim', 0.065);
  p.box([x - 0.071, y, z], [0.02, height * 0.85, van ? 0.15 : 0.19], 'mirror', 0.009);
  p.box([x + 0.059, y + 0.022, z], [0.056, height * 0.7, van ? 0.18 : 0.226], van ? 'trim' : 'paint', 0.026);
  if (van) p.box([x + 0.084, y - 0.043, z], [0.009, 0.026, 0.144], 'led', 0.004);
}

function handle(p: Parts, s: Shell, side: number, x: number, y: number) {
  p.box(s.flank(side, x, y, 0.006), [0.226, 0.077, 0.021], 'seam', 0.01);
  p.box(s.flank(side, x, y, 0.028), [0.191, 0.043, 0.048], 'trim', 0.019);
  p.disc(s.flank(side, x - 0.066, y, 0.053), 0.01, 0.005, 'satin', 'z', 10);
}

function sideDoor(p: Parts, l: Layout, s: Shell, side: number) {
  const { front, cabBack, bonnet, cabH, integral } = l;
  const { flank, belt, upper, section, sweep, sill, door } = s;
  const aPillar = (y: number) => section(y).nose - sweep;
  const sidePoint = (x: number, y: number, depth = 0.008) => flank(side, x, y, depth);
  const base = belt - 0.01;
  p.surface(
    20,
    16,
    (u, v) => {
      const y = lerp(belt, upper, v);
      return sidePoint(
        lerp(door + 0.069, aPillar(y) - 0.055, u),
        y,
        0.007 + 0.024 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI),
      );
    },
    'glazing',
  );
  for (const edge of sides) {
    p.surface(
      3,
      18,
      (u, v) => {
        const y = lerp(belt, upper, v);
        const offset = 0.042 + (0.069 + 0.068 * (v ** 15 + (1 - v) ** 15)) * u;
        return sidePoint(edge === 1 ? aPillar(y) - offset : door + offset, y, 0.017);
      },
      'trim',
    );
    p.surface(
      15,
      1,
      (u, v) => {
        const y = edge === 1 ? upper - 0.063 * v : belt + 0.042 * v;
        return sidePoint(lerp(door + 0.043, aPillar(y) - 0.038, u), y, 0.02);
      },
      'trim',
    );
  }
  const seam = (points: Point[], radius = 0.006, material: Coating = 'seam') => p.line(points, radius, material);
  const bottom = bonnet ? Math.max(sill + 0.09, l.radius * 0.93) : l.radius * 2.22;
  const wheelEnd = l.axles[0] - l.radius * 1.35;
  const leading = aPillar(belt) - 0.101;
  seam([
    sidePoint(door, bottom),
    sidePoint(door, Math.max(bottom, belt * 0.52)),
    sidePoint(door, Math.max(bottom, s.nose)),
    sidePoint(door, belt),
    sidePoint(door, upper),
    sidePoint(door + 0.058, upper + 0.033),
    sidePoint(aPillar(upper) - 0.06, upper + 0.033),
    sidePoint(aPillar(belt) - 0.008, belt),
    sidePoint(leading, belt - 0.095),
    sidePoint(leading, l.radius * 2.27),
  ]);
  if (wheelEnd > door) seam([sidePoint(door, bottom), sidePoint(wheelEnd, bottom)]);
  handle(p, s, side, door + 0.164, base - 0.109);
  if (bonnet) {
    const axis = l.axles[0];
    const sillStrip = (from: number, to: number) => {
      if (to <= from) return;
      p.box(sidePoint((from + to) / 2, sill + 0.061), [to - from, 0.124, 0.062], 'trim', 0.025);
      p.box(sidePoint((from + to) / 2, l.radius * 1.55, 0.011), [to - from, 0.116, 0.039], 'trim', 0.017);
      p.box(sidePoint((from + to) / 2, l.radius * 1.55 + 0.046, 0.034), [to - from, 0.009, 0.008], 'steel');
    };
    sillStrip(integral ? l.axles[1] + l.radius * 1.27 : cabBack + 0.124, axis - l.radius * 1.27);
    if (integral) sillStrip(cabBack + 0.12, l.axles[1] - l.radius * 1.27);
    p.box(sidePoint(axis + 0.015, l.radius * 2.51, 0.017), [0.119, 0.038, 0.021], 'amber', 0.009);
    // Bonnet shut-lines and pressed edges curve onto the side wings.
    const hoodEdge = Array.from({ length: 15 }, (_, i) =>
      s.face(side * (0.65 + i * 0.016), lerp(s.nose + 0.023, belt - 0.026, i / 14), 0.011),
    );
    seam(hoodEdge, 0.005);
  } else {
    const x = l.axles[0] + l.radius * 1.28;
    const len = front - x - 0.124;
    if (len > 0.1) {
      p.box(sidePoint(x + len * 0.45, sill + 0.334, 0.006), [len, 0.65, 0.055], 'trim', 0.022);
      for (let i = 0; i < 3; i++) {
        p.box(sidePoint(x + len * 0.45, sill + 0.074 + 0.224 * i, 0.047), [len - 0.024, 0.056, 0.126], 'satin', 0.014);
        p.box(sidePoint(x + len * 0.45, sill + 0.112 + 0.224 * i, 0.047), [len - 0.033, 0.023, 0.111], 'tread');
      }
    }
    const panel = door - cabBack - 0.16;
    if (panel > 0.17) {
      p.surface(4, 9, (u, v) => sidePoint(cabBack + 0.128 + panel * u, lerp(belt - 0.067, upper, v), 0.009), 'pressed');
      for (let i = 0; i < 3; i++) {
        const y = upper - 0.099 - i * 0.065;
        seam([sidePoint(cabBack + 0.179, y, 0.02), sidePoint(door - 0.11, y, 0.02)], 0.01, 'steel');
      }
    }
    const sash = Math.max(belt - 0.51, l.radius * 2.307);
    for (const [y, h, material] of [
      [sash, 0.085, 'navy'],
      [sash + 0.098, 0.037, 'blue'],
    ] as const) {
      p.surface(6, 2, (u, v) => sidePoint(lerp(cabBack + 0.13, front - sweep - 0.035, u), y + h * v, 0.011), material);
    }
    p.box(sidePoint(front - 0.42, belt * 0.655, 0.013), [0.121, 0.057, 0.037], 'amber', 0.018);
    seam([
      sidePoint(cabBack + 0.158, cabH - 0.088),
      sidePoint(cabBack + 0.158, belt),
      sidePoint(cabBack + 0.158, l.radius * 2.3),
    ]);
  }
  return door;
}

function cargoVan(p: Parts, l: Layout, s: Shell, side: number, door: number, wordmark: Coating) {
  const { back, cabH: h, radius: r, spec } = l;
  const { belt, upper, flank } = s;
  const from = back + 0.219,
    end = door - 0.066;
  const split = lerp(from, end, 0.555);
  const point = (x: number, y: number, d = 0.009) => flank(side, x, y, d);
  const windows = spec.body === 'bus' ? 7 : spec.body === 'car' ? 1 : 2;
  for (let i = 0; i < windows; i++) {
    const x0 = windows === 2 ? (i === 0 ? from : split + 0.022) : lerp(from, end, i / windows);
    const x1 = windows === 2 ? (i === 0 ? split - 0.022 : end) : lerp(from, end, (i + 1) / windows) - 0.03;
    const low = belt + 0.007,
      high = upper - 0.046;
    const glass = spec.body !== 'van';
    for (const [margin, depth, finish] of [
      [0, 0.006, glass ? 'black' : 'satin'],
      [0.02, 0.012, glass ? 'glass' : 'pressed'],
    ] as const) {
      p.surface(
        10,
        16,
        (u, v) => {
          const round = 0.065 * ((1 - v) ** 18 + v ** 18);
          return point(lerp(x0 + margin + round, x1 - margin - round, u), lerp(low + margin, high - margin, v), depth);
        },
        finish,
      );
    }
    // Keep the entire decal inside the wider rear pressing, clear of the sliding door.
    if (!glass && i === 0) {
      const width = Math.min((x1 - x0) * 0.82, (high - low) * 3.6);
      p.surface(
        8,
        3,
        (u, v) => point((x0 + x1) / 2 + side * (u - 0.5) * width, (low + high) / 2 + (v - 0.5) * width * 0.172, 0.016),
        wordmark,
      );
    }
  }
  if (spec.body !== 'van') return;
  for (const [y, thickness, finish] of [
    [belt - 0.257, 0.087, 'navy'],
    [belt - 0.167, 0.032, 'blue'],
  ] as const) {
    p.surface(12, 3, (u, v) => point(lerp(back + 0.116, door - 0.031, u), y + v * thickness, 0.012), finish);
  }
  const track = split - 0.015;
  const lower = Math.abs(track - l.axles[1]) < r * 1.3 ? r * 2.27 : r;
  p.line(
    [
      point(track, lower),
      point(track, Math.max(lower, belt * 0.52)),
      point(track, Math.max(lower, s.nose)),
      point(track, belt),
      point(track, upper),
      point(track, h - 0.113),
      point(door - 0.036, h - 0.113),
      point(door - 0.036, upper),
      point(door - 0.036, belt),
      point(door - 0.036, s.nose),
      point(door - 0.036, belt * 0.52),
      point(door - 0.036, r),
    ],
    0.006,
    'seam',
  );
  p.box(point((from + track) / 2, belt - 0.057, 0.018), [track - from, 0.051, 0.036], 'steel', 0.015);
  p.box(point((from + track) / 2, belt - 0.06, 0.04), [track - from - 0.021, 0.023, 0.009], 'trim');
  handle(p, s, side, door - 0.183, belt - 0.082);
  p.line([point(from, h - 0.114), point(l.front - s.top - 0.53, h - 0.114)], 0.008, 'satin');
}

export function buildCab(p: Parts, l: Layout, wordmark: Coating) {
  const shell = cabShell(p, l);
  interior(p, l, shell);
  windscreen(p, l, shell);
  frontDetails(p, l, shell);
  for (const side of sides) {
    const door = sideDoor(p, l, shell, side);
    mirror(p, l, shell, side);
    if (l.integral) cargoVan(p, l, shell, side, door, wordmark);
  }
  const roofEnd = l.front - shell.top - 0.462;
  for (let i = -2; i <= 2; i++) {
    p.box(
      [(roofEnd + l.cabBack + 0.26) / 2, l.cabH, i * l.cabW * 0.306],
      [roofEnd - l.cabBack - 0.26, 0.019, 0.054],
      'paint',
      0.009,
    );
  }
  if (!l.integral) {
    for (const side of sides) {
      p.box([l.cabBack - 0.006, l.cabH * 0.51, side * l.cabW * 0.76], [0.045, l.cabH * 0.73, 0.093], 'pressed', 0.021);
      p.box([l.cabBack - 0.011, l.cabH * 0.56, side * l.cabW * 0.71], [0.06, 0.31, 0.048], 'steel');
    }
    return;
  }
  // Twin rear doors with vertical lamp stacks, hinges, step and high-level brake lamp.
  const { face, strip, sill } = shell;
  strip(sill, 0.183, 0.997, 'trim', 0.049, true);
  p.box([l.back - 0.048, sill + 0.033, 0], [0.18, 0.094, l.cabW * 1.59], 'trim', 0.042);
  p.line(
    [face(0, sill + 0.192, 0.01, true), face(0, shell.belt, 0.01, true), face(0, l.cabH - 0.143, 0.01, true)],
    0.009,
    'trim',
  );
  strip(l.cabH - 0.113, 0.046, 0.176, 'red', 0.026, true);
  for (const side of sides) {
    const x = l.back;
    for (const [margin, depth, material] of [
      [0, 0.016, 'satin'],
      [0.016, 0.021, 'pressed'],
    ] as const) {
      p.surface(
        6,
        22,
        (u, v) => {
          const rounded = 0.067 * (v ** 18 + (1 - v) ** 18);
          const z = side * lerp(0.052 + rounded + margin, 0.779 - rounded - margin, u);
          return face(z, lerp(shell.belt + 0.014 + margin, shell.upper - margin, v), depth, true);
        },
        material,
      );
    }
    p.line(
      [
        face(side * 0.831, sill + 0.189, 0.009, true),
        face(side * 0.831, shell.belt, 0.009, true),
        face(side * 0.831, l.cabH - 0.148, 0.009, true),
        face(0, l.cabH - 0.148, 0.011, true),
      ],
      0.007,
      'seam',
    );
    const y = shell.belt - 0.195;
    for (const [dy, height, material] of [
      [-0.041, 0.669, 'trim'],
      [0, 0.565, 'red'],
      [0.201, 0.091, 'led'],
      [0.446, 0.061, 'amber'],
    ] as const) {
      p.surface(
        9,
        5,
        (u, v) =>
          face(
            side * (0.85 + 0.136 * u),
            y + dy + height * v,
            material === 'trim' ? 0.016 : material === 'red' ? 0.027 : 0.034,
            true,
          ),
        material,
      );
    }
    for (const h of [0.684, l.cabH - 0.378])
      p.box([x - 0.024, h, side * l.cabW * 0.798], [0.076, 0.056, 0.145], 'steel', 0.017);
    p.box([x - 0.101, sill + 0.123, side * l.cabW * 0.741], [0.018, 0.039, 0.16], 'red');
  }
  p.box([l.back - 0.028, shell.belt * 0.82, -0.137], [0.064, 0.074, 0.199], 'trim', 0.019);
}
