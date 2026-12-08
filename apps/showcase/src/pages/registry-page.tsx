import {
  AlertCircle,
  BookOpen,
  Box,
  Check,
  Code2,
  Compass,
  Copy,
  Database,
  Layers,
  Search,
  SlidersHorizontal,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RegistryPlayground } from '@/components/registry/registry-playground';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CodeBlock } from '@/components/ui/code-block';
import { Input } from '@/components/ui/field';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { buildAgentPrompt, getRegistrySpecMeta } from '@/data/registry-specs';
import {
  REGISTRY_CATEGORY_MAP,
  REGISTRY_CATEGORY_ORDER,
  type RegistryCategory,
} from '@/data/showcase-data';
import { copyWithFallback } from '@/lib/clipboard';
import { type MessageKey, useI18n } from '@/lib/i18n';
import { useRouter } from '@/lib/router';
import { playTactileClick } from '@/lib/sound';

interface RegistryManifestItem {
  name: string;
  type: string;
  title: string;
  description: string;
  dependencies?: string[];
  registryDependencies?: string[];
  files?: { path: string; type: string; target?: string }[];
}

interface RegistryManifest {
  name: string;
  homepage: string;
  items: RegistryManifestItem[];
}

interface RegistryItemDetail extends RegistryManifestItem {
  files: { path: string; type: string; target?: string; content?: string }[];
}

const REGISTRY_ORIGIN = 'https://tact.openlinkos.com';

function readItemParam(search: string): string | null {
  if (!search) return null;
  try {
    const params = new URLSearchParams(search);
    const val = params.get('item')?.trim();
    return val || null;
  } catch {
    return null;
  }
}

function renderCategoryIcon(category: RegistryCategory, className = 'size-3.5') {
  switch (category) {
    case 'optical':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'forms':
      return <SlidersHorizontal className={className} aria-hidden="true" />;
    case 'navigation':
      return <Compass className={className} aria-hidden="true" />;
    case 'overlays':
      return <Layers className={className} aria-hidden="true" />;
    case 'data':
      return <Database className={className} aria-hidden="true" />;
    default:
      return <Box className={className} aria-hidden="true" />;
  }
}

