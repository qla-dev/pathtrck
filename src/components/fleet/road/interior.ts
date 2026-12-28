import * as THREE from 'three';
import type { Parts } from './parts';
import type { Layout } from './layout';
import type { Shell } from './shell';

export function interior(p: Parts, l: Layout, s: Shell) {
  const { door, belt, upper, section } = s;
  const h = upper - belt,
    w = l.cabW;
  const rear = Math.max(door - 0.106, l.cabBack + 0.135);
  const nose = section(belt).nose - 0.111;
  // Enclose the passenger cell and line the A pillars behind the seals.
  p.box([rear, belt + h * 0.5, 0], [0.071, h + 0.051, w * 1.797], 'tread');
  p.box([(rear + nose) / 2, belt - 0.055, 0], [nose - rear, 0.124, w * 1.926], 'trim', 0.036);
  const brow = section(upper).nose - 0.146;
  p.box([(rear + brow) / 2, upper + 0.009, 0], [brow - rear, 0.046, w * 1.613], 'trim');
  for (const side of [-1, 1]) {
    p.bar(s.face(side * 0.91, belt, -0.074), s.face(side * 0.9, upper - 0.04, -0.094), 0.049, 'tread');
    const z = w * 0.545 * side;
    p.box([door + 0.179, belt + h * 0.174, z], [0.19, h * 0.607, 0.508], 'trim', 0.078, -0.152);
    p.box([door + 0.156, belt + h * 0.537, z], [0.157, h * 0.222, 0.287], 'seam', 0.063, -0.109);
    p.box([door + 0.206, belt + h * 0.535, z], [0.093, h * 0.186, 0.253], 'trim', 0.046);
  }
  const dash = Math.max(door + 0.38, nose - 0.634);
  p.box([(dash + nose) / 2, belt + 0.026, 0], [nose - dash, 0.118, w * 1.732], 'trim', 0.047);
  const steering = new THREE.TorusGeometry(0.181, 0.019, 8, 32);
  steering.rotateY(Math.PI / 2);
  steering.rotateZ(l.bonnet ? -0.421 : -0.83);
  p.add(steering, 'black', [dash, belt + 0.149, -w * 0.533]);
  p.bar([dash + 0.14, belt, -w * 0.533], [dash, belt + 0.155, -w * 0.533], 0.047, 'trim');
  p.bar([dash, belt + 0.159, -w * 0.533 - 0.175], [dash, belt + 0.159, -w * 0.533 + 0.175], 0.025, 'black');
  if (l.bonnet) {
    p.box([brow + 0.01, upper - 0.109, 0], [0.075, 0.083, 0.236], 'trim', 0.019);
    p.bar([brow, upper, 0], [brow, upper - 0.123, 0], 0.014, 'black');
  }
}
