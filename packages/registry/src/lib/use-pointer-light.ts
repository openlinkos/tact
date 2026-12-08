import { type RefObject, useEffect } from 'react';

export interface UsePointerLightFieldOptions {
  /** CSS selector matching glass surfaces inside containerRef. */
  selector?: string;
  /** Proximity margin in CSS pixels around each visible surface. */
  localMargin?: number;
  /** Disables pointer illumination updates when true. */
  disabled?: boolean;
}

const DEFAULT_SELECTOR = '[data-ol-glass], [data-bm-glass]';

/**
 * Local-Field Intersection-Scoped Cached-Rect Pointer Illumination Engine.
 * - Tracks ONLY viewport-visible glass surfaces via IntersectionObserver
 *   (avoids forced layout on off-screen `content-visibility: auto` sections).
 * - Caches visible element rects and refreshes ONLY on scroll / resize / glass DOM change.
 * - Uses 96px local Fresnel proximity & 1px deadband, mutating `--px`/`--py` via CSSOM
 *   and removing them when idle so static DOM stays free of inline `style` attributes.
 */
export function usePointerLightField(
  containerRef: RefObject<HTMLElement | null>,
  options?: UsePointerLightFieldOptions,
): void {
  const selector = options?.selector ?? DEFAULT_SELECTOR;
  const localMargin = options?.localMargin ?? 96;
  const disabled = options?.disabled ?? false;

  useEffect(() => {
    const root = containerRef.current;
    if (!root || disabled || typeof window === 'undefined') return;

    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReducedMotion = mq?.matches ?? false;

    interface CachedGlassRect {
      el: HTMLElement;
      left: number;
      top: number;
      right: number;
      bottom: number;
    }

    const observed = new Set<HTMLElement>();
    const visibleMap = new Map<HTMLElement, CachedGlassRect>();
    let rectsDirty = false;

    const clearLit = (el: HTMLElement) => {
      if (el.dataset.olLit === '1') {
        el.style.removeProperty('--px');
        el.style.removeProperty('--py');
        delete el.dataset.olLit;
      }
    };

    const clearAllLit = () => {
      for (const item of visibleMap.values()) {
        clearLit(item.el);
      }
      for (const el of observed) {
        clearLit(el);
      }
    };

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                const el = entry.target as HTMLElement;
                if (entry.isIntersecting) {
                  const r = entry.boundingClientRect;
                  visibleMap.set(el, {
                    el,
                    left: r.left,
                    top: r.top,
                    right: r.right,
                    bottom: r.bottom,
                  });
                } else {
                  visibleMap.delete(el);
                  clearLit(el);
                }
              }
            },
            { rootMargin: '120px 0px' },
          )
        : null;

    const syncObserved = () => {
      const current = new Set(root.querySelectorAll<HTMLElement>(selector));
      for (const el of observed) {
        if (!current.has(el)) {
          io?.unobserve(el);
          observed.delete(el);
          visibleMap.delete(el);
          clearLit(el);
        }
      }
      for (const el of current) {
        if (!observed.has(el)) {
          observed.add(el);
          if (io) {
            io.observe(el);
          } else {
            const r = el.getBoundingClientRect();
            visibleMap.set(el, {
              el,
              left: r.left,
              top: r.top,
              right: r.right,
              bottom: r.bottom,
            });
          }
        }
      }
    };
    syncObserved();

    const refreshVisibleRects = () => {
      for (const item of visibleMap.values()) {
        const r = item.el.getBoundingClientRect();
        item.left = r.left;
        item.top = r.top;
        item.right = r.right;
        item.bottom = r.bottom;
      }
      rectsDirty = false;
    };

    const markRectsDirty = () => {
      rectsDirty = true;
    };

    const matchesOrContainsGlass = (node: Node): boolean => {
      if (node.nodeType !== 1) return false;
      const el = node as Element;
      return el.matches(selector) || Boolean(el.querySelector(selector));
    };

    const mo = new MutationObserver((records) => {
      let glassChanged = false;
      for (const rec of records) {
        for (const node of rec.addedNodes) {
          if (matchesOrContainsGlass(node)) {
            glassChanged = true;
            break;
          }
        }
        if (glassChanged) break;
        for (const node of rec.removedNodes) {
          if (matchesOrContainsGlass(node)) {
            glassChanged = true;
            break;
          }
        }
        if (glassChanged) break;
      }
      if (glassChanged) {
        syncObserved();
        rectsDirty = true;
      }
    });
    mo.observe(root, { childList: true, subtree: true });

    let rafId = 0;
    let lastX = -9999;
    let lastY = -9999;
    let prevFlushedX = -9999;
    let prevFlushedY = -9999;

    const flush = () => {
      rafId = 0;
      if (isReducedMotion) {
        clearAllLit();
        return;
      }
      if (Math.abs(lastX - prevFlushedX) < 1 && Math.abs(lastY - prevFlushedY) < 1) {
        return;
      }
      prevFlushedX = lastX;
      prevFlushedY = lastY;

      if (rectsDirty) {
        refreshVisibleRects();
      }

      for (const item of visibleMap.values()) {
        const { el, left, top, right, bottom } = item;
        if (
          lastX < left - localMargin ||
          lastX > right + localMargin ||
          lastY < top - localMargin ||
          lastY > bottom + localMargin
        ) {
          clearLit(el);
          continue;
        }
        el.style.setProperty('--px', `${Math.round(lastX - left)}px`);
        el.style.setProperty('--py', `${Math.round(lastY - top)}px`);
        if (el.dataset.olLit !== '1') {
          el.dataset.olLit = '1';
        }
      }
    };

    const onMove = (e: PointerEvent) => {
      if (isReducedMotion) return;
      lastX = e.clientX;
      lastY = e.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    const onLeave = () => {
      lastX = -9999;
      lastY = -9999;
      if (!rafId) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReducedMotion = e.matches;
      if (isReducedMotion) {
        clearAllLit();
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave, { passive: true });
    window.addEventListener('scroll', markRectsDirty, { passive: true, capture: true });
    window.addEventListener('resize', markRectsDirty, { passive: true });
    if (mq && typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onMotionChange);
    }

    return () => {
      mo.disconnect();
      io?.disconnect();
      clearAllLit();
      observed.clear();
      visibleMap.clear();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', markRectsDirty, { capture: true });
      window.removeEventListener('resize', markRectsDirty);
      if (mq && typeof mq.removeEventListener === 'function') {
        mq.removeEventListener('change', onMotionChange);
      }
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [containerRef, disabled, localMargin, selector]);
}
