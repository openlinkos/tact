import { Drawer as BaseDrawer } from '@base-ui/react/drawer';
import { X } from 'lucide-react';
import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/utils';

export type DrawerProps = ComponentPropsWithoutRef<typeof BaseDrawer.Root>;

export function Drawer({ swipeDirection = 'right', ...props }: DrawerProps) {
  return <BaseDrawer.Root swipeDirection={swipeDirection} {...props} />;
}

export const DrawerTrigger = BaseDrawer.Trigger;
export const DrawerPortal = BaseDrawer.Portal;
export const DrawerClose = BaseDrawer.Close;

export function DrawerBackdrop({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseDrawer.Backdrop>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseDrawer.Backdrop
      className={cn(
        'fixed inset-0 z-[var(--ol-z-overlay)] bg-overlay backdrop-blur-[2px] transition-opacity duration-[var(--ol-duration-slow)] ease-standard data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
        className,
      )}
      {...props}
    />
  );
}

export function DrawerViewport({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseDrawer.Viewport>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseDrawer.Viewport
      className={cn('fixed inset-0 z-[var(--ol-z-overlay)] flex justify-end sm:p-2.5', className)}
      {...props}
    />
  );
}

export type DrawerSize = 'sm' | 'md' | 'lg' | 'wide';

const DRAWER_SIZE_CLASSES: Record<DrawerSize, string> = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-xl',
  wide: 'sm:max-w-2xl',
};

export interface DrawerPopupProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseDrawer.Popup>, 'className'> {
  size?: DrawerSize;
  showCloseButton?: boolean;
  closeLabel?: string;
  className?: string;
}

export function DrawerPopup({
  size = 'md',
  showCloseButton = true,
  closeLabel = 'Close drawer',
  className,
  children,
  ...props
}: DrawerPopupProps) {
  return (
    <BaseDrawer.Popup
      className={cn(
        'ol-glass-thick relative flex h-full w-full flex-col overflow-hidden text-fg outline-none sm:rounded-overlay',
        'transition-transform duration-[var(--ol-duration-slow)] ease-enter data-[starting-style]:translate-x-full data-[ending-style]:translate-x-full',
        DRAWER_SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      <BaseDrawer.Content className="flex min-h-0 flex-1 flex-col">{children}</BaseDrawer.Content>
      {showCloseButton && (
        <BaseDrawer.Close
          aria-label={closeLabel}
          className="ol-hit-expand absolute top-4 end-4 inline-flex size-7 items-center justify-center rounded-control text-fg-subtle transition-colors duration-[var(--ol-duration-fast)] ease-standard hover:bg-fill-subtle hover:text-fg cursor-pointer"
        >
          <X className="size-4" aria-hidden="true" />
        </BaseDrawer.Close>
      )}
    </BaseDrawer.Popup>
  );
}

export function DrawerContent({ children, ...props }: DrawerPopupProps) {
  return (
    <DrawerPortal>
      <DrawerBackdrop />
      <DrawerViewport>
        <DrawerPopup {...props}>{children}</DrawerPopup>
      </DrawerViewport>
    </DrawerPortal>
  );
}

export function DrawerHeader({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      className={cn(
        'flex shrink-0 flex-col gap-1 border-b border-border-subtle px-6 pt-5 pb-4 pe-12',
        className,
      )}
      {...props}
    />
  );
}

export function DrawerTitle({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseDrawer.Title>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseDrawer.Title
      className={cn('text-base font-semibold tracking-tight text-fg', className)}
      {...props}
    />
  );
}

export function DrawerDescription({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseDrawer.Description>, 'className'> & {
  className?: string;
}) {
  return <BaseDrawer.Description className={cn('text-sm text-fg-muted', className)} {...props} />;
}

export function DrawerBody({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return <div className={cn('min-h-0 flex-1 overflow-y-auto px-6 py-5', className)} {...props} />;
}

export function DrawerFooter({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      className={cn(
        'flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border-subtle bg-bg-subtle/35 px-6 py-3.5',
        className,
      )}
      {...props}
    />
  );
}
