import { Radio as BaseRadio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import { type ReactNode, useId } from 'react';
import { cn } from '@/lib/utils';

export interface RadioGroupProps<Value = string>
  extends Omit<BaseRadioGroup.Props<Value>, 'className'> {
  orientation?: 'vertical' | 'horizontal';
  label?: ReactNode;
  description?: ReactNode;
  className?: string;
}

export function RadioGroup<Value = string>({
  orientation = 'vertical',
  label,
  description,
  className,
  children,
  ...props
}: RadioGroupProps<Value>) {
  const groupId = useId();
  const labelId = `${groupId}-label`;
  const descId = `${groupId}-desc`;

  return (
    <BaseRadioGroup
      aria-labelledby={label ? labelId : props['aria-labelledby']}
      aria-describedby={description ? descId : props['aria-describedby']}
      className={cn('flex flex-col gap-2', className)}
      {...props}
    >
      {(label || description) && (
        <div className="flex flex-col gap-0.5 text-start">
          {label && (
            <span id={labelId} className="text-xs font-medium tracking-[-0.005em] text-fg">
              {label}
            </span>
          )}
          {description && (
            <span id={descId} className="text-xs text-fg-muted">
              {description}
            </span>
          )}
        </div>
      )}
      <div
        className={cn(
          'flex',
          orientation === 'horizontal'
            ? 'flex-row flex-wrap items-stretch gap-3'
            : 'flex-col gap-2.5',
        )}
      >
        {children}
      </div>
    </BaseRadioGroup>
  );
}

export type RadioVariant = 'default' | 'card';

export interface RadioProps<Value = string> extends Omit<BaseRadio.Root.Props<Value>, 'className'> {
  variant?: RadioVariant;
  label?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  meta?: ReactNode;
  className?: string;
}

function RadioDot<Value = string>({
  className,
  ...props
}: Omit<BaseRadio.Root.Props<Value>, 'className'> & { className?: string }) {
  return (
    <BaseRadio.Root
      className={cn(
        'ol-radio ol-hit-expand relative inline-flex size-4.5 shrink-0 items-center justify-center rounded-full border border-border-input bg-surface cursor-pointer',
        'transition-[background-color,border-color,box-shadow,transform] duration-[var(--ol-duration-fast)] ease-standard',
        'hover:border-border-input-hover active:scale-[0.95]',
        'data-[checked]:border-accent-solid data-[checked]:bg-accent-solid',
        'data-[disabled]:pointer-events-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45',
        'data-[readonly]:cursor-default',
        className,
      )}
      {...props}
    >
      <BaseRadio.Indicator className="inline-flex items-center justify-center">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-on-solid" />
      </BaseRadio.Indicator>
    </BaseRadio.Root>
  );
}

export function Radio<Value = string>({
  variant = 'default',
  label,
  description,
  icon,
  meta,
  disabled,
  readOnly,
  id,
  className,
  ...props
}: RadioProps<Value>) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const descId = `${generatedId}-desc`;

  if (variant === 'card') {
    return (
      <RadioCard
        id={controlId}
        label={label}
        description={description}
        icon={icon}
        meta={meta}
        disabled={disabled}
        readOnly={readOnly}
        className={className}
        {...props}
      />
    );
  }

  const control = (
    <RadioDot
      id={controlId}
      disabled={disabled}
      readOnly={readOnly}
      aria-describedby={description ? descId : props['aria-describedby']}
      className={!label && !description ? className : undefined}
      {...props}
    />
  );

  if (!label && !description) {
    return control;
  }

  return (
    <label
      htmlFor={controlId}
      className={cn(
        'inline-flex items-start gap-2.5 text-start select-none cursor-pointer',
        disabled && 'cursor-not-allowed opacity-45',
        readOnly && 'cursor-default',
        className,
      )}
    >
      <span className="mt-0.5 inline-flex shrink-0 items-center">{control}</span>
      <span className="flex min-w-0 flex-col gap-0.5">
        {label && (
          <span className="text-sm font-medium leading-5 tracking-[-0.005em] text-fg">{label}</span>
        )}
        {description && (
          <span id={descId} className="text-xs leading-4 text-fg-muted">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}

export const RadioItem = Radio;

export interface RadioCardProps<Value = string>
  extends Omit<BaseRadio.Root.Props<Value>, 'className'> {
  label?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  meta?: ReactNode;
  className?: string;
}

export function RadioCard<Value = string>({
  label,
  description,
  icon,
  meta,
  disabled,
  readOnly,
  id,
  className,
  ...props
}: RadioCardProps<Value>) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const descId = `${generatedId}-desc`;

  return (
    <label
      htmlFor={controlId}
      className={cn(
        'ol-radio-card ol-surface-card relative flex min-h-11 items-start gap-3 rounded-container border border-border p-3.5 text-start select-none cursor-pointer',
        'transition-[border-color,background-color,box-shadow] duration-[var(--ol-duration-fast)] ease-standard',
        'hover:border-border-strong',
        'has-[[data-checked]]:border-accent-solid has-[[data-checked]]:shadow-[inset_0_0_0_1px_var(--ol-color-accent-solid)]',
        'has-[[data-disabled]]:cursor-not-allowed has-[[data-disabled]]:opacity-45',
        disabled && 'cursor-not-allowed opacity-45',
        readOnly && 'cursor-default',
        className,
      )}
    >
      <span className="mt-0.5 inline-flex shrink-0 items-center">
        <RadioDot
          id={controlId}
          disabled={disabled}
          readOnly={readOnly}
          aria-describedby={description ? descId : props['aria-describedby']}
          {...props}
        />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-center gap-2">
          {icon && (
            <span aria-hidden="true" className="inline-flex shrink-0 text-fg-muted">
              {icon}
            </span>
          )}
          {label && (
            <span className="min-w-0 flex-1 text-sm font-medium leading-5 tracking-[-0.01em] text-fg">
              {label}
            </span>
          )}
          {meta && <span className="ms-auto shrink-0 text-xs text-fg-muted">{meta}</span>}
        </span>
        {description && (
          <span id={descId} className="text-xs leading-relaxed text-fg-muted">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}
