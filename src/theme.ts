import type { AssetGroup, DebtGroup } from './model';

export const C = {
  background: '#0d1014',
  surface: '#161b22',
  surfaceRaised: '#1f2630',
  border: '#2a323d',
  text: '#e6e9ed',
  textMuted: '#8b95a3',
  net: '#f4f1e8',
  projected: '#8fb8de',
  danger: '#e5645a',
  dangerBand: 'rgba(229, 100, 90, 0.16)',
  transparent: 'transparent',
};

export const ASSET_GROUP_STYLE: Record<AssetGroup, { label: string; color: string }> = {
  property: { label: 'Property', color: '#4f8a83' },
  investments: { label: 'Investments', color: '#6c7fb5' },
  cash: { label: 'Cash', color: '#8fae7a' },
  other: { label: 'Other assets', color: '#7d8a8f' },
};

export const DEBT_GROUP_STYLE: Record<DebtGroup, { label: string; color: string }> = {
  mortgage: { label: 'Mortgage', color: '#a67f5b' },
  otherDebt: { label: 'Other debt', color: '#8d6f8e' },
};

/** Shades used when a group is split into its items. */
export const SPLIT_SHADES = [1, 0.7, 0.5, 0.35];
