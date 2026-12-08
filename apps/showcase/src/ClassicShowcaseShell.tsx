import './showcase.css';
import { lazy, Suspense } from 'react';
import { AppShell } from '@/components/showcase/app-shell';
import { OpenLinkOSCSPProvider } from '@/components/ui/csp-provider';
import { Toaster } from '@/components/ui/toast';
import { I18nProvider, useI18n } from '@/lib/i18n';
import type { AppRoute } from '@/lib/router';

const OverviewPage = lazy(() =>
  import('@/pages/overview-page').then((m) => ({ default: m.OverviewPage })),
);
const MethodologyPage = lazy(() =>
  import('@/pages/methodology-page').then((m) => ({ default: m.MethodologyPage })),
);
const WorkbenchPage = lazy(() =>
  import('@/pages/workbench-page').then((m) => ({ default: m.WorkbenchPage })),
);
const PatternsPage = lazy(() =>
  import('@/pages/patterns-page').then((m) => ({ default: m.PatternsPage })),
);
const RegistryPage = lazy(() =>
  import('@/pages/registry-page').then((m) => ({ default: m.RegistryPage })),
);

function InnerShell({ route }: { route: AppRoute }) {
  const { t } = useI18n();
  let page = <OverviewPage />;
  switch (route) {
    case '/methodology':
      page = <MethodologyPage />;
      break;
    case '/workbench':
      page = <WorkbenchPage />;
      break;
    case '/patterns':
      page = <PatternsPage />;
      break;
    case '/registry':
      page = <RegistryPage />;
      break;
  }

  return (
    <OpenLinkOSCSPProvider disableStyleElements={true}>
      <Toaster closeLabel={t('toast.close')} viewportLabel={t('toast.viewport')}>
        <AppShell>
          <Suspense fallback={null}>{page}</Suspense>
        </AppShell>
      </Toaster>
    </OpenLinkOSCSPProvider>
  );
}

export function ClassicShowcaseShell({ route }: { route: AppRoute }) {
  return (
    <I18nProvider>
      <InnerShell route={route} />
    </I18nProvider>
  );
}
