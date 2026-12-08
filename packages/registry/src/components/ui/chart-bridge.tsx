import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { readCssTokens, useThemeVersion } from '@/lib/theme-bridge';
import { cn } from '@/lib/utils';

export interface ChartSeries {
  id: string;
  label: string;
  values: readonly number[];
}

export interface ResolvedChartPalette {
  series: readonly string[];
  fg: string;
  fgMuted: string;
  border: string;
  surfaceOverlay: string;
  bg: string;
  fontSans: string;
  fontMono: string;
}

const CHART_TOKEN_NAMES = [
  '--ol-color-series-1',
  '--ol-color-series-2',
  '--ol-color-series-3',
  '--ol-color-series-4',
  '--ol-color-series-5',
  '--ol-color-series-6',
  '--ol-color-series-7',
  '--ol-color-series-8',
  '--ol-color-fg',
  '--ol-color-fg-muted',
  '--ol-color-border',
  '--ol-color-surface-overlay',
  '--ol-color-bg',
  '--ol-font-family-sans',
  '--ol-font-family-mono',
] as const;

export function useResolvedChartPalette(element?: Element | null): ResolvedChartPalette {
  const themeVersion = useThemeVersion();

  return useMemo(() => {
    void themeVersion;
    const map = readCssTokens(CHART_TOKEN_NAMES, element);
    return {
      series: [
        map['--ol-color-series-1'] || '#0067e8',
        map['--ol-color-series-2'] || '#eb6200',
        map['--ol-color-series-3'] || '#0f9cd0',
        map['--ol-color-series-4'] || '#e04a99',
        map['--ol-color-series-5'] || '#4ea200',
        map['--ol-color-series-6'] || '#c06ada',
        map['--ol-color-series-7'] || '#b88a00',
        map['--ol-color-series-8'] || '#cc3430',
      ],
      fg: map['--ol-color-fg'] || '#0c1222',
      fgMuted: map['--ol-color-fg-muted'] || '#3f4b61',
      border: map['--ol-color-border'] || '#ced8e8',
      surfaceOverlay: map['--ol-color-surface-overlay'] || '#ffffff',
      bg: map['--ol-color-bg'] || '#f4f6fa',
      fontSans: map['--ol-font-family-sans'] || 'system-ui, sans-serif',
      fontMono: map['--ol-font-family-mono'] || 'ui-monospace, monospace',
    };
  }, [themeVersion, element]);
}

const SERIES_DOT_CLASSES = [
  'bg-series-1',
  'bg-series-2',
  'bg-series-3',
  'bg-series-4',
  'bg-series-5',
  'bg-series-6',
  'bg-series-7',
  'bg-series-8',
] as const;

function traceSmoothSegment(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<{ x: number; y: number }>,
): void {
  const first = pts[0];
  if (!first) return;
  ctx.moveTo(first.x, first.y);
  if (pts.length === 2) {
    const second = pts[1];
    if (second) ctx.lineTo(second.x, second.y);
    return;
  }
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    if (!p0 || !p1 || !p2 || !p3) continue;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
  }
}

export interface XAxisTick {
  index: number;
  x: number;
  align: CanvasTextAlign;
  text: string;
}

export function selectXAxisTicks(
  maxPoints: number,
  plotW: number,
  padLeft: number,
  labels: readonly string[],
  measureWidth: (text: string) => number,
): XAxisTick[] {
  if (maxPoints <= 1 || plotW <= 0) return [];

  const getLabel = (idx: number) => labels[idx] ?? String(idx + 1);
  const getWidth = (text: string) => Math.max(24, measureWidth(text));

  let maxLabelW = 24;
  for (let i = 0; i < maxPoints; i += 1) {
    maxLabelW = Math.max(maxLabelW, getWidth(getLabel(i)));
  }

  const minGap = 10;
  const minPitch = Math.max(52, maxLabelW + 16);
  const maxTicks = Math.max(2, Math.floor(plotW / minPitch));
  const step = Math.max(1, Math.ceil((maxPoints - 1) / Math.max(1, maxTicks - 1)));

  const firstText = getLabel(0);
  const firstW = getWidth(firstText);
  const lastIdx = maxPoints - 1;
  const lastText = getLabel(lastIdx);
  const lastW = getWidth(lastText);
  const lastX = padLeft + plotW;
  const lastLeft = lastX - lastW;

  const ticks: XAxisTick[] = [{ index: 0, x: padLeft, align: 'left', text: firstText }];
  let prevRight = padLeft + firstW;

  for (let i = step; i < lastIdx; i += step) {
    const x = padLeft + (i / lastIdx) * plotW;
    const text = getLabel(i);
    const w = getWidth(text);
    const left = x - w / 2;
    const right = x + w / 2;
    if (left >= prevRight + minGap && right + minGap <= lastLeft) {
      ticks.push({ index: i, x, align: 'center', text });
      prevRight = right;
    }
  }

  if (lastLeft >= prevRight + minGap) {
    ticks.push({ index: lastIdx, x: lastX, align: 'right', text: lastText });
  }

  return ticks;
}

