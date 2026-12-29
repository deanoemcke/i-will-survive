import type { AssetGroup, DebtGroup, Plan } from './model';
import type { Projection, ProjectionPoint } from './projection';

export type ChartGroup = AssetGroup | DebtGroup;

const ASSET_GROUPS: AssetGroup[] = ['property', 'investments', 'cash', 'other'];
const DEBT_GROUPS: DebtGroup[] = ['mortgage', 'otherDebt'];

export interface Layer {
  key: string;
  group: ChartGroup | 'shortfall';
  side: 'asset' | 'debt';
  /** Position within a split group; 0 otherwise. */
  shade: number;
  /** Set when the layer is a single item of a split group. */
  itemName?: string;
  values: number[];
}

/** The amount to show for a nominal figure at a point. */
export function displayAmount(amount: number, point: ProjectionPoint, todaysDollars: boolean): number {
  return todaysDollars ? amount / point.inflationFactor : amount;
}

/** Stack layers in drawing order, outwards from zero. Debt values are positive. */
export function buildLayers(
  plan: Plan,
  points: ProjectionPoint[],
  splitGroup: ChartGroup | null,
  todaysDollars: boolean,
): Layer[] {
  const series = (read: (p: ProjectionPoint) => number) =>
    points.map((p) => displayAmount(read(p), p, todaysDollars));

  const side = (
    sideName: 'asset' | 'debt',
    groups: ChartGroup[],
    items: { id: string; name: string; group: ChartGroup }[],
    read: (p: ProjectionPoint, id: string) => number,
  ): Layer[] =>
    groups.flatMap((group): Layer[] => {
      const members = items.filter((item) => item.group === group);
      if (members.length === 0) return [];
      if (group === splitGroup) {
        return members.map((item, shade) => ({
          key: item.id,
          group,
          side: sideName,
          shade,
          itemName: item.name,
          values: series((p) => read(p, item.id)),
        }));
      }
      return [
        {
          key: group,
          group,
          side: sideName,
          shade: 0,
          values: series((p) => members.reduce((total, item) => total + read(p, item.id), 0)),
        },
      ];
    });

  const layers = [
    ...side('asset', ASSET_GROUPS, plan.assets, (p, id) => p.assets[id]),
    ...side('debt', DEBT_GROUPS, plan.debts, (p, id) => p.debts[id]),
  ];
  if (points.some((p) => p.shortfall > 0)) {
    layers.push({ key: 'shortfall', group: 'shortfall', side: 'debt', shade: 0, values: series((p) => p.shortfall) });
  }
  return layers;
}

export interface Marker {
  index: number;
  label: string;
}

/** Debt payoffs and planned events, in date order. */
export function buildMarkers(plan: Plan, projection: Projection): Marker[] {
  const payoffs = projection.payoffs.map(({ debtId, index }) => ({
    index,
    label: `${plan.debts.find((d) => d.id === debtId)?.name} paid off`,
  }));
  const events = plan.events.flatMap((event) => {
    const point = projection.points.find((p) => p.index > 0 && p.month === event.month);
    return point ? [{ index: point.index, label: event.name }] : [];
  });
  return [...payoffs, ...events].sort((a, b) => a.index - b.index);
}

/** Nearest selectable month: monthly up to 5 years, yearly beyond. */
export function snapIndex(index: number, rangeYears: number): number {
  const step = rangeYears <= 5 ? 1 : 12;
  return Math.min(rangeYears * 12, Math.max(0, Math.round(index / step) * step));
}
