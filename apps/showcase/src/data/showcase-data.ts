import type { Beat } from '@/components/ui/heartbeat-bar';
import type { StatusKind } from '@/components/ui/status-pill';
import type { TreeNode } from '@/components/ui/tree';
import type { MessageKey } from '@/lib/i18n';
import type { AccentId } from '@/lib/theme-bridge';

export interface AccentOption {
  id: AccentId;
  labelKey: MessageKey;
  shortLabelKey: MessageKey;
  descKey: MessageKey;
  swatchClass: string;
  hex: string;
  brightHex: string;
  deepHex: string;
  auroraHexes: readonly [string, string, string];
  oklch: string;
  jewelOklch: string;
  solidContrast: string;
  minTextLight: string;
  minTextDark: string;
}

export const ACCENT_OPTIONS: readonly AccentOption[] = [
  {
    id: 'cobalt',
    labelKey: 'accent.cobalt',
    shortLabelKey: 'accent.short.cobalt',
    descKey: 'accent.desc.cobalt',
    swatchClass: 'ol-swatch-cobalt',
    hex: '#006bfc',
    brightHex: '#7db4ff',
    deepHex: '#0050c7',
    auroraHexes: ['#006bfc', '#06b6d4', '#6366f1'],
    oklch: '0.562 0.219 258.5°',
    jewelOklch: '0.580 0.220 259.0°',
    solidContrast: '4.66:1',
    minTextLight: '5.18:1',
    minTextDark: '7.43:1',
  },
  {
    id: 'iris',
    labelKey: 'accent.iris',
    shortLabelKey: 'accent.short.iris',
    descKey: 'accent.desc.iris',
    swatchClass: 'ol-swatch-iris',
    hex: '#4656de',
    brightHex: '#9aa0ff',
    deepHex: '#373ec7',
    auroraHexes: ['#585cf5', '#38bdf8', '#a855f7'],
    oklch: '0.525 0.206 272.0°',
    jewelOklch: '0.560 0.210 274.0°',
    solidContrast: '5.76:1',
    minTextLight: '5.22:1',
    minTextDark: '7.34:1',
  },
  {
    id: 'amethyst',
    labelKey: 'accent.amethyst',
    shortLabelKey: 'accent.short.amethyst',
    descKey: 'accent.desc.amethyst',
    swatchClass: 'ol-swatch-amethyst',
    hex: '#7143d4',
    brightHex: '#c4a5ff',
    deepHex: '#6232d6',
    auroraHexes: ['#8b5cf6', '#ec4899', '#3b82f6'],
    oklch: '0.520 0.209 292.1°',
    jewelOklch: '0.590 0.220 293.0°',
    solidContrast: '6.08:1',
    minTextLight: '5.40:1',
    minTextDark: '7.29:1',
  },
  {
    id: 'cerulean',
    labelKey: 'accent.cerulean',
    shortLabelKey: 'accent.short.cerulean',
    descKey: 'accent.desc.cerulean',
    swatchClass: 'ol-swatch-cerulean',
    hex: '#007a9f',
    brightHex: '#4fd6f2',
    deepHex: '#046885',
    auroraHexes: ['#06b6d4', '#2563eb', '#2dd4bf'],
    oklch: '0.541 0.106 228.0°',
    jewelOklch: '0.600 0.140 214.0°',
    solidContrast: '4.90:1',
    minTextLight: '5.23:1',
    minTextDark: '7.50:1',
  },
  {
    id: 'solar',
    labelKey: 'accent.solar',
    shortLabelKey: 'accent.short.solar',
    descKey: 'accent.desc.solar',
    swatchClass: 'ol-swatch-solar',
    hex: '#b84400',
    brightHex: '#ff9a52',
    deepHex: '#b03d00',
    auroraHexes: ['#f97316', '#f59e0b', '#e11d48'],
    oklch: '0.540 0.163 42.1°',
    jewelOklch: '0.610 0.190 42.0°',
    solidContrast: '5.43:1',
    minTextLight: '5.28:1',
    minTextDark: '7.31:1',
  },
  {
    id: 'crimson',
    labelKey: 'accent.crimson',
    shortLabelKey: 'accent.short.crimson',
    descKey: 'accent.desc.crimson',
    swatchClass: 'ol-swatch-crimson',
    hex: '#c31851',
    brightHex: '#ff75a4',
    deepHex: '#a80d47',
    auroraHexes: ['#f43f5e', '#a855f7', '#fb923c'],
    oklch: '0.531 0.201 9.9°',
    jewelOklch: '0.560 0.220 3.0°',
    solidContrast: '5.88:1',
    minTextLight: '5.44:1',
    minTextDark: '7.18:1',
  },
];

