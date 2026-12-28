import { clamp, lerp, numberPlate, Parts, sides, type Coating } from './parts';
import type { Layout } from './layout';
import type { Shell } from './shell';

function radiator(p: Parts, l: Layout, s: Shell) {
  const { style, bonnet } = l;
  const { belt, face } = s;
  const dynamical = ['iveco', 'renault', 'aero', 'daf', 'transit'].includes(style.id);
  const low = belt * (bonnet ? 0.466 : dynamical ? 0.285 : 0.314),
    high = belt * (bonnet ? 0.757 : 0.901);
  const wide = style.id === 'man' || style.id === 'scania';
  const span = clamp(style.grille + (bonnet ? 0.015 : 0.059), 0.49, bonnet ? 0.655 : 0.793);
  const taper = dynamical ? 0.188 : wide ? 0.031 : 0.119;
  const width = (v: number) =>
    span -
    taper * (1 - v) ** 2 -
    0.037 * (v ** 16 + (1 - v) ** 16) -
    (dynamical ? 0.075 * v ** 4 : 0) -
    (style.id === 'scania' ? 0.037 * Math.sin(Math.PI * v) ** 2 : 0);
  for (const [margin, depth, finish] of [
    [0, 0.023, 'chrome'],
    [0.019, 0.031, 'trim'],
    [0.035, 0.037, 'black'],
  ] as const) {
    p.surface(
      32,
      28,
      (u, v) => face((2 * u - 1) * (width(v) - margin), lerp(low + margin, high - margin, v), depth),
      finish,
    );
  }
  const bars = style.bars;
  for (let i = 0; i < bars; i++) {
    const t = (i + 0.59) / bars;
    const length = width(t) - 0.029;
    const y = lerp(low + 0.019, high - 0.022, t);
    const h = ((high - low) / bars) * (bonnet ? 0.245 : style.id === 'man' ? 0.675 : 0.476);
    const bright = i === bars - 1 || style.id === 'crafter' || style.id === 'mercedes' || style.id === 'sprinter';
    for (const [offset, d, finish] of [
      [0, 0.055, 'trim'],
      [0.35, 0.061, bright ? 'satin' : 'seam'],
    ] as const) {
      p.surface(
        24,
        1,
        (u, v) => {
          const a = u * 2 - 1;
          return face(a * length, y + h * ((v - 0.5) * (offset ? 0.28 : 1) + offset) + 0.012 * a * a, d);
        },
        finish,
      );
    }
  }
  for (let i = -5; i <= 5; i++) {
    p.surface(
      1,
      13,
      (u, v) => face((i * 0.163 + u * 0.012) * (width(v) - 0.03), lerp(low + 0.037, high - 0.034, v), 0.046),
      'trim',
    );
  }
  const badgeY = lerp(low, high, bonnet ? 0.59 : 0.826);
  const x = face(0, badgeY, 0.064)[0];
  const r = bonnet ? 0.091 : 0.123;
  p.disc([x, badgeY, 0], r, 0.021, 'chrome', 'x');
  p.disc([x + 0.013, badgeY, 0], r * 0.84, 0.01, 'trim', 'x');
  for (const sign of sides) {
    p.surface(
      1,
      8,
      (u, v) => [x + 0.02, badgeY + (v - 0.5) * r * 1.42, sign * r * (1 - Math.abs(2 * v - 1)) ** 2 * u * 0.71],
      'chrome',
    );
  }
  if (style.id === 'volvo' || style.id === 'aero') {
    p.surface(
      1,
      21,
      (u, v) => face((v * 2 - 1) * (width(v) - 0.03), lerp(low + 0.017, high - 0.027, v) + u * 0.034, 0.07),
      'chrome',
    );
  }
  if (!bonnet && ['scania', 'man', 'daf', 'renault'].includes(style.id)) {
    s.strip(high - 0.113, 0.139, span - 0.024, 'trim', 0.074);
    s.strip(high - 0.12, 0.017, span - 0.021, 'satin', 0.083);
  }
}

