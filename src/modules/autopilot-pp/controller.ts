import type { AircraftCategory, AircraftProfile, FlightTelemetry } from '../../types/module';
import { clamp } from './math';
import type { ApPpFmaState } from './types';

export interface AircraftControlLimits {
  minKias: number;
  maxKias: number;
  maxMach: number;
  maxBankDeg: number;
  maxClimbPitchDeg: number;
  maxDescendPitchDeg: number;
  maxClimbVsFpm: number;
  maxDescendVsFpm: number;
  alphaFloorAoaDeg: number;
  refKias: number;
  rollGainScale: number;
  pitchGainScale: number;
}

const CATEGORY_DEFAULTS: Record<AircraftCategory, AircraftControlLimits> = {
  'ga-piston': {
    minKias: 45,
    maxKias: 185,
    maxMach: 0.45,
    maxBankDeg: 22,
    maxClimbPitchDeg: 14,
    maxDescendPitchDeg: -10,
    maxClimbVsFpm: 1400,
    maxDescendVsFpm: -1600,
    alphaFloorAoaDeg: 15,
    refKias: 110,
    rollGainScale: 0.85,
    pitchGainScale: 0.85
  },
  turboprop: {
    minKias: 75,
    maxKias: 280,
    maxMach: 0.62,
    maxBankDeg: 25,
    maxClimbPitchDeg: 15,
    maxDescendPitchDeg: -10,
    maxClimbVsFpm: 2200,
    maxDescendVsFpm: -2200,
    alphaFloorAoaDeg: 14.5,
    refKias: 175,
    rollGainScale: 0.95,
    pitchGainScale: 0.95
  },
  'airliner-twin': {
    minKias: 110,
    maxKias: 360,
    maxMach: 0.86,
    maxBankDeg: 25,
    maxClimbPitchDeg: 16,
    maxDescendPitchDeg: -10,
    maxClimbVsFpm: 3200,
    maxDescendVsFpm: -3000,
    alphaFloorAoaDeg: 14.5,
    refKias: 240,
    rollGainScale: 1.0,
    pitchGainScale: 1.0
  },
  'airliner-quad': {
    minKias: 115,
    maxKias: 365,
    maxMach: 0.88,
    maxBankDeg: 25,
    maxClimbPitchDeg: 15,
    maxDescendPitchDeg: -10,
    maxClimbVsFpm: 3000,
    maxDescendVsFpm: -3000,
    alphaFloorAoaDeg: 14.5,
    refKias: 250,
    rollGainScale: 1.0,
    pitchGainScale: 1.0
  },
  fighter: {
    minKias: 120,
    maxKias: 750,
    maxMach: 2.0,
    maxBankDeg: 30,
    maxClimbPitchDeg: 22,
    maxDescendPitchDeg: -15,
    maxClimbVsFpm: 6000,
    maxDescendVsFpm: -5000,
    alphaFloorAoaDeg: 20,
    refKias: 320,
    rollGainScale: 0.72,
    pitchGainScale: 0.75
  },
  supersonic: {
    minKias: 135,
    maxKias: 540,
    maxMach: 2.1,
    maxBankDeg: 28,
    maxClimbPitchDeg: 18,
    maxDescendPitchDeg: -12,
    maxClimbVsFpm: 4500,
    maxDescendVsFpm: -4000,
    alphaFloorAoaDeg: 17,
    refKias: 340,
    rollGainScale: 0.72,
    pitchGainScale: 0.78
  },
  rotorcraft: {
    minKias: 0,
    maxKias: 170,
    maxMach: 0.35,
    maxBankDeg: 20,
    maxClimbPitchDeg: 10,
    maxDescendPitchDeg: -10,
    maxClimbVsFpm: 1500,
    maxDescendVsFpm: -1500,
    alphaFloorAoaDeg: 22,
    refKias: 80,
    rollGainScale: 0.8,
    pitchGainScale: 0.8
  },
  specialized: {
    minKias: 80,
    maxKias: 500,
    maxMach: 1.5,
    maxBankDeg: 25,
    maxClimbPitchDeg: 18,
    maxDescendPitchDeg: -12,
    maxClimbVsFpm: 4000,
    maxDescendVsFpm: -4000,
    alphaFloorAoaDeg: 18,
    refKias: 200,
    rollGainScale: 0.85,
    pitchGainScale: 0.85
  }
};

export function getAircraftControlLimits(aircraft: AircraftProfile | null): AircraftControlLimits {
  const category = aircraft?.category ?? 'airliner-twin';
  const base = CATEGORY_DEFAULTS[category] ?? CATEGORY_DEFAULTS['airliner-twin'];
  const vne = aircraft?.vSpeeds?.Vne;
  const vref = aircraft?.vSpeeds?.Vref;
  const mmo = aircraft?.machSpeeds?.Vne;
  return {
    ...base,
    minKias: vref && Number.isFinite(vref) ? clamp(vref * 0.78, 35, 160) : base.minKias,
    maxKias: vne && Number.isFinite(vne) ? clamp(vne, 100, 999) : base.maxKias,
    maxMach: mmo && Number.isFinite(mmo) ? clamp(mmo, 0.3, 3.0) : base.maxMach
  };
}

/**
 * Airspeed-scheduled control effectiveness scale so slow GA planes retain authority
 * and high-speed jets do not oscillate.
 */
export function computeAeroGainScale(kias: number, limits: AircraftControlLimits): number {
  const safeKias = Math.max(30, Number.isFinite(kias) ? kias : limits.refKias);
  return clamp(Math.sqrt(limits.refKias / safeKias), 0.45, 1.55);
}

export function evaluateEnvelopeProtection(
  t: FlightTelemetry,
  limits: AircraftControlLimits,
  hoverMode: boolean
): ApPpFmaState['protection'] {
  if (t.groundContact) return null;
  const isRotor = t.aircraft?.category === 'rotorcraft' || hoverMode;
  if (!isRotor && (t.aoa > limits.alphaFloorAoaDeg || (t.aglFeet > 100 && t.kias < limits.minKias))) {
    return 'ALPHA FLOOR';
  }
  if (t.kias > limits.maxKias * 0.98 || t.mach > limits.maxMach * 0.99) {
    return 'OVERSPEED';
  }
  if (Math.abs(t.roll) > limits.maxBankDeg + 8) {
    return 'BANK LIMIT';
  }
  return null;
}