export interface OpticalNeutralStep {
  step: number;
  lightHex: string;
  darkHex: string;
}

/** v5 Dual-Polarity Zero-Chroma Scale: Pure Ceramic (#f6f6f6) & Pure Carbon (#121212). */
export const OPTICAL_NEUTRAL_SCALE: readonly OpticalNeutralStep[] = [
  { step: 1, lightHex: '#f6f6f6', darkHex: '#121212' },
  { step: 2, lightHex: '#efefef', darkHex: '#171717' },
  { step: 3, lightHex: '#ebebeb', darkHex: '#181818' },
  { step: 4, lightHex: '#e1e1e1', darkHex: '#1b1b1b' },
  { step: 5, lightHex: '#d6d6d6', darkHex: '#202020' },
  { step: 6, lightHex: '#d9d9d9', darkHex: '#2a2a2a' },
  { step: 7, lightHex: '#c4c4c4', darkHex: '#383838' },
  { step: 8, lightHex: '#8f8f8f', darkHex: '#616161' },
  { step: 9, lightHex: '#808080', darkHex: '#808080' },
  { step: 10, lightHex: '#6e6e6e', darkHex: '#858585' },
  { step: 11, lightHex: '#5c5c5c', darkHex: '#a3a3a3' },
  { step: 12, lightHex: '#141414', darkHex: '#fefefe' },
];

export interface MonitorService {
  id: string;
  name: string;
  endpoint: string;
  status: StatusKind;
  region: string;
  uptime: number;
  latencyMs: number;
  lastCheckSec: number;
  beats: readonly Beat[];
  incidents: readonly { time: string; messageEn: string; messageZh: string }[];
}

function buildBeats(pattern: readonly Beat['status'][]): readonly Beat[] {
  return pattern.map((status, idx) => {
    const mins = (pattern.length - idx) * 2;
    const hh = String(14 + Math.floor((60 - mins) / 60)).padStart(2, '0');
    const mm = String((60 - (mins % 60)) % 60).padStart(2, '0');
    return {
      status,
      time: `${hh}:${mm}`,
      tip:
        status === 'up'
          ? '28 ms'
          : status === 'pending'
            ? '142 ms'
            : status === 'down'
              ? '504 timeout'
              : 'window',
    };
  });
}

const UP_32: readonly Beat['status'][] = Array.from({ length: 32 }, () => 'up');

const DEGRADED_32: readonly Beat['status'][] = [
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'pending',
  'up',
  'up',
  'pending',
  'up',
  'pending',
  'pending',
  'up',
  'pending',
  'pending',
  'up',
  'pending',
];

const MAINT_32: readonly Beat['status'][] = [
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'maintenance',
  'maintenance',
  'maintenance',
  'maintenance',
  'maintenance',
  'maintenance',
  'maintenance',
  'maintenance',
  'maintenance',
  'maintenance',
];

const DOWN_32: readonly Beat['status'][] = [
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'up',
  'pending',
  'down',
  'down',
  'down',
  'down',
  'down',
  'down',
  'down',
  'down',
  'down',
  'down',
];