export interface ChartBridgeProps {
  series: readonly ChartSeries[];
  labels?: readonly string[];
  unit?: string;
  ariaLabel?: string;
  className?: string;
}

export function ChartBridge({
  series,
  labels = [],
  unit = '',
  ariaLabel = 'Telemetry chart',
  className,
}: ChartBridgeProps) {
  const [rootEl, setRootEl] = useState<HTMLDivElement | null>(null);
  const setRootRef = useCallback((node: HTMLDivElement | null) => {
    setRootEl(node);
  }, []);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const palette = useResolvedChartPalette(rootEl);
  const [size, setSize] = useState({ width: 640, height: 236 });
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = (w: number, h: number) => {
      if (w > 0 && h > 0) {
        setSize({ width: Math.round(w), height: Math.round(h) });
      }
    };
    const rect = el.getBoundingClientRect();
    update(rect.width, rect.height);
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        update(entry.contentRect.width, entry.contentRect.height);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const maxPoints = useMemo(() => Math.max(0, ...series.map((s) => s.values.length)), [series]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const width = Math.max(120, size.width);
    const height = Math.max(120, size.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const padLeft = 44;
    const padRight = 14;
    const padTop = 14;
    const padBottom = 26;
    const plotW = Math.max(10, width - padLeft - padRight);
    const plotH = Math.max(10, height - padTop - padBottom);

    const finiteVals = series.flatMap((s) => s.values).filter((v) => Number.isFinite(v));
    const rawMin = finiteVals.length > 0 ? Math.min(...finiteVals) : 0;
    const rawMax = finiteVals.length > 0 ? Math.max(...finiteVals) : 100;
    const minVal = Math.min(0, rawMin);
    const maxVal = rawMax === minVal ? minVal + 10 : rawMax + Math.max(1, (rawMax - minVal) * 0.12);
    const valSpan = maxVal - minVal || 1;

    ctx.font = `10.5px ${palette.fontMono}`;
    ctx.textBaseline = 'middle';

    // Horizontal dashed hairlines & tabular Y ticks
    const gridSteps = 4;
    for (let i = 0; i <= gridSteps; i += 1) {
      const ratio = i / gridSteps;
      const y = Math.round(padTop + plotH * (1 - ratio)) + 0.5;
      const tickVal = Math.round(minVal + valSpan * ratio);
      ctx.save();
      ctx.strokeStyle = palette.border;
      ctx.globalAlpha = i === 0 ? 0.9 : 0.6;
      ctx.lineWidth = 1;
      if (i > 0) ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + plotW, y);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = palette.fgMuted;
      ctx.textAlign = 'right';
      ctx.fillText(`${tickVal}${unit}`, padLeft - 8, y);
    }

    // X labels (dynamically thinned to plotW + measured label bounds so timestamps never overlap)
    if (maxPoints > 1) {
      const ticks = selectXAxisTicks(
        maxPoints,
        plotW,
        padLeft,
        labels,
        (text) => ctx.measureText(text).width,
      );
      ctx.fillStyle = palette.fgMuted;
      for (const tick of ticks) {
        ctx.textAlign = tick.align;
        ctx.fillText(tick.text, tick.x, height - 10);
      }
    }

    // Hover vertical guide behind curves
    if (hoverIdx !== null && maxPoints > 1) {
      const x = padLeft + (hoverIdx / (maxPoints - 1)) * plotW;
      ctx.save();
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, padTop + plotH);
      ctx.stroke();
      ctx.restore();
    }

    // Smooth series curves with vertical gradient area fill for primary series
    series.forEach((s, seriesIdx) => {
      if (s.values.length === 0) return;
      const color = palette.series[seriesIdx % palette.series.length] ?? '#0067e8';
      const coords = s.values.map((v, i) => {
        if (!Number.isFinite(v)) return null;
        const x =
          s.values.length === 1
            ? padLeft + plotW / 2
            : padLeft + (i / (s.values.length - 1)) * plotW;
        const y = padTop + plotH * (1 - (v - minVal) / valSpan);
        return { x, y, v };
      });

      const segments: Array<Array<{ x: number; y: number }>> = [];
      let currentSeg: Array<{ x: number; y: number }> = [];
      for (const pt of coords) {
        if (pt) {
          currentSeg.push(pt);
        } else if (currentSeg.length > 0) {
          segments.push(currentSeg);
          currentSeg = [];
        }
      }
      if (currentSeg.length > 0) segments.push(currentSeg);

      if (seriesIdx === 0) {
        for (const seg of segments) {
          const firstPt = seg[0];
          const lastPt = seg[seg.length - 1];
          if (seg.length > 1 && firstPt && lastPt) {
            ctx.save();
            const grad = ctx.createLinearGradient(0, padTop, 0, padTop + plotH);
            grad.addColorStop(0, color);
            grad.addColorStop(1, palette.bg);
            ctx.globalAlpha = 0.16;
            ctx.fillStyle = grad;
            ctx.beginPath();
            traceSmoothSegment(ctx, seg);
            ctx.lineTo(lastPt.x, padTop + plotH);
            ctx.lineTo(firstPt.x, padTop + plotH);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
      }

      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = seriesIdx === 0 ? 2 : 1.65;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const seg of segments) {
        if (seg.length > 1) {
          traceSmoothSegment(ctx, seg);
        }
      }
      ctx.stroke();
      ctx.restore();

      // Isolated finite point markers
      coords.forEach((pt, idx) => {
        if (!pt) return;
        const hasPrev = idx > 0 && coords[idx - 1] !== null;
        const hasNext = idx < coords.length - 1 && coords[idx + 1] !== null;
        if (!hasPrev && !hasNext) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      const hoveredPt = hoverIdx !== null ? coords[hoverIdx] : undefined;
      if (hoveredPt) {
        ctx.save();
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.2;
        ctx.beginPath();
        ctx.arc(hoveredPt.x, hoveredPt.y, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = palette.surfaceOverlay;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hoveredPt.x, hoveredPt.y, 3.75, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    });
  }, [series, labels, unit, size, palette, hoverIdx, maxPoints]);

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || maxPoints <= 1) return;
    const rect = canvas.getBoundingClientRect();
    const padLeft = 44;
    const padRight = 14;
    const plotW = Math.max(10, rect.width - padLeft - padRight);
    const relX = Math.max(0, Math.min(plotW, event.clientX - rect.left - padLeft));
    const idx = Math.round((relX / plotW) * (maxPoints - 1));
    setHoverIdx(idx);
  };

  return (
    <div ref={setRootRef} className={cn('flex flex-col gap-3', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-fg-muted">
        <div className="flex flex-wrap items-center gap-4">
          {series.map((s, idx) => (
            <span key={s.id} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={cn(
                  'size-2 rounded-full',
                  SERIES_DOT_CLASSES[idx % SERIES_DOT_CLASSES.length],
                )}
              />
              <span className="font-medium text-fg-muted">{s.label}</span>
              {hoverIdx !== null && s.values[hoverIdx] !== undefined && (
                <span className="font-mono font-semibold tabular-nums text-fg">
                  {Number.isFinite(s.values[hoverIdx]) ? `${s.values[hoverIdx]}${unit}` : '—'}
                </span>
              )}
            </span>
          ))}
        </div>
        {hoverIdx !== null && labels[hoverIdx] && (
          <span className="rounded-sm bg-fill px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-fg-muted">
            {labels[hoverIdx]}
          </span>
        )}
      </div>
      <div ref={wrapperRef} className="relative h-60 w-full">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={ariaLabel}
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setHoverIdx(null)}
          className="block size-full cursor-crosshair"
        />
      </div>
    </div>
  );
}
