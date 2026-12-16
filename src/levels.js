import { DEFAULT_LANE_CONFIGS } from './entities/lane.js';

export const LEVELS = [
  {
    id: 1,
    title: "Apprentice's Measure",
    subtitle: 'Two-Lane Calibration',
    description: 'Adjust each caliper ([ / ]) to match incoming stone widths within ±1mm.',
    difficulty: 'Apprentice',
    lanes: [
      { ...DEFAULT_LANE_CONFIGS[0], y: 205 },
      { ...DEFAULT_LANE_CONFIGS[1], y: 375 },
    ],
    caliperInitialOpenings: [22, 22],
    toleranceMm: 1,
    quota: 8,
    timeLimitSec: 90,
    spawn: {
      spawnInterval: 2.8,
      partWidths: [22, 24, 20, 26, 18, 28, 22, 24],
      baseSpeed: 76,
      speedVariance: 6,
      maxActiveParts: 8,
    },
    plaster: {
      initialMoisture: 100,
      dryingRatePerSec: 1.0,
      treatmentsMax: 3,
      treatmentRestoreAmount: 45,
      treatmentCooldownSec: 3.0,
    },
    sentries: [],
    noiseMultiplier: 1.0,
  },
  {
    id: 2,
    title: 'Split Scaffold',
    subtitle: 'Three-Lane Planning',
    description: 'Switch between three lanes (1–3) as widths diverge across the scaffold.',
    difficulty: 'Journeyman',
    lanes: DEFAULT_LANE_CONFIGS,
    caliperInitialOpenings: [22, 22, 22],
    toleranceMm: 1,
    quota: 12,
    timeLimitSec: 95,
    spawn: {
      spawnInterval: 2.2,
      partWidths: [18, 26, 32, 20, 28, 16, 24, 30],
      baseSpeed: 92,
      speedVariance: 10,
      maxActiveParts: 12,
    },
    plaster: {
      initialMoisture: 100,
      dryingRatePerSec: 1.5,
      treatmentsMax: 3,
      treatmentRestoreAmount: 45,
      treatmentCooldownSec: 3.0,
    },
    sentries: [],
    noiseMultiplier: 1.0,
  },
];

export function getLevelById(levelId) {
  return LEVELS.find((lvl) => lvl.id === levelId) ?? LEVELS[0];
}
