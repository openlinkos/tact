import {
  ACCENT_IDS,
  ACCENTS,
  type AccentId,
  BRANDS,
  type BrandId,
  DEFAULT_ACCENT,
  type Mode,
  resolveColorTokens,
} from '@openlinkos/tact-tokens';
import { useSyncExternalStore } from 'react';

export type { AccentId, BrandId, Mode };
export { ACCENT_IDS, ACCENTS, BRANDS, DEFAULT_ACCENT, resolveColorTokens };

export type ThemeMode = 'system' | 'light' | 'dark';

const THEME_CHANGE_EVENT = 'ol-theme-change';
const listeners = new Set<() => void>();
let version = 0;
let attached = false;

function bumpVersion(): void {
  version += 1;
  for (const listener of listeners) {
    listener();
  }
}

function ensureDomObservers(): void {
  if (attached || typeof document === 'undefined' || typeof window === 'undefined') {
    return;
  }
  attached = true;

  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.target === document.documentElement || m.attributeName !== 'class') {
        bumpVersion();
        return;
      }
      const el = m.target instanceof Element ? m.target : null;
      const hasThemeClass =
        Boolean(el && (el.classList.contains('dark') || el.classList.contains('light'))) ||
        /\b(dark|light)\b/.test(m.oldValue ?? '');
      if (hasThemeClass) {
        bumpVersion();
        return;
      }
    }
  });
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'class', 'data-brand', 'data-accent', 'data-density'],
    attributeOldValue: true,
    subtree: true,
  });

  if (typeof window.matchMedia === 'function') {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onMediaChange = () => bumpVersion();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onMediaChange);
    }
  }

  window.addEventListener(THEME_CHANGE_EVENT, bumpVersion);
  window.addEventListener('storage', bumpVersion);
}

function subscribe(listener: () => void): () => void {
  ensureDomObservers();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): number {
  return version;
}

function getServerSnapshot(): number {
  return 0;
}

export function useThemeVersion(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function notifyThemeChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT));
  } else {
    bumpVersion();
  }
}

export function getThemeMode(): ThemeMode {
  if (typeof document === 'undefined') return 'system';
  const root = document.documentElement;
  const attr = root.getAttribute('data-theme');
  if (attr === 'light' || attr === 'dark') return attr;
  if (root.classList.contains('dark')) return 'dark';
  if (root.classList.contains('light')) return 'light';
  return 'system';
}

export function getEffectiveMode(): Mode {
  const mode = getThemeMode();
  if (mode === 'light' || mode === 'dark') return mode;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function setThemeMode(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (mode === 'system') {
    root.removeAttribute('data-theme');
    root.classList.remove('dark', 'light');
  } else if (mode === 'dark') {
    root.setAttribute('data-theme', 'dark');
    root.classList.add('dark');
    root.classList.remove('light');
  } else {
    root.setAttribute('data-theme', 'light');
    root.classList.remove('dark');
    root.classList.add('light');
  }
  notifyThemeChange();
}

export function getBrand(): BrandId {
  if (typeof document === 'undefined') return 'openlinkos';
  const attr = document.documentElement.getAttribute('data-brand');
  if (attr && Object.hasOwn(BRANDS, attr)) return attr as BrandId;
  return 'openlinkos';
}

export function setBrand(brand: BrandId): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-brand', brand);
  notifyThemeChange();
}

export function getAccent(): AccentId | undefined {
  if (typeof document === 'undefined') return undefined;
  const attr = document.documentElement.getAttribute('data-accent');
  if (attr && Object.hasOwn(ACCENTS, attr)) return attr as AccentId;
  return undefined;
}

export function getEffectiveAccent(): AccentId {
  return getAccent() ?? BRANDS[getBrand()].defaultAccent;
}

export function setAccent(accent?: AccentId): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (accent) {
    root.setAttribute('data-accent', accent);
  } else {
    root.removeAttribute('data-accent');
  }
  notifyThemeChange();
}

export function readCssTokens(
  names: readonly string[],
  element?: Element | null,
): Record<string, string> {
  if (typeof document === 'undefined' || typeof getComputedStyle !== 'function') {
    return Object.fromEntries(names.map((name) => [name, '']));
  }
  const target = element ?? document.documentElement;
  const computed = getComputedStyle(target);
  const result: Record<string, string> = {};
  for (const name of names) {
    result[name] = computed.getPropertyValue(name).trim();
  }
  return result;
}
