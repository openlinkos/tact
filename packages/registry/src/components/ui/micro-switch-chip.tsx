import { cn } from '@/lib/utils';

export interface MicroSwitchChipProps {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  className?: string;
  id?: string;
}

/**
 * Zero-Layout-Shift Pill Boolean Switch Chip.
 * Strict-CSP compliant: all state colors, shadows, and thumb translation are
 * driven by `[aria-checked="true"]` rules in `openlinkos.css`.
 */
export function MicroSwitchChip({
  label,
  checked,
  onChange,
  disabled = false,
  className,
  id,
}: MicroSwitchChipProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      data-checked={checked ? '' : undefined}
      disabled={disabled}
      aria-disabled={disabled || undefined}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse') e.preventDefault();
      }}
      onClick={() => {
        if (!disabled) onChange(!checked);
      }}
      className={cn(
        'ol-well-segmented ol-micro-switch-chip inline-flex h-10 items-center gap-2.5 rounded-full pr-2.5 pl-3.5 text-xs font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer disabled:cursor-not-allowed disabled:opacity-45',
        className,
      )}
    >
      <span className="leading-none">{label}</span>
      <span
        aria-hidden="true"
        className="ol-micro-switch-track relative inline-flex h-[18px] w-[32px] shrink-0 items-center rounded-full p-[2px]"
      >
        <span className="ol-micro-switch-thumb size-[14px] rounded-full bg-white shadow-xs" />
      </span>
    </button>
  );
}
