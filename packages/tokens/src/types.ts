export type Mode = 'light' | 'dark';

export type BrandId =
  | 'openlinkos'
  | 'linkos'
  | 'linkos-mirrors'
  | 'linkos-status'
  | 'origin'
  | 'beacon'
  | 'agent';

export const ACCENT_IDS = ['cobalt', 'iris', 'amethyst', 'cerulean', 'solar', 'crimson'] as const;

export type AccentId = (typeof ACCENT_IDS)[number];

export const DEFAULT_ACCENT: AccentId = 'cobalt';

export type BrandTier = 'master' | 'product' | 'line' | 'service';

export interface BrandMeta {
  id: BrandId;
  name: string;
  tier: BrandTier;
  defaultAccent: AccentId;
  mark: Record<Mode, string>;
  markInverse: string;
  brandPanel: string;
  onBrandPanel: string;
  onBrandPanelMuted: string;
}

export interface AccentModeTokens {
  solid: string;
  solidHover: string;
  onSolid: string;
  bright: string;
  deep: string;
  tintBg: string;
  tintFg: string;
  aurora: readonly [string, string, string];
  text: string;
  textStrong: string;
  bg: string;
  bgHover: string;
  bgActive: string;
  border: string;
  borderHover: string;
  focusRing: string;
  selection: string;
  series1: string;
  series: readonly [string, string, string, string, string, string, string, string];
}

export interface AccentMeta {
  id: AccentId;
  name: string;
  light: AccentModeTokens;
  dark: AccentModeTokens;
}

export interface ResolvedTokenEntry {
  type: string;
  description?: string;
  deprecated?: boolean | string;
  light: string;
  dark: string;
  brands?: Record<string, Record<Mode, string>>;
  accents?: Record<string, Record<Mode, string>>;
  density?: Record<string, string>;
}