export const MONITOR_SERVICES: readonly MonitorService[] = [
  {
    id: 'edge-api-east',
    name: 'api.edge-cloud.dev',
    endpoint: 'https://api.edge-cloud.dev/v1/health',
    status: 'up',
    region: 'ap-east-1',
    uptime: 99.99,
    latencyMs: 24,
    lastCheckSec: 8,
    beats: buildBeats(UP_32),
    incidents: [
      {
        time: '11:20 UTC',
        messageEn: 'Automated TLS leaf rotation completed with zero dropped connections.',
        messageZh: 'TLS 叶证书自动轮换完成，零连接中断。',
      },
    ],
  },
  {
    id: 'oci-cdn-north',
    name: 'artifacts.edge-cloud.dev',
    endpoint: 'https://artifacts.edge-cloud.dev/v2/',
    status: 'up',
    region: 'ap-northeast-1',
    uptime: 99.97,
    latencyMs: 19,
    lastCheckSec: 5,
    beats: buildBeats(UP_32),
    incidents: [
      {
        time: '09:05 UTC',
        messageEn: 'Upstream OCI blob cache warmed for alpine:3.21 and node:22.',
        messageZh: '已完成 alpine:3.21 与 node:22 上游 OCI 镜像块预热。',
      },
    ],
  },
  {
    id: 'jwks-signer-west',
    name: 'auth-jwks.edge-cloud.dev',
    endpoint: 'https://auth-jwks.edge-cloud.dev/.well-known/jwks.json',
    status: 'up',
    region: 'us-west-2',
    uptime: 99.99,
    latencyMs: 31,
    lastCheckSec: 12,
    beats: buildBeats(UP_32),
    incidents: [
      {
        time: '08:40 UTC',
        messageEn: 'Issued 148 ephemeral workload certificates in past 24h window.',
        messageZh: '过去 24 小时共签发 148 份短效工作负载凭证。',
      },
    ],
  },
  {
    id: 'telemetry-ap1',
    name: 'telemetry-ap1.edge-cloud.dev',
    endpoint: 'https://telemetry-ap1.edge-cloud.dev/ping',
    status: 'degraded',
    region: 'ap-southeast-1',
    uptime: 99.64,
    latencyMs: 146,
    lastCheckSec: 4,
    beats: buildBeats(DEGRADED_32),
    incidents: [
      {
        time: '14:12 UTC',
        messageEn: 'Elevated upstream RTT on Singapore transit carrier (146 ms p95).',
        messageZh: '新加坡中转链路 RTT 升高（p95 达到 146 ms）。',
      },
    ],
  },
  {
    id: 'status-feed-eu',
    name: 'status.edge-cloud.dev',
    endpoint: 'https://status.edge-cloud.dev/api/v1/summary',
    status: 'up',
    region: 'eu-central-1',
    uptime: 99.98,
    latencyMs: 36,
    lastCheckSec: 14,
    beats: buildBeats(UP_32),
    incidents: [
      {
        time: '06:00 UTC',
        messageEn: 'Daily public status feed snapshot archived.',
        messageZh: '每日公开状态快照归档完成。',
      },
    ],
  },
  {
    id: 'registry-cdn',
    name: 'tact.openlinkos.com/r',
    endpoint: 'https://tact.openlinkos.com/r/registry.json',
    status: 'maintenance',
    region: 'eu-west-1',
    uptime: 99.85,
    latencyMs: 42,
    lastCheckSec: 18,
    beats: buildBeats(MAINT_32),
    incidents: [
      {
        time: '13:50 UTC',
        messageEn: 'Scheduled edge cache purge for 62 optical registry recipe artifacts.',
        messageZh: '正在执行 62 项组件配方边缘缓存定时刷新。',
      },
    ],
  },
  {
    id: 'mcp-gateway-us',
    name: 'mcp-gateway.edge-cloud.dev',
    endpoint: 'https://mcp-gateway.edge-cloud.dev/healthz',
    status: 'up',
    region: 'us-east-1',
    uptime: 99.95,
    latencyMs: 48,
    lastCheckSec: 9,
    beats: buildBeats(UP_32),
    incidents: [
      {
        time: '10:15 UTC',
        messageEn: 'OAuth 2.1 token introspection p99 held steady at 11 ms.',
        messageZh: 'OAuth 2.1 令牌校验 p99 稳定保持在 11 ms。',
      },
    ],
  },
  {
    id: 'ingest-eu2',
    name: 'ingest-eu2.edge-cloud.dev',
    endpoint: 'https://ingest-eu2.edge-cloud.dev/v1/beats',
    status: 'down',
    region: 'eu-north-1',
    uptime: 97.42,
    latencyMs: 504,
    lastCheckSec: 3,
    beats: buildBeats(DOWN_32),
    incidents: [
      {
        time: '14:26 UTC',
        messageEn: '504 Gateway Timeout from standby queue consumer; failover active.',
        messageZh: '备节点队列消费者返回 504 超时；已切换至主链路。',
      },
    ],
  },
];

