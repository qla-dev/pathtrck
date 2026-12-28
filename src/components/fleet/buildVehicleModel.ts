import * as THREE from 'three';
import { roadVehicle } from './road/vehicle';
import { vehicleModelSpec, type VehicleModelData } from './vehicleModelSpec';

function liveryTexture() {
  const canvas = document.createElement('canvas'); canvas.width = 1536; canvas.height = 640;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#edf5fa'; c.fillRect(0, 0, 1536, 640);
  c.fillStyle = '#00b5e5'; c.fillRect(0, 514, 1536, 48);
  c.fillStyle = '#103047'; c.fillRect(0, 562, 1536, 78);
  c.save(); c.translate(120, 220); c.scale(6.1, 6.1);
  const gradient = c.createLinearGradient(3, 20, 21, 4);
  [[0,'#FACC15'],[.28,'#22C55E'],[.56,'#3B82F6'],[.82,'#EF4444'],[1,'#F97316']].forEach(([n, color]) => gradient.addColorStop(n as number, color as string));
  c.fillStyle = gradient;
  c.fill(new Path2D('M12 1.75C13.35 6.65 17.35 10.65 22.25 12C17.35 13.35 13.35 17.35 12 22.25C10.65 17.35 6.65 13.35 1.75 12C6.65 10.65 10.65 6.65 12 1.75Z')); c.restore();
  c.font = 'bold 130px Arial, sans-serif'; c.fillStyle = '#143047'; c.fillText('Freightbook', 304, 328);
  c.fillStyle = '#00ace0'; c.fillText('.ai', 304 + c.measureText('Freightbook').width, 328);
  c.font = '25px Arial, sans-serif'; c.fillStyle = '#476778'; c.fillText('DIGITAL LOGISTICS STANDARD', 312, 388);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8; return texture;
}

/** Procedural geometry: no manufacturer badges, remote models or downloaded textures. */
export function buildVehicleModel(vehicle: VehicleModelData, simplified=false) {
  const s = vehicleModelSpec(vehicle,simplified);
  if (s.body !== 'aircraft' && s.body !== 'ship') return roadVehicle(vehicle, s, simplified);
  const group = new THREE.Group();
  // Keep physically meaningful ratios while protecting the renderer from malformed imports.
  const L = THREE.MathUtils.clamp(s.length, 2.5, 80), W = THREE.MathUtils.clamp(s.width, 1.3, 25), H = THREE.MathUtils.clamp(s.height, 1.2, 25);
  const paint = new THREE.MeshStandardMaterial({ color: '#e6f2fa', roughness: .26, metalness: .35 });
  const white = new THREE.MeshStandardMaterial({ color: '#f6fafc', roughness: .38, metalness: .15 });
  const dark = new THREE.MeshStandardMaterial({ color: '#132a3b', roughness: .6, metalness: .4 });
  const steel = new THREE.MeshStandardMaterial({ color: '#aab9c5', roughness: .28, metalness: .8 });
  const blue = new THREE.MeshStandardMaterial({ color: '#00b7e6', roughness: .32, metalness: .35 });
  const box = (x:number,y:number,z:number,a:number,b:number,c:number,material:THREE.Material=paint):THREE.Mesh<THREE.BufferGeometry,THREE.Material> => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(a,b,c),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;
  };
  const cylinder = (x:number,y:number,z:number,r:number,length:number,material:THREE.Material,axis:'x'|'z'|'y'='z') => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r,r,length,32),material);
    if(axis==='z')m.rotation.x=Math.PI/2; if(axis==='x')m.rotation.z=Math.PI/2;
    m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;
  };
  const decal = liveryTexture();
  const brandMaterial = new THREE.MeshStandardMaterial({map:decal,roughness:.6,metalness:.04});
  const brand = (x:number,y:number,z:number,len:number,height:number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len,height),brandMaterial);m.position.set(x,y,z);if(z<0)m.rotation.y=Math.PI;group.add(m);
  };
  if(s.body==='aircraft') {
    const hull=cylinder(0,H*.4,0,W*.075,L,white,'x'); hull.rotation.x=Math.PI/2;
    const wing=box(0,H*.35,0,L*.19,.12,W,white);wing.rotation.y=.15;
    box(-L*.38,H*.6,0,L*.16,H*.55,.12,blue);box(-L*.35,H*.4,0,L*.13,.1,W*.4,white);
    brand(0,H*.45,W*.076,L*.4,W*.12);
    // Preserve the schematic fuselage; engine count and upper deck distinguish the known series.
    const model=String(vehicle.model||'').toUpperCase(),make=String(vehicle.make||'').trim().toLowerCase(),known=!simplified&&((make==='boeing'&&/^(747-8F|777F|767F)$/.test(model))||(make==='airbus'&&model==='A330-200F')||(make==='antonov'&&/^AN-(124|225)$/.test(model)));
    const engines=known?(/AN-225/.test(model)?6:/747|AN-124/.test(model)?4:2):0;
    for(let i=0;i<engines/2;i++)for(const side of [-1,1]){const z=side*W*(.18+i*.12);box(L*.03,H*.31,z,L*.08,H*.1,.1,steel);cylinder(L*.07,H*.23,z,W*.035,L*.13,steel,'x');cylinder(L*.14,H*.23,z,W*.027,.02,dark,'x');}
    if(known&&/747/.test(model))box(L*.24,H*.49,0,L*.2,H*.12,W*.1,white);
    if(known&&/AN-225/.test(model)){box(-L*.38,H*.65,-W*.15,L*.12,H*.35,.12,blue);box(-L*.38,H*.65,W*.15,L*.12,H*.35,.12,blue);}
    return {group,spec:s};
  }
  if(s.body==='ship') {
    const hull=box(0,H*.16,0,L,H*.26,W,dark);hull.geometry.dispose();
    const shape=new THREE.Shape();shape.moveTo(-L/2,-W/2);shape.lineTo(L*.35,-W/2);shape.lineTo(L/2,0);shape.lineTo(L*.35,W/2);shape.lineTo(-L/2,W/2);shape.closePath();
    const geo=new THREE.ExtrudeGeometry(shape,{depth:H*.25,bevelEnabled:false});geo.rotateX(-Math.PI/2);hull.geometry=geo;
    box(-L*.3,H*.5,0,L*.16,H*.4,W*.6,white);
    const shipModel=String(vehicle.model||'').toLowerCase(),tankShip=!simplified&&/tanker|oil|lng|lpg/.test(shipModel),general=!simplified&&/combi freighter|general cargo/.test(shipModel);
    if(tankShip){for(let i=0;i<4;i++)cylinder((-1+i)*L*.16,H*.3,0,W*.22,L*.12,steel,'x');box(L*.05,H*.4,0,L*.6,.06,W*.05,blue);}
    else if(general){for(let i=0;i<3;i++)box((-1+i)*L*.2,H*.29,0,L*.17,H*.05,W*.75,paint);for(const x of [-L*.12,L*.23]){box(x,H*.5,0,L*.02,H*.5,W*.02,steel);box(x+L*.08,H*.73,0,L*.18,H*.02,W*.02,blue);}}
    else for(let x=-1;x<3;x++)for(let z=-1;z<=1;z++)box(x*L*.16,H*.34,z*W*.25,L*.14,H*.18,W*.22,x%2?blue:paint);
    brand(-L*.1,H*.12,W*.501,L*.4,H*.15);return {group,spec:s};
  }
}
