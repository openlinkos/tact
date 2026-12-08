import { lazy, Suspense } from 'react';
import { RouterProvider, useRouter } from '@/lib/router';

// Route-level code splitting keeps cold-load bundles lean & eliminates startup Long Tasks
const OpticalBenchmark = lazy(() =>
  import('@/benchmark/OpticalBenchmark').then((m) => ({ default: m.OpticalBenchmark })),
);
const ClassicShowcaseShell = lazy(() =>
  import('@/ClassicShowcaseShell').then((m) => ({ default: m.ClassicShowcaseShell })),
);

function RouteSwitch() {
  const { route } = useRouter();
  if (route === '/benchmark') {
    return (
      <Suspense fallback={null}>
        <OpticalBenchmark />
      </Suspense>
    );
  }
  return (
    <Suspense fallback={null}>
      <ClassicShowcaseShell route={route} />
    </Suspense>
  );
}

export function App() {
  return (
    <RouterProvider>
      <RouteSwitch />
    </RouterProvider>
  );
}
