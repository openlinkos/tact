import {
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MoreHorizontal,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { BrandMark } from '@/components/showcase/brand-mark';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DescriptionItem, DescriptionList } from '@/components/ui/description-list';
import { FormField, Input } from '@/components/ui/field';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/menu';
import { MicroSwitchChip } from '@/components/ui/micro-switch-chip';
import { OtpInput } from '@/components/ui/otp-input';
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverFooter,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import { SegmentedControl } from '@/components/ui/segmented-control';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsStableItem,
  TabsStableStack,
  TabsTrigger,
} from '@/components/ui/tabs';
import { toast } from '@/components/ui/toast';
import { SimpleTooltip, TooltipProvider } from '@/components/ui/tooltip';
import { Tree } from '@/components/ui/tree';
import { VAULT_SECRETS, VAULT_TREE } from '@/data/showcase-data';
import { copySecretWithFallback, copyWithFallback } from '@/lib/clipboard';
import { useI18n } from '@/lib/i18n';
import { playTactileClick } from '@/lib/sound';
import { cn } from '@/lib/utils';

const INSTALL_CMD =
  'npx shadcn@latest add https://tact.openlinkos.com/r/csp-provider.json https://tact.openlinkos.com/r/dialog.json';

export function PatternsPage() {
  const { t } = useI18n();

  // Split-Screen Auth state
  const [authTab, setAuthTab] = useState<'password' | 'passkey'>('password');
  const [email, setEmail] = useState('operator@example.dev');
  const [passwordInput, setPasswordInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [rememberDevice, setRememberDevice] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // 3-Column Vault state
  const [vaultQuery, setVaultQuery] = useState('');
  const [selectedFolderId, setSelectedFolderId] = useState<string>('prod-edge');
  const [selectedSecretId, setSelectedSecretId] = useState<string>(
    VAULT_SECRETS[0]?.id ?? 'sec-edge-sync',
  );
  const [revealSecret, setRevealSecret] = useState(false);

  // CSP Sandbox state
  const [strictTelemetry, setStrictTelemetry] = useState(true);

  const visibleSecrets = useMemo(() => {
    const q = vaultQuery.trim().toLowerCase();
    return VAULT_SECRETS.filter((sec) => {
      const folderMatch =
        selectedFolderId === 'prod'
          ? sec.folderId.startsWith('prod')
          : selectedFolderId === 'telemetry-nodes'
            ? sec.folderId.startsWith('telemetry')
            : sec.folderId === selectedFolderId;
      if (!q) return folderMatch;
      return (
        sec.name.toLowerCase().includes(q) ||
        sec.host.toLowerCase().includes(q) ||
        sec.folderName.toLowerCase().includes(q)
      );
    });
  }, [vaultQuery, selectedFolderId]);

  const activeSecret = useMemo(() => {
    return visibleSecrets.find((s) => s.id === selectedSecretId) ?? visibleSecrets[0] ?? null;
  }, [visibleSecrets, selectedSecretId]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset secret visibility whenever folder or selected credential changes
  useEffect(() => {
    setRevealSecret(false);
  }, [selectedFolderId, activeSecret?.id]);

  const handleAuthSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim()) {
      setAuthError(t('patterns.auth.errRequired'));
      return;
    }
    if (authTab === 'password') {
      if (!passwordInput.trim()) {
        setAuthError(t('patterns.auth.errRequired'));
        return;
      }
    } else if (otpInput.trim().length < 6) {
      setAuthError(t('patterns.auth.errOtpLength'));
      return;
    }
    setAuthError(null);
    playTactileClick('snap');
    toast(t('patterns.auth.toastSuccess'), { tone: 'success' });
  };

  return (
    <div className="flex flex-col gap-12 sm:gap-14">
      <section className="flex flex-col gap-2.5 pt-1">
        <span className="ol-eyebrow-pill w-fit">
          <span aria-hidden="true" className="ol-live-dot size-2 rounded-full bg-accent-solid" />
          <span>{t('patterns.badge.strictCsp')}</span>
        </span>
        <h1 className="text-[28px] font-medium leading-[1.12] tracking-[-0.025em] text-fg sm:text-[40px]">
          {t('patterns.h1')}
        </h1>
        <p className="m-0 max-w-2xl text-sm leading-relaxed text-fg-muted">{t('patterns.lead')}</p>
      </section>

      {/* Pattern 1: Split-Screen Auth (Neutral Pill SegmentedControl + Grid 1/1 Zero-Jump Stack — 1 Primary CTA) */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono text-xs text-fg-subtle">01</span>
            <h2 className="text-lg font-medium tracking-[-0.02em] text-fg sm:text-xl">
              {t('patterns.auth.sectionTitle')}
            </h2>
          </div>
          <span className="font-mono text-[11px] text-fg-subtle">
            {t('patterns.auth.stableNote')}
          </span>
        </div>

        <div
          data-ol-auth-card="true"
          className="ol-bezel-card ol-gallery-card ol-surface-card grid grid-cols-1 overflow-hidden rounded-[24px] lg:grid-cols-[1.08fr_1fr]"
        >
          {/* Left Scoped Pure-Carbon Brand Panel */}
          <div
            data-theme="dark"
            className="dark ol-obsidian-panel flex flex-col justify-between gap-8 p-7 text-fg sm:p-9"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <BrandMark inverse small className="size-7 shrink-0" />
                <span className="text-sm font-medium tracking-tight text-on-brand-panel">
                  {t('app.name')}
                </span>
              </div>
              <Badge tone="neutral" dot live className="shrink-0">
                {t('patterns.auth.badge')}
              </Badge>
            </div>

            <div className="flex flex-col gap-4 py-2">
              <h3 className="text-2xl font-medium leading-[1.15] tracking-[-0.02em] text-on-brand-panel sm:text-3xl">
                {t('patterns.auth.panelTitle')}
              </h3>
              <p className="m-0 text-sm leading-relaxed text-on-brand-panel-muted">
                {t('patterns.auth.panelDesc')}
              </p>

              <ul className="flex flex-col gap-2.5 pt-2 text-[13px] text-on-brand-panel/90">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="size-4 shrink-0 text-fg-muted" aria-hidden="true" />
                  <span>{t('patterns.auth.feat1')}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="size-4 shrink-0 text-fg-muted" aria-hidden="true" />
                  <span>{t('patterns.auth.feat2')}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="size-4 shrink-0 text-fg-muted" aria-hidden="true" />
                  <span>{t('patterns.auth.feat3')}</span>
                </li>
              </ul>
            </div>

            <div className="ol-hairline-top flex flex-wrap items-center justify-between gap-3 pt-5">
              <span className="font-mono text-xs text-on-brand-panel-muted">
                Strict CSP · Pure Carbon · L0–L4
              </span>
              <Button
                variant="subtle"
                size="sm"
                shape="pill"
                onClick={() => {
                  playTactileClick('tick');
                  toast(t('patterns.auth.docsToast'), { tone: 'info' });
                }}
              >
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                <span>{t('patterns.auth.docsAction')}</span>
              </Button>
            </div>
          </div>

          {/* Right Opaque Matte Form Panel */}
          <div className="flex flex-col justify-center bg-surface p-7 sm:p-10">
            <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
              <div>
                <h3 className="text-lg font-medium tracking-[-0.015em] text-fg">
                  {t('patterns.auth.formTitle')}
                </h3>
                <p className="mt-1 text-xs text-fg-muted">{t('patterns.auth.formSub')}</p>
              </div>

              {/* Neutral Pill SegmentedControl (passes 9px Blur Test next to Sign In) */}
              <SegmentedControl
                ariaLabel={t('patterns.auth.modeLabel')}
                value={authTab}
                onValueChange={(next) => {
                  playTactileClick('tick');
                  setAuthTab(next);
                  setAuthError(null);
                }}
                equalWidth
                size="sm"
                shape="pill"
                className="w-full"
                options={[
                  { value: 'password', label: t('patterns.auth.tabPassword') },
                  { value: 'passkey', label: t('patterns.auth.tabPasskey') },
                ]}
              />

              <form onSubmit={handleAuthSubmit} className="flex flex-col gap-4" noValidate>
                <FormField
                  label={t('patterns.auth.emailLabel')}
                  htmlFor="auth-email"
                  reserveMessageSpace={true}
                  required
                >
                  <Input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t('patterns.auth.emailPlaceholder')}
                  />
                </FormField>

                {/* Tier B Vertical Stability: CSS Grid 1/1 height lock keeps |ΔH| === 0px */}
                <TabsStableStack>
                  <TabsStableItem active={authTab === 'password'} className="flex flex-col gap-3">
                    <FormField
                      label={t('patterns.auth.passwordLabel')}
                      htmlFor="auth-password"
                      error={authTab === 'password' ? (authError ?? undefined) : undefined}
                      reserveMessageSpace={true}
                      required
                    >
                      <Input
                        id="auth-password"
                        type="password"
                        invalid={authTab === 'password' && Boolean(authError)}
                        value={passwordInput}
                        onChange={(e) => {
                          setPasswordInput(e.target.value);
                          if (authError) setAuthError(null);
                        }}
                        placeholder="••••••••••••"
                      />
                    </FormField>
                  </TabsStableItem>

                  <TabsStableItem active={authTab === 'passkey'} className="flex flex-col gap-3">
                    <Alert
                      tone="info"
                      variant="soft"
                      title={t('patterns.auth.otpNoticeTitle')}
                      description={t('patterns.auth.otpNoticeDesc')}
                    />
                    <div className="flex flex-col gap-1.5">
                      <OtpInput
                        id="auth-otp"
                        length={6}
                        showSeparator
                        invalid={authTab === 'passkey' && Boolean(authError)}
                        label={t('patterns.auth.otpLabel')}
                        value={otpInput}
                        onValueChange={(val) => {
                          setOtpInput(val);
                          if (authError) setAuthError(null);
                        }}
                      />
                      <div
                        data-ol-message-slot="reserved"
                        className="flex min-h-4 items-start text-xs leading-4"
                      >
                        {authTab === 'passkey' && authError ? (
                          <p role="alert" className="m-0 text-xs leading-4 text-danger-text">
                            {authError}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </TabsStableItem>
                </TabsStableStack>

                <MicroSwitchChip
                  checked={rememberDevice}
                  onChange={(next) => {
                    playTactileClick('toggle');
                    setRememberDevice(next);
                  }}
                  label={t('patterns.auth.remember')}
                  className="w-fit"
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  shape="pill"
                  data-ol-auth-submit="true"
                  className="mt-1 w-full"
                >
                  <Lock className="size-3.5" aria-hidden="true" />
                  <span>{t('patterns.auth.submit')}</span>
                </Button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Pattern 2: Seamless 3-Column Vault Workspace (Opaque Pure-Carbon Bezel + Stabilized Tabs) */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono text-xs text-fg-subtle">02</span>
            <h2 className="text-lg font-medium tracking-[-0.02em] text-fg sm:text-xl">
              {t('patterns.vault.sectionTitle')}
            </h2>
          </div>
          <span className="font-mono text-[11px] text-fg-subtle">
            {t('patterns.vault.stableNote')}
          </span>
        </div>

        <div className="ol-bezel-card ol-gallery-card ol-surface-card grid grid-cols-1 overflow-hidden rounded-[24px] lg:grid-cols-[248px_280px_minmax(0,1fr)]">
          {/* Column 1: Tree & Recessed Search Pill */}
          <div className="ol-bezel-well flex flex-col gap-3 rounded-none p-3.5">
            <div className="ol-stage-matte flex h-9 items-center rounded-full px-3">
              <Search
                className="pointer-events-none size-3.5 shrink-0 text-fg-subtle"
                aria-hidden="true"
              />
              <input
                type="search"
                data-ol-focus-delegated=""
                aria-label={t('patterns.vault.searchPlaceholder')}
                value={vaultQuery}
                onChange={(e) => setVaultQuery(e.target.value)}
                placeholder={t('patterns.vault.searchPlaceholder')}
                className="h-full w-full bg-transparent pl-2 text-xs text-fg placeholder:text-fg-subtle focus-visible:outline-none"
              />
            </div>

            <Tree
              nodes={VAULT_TREE}
              selectedId={selectedFolderId}
              onSelect={(node) => {
                playTactileClick('tick');
                setSelectedFolderId(node.id);
                setRevealSecret(false);
              }}
              defaultExpandedIds={['prod', 'telemetry-nodes']}
              query={vaultQuery}
              emptyText={t('patterns.vault.emptyTree')}
              ariaLabel={t('patterns.vault.treeAria')}
            />
          </div>

          {/* Column 2: Filtered Secrets List */}
          <div className="flex flex-col p-2.5">
            <div className="flex items-center justify-between px-2.5 py-2 text-[11px] font-medium uppercase tracking-[0.05em] text-fg-subtle">
              <span>{t('patterns.vault.itemsHeading')}</span>
              <span className="ol-tabular font-mono">{visibleSecrets.length}</span>
            </div>
            <div className="flex flex-col gap-1">
              {visibleSecrets.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-fg-muted">
                  {t('patterns.vault.emptyItems')}
                </div>
              ) : (
                visibleSecrets.map((sec) => {
                  const isActive = activeSecret?.id === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      aria-current={isActive ? 'true' : undefined}
                      onClick={() => {
                        playTactileClick('tick');
                        setSelectedSecretId(sec.id);
                        setRevealSecret(false);
                      }}
                      className={cn(
                        'ol-sidebar-item flex-col items-stretch gap-0.5 px-3 py-2.5',
                        isActive && 'bg-fill-subtle text-fg',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[13px] font-medium text-fg">{sec.name}</span>
                        <KeyRound className="size-3.5 shrink-0 text-fg-subtle" aria-hidden="true" />
                      </div>
                      <span className="truncate font-mono text-[11px] text-fg-muted">
                        {sec.host}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Column 3: Detail Inspector with Underline Tabs & DescriptionList */}
          {activeSecret ? (
            <div className="flex min-w-0 flex-col gap-4 p-5 sm:p-6">
              <div className="ol-hairline-bottom flex flex-wrap items-center justify-between gap-3 pb-4">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium uppercase tracking-[0.05em] text-fg-subtle">
                    {t('patterns.vault.detailHeading')}
                  </div>
                  <h3 className="mt-0.5 truncate text-base font-medium tracking-[-0.015em] text-fg">
                    {activeSecret.name}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="xs"
                    variant="subtle"
                    shape="pill"
                    onClick={() => {
                      playTactileClick('toggle');
                      setRevealSecret((v) => !v);
                    }}
                  >
                    {revealSecret ? (
                      <EyeOff className="size-3.5" aria-hidden="true" />
                    ) : (
                      <Eye className="size-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {revealSecret ? t('patterns.vault.hide') : t('patterns.vault.reveal')}
                    </span>
                  </Button>
                  <Button
                    size="xs"
                    variant="primary"
                    shape="pill"
                    onClick={() => {
                      playTactileClick('snap');
                      void copySecretWithFallback(
                        activeSecret.secretValue,
                        t('patterns.vault.copiedSecret'),
                        t('toast.copyFailed'),
                      );
                    }}
                  >
                    <Copy className="size-3.5" aria-hidden="true" />
                    <span>{t('patterns.vault.copySecret')}</span>
                  </Button>
                </div>
              </div>

              <Tabs defaultValue="details" stabilizeHeight={true}>
                <TabsList>
                  <TabsTrigger value="details">{t('patterns.vault.tabDetails')}</TabsTrigger>
                  <TabsTrigger value="policy">{t('patterns.vault.tabPolicy')}</TabsTrigger>
                </TabsList>

                <TabsContent value="details" className="flex flex-col gap-4 pt-4">
                  <DescriptionList layout="horizontal" size="sm">
                    <DescriptionItem
                      term={t('patterns.vault.field.folder')}
                      value={activeSecret.folderName}
                    />
                    <DescriptionItem
                      term={t('patterns.vault.field.host')}
                      value={activeSecret.host}
                      mono
                      copyable
                      copyLabel={t('registry.copyCmd')}
                      copiedLabel={t('toast.copied')}
                    />
                    <DescriptionItem
                      term={t('patterns.vault.field.fingerprint')}
                      value={activeSecret.fingerprint}
                      mono
                      copyable
                      copyLabel={t('registry.copyCmd')}
                      copiedLabel={t('toast.copied')}
                    />
                    <DescriptionItem
                      term={t('patterns.vault.field.rotated')}
                      value={activeSecret.rotatedAt}
                      mono
                    />
                  </DescriptionList>

                  <div className="flex flex-col gap-1.5 pt-1">
                    <span className="text-xs font-medium text-fg-muted">
                      {t('patterns.vault.field.secret')}
                    </span>
                    <div className="ol-stage-matte min-w-0 break-all rounded-[12px] px-3.5 py-2.5 font-mono text-xs text-fg">
                      {revealSecret ? activeSecret.secretValue : '••••••••••••••••••••••••••••••••'}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="policy" className="flex flex-col gap-4 pt-4">
                  <Alert
                    tone="info"
                    variant="soft"
                    title={t('patterns.vault.policyTitle')}
                    description={t('patterns.vault.policyDesc')}
                  />
                  <DescriptionList layout="horizontal" size="sm">
                    <DescriptionItem
                      term={t('patterns.vault.field.rotationWindow')}
                      value={activeSecret.rotationWindow}
                      mono
                    />
                    <DescriptionItem
                      term={t('patterns.vault.field.rotated')}
                      value={activeSecret.rotatedAt}
                      mono
                    />
                  </DescriptionList>
                </TabsContent>
              </Tabs>
            </div>
          ) : (
            <div className="flex min-w-0 items-center justify-center p-8 text-center text-xs text-fg-muted">
              {t('patterns.vault.emptyInspector')}
            </div>
          )}
        </div>
      </section>

      {/* Pattern 3: Strict CSP & Overlay Sandbox (Opaque Pure-Carbon Bezel — Preserves T1-F7-07 Invariants) */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono text-xs text-fg-subtle">03</span>
            <h2 className="text-lg font-medium tracking-[-0.02em] text-fg sm:text-xl">
              {t('patterns.csp.sectionTitle')}
            </h2>
          </div>
          <p className="m-0 text-sm text-fg-muted">{t('patterns.csp.subtitle')}</p>
        </div>

        <div
          data-ol-overlay-card="true"
          className="ol-bezel-card ol-gallery-card ol-surface-card flex flex-col overflow-hidden rounded-[24px]"
        >
          {/* Active CSP Guarantee Alert + CLI Strip */}
          <div className="ol-hairline-bottom flex flex-col gap-4 p-5 sm:p-6">
            <Alert
              tone="success"
              variant="soft"
              title={t('patterns.csp.alertTitle')}
              description={t('patterns.csp.alertDesc')}
            />

            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-fg-muted">
                {t('patterns.csp.cliTitle')}
              </span>
              <div className="ol-stage-matte flex flex-col gap-2.5 rounded-[14px] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <pre className="min-w-0 flex-1 whitespace-pre-wrap break-all font-mono text-xs leading-relaxed text-fg sm:overflow-x-auto sm:whitespace-pre sm:break-normal">
                  <code>
                    <span className="mr-2 select-none text-fg-subtle">$</span>
                    {INSTALL_CMD}
                  </code>
                </pre>
                <Button
                  size="xs"
                  variant="subtle"
                  shape="pill"
                  className="self-end shrink-0 sm:self-auto"
                  onClick={() => {
                    playTactileClick('snap');
                    void copyWithFallback(
                      INSTALL_CMD,
                      t('patterns.csp.copiedCli'),
                      t('toast.copyFailed'),
                    );
                  }}
                >
                  <Copy className="size-3" aria-hidden="true" />
                  <span>{t('patterns.csp.copyCli')}</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Interactive Overlay Deck (Placement Theory: side="top" + align="start" + PopoverArrow + compact secondary dismiss) */}
          <div className="flex flex-col gap-4 p-5 sm:p-6">
            <TooltipProvider>
              <div className="flex flex-wrap items-center gap-3">
                <Popover>
                  <PopoverTrigger
                    data-ol-patterns-popover-trigger="true"
                    render={<Button variant="secondary" size="sm" shape="pill" />}
                  >
                    {t('patterns.csp.popoverBtn')}
                  </PopoverTrigger>
                  <PopoverContent
                    side="top"
                    align="start"
                    sideOffset={8}
                    collisionPadding={12}
                    showArrow={true}
                    data-ol-patterns-popover-content="true"
                  >
                    <PopoverHeader>
                      <PopoverTitle>{t('patterns.csp.popoverTitle')}</PopoverTitle>
                      <PopoverDescription>{t('patterns.csp.popoverDesc')}</PopoverDescription>
                    </PopoverHeader>
                    <PopoverFooter>
                      <PopoverClose render={<Button size="sm" variant="secondary" shape="pill" />}>
                        {t('patterns.csp.popoverClose')}
                      </PopoverClose>
                    </PopoverFooter>
                  </PopoverContent>
                </Popover>

                <Menu>
                  <MenuTrigger render={<Button variant="secondary" size="sm" shape="pill" />}>
                    <MoreHorizontal className="size-4" aria-hidden="true" />
                    <span>{t('patterns.csp.menuBtn')}</span>
                  </MenuTrigger>
                  <MenuContent side="top" align="start">
                    <MenuGroup>
                      <MenuGroupLabel>{t('patterns.csp.menuGroup')}</MenuGroupLabel>
                      <MenuItem
                        onClick={() =>
                          toast(
                            `${t('patterns.csp.menuTriggered')}: ${t('patterns.csp.menuItem1')}`,
                            { tone: 'info' },
                          )
                        }
                      >
                        {t('patterns.csp.menuItem1')}
                      </MenuItem>
                      <MenuItem
                        onClick={() =>
                          toast(
                            `${t('patterns.csp.menuTriggered')}: ${t('patterns.csp.menuItem2')}`,
                            { tone: 'info' },
                          )
                        }
                      >
                        {t('patterns.csp.menuItem2')}
                      </MenuItem>
                    </MenuGroup>
                    <MenuSeparator />
                    <MenuItem
                      variant="danger"
                      onClick={() =>
                        toast(
                          `${t('patterns.csp.menuTriggered')}: ${t('patterns.csp.menuDanger')}`,
                          { tone: 'warning' },
                        )
                      }
                    >
                      {t('patterns.csp.menuDanger')}
                    </MenuItem>
                  </MenuContent>
                </Menu>

                <SimpleTooltip content={t('patterns.csp.tooltipText')} side="top">
                  <Button variant="subtle" size="sm" shape="pill">
                    {t('patterns.csp.tooltipBtn')}
                  </Button>
                </SimpleTooltip>

                <MicroSwitchChip
                  checked={strictTelemetry}
                  onChange={(next) => {
                    playTactileClick('toggle');
                    setStrictTelemetry(next);
                  }}
                  label={t('patterns.csp.switchLabel')}
                />
              </div>
            </TooltipProvider>

            <p
              data-ol-placement-rationale="true"
              className="ol-hairline-top m-0 pt-3.5 text-xs leading-relaxed text-fg-muted"
            >
              {t('patterns.csp.placementRationale')}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
