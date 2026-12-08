import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import {
  Children,
  type ComponentPropsWithoutRef,
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/utils';

type TooltipPositionerProps = ComponentPropsWithoutRef<typeof BaseTooltip.Positioner>;

const DEFAULT_TOOLTIP_COLLISION_AVOIDANCE: TooltipPositionerProps['collisionAvoidance'] = {
  side: 'flip',
  align: 'shift',
};

export const TooltipProvider = BaseTooltip.Provider;
export const Tooltip = BaseTooltip.Root;

export type TooltipTriggerProps = Omit<
  ComponentPropsWithoutRef<typeof BaseTooltip.Trigger>,
  'className'
> & {
  className?: string;
};

export function TooltipTrigger({ className, ...props }: TooltipTriggerProps) {
  return <BaseTooltip.Trigger className={cn('ol-overlay-trigger', className)} {...props} />;
}

export interface TooltipArrowProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseTooltip.Arrow>, 'className'> {
  className?: string;
}

export function TooltipArrow({ className, children, ...props }: TooltipArrowProps) {
  return (
    <BaseTooltip.Arrow className={cn('ol-tooltip-arrow', className)} {...props}>
      {children ?? (
        <svg
          width="12"
          height="6"
          viewBox="0 0 12 6"
          aria-hidden="true"
          className="block size-full overflow-visible"
        >
          <path
            className="ol-tooltip-arrow-fill"
            d="M 0.5 6 L 5.3 1.2 C 5.68 0.82 6.32 0.82 6.7 1.2 L 11.5 6 Z"
          />
          <path
            className="ol-tooltip-arrow-stroke"
            d="M 0.5 6 L 5.3 1.2 C 5.68 0.82 6.32 0.82 6.7 1.2 L 11.5 6"
          />
        </svg>
      )}
    </BaseTooltip.Arrow>
  );
}

function containsTooltipArrow(nodes: ReactNode): boolean {
  for (const child of Children.toArray(nodes)) {
    if (!isValidElement<{ children?: ReactNode }>(child)) continue;
    if (child.type === TooltipArrow || child.type === BaseTooltip.Arrow) {
      return true;
    }
    if (child.type === Fragment && containsTooltipArrow(child.props.children)) {
      return true;
    }
  }
  return false;
}

export interface TooltipContentProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseTooltip.Popup>, 'className'> {
  side?: TooltipPositionerProps['side'];
  align?: TooltipPositionerProps['align'];
  sideOffset?: TooltipPositionerProps['sideOffset'];
  alignOffset?: TooltipPositionerProps['alignOffset'];
  collisionPadding?: TooltipPositionerProps['collisionPadding'];
  collisionBoundary?: TooltipPositionerProps['collisionBoundary'];
  collisionAvoidance?: TooltipPositionerProps['collisionAvoidance'];
  arrowPadding?: number;
  /**
   * Renders a crisp 1px hairline directional caret anchoring the tooltip to its trigger.
   * @default true
   */
  showArrow?: boolean;
  className?: string;
}

export function TooltipContent({
  side = 'top',
  align = 'center',
  sideOffset = 8,
  alignOffset = 0,
  collisionPadding = 12,
  collisionBoundary,
  collisionAvoidance = DEFAULT_TOOLTIP_COLLISION_AVOIDANCE,
  arrowPadding = 8,
  showArrow = true,
  className,
  children,
  ...props
}: TooltipContentProps) {
  const hasExplicitArrow = showArrow && containsTooltipArrow(children);

  return (
    <BaseTooltip.Portal>
      <BaseTooltip.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        collisionBoundary={collisionBoundary}
        collisionAvoidance={collisionAvoidance}
        arrowPadding={arrowPadding}
        className="z-[var(--ol-z-dropdown)] pointer-events-none outline-none"
      >
        <BaseTooltip.Popup
          className={cn(
            'ol-floating-surface ol-tooltip-popup max-w-[min(20rem,var(--available-width))] rounded-full px-3 py-1.5 text-xs font-medium tracking-[-0.005em] text-fg',
            'origin-[var(--transform-origin)] transition-[transform,opacity] duration-[var(--ol-duration-fast)] ease-spring',
            'data-[instant]:transition-none data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0',
            className,
          )}
          {...props}
        >
          {showArrow && !hasExplicitArrow && <TooltipArrow />}
          {children}
        </BaseTooltip.Popup>
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  );
}

export interface SimpleTooltipProps {
  content: ReactNode;
  side?: TooltipPositionerProps['side'];
  align?: TooltipPositionerProps['align'];
  sideOffset?: TooltipPositionerProps['sideOffset'];
  showArrow?: boolean;
  children: ReactElement;
}

export function SimpleTooltip({
  content,
  side = 'top',
  align = 'center',
  sideOffset = 8,
  showArrow = true,
  children,
}: SimpleTooltipProps) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side={side} align={align} sideOffset={sideOffset} showArrow={showArrow}>
        {content}
      </TooltipContent>
    </Tooltip>
  );
}
