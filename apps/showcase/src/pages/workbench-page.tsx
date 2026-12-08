import { Archive, RotateCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartBridge, type ChartSeries } from '@/components/ui/chart-bridge';
import { type BulkAction, type Column, DataTable } from '@/components/ui/data-table';
import { DescriptionItem, DescriptionList } from '@/components/ui/description-list';
import { useConfirm } from '@/components/ui/dialog';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { HeartbeatBar } from '@/components/ui/heartbeat-bar';
import { MicroSwitchChip } from '@/components/ui/micro-switch-chip';
import { OpticalTelemetryCard } from '@/components/ui/optical-telemetry-card';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { StatCard, StatGrid } from '@/components/ui/stat-card';
import { type StatusKind, StatusPill } from '@/components/ui/status-pill';
import { toast } from '@/components/ui/toast';
import {
  MONITOR_SERVICES,
  type MonitorService,
  TELEMETRY_BY_RANGE,
  type TelemetryRange,
} from '@/data/showcase-data';
import { useI18n } from '@/lib/i18n';
import { playTactileClick } from '@/lib/sound';

export function WorkbenchPage() {
  const { locale, t, formatNumber } = useI18n();
  const [range, setRange] = useState<TelemetryRange>('1h');
  const [statusFilter, setStatusFilter] = useState<'all' | StatusKind>('all');
  const [bulkEnabled, setBulkEnabled] = useState(false);
  const [activeMonitor, setActiveMonitor] = useState<MonitorService | null>(null);
  const { confirm, confirmDialog } = useConfirm();

  const telemetry = TELEMETRY_BY_RANGE[range];

  const beatStatusLabels = useMemo(
    () => ({
      up: t('status.up'),
      down: t('status.down'),
      pending: t('status.pending'),
      maintenance: t('status.maintenance'),
      unknown: t('status.unknown'),
    }),
    [t],
  );

  const chartSeries = useMemo<ChartSeries[]>(
    () => [
      { id: 'gateway', label: t('workbench.chart.series.gateway'), values: telemetry.gateway },
      { id: 'probe', label: t('workbench.chart.series.probe'), values: telemetry.probe },
      { id: 'signer', label: t('workbench.chart.series.signer'), values: telemetry.signer },
    ],
    [telemetry, t],
  );

  const filteredMonitors = useMemo(() => {
    if (statusFilter === 'all') return MONITOR_SERVICES;
    return MONITOR_SERVICES.filter((m) => m.status === statusFilter);
  }, [statusFilter]);

  const columns = useMemo<Column<MonitorService>[]>(
    () => [
      {
        key: 'service',
        header: t('workbench.table.col.service'),
        primary: true,
        sortable: true,
        value: (row) => row.name,
        render: (row) => (
          <button
            type="button"
            onClick={() => {
              playTactileClick('tick');
              setActiveMonitor(row);
            }}
            className="text-left font-mono text-xs font-medium text-fg transition-colors hover:text-accent-text cursor-pointer sm:text-[13px]"
          >
            {row.name}
          </button>
        ),
      },
      {
        key: 'status',
        header: t('workbench.table.col.status'),
        sortable: true,
        value: (row) => row.status,
        render: (row) => <StatusPill status={row.status} label={t(`status.${row.status}`)} />,
      },
      {
        key: 'region',
        header: t('workbench.table.col.region'),
        phone: 'hide',
        sortable: true,
        value: (row) => row.region,
        render: (row) => <span className="font-mono text-xs text-fg-muted">{row.region}</span>,
      },
      {
        key: 'uptime',
        header: t('workbench.table.col.uptime'),
        align: 'right',
        sortable: true,
        value: (row) => row.uptime,
        render: (row) => (
          <span className="ol-tabular font-mono text-xs text-fg">
            {formatNumber(row.uptime, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
          </span>
        ),
      },
      {
        key: 'latency',
        header: t('workbench.table.col.latency'),
        align: 'right',
        sortable: true,
        value: (row) => row.latencyMs,
        render: (row) => (
          <span className="ol-tabular font-mono text-xs text-fg">
            {formatNumber(row.latencyMs)} ms
          </span>
        ),
      },
      {
        key: 'lastCheck',
        header: t('workbench.table.col.lastCheck'),
        phone: 'hide',
        align: 'right',
        sortable: true,
        value: (row) => row.lastCheckSec,
        render: (row) => (
          <span className="ol-tabular font-mono text-xs text-fg-subtle">
            {formatNumber(row.lastCheckSec)}s
          </span>
        ),
      },
    ],
    [t, formatNumber],
  );

  const bulkActions = useMemo<BulkAction<MonitorService>[]>(() => {
    if (!bulkEnabled) return [];
    return [
      {
        id: 'bulk-restart',
        label: t('workbench.table.bulkRestart'),
        variant: 'secondary',
        onAction: () => {
          playTactileClick('snap');
          toast(t('workbench.table.bulkRestartDone'), { tone: 'success' });
        },
      },
    ];
  }, [bulkEnabled, t]);

  const handleRestartMonitor = () => {
    playTactileClick('tick');
    void confirm({
      title: t('workbench.confirm.restartTitle'),
      description: t('workbench.confirm.restartDesc'),
      confirmLabel: t('workbench.confirm.confirm'),
      cancelLabel: t('workbench.confirm.cancel'),
      closeLabel: t('dialog.close'),
      danger: false,
      onConfirm: async () => {
        playTactileClick('snap');
        toast(t('workbench.toast.restarted'), { tone: 'success' });
      },
    });
  };

  const handleArchiveMonitor = () => {
    playTactileClick('tick');
    void confirm({
      title: t('workbench.confirm.archiveTitle'),
      description: t('workbench.confirm.archiveDesc'),
      confirmLabel: t('workbench.confirm.confirm'),
      cancelLabel: t('workbench.confirm.cancel'),
      closeLabel: t('dialog.close'),
      danger: true,
      onConfirm: async () => {
        playTactileClick('snap');
        toast(t('workbench.toast.archived'), { tone: 'warning' });
      },
    });
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Crisp Editorial Pure-Carbon Header */}
      <section className="flex flex-col gap-2.5 pt-1">
        <span className="ol-eyebrow-pill w-fit">
          <span aria-hidden="true" className="ol-live-dot size-2 rounded-full bg-success-solid" />
          <span>{t('workbench.eyebrow')}</span>
        </span>
        <h1 className="text-[28px] font-medium leading-[1.12] tracking-[-0.025em] text-fg sm:text-[40px]">
          {t('workbench.h1')}
        </h1>
        <p className="m-0 max-w-2xl text-sm leading-relaxed text-fg-muted">{t('workbench.lead')}</p>
      </section>

      {/* Opaque L2 KPI Strip (Zero glass blur on content layer) */}
      <StatGrid columns={4}>
        <StatCard
          label={t('workbench.kpi.servicesUp')}
          value={formatNumber(18)}
          unit="/ 20"
          tone="success"
          delta={{ label: '+1', good: true }}
          sparkline={[15, 16, 17, 17, 18, 18]}
          sparklineLabel={t('stat.sparkline')}
          hint={t('workbench.kpi.servicesUpHint')}
        />
        <StatCard
          label={t('workbench.kpi.incidents')}
          value={formatNumber(2)}
          tone="warning"
          delta={{ label: '−1', good: true }}
          sparkline={[4, 4, 3, 3, 2, 2]}
          sparklineLabel={t('stat.sparkline')}
          hint={t('workbench.kpi.incidentsHint')}
        />
        <StatCard
          label={t('workbench.kpi.p95')}
          value={formatNumber(41.8, { maximumFractionDigits: 1 })}
          unit="ms"
          tone="accent"
          delta={{ label: '−4.2%', good: true }}
          sparkline={[49, 46, 44, 45, 43, 41.8]}
          sparklineLabel={t('stat.sparkline')}
          hint={t('workbench.kpi.p95Hint')}
        />
        <StatCard
          label={t('workbench.kpi.certs')}
          value={formatNumber(148)}
          tone="neutral"
          delta={{ label: '+12%', good: true }}
          sparkline={[92, 108, 115, 129, 140, 148]}
          sparklineLabel={t('stat.sparkline')}
          hint={t('workbench.kpi.certsHint')}
        />
      </StatGrid>

      {/* Asymmetric Opaque L2 Telemetry & Heartbeat Panel */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <Card className="ol-bezel-card min-w-0 rounded-[24px]">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="font-medium">{t('workbench.chart.title')}</CardTitle>
              <SegmentedControl
                ariaLabel={t('workbench.chart.rangeLabel')}
                value={range}
                onValueChange={(next) => {
                  playTactileClick('tick');
                  setRange(next);
                }}
                size="xs"
                shape="pill"
                options={[
                  { value: '15m', label: t('workbench.chart.range.15m') },
                  { value: '1h', label: t('workbench.chart.range.1h') },
                  { value: '24h', label: t('workbench.chart.range.24h') },
                ]}
              />
            </div>
            <CardDescription>{t('workbench.chart.subtitle')}</CardDescription>
          </CardHeader>
          <CardContent className="min-w-0">
            <ChartBridge
              series={chartSeries}
              labels={telemetry.labels}
              unit="ms"
              ariaLabel={t('workbench.chart.aria')}
            />
          </CardContent>
        </Card>

        <Card className="ol-bezel-card min-w-0 rounded-[24px]">
          <CardHeader>
            <CardTitle className="font-medium">{t('workbench.hb.title')}</CardTitle>
            <CardDescription>{t('workbench.hb.subtitle')}</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            {MONITOR_SERVICES.slice(0, 4).map((svc, idx) => (
              <div
                key={svc.id}
                className={
                  idx === 0
                    ? 'flex flex-col gap-2 py-3.5 pt-1'
                    : 'ol-hairline-top flex flex-col gap-2 py-3.5 last:pb-0'
                }
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-medium text-fg">{svc.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="ol-tabular font-mono text-[11px] text-fg-muted">
                      {formatNumber(svc.uptime, { minimumFractionDigits: 2 })}%
                    </span>
                    <StatusPill status={svc.status} label={t(`status.${svc.status}`)} />
                  </div>
                </div>
                <HeartbeatBar
                  beats={svc.beats}
                  label={`${svc.name} ${t('workbench.hb.uptimeLabel')} ${svc.uptime}%`}
                  statusLabels={beatStatusLabels}
                />
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      {/* CTM-Locked 120Hz Optical Telemetry Scrubber */}
      <section>
        <OpticalTelemetryCard
          title={t('workbench.telemetry.title')}
          subtitle={t('workbench.telemetry.subtitle')}
          craftMode={range === '15m' ? 'velocity' : range === '24h' ? 'spatial' : 'liquid'}
          statusOk={t('status.up')}
          statusSync={t('workbench.telemetry.statusSync')}
          statusSpec={t('workbench.telemetry.statusSpec')}
        />
      </section>

      {/* Opaque L2 Monitored Services DataTable (Height-Locked Container -> 0px Footer Jump) */}
      <Card className="ol-bezel-card min-w-0 rounded-[24px]">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="font-medium">{t('workbench.table.title')}</CardTitle>
            <Badge tone="neutral" mono>
              {t('workbench.table.stableBadge')}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div
            data-ol-workbench-table-stage="true"
            className="ol-scroll-stable lg:h-[552px] lg:overflow-y-auto"
          >
            <DataTable
              rows={filteredMonitors}
              columns={columns}
              rowKey={(r) => r.id}
              locale={locale}
              searchPlaceholder={t('workbench.table.search')}
              empty={t('workbench.table.empty')}
              selectAllLabel={t('workbench.table.selectAll')}
              selectRowLabel={(key) => `${t('workbench.table.selectRow')} ${key}`}
              selectedLabel={(count) => `${count} ${t('workbench.table.selected')}`}
              prevLabel={t('workbench.table.prev')}
              nextLabel={t('workbench.table.next')}
              sortLabel={t('workbench.table.sortBy')}
              sortAscLabel={t('workbench.table.sortAsc')}
              sortDescLabel={t('workbench.table.sortDesc')}
              sortDirectionLabel={t('workbench.table.sortDirection')}
              bulkActions={bulkActions}
              onRowClick={(row) => setActiveMonitor(row)}
              filters={
                <div className="max-w-full overflow-x-auto pb-0.5">
                  <SegmentedControl
                    ariaLabel={t('workbench.table.filterLabel')}
                    value={statusFilter}
                    onValueChange={(next) => {
                      playTactileClick('tick');
                      setStatusFilter(next);
                    }}
                    size="xs"
                    shape="pill"
                    options={[
                      { value: 'all', label: t('workbench.table.filter.all') },
                      { value: 'up', label: t('workbench.table.filter.up') },
                      { value: 'degraded', label: t('workbench.table.filter.degraded') },
                      { value: 'down', label: t('workbench.table.filter.down'), tone: 'danger' },
                      { value: 'maintenance', label: t('workbench.table.filter.maintenance') },
                    ]}
                  />
                </div>
              }
              actions={
                <MicroSwitchChip
                  checked={bulkEnabled}
                  onChange={(next) => {
                    playTactileClick('toggle');
                    setBulkEnabled(next);
                  }}
                  label={t('workbench.table.bulkToggle')}
                />
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Slide-Over Monitor Drawer with DescriptionList */}
      <Drawer
        open={activeMonitor !== null}
        onOpenChange={(open) => {
          if (!open) setActiveMonitor(null);
        }}
      >
        <DrawerContent size="md" closeLabel={t('workbench.drawer.close')}>
          {activeMonitor && (
            <>
              <DrawerHeader>
                <div className="flex flex-wrap items-center gap-2.5">
                  <DrawerTitle className="font-mono text-base font-medium">
                    {activeMonitor.name}
                  </DrawerTitle>
                  <StatusPill
                    status={activeMonitor.status}
                    label={t(`status.${activeMonitor.status}`)}
                  />
                </div>
                <DrawerDescription>{t('workbench.drawer.title')}</DrawerDescription>
              </DrawerHeader>
              <DrawerBody className="flex flex-col gap-6">
                <DescriptionList layout="horizontal" size="sm">
                  <DescriptionItem
                    term={t('workbench.drawer.endpoint')}
                    value={activeMonitor.endpoint}
                    mono
                    copyable
                    copyLabel={t('registry.copyCmd')}
                    copiedLabel={t('toast.copied')}
                  />
                  <DescriptionItem
                    term={t('workbench.drawer.region')}
                    value={activeMonitor.region}
                    mono
                  />
                  <DescriptionItem
                    term={t('workbench.drawer.uptime')}
                    value={`${formatNumber(activeMonitor.uptime, { minimumFractionDigits: 2 })}%`}
                    mono
                  />
                  <DescriptionItem
                    term={t('workbench.drawer.latency')}
                    value={`${formatNumber(activeMonitor.latencyMs)} ms`}
                    mono
                  />
                </DescriptionList>

                <div className="flex flex-col gap-2">
                  <div className="text-xs font-medium text-fg-muted">
                    {t('workbench.drawer.history')}
                  </div>
                  <HeartbeatBar
                    beats={activeMonitor.beats}
                    label={`${activeMonitor.name} ${t('workbench.drawer.history')}`}
                    statusLabels={beatStatusLabels}
                  />
                </div>

                <div className="flex flex-col gap-2.5">
                  <div className="text-xs font-medium text-fg-muted">
                    {t('workbench.drawer.incidents')}
                  </div>
                  <div className="flex flex-col">
                    {activeMonitor.incidents.map((inc) => (
                      <div
                        key={inc.time}
                        className="ol-hairline-top flex flex-col gap-1 py-3 text-xs"
                      >
                        <div className="font-mono text-[11px] text-fg-subtle">{inc.time}</div>
                        <div className="leading-relaxed text-fg">
                          {locale === 'zh-CN' ? inc.messageZh : inc.messageEn}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </DrawerBody>
              <DrawerFooter>
                <Button variant="secondary" shape="pill" onClick={handleRestartMonitor}>
                  <RotateCw className="size-3.5" aria-hidden="true" />
                  <span>{t('workbench.drawer.restartBtn')}</span>
                </Button>
                <Button variant="danger" shape="pill" onClick={handleArchiveMonitor}>
                  <Archive className="size-3.5" aria-hidden="true" />
                  <span>{t('workbench.drawer.archiveBtn')}</span>
                </Button>
              </DrawerFooter>
            </>
          )}
        </DrawerContent>
      </Drawer>

      {confirmDialog}
    </div>
  );
}
