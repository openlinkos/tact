import {
  ACCENT_TOKENS_DATA,
  ACCENTS_DATA,
  BRAND_TOKENS_DATA,
  BRANDS_DATA,
  COLOR_BASE_DATA,
  TOKENS_DATA,
} from './data.js';
import {
  ACCENT_IDS,
  type AccentId,
  type AccentMeta,
  type AccentModeTokens,
  type BrandId,
  type BrandMeta,
  type BrandTier,
  DEFAULT_ACCENT,
  type Mode,
  type ResolvedTokenEntry,
} from './types.js';

export type {
  AccentId,
  AccentMeta,
  AccentModeTokens,
  BrandId,
  BrandMeta,
  BrandTier,
  Mode,
  ResolvedTokenEntry,
};
export { ACCENT_IDS, DEFAULT_ACCENT };

export const BRANDS: Record<BrandId, BrandMeta> = BRANDS_DATA;
export const ACCENTS: Record<AccentId, AccentMeta> = ACCENTS_DATA;
export const TOKENS: Record<string, ResolvedTokenEntry> = TOKENS_DATA;

/**
 * Resolve all concrete `--ol-color-*` CSS variables for a given mode, UI accent, and brand.
 * When `accentId` is omitted and `brandId` is provided, falls back to `BRANDS[brandId].defaultAccent`.
 */
export function resolveColorTokens(
  mode: Mode,
  accentId?: AccentId,
  brandId?: BrandId,
): Record<string, string> {
  if (mode !== 'light' && mode !== 'dark') {
    throw new Error(`Unknown mode "${String(mode)}"`);
  }
  const resolvedBrand: BrandId = brandId ?? 'openlinkos';
  if (!Object.hasOwn(BRANDS, resolvedBrand)) {
    throw new Error(`Unknown brand "${String(resolvedBrand)}"`);
  }
  const resolvedAccent: AccentId = accentId ?? BRANDS[resolvedBrand].defaultAccent;
  if (!Object.hasOwn(ACCENTS, resolvedAccent)) {
    throw new Error(`Unknown accent "${String(resolvedAccent)}"`);
  }
  return {
    ...COLOR_BASE_DATA[mode],
    ...BRAND_TOKENS_DATA[resolvedBrand][mode],
    ...ACCENT_TOKENS_DATA[resolvedAccent][mode],
  };
}
