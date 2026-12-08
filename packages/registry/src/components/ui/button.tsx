import { Button as BaseButton } from '@base-ui/react/button';
import {
  Children,
  type ComponentPropsWithoutRef,
  Fragment,
  isValidElement,
  type ReactNode,
  useEffect,
} from 'react';
import { cn } from '@/lib/utils';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'subtle'
  | 'tinted'
  | 'soft'
  | 'ghost'
  | 'danger'
  | 'outline';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm' | 'icon-lg';
export type ButtonShape = 'pill' | 'control';

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  className?: string;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'ol-btn-primary active:scale-[0.98]',
  secondary: 'ol-btn-secondary active:scale-[0.98]',
  subtle: 'ol-btn-subtle active:scale-[0.98]',
  tinted: 'ol-btn-tinted active:scale-[0.98]',
  soft: 'ol-btn-tinted active:scale-[0.98]',
  outline:
    'bg-transparent text-fg border border-border-strong/60 hover:bg-fill-subtle active:bg-fill active:scale-[0.98]',
  ghost:
    'bg-transparent text-fg-muted hover:text-fg hover:bg-fill-subtle active:bg-fill active:scale-[0.98]',
  danger: 'ol-btn-danger active:scale-[0.98]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'h-7 px-2.5 text-xs gap-1.5',
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-9 px-4 text-sm gap-2',
  lg: 'h-10 px-5 text-sm gap-2',
  icon: 'size-9 p-0',
  'icon-sm': 'size-8 p-0',
  'icon-lg': 'size-10 p-0',
};

const SHAPE_CLASSES: Record<ButtonShape, string> = {
  pill: 'rounded-full',
  control: 'rounded-control',
};

const INNER_GAP_CLASSES: Record<ButtonSize, string> = {
  xs: 'gap-1.5',
  sm: 'gap-1.5',
  md: 'gap-2',
  lg: 'gap-2',
  icon: 'gap-0',
  'icon-sm': 'gap-0',
  'icon-lg': 'gap-0',
};

const LEADING_TRIM_CLASSES: Partial<Record<ButtonSize, string>> = {
  xs: 'ps-2',
  sm: 'ps-2.5',
  md: 'ps-3',
  lg: 'ps-4',
};

const TRAILING_TRIM_CLASSES: Partial<Record<ButtonSize, string>> = {
  xs: 'pe-2',
  sm: 'pe-2.5',
  md: 'pe-3',
  lg: 'pe-4',
};

const EXPLICIT_START_PADDING_RE = /\b(?:pl|ps|px|p)-/;
const EXPLICIT_END_PADDING_RE = /\b(?:pr|pe|px|p)-/;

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

function isTrimElement(node: ReactNode): boolean {
  if (!isValidElement(node)) return false;
  if (typeof node.type === 'string') {
    return node.type === 'svg';
  }
  return true;
}

function getOpticalTrimClasses(
  children: ReactNode,
  size: ButtonSize,
  callerClassName?: string,
): string[] {
  const leadClass = LEADING_TRIM_CLASSES[size];
  const trailClass = TRAILING_TRIM_CLASSES[size];
  if (!leadClass && !trailClass) return [];

  const meaningful = flattenChildren(children).filter(
    (child) =>
      child !== null &&
      child !== undefined &&
      typeof child !== 'boolean' &&
      !(typeof child === 'string' && child.trim() === ''),
  );

  if (meaningful.length < 2) return [];

  const trims: string[] = [];
  const hasExplicitStart = Boolean(
    callerClassName && EXPLICIT_START_PADDING_RE.test(callerClassName),
  );
  const hasExplicitEnd = Boolean(callerClassName && EXPLICIT_END_PADDING_RE.test(callerClassName));

  if (!hasExplicitStart && leadClass && isTrimElement(meaningful[0])) {
    trims.push(leadClass);
  }
  if (!hasExplicitEnd && trailClass && isTrimElement(meaningful[meaningful.length - 1])) {
    trims.push(trailClass);
  }
  return trims;
}

