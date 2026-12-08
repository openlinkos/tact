import { AlertDialog as BaseAlertDialog } from '@base-ui/react/alert-dialog';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { AlertCircle, X } from 'lucide-react';
import {
  Children,
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  isValidElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export const Dialog = BaseDialog.Root;
export const DialogTrigger = BaseDialog.Trigger;
export const DialogPortal = BaseDialog.Portal;
export const DialogClose = BaseDialog.Close;

export type DialogSize = 'sm' | 'md' | 'lg';

const DIALOG_SIZE_CLASSES: Record<DialogSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
};

const BACKDROP_CLASSES =
  'fixed inset-0 z-[var(--ol-z-overlay)] bg-overlay backdrop-blur-[2px] transition-opacity duration-[180ms] ease-enter data-[starting-style]:opacity-0 data-[ending-style]:duration-[140ms] data-[ending-style]:ease-exit data-[ending-style]:opacity-0';

const VIEWPORT_CLASSES =
  'fixed inset-0 z-[var(--ol-z-overlay)] flex items-center justify-center p-4 max-sm:items-end max-sm:p-0';

const POPUP_MOTION_CLASSES =
  'ol-glass-thick ol-overlay-enter relative flex max-h-[min(85dvh,720px)] w-full flex-col rounded-overlay p-6 text-fg outline-none transition-[transform,opacity] duration-[220ms] ease-enter data-[starting-style]:scale-[0.96] data-[starting-style]:opacity-0 data-[ending-style]:duration-[150ms] data-[ending-style]:ease-exit data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 max-sm:max-h-[90dvh] max-sm:max-w-none max-sm:rounded-t-overlay max-sm:rounded-b-none max-sm:px-5 max-sm:pt-3 max-sm:pb-[max(1.5rem,env(safe-area-inset-bottom))] max-sm:data-[starting-style]:scale-100 max-sm:data-[starting-style]:translate-y-full max-sm:data-[ending-style]:scale-100 max-sm:data-[ending-style]:translate-y-full';