export type TelemetryRange = '15m' | '1h' | '24h';

export const TELEMETRY_BY_RANGE: Record<
  TelemetryRange,
  {
    labels: readonly string[];
    gateway: readonly number[];
    probe: readonly number[];
    signer: readonly number[];
  }
> = {
  '15m': {
    labels: ['14:15', '14:17', '14:19', '14:21', '14:23', '14:25', '14:27', '14:29'],
    gateway: [38, 41, 39, 44, 42, 40, 43, 41],
    probe: [26, 28, 31, 29, 34, 30, 29, 27],
    signer: [12, 13, 12, 14, 15, 13, 12, 12],
  },
  '1h': {
    labels: ['13:30', '13:38', '13:46', '13:54', '14:02', '14:10', '14:18', '14:26'],
    gateway: [34, 37, 45, 52, 46, 43, 40, 41],
    probe: [24, 25, 29, 38, 33, 30, 28, 27],
    signer: [11, 12, 14, 16, 14, 13, 12, 12],
  },
  '24h': {
    labels: ['00:00', '04:00', '08:00', '10:00', '12:00', '16:00', '20:00', 'Now'],
    gateway: [29, 27, 36, 48, 54, 49, 44, 41],
    probe: [20, 19, 25, 34, 39, 35, 31, 27],
    signer: [10, 10, 12, 15, 17, 14, 13, 12],
  },
};

export interface VaultSecret {
  id: string;
  folderId: string;
  folderName: string;
  name: string;
  kind: 'api-key' | 'ssh-ca' | 'token' | 'oauth';
  host: string;
  fingerprint: string;
  rotatedAt: string;
  rotationWindow: string;
  secretValue: string;
}

export const VAULT_TREE: readonly TreeNode[] = [
  {
    id: 'prod',
    label: 'Production',
    count: 3,
    children: [
      { id: 'prod-edge', label: 'Edge Gateway', count: 2 },
      { id: 'prod-ca', label: 'Workload CA', count: 1 },
    ],
  },
  {
    id: 'telemetry-nodes',
    label: 'Telemetry Nodes',
    count: 1,
    children: [{ id: 'telemetry-ingest', label: 'Ingest Tokens', count: 1 }],
  },
];

