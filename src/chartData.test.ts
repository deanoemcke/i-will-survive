import { describe, expect, it } from 'vitest';

import { buildLayers, buildMarkers, snapIndex } from './chartData';
import { formatCompact, formatCurrency, formatMonth } from './format';
import { project } from './projection';
import { samplePlan } from './sampleData';

const START = '2027-01';
const plan = samplePlan(START);
const projection = project(plan, START, 360);

describe('buildLayers', () => {
  it('has one layer per group, and no shortfall layer when cash holds', () => {
    const keys = buildLayers(plan, projection.points, null, false).map((l) => l.key);
    expect(keys).toEqual(['property', 'investments', 'cash', 'other', 'mortgage', 'otherDebt']);
  });

  it('splits one group into its items', () => {
    const layers = buildLayers(plan, projection.points, 'mortgage', false);
    expect(layers.find((l) => l.key === 'mortgage')?.itemName).toBe('Mortgage');
  });

  it('deflates to today’s dollars', () => {
    const [nominal] = buildLayers(plan, projection.points, null, false);
    const [real] = buildLayers(plan, projection.points, null, true);
    expect(real.values[120]).toBeCloseTo(nominal.values[120] / 1.025 ** 10);
  });
});

it('marks payoffs and events in date order', () => {
  const markers = buildMarkers(plan, projection);
  expect(markers.map((m) => m.label)).toEqual(['New roof', 'Car loan paid off', 'Mortgage paid off']);
  expect([...markers].sort((a, b) => a.index - b.index)).toEqual(markers);
});

it('snaps to months for short ranges and years for long ones', () => {
  expect(snapIndex(17.4, 5)).toBe(17);
  expect(snapIndex(17.4, 10)).toBe(12);
  expect(snapIndex(500, 10)).toBe(120);
  expect(snapIndex(-3, 1)).toBe(0);
});

it('formats money and months', () => {
  expect(formatCurrency(-1234567.4)).toBe('-$1,234,567');
  expect(formatCompact(1500000)).toBe('$1.5m');
  expect(formatCompact(-500000)).toBe('-$500k');
  expect(formatMonth('2034-03')).toBe('Mar 2034');
});