export function DialogBackdrop({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseDialog.Backdrop>, 'className'> & {
  className?: string;
}) {
  return <BaseDialog.Backdrop className={cn(BACKDROP_CLASSES, className)} {...props} />;
}

export function DialogViewport({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseDialog.Viewport>, 'className'> & {
  className?: string;
}) {
  return <BaseDialog.Viewport className={cn(VIEWPORT_CLASSES, className)} {...props} />;
}

export interface DialogPopupProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseDialog.Popup>, 'className'> {
  size?: DialogSize;
  showCloseButton?: boolean;
  closeLabel?: string;
  className?: string;
}

export function DialogPopup({
  size = 'md',
  showCloseButton = true,
  closeLabel = 'Close dialog',
  className,
  children,
  ...props
}: DialogPopupProps) {
  return (
    <BaseDialog.Popup
      data-ol-layer="overlay"
      className={cn(POPUP_MOTION_CLASSES, DIALOG_SIZE_CLASSES[size], className)}
      {...props}
    >
      <span
        aria-hidden="true"
        className="mx-auto mb-3 hidden h-1 w-9 shrink-0 rounded-full bg-border-strong max-sm:block"
      />
      {children}
      {showCloseButton && (
        <BaseDialog.Close
          aria-label={closeLabel}
          className="ol-hit-expand absolute top-4 end-4 inline-flex size-7 items-center justify-center rounded-control text-fg-subtle transition-colors duration-[var(--ol-duration-fast)] ease-enter hover:bg-fill-subtle hover:text-fg cursor-pointer"
        >
          <X className="size-4" aria-hidden="true" />
        </BaseDialog.Close>
      )}
    </BaseDialog.Popup>
  );
}

export function DialogContent({ children, ...props }: DialogPopupProps) {
  return (
    <DialogPortal>
      <DialogBackdrop />
      <DialogViewport>
        <DialogPopup {...props}>{children}</DialogPopup>
      </DialogViewport>
    </DialogPortal>
  );
}

export interface DialogHeaderProps extends ComponentPropsWithoutRef<'div'> {
  bordered?: boolean;
}

export function DialogHeader({ bordered = false, className, ...props }: DialogHeaderProps) {
  return (
    <div
      className={cn(
        'mb-4 flex shrink-0 flex-col gap-1 pe-8',
        bordered && 'border-b border-border-subtle pb-4',
        className,
      )}
      {...props}
    />
  );
}

export function DialogBody({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain', className)}
      {...props}
    />
  );
}

export function DialogTitle({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseDialog.Title>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseDialog.Title
      className={cn('text-base font-semibold tracking-tight text-fg', className)}
      {...props}
    />
  );
}

export function DialogDescription({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseDialog.Description>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseDialog.Description
      className={cn('text-sm leading-relaxed text-fg-muted', className)}
      {...props}
    />
  );
}

export interface DialogFooterProps extends ComponentPropsWithoutRef<'div'> {
  bordered?: boolean;
}

export function DialogFooter({ bordered = true, className, ...props }: DialogFooterProps) {
  return (
    <div
      className={cn(
        'mt-5 flex shrink-0 flex-wrap items-center justify-end gap-2 max-sm:flex-col-reverse max-sm:[&>*]:w-full',
        bordered && 'border-t border-border-subtle pt-4',
        className,
      )}
      {...props}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* AlertDialog (destructive / high-consequence confirmation on Base UI)       */
/* -------------------------------------------------------------------------- */

interface AlertDialogConfirmContextValue {
  confirmText?: string;
  typedText: string;
  setTypedText: (next: string) => void;
  confirmMatched: boolean;
}

const AlertDialogConfirmContext = createContext<AlertDialogConfirmContextValue>({
  confirmText: undefined,
  typedText: '',
  setTypedText: () => undefined,
  confirmMatched: true,
});

export const AlertDialog = BaseAlertDialog.Root;
export const AlertDialogTrigger = BaseAlertDialog.Trigger;
export const AlertDialogPortal = BaseAlertDialog.Portal;
export const AlertDialogClose = BaseAlertDialog.Close;

export function AlertDialogBackdrop({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseAlertDialog.Backdrop>, 'className'> & {
  className?: string;
}) {
  return <BaseAlertDialog.Backdrop className={cn(BACKDROP_CLASSES, className)} {...props} />;
}

export function AlertDialogViewport({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseAlertDialog.Viewport>, 'className'> & {
  className?: string;
}) {
  return <BaseAlertDialog.Viewport className={cn(VIEWPORT_CLASSES, className)} {...props} />;
}

export interface AlertDialogPopupProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseAlertDialog.Popup>, 'className'> {
  size?: DialogSize;
  /**
   * Optional exact string the user must type before `AlertDialogAction` unlocks.
   * Use for irreversible destructive operations (e.g. deleting a cluster or vault).
   */
  confirmText?: string;
  confirmTextLabel?: ReactNode;
  confirmTextPlaceholder?: string;
  className?: string;
}

function flattenChildren(nodes: ReactNode): ReactNode[] {
  const out: ReactNode[] = [];
  for (const child of Children.toArray(nodes)) {
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
      out.push(...flattenChildren(child.props.children));
    } else {
      out.push(child);
    }
  }
  return out;
}

export function AlertDialogPopup({
  size = 'sm',
  confirmText,
  confirmTextLabel,
  confirmTextPlaceholder,
  initialFocus,
  className,
  children,
  ...props
}: AlertDialogPopupProps) {
  const popupRef = useRef<HTMLDivElement | null>(null);
  const confirmInputId = useId();
  const [typedEntry, setTypedEntry] = useState<{ target?: string; value: string }>({
    target: confirmText,
    value: '',
  });
  const typedText = typedEntry.target === confirmText ? typedEntry.value : '';
  const setTypedText = useCallback(
    (next: string) => {
      setTypedEntry({ target: confirmText, value: next });
    },
    [confirmText],
  );

  const confirmMatched = !confirmText || typedText === confirmText;

  const ctxValue = useMemo<AlertDialogConfirmContextValue>(
    () => ({ confirmText, typedText, setTypedText, confirmMatched }),
    [confirmText, typedText, setTypedText, confirmMatched],
  );

  // Cancel-first initial focus guardrail: prevents accidental Enter/Space triggering destructive action.
  const defaultInitialFocus = useCallback(() => {
    const cancelBtn = popupRef.current?.querySelector<HTMLElement>(
      '[data-alert-dialog-cancel]:not([disabled])',
    );
    if (cancelBtn) return cancelBtn;
    return true;
  }, []);

  const resolvedInitialFocus = initialFocus !== undefined ? initialFocus : defaultInitialFocus;

  const confirmSlot = confirmText ? (
    <div className="mt-4 flex shrink-0 flex-col gap-1.5">
      <label htmlFor={confirmInputId} className="text-xs font-medium text-fg-muted select-none">
        {confirmTextLabel ?? (
          <>
            Type{' '}
            <code className="rounded-xs bg-fill px-1 py-0.5 font-mono text-fg">{confirmText}</code>{' '}
            to confirm
          </>
        )}
      </label>
      <input
        id={confirmInputId}
        type="text"
        autoComplete="off"
        spellCheck={false}
        value={typedText}
        onChange={(event) => setTypedText(event.target.value)}
        placeholder={confirmTextPlaceholder ?? confirmText}
        className="ol-control-input h-[var(--ol-size-control-md)] w-full rounded-control px-3 font-mono text-base sm:text-sm text-fg placeholder:text-fg-subtle"
      />
    </div>
  ) : null;

  // Insert the type-to-confirm input directly before AlertDialogFooter in both DOM & visual order.
  const renderedChildren = useMemo(() => {
    if (!confirmSlot) return children;
    const flat = flattenChildren(children);
    const footerIndex = flat.findIndex(
      (child) => isValidElement(child) && child.type === AlertDialogFooter,
    );
    if (footerIndex === -1) {
      return (
        <>
          {children}
          {confirmSlot}
        </>
      );
    }
    return (
      <>
        {flat.slice(0, footerIndex)}
        {confirmSlot}
        {flat.slice(footerIndex)}
      </>
    );
  }, [children, confirmSlot]);

  return (
    <AlertDialogConfirmContext.Provider value={ctxValue}>
      <BaseAlertDialog.Popup
        ref={popupRef}
        data-ol-layer="overlay"
        initialFocus={resolvedInitialFocus}
        className={cn(POPUP_MOTION_CLASSES, DIALOG_SIZE_CLASSES[size], className)}
        {...props}
      >
        <span
          aria-hidden="true"
          className="mx-auto mb-3 hidden h-1 w-9 shrink-0 rounded-full bg-border-strong max-sm:block"
        />
        {renderedChildren}
      </BaseAlertDialog.Popup>
    </AlertDialogConfirmContext.Provider>
  );
}

export function AlertDialogContent({ children, ...props }: AlertDialogPopupProps) {
  return (
    <AlertDialogPortal>
      <AlertDialogBackdrop />
      <AlertDialogViewport>
        <AlertDialogPopup {...props}>{children}</AlertDialogPopup>
      </AlertDialogViewport>
    </AlertDialogPortal>
  );
}

export function AlertDialogHeader({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return <div className={cn('mb-4 flex shrink-0 flex-col gap-1', className)} {...props} />;
}

export function AlertDialogBody({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain', className)}
      {...props}
    />
  );
}

export function AlertDialogTitle({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseAlertDialog.Title>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseAlertDialog.Title
      className={cn('text-base font-semibold tracking-tight text-fg', className)}
      {...props}
    />
  );
}

export function AlertDialogDescription({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseAlertDialog.Description>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseAlertDialog.Description
      className={cn('text-sm leading-relaxed text-fg-muted', className)}
      {...props}
    />
  );
}

export interface AlertDialogFooterProps extends ComponentPropsWithoutRef<'div'> {
  bordered?: boolean;
}

export function AlertDialogFooter({
  bordered = true,
  className,
  ...props
}: AlertDialogFooterProps) {
  return (
    <div
      className={cn(
        'mt-5 flex shrink-0 flex-wrap items-center justify-end gap-2 max-sm:flex-col-reverse max-sm:[&>*]:w-full',
        bordered && 'border-t border-border-subtle pt-4',
        className,
      )}
      {...props}
    />
  );
}

export function AlertDialogCancel({
  variant = 'secondary',
  size = 'md',
  loading = false,
  loadingText,
  disabled,
  className,
  children = 'Cancel',
  onClick,
  ...props
}: ButtonProps) {
  return (
    <BaseAlertDialog.Close
      data-alert-dialog-cancel=""
      disabled={Boolean(disabled || loading)}
      onClick={onClick}
      render={
        <Button
          variant={variant}
          size={size}
          loading={loading}
          loadingText={loadingText}
          disabled={disabled}
          className={className}
          {...props}
        />
      }
    >
      {children}
    </BaseAlertDialog.Close>
  );
}

export function AlertDialogAction({
  variant = 'danger',
  disabled,
  children = 'Confirm',
  ...props
}: ButtonProps) {
  const { confirmMatched } = useContext(AlertDialogConfirmContext);
  return (
    <Button variant={variant} disabled={Boolean(disabled || !confirmMatched)} {...props}>
      {children}
    </Button>
  );
}

/* -------------------------------------------------------------------------- */
/* useConfirm imperative hook backed by AlertDialog                           */
/* -------------------------------------------------------------------------- */

export interface ConfirmOptions {
  title: ReactNode;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  closeLabel?: string;
  danger?: boolean;
  /** Optional exact confirmation phrase required before unlocking the confirm action. */
  confirmText?: string;
  confirmTextLabel?: ReactNode;
  confirmTextPlaceholder?: string;
  onConfirm: () => Promise<void> | void;
}

export function useConfirm() {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [invocationKey, setInvocationKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typedConfirm, setTypedConfirm] = useState('');
  const resolverRef = useRef<((confirmed: boolean) => void) | null>(null);
  const invocationIdRef = useRef(0);
  const activeIdRef = useRef(0);
  const confirmInputId = useId();

  useEffect(() => {
    return () => {
      activeIdRef.current = 0;
      const pending = resolverRef.current;
      resolverRef.current = null;
      pending?.(false);
    };
  }, []);

  const confirm = useCallback((opts: ConfirmOptions): Promise<boolean> => {
    const prevResolve = resolverRef.current;
    resolverRef.current = null;
    prevResolve?.(false);

    invocationIdRef.current += 1;
    activeIdRef.current = invocationIdRef.current;

    setInvocationKey(invocationIdRef.current);
    setError(null);
    setBusy(false);
    setTypedConfirm('');
    setOptions(opts);
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  const closeWith = useCallback((confirmed: boolean) => {
    activeIdRef.current = 0;
    setOptions(null);
    setBusy(false);
    setError(null);
    setTypedConfirm('');
    const resolve = resolverRef.current;
    resolverRef.current = null;
    resolve?.(confirmed);
  }, []);

  const handleConfirm = useCallback(async () => {
    if (!options || busy) return;
    if (options.confirmText && typedConfirm !== options.confirmText) return;
    const callId = activeIdRef.current;
    setBusy(true);
    setError(null);
    try {
      await options.onConfirm();
      if (activeIdRef.current !== callId) return;
      closeWith(true);
    } catch (err) {
      if (activeIdRef.current !== callId) return;
      setBusy(false);
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [options, busy, typedConfirm, closeWith]);

  const isDanger = options?.danger ?? true;
  const confirmUnlocked = !options?.confirmText || typedConfirm === options.confirmText;

  const confirmDialog = options ? (
    <AlertDialog
      key={invocationKey}
      open={true}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !busy) {
          closeWith(false);
        }
      }}
    >
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>{options.title}</AlertDialogTitle>
          <AlertDialogDescription>{options.description}</AlertDialogDescription>
        </AlertDialogHeader>

        {options.confirmText && (
          <div className="mb-2 flex flex-col gap-1.5">
            <label
              htmlFor={confirmInputId}
              className="text-xs font-medium text-fg-muted select-none"
            >
              {options.confirmTextLabel ?? (
                <>
                  Type{' '}
                  <code className="rounded-xs bg-fill px-1 py-0.5 font-mono text-fg">
                    {options.confirmText}
                  </code>{' '}
                  to confirm
                </>
              )}
            </label>
            <input
              id={confirmInputId}
              type="text"
              autoComplete="off"
              spellCheck={false}
              disabled={busy}
              value={typedConfirm}
              onChange={(event) => setTypedConfirm(event.target.value)}
              placeholder={options.confirmTextPlaceholder ?? options.confirmText}
              className="ol-control-input h-[var(--ol-size-control-md)] w-full rounded-control px-3 font-mono text-base sm:text-sm text-fg placeholder:text-fg-subtle"
            />
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="ol-pill-danger mt-2 flex items-start gap-2 rounded-control border px-3 py-2 text-xs text-danger-text-strong"
          >
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>{options.cancelLabel ?? 'Cancel'}</AlertDialogCancel>
          <AlertDialogAction
            variant={isDanger ? 'danger' : 'primary'}
            disabled={!confirmUnlocked}
            loading={busy}
            onClick={() => void handleConfirm()}
          >
            {options.confirmLabel ?? 'Confirm'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ) : null;

  return { confirm, confirmDialog, busy };
}