function lamps(p: Parts, l: Layout, s: Shell, side: number) {
  const { belt, face } = s;
  const { bonnet, style } = l;
  const inner = bonnet ? clamp(style.grille + 0.026, 0.565, 0.713) : clamp(0.858 - style.lamp, 0.643, 0.743);
  const base = belt * (bonnet ? 0.612 : 0.227);
  const height = bonnet ? 0.135 : 0.277;
  const rise = bonnet ? (style.id === 'transit' ? 0.153 : 0.062) : 0.017;
  function lens(from: number, end: number, y: number, h: number, depth: number, finish: Coating) {
    p.surface(
      24,
      5,
      (u, v) => {
        const t = lerp(from, end, u);
        const a = inner + (0.984 - inner) * t + (1 - v) * 0.018;
        return face(side * a, base + rise * t * t + height * (y + h * v) + 0.018 * t, depth);
      },
      finish,
    );
  }
  lens(0, 1, 0, 1, 0.029, 'trim');
  lens(0.043, 0.972, 0.122, 0.754, 0.036, 'steel');
  lens(0.091, 0.902, 0.194, 0.573, 0.041, 'glass');
  for (const u of [0.304, 0.644]) {
    lens(u - 0.123, u + 0.123, 0.231, 0.438, 0.046, 'chrome');
    lens(u - 0.086, u + 0.08, 0.275, 0.345, 0.051, 'mirror');
    lens(u - 0.041, u + 0.048, 0.313, 0.22, 0.056, 'led');
  }
  lens(0.061, 0.973, 0.775, 0.119, 0.056, 'led');
  lens(0.888, 0.966, 0.214, 0.399, 0.057, 'amber');
  lens(0.042, 0.104, 0.342, 0.507, 0.056, 'led');
  if (!bonnet) lens(0.035, 0.878, 0.085, 0.079, 0.058, 'led');
}

export function frontDetails(p: Parts, l: Layout, s: Shell) {
  const { belt, face, strip, sill } = s;
  const { bonnet } = l;
  if (bonnet) {
    // Follow the corner with shorter segments and offset the bumper in both
    // directions so its rounded edge stays clear of the painted wing.
    const bumperY = (v: number) => lerp(sill, belt * 0.45 + 0.045, v);
    p.surface(64, 16, (u, v) => {
      const t = Math.sin((u - 0.5) * Math.PI);
      const [x, y, z] = face(t, bumperY(v), 0.022);
      return [x, y, z + 0.013 * t ** 5];
    }, 'trim');
    strip(belt * 0.435, 0.025, 0.979, 'seam', 0.032);
    for (const side of sides) {
      const end = l.axles[0] + l.radius * 1.257;
      p.surface(
        12,
        16,
        (u, v) => {
          const y = bumperY(v);
          const x = lerp(s.section(y).nose - s.sweep + 0.022, end + 0.036 * (1 - v), u);
          return s.flank(side, x, y, 0.013);
        },
        'trim',
      );
    }
  } else {
    strip(sill, 0.095, 0.984, 'trim', 0.022);
    strip(belt * 0.925, 0.034, 0.955, 'trim', 0.034);
    strip(belt * 0.513, 0.018, 0.98, 'seam', 0.018);
    for (const side of sides) {
      const edge = l.style.id === 'man' ? 0.85 : 0.81;
      p.surface(
        10,
        12,
        (u, v) => face(side * (edge + 0.126 * u + 0.022 * (1 - v)), belt * (0.552 + 0.342 * v), 0.028),
        'pressed',
      );
      for (let i = 0; i < 3; i++) {
        p.surface(
          7,
          1,
          (u, v) => face(side * (edge + 0.036 + 0.073 * u), belt * (0.781 + i * 0.032) + v * 0.018, 0.039),
          'seam',
        );
      }
      const y = l.cabH - 0.119;
      p.surface(12, 2, (u, v) => face(side * (0.69 + u * 0.174), y + v * 0.052, 0.03), 'trim');
      p.surface(12, 2, (u, v) => face(side * (0.72 + u * 0.116), y + 0.012 + v * 0.025, 0.037), 'led');
    }
    strip(l.cabH - 0.139, 0.013, 0.615, 'satin', 0.021);
  }
  const intake = belt * (bonnet ? 0.259 : 0.186);
  strip(intake, 0.158, 0.606, 'black', 0.043);
  for (let i = 0; i < 3; i++) strip(intake + 0.019 + i * 0.05, 0.014, 0.601, 'seam', 0.051);
  for (const side of sides) {
    lamps(p, l, s, side);
    const y = intake + 0.06;
    p.surface(14, 3, (u, v) => face(side * (0.663 + u * 0.245), y - 0.062 + v * 0.114, 0.039), 'trim');
    p.surface(14, 3, (u, v) => face(side * (0.723 + u * 0.136), y - 0.023 + v * 0.041, 0.044), 'led');
  }
  radiator(p, l, s);
  numberPlate(p, face(0, intake, 0.077)[0], intake + 0.097, 1, l.vehicle.registration_number);
}
