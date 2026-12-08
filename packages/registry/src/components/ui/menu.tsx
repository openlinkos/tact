import { Menu as BaseMenu } from '@base-ui/react/menu';
import { Check, ChevronRight } from 'lucide-react';
import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/utils';

type MenuPositionerProps = ComponentPropsWithoutRef<typeof BaseMenu.Positioner>;

const DEFAULT_MENU_COLLISION_AVOIDANCE: MenuPositionerProps['collisionAvoidance'] = {
  side: 'flip',
  align: 'shift',
};

export const Menu = BaseMenu.Root;
export const MenuGroup = BaseMenu.Group;
export const MenuRadioGroup = BaseMenu.RadioGroup;
export const MenuSub = BaseMenu.SubmenuRoot;

export type MenuTriggerProps = Omit<
  ComponentPropsWithoutRef<typeof BaseMenu.Trigger>,
  'className'
> & {
  className?: string;
};

export function MenuTrigger({ className, ...props }: MenuTriggerProps) {
  return (
    <BaseMenu.Trigger
      className={cn(
        'ol-overlay-trigger transition-[background-color,border-color,color] duration-[var(--ol-duration-fast)] ease-standard',
        className,
      )}
      {...props}
    />
  );
}

export function MenuGroupLabel({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseMenu.GroupLabel>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseMenu.GroupLabel
      className={cn(
        'px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-fg-subtle',
        className,
      )}
      {...props}
    />
  );
}

export function MenuSeparator({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseMenu.Separator>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseMenu.Separator className={cn('my-1.5 h-px bg-border-subtle', className)} {...props} />
  );
}

export function MenuShortcut({ className, ...props }: ComponentPropsWithoutRef<'span'>) {
  return (
    <span
      className={cn(
        'ms-auto ps-3 font-mono text-[11px] tracking-normal text-fg-subtle tabular-nums',
        className,
      )}
      {...props}
    />
  );
}

export interface MenuContentProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseMenu.Popup>, 'className'> {
  side?: MenuPositionerProps['side'];
  align?: MenuPositionerProps['align'];
  sideOffset?: MenuPositionerProps['sideOffset'];
  alignOffset?: MenuPositionerProps['alignOffset'];
  collisionPadding?: MenuPositionerProps['collisionPadding'];
  collisionBoundary?: MenuPositionerProps['collisionBoundary'];
  collisionAvoidance?: MenuPositionerProps['collisionAvoidance'];
  sticky?: boolean;
  className?: string;
}

export function MenuContent({
  side = 'bottom',
  align = 'start',
  sideOffset = 6,
  alignOffset = 0,
  collisionPadding = 12,
  collisionBoundary,
  collisionAvoidance = DEFAULT_MENU_COLLISION_AVOIDANCE,
  sticky,
  className,
  children,
  ...props
}: MenuContentProps) {
  return (
    <BaseMenu.Portal>
      <BaseMenu.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        collisionBoundary={collisionBoundary}
        collisionAvoidance={collisionAvoidance}
        sticky={sticky}
        className="z-[var(--ol-z-dropdown)] outline-none"
      >
        <BaseMenu.Popup
          data-ol-radius="lg"
          data-ol-inset="1-5"
          className={cn(
            'ol-floating-surface ol-menu-popup ol-concentric-parent max-h-[min(24rem,var(--available-height))] min-w-48 overflow-y-auto overscroll-contain p-1.5 text-sm text-fg outline-none',
            'origin-[var(--transform-origin)] transition-[transform,opacity] duration-[var(--ol-duration-normal)] ease-enter',
            'data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0',
            className,
          )}
          {...props}
        >
          {children}
        </BaseMenu.Popup>
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  );
}

export function MenuSubContent({
  side = 'right',
  align = 'start',
  sideOffset = 4,
  alignOffset = -4,
  collisionPadding = 12,
  collisionAvoidance = DEFAULT_MENU_COLLISION_AVOIDANCE,
  ...props
}: MenuContentProps) {
  return (
    <MenuContent
      side={side}
      align={align}
      sideOffset={sideOffset}
      alignOffset={alignOffset}
      collisionPadding={collisionPadding}
      collisionAvoidance={collisionAvoidance}
      {...props}
    />
  );
}

const ITEM_BASE =
  'ol-concentric-child flex w-full items-center gap-2 px-2.5 py-1.5 text-sm outline-none select-none cursor-pointer transition-colors duration-[var(--ol-duration-instant)] ease-standard data-[disabled]:pointer-events-none data-[disabled]:opacity-45';

export interface MenuItemProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseMenu.Item>, 'className'> {
  variant?: 'default' | 'danger';
  className?: string;
}

export function MenuItem({ variant = 'default', className, ...props }: MenuItemProps) {
  return (
    <BaseMenu.Item
      className={cn(
        ITEM_BASE,
        variant === 'danger'
          ? 'text-danger-text data-[highlighted]:bg-danger-bg data-[highlighted]:text-danger-text-strong'
          : 'text-fg data-[highlighted]:bg-fill-hover',
        className,
      )}
      {...props}
    />
  );
}

export function MenuCheckboxItem({
  className,
  children,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseMenu.CheckboxItem>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseMenu.CheckboxItem
      className={cn(ITEM_BASE, 'text-fg data-[highlighted]:bg-fill-hover', className)}
      {...props}
    >
      <BaseMenu.CheckboxItemIndicator className="inline-flex size-4 shrink-0 items-center justify-center text-accent-text">
        <Check className="size-3.5" aria-hidden="true" />
      </BaseMenu.CheckboxItemIndicator>
      <span className="flex-1">{children}</span>
    </BaseMenu.CheckboxItem>
  );
}

export function MenuRadioItem({
  className,
  children,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseMenu.RadioItem>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseMenu.RadioItem
      className={cn(ITEM_BASE, 'text-fg data-[highlighted]:bg-fill-hover', className)}
      {...props}
    >
      <BaseMenu.RadioItemIndicator className="inline-flex size-4 shrink-0 items-center justify-center text-accent-text">
        <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      </BaseMenu.RadioItemIndicator>
      <span className="flex-1">{children}</span>
    </BaseMenu.RadioItem>
  );
}

export function MenuSubTrigger({
  openOnHover = true,
  delay = 60,
  closeDelay = 120,
  className,
  children,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseMenu.SubmenuTrigger>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseMenu.SubmenuTrigger
      openOnHover={openOnHover}
      delay={delay}
      closeDelay={closeDelay}
      className={cn(
        ITEM_BASE,
        'justify-between text-fg data-[highlighted]:bg-fill-hover data-[popup-open]:bg-fill-hover',
        className,
      )}
      {...props}
    >
      <span>{children}</span>
      <ChevronRight className="size-3.5 text-fg-subtle" aria-hidden="true" />
    </BaseMenu.SubmenuTrigger>
  );
}
