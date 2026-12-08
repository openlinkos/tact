import { type RefObject, useEffect } from 'react';

/**
 * Local-Field Intersection-Scoped Cached-Rect Pointer Illumination Engine.
 * Enforces Global Compositor Budget, Local Field Law & Zero-Lag Direct Manipulation:
 *  - Tracks ONLY viewport-visible [data-bm-glass] cards via IntersectionObserver
 *    (NEVER triggers forced layout on off-screen `content-visibility: auto` sections!)
 *  - Caches visible element rects in memory and refreshes ONLY on scroll / resize / glass DOM change
 *    (ZERO getBoundingClientRect() calls during fast pointer movement & ZERO text-mutation thrash!)
 *  - Tight 96px local Fresnel proximity & crisp 1px deadband for instantaneous edge specular
 */
export function usePointerLightField(containerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = containerRef.current;
    if (!root || typeof window === 'undefined') return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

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
      if (el.dataset.bmLit === '1') {
        el.style.setProperty('--px', '-500px');
        el.style.setProperty('--py', '-500px');
        el.dataset.bmLit = '0';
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
      const current = new Set(root.querySelectorAll<HTMLElement>('[data-bm-glass]'));
      for (const el of observed) {
        if (!current.has(el)) {
          io?.unobserve(el);
          observed.delete(el);
          visibleMap.delete(el);
        }
      }
      for (const el of current) {
        if (!observed.has(el)) {
          observed.add(el);
          if (io) {
            io.observe(el);
          } else {
            const r = el.getBoundingClientRect();
            visibleMap.set(el, { el, left: r.left, top: r.top, right: r.right, bottom: r.bottom });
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

    // Only react when an actual Element node (potentially containing [data-bm-glass]) is added/removed;
    // completely ignores live textContent/nodeValue updates inside sliders, telemetry, and tooltips!
    const mo = new MutationObserver((records) => {
      let glassChanged = false;
      for (const rec of records) {
        for (const node of rec.addedNodes) {
          if (
            node.nodeType === 1 &&
            ((node as Element).hasAttribute('data-bm-glass') ||
              (node as Element).querySelector('[data-bm-glass]'))
          ) {
            glassChanged = true;
            break;
          }
        }
        if (glassChanged) break;
        for (const node of rec.removedNodes) {
          if (
            node.nodeType === 1 &&
            ((node as Element).hasAttribute('data-bm-glass') ||
              (node as Element).querySelector('[data-bm-glass]'))
          ) {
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
      if (Math.abs(lastX - prevFlushedX) < 1 && Math.abs(lastY - prevFlushedY) < 1) {
        return;
      }
      prevFlushedX = lastX;
      prevFlushedY = lastY;

      if (rectsDirty) {
        refreshVisibleRects();
      }

      const localMargin = 96;

      // Pure in-memory bounds check on ONLY the 3–6 visible glass cards (ZERO off-screen layout!)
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
        if (el.dataset.bmLit !== '1') {
          el.dataset.bmLit = '1';
        }
      }
    };

    const onMove = (e: PointerEvent) => {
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

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave, { passive: true });
    window.addEventListener('scroll', markRectsDirty, { passive: true, capture: true });
    window.addEventListener('resize', markRectsDirty, { passive: true });

    return () => {
      mo.disconnect();
      io?.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', markRectsDirty, { capture: true });
      window.removeEventListener('resize', markRectsDirty);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [containerRef]);
}