export function buttonVariants({
  variant = 'primary',
  size = 'md',
  shape = 'pill',
  className,
}: ButtonStyleOptions = {}): string {
  return cn(
    'ol-hit-expand relative inline-flex shrink-0 items-center justify-center leading-none font-medium tracking-[-0.01em] whitespace-nowrap select-none cursor-pointer',
    'transition-[transform,background-color,border-color,color,box-shadow] duration-[var(--ol-duration-fast)] ease-enter motion-reduce:active:scale-100',
    'disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none [&[aria-disabled="true"]:not([data-loading="true"])]:opacity-45 data-[loading=true]:cursor-wait',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    SHAPE_CLASSES[shape],
    className,
  );
}

export interface ButtonProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseButton>, 'className'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  loading?: boolean;
  /** Optional screen-reader announcement rendered while `loading` is true. */
  loadingText?: string;
  className?: string;
}

export function Button({
  variant = 'primary',
  size = 'md',
  shape = 'pill',
  loading = false,
  loadingText,
  disabled,
  focusableWhenDisabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const isIconOnly = size === 'icon' || size === 'icon-sm' || size === 'icon-lg';

  useEffect(() => {
    const nodeEnv = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env
      ?.NODE_ENV;
    if (
      nodeEnv === 'development' &&
      isIconOnly &&
      !props['aria-label'] &&
      !props['aria-labelledby'] &&
      !props.title
    ) {
      console.warn(
        'Icon-only Button requires an accessible name via `aria-label`, `aria-labelledby`, or `title`.',
      );
    }
  }, [isIconOnly, props['aria-label'], props['aria-labelledby'], props.title]);

  const delegatesChildrenToRender =
    props.render !== undefined &&
    (children === undefined || children === null || children === false);

  const trimSource = !delegatesChildrenToRender
    ? children
    : isValidElement<{ children?: ReactNode }>(props.render)
      ? props.render.props.children
      : undefined;

  const trimClasses = getOpticalTrimClasses(trimSource, size, className);
  const resolvedDisabled = Boolean(disabled || loading);
  const resolvedFocusableWhenDisabled = focusableWhenDisabled ?? (loading && !disabled);

  if (delegatesChildrenToRender) {
    return (
      <BaseButton
        type={type}
        disabled={resolvedDisabled}
        focusableWhenDisabled={resolvedFocusableWhenDisabled}
        aria-busy={loading || undefined}
        data-loading={loading ? 'true' : undefined}
        className={buttonVariants({ variant, size, shape, className: cn(trimClasses, className) })}
        {...props}
      />
    );
  }

  return (
    <BaseButton
      type={type}
      disabled={resolvedDisabled}
      focusableWhenDisabled={resolvedFocusableWhenDisabled}
      aria-busy={loading || undefined}
      data-loading={loading ? 'true' : undefined}
      className={buttonVariants({ variant, size, shape, className: cn(trimClasses, className) })}
      {...props}
    >
      <span className="inline-grid place-items-center">
        <span
          className={cn(
            'ol-btn-content [grid-area:1/1] inline-flex items-center justify-center',
            INNER_GAP_CLASSES[size],
            loading && 'invisible opacity-0',
          )}
        >
          {children}
        </span>
        {loading && (
          <span
            aria-hidden="true"
            className="ol-btn-spinner [grid-area:1/1] inline-flex items-center justify-center"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="size-3.5 ol-spin"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <circle cx="8" cy="8" r="6" opacity={0.25} />
              <path d="M14 8a6 6 0 0 0-6-6" strokeLinecap="round" />
            </svg>
          </span>
        )}
      </span>
      {loading && loadingText && (
        <span role="status" aria-live="polite" className="sr-only">
          {loadingText}
        </span>
      )}
    </BaseButton>
  );
}
