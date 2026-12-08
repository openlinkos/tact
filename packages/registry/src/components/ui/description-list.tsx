import { Check, Copy } from 'lucide-react';
import {
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { cn } from '@/lib/utils';

export type DescriptionListLayout = 'stacked' | 'horizontal' | 'grid';
export type DescriptionListSize = 'sm' | 'md';

interface DescriptionListContextValue {
  layout: DescriptionListLayout;
  size: DescriptionListSize;
  divided: boolean;
}

const DescriptionListContext = createContext<DescriptionListContextValue>({
  layout: 'horizontal',
  size: 'md',
  divided: true,
});

function fallbackCopyText(text: string): boolean {
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function') {
    return false;
  }
  const host = document.body;
  if (!host) return false;
  const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.setAttribute('aria-hidden', 'true');
  textarea.tabIndex = -1;
  textarea.className = 'fixed top-0 start-0 h-px w-px opacity-0 pointer-events-none';
  host.appendChild(textarea);
  try {
    textarea.focus({ preventScroll: true });
    textarea.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    textarea.remove();
    prevFocus?.focus({ preventScroll: true });
  }
}

async function copyString(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return fallbackCopyText(text);
    }
  }
  return fallbackCopyText(text);
}

export interface DescriptionListProps extends HTMLAttributes<HTMLDListElement> {
  layout?: DescriptionListLayout;
  size?: DescriptionListSize;
  divided?: boolean;
}

export function DescriptionList({
  layout = 'horizontal',
  size = 'md',
  divided = true,
  className,
  children,
  ...props
}: DescriptionListProps) {
  return (
    <DescriptionListContext.Provider value={{ layout, size, divided }}>
      <dl
        data-layout={layout}
        className={cn(
          '@container/dl m-0',
          layout === 'grid'
            ? 'grid grid-cols-1 gap-x-6 gap-y-4 @md/dl:grid-cols-2'
            : 'flex flex-col',
          layout !== 'grid' && divided && 'divide-y divide-border',
          layout !== 'grid' && !divided && (size === 'sm' ? 'gap-2.5' : 'gap-3.5'),
          className,
        )}
        {...props}
      >
        {children}
      </dl>
    </DescriptionListContext.Provider>
  );
}

export interface DescriptionItemProps extends HTMLAttributes<HTMLDivElement> {
  term: ReactNode;
  value?: ReactNode;
  mono?: boolean;
  copyable?: boolean;
  copyValue?: string;
  copyLabel?: string;
  copiedLabel?: string;
}

export function DescriptionItem({
  term,
  value,
  mono = false,
  copyable = false,
  copyValue,
  copyLabel = 'Copy value',
  copiedLabel = 'Copied',
  className,
  children,
  ...props
}: DescriptionItemProps) {
  const { layout, size, divided } = useContext(DescriptionListContext);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const content = children ?? value;
  const resolvedCopyText =
    copyValue ??
    (typeof content === 'string' || typeof content === 'number' ? String(content) : '');

  const handleCopy = useCallback(async () => {
    if (!resolvedCopyText) return;
    const ok = await copyString(resolvedCopyText);
    if (!ok) return;
    setCopied(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      timerRef.current = null;
    }, 1800);
  }, [resolvedCopyText]);

  const paddingClass =
    layout !== 'grid' && divided
      ? size === 'sm'
        ? 'py-2 first:pt-0 last:pb-0'
        : 'py-3 first:pt-0 last:pb-0'
      : '';

  return (
    <div
      className={cn(
        'text-start',
        layout === 'horizontal'
          ? 'grid grid-cols-1 gap-1 @sm/dl:grid-cols-[minmax(8rem,12rem)_minmax(0,1fr)] @sm/dl:items-baseline @sm/dl:gap-4'
          : 'flex flex-col gap-1',
        paddingClass,
        className,
      )}
      {...props}
    >
      <dt className="text-xs font-medium text-fg-muted">{term}</dt>
      <dd className="m-0 flex min-w-0 items-center gap-2 text-sm text-fg">
        <span className={cn('min-w-0 flex-1 break-words', mono && 'ol-tabular font-mono text-xs')}>
          {mono ? <bdi dir="ltr">{content}</bdi> : content}
        </span>
        {copyable && resolvedCopyText && (
          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label={copied ? copiedLabel : copyLabel}
            className={cn(
              'ol-hit-expand ms-auto inline-flex size-6 shrink-0 items-center justify-center rounded-sm cursor-pointer',
              'transition-colors duration-[var(--ol-duration-fast)] ease-standard',
              copied ? 'text-success-text' : 'text-fg-subtle hover:bg-fill-hover hover:text-fg',
            )}
          >
            {copied ? (
              <Check aria-hidden="true" className="size-3.5" />
            ) : (
              <Copy aria-hidden="true" className="size-3.5" />
            )}
          </button>
        )}
        {copyable && (
          <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
            {copied ? `${copiedLabel} to clipboard` : ''}
          </span>
        )}
      </dd>
    </div>
  );
}

export function DescriptionTerm({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <dt className={cn('text-xs font-medium text-fg-muted', className)} {...props} />;
}

export function DescriptionDetails({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <dd className={cn('m-0 text-sm text-fg', className)} {...props} />;
}
