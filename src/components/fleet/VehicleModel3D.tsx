import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildVehicleModel } from './buildVehicleModel';
import { createCargoView } from './road/cargoView';
import type { CargoView, LoadDistribution } from './loadDistribution';
import { contactShadows, studioLighting } from './road/studio';
import { frameVehicle, initialView, silhouette } from './road/framing';
import { VehicleIllustration } from './VehicleIllustration';
import type { VehicleModelData } from './vehicleModelSpec';

export type VehiclePreviewProps = {
  vehicle: VehicleModelData;
  label: string;
  angle?: string;
  simplified?: boolean;
  cameraPadding?: number;
  cargoView?: CargoView;
  distribution?: LoadDistribution;
};

function releaseMeshes(scene: THREE.Scene) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    for (const m of Array.isArray(object.material) ? object.material : [object.material]) {
      materials.add(m);
      if (m.map) textures.add(m.map);
    }
  });
  geometries.forEach(g => g.dispose());
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => t.dispose());
}

export default function VehicleModel3D({
  vehicle,
  label,
  angle = 'perspective',
  simplified = false,
  cameraPadding = 1.16,
  cargoView = 'solid',
  distribution,
}: VehiclePreviewProps) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const setView = useRef<(view: string, padding: number) => void>(null);
  const updateCargo = useRef<(view: CargoView, data: LoadDistribution) => void>(null);
  const key = JSON.stringify([
    vehicle.registration_number,
    vehicle.vehicle_type,
    vehicle.make,
    vehicle.model,
    vehicle.transport_type,
    vehicle.features,
    vehicle.length_m,
    vehicle.width_m,
    vehicle.height_m,
    vehicle.linked_trailers,
    simplified,
  ]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch {
      setFailed(true);
      return;
    }
    setFailed(false);
    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, { width: '100%', height: '100%', cursor: 'grab' });
    element.appendChild(canvas);
    renderer.setPixelRatio(Math.min(2, Math.max(1.35, window.devicePixelRatio)));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(22, 1, 0.035, 1500);
    const controls = new OrbitControls(camera, canvas);
    controls.enablePan = controls.enableZoom = false;
    controls.minPolarAngle = 0.15;
    controls.maxPolarAngle = Math.PI * 0.499;
    controls.rotateSpeed = 0.56;
    let stopped = false,
      frame = 0,
      padding = cameraPadding;
    let observer: ResizeObserver | undefined, releaseLighting: (() => void) | undefined;
    const fail = () => {
      stopped = true;
      cancelAnimationFrame(frame);
      controls.enabled = false;
      setFailed(true);
    };
    const lost = (event: Event) => {
      event.preventDefault();
      fail();
    };
    canvas.addEventListener('webglcontextlost', lost);
    try {
      const { group, spec } = buildVehicleModel(vehicle, simplified);
      scene.add(group);
      const bounds = new THREE.Box3().setFromObject(group);
      const size = bounds.getSize(new THREE.Vector3());
      const shape = silhouette(group, bounds);
      releaseLighting = studioLighting(scene, Math.max(size.x, size.y, size.z));
      contactShadows(scene, group);
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const orbit = new THREE.Spherical();
      let destination: THREE.Spherical | undefined;
      let moveWalls: ((speed: number) => boolean) | undefined;
      let lastFrame = 0, hasRendered = false;
      const render = () => {
        if (stopped || frame) return;
        frame = requestAnimationFrame((now) => {
          frame = 0;
          if (stopped) return;
          try {
            // Match PlanningScene's time-based easing, but render only while moving.
            const dt = lastFrame ? THREE.MathUtils.clamp((now - lastFrame) / 1000, 0, .08) : 1 / 60;
            const instant = !hasRendered || reducedMotion.matches;
            if (destination) {
              const speed = instant ? 1 : 1 - Math.pow(.002, dt);
              orbit.theta = THREE.MathUtils.lerp(orbit.theta, destination.theta, speed);
              orbit.phi = THREE.MathUtils.lerp(orbit.phi, destination.phi, speed);
              if (Math.abs(destination.theta - orbit.theta) + Math.abs(destination.phi - orbit.phi) < .002) {
                orbit.copy(destination);
                destination = undefined;
              }
              camera.position.setFromSpherical(orbit).add(shape.center);
            }
            if (moveWalls && !moveWalls(instant ? 1 : 1 - Math.pow(.002, dt * .6))) {
              moveWalls = undefined;
            }
            frameVehicle(camera, shape, padding);
            renderer.render(scene, camera);
            hasRendered = true;
            lastFrame = destination || moveWalls ? now : 0;
            if (destination || moveWalls) render();
          } catch {
            fail();
          }
        });
      };
      controls.target.copy(shape.center);
      let display: ReturnType<typeof createCargoView> | undefined;
      updateCargo.current = (view, data) => {
        if (!display && view === 'solid') return;
        const show = display ??= createCargoView(group, vehicle, spec);
        moveWalls = speed => {
          const moving = show(view, data, speed);
          renderer.localClippingEnabled = moving || view !== 'solid';
          if (!moving && view === 'solid') renderer.shadowMap.needsUpdate = true;
          return moving;
        };
        renderer.shadowMap.needsUpdate = true;
        render();
      };
      controls.addEventListener('change', render);
      controls.addEventListener('start', () => {
        destination = undefined;
        canvas.style.cursor = 'grabbing';
      });
      controls.addEventListener('end', () => {
        canvas.style.cursor = 'grab';
      });
      setView.current = (view, margin) => {
        padding = Math.max(1.05, margin);
        orbit.setFromVector3(camera.position.clone().sub(shape.center));
        destination = new THREE.Spherical().setFromVector3(initialView(view));
        // Take the shortest route even after a manual orbit across the rear of the vehicle.
        const delta = destination.theta - orbit.theta;
        orbit.theta = destination.theta - Math.atan2(Math.sin(delta), Math.cos(delta));
        render();
      };
      const resize = () => {
        const w = element.clientWidth,
          h = element.clientHeight;
        if (stopped || !w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        render();
      };
      observer = new ResizeObserver(resize);
      observer.observe(element);
      resize();
    } catch {
      fail();
    }
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      setView.current = null;
      updateCargo.current = null;
      observer?.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      controls.dispose();
      releaseLighting?.();
      releaseMeshes(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    };
  }, [key]);

  useEffect(() => {
    setView.current?.(angle, cameraPadding);
  }, [angle, cameraPadding, key]);

  useEffect(() => {
    if (distribution) updateCargo.current?.(cargoView, distribution);
  }, [cargoView, distribution, key]);

  return (
    <div className="relative h-full w-full" role="img" aria-label={label}>
      <div ref={host} className={`absolute inset-0 ${failed ? 'invisible' : ''}`} />
      {failed && (
        <div className="flex h-full flex-col items-center justify-center p-5">
          <VehicleIllustration vehicle={vehicle} label={label} simplified={simplified} cargoView={cargoView} distribution={distribution} />
          <span className="text-[10px] text-slate-500">WebGL · 2D</span>
        </div>
      )}
    </div>
  );
}
