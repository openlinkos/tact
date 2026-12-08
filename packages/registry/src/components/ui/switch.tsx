import { Switch as BaseSwitch } from '@base-ui/react/switch';
import { type ComponentPropsWithoutRef, type ReactNode, useId } from 'react';
import { cn } from '@/lib/utils';

export interface SwitchProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseSwitch.Root>, 'className'> {
  size?: 'sm' | 'md';
  label?: ReactNode;
  className?: string;
}

export function Switch({ size = 'md', label, id, className, ...props }: SwitchProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;

  const control = (
    <BaseSwitch.Root
      id={controlId}
      className={cn(
        'ol-switch-track relative inline-flex shrink-0 items-center rounded-full border border-border-strong/80 transition-[background-color,border-color,box-shadow] duration-[var(--ol-duration-fast)] ease-standard cursor-pointer',
        'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45 aria-disabled:cursor-not-allowed aria-disabled:opacity-45',
        size === 'sm' ? 'h-4.5 w-8 p-0.5' : 'h-5.5 w-9.5 p-0.5',
        className,
      )}
      {...props}
    >
      <BaseSwitch.Thumb
        className={cn(
          'ol-switch-thumb block rounded-full transition-transform duration-[var(--ol-duration-normal)] ease-spring',
          size === 'sm'
            ? 'size-3 data-[checked]:translate-x-3.5'
            : 'size-4 data-[checked]:translate-x-4',
        )}
      />
    </BaseSwitch.Root>
  );

  if (!label) {
    return control;
  }

  return (
    <div className="inline-flex items-center gap-2.5">
      {control}
      <label
        htmlFor={controlId}
        className={cn(
          'text-sm font-medium tracking-[-0.005em] text-fg select-none cursor-pointer',
          props.disabled && 'cursor-not-allowed opacity-45',
        )}
      >
        {label}
      </label>
    </div>
  );
}
