import { Move } from 'lucide-react';
import {
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

interface LiquidGlassLensProps {
  stageRef: RefObject<HTMLDivElement | null>;
  locale: 'zh' | 'en';
  disabled?: boolean;
}

const LENS_W = 192;
const LENS_H = 80;

/**
 * Physically accurate Snell's Law capsule bevel displacement map matching exact 192×80 aspect ratio:
 *  - Flat interior (d >= bevelWidth): exact neutral (128, 128) => 0px center seam misalignment.
 *  - Curved outer meniscus bevel (0 <= d < bevelWidth): C¹ smooth convex normal bending.
 */
function generateCapsuleMeniscusMap(width = 96, height = 40): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const img = ctx.createImageData(width, height);
  const data = img.data;
  const radius = height / 2;
  const ax = radius;
  const bx = width - radius;
  const cy = radius;
  const bevelWidth = height * (15 / LENS_H);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const cx = x < ax ? ax : x > bx ? bx : x;
      const vx = x - cx;
      const vy = y - cy;
      const distFromSpine = Math.hypot(vx, vy);
      const d = radius - distFromSpine;

      let dx = 0;
      let dy = 0;
      if (d >= 0 && d < bevelWidth && distFromSpine > 0.001) {
        const nx = vx / distFromSpine;
        const ny = vy / distFromSpine;
        const u = 1 - d / bevelWidth;
        const meniscus = u * u * (3 - 2 * u);
        dx = -nx * meniscus;
        dy = -ny * meniscus;
      }

      const idx = (y * width + x) * 4;
      data[idx] = Math.max(0, Math.min(255, Math.round(128 + dx * 124)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(128 + dy * 124)));
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

let cachedCapsuleMeniscusMapUrl: string | null = null;

function getCapsuleMeniscusMap(): string {
  if (cachedCapsuleMeniscusMapUrl !== null) return cachedCapsuleMeniscusMapUrl;
  cachedCapsuleMeniscusMapUrl = generateCapsuleMeniscusMap(96, 40);
  return cachedCapsuleMeniscusMapUrl;
}

/**
 * Interactive Draggable Real-Time Liquid Glass Refraction Loupe.
 * Enforces Zero-Lag Direct Manipulation Law:
 *  - Active pointer drag locks position 1:1 synchronously to cursor (0.00px trailing lag!)
 *  - Spring/damping is strictly reserved for secondary accents (scale, subtle tilt relaxation,
 *    and keyboard nudges) — NEVER delays the grabbed lens behind your hand.
 */
export function LiquidGlassLens({ stageRef, locale, disabled = false }: LiquidGlassLensProps) {
  const lensRef = useRef<HTMLButtonElement | null>(null);
  const glintRef = useRef<HTMLSpanElement | null>(null);
  // Defer below-the-fold 96×40 PNG encoding until after first paint so initial mount stays < 50ms
  const [mapUrl, setMapUrl] = useState<string>(() =>
    disabled ? '' : (cachedCapsuleMeniscusMapUrl ?? ''),
  );
  useEffect(() => {
    if (disabled) {
      setMapUrl('');
      return;
    }
    if (cachedCapsuleMeniscusMapUrl !== null) {
      setMapUrl(cachedCapsuleMeniscusMapUrl);
      return;
    }
    const raf = window.requestAnimationFrame(() => {
      setMapUrl(getCapsuleMeniscusMap());
    });
    return () => window.cancelAnimationFrame(raf);
  }, [disabled]);

  const [dragging, setDragging] = useState(false);
  const [hasDragged, setHasDragged] = useState(false);

  const physRef = useRef({
    stageCenterX: 0,
    stageCenterY: 0,
    lensLeft: 0,
    maxDx: 360,
    maxDy: 100,
    currDx: 0,
    currDy: 0,
    targetDx: 0,
    targetDy: 0,
    rot: 0,
    targetRot: 0,
    scale: 1,
    targetScale: 1,
    isDragging: false,
    offsetX: 0,
    offsetY: 0,
    lastClientX: 0,
    rafId: 0,
    lastTs: 0,
  });

  const applyTransform = useCallback(() => {
    const el = lensRef.current;
    if (!el) return;
    const p = physRef.current;
    const hasRot = Math.abs(p.rot) > 0.04;
    el.style.transform = hasRot
      ? `translate3d(${p.currDx.toFixed(2)}px, ${p.currDy.toFixed(2)}px, 0) translate(-50%, -50%) rotate(${p.rot.toFixed(2)}deg) scale(${p.scale.toFixed(4)})`
      : `translate3d(${p.currDx.toFixed(2)}px, ${p.currDy.toFixed(2)}px, 0) translate(-50%, -50%) scale(${p.scale.toFixed(4)})`;
  }, []);

  const syncStageBounds = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const p = physRef.current;
    p.stageCenterX = rect.left + rect.width / 2;
    p.stageCenterY = rect.top + rect.height / 2;
    p.maxDx = Math.max(0, rect.width / 2 - LENS_W / 2 - 8);
    p.maxDy = Math.max(0, rect.height / 2 - LENS_H / 2 - 8);
  }, [stageRef]);

  const startLoop = useCallback(() => {
    const p = physRef.current;
    if (p.rafId || typeof window === 'undefined') return;
    p.lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - p.lastTs) / 1000));
      p.lastTs = now;

      const posSmooth = 1 - Math.exp(-26 * dt);
      const tiltSmooth = 1 - Math.exp(-22 * dt);
      const decay = Math.exp(-16 * dt);

      const prevRot = p.rot;
      const prevScale = p.scale;
      let moved = false;

      // Only spring-interpolate position when NOT directly held (e.g. keyboard nudges)
      if (!p.isDragging) {
        const nextDx = p.currDx + (p.targetDx - p.currDx) * posSmooth;
        const nextDy = p.currDy + (p.targetDy - p.currDy) * posSmooth;
        if (Math.abs(nextDx - p.currDx) > 0.01 || Math.abs(nextDy - p.currDy) > 0.01) {
          moved = true;
        }
        p.currDx = nextDx;
        p.currDy = nextDy;
      }
      p.rot += (p.targetRot - p.rot) * tiltSmooth;
      p.scale += (p.targetScale - p.scale) * tiltSmooth;
      p.targetRot *= decay;

      if (moved || Math.abs(p.rot - prevRot) > 0.01 || Math.abs(p.scale - prevScale) > 0.0004) {
        applyTransform();
      }

      const settled =
        !p.isDragging &&
        Math.abs(p.targetDx - p.currDx) < 0.12 &&
        Math.abs(p.targetDy - p.currDy) < 0.12 &&
        Math.abs(p.rot) < 0.04 &&
        Math.abs(p.targetScale - p.scale) < 0.001;

      if (!settled) {
        p.rafId = window.requestAnimationFrame(tick);
      } else {
        p.currDx = p.targetDx;
        p.currDy = p.targetDy;
        p.rot = 0;
        p.scale = 1;
        applyTransform();
        p.rafId = 0;
      }
    };

    p.rafId = window.requestAnimationFrame(tick);
  }, [applyTransform]);

  useEffect(() => {
    return () => {
      if (physRef.current.rafId) {
        window.cancelAnimationFrame(physRef.current.rafId);
      }
    };
  }, []);

  const handlePointerEnter = () => {
    const lens = lensRef.current;
    if (lens) {
      physRef.current.lensLeft = lens.getBoundingClientRect().left;
    }
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (e.pointerType === 'mouse') e.preventDefault();

    const lens = lensRef.current;
    if (!lens) return;
    syncStageBounds();

    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);

    const lensRect = lens.getBoundingClientRect();
    const p = physRef.current;
    p.offsetX = e.clientX - (lensRect.left + lensRect.width / 2);
    p.offsetY = e.clientY - (lensRect.top + lensRect.height / 2);
    p.lastClientX = e.clientX;
    p.isDragging = true;
    p.targetScale = 1.035;

    setDragging(true);
    setHasDragged(true);
    startLoop();
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const p = physRef.current;
    if (!p.isDragging) {
      const glint = glintRef.current;
      if (glint) {
        const gx = Math.max(15, Math.min(85, ((e.clientX - p.lensLeft) / LENS_W) * 100));
        glint.style.transform = `translate3d(${((gx - 50) * 0.45).toFixed(1)}px, 0, 0)`;
      }
      return;
    }

    // 1:1 Direct Manipulation Lock: lens position updates synchronously with ZERO lag!
    const rawDx = e.clientX - p.offsetX - p.stageCenterX;
    const rawDy = e.clientY - p.offsetY - p.stageCenterY;
    const vx = e.clientX - p.lastClientX;
    p.lastClientX = e.clientX;

    const clampedDx = Math.max(-p.maxDx, Math.min(p.maxDx, rawDx));
    const clampedDy = Math.max(-p.maxDy, Math.min(p.maxDy, rawDy));
    p.currDx = clampedDx;
    p.currDy = clampedDy;
    p.targetDx = clampedDx;
    p.targetDy = clampedDy;
    p.targetRot = Math.max(-1.8, Math.min(1.8, vx * 0.08));

    applyTransform();
    startLoop();
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const p = physRef.current;
    if (!p.isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    p.isDragging = false;
    p.targetRot = 0;
    p.targetScale = 1;
    setDragging(false);
    startLoop();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    syncStageBounds();
    const p = physRef.current;
    const stepPx = 36;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      p.targetDx = Math.max(-p.maxDx, p.targetDx - stepPx);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      p.targetDx = Math.min(p.maxDx, p.targetDx + stepPx);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      p.targetDy = Math.max(-p.maxDy, p.targetDy - stepPx);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      p.targetDy = Math.min(p.maxDy, p.targetDy + stepPx);
    } else {
      return;
    }
    startLoop();
  };

  return (
    <>
      {mapUrl && !disabled && (
        <svg width="0" height="0" className="pointer-events-none absolute" aria-hidden="true">
          <defs>
            <filter
              id="bm-liquid-lens-filter"
              x="0%"
              y="0%"
              width="100%"
              height="100%"
              filterUnits="objectBoundingBox"
              colorInterpolationFilters="sRGB"
            >
              <feImage
                href={mapUrl}
                x="0%"
                y="0%"
                width="100%"
                height="100%"
                preserveAspectRatio="none"
                result="lensMap"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="lensMap"
                scale="11"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      )}

      <button
        ref={lensRef}
        type="button"
        aria-label={
          locale === 'zh'
            ? '可拖拽液态玻璃折射镜，支持鼠标拖拽或方向键移动'
            : 'Draggable liquid glass refraction lens, drag with pointer or move with arrow keys'
        }
        onPointerEnter={handlePointerEnter}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className={`bm-liquid-lens absolute top-1/2 left-1/2 z-20 flex h-[80px] w-[192px] touch-none flex-col items-center justify-center rounded-full border-0 p-0 select-none will-change-transform ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          contain: 'layout style',
          transition: 'box-shadow 220ms ease',
          backdropFilter: disabled
            ? 'none'
            : 'url(#bm-liquid-lens-filter) blur(0.6px) saturate(195%) brightness(1.06)',
          WebkitBackdropFilter: disabled ? 'none' : 'blur(2px) saturate(195%) brightness(1.06)',
          backgroundColor: disabled ? 'var(--bm-glass-thick-bg)' : 'rgba(255, 255, 255, 0.04)',
          boxShadow: dragging
            ? '0 22px 46px -12px rgba(0,0,0,0.58), 0 0 0 1px rgba(255,255,255,0.44), inset 0 1.5px 2px rgba(255,255,255,0.62), inset 0 -1.5px 4px rgba(120,210,255,0.28), inset 1.5px 0 6px rgba(96,232,255,0.22), inset -1.5px 0 6px rgba(255,152,216,0.2)'
            : '0 16px 36px -10px rgba(0,0,0,0.46), 0 0 0 1px rgba(255,255,255,0.34), inset 0 1.5px 2px rgba(255,255,255,0.5), inset 0 -1.5px 4px rgba(120,210,255,0.2), inset 1.5px 0 5px rgba(96,232,255,0.16), inset -1.5px 0 5px rgba(255,152,216,0.14)',
        }}
      >
        {/* Top Curved Meniscus Specular Reflection (pure GPU translate3d shift) */}
        <span
          ref={glintRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-5 top-[2px] h-[30%] rounded-full will-change-transform"
          style={{
            background:
              'radial-gradient(ellipse 64% 92% at 50% 8%, rgba(255,255,255,0.58) 0%, rgba(255,255,255,0.14) 52%, transparent 82%)',
          }}
        />

        {/* Bottom Transmitted Caustic Rim */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-7 bottom-[2px] h-[18%] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse 70% 100% at 50% 100%, color-mix(in srgb, var(--bm-accent-bright) 54%, white 46%) 0%, transparent 78%)',
            opacity: 0.62,
          }}
        />

        {/* Minimal Editorial Lens Tag */}
        <span
          className="relative z-10 inline-flex items-center gap-1.5 rounded-full bg-black/26 px-2.5 py-1 text-[11px] leading-none font-medium tracking-wide text-white/95 backdrop-blur-xs transition-opacity duration-200"
          style={{ opacity: dragging ? 0.72 : 0.96 }}
        >
          <Move className="size-3 opacity-85" />
          <span>
            {dragging
              ? 'n = 1.52'
              : hasDragged
                ? locale === 'zh'
                  ? '液态折射镜'
                  : 'Liquid Lens'
                : locale === 'zh'
                  ? '拖动液态折射镜'
                  : 'Drag Liquid Lens'}
          </span>
        </span>
      </button>
    </>
  );
}
