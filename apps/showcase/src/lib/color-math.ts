export type CvdMode = 'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia';

interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function parseCssColor(raw: string): Rgb | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  if (s.startsWith('#')) {
    const hex = s.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      const c0 = hex.charAt(0);
      const c1 = hex.charAt(1);
      const c2 = hex.charAt(2);
      const r = Number.parseInt(c0 + c0, 16);
      const g = Number.parseInt(c1 + c1, 16);
      const b = Number.parseInt(c2 + c2, 16);
      return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : { r, g, b };
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = Number.parseInt(hex.slice(0, 2), 16);
      const g = Number.parseInt(hex.slice(2, 4), 16);
      const b = Number.parseInt(hex.slice(4, 6), 16);
      return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : { r, g, b };
    }
  }
  const rgbMatch = s.match(/rgba?\(\s*(\d+)\s*[,\s]\s*(\d+)\s*[,\s]\s*(\d+)/);
  if (rgbMatch) {
    return {
      r: Number(rgbMatch[1]),
      g: Number(rgbMatch[2]),
      b: Number(rgbMatch[3]),
    };
  }
  return null;
}

function srgbToLinear(channel255: number): number {
  const c = Math.max(0, Math.min(1, channel255 / 255));
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(linear: number): number {
  const clamped = Math.max(0, Math.min(1, linear));
  const c = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055;
  return Math.round(Math.max(0, Math.min(255, c * 255)));
}

export function relativeLuminance(rgb: Rgb): number {
  return 0.2126 * srgbToLinear(rgb.r) + 0.7152 * srgbToLinear(rgb.g) + 0.0722 * srgbToLinear(rgb.b);
}

export function contrastRatio(fgRaw: string, bgRaw: string): number | null {
  const fg = parseCssColor(fgRaw);
  const bg = parseCssColor(bgRaw);
  if (!fg || !bg) return null;
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

type Matrix9 = readonly [number, number, number, number, number, number, number, number, number];

// Machado et al. (2009) severity = 1.0 linear-RGB CVD simulation matrices
const MACHADO_MATRICES: Record<Exclude<CvdMode, 'normal'>, Matrix9> = {
  protanopia: [
    0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998,
  ],
  deuteranopia: [
    0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881,
  ],
  tritanopia: [
    1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039,
  ],
};

export function simulateCvdHex(colorRaw: string, mode: CvdMode): string {
  const rgb = parseCssColor(colorRaw);
  if (!rgb) return colorRaw;
  if (mode === 'normal') {
    return `#${[rgb.r, rgb.g, rgb.b].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
  }
  const m = MACHADO_MATRICES[mode];
  const rLin = srgbToLinear(rgb.r);
  const gLin = srgbToLinear(rgb.g);
  const bLin = srgbToLinear(rgb.b);
  const outR = linearToSrgb(m[0] * rLin + m[1] * gLin + m[2] * bLin);
  const outG = linearToSrgb(m[3] * rLin + m[4] * gLin + m[5] * bLin);
  const outB = linearToSrgb(m[6] * rLin + m[7] * gLin + m[8] * bLin);
  return `#${[outR, outG, outB].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
}
