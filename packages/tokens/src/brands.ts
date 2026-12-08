// Self-contained brand-mark colour presets for downstream OpenLinkOS ecosystem consumers.
// Keeps @openlinkos/tact-tokens 100% standalone (zero cross-repo brand/ directory dependency).

export type Tier = 'master' | 'product' | 'line' | 'service';

export interface BrandColours {
  mark: { light: string; dark: string };
  brand: { light: [string, string, string]; dark: [string, string, string] };
  soft: { light: string; dark: string };
}

export interface Brand {
  id: string;
  name: string;
  tier: Tier;
  colors: BrandColours;
}

const LINKOS_COLORS: BrandColours = {
  mark: { light: '#0d9b76', dark: '#34d399' },
  brand: {
    light: ['#047857', '#059669', '#047857'],
    dark: ['#34d399', '#10b981', '#047857'],
  },
  soft: { light: 'rgba(5, 150, 105, 0.14)', dark: 'rgba(52, 211, 153, 0.16)' },
};

const BRANDS: readonly Brand[] = [
  {
    id: 'openlinkos',
    name: 'OpenLinkOS',
    tier: 'line',
    colors: {
      mark: { light: '#2563eb', dark: '#6b9bff' },
      brand: {
        light: ['#1d4ed8', '#2563eb', '#2563eb'],
        dark: ['#6b9bff', '#5b8cff', '#2563eb'],
      },
      soft: { light: 'rgba(37, 99, 235, 0.14)', dark: 'rgba(107, 155, 255, 0.16)' },
    },
  },
  {
    id: 'linkos',
    name: 'LinkOS',
    tier: 'master',
    colors: LINKOS_COLORS,
  },
  {
    id: 'linkos-mirrors',
    name: 'LinkOS Mirrors',
    tier: 'service',
    colors: LINKOS_COLORS,
  },
  {
    id: 'linkos-status',
    name: 'LinkOS Status',
    tier: 'service',
    colors: LINKOS_COLORS,
  },
  {
    id: 'origin',
    name: 'Origin',
    tier: 'product',
    colors: {
      mark: { light: '#4f5bd5', dark: '#8b96ff' },
      brand: {
        light: ['#4f5bd5', '#5f6ae0', '#4f5bd5'],
        dark: ['#8b96ff', '#7a85f7', '#4f5bd5'],
      },
      soft: { light: 'rgba(79, 91, 213, 0.14)', dark: 'rgba(139, 150, 255, 0.16)' },
    },
  },
  {
    id: 'beacon',
    name: 'Beacon',
    tier: 'product',
    colors: {
      mark: { light: '#e55900', dark: '#ff7728' },
      brand: {
        light: ['#b84400', '#d25100', '#b84400'],
        dark: ['#ff7728', '#ef6505', '#b84400'],
      },
      soft: { light: 'rgba(229, 89, 0, 0.14)', dark: 'rgba(255, 119, 40, 0.16)' },
    },
  },
  {
    id: 'agent',
    name: 'OpenLinkOS Agent',
    tier: 'product',
    colors: {
      mark: { light: '#7c3aed', dark: '#a78bfa' },
      brand: {
        light: ['#6d28d9', '#7c3aed', '#7c3aed'],
        dark: ['#a78bfa', '#9575f5', '#6d28d9'],
      },
      soft: { light: 'rgba(124, 58, 237, 0.14)', dark: 'rgba(167, 139, 250, 0.16)' },
    },
  },
];

export const loadBrands = (): Brand[] => BRANDS.map((b) => ({ ...b }));
