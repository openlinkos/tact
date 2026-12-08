import type { LucideIcon } from 'lucide-react';
import {
  type ComponentType,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
} from 'react';
import { cn } from '@/lib/utils';

export interface MagneticDockItem {
  id: string;
  icon: LucideIcon | ComponentType<{ className?: string }>;
  label: string;
  gradFrom: string;
  gradVia: string;
  gradTo: string;
  glow: string;
}

export interface MagneticDockProps {
  items: readonly MagneticDockItem[];
  activeIndex: number;
  onSelect: (index: number) => void;
  ariaLabel?: string;
  className?: string;
}

const DOCK_BASE_SIZE = 48;
const DOCK_GAP = 10;
const DOCK_PAD_X = 24;
const DOCK_REACH = 138;
const DOCK_MAX_BOOST = 0.44;
const DOCK_MAX_LIFT = 14;
const DOCK_PUSH_FACTOR = 26;

/** Update text node in place without childList DOM churn; skips identical values */
function setTextFast(el: HTMLElement | null, next: string) {
  if (!el) return;
  const first = el.firstChild;
  if (first && first.nodeType === 3) {
    if (first.nodeValue !== next) first.nodeValue = next;
  } else if (el.textContent !== next) {
    el.textContent = next;
  }
}

function isReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
}

/**
 * Zero-Phase-Lag 120Hz Cosine-Wave GPU Magnification Dock.
 * - Separates smooth enter/exit blossom envelope from 1:1 horizontal wave tracking.
 * - Crown-locked `contain: strict` frosted glass tooltip.
 * - Strict-CSP compliant: applies per-item gradient CSS custom properties via `useLayoutEffect`.
 */
