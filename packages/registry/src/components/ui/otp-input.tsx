import { OTPField as BaseOTPField } from '@base-ui/react/otp-field';
import { type ComponentPropsWithoutRef, Fragment, type ReactNode, useId } from 'react';
import { cn } from '@/lib/utils';

export const OtpField = BaseOTPField.Root;

export interface OtpSlotProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseOTPField.Input>, 'className'> {
  invalid?: boolean;
  className?: string;
}

export function OtpSlot({ invalid = false, className, ...props }: OtpSlotProps) {
  return (
    <BaseOTPField.Input
      data-invalid={invalid ? '' : undefined}
      className={cn(
        'ol-otp-slot ol-control-input ol-tabular inline-flex h-11 w-10 items-center justify-center rounded-control border border-border-input bg-surface text-center font-mono text-base font-medium text-fg',
        'transition-[border-color,background-color,box-shadow] duration-[var(--ol-duration-fast)] ease-standard',
        'data-[filled]:border-border-strong',
        'data-[invalid]:border-danger-solid aria-invalid:border-danger-solid',
        'disabled:cursor-not-allowed disabled:opacity-45',
        className,
      )}
      {...props}
    />
  );
}

export interface OtpSeparatorProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseOTPField.Separator>, 'className'> {
  className?: string;
}

export function OtpSeparator({ className, ...props }: OtpSeparatorProps) {
  return (
    <BaseOTPField.Separator
      aria-hidden="true"
      className={cn('mx-1 h-0.5 w-2.5 shrink-0 rounded-full bg-border-strong', className)}
      {...props}
    />
  );
}

export interface OtpInputProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseOTPField.Root>, 'className' | 'length'> {
  length?: number;
  showSeparator?: boolean;
  separatorIndex?: number;
  invalid?: boolean;
  label?: ReactNode;
  getSlotAriaLabel?: (position: number, length: number) => string;
  className?: string;
  slotClassName?: string;
}

export function OtpInput({
  length = 6,
  showSeparator = true,
  separatorIndex,
  invalid = false,
  label,
  getSlotAriaLabel,
  id,
  className,
  slotClassName,
  'aria-label': ariaLabel,
  ...props
}: OtpInputProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const labelId = `${generatedId}-label`;
  const splitAt = separatorIndex ?? (length === 6 ? 3 : length === 8 ? 4 : -1);
  const slotPositions = Array.from({ length }, (_, idx) => idx);

  return (
    <div className={cn('inline-flex flex-col gap-1.5', className)}>
      {label ? (
        <label
          id={labelId}
          htmlFor={controlId}
          className="text-xs font-medium tracking-[-0.005em] text-fg select-none"
        >
          {label}
        </label>
      ) : ariaLabel ? (
        <label id={labelId} htmlFor={controlId} className="sr-only">
          {ariaLabel}
        </label>
      ) : null}
      <BaseOTPField.Root
        id={controlId}
        length={length}
        aria-labelledby={label || ariaLabel ? labelId : props['aria-labelledby']}
        data-invalid={invalid ? '' : undefined}
        className="inline-flex items-center gap-1.5"
        {...props}
      >
        {slotPositions.map((pos) => (
          <Fragment key={`otp-slot-${pos + 1}`}>
            {showSeparator && splitAt > 0 && pos === splitAt && <OtpSeparator />}
            <OtpSlot
              invalid={invalid}
              aria-label={
                pos === 0
                  ? undefined
                  : getSlotAriaLabel
                    ? getSlotAriaLabel(pos + 1, length)
                    : `Character ${pos + 1} of ${length}`
              }
              className={slotClassName}
            />
          </Fragment>
        ))}
      </BaseOTPField.Root>
    </div>
  );
}
