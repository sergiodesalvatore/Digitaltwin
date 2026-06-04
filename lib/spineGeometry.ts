import type { Vertebra } from './types';

// Standard sagittal Z profile (world units, positive = anterior)
const SAGITTAL_Z: Record<string, number> = {
  C1: 2.2, C2: 2.0, C3: 1.7, C4: 1.3, C5: 0.9, C6: 0.5, C7: 0.0,
  T1: -0.6, T2: -1.2, T3: -1.8, T4: -2.3, T5: -2.7, T6: -3.0, T7: -3.1,
  T8: -3.0, T9: -2.7, T10: -2.2, T11: -1.5, T12: -0.6,
  L1: 0.5, L2: 1.3, L3: 2.1, L4: 2.7, L5: 2.9,
  S1: 2.3,
};

export const SPINE_SCALE = 30;
export const HORIZONTAL_SCALE = 20;
export const CENTER_X = 0.5;

export function getVertebraZ(label: string): number {
  return SAGITTAL_Z[label] ?? 0;
}

export function vertebraTo3D(vertebra: Vertebra) {
  return {
    x: (vertebra.centerX - CENTER_X) * HORIZONTAL_SCALE,
    y: -(vertebra.centerY - 0.5) * SPINE_SCALE,
    z: getVertebraZ(vertebra.label),
  };
}

export function getSagittalTiltAngle(label: string, allVertebrae: Vertebra[]): number {
  const idx = allVertebrae.findIndex((v) => v.label === label);
  if (idx <= 0 || idx >= allVertebrae.length - 1) return 0;

  const prev = allVertebrae[idx - 1];
  const next = allVertebrae[idx + 1];

  const dz = getVertebraZ(next.label) - getVertebraZ(prev.label);
  const dy = -(next.centerY - prev.centerY) * SPINE_SCALE;

  if (Math.abs(dy) < 0.001) return 0;
  return Math.atan2(dz, dy) * 0.5;
}

export function getVertebraColor(vertebra: Vertebra): string {
  const abs = Math.abs(isFinite(vertebra.tiltAngle) ? vertebra.tiltAngle : 0);
  if (abs > 20) return '#ef4444';
  if (abs > 12) return '#f97316';
  if (abs > 6) return '#eab308';

  switch (vertebra.region) {
    case 'cervical': return '#60a5fa';
    case 'thoracic': return '#34d399';
    case 'lumbar': return '#a78bfa';
    case 'sacral': return '#94a3b8';
    default: return '#6b7280';
  }
}