export function RegistryPage() {
  const { locale, t } = useI18n();
  const { search } = useRouter();
  const isZh = locale === 'zh-CN';

  const [manifest, setManifest] = useState<RegistryManifest | null>(null);
  const [manifestError, setManifestError] = useState<string | null>(null);
  const [loadingManifest, setLoadingManifest] = useState(true);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<RegistryCategory>('all');
  const [selectedName, setSelectedName] = useState<string>(
    () => readItemParam(search) ?? 'thinking-orb',
  );
  const [activeTab, setActiveTab] = useState<'preview' | 'install' | 'source' | 'spec'>('preview');
  const [sourceView, setSourceView] = useState<'code' | 'manifest'>('code');
  const [liveUsageCode, setLiveUsageCode] = useState<string>('');
  const [promptCopied, setPromptCopied] = useState(false);
  const promptTimerRef = useRef<number | null>(null);
  const sidebarListRef = useRef<HTMLDivElement | null>(null);

  const [detailCache, setDetailCache] = useState<Record<string, RegistryItemDetail>>({});
  const [detailError, setDetailError] = useState<string | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Sync URL ?item=<name> deep-links (from Overview Hero / Specimen Gallery)
  useEffect(() => {
    const paramItem = readItemParam(search);
    if (paramItem) {
      setSelectedName(paramItem);
      setCategory('all');
      setQuery('');
      setActiveTab('preview');
    }
  }, [search]);

  useEffect(() => {
    return () => {
      if (promptTimerRef.current !== null) {
        window.clearTimeout(promptTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingManifest(true);
    setManifestError(null);

    fetch('/r/registry.json', { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<RegistryManifest>;
      })
      .then((data) => {
        setManifest(data);
        setLoadingManifest(false);
        if (data.items.length > 0) {
          setSelectedName((prev) =>
            data.items.some((i) => i.name === prev)
              ? prev
              : (data.items[0]?.name ?? 'thinking-orb'),
          );
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setManifestError(err instanceof Error ? err.message : t('registry.error'));
        setLoadingManifest(false);
      });

    return () => controller.abort();
  }, [t]);

  useEffect(() => {
    if (!selectedName) return;
    if (detailCache[selectedName]) {
      setDetailError(null);
      setLoadingDetail(false);
      return;
    }

    const controller = new AbortController();
    setLoadingDetail(true);
    setDetailError(null);

    fetch(`/r/${selectedName}.json`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<RegistryItemDetail>;
      })
      .then((data) => {
        setDetailCache((prev) => ({ ...prev, [selectedName]: data }));
        setLoadingDetail(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setDetailError(err instanceof Error ? err.message : t('registry.detailError'));
        setLoadingDetail(false);
      });

    return () => controller.abort();
  }, [selectedName, detailCache, t]);

  const items = manifest?.items ?? [];

  const categoryCounts = useMemo(() => {
    const counts: Record<RegistryCategory, number> = {
      all: items.length,
      foundations: 0,
      forms: 0,
      navigation: 0,
      overlays: 0,
      data: 0,
      optical: 0,
    };
    for (const item of items) {
      const cat = REGISTRY_CATEGORY_MAP[item.name] ?? 'foundations';
      counts[cat] += 1;
    }
    return counts;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const itemCat = REGISTRY_CATEGORY_MAP[item.name] ?? 'foundations';
      if (category !== 'all' && itemCat !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [items, category, query]);

  const activeItem = useMemo(() => {
    return items.find((i) => i.name === selectedName) ?? filteredItems[0] ?? null;
  }, [items, selectedName, filteredItems]);

  // Keep selected item visible inside the scoped sidebar list without scrolling the document window
  useEffect(() => {
    const list = sidebarListRef.current;
    if (!list || !activeItem) return;
    const activeBtn = list.querySelector<HTMLElement>('[aria-current="true"]');
    if (!activeBtn) return;
    const top = activeBtn.offsetTop;
    const bottom = top + activeBtn.offsetHeight;
    if (top < list.scrollTop || bottom > list.scrollTop + list.clientHeight) {
      list.scrollTop = Math.max(0, top - list.clientHeight / 2 + activeBtn.offsetHeight / 2);
    }
  }, [activeItem]);

  const activeCategory: RegistryCategory = activeItem
    ? (REGISTRY_CATEGORY_MAP[activeItem.name] ?? 'foundations')
    : 'optical';
  const activeDetail = activeItem ? detailCache[activeItem.name] : undefined;
  const activeSpec = activeItem ? getRegistrySpecMeta(activeItem.name) : null;

  const installCmd = activeItem
    ? `npx shadcn@latest add ${REGISTRY_ORIGIN}/r/${activeItem.name}.json`
    : '';

  const handleCopyPrompt = useCallback(async () => {
    if (!activeItem) return;
    playTactileClick('snap');
    const promptText = buildAgentPrompt({
      name: activeItem.name,
      title: activeItem.title,
      description: activeItem.description,
      installCmd,
      usageCode: liveUsageCode || installCmd,
      locale,
    });
    const ok = await copyWithFallback(
      promptText,
      t('registry.copiedPromptToast'),
      t('toast.copyFailed'),
    );
    if (ok) {
      setPromptCopied(true);
      if (promptTimerRef.current !== null) {
        window.clearTimeout(promptTimerRef.current);
      }
      promptTimerRef.current = window.setTimeout(() => {
        setPromptCopied(false);
        promptTimerRef.current = null;
      }, 2200);
    }
  }, [activeItem, installCmd, liveUsageCode, locale, t]);

  if (manifestError) {
    return (
      <div className="flex flex-col gap-6 pt-2">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[28px] font-medium leading-[1.12] tracking-[-0.025em] text-fg sm:text-[36px]">
            {t('registry.h1')}
          </h1>
          <p className="m-0 max-w-2xl text-sm text-fg-muted">{t('registry.lead')}</p>
        </div>
        <div
          role="alert"
          className="ol-bezel-card flex items-start gap-3 rounded-[18px] bg-danger-bg p-5 text-sm text-danger-text-strong"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div>
            <div className="font-medium">{t('registry.error')}</div>
            <div className="mt-0.5 font-mono text-xs">{manifestError}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-ol-studio-shell="true"
      className="flex flex-col gap-6 pt-1 lg:flex-row lg:items-start lg:gap-8"
    >
      {/* Left Seamless Borderless Sidebar (libraries.dev × React Bits) */}
      <aside className="flex w-full flex-col gap-3 lg:sticky lg:top-[84px] lg:w-[232px] lg:shrink-0">
        {/* Compact Recessed Search Pill */}
        <div className="ol-stage-matte flex h-9 items-center gap-2 rounded-full px-3">
          <Search className="size-3.5 shrink-0 text-fg-subtle" aria-hidden="true" />
          <Input
            type="search"
            data-page-search=""
            data-ol-focus-delegated=""
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('registry.searchPlaceholder')}
            aria-label={t('registry.searchPlaceholder')}
            className="h-auto border-0 bg-transparent px-0 py-0 text-xs shadow-none focus-visible:outline-none"
          />
          <span className="ol-tabular shrink-0 font-mono text-[11px] text-fg-subtle">
            {loadingManifest ? '…' : items.length}
          </span>
        </div>

        {/* Borderless Category Filter Pills */}
        <fieldset
          aria-label={isZh ? '组件分类' : 'Categories'}
          className="m-0 flex flex-wrap items-center gap-1 border-0 p-0"
        >
          {REGISTRY_CATEGORY_ORDER.map((cat) => {
            const isActive = category === cat;
            const count = categoryCounts[cat];
            const labelKey = `registry.cat.${cat}` as MessageKey;
            const label =
              cat === 'all'
                ? isZh
                  ? `全部 ${count || 62}`
                  : `All ${count || 62}`
                : `${t(labelKey)} ${count}`;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={isActive}
                data-active={isActive ? 'true' : 'false'}
                onClick={() => {
                  playTactileClick('tick');
                  setCategory(cat);
                }}
                className="ol-pill-chip h-7 px-2.5 text-[11px] font-medium"
              >
                {label}
              </button>
            );
          })}
        </fieldset>

        {/* Borderless Component Catalog List (Locked Scrollable Height) */}
        <div
          ref={sidebarListRef}
          className="ol-scroll-stable relative flex max-h-[248px] flex-col gap-0.5 overflow-y-auto pr-1 lg:h-[556px] lg:max-h-[556px]"
        >
          {filteredItems.length === 0 ? (
            <div className="py-8 text-center text-xs text-fg-muted">{t('registry.empty')}</div>
          ) : (
            filteredItems.map((item) => {
              const isSelected = activeItem?.name === item.name;
              const itemCat = REGISTRY_CATEGORY_MAP[item.name] ?? 'foundations';
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => {
                    playTactileClick('tick');
                    setSelectedName(item.name);
                  }}
                  aria-current={isSelected ? 'true' : undefined}
                  className="ol-sidebar-item"
                >
                  <span className="ol-sidebar-icon" aria-hidden="true">
                    {renderCategoryIcon(itemCat, 'size-3.5')}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-mono text-xs font-medium text-fg">
                      {item.name}
                    </span>
                    <span className="truncate text-[11px] text-fg-subtle">{item.title}</span>
                  </span>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Seamless Zero-Jump Split Studio */}
      {activeItem ? (
        <div data-ol-studio-main="true" className="flex min-w-0 flex-1 flex-col">
          {/* Fixed-Height Detail Header (46x46 Bezel Tile + 36px Medium H1 + Soft Subtle Copy Prompt) */}
          <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3 lg:h-[68px] lg:flex-nowrap">
            <div className="flex min-w-0 flex-1 items-center gap-3.5">
              <div
                aria-hidden="true"
                className="ol-bezel-card flex size-[46px] shrink-0 items-center justify-center rounded-[14px] text-fg"
              >
                {renderCategoryIcon(activeCategory, 'size-5')}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex items-center gap-2.5">
                  <h1 className="truncate text-[26px] font-medium leading-[1.12] tracking-[-0.025em] text-fg sm:text-[34px]">
                    {activeItem.title}
                  </h1>
                  <span className="ol-eyebrow-pill hidden shrink-0 font-mono text-[11px] sm:inline-flex">
                    {activeItem.name}
                  </span>
                </div>
                <p className="m-0 truncate text-xs text-fg-muted sm:text-[13px]">
                  {activeItem.description}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="subtle"
                size="sm"
                shape="pill"
                onClick={() => void handleCopyPrompt()}
              >
                {promptCopied ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  <Sparkles className="size-3.5" aria-hidden="true" />
                )}
                <span>{promptCopied ? t('registry.copiedPrompt') : t('registry.copyPrompt')}</span>
              </Button>
            </div>
          </div>

          {/* Locked-Height 4-Tab Stage (lg:h-[580px] across all 4 tabs -> strict 0.0px vertical jump) */}
          <Tabs
            value={activeTab}
            onValueChange={(next) => {
              playTactileClick('tick');
              setActiveTab(next as 'preview' | 'install' | 'source' | 'spec');
            }}
            className="flex min-h-0 flex-1 flex-col"
          >
            <TabsList className="shrink-0">
              <TabsTrigger value="preview">{t('registry.tabPreview')}</TabsTrigger>
              <TabsTrigger
                value="install"
                icon={<Terminal className="size-3.5" aria-hidden="true" />}
              >
                {t('registry.tabInstall')}
              </TabsTrigger>
              <TabsTrigger value="source" icon={<Code2 className="size-3.5" aria-hidden="true" />}>
                {t('registry.tabSource')}
              </TabsTrigger>
              <TabsTrigger value="spec" icon={<BookOpen className="size-3.5" aria-hidden="true" />}>
                {t('registry.tabSpec')}
              </TabsTrigger>
            </TabsList>

            {/* Tab 1: Pure-Carbon Split Studio (380px Matte Stage + 380px Floating Inspector + 172px Live JSX) */}
            <TabsContent
              value="preview"
              data-ol-studio-panel="preview"
              className="pt-4 lg:h-[580px] lg:min-h-[580px] lg:max-h-[580px] lg:overflow-hidden"
            >
              <RegistryPlayground itemName={activeItem.name} onUsageCodeChange={setLiveUsageCode} />
            </TabsContent>

            {/* Tab 2: Install CLI, Dependencies & Target Files (Internal Scroll inside 580px) */}
            <TabsContent
              value="install"
              data-ol-studio-panel="install"
              className="ol-scroll-stable flex flex-col gap-5 pt-4 lg:h-[580px] lg:min-h-[580px] lg:max-h-[580px] lg:overflow-y-auto"
            >
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-fg-muted">
                  {t('registry.installLabel')}
                </span>
                <div className="ol-stage-matte flex flex-col gap-2.5 rounded-[16px] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <pre className="min-w-0 flex-1 overflow-x-auto font-mono text-xs leading-relaxed text-fg">
                    <code>
                      <span className="mr-2 select-none text-fg-subtle">$</span>
                      {installCmd}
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
                        installCmd,
                        t('registry.copiedCmd'),
                        t('toast.copyFailed'),
                      );
                    }}
                  >
                    <Copy className="size-3" aria-hidden="true" />
                    <span>{t('registry.copyCmd')}</span>
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="ol-stage-matte flex flex-col gap-2.5 rounded-[16px] p-4">
                  <span className="text-xs font-medium text-fg">{t('registry.deps')}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {activeItem.dependencies && activeItem.dependencies.length > 0 ? (
                      activeItem.dependencies.map((dep) => (
                        <Badge key={dep} tone="neutral" mono>
                          {dep}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-fg-subtle">{t('registry.noDeps')}</span>
                    )}
                  </div>
                </div>

                <div className="ol-stage-matte flex flex-col gap-2.5 rounded-[16px] p-4">
                  <span className="text-xs font-medium text-fg">{t('registry.regDeps')}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {activeItem.registryDependencies &&
                    activeItem.registryDependencies.length > 0 ? (
                      activeItem.registryDependencies.map((dep) => (
                        <button
                          key={dep}
                          type="button"
                          onClick={() => {
                            playTactileClick('tick');
                            setSelectedName(dep);
                          }}
                          className="ol-pill-chip h-7 px-2.5 font-mono text-[11px]"
                        >
                          {dep}
                        </button>
                      ))
                    ) : (
                      <span className="text-xs text-fg-subtle">{t('registry.noDeps')}</span>
                    )}
                  </div>
                </div>
              </div>

              {detailError ? (
                <div
                  role="alert"
                  className="rounded-[16px] bg-danger-bg px-4 py-3 text-xs text-danger-text-strong"
                >
                  {t('registry.detailError')} ({detailError})
                </div>
              ) : (
                <div className="ol-stage-matte overflow-x-auto rounded-[16px]">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="ol-hairline-bottom text-[11px] font-medium uppercase tracking-[0.04em] text-fg-subtle">
                      <tr>
                        <th className="px-4 py-3 font-medium">{t('registry.filePath')}</th>
                        <th className="px-4 py-3 font-medium">{t('registry.fileTarget')}</th>
                        <th className="px-4 py-3 text-right font-medium">
                          {t('registry.fileSize')}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {(activeDetail?.files ?? activeItem.files ?? []).map((f) => {
                        const content =
                          'content' in f && typeof f.content === 'string' ? f.content : undefined;
                        const lineCount = content ? content.split('\n').length : null;
                        return (
                          <tr key={f.path} className="ol-hairline-top">
                            <td className="px-4 py-2.5 font-mono text-fg">{f.path}</td>
                            <td className="px-4 py-2.5 font-mono text-fg-muted">
                              {f.target ?? f.path}
                            </td>
                            <td className="ol-tabular px-4 py-2.5 text-right font-mono text-fg-subtle">
                              {lineCount !== null ? `${lineCount} ${t('registry.lines')}` : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </TabsContent>

            {/* Tab 3: Live Source Recipe & Manifest JSON (Internal Scroll inside 580px) */}
            <TabsContent
              value="source"
              data-ol-studio-panel="source"
              className="ol-scroll-stable flex flex-col gap-4 pt-4 lg:h-[580px] lg:min-h-[580px] lg:max-h-[580px] lg:overflow-y-auto"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SegmentedControl
                  ariaLabel={t('registry.tabSource')}
                  size="xs"
                  shape="pill"
                  value={sourceView}
                  onValueChange={(next) => {
                    playTactileClick('tick');
                    setSourceView(next);
                  }}
                  options={[
                    { value: 'code', label: t('registry.sourceViewCode') },
                    { value: 'manifest', label: t('registry.sourceViewManifest') },
                  ]}
                />
                <span className="font-mono text-xs text-fg-subtle">/r/{activeItem.name}.json</span>
              </div>

              {loadingDetail ? (
                <div className="py-10 text-center text-xs text-fg-muted">
                  {sourceView === 'code'
                    ? t('registry.loadingSource')
                    : t('registry.loadingManifest')}
                </div>
              ) : detailError ? (
                <div
                  role="alert"
                  className="rounded-[16px] bg-danger-bg px-4 py-3 text-xs text-danger-text-strong"
                >
                  {t('registry.detailError')} ({detailError})
                </div>
              ) : sourceView === 'code' ? (
                <div className="flex flex-col gap-4">
                  {(activeDetail?.files ?? []).map((file) => (
                    <CodeBlock
                      key={file.path}
                      filename={file.target ?? file.path}
                      showLineNumbers
                      copyLabel={t('registry.copyCmd')}
                      copiedLabel={t('toast.copied')}
                      code={file.content ?? ''}
                      className="rounded-[16px]"
                    />
                  ))}
                </div>
              ) : (
                <CodeBlock
                  filename={`${activeItem.name}.json`}
                  copyLabel={t('registry.copyCmd')}
                  copiedLabel={t('toast.copied')}
                  code={JSON.stringify(activeDetail ?? activeItem, null, 2)}
                  className="rounded-[16px]"
                />
              )}
            </TabsContent>

            {/* Tab 4: HIG Specification & Guardrails (Internal Scroll inside 580px) */}
            <TabsContent
              value="spec"
              data-ol-studio-panel="spec"
              className="ol-scroll-stable flex flex-col gap-4 pt-4 lg:h-[580px] lg:min-h-[580px] lg:max-h-[580px] lg:overflow-y-auto"
            >
              {activeSpec && (
                <>
                  <Alert
                    tone="info"
                    variant="soft"
                    title={`${t('registry.specDocLabel')}: ${activeSpec.specDoc}`}
                    description={isZh ? activeSpec.summaryZh : activeSpec.summaryEn}
                  />

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="ol-stage-matte flex flex-col gap-1.5 rounded-[16px] p-4">
                      <span className="text-xs font-medium text-fg">
                        {t('registry.specWhenToUse')}
                      </span>
                      <p className="m-0 text-xs leading-relaxed text-fg-muted">
                        {isZh ? activeSpec.whenToUseZh : activeSpec.whenToUseEn}
                      </p>
                    </div>

                    <div className="ol-stage-matte flex flex-col gap-1.5 rounded-[16px] p-4">
                      <span className="text-xs font-medium text-fg">{t('registry.specAvoid')}</span>
                      <p className="m-0 text-xs leading-relaxed text-fg-muted">
                        {isZh ? activeSpec.avoidZh : activeSpec.avoidEn}
                      </p>
                    </div>
                  </div>

                  <div className="ol-stage-matte flex flex-col gap-2 rounded-[16px] p-4">
                    <span className="text-xs font-medium text-fg">
                      {t('registry.specContracts')}
                    </span>
                    <ul className="m-0 flex list-disc flex-col gap-1.5 pl-4 text-xs leading-relaxed text-fg-muted">
                      {(isZh ? activeSpec.guardrailsZh : activeSpec.guardrailsEn).map((rule) => (
                        <li key={rule}>{rule}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      variant="subtle"
                      size="sm"
                      shape="pill"
                      onClick={() => void handleCopyPrompt()}
                    >
                      {promptCopied ? (
                        <Check className="size-3.5" aria-hidden="true" />
                      ) : (
                        <Sparkles className="size-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {promptCopied ? t('registry.copiedPrompt') : t('registry.copyPrompt')}
                      </span>
                    </Button>
                  </div>
                </>
              )}
            </TabsContent>
          </Tabs>
        </div>
      ) : (
        <div data-ol-studio-main="true" className="flex min-w-0 flex-1 flex-col gap-4 lg:h-[700px]">
          <h1 className="text-[28px] font-medium leading-[1.12] tracking-[-0.025em] text-fg sm:text-[34px]">
            {t('registry.h1')}
          </h1>
          <div className="ol-stage-matte flex flex-1 items-center justify-center rounded-[16px] p-8 text-xs text-fg-muted">
            {loadingManifest ? t('registry.loading') : t('registry.empty')}
          </div>
        </div>
      )}
    </div>
  );
}
