import { Popover as BasePopover } from '@base-ui/react/popover';
import {
  Children,
  type ComponentPropsWithoutRef,
  Fragment,
  isValidElement,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/utils';

type PopoverPositionerProps = ComponentPropsWithoutRef<typeof BasePopover.Positioner>;

const DEFAULT_POPOVER_COLLISION_AVOIDANCE: PopoverPositionerProps['collisionAvoidance'] = {
  side: 'flip',
  align: 'shift',
};

export const Popover = BasePopover.Root;
export const PopoverClose = BasePopover.Close;

export type PopoverTriggerProps = Omit<
  ComponentPropsWithoutRef<typeof BasePopover.Trigger>,
  'className'
> & {
  className?: string;
};

export function PopoverTrigger({ className, ...props }: PopoverTriggerProps) {
  return (
    <BasePopover.Trigger
      className={cn(
        'ol-overlay-trigger transition-[background-color,border-color,color] duration-[var(--ol-duration-fast)] ease-standard',
        className,
      )}
      {...props}
    />
  );
}

export interface PopoverArrowProps
  extends Omit<ComponentPropsWithoutRef<typeof BasePopover.Arrow>, 'className'> {
  className?: string;
}

export function PopoverArrow({ className, children, ...props }: PopoverArrowProps) {
  return (
    <BasePopover.Arrow className={cn('ol-popover-arrow', className)} {...props}>
      {children ?? (
        <svg
          width="16"
          height="8"
          viewBox="0 0 16 8"
          aria-hidden="true"
          className="block size-full overflow-visible"
        >
          <path
            className="ol-popover-arrow-fill"
            d="M 0.5 8 L 7.25 1.25 C 7.66 0.84 8.34 0.84 8.75 1.25 L 15.5 8 Z"
          />
          <path
            className="ol-popover-arrow-stroke"
            d="M 0.5 8 L 7.25 1.25 C 7.66 0.84 8.34 0.84 8.75 1.25 L 15.5 8"
          />
        </svg>
      )}
    </BasePopover.Arrow>
  );
}

export function PopoverHeader({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return <div className={cn('flex flex-col', className)} {...props} />;
}

export function PopoverTitle({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BasePopover.Title>, 'className'> & {
  className?: string;
}) {
  return (
    <BasePopover.Title
      className={cn('text-sm font-semibold tracking-[-0.01em] text-fg', className)}
      {...props}
    />
  );
}

export function PopoverDescription({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BasePopover.Description>, 'className'> & {
  className?: string;
}) {
  return (
    <BasePopover.Description
      className={cn('mt-1 text-xs leading-relaxed text-fg-muted', className)}
      {...props}
    />
  );
}

/**
 * Compact, right-aligned popover action row designed for restrained dismiss or
 * secondary controls (`size="sm"`). Reserve primary CTAs for transactional popovers.
 */
export function PopoverFooter({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      className={cn(
        'mt-3 flex items-center justify-end gap-1.5 pt-2.5 shadow-[inset_0_1px_0_var(--ol-color-gray-alpha-3)]',
        className,
      )}
      {...props}
    />
  );
}

function containsPopoverArrow(nodes: ReactNode): boolean {
  for (const child of Children.toArray(nodes)) {
    if (!isValidElement<{ children?: ReactNode }>(child)) continue;
    if (child.type === PopoverArrow || child.type === BasePopover.Arrow) {
      return true;
    }
    if (child.type === Fragment && containsPopoverArrow(child.props.children)) {
      return true;
    }
  }
  return false;
}

export interface PopoverContentProps
  extends Omit<ComponentPropsWithoutRef<typeof BasePopover.Popup>, 'className'> {
  side?: PopoverPositionerProps['side'];
  align?: PopoverPositionerProps['align'];
  sideOffset?: PopoverPositionerProps['sideOffset'];
  alignOffset?: PopoverPositionerProps['alignOffset'];
  collisionPadding?: PopoverPositionerProps['collisionPadding'];
  collisionBoundary?: PopoverPositionerProps['collisionBoundary'];
  collisionAvoidance?: PopoverPositionerProps['collisionAvoidance'];
  arrowPadding?: number;
  sticky?: boolean;
  /**
   * Renders a 1px hairline directional caret anchoring the popover to its trigger.
   * @default true
   */
  showArrow?: boolean;
  className?: string;
}

export function PopoverContent({
  side = 'bottom',
  align = 'start',
  sideOffset = 8,
  alignOffset = 0,
  collisionPadding = 12,
  collisionBoundary,
  collisionAvoidance = DEFAULT_POPOVER_COLLISION_AVOIDANCE,
  arrowPadding = 12,
  sticky,
  showArrow = true,
  className,
  children,
  ...props
}: PopoverContentProps) {
  const hasExplicitArrow = showArrow && containsPopoverArrow(children);

  return (
    <BasePopover.Portal>
      <BasePopover.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        collisionBoundary={collisionBoundary}
        collisionAvoidance={collisionAvoidance}
        arrowPadding={arrowPadding}
        sticky={sticky}
        className="z-[var(--ol-z-dropdown)] outline-none"
      >
        <BasePopover.Popup
          className={cn(
            'ol-floating-surface ol-popover-popup w-76 max-w-[min(22rem,var(--available-width))] p-4 text-sm text-fg outline-none',
            'origin-[var(--transform-origin)] transition-[transform,opacity] duration-[var(--ol-duration-normal)] ease-enter',
            'data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0',
            className,
          )}
          {...props}
        >
          {showArrow && !hasExplicitArrow && <PopoverArrow />}
          {children}
        </BasePopover.Popup>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}
