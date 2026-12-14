import { describe, expect, it } from 'vitest';
import { aggregateEnergy } from '../src/services/energy.js';

describe('interval energy integration', () => {
  it('integrates average power over declared intervals, clipping UTC midnight', () => {
    const readings = [
      {
        timestamp: new Date('2026-01-02T00:30:00Z'),
        powerMW: 12,
        consumptionMW: 4,
        intervalMinutes: 60,
      },
      {
        timestamp: new Date('2026-01-02T01:00:00Z'),
        powerMW: 20,
        consumptionMW: 6,
        intervalMinutes: 30,
      },
    ];
    expect(
      aggregateEnergy(readings, new Date('2026-01-02T00:00:00Z'), new Date('2026-01-03T00:00:00Z')),
    ).toEqual({ energyMWh: 16, consumptionMWh: 5 });
  });
  it('does not bridge gaps between readings or include future/outside intervals', () => {
    const readings = [
      {
        timestamp: new Date('2026-01-02T02:00:00Z'),
        powerMW: 10,
        consumptionMW: 0,
        intervalMinutes: 60,
      },
      {
        timestamp: new Date('2026-01-02T12:00:00Z'),
        powerMW: 10,
        consumptionMW: 2,
        intervalMinutes: 60,
      },
    ];
    expect(
      aggregateEnergy(readings, new Date('2026-01-02T00:00:00Z'), new Date('2026-01-02T06:00:00Z')),
    ).toEqual({ energyMWh: 10, consumptionMWh: 0 });
  });
});