export const VAULT_SECRETS: readonly VaultSecret[] = [
  {
    id: 'sec-edge-sync',
    folderId: 'prod-edge',
    folderName: 'Production / Edge Gateway',
    name: 'OCI Mirror Sync Token',
    kind: 'token',
    host: 'artifacts.edge-cloud.dev',
    fingerprint: 'SHA256:9f4a21c8e7b03d1f',
    rotatedAt: '2026-12-01',
    rotationWindow: '30d auto-rotate',
    secretValue: 'ol_edge_live_98d3f1a4c7e209b4a1f6d2e8',
  },
  {
    id: 'sec-oauth-mcp',
    folderId: 'prod-edge',
    folderName: 'Production / Edge Gateway',
    name: 'MCP OAuth 2.1 Client',
    kind: 'oauth',
    host: 'mcp-gateway.edge-cloud.dev',
    fingerprint: 'SHA256:4c8e12b709a41d8e',
    rotatedAt: '2026-11-28',
    rotationWindow: '14d OAuth rotate',
    secretValue: 'ol_oauth_sec_72a19c5e0f4b83d1e6c902a4',
  },
  {
    id: 'sec-ssh-ca',
    folderId: 'prod-ca',
    folderName: 'Production / Workload CA',
    name: 'Ephemeral SSH CA Root',
    kind: 'ssh-ca',
    host: 'auth-jwks.edge-cloud.dev',
    fingerprint: 'SHA256:e10c55f9a82b61c3',
    rotatedAt: '2026-12-02',
    rotationWindow: '5m leaf / 90d root',
    secretValue: 'ssh-ed25519-ca AAAAC3NzaC1lZDI1NTE5AAAAIEdgeProdCA2026',
  },
  {
    id: 'sec-telemetry-ingest',
    folderId: 'telemetry-ingest',
    folderName: 'Telemetry Nodes / Ingest Tokens',
    name: 'AP-1 Collector API Key',
    kind: 'api-key',
    host: 'telemetry-ap1.edge-cloud.dev',
    fingerprint: 'SHA256:7b21d9e04a6c11f7',
    rotatedAt: '2026-11-30',
    rotationWindow: '30d auto-rotate',
    secretValue: 'ol_tel_ingest_41f82c9d03e76a5b18c2d9f0',
  },
];

export type RegistryCategory =
  | 'all'
  | 'foundations'
  | 'forms'
  | 'navigation'
  | 'overlays'
  | 'data'
  | 'optical';

export const REGISTRY_CATEGORY_ORDER: readonly RegistryCategory[] = [
  'all',
  'foundations',
  'forms',
  'navigation',
  'overlays',
  'data',
  'optical',
] as const;

/** Complete 62-item category mapping synced with /r/registry.json. */
export const REGISTRY_CATEGORY_MAP: Record<string, Exclude<RegistryCategory, 'all'>> = {
  // Foundations (8)
  'openlinkos-style': 'foundations',
  utils: 'foundations',
  'csp-provider': 'foundations',
  'theme-bridge': 'foundations',
  badge: 'foundations',
  'status-pill': 'foundations',
  separator: 'foundations',
  kbd: 'foundations',
  // Forms (11)
  button: 'forms',
  field: 'forms',
  checkbox: 'forms',
  'radio-group': 'forms',
  switch: 'forms',
  select: 'forms',
  combobox: 'forms',
  'otp-input': 'forms',
  'number-field': 'forms',
  'micro-switch-chip': 'forms',
  slider: 'forms',
  // Navigation (6)
  tabs: 'navigation',
  'segmented-control': 'navigation',
  'nav-tabs': 'navigation',
  breadcrumb: 'navigation',
  pagination: 'navigation',
  'sliding-glass-tabs': 'navigation',
  // Overlays & Feedback (10)
  dialog: 'overlays',
  drawer: 'overlays',
  popover: 'overlays',
  menu: 'overlays',
  tooltip: 'overlays',
  toast: 'overlays',
  'command-palette': 'overlays',
  alert: 'overlays',
  skeleton: 'overlays',
  progress: 'overlays',
  // Data & Shell (12)
  card: 'data',
  'data-table': 'data',
  'stat-card': 'data',
  'heartbeat-bar': 'data',
  tree: 'data',
  'chart-bridge': 'data',
  'empty-state': 'data',
  avatar: 'data',
  'code-block': 'data',
  'description-list': 'data',
  accordion: 'data',
  'app-shell': 'data',
  // AI & Physics FX (15)
  'optical-chamber': 'optical',
  'thinking-orb': 'optical',
  'border-beam': 'optical',
  'liquid-gooey': 'optical',
  'metal-ring': 'optical',
  'voice-wave': 'optical',
  'image-reveal': 'optical',
  'spring-curve': 'optical',
  'use-pointer-light': 'optical',
  'kinetic-slider': 'optical',
  'magnetic-dock': 'optical',
  'liquid-glass-lens': 'optical',
  'liquid-jewel-orb': 'optical',
  'optical-dust-canvas': 'optical',
  'optical-telemetry-card': 'optical',
};
