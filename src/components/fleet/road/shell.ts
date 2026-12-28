import { clamp, lerp, Parts, sides, type Point, type Coating } from './parts';
import type { Layout } from './layout';

type Ring = [height: number, setback: number, width: number, tailInset: number];
export type Shell = ReturnType<typeof cabShell>;

/** Horizontal sections follow the bumper, bonnet, pillars, roof shoulders and rear doors.
 * All glazing and trim sample this same skin, including around the front corners. */
export function cabShell(p: Parts, l: Layout) {
  const { cabH: h, cabW: w, cabBack: back, front, style, bonnet, radius: r, vanNose, integral, cabLength } = l;
  const sill = h * 0.09;
  const belt = bonnet ? Math.min(h * 0.52, vanNose ? 1.24 : 1.8) : h * 0.543;
  const upper = Math.min(h * 0.902, belt + (vanNose ? 0.91 : 1.12));
  const hood = bonnet ? cabLength * clamp(0.267 + (style.hood - 0.21) * 0.88, 0.208, 0.345) : 0.09;
  const rake = bonnet ? cabLength * (0.276 + (style.rake - 0.4) * 0.46) : cabLength * style.rake * 0.56;
  const top = hood + rake;
  const nose = belt * 0.763;
  const rings: Ring[] = [
    [sill, 0.084, 0.911, 0.055],
    [sill + 0.042, 0.018, 0.96, 0.016],
    [belt * 0.36, 0, 0.986, 0],
    [belt * 0.524, 0.003, 0.995, 0],
    [nose - 0.053, 0.02, 1, 0],
    [nose, 0.048, 1, 0],
    [nose + 0.059, lerp(0.048, hood, 0.19), 1, 0],
    [belt - 0.041, hood - 0.026, 0.995, 0],
    [belt, hood, 0.991, 0.004],
    [upper, top, 0.93, 0.023],
    [upper + (h - upper) * 0.38, top + 0.079, 0.919, 0.034],
    [h - 0.075, top + 0.145, 0.908, 0.05],
    [h - 0.028, top + 0.217, 0.88, 0.072],
    [h - 0.006, top + 0.283, 0.837, 0.132],
    [h, top + 0.365, 0.76, 0.184],
  ].sort((a, b) => a[0] - b[0]) as Ring[];

  const section = (y: number) => {
    const i = Math.max(
      1,
      rings.findIndex((ring) => ring[0] >= Math.min(y, h)),
    );
    const a = rings[i - 1],
      b = rings[i],
      t = clamp((y - a[0]) / (b[0] - a[0] || 1), 0, 1);
    return { nose: front - lerp(a[1], b[1], t), width: w * lerp(a[2], b[2], t), tail: back + lerp(a[3], b[3], t) };
  };
  const sweep = bonnet ? 0.25 : 0.22;
  const face = (u: number, y: number, offset = 0, rear = false): Point => {
    const row = section(y);
    const corner = clamp((Math.abs(u) - 0.78) / 0.22, 0, 1);
    const curve = 1 - Math.sqrt(1 - corner * corner);
    const x = rear ? row.tail + curve * 0.114 - offset : row.nose - (sweep - 0.059) * curve - 0.059 * u * u + offset;
    return [x, y, u * row.width];
  };
  const flank = (side: number, x: number, y: number, offset = 0): Point => [x, y, side * (section(y).width + offset)];
  const strip = (bottom: number, height: number, span: number, material: Coating, depth: number, rear = false) =>
    p.surface(40, 4, (u, v) => face((u * 2 - 1) * span, bottom + height * v, depth, rear), material);
  const door = front - cabLength * (bonnet ? 0.893 : 0.672);
  const beltIndex = rings.findIndex((ring) => ring[0] === belt);
  const glassIndex = rings.findIndex((ring) => ring[0] === upper);

  // Tighter spacing along the radiused corners keeps the shoulder continuous into the doors.
  const perimeter = (u: number) => {
    const a = Math.abs(2 * u - 1);
    return Math.sign(2 * u - 1) * (a < 0.625 ? a * 1.248 : 0.78 + 0.22 * Math.sin(((a - 0.625) * Math.PI) / 0.75));
  };
  for (const rear of [false, true]) {
    const panels = rear
      ? [[0, rings.length - 1]]
      : [
          [0, beltIndex],
          [glassIndex, rings.length - 1],
        ];
    for (const [a, b] of panels) {
      p.surface(64, b - a, (u, v) => face(perimeter(u), rings[Math.round(lerp(a, b, v))][0], 0, rear), 'paint');
    }
    p.surface(
      64,
      1,
      (u, v) => {
        const [x, y, z] = face(perimeter(u), h, 0, rear);
        return [lerp(x, (front + back) / 2, v), y, z];
      },
      'paint',
    );
  }
  const arches = l.axles.filter((x) => x > back + r * 0.65);
  for (const side of sides) {
    // Leave the windscreen and side windows open so the interior is visible from every angle.
    p.surface(12, 1, (u, v) => face(side * (0.941 + 0.059 * u), lerp(belt, upper, v)), 'paint');
    p.surface(
      4,
      1,
      (u, v) => {
        const y = lerp(belt, upper, v);
        return flank(side, lerp(section(y).tail + 0.114, door + 0.078, u), y);
      },
      'paint',
    );
    p.surface(
      1,
      1,
      (u, v) => {
        const y = lerp(belt, upper, v);
        return flank(side, section(y).nose - sweep - 0.066 * u, y);
      },
      'paint',
    );
    const start = section(sill).tail + 0.114,
      end = section(sill).nose - sweep;
    const edge = (x: number) => {
      for (const axis of arches) {
        const dx = Math.abs(x - axis) / (r * 1.19);
        if (dx <= 1) return r + r * 1.19 * Math.sqrt(1 - dx * dx);
      }
      return sill;
    };
    // Keep a real opening through the side panel at each wheel, with an inner liner.
    const cuts = [start, end];
    for (const axis of arches) {
      cuts.push(axis - r * 1.19 - 0.001, axis + r * 1.19 + 0.001);
      for (let i = 0; i <= 36; i++) cuts.push(axis + Math.cos((i * Math.PI) / 36) * r * 1.19);
    }
    const xs = cuts.filter((x) => x >= start && x <= end).sort((a, b) => a - b);
    for (const [a, b] of [
      [0, beltIndex],
      [glassIndex, rings.length - 1],
    ])
      p.surface(
        xs.length - 1,
        b - a,
        (u, v) => {
          const x = xs[Math.round(u * (xs.length - 1))];
          const y = Math.max(edge(x), rings[Math.round(lerp(a, b, v))][0]);
          const row = section(y);
          const pos =
            x === start
              ? row.tail + 0.114
              : x === end
                ? row.nose - sweep
                : clamp(x, row.tail + 0.114, row.nose - sweep);
          return flank(side, pos, y);
        },
        'paint',
      );
    for (const axis of arches) {
      const archPoint = (u: number, scale: number, inset: number): Point => {
        const theta = Math.PI * clamp((u - 0.05) / 0.9, 0, 1);
        const y = r + r * scale * Math.sin(theta) - (r - sill) * Math.max(0, 1 - Math.min(u, 1 - u) * 20);
        return flank(side, axis + Math.cos(theta) * r * scale, y, inset);
      };
      p.surface(40, 1, (u, v) => archPoint(u, 1.19, -0.46 * v), 'black');
      p.surface(
        40,
        4,
        (u, v) => archPoint(u, 1.175 + v * 0.138, 0.003 + 0.021 * Math.sin(v * Math.PI)),
        vanNose ? 'paint' : 'trim',
      );
      p.surface(40, 1, (u, v) => archPoint(u, 1.16 + v * 0.029, 0.003), 'tread');
      p.surface(
        28,
        1,
        (u, v) => [
          axis + Math.cos(u * Math.PI) * r * 1.2 * v,
          r + Math.sin(u * Math.PI) * r * 1.2 * v,
          side * (w - 0.443),
        ],
        'black',
      );
    }
  }
  p.box([(front + back) / 2, sill + 0.123, 0], [front - back - 0.43, 0.24, w * 1.21], 'tread');
  return { face, flank, strip, section, belt, upper, nose, top, sill, sweep, door };
}