export function MagneticDock({
  items,
  activeIndex,
  onSelect,
  ariaLabel = 'Application dock',
  className,
}: MagneticDockProps) {
  const dockRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const iconRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const dotRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const tooltipTextRef = useRef<HTMLSpanElement | null>(null);

  const physicsRef = useRef({
    dockLeft: 0,
    dockWidth:
      items.length * DOCK_BASE_SIZE + Math.max(0, items.length - 1) * DOCK_GAP + DOCK_PAD_X * 2,
    rectDirty: true,
    pointerLocalX: null as number | null,
    lastActiveX: 0,
    hoverEnvelope: 0,
    bounceImpulses: items.map(() => 0),
    tooltipX: 0,
    tooltipY: -28,
    tooltipAlpha: 0,
    activeHoverIdx: -1,
    rafId: 0,
    lastTs: 0,
  });

  const itemsRef = useRef(items);
  itemsRef.current = items;

  useLayoutEffect(() => {
    const p = physicsRef.current;
    if (p.bounceImpulses.length !== items.length) {
      p.bounceImpulses = items.map((_, idx) => p.bounceImpulses[idx] ?? 0);
    }
    for (let i = 0; i < items.length; i++) {
      const iconEl = iconRefs.current[i];
      const item = items[i];
      if (iconEl && item) {
        iconEl.style.setProperty('--ol-dock-from', item.gradFrom);
        iconEl.style.setProperty('--ol-dock-via', item.gradVia);
        iconEl.style.setProperty('--ol-dock-to', item.gradTo);
        iconEl.style.setProperty('--ol-dock-glow', item.glow);
      }
    }
  }, [items]);

  const refreshDockRect = useCallback(() => {
    const dock = dockRef.current;
    if (!dock) return;
    const rect = dock.getBoundingClientRect();
    if (rect.width > 0) {
      physicsRef.current.dockLeft = rect.left;
      physicsRef.current.dockWidth = rect.width;
      physicsRef.current.rectDirty = false;
    }
  }, []);

  const renderDock = useCallback(() => {
    const p = physicsRef.current;
    const count = itemsRef.current.length;
    const totalRestSpan = count * DOCK_BASE_SIZE + Math.max(0, count - 1) * DOCK_GAP;
    const restOriginX = (p.dockWidth - totalRestSpan) / 2;
    const activeX = p.pointerLocalX ?? p.lastActiveX;
    const reduced = isReducedMotion();
    const env = reduced ? 0 : p.hoverEnvelope;

    const scales = new Array<number>(count);
    const lifts = new Array<number>(count);
    let nearestIdx = -1;
    let nearestDist = Number.POSITIVE_INFINITY;
    let totalExtra = 0;

    for (let i = 0; i < count; i++) {
      const restCenterX = restOriginX + i * (DOCK_BASE_SIZE + DOCK_GAP) + DOCK_BASE_SIZE / 2;
      let curve = 0;

      if (env > 0.0005 || p.pointerLocalX !== null) {
        const dist = Math.abs(activeX - restCenterX);
        if (dist < nearestDist) {
          nearestDist = dist;
          nearestIdx = i;
        }
        if (!reduced && dist < DOCK_REACH) {
          const wave = Math.cos((dist / DOCK_REACH) * (Math.PI / 2));
          curve = wave * wave;
        }
      }

      const s = 1 + curve * DOCK_MAX_BOOST * env;
      const lift = -curve * DOCK_MAX_LIFT * env;
      scales[i] = s;
      lifts[i] = lift;
      totalExtra += (s - 1) * DOCK_PUSH_FACTOR;
    }

    let cumBefore = 0;
    let activeTooltipTargetX = p.tooltipX;

    for (let i = 0; i < count; i++) {
      const s = scales[i];
      const extra = (s - 1) * DOCK_PUSH_FACTOR;
      const pushX = cumBefore + extra / 2 - totalExtra / 2;
      cumBefore += extra;

      const bounce = reduced ? 0 : (p.bounceImpulses[i] ?? 0);
      const y = lifts[i] - bounce;
      const iconEl = iconRefs.current[i];
      const dotEl = dotRefs.current[i];

      if (iconEl) {
        if (reduced && pushX === 0 && y === 0 && s === 1) {
          iconEl.style.removeProperty('transform');
        } else {
          iconEl.style.transform = `translate3d(${pushX.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
        }
      }
      if (dotEl) {
        if (reduced && pushX === 0) {
          dotEl.style.removeProperty('transform');
        } else {
          dotEl.style.transform = `translate3d(${pushX.toFixed(2)}px, 0, 0)`;
        }
      }

      if (i === nearestIdx) {
        const restCenterX = restOriginX + i * (DOCK_BASE_SIZE + DOCK_GAP) + DOCK_BASE_SIZE / 2;
        activeTooltipTargetX = restCenterX + pushX;
      }
    }

    const showTooltip = p.pointerLocalX !== null && nearestIdx >= 0 && nearestDist < 54;
    if (showTooltip && nearestIdx !== p.activeHoverIdx) {
      p.activeHoverIdx = nearestIdx;
      const lbl = itemsRef.current[nearestIdx]?.label;
      if (lbl) {
        setTextFast(tooltipTextRef.current, lbl);
      }
    } else if (!showTooltip) {
      p.activeHoverIdx = -1;
    }

    if (showTooltip && nearestIdx >= 0) {
      const scaleRise = (scales[nearestIdx] - 1) * DOCK_BASE_SIZE;
      p.tooltipX = activeTooltipTargetX;
      p.tooltipY = lifts[nearestIdx] - scaleRise - 28;
    }

    if (reduced) {
      p.tooltipAlpha = showTooltip ? 1 : 0;
    }

    const tipEl = tooltipRef.current;
    if (tipEl) {
      const tipScale = 0.92 + p.tooltipAlpha * 0.08;
      tipEl.style.opacity = p.tooltipAlpha.toFixed(3);
      tipEl.style.transform = `translate3d(${p.tooltipX.toFixed(1)}px, ${p.tooltipY.toFixed(1)}px, 0) translateX(-50%) scale(${tipScale.toFixed(3)})`;
    }

    return { showTooltip };
  }, []);

  const startLoop = useCallback(() => {
    const p = physicsRef.current;
    if (p.rafId || typeof window === 'undefined') return;
    if (isReducedMotion()) {
      p.hoverEnvelope = 0;
      p.bounceImpulses.fill(0);
      renderDock();
      return;
    }
    p.lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - p.lastTs) / 1000));
      p.lastTs = now;

      const targetEnv = p.pointerLocalX !== null ? 1 : 0;
      const envRate = targetEnv > p.hoverEnvelope ? 30 : 16;
      p.hoverEnvelope += (targetEnv - p.hoverEnvelope) * (1 - Math.exp(-envRate * dt));
      if (Math.abs(targetEnv - p.hoverEnvelope) < 0.002) {
        p.hoverEnvelope = targetEnv;
      }

      let hasBounce = false;
      const bounceDecay = Math.exp(-9.5 * dt);
      for (let i = 0; i < p.bounceImpulses.length; i++) {
        if (p.bounceImpulses[i] !== 0) {
          p.bounceImpulses[i] *= bounceDecay;
          if (Math.abs(p.bounceImpulses[i]) < 0.08) {
            p.bounceImpulses[i] = 0;
          } else {
            hasBounce = true;
          }
        }
      }

      const { showTooltip } = renderDock();
      const targetAlpha = showTooltip ? 1 : 0;
      const alphaSmooth = 1 - Math.exp(-32 * dt);
      p.tooltipAlpha += (targetAlpha - p.tooltipAlpha) * alphaSmooth;
      if (Math.abs(targetAlpha - p.tooltipAlpha) < 0.005) {
        p.tooltipAlpha = targetAlpha;
      }

      const tipEl = tooltipRef.current;
      if (tipEl) {
        const tipScale = 0.92 + p.tooltipAlpha * 0.08;
        tipEl.style.opacity = p.tooltipAlpha.toFixed(3);
        tipEl.style.transform = `translate3d(${p.tooltipX.toFixed(1)}px, ${p.tooltipY.toFixed(1)}px, 0) translateX(-50%) scale(${tipScale.toFixed(3)})`;
      }

      const settled = p.hoverEnvelope === targetEnv && p.tooltipAlpha === targetAlpha && !hasBounce;

      if (!settled) {
        p.rafId = window.requestAnimationFrame(tick);
      } else {
        p.rafId = 0;
      }
    };

    p.rafId = window.requestAnimationFrame(tick);
  }, [renderDock]);

  useEffect(() => {
    const dock = dockRef.current;
    if (!dock) return;
    refreshDockRect();
    const markDirty = () => {
      physicsRef.current.rectDirty = true;
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(refreshDockRect) : null;
    ro?.observe(dock);
    window.addEventListener('scroll', markDirty, { passive: true, capture: true });
    window.addEventListener('resize', markDirty, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('scroll', markDirty, { capture: true });
      window.removeEventListener('resize', markDirty);
      if (physicsRef.current.rafId) {
        window.cancelAnimationFrame(physicsRef.current.rafId);
      }
    };
  }, [refreshDockRect]);

  const handlePointerEnter = (e: ReactPointerEvent<HTMLDivElement>) => {
    refreshDockRect();
    const p = physicsRef.current;
    const localX = e.clientX - p.dockLeft;
    p.pointerLocalX = localX;
    p.lastActiveX = localX;
    renderDock();
    startLoop();
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (p.rectDirty) refreshDockRect();
    const localX = e.clientX - p.dockLeft;
    p.pointerLocalX = localX;
    p.lastActiveX = localX;
    const { showTooltip } = renderDock();
    const targetAlpha = showTooltip ? 1 : 0;
    if (p.hoverEnvelope < 1 || p.tooltipAlpha !== targetAlpha) {
      startLoop();
    }
  };

  const handlePointerLeave = () => {
    physicsRef.current.pointerLocalX = null;
    startLoop();
  };

  const handleClick = (idx: number) => {
    if (!isReducedMotion()) {
      physicsRef.current.bounceImpulses[idx] = 11;
      startLoop();
    }
    onSelect(idx);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const count = items.length;
    if (count === 0) return;

    let nextIdx = -1;
    if (e.key === 'ArrowRight') {
      nextIdx = (idx + 1) % count;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = (idx - 1 + count) % count;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = count - 1;
    } else {
      return;
    }

    e.preventDefault();
    btnRefs.current[nextIdx]?.focus();
  };

  return (
    <div
      ref={dockRef}
      role="toolbar"
      aria-label={ariaLabel}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn('ol-magnetic-dock relative inline-flex items-end gap-2.5 px-6 py-3', className)}
    >
      <div
        data-ol-glass=""
        aria-hidden="true"
        className="ol-glass-dock pointer-events-none absolute inset-0 rounded-[28px]"
      />

      <div
        ref={tooltipRef}
        aria-hidden="true"
        className="ol-dock-tooltip pointer-events-none absolute top-0 left-0 z-30 flex h-[26px] w-[82px] items-center justify-center rounded-full text-[11px] leading-none font-medium whitespace-nowrap text-fg will-change-transform"
      >
        <span ref={tooltipTextRef}>{items[0]?.label ?? ''}</span>
      </div>

      {items.map((item, idx) => {
        const Icon = item.icon;
        const isActive = activeIndex === idx;

        return (
          <button
            key={item.id}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            type="button"
            onPointerDown={(e) => {
              if (e.pointerType === 'mouse') e.preventDefault();
            }}
            onClick={() => handleClick(idx)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            aria-label={item.label}
            aria-current={isActive ? 'true' : undefined}
            className="relative z-10 flex w-12 shrink-0 flex-col items-center gap-1.5 cursor-pointer"
          >
            <span
              ref={(el) => {
                iconRefs.current[idx] = el;
              }}
              className="ol-dock-icon relative flex size-12 items-center justify-center overflow-hidden rounded-[15px] text-white will-change-transform"
            >
              <span
                aria-hidden="true"
                className="ol-dock-icon-sheen pointer-events-none absolute inset-x-1 top-0.5 h-4 rounded-full"
              />
              <Icon className="relative z-10 size-5 drop-shadow-xs" />
            </span>

            <span
              ref={(el) => {
                dotRefs.current[idx] = el;
              }}
              data-active={isActive ? 'true' : undefined}
              className="ol-dock-dot size-1 rounded-full will-change-transform transition-opacity duration-300"
            />
          </button>
        );
      })}
    </div>
  );
}
