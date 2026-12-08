import { NumberField as BaseNumberField } from '@base-ui/react/number-field';
import { Minus, Plus } from 'lucide-react';
import { type ComponentPropsWithoutRef, type ReactNode, useId } from 'react';
import { cn } from '@/lib/utils';

export const NumberFieldRoot = BaseNumberField.Root;
export const NumberFieldScrubArea = BaseNumberField.ScrubArea;
export const NumberFieldScrubAreaCursor = BaseNumberField.ScrubAreaCursor;

export interface NumberFieldGroupProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseNumberField.Group>, 'className'> {
  invalid?: boolean;
  className?: string;
}

export function NumberFieldGroup({ invalid = false, className, ...props }: NumberFieldGroupProps) {
  return (
    <BaseNumberField.Group
      data-invalid={invalid ? '' : undefined}
      className={cn(
        'ol-search-well inline-flex h-[var(--ol-size-control-md)] items-stretch overflow-hidden rounded-control text-fg',
        'data-[invalid]:border-danger-solid data-[disabled]:opacity-45',
        className,
      )}
      {...props}
    />
  );
}

export interface NumberFieldInputProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseNumberField.Input>, 'className'> {
  className?: string;
}

export function NumberFieldInput({ className, ...props }: NumberFieldInputProps) {
  return (
    <BaseNumberField.Input
      data-ol-focus-delegated=""
      className={cn(
        'ol-tabular min-w-14 flex-1 bg-transparent px-2.5 text-center font-mono text-base font-medium text-fg placeholder:text-fg-subtle sm:text-sm',
        'disabled:cursor-not-allowed',
        className,
      )}
      {...props}
    />
  );
}

export interface NumberFieldDecrementProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseNumberField.Decrement>, 'className'> {
  className?: string;
}

export function NumberFieldDecrement({ className, children, ...props }: NumberFieldDecrementProps) {
  return (
    <BaseNumberField.Decrement
      aria-label={props['aria-label'] ?? 'Decrease value'}
      className={cn(
        'inline-flex w-8 shrink-0 items-center justify-center border-e border-border text-fg-muted cursor-pointer select-none',
        'transition-colors duration-[var(--ol-duration-fast)] ease-standard hover:bg-fill-hover hover:text-fg active:bg-fill-active',
        'disabled:pointer-events-none disabled:opacity-40',
        className,
      )}
      {...props}
    >
      {children ?? <Minus className="size-3.5" aria-hidden="true" />}
    </BaseNumberField.Decrement>
  );
}

export interface NumberFieldIncrementProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseNumberField.Increment>, 'className'> {
  className?: string;
}

export function NumberFieldIncrement({ className, children, ...props }: NumberFieldIncrementProps) {
  return (
    <BaseNumberField.Increment
      aria-label={props['aria-label'] ?? 'Increase value'}
      className={cn(
        'inline-flex w-8 shrink-0 items-center justify-center border-s border-border text-fg-muted cursor-pointer select-none',
        'transition-colors duration-[var(--ol-duration-fast)] ease-standard hover:bg-fill-hover hover:text-fg active:bg-fill-active',
        'disabled:pointer-events-none disabled:opacity-40',
        className,
      )}
      {...props}
    >
      {children ?? <Plus className="size-3.5" aria-hidden="true" />}
    </BaseNumberField.Increment>
  );
}

export interface NumberFieldProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseNumberField.Root>, 'className'> {
  label?: ReactNode;
  unit?: ReactNode;
  placeholder?: string;
  invalid?: boolean;
  decrementLabel?: string;
  incrementLabel?: string;
  className?: string;
  inputClassName?: string;
}

export function NumberField({
  label,
  unit,
  placeholder,
  invalid = false,
  decrementLabel = 'Decrease value',
  incrementLabel = 'Increase value',
  id,
  className,
  inputClassName,
  ...props
}: NumberFieldProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;

  return (
    <BaseNumberField.Root
      id={controlId}
      className={cn('inline-flex flex-col gap-1.5', className)}
      {...props}
    >
      {label && (
        <label
          htmlFor={controlId}
          className="text-xs font-medium tracking-[-0.005em] text-fg select-none"
        >
          {label}
        </label>
      )}
      <NumberFieldGroup invalid={invalid}>
        <NumberFieldDecrement aria-label={decrementLabel} />
        <NumberFieldInput
          placeholder={placeholder}
          aria-invalid={invalid || undefined}
          className={cn(unit && 'pe-1', inputClassName)}
        />
        {unit && (
          <span
            aria-hidden="true"
            className="pointer-events-none inline-flex items-center pe-2.5 text-xs font-medium text-fg-subtle select-none"
          >
            {unit}
          </span>
        )}
        <NumberFieldIncrement aria-label={incrementLabel} />
      </NumberFieldGroup>
    </BaseNumberField.Root>
  );
}
