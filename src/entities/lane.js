export const DEFAULT_LANE_CONFIGS = [
  {
    id: 0,
    label: 'LANE I · CORNICE',
    emblem: 'arch',
    accentColor: '#b85d3b',
    y: 170,
    height: 110,
    startX: 110,
    endX: 1150,
    direction: 1,
  },
  {
    id: 1,
    label: 'LANE II · RIBBING',
    emblem: 'rosette',
    accentColor: '#c8a25a',
    y: 325,
    height: 110,
    startX: 110,
    endX: 1150,
    direction: 1,
  },
  {
    id: 2,
    label: 'LANE III · KEYSTONE',
    emblem: 'keystone',
    accentColor: '#5c6f68',
    y: 480,
    height: 110,
    startX: 110,
    endX: 1150,
    direction: 1,
  },
];

export function createLanes(configs = DEFAULT_LANE_CONFIGS) {
  return configs.map((cfg) => ({
    id: cfg.id,
    label: cfg.label,
    emblem: cfg.emblem,
    accentColor: cfg.accentColor,
    y: cfg.y,
    height: cfg.height,
    centerY: cfg.y + cfg.height / 2,
    startX: cfg.startX,
    endX: cfg.endX,
    direction: cfg.direction ?? 1,
    destinationWidth: 110,
    destinationX: cfg.endX - 110,
    pulseTimer: 0,
  }));
}
