import { useCallback, useEffect, useState } from 'react';

const STORAGE_SOUND_KEY = 'ol.showcase.sound';
const SOUND_EVENT = 'ol-showcase-sound-change';

export type TactileClickKind = 'tick' | 'toggle' | 'snap';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  return sharedAudioCtx;
}

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STORAGE_SOUND_KEY) === 'on';
  } catch {
    return false;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_SOUND_KEY, enabled ? 'on' : 'off');
  } catch {
    // Ignore storage write errors
  }
  window.dispatchEvent(new CustomEvent<boolean>(SOUND_EVENT, { detail: enabled }));
}

/**
 * Pure Web Audio API 12ms damped mechanical micro-click (zero external audio files,
 * Strict-CSP safe, OFF by default). Silently no-ops unless explicitly enabled by user.
 */
export function playTactileClick(kind: TactileClickKind = 'tick', force = false): void {
  if (typeof window === 'undefined') return;
  if (!force && !isSoundEnabled()) return;
  if (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const duration = 0.012; // 12ms precision damped impulse

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(kind === 'snap' ? 2400 : kind === 'toggle' ? 1950 : 1650, now);
    filter.Q.setValueAtTime(2.2, now);

    const startFreq = kind === 'snap' ? 1480 : kind === 'toggle' ? 1180 : 940;
    const endFreq = kind === 'snap' ? 420 : kind === 'toggle' ? 320 : 260;
    const peakGain = kind === 'snap' ? 0.055 : 0.045;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.0014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.002);
  } catch {
    // Ignore autoplay policy or suspended context errors
  }
}

export function useSoundPreference(): [boolean, (next: boolean) => void] {
  const [enabled, setEnabled] = useState<boolean>(() => isSoundEnabled());

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onChange = (event: Event) => {
      const custom = event as CustomEvent<boolean>;
      if (typeof custom.detail === 'boolean') {
        setEnabled(custom.detail);
      } else {
        setEnabled(isSoundEnabled());
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_SOUND_KEY) {
        setEnabled(event.newValue === 'on');
      }
    };
    window.addEventListener(SOUND_EVENT, onChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(SOUND_EVENT, onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const update = useCallback((next: boolean) => {
    setSoundEnabled(next);
    setEnabled(next);
    if (next) {
      playTactileClick('toggle', true);
    }
  }, []);

  return [enabled, update];
}
