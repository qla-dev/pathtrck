import type { VehicleModelData, vehicleModelSpec } from '../vehicleModelSpec';
import { clamp } from './parts';

export type Spec = ReturnType<typeof vehicleModelSpec>;
export type Layout = ReturnType<typeof roadLayout>;

export function roadLayout(vehicle: VehicleModelData, spec: Spec) {
  const features = vehicle.features ?? {};
  const code = String(features.body_type_code ?? '');
  const {
    body,
    trailerAsset,
    series: { cab: style },
  } = spec;
  const integral = spec.van;
  const vanNose = body !== 'bus' && (integral || spec.vanCab || (spec.light && style.id === 'generic'));
  const tractor = body === 'tractor';
  const semi = features.resource_type === 'semi_trailer';
  const low = code === 'low_loader';
  const length = clamp(spec.length, 3, 30);
  const w = clamp(spec.width, 1.4, 3.5) / 2;
  const height = clamp(spec.height, 1.4, 6);
  const front = length / 2,
    back = -front;
  const cabW = integral ? w : Math.min(w * 0.977, vanNose ? 1.01 : 1.255);
  const cabH = integral ? height : Math.min(height, vanNose ? 2.32 : (tractor ? 3.58 : 3.3) * style.roof);
  const bonnet = vanNose || style.id === 'offroad';
  const cabLength = Math.min(length * 0.58, bonnet ? Math.min(2.68, length * 0.46) : spec.cabLength + 0.16);
  const cabBack = integral ? back : front - cabLength;
  const radius = Math.min(
    length * 0.081,
    cabH * 0.22,
    vanNose ? cabW * 0.352 : w * 0.4,
    low || features.body_variant === 'mega' ? 0.43 : 0.515,
  );
  const deck = Math.max(radius * 2 + 0.075, low ? 0.96 : vanNose ? 0.83 : 1.14);
  const cargoFront = trailerAsset ? front : cabBack - (body === 'reefer' ? 0.43 : 0.1);
  const cargoLength = Math.max(0.4, cargoFront - back);
  const firstAxle = front - (bonnet ? Math.min(cabLength * 0.43, radius * 2.96) : cabLength * 0.58);
  const steerCount = trailerAsset ? 0 : spec.axles >= 4 && !integral && !tractor ? 2 : 1;
  const rearCount = spec.axles - steerCount;
  const pitch = Math.min(radius * 2.63, (length * 0.76) / Math.max(1, spec.axles - 1));
  const overhang = semi ? length * 0.19 : tractor ? 1.05 : integral ? length * 0.205 : length * 0.21;
  const rearAxle = Math.max(back + radius * 1.24, Math.min(back + overhang, firstAxle - (spec.axles - 1) * pitch));
  const axles = Array.from({ length: steerCount }, (_, i) => firstAxle - i * pitch * 1.16);
  for (let i = 0; i < rearCount; i++) axles.push(rearAxle + i * pitch);
  const fifthWheel = rearAxle + ((rearCount - 1) * pitch) / 2 + 0.12;
  return {
    vehicle,
    spec,
    style,
    code,
    height,
    length,
    w,
    front,
    back,
    cabW,
    cabH,
    cabBack,
    cabLength,
    bonnet,
    vanNose,
    integral,
    tractor,
    trailerAsset,
    semi,
    low,
    radius,
    deck,
    cargoLength,
    cargoFront,
    axles,
    steerCount,
    fifthWheel,
  };
}
