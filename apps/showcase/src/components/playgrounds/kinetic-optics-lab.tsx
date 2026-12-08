import { Activity, Compass, Cpu, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { KineticSlider } from '@/components/ui/kinetic-slider';
import { MagneticDock, type MagneticDockItem } from '@/components/ui/magnetic-dock';
import { MicroSwitchChip } from '@/components/ui/micro-switch-chip';
import {
  OpticalTelemetryCard,
  type OpticalTelemetryCraftMode,
} from '@/components/ui/optical-telemetry-card';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { useI18n } from '@/lib/i18n';

/** Keep KineticSlider drag at 0 React reconciliations/frame (omitting onScrub falls back to per-frame onChange). */
const noopScrub = () => {};

export function KineticOpticsLab() {
  const { t } = useI18n();
  const [gain, setGain] = useState(72);
  const [craftMode, setCraftMode] = useState<OpticalTelemetryCraftMode>('liquid');
  const [wakeEnabled, setWakeEnabled] = useState(true);
  const [dockIndex, setDockIndex] = useState(0);

  const dockItems = useMemo<readonly MagneticDockItem[]>(
    () => [
      {
        id: 'optics',
        icon: Sparkles,
        label: t('methodology.kinetics.dockItem.optics'),
        gradFrom: '#68b0ff',
        gradVia: '#006bfc',
        gradTo: '#0047c7',
        glow: 'rgba(0, 107, 252, 0.45)',
      },
      {
        id: 'concentric',
        icon: Compass,
        label: t('methodology.kinetics.dockItem.concentric'),
        gradFrom: '#9aa0ff',
        gradVia: '#5b63f6',
        gradTo: '#373ec7',
        glow: 'rgba(91, 99, 246, 0.45)',
      },
      {
        id: 'telemetry',
        icon: Activity,
        label: t('methodology.kinetics.dockItem.telemetry'),
        gradFrom: '#4fd6f2',
        gradVia: '#0891b2',
        gradTo: '#046885',
        glow: 'rgba(8, 145, 178, 0.45)',
      },
      {
        id: 'kinetics',
        icon: Cpu,
        label: t('methodology.kinetics.dockItem.kinetics'),
        gradFrom: '#c4a5ff',
        gradVia: '#8b5cf6',
        gradTo: '#6232d6',
        glow: 'rgba(139, 92, 246, 0.45)',
      },
      {
        id: 'csp',
        icon: ShieldCheck,
        label: t('methodology.kinetics.dockItem.csp'),
        gradFrom: '#ff9a52',
        gradVia: '#e05a14',
        gradTo: '#b03d00',
        glow: 'rgba(224, 90, 20, 0.45)',
      },
    ],
    [t],
  );

  const activeDockLabel = dockItems[dockIndex]?.label ?? dockItems[0].label;

  return (
    <div className="ol-bezel-card ol-gallery-card flex flex-col overflow-hidden rounded-[24px]">
      {/* Row 1: Capsule KineticSlider + SegmentedControl + MicroSwitchChip */}
      <div className="ol-hairline-bottom grid grid-cols-1 gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1.25fr)_auto] lg:items-end">
        <KineticSlider
          variant="capsule"
          icon={<Layers className="size-4" aria-hidden="true" />}
          label={t('methodology.kinetics.sliderLabel')}
          value={gain}
          min={0}
          max={100}
          step={1}
          effectsEnabled={wakeEnabled}
          formatValue={(v) => `${v}%`}
          onScrub={noopScrub}
          onChange={setGain}
        />

        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl
            ariaLabel={t('methodology.kinetics.tabsLabel')}
            value={craftMode}
            onValueChange={setCraftMode}
            size="sm"
            shape="pill"
            options={[
              { value: 'liquid', label: t('methodology.kinetics.tabLiquid') },
              { value: 'spatial', label: t('methodology.kinetics.tabSpatial') },
              { value: 'velocity', label: t('methodology.kinetics.tabVelocity') },
            ]}
          />
          <MicroSwitchChip
            checked={wakeEnabled}
            onChange={setWakeEnabled}
            label={t('methodology.kinetics.wakeToggle')}
          />
        </div>
      </div>

      {/* Row 2: CTM-Locked OpticalTelemetryCard + Envelope-Separated MagneticDock */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="p-5 sm:p-6">
          <OpticalTelemetryCard
            title={t('methodology.kinetics.telemetryTitle')}
            subtitle={t('methodology.kinetics.telemetrySub')}
            craftMode={craftMode}
            statusOk={t('status.up')}
            statusSync={t('methodology.kinetics.statusSync')}
            statusSpec={t('methodology.kinetics.statusSpec')}
          />
        </div>

        <div className="ol-bezel-well flex flex-col items-center justify-between gap-5 rounded-none p-5 sm:p-6">
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-fg">
              {t('methodology.kinetics.dockLabel').replace('{name}', activeDockLabel)}
            </span>
            <Badge tone="neutral" mono>
              CLS ≤ 0.005
            </Badge>
          </div>

          <div className="flex w-full items-center justify-center py-4">
            <MagneticDock
              items={dockItems}
              activeIndex={dockIndex}
              onSelect={setDockIndex}
              ariaLabel={t('methodology.kinetics.dockAria')}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
