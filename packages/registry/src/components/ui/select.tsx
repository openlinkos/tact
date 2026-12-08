import { Select as BaseSelect } from '@base-ui/react/select';
import { Check, ChevronDown } from 'lucide-react';
import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/utils';

type SelectPositionerProps = ComponentPropsWithoutRef<typeof BaseSelect.Positioner>;

const DEFAULT_SELECT_COLLISION_AVOIDANCE: SelectPositionerProps['collisionAvoidance'] = {
  side: 'flip',
  align: 'shift',
  fallbackAxisSide: 'none',
};

export const Select = BaseSelect.Root;
export const SelectGroup = BaseSelect.Group;
export const SelectValue = BaseSelect.Value;

export function SelectLabel({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseSelect.Label>, 'className'> & {
  className?: string;
}) {
  return <BaseSelect.Label className={cn('text-xs font-medium text-fg', className)} {...props} />;
}

export function SelectGroupLabel({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseSelect.GroupLabel>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseSelect.GroupLabel
      className={cn(
        'px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-fg-subtle',
        className,
      )}
      {...props}
    />
  );
}

export function SelectSeparator({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseSelect.Separator>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseSelect.Separator className={cn('my-1 h-px bg-border-subtle', className)} {...props} />
  );
}

export function SelectTrigger({
  className,
  children,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseSelect.Trigger>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseSelect.Trigger
      className={cn(
        'ol-control-input ol-overlay-trigger group/select-trigger inline-flex h-9 min-w-32 items-center justify-between gap-2 rounded-full px-3.5 text-sm font-medium tracking-[-0.01em] text-fg',
        'transition-[background-color,box-shadow] duration-[var(--ol-duration-fast)] ease-standard cursor-pointer',
        'disabled:cursor-not-allowed disabled:opacity-45 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45 aria-disabled:cursor-not-allowed aria-disabled:opacity-45 data-[placeholder]:text-fg-subtle',
        className,
      )}
      {...props}
    >
      <span className="truncate">{children}</span>
      <BaseSelect.Icon className="shrink-0 text-fg-subtle transition-transform duration-[var(--ol-duration-fast)] ease-standard group-data-[popup-open]/select-trigger:rotate-180">
        <ChevronDown className="size-3.5" aria-hidden="true" />
      </BaseSelect.Icon>
    </BaseSelect.Trigger>
  );
}

export interface SelectContentProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseSelect.Popup>, 'className'> {
  side?: SelectPositionerProps['side'];
  align?: SelectPositionerProps['align'];
  sideOffset?: SelectPositionerProps['sideOffset'];
  alignOffset?: SelectPositionerProps['alignOffset'];
  collisionPadding?: SelectPositionerProps['collisionPadding'];
  collisionBoundary?: SelectPositionerProps['collisionBoundary'];
  collisionAvoidance?: SelectPositionerProps['collisionAvoidance'];
  alignItemWithTrigger?: boolean;
  className?: string;
}

export function SelectContent({
  side = 'bottom',
  align = 'start',
  sideOffset = 6,
  alignOffset = 0,
  collisionPadding = 12,
  collisionBoundary,
  collisionAvoidance = DEFAULT_SELECT_COLLISION_AVOIDANCE,
  alignItemWithTrigger = false,
  className,
  children,
  ...props
}: SelectContentProps) {
  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        collisionBoundary={collisionBoundary}
        collisionAvoidance={collisionAvoidance}
        alignItemWithTrigger={alignItemWithTrigger}
        className="z-[var(--ol-z-dropdown)] outline-none"
      >
        <BaseSelect.Popup
          data-ol-radius="lg"
          data-ol-inset="1-5"
          className={cn(
            'ol-glass-regular ol-select-popup ol-concentric-parent min-w-[var(--anchor-width)] max-w-[min(28rem,var(--available-width))] overflow-hidden p-1.5 text-sm text-fg outline-none',
            'origin-[var(--transform-origin)] transition-[transform,opacity] duration-[var(--ol-duration-normal)] ease-enter',
            'data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0',
            className,
          )}
          {...props}
        >
          <BaseSelect.List className="flex max-h-[min(18rem,var(--available-height))] flex-col gap-0.5 overflow-y-auto overscroll-contain outline-none">
            {children}
          </BaseSelect.List>
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  );
}

export function SelectItem({
  className,
  children,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseSelect.Item>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseSelect.Item
      className={cn(
        'ol-concentric-child flex w-full items-center justify-between gap-2.5 px-2.5 py-1.5 text-sm text-fg outline-none select-none cursor-pointer transition-colors duration-[var(--ol-duration-instant)] ease-standard',
        'data-[highlighted]:bg-fill-hover data-[selected]:font-medium data-[disabled]:pointer-events-none data-[disabled]:opacity-45',
        className,
      )}
      {...props}
    >
      <BaseSelect.ItemText className="truncate">{children}</BaseSelect.ItemText>
      <BaseSelect.ItemIndicator className="inline-flex size-4 shrink-0 items-center justify-center text-accent-text">
        <Check className="size-3.5" aria-hidden="true" />
      </BaseSelect.ItemIndicator>
    </BaseSelect.Item>
  );
}
