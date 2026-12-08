import { Toast as BaseToast } from '@base-ui/react/toast';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type ToastTone = 'info' | 'success' | 'warning' | 'danger';

export interface ToastOptions {
  tone?: ToastTone;
  description?: string;
  duration?: number;
}

interface ToastData {
  tone?: ToastTone;
}

const toastManager = BaseToast.createToastManager<ToastData>();
const useToastManager = BaseToast.useToastManager;

export { useToastManager };

export function toast(message: string, options: ToastOptions = {}): string {
  const tone = options.tone ?? 'info';
  const timeout = options.duration ?? (tone === 'danger' ? 8000 : 4000);
  return toastManager.add({
    title: message,
    description: options.description,
    type: tone,
    timeout,
    priority: tone === 'danger' ? 'high' : 'low',
    data: { tone },
  });
}

export interface CopyTextOptions {
  secret?: boolean;
  failMessage?: string | null;
}

function tryExecCommandCopy(text: string): boolean {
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
  textarea.className = 'fixed top-0 left-0 h-px w-px opacity-0 pointer-events-none';

  host.appendChild(textarea);
  try {
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    textarea.remove();
    prevFocus?.focus({ preventScroll: true });
  }
}

export async function copyText(
  text: string,
  doneMessage = 'Copied to clipboard',
  secretOrOptions: boolean | CopyTextOptions = false,
): Promise<boolean> {
  const secret =
    typeof secretOrOptions === 'boolean' ? secretOrOptions : (secretOrOptions.secret ?? false);
  const failMessage =
    typeof secretOrOptions === 'boolean'
      ? 'Failed to copy to clipboard'
      : secretOrOptions.failMessage === undefined
        ? 'Failed to copy to clipboard'
        : secretOrOptions.failMessage;

  let copied = false;
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      copied = false;
    }
  }

  if (!copied) {
    copied = tryExecCommandCopy(text);
  }

  if (copied) {
    toast(doneMessage, { tone: 'success' });
    if (secret && typeof window !== 'undefined') {
      window.setTimeout(() => {
        if (navigator.clipboard?.readText && navigator.clipboard?.writeText) {
          void navigator.clipboard
            .readText()
            .then((cur) => {
              if (cur === text) {
                return navigator.clipboard.writeText('');
              }
              return undefined;
            })
            .catch(() => undefined);
        }
      }, 30_000);
    }
    return true;
  }

  if (failMessage !== null) {
    toast(failMessage, { tone: 'danger' });
  }
  return false;
}

function ToneIcon({ tone }: { tone: ToastTone }) {
  switch (tone) {
    case 'success':
      return <CheckCircle2 className="size-4 shrink-0 text-success-solid" aria-hidden="true" />;
    case 'warning':
      return <AlertTriangle className="size-4 shrink-0 text-warning-solid" aria-hidden="true" />;
    case 'danger':
      return <AlertCircle className="size-4 shrink-0 text-danger-solid" aria-hidden="true" />;
    default:
      return <Info className="size-4 shrink-0 text-accent-solid" aria-hidden="true" />;
  }
}

type ToastSwipeDirection = ComponentPropsWithoutRef<typeof BaseToast.Root>['swipeDirection'];

const DEFAULT_TOAST_SWIPE_DIRECTION: ToastSwipeDirection = ['right', 'down'];

function ToastViewportList({
  closeLabel,
  viewportLabel,
  swipeDirection,
}: {
  closeLabel: string;
  viewportLabel: string;
  swipeDirection: ToastSwipeDirection;
}) {
  const { toasts } = BaseToast.useToastManager();

  return (
    <BaseToast.Portal>
      <BaseToast.Viewport
        aria-live="polite"
        aria-label={viewportLabel}
        className="fixed right-5 bottom-5 z-[var(--ol-z-toast)] flex w-full max-w-sm flex-col gap-2.5 outline-none max-sm:right-3 max-sm:left-3 max-sm:w-auto max-sm:max-w-none"
      >
        {toasts.map((item) => {
          const tone = ((item.data as ToastData | undefined)?.tone ??
            (item.type as ToastTone | undefined) ??
            'info') as ToastTone;
          return (
            <BaseToast.Root
              key={item.id}
              toast={item}
              swipeDirection={swipeDirection}
              data-tone={tone}
              role="status"
              className={cn(
                'ol-glass-regular ol-toast-card flex items-start gap-2.5 rounded-container p-3.5 text-sm text-fg select-none',
                'data-[limited]:hidden',
              )}
            >
              <div className="mt-0.5 shrink-0">
                <ToneIcon tone={tone} />
              </div>
              <BaseToast.Content className="flex min-w-0 flex-1 flex-col gap-0.5">
                {item.title && (
                  <BaseToast.Title className="font-medium leading-snug tracking-[-0.01em] text-fg">
                    {item.title}
                  </BaseToast.Title>
                )}
                {item.description && (
                  <BaseToast.Description className="text-xs leading-relaxed text-fg-muted">
                    {item.description}
                  </BaseToast.Description>
                )}
              </BaseToast.Content>
              <BaseToast.Close
                aria-label={closeLabel}
                className="ol-hit-expand inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-fg-subtle transition-colors duration-[var(--ol-duration-fast)] ease-standard hover:bg-fill-hover hover:text-fg cursor-pointer"
              >
                <X className="size-3.5" aria-hidden="true" />
              </BaseToast.Close>
            </BaseToast.Root>
          );
        })}
      </BaseToast.Viewport>
    </BaseToast.Portal>
  );
}

export interface ToasterProps {
  children?: ReactNode;
  limit?: number;
  closeLabel?: string;
  viewportLabel?: string;
  swipeDirection?: ToastSwipeDirection;
}

export function Toaster({
  children,
  limit = 4,
  closeLabel = 'Dismiss notification',
  viewportLabel = 'Notifications',
  swipeDirection = DEFAULT_TOAST_SWIPE_DIRECTION,
}: ToasterProps) {
  return (
    <BaseToast.Provider toastManager={toastManager} limit={limit}>
      {children}
      <ToastViewportList
        closeLabel={closeLabel}
        viewportLabel={viewportLabel}
        swipeDirection={swipeDirection}
      />
    </BaseToast.Provider>
  );
}
