import {
  type AnchorHTMLAttributes,
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

export type AppRoute =
  | '/'
  | '/methodology'
  | '/workbench'
  | '/patterns'
  | '/registry'
  | '/benchmark';

const VALID_ROUTES = new Set<AppRoute>([
  '/',
  '/methodology',
  '/workbench',
  '/patterns',
  '/registry',
  '/benchmark',
]);

export function normalizeRoute(pathname: string): AppRoute {
  const cleaned = pathname.replace(/\/+$/, '') || '/';
  if (VALID_ROUTES.has(cleaned as AppRoute)) {
    return cleaned as AppRoute;
  }
  return '/';
}

interface NavigateOptions {
  search?: string;
}

interface RouterContextValue {
  route: AppRoute;
  search: string;
  navigate: (to: AppRoute, options?: NavigateOptions) => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

export function RouterProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? normalizeRoute(window.location.pathname) : '/',
  );
  const [search, setSearch] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.search : '',
  );

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizeRoute(window.location.pathname));
      setSearch(window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: AppRoute, options?: NavigateOptions) => {
    const normalized = normalizeRoute(to);
    const nextSearch = options?.search
      ? options.search.startsWith('?')
        ? options.search
        : `?${options.search}`
      : '';
    const nextUrl = `${normalized}${nextSearch}`;
    if (typeof window !== 'undefined') {
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (currentUrl !== nextUrl) {
        window.history.pushState(null, '', nextUrl);
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
    setRoute(normalized);
    setSearch(nextSearch);
  }, []);

  const value = useMemo(() => ({ route, search, navigate }), [route, search, navigate]);

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter must be used within RouterProvider');
  }
  return ctx;
}

export interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: AppRoute;
}

export function Link({ to, onClick, ...props }: LinkProps) {
  const { navigate, route } = useRouter();
  const active = route === to;

  return (
    <a
      href={to}
      aria-current={active ? 'page' : undefined}
      onClick={(event) => {
        onClick?.(event);
        if (
          event.defaultPrevented ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0
        ) {
          return;
        }
        event.preventDefault();
        navigate(to);
      }}
      {...props}
    />
  );
}
