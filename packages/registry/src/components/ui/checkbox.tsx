import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import { CheckboxGroup as BaseCheckboxGroup } from '@base-ui/react/checkbox-group';
import { Check, Minus } from 'lucide-react';
import { type ComponentPropsWithoutRef, type ReactNode, useId } from 'react';
import { cn } from '@/lib/utils';

export type CheckboxSize = 'sm' | 'md';

export interface CheckboxProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseCheckbox.Root>, 'className'> {
  size?: CheckboxSize;
  label?: ReactNode;
  description?: ReactNode;
  invalid?: boolean;
  className?: string;
}

const BOX_SIZES: Record<CheckboxSize, string> = {
  sm: 'size-4 rounded-xs',
  md: 'size-4.5 rounded-xs',
};

const ICON_SIZES: Record<CheckboxSize, string> = {
  sm: 'size-3',
  md: 'size-3.5',
};

export function Checkbox({
  size = 'md',
  label,
  description,
  invalid = false,
  disabled,
  readOnly,
  id,
  className,
  ...props
}: CheckboxProps) {
  const generatedId = useId();
  const descriptionId = `${generatedId}-desc`;
  const controlId = id ?? generatedId;

  const control = (
    <BaseCheckbox.Root
      id={controlId}
      disabled={disabled}
      readOnly={readOnly}
      aria-invalid={invalid || undefined}
      aria-describedby={description ? descriptionId : props['aria-describedby']}
      data-invalid={invalid ? '' : undefined}
      className={cn(
        'ol-checkbox ol-hit-expand group/checkbox relative inline-flex shrink-0 items-center justify-center border border-border-input bg-surface text-accent-on-solid cursor-pointer',
        'transition-[background-color,border-color,box-shadow,transform] duration-[var(--ol-duration-fast)] ease-standard',
        'hover:border-border-input-hover active:scale-[0.95]',
        'data-[checked]:border-accent-solid data-[checked]:bg-accent-solid',
        'data-[indeterminate]:border-accent-solid data-[indeterminate]:bg-accent-solid',
        'data-[invalid]:border-danger-solid aria-invalid:border-danger-solid',
        'data-[disabled]:pointer-events-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45',
        'data-[readonly]:cursor-default',
        BOX_SIZES[size],
        !label && !description && className,
      )}
      {...props}
    >
      <BaseCheckbox.Indicator className="inline-flex items-center justify-center text-current">
        <Check
          aria-hidden="true"
          strokeWidth={2.5}
          className={cn(ICON_SIZES[size], 'group-data-[indeterminate]/checkbox:hidden')}
        />
        <Minus
          aria-hidden="true"
          strokeWidth={2.5}
          className={cn(ICON_SIZES[size], 'hidden group-data-[indeterminate]/checkbox:block')}
        />
      </BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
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
          <span id={descriptionId} className="text-xs leading-4 text-fg-muted">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}

export interface CheckboxGroupProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseCheckboxGroup>, 'className'> {
  orientation?: 'vertical' | 'horizontal';
  label?: ReactNode;
  description?: ReactNode;
  className?: string;
}

export function CheckboxGroup({
  orientation = 'vertical',
  label,
  description,
  className,
  children,
  ...props
}: CheckboxGroupProps) {
  const groupId = useId();
  const labelId = `${groupId}-label`;
  const descId = `${groupId}-desc`;

  return (
    <BaseCheckboxGroup
      role="group"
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
            ? 'flex-row flex-wrap items-center gap-x-5 gap-y-2.5'
            : 'flex-col gap-2.5',
        )}
      >
        {children}
      </div>
    </BaseCheckboxGroup>
  );
}
