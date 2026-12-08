import { Field as BaseField } from '@base-ui/react/field';
import { Input as BaseInput } from '@base-ui/react/input';
import { AlertCircle, Eye, EyeOff, X } from 'lucide-react';
import {
  type ChangeEvent,
  type ComponentPropsWithoutRef,
  type ComponentPropsWithRef,
  createContext,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { cn } from '@/lib/utils';

const CONTROL_BASE =
  'ol-control-input w-full rounded-control px-3 text-base sm:text-sm text-fg placeholder:text-fg-subtle transition-[background-color,box-shadow] duration-[var(--ol-duration-fast)] ease-standard disabled:cursor-not-allowed disabled:opacity-45';

export type InputGroupSize = 'sm' | 'md' | 'lg';

const GROUP_SIZE_CLASSES: Record<InputGroupSize, string> = {
  sm: 'h-[var(--ol-size-control-sm)]',
  md: 'h-[var(--ol-size-control-md)]',
  lg: 'h-[var(--ol-size-control-lg)]',
};

interface InputGroupContextValue {
  inGroup: boolean;
  invalid?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
}

const InputGroupContext = createContext<InputGroupContextValue>({ inGroup: false });

export interface FieldProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseField.Root>, 'className'> {
  className?: string;
}

export function Field({ className, ...props }: FieldProps) {
  return <BaseField.Root className={cn('flex flex-col gap-1.5', className)} {...props} />;
}

export function FieldLabel({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseField.Label>, 'className'> & { className?: string }) {
  return (
    <BaseField.Label
      className={cn('text-xs font-medium tracking-[-0.005em] text-fg select-none', className)}
      {...props}
    />
  );
}

export function FieldControl({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseField.Control>, 'className'> & { className?: string }) {
  return (
    <BaseField.Control
      className={cn(CONTROL_BASE, 'h-[var(--ol-size-control-md)]', className)}
      {...props}
    />
  );
}

export function FieldDescription({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseField.Description>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseField.Description
      className={cn('text-xs leading-4 text-fg-muted', className)}
      {...props}
    />
  );
}

export function FieldError({
  className,
  children,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseField.Error>, 'className'> & { className?: string }) {
  return (
    <BaseField.Error
      role="alert"
      className={cn(
        'flex items-start gap-1.5 text-xs leading-4 font-medium text-danger-text',
        className,
      )}
      {...props}
    >
      <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </BaseField.Error>
  );
}

export interface InputProps extends Omit<ComponentPropsWithRef<typeof BaseInput>, 'className'> {
  className?: string;
  invalid?: boolean;
  monospace?: boolean;
}

export function Input({
  className,
  invalid,
  monospace = false,
  disabled,
  readOnly,
  ...props
}: InputProps) {
  const group = useContext(InputGroupContext);
  const resolvedInvalid = invalid ?? group.invalid;
  const resolvedDisabled = disabled ?? group.disabled;
  const resolvedReadOnly = readOnly ?? group.readOnly;

  if (group.inGroup) {
    return (
      <BaseInput
        data-ol-focus-delegated=""
        aria-invalid={resolvedInvalid || undefined}
        data-invalid={resolvedInvalid ? '' : undefined}
        disabled={resolvedDisabled}
        readOnly={resolvedReadOnly}
        className={cn(
          'min-w-0 flex-1 bg-transparent px-2.5 text-base sm:text-sm text-fg placeholder:text-fg-subtle outline-none disabled:cursor-not-allowed',
          monospace && 'font-mono tabular-nums',
          className,
        )}
        {...props}
      />
    );
  }

  return (
    <BaseInput
      aria-invalid={resolvedInvalid || undefined}
      data-invalid={resolvedInvalid ? '' : undefined}
      disabled={resolvedDisabled}
      readOnly={resolvedReadOnly}
      className={cn(
        CONTROL_BASE,
        'h-[var(--ol-size-control-md)]',
        monospace && 'font-mono tabular-nums',
        className,
      )}
      {...props}
    />
  );
}

export interface InputGroupProps extends ComponentPropsWithoutRef<'div'> {
  size?: InputGroupSize;
  invalid?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
}

/**
 * Composite input shell supporting click-through leading/trailing decorative addons
 * and interactive suffix actions (clear, show/hide password, copy) with delegated focus ring.
 */
export function InputGroup({
  size = 'md',
  invalid = false,
  disabled = false,
  readOnly = false,
  className,
  children,
  onClick,
  ...props
}: InputGroupProps) {
  const groupRef = useRef<HTMLDivElement | null>(null);
  const ctxValue = useMemo<InputGroupContextValue>(
    () => ({ inGroup: true, invalid, disabled, readOnly }),
    [invalid, disabled, readOnly],
  );

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    onClick?.(event);
    if (disabled || event.defaultPrevented) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('button, a, input, textarea, select, [role="button"]')) {
      return;
    }
    groupRef.current
      ?.querySelector<HTMLElement>('input:not(:disabled), textarea:not(:disabled)')
      ?.focus();
  };

  return (
    <InputGroupContext.Provider value={ctxValue}>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: delegates container whitespace clicks to inner focusable input */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: composite input wrapper delegating pointer clicks to nested input */}
      <div
        ref={groupRef}
        data-invalid={invalid ? '' : undefined}
        data-disabled={disabled ? '' : undefined}
        data-readonly={readOnly ? '' : undefined}
        onClick={handleClick}
        className={cn(
          'ol-input-group ol-control-input flex w-full min-w-0 items-center rounded-control',
          GROUP_SIZE_CLASSES[size],
          disabled && 'cursor-not-allowed opacity-45',
          className,
        )}
        {...props}
      >
        {children}
      </div>
    </InputGroupContext.Provider>
  );
}

export interface InputAddonProps extends ComponentPropsWithoutRef<'span'> {
  position?: 'start' | 'end';
  /**
   * Set `true` for interactive action slots (buttons) so clicks are NOT click-through.
   * Decorative icons, units, and static prefixes stay `pointer-events-none` by default.
   * @default false
   */
  interactive?: boolean;
}

export function InputAddon({
  position = 'start',
  interactive = false,
  className,
  children,
  ...props
}: InputAddonProps) {
  return (
    <span
      data-position={position}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-1 text-xs text-fg-subtle',
        position === 'start' ? 'ps-2.5' : 'pe-2',
        interactive ? 'pointer-events-auto' : 'pointer-events-none select-none',
        '[&_svg]:size-3.5',
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export const InputGroupAddon = InputAddon;

export interface PasswordInputProps extends Omit<InputProps, 'type' | 'size'> {
  size?: InputGroupSize;
  startAddon?: ReactNode;
  showLabel?: string;
  hideLabel?: string;
  defaultVisible?: boolean;
  groupClassName?: string;
}

export function PasswordInput({
  size = 'md',
  startAddon,
  showLabel = 'Show password',
  hideLabel = 'Hide password',
  defaultVisible = false,
  invalid,
  disabled,
  readOnly,
  className,
  groupClassName,
  autoComplete = 'current-password',
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(defaultVisible);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const toggleVisibility = () => {
    const el = inputRef.current;
    const selStart = el?.selectionStart ?? null;
    const selEnd = el?.selectionEnd ?? null;
    setVisible((prev) => !prev);
    if (el) {
      window.requestAnimationFrame(() => {
        el.focus();
        if (selStart !== null && selEnd !== null) {
          try {
            el.setSelectionRange(selStart, selEnd);
          } catch {
            // Selection range unsupported in some browser states
          }
        }
      });
    }
  };

  return (
    <InputGroup
      size={size}
      invalid={invalid}
      disabled={disabled}
      readOnly={readOnly}
      className={groupClassName}
    >
      {startAddon !== undefined && startAddon !== null && (
        <InputAddon position="start">{startAddon}</InputAddon>
      )}
      <Input
        ref={inputRef}
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete}
        invalid={invalid}
        disabled={disabled}
        readOnly={readOnly}
        className={className}
        {...props}
      />
      <InputAddon position="end" interactive>
        <button
          type="button"
          disabled={disabled}
          aria-pressed={visible}
          aria-label={visible ? hideLabel : showLabel}
          onClick={toggleVisibility}
          className="ol-hit-expand inline-flex size-6 items-center justify-center rounded-sm text-fg-subtle transition-colors duration-[var(--ol-duration-fast)] hover:bg-fill-subtle hover:text-fg disabled:pointer-events-none disabled:opacity-45 cursor-pointer"
        >
          {visible ? (
            <EyeOff className="size-3.5" aria-hidden="true" />
          ) : (
            <Eye className="size-3.5" aria-hidden="true" />
          )}
        </button>
      </InputAddon>
    </InputGroup>
  );
}

export interface ClearableInputProps extends Omit<InputProps, 'size'> {
  size?: InputGroupSize;
  startAddon?: ReactNode;
  endAddon?: ReactNode;
  clearLabel?: string;
  onClear?: () => void;
  onValueChange?: (value: string) => void;
  groupClassName?: string;
}

export function ClearableInput({
  size = 'md',
  startAddon,
  endAddon,
  clearLabel = 'Clear',
  onClear,
  onValueChange,
  value,
  defaultValue,
  onChange,
  invalid,
  disabled,
  readOnly,
  className,
  groupClassName,
  ...props
}: ClearableInputProps) {
  const isControlled = value !== undefined;
  const [uncontrolled, setUncontrolled] = useState<string>(() =>
    defaultValue !== undefined ? String(defaultValue) : '',
  );
  const inputRef = useRef<HTMLInputElement | null>(null);

  const currentVal = isControlled ? String(value ?? '') : uncontrolled;
  const canClear = currentVal.length > 0 && !disabled && !readOnly;

  const handleChange = useCallback(
    (event: Parameters<NonNullable<InputProps['onChange']>>[0]) => {
      const next = event.target.value;
      if (!isControlled) {
        setUncontrolled(next);
      }
      onValueChange?.(next);
      onChange?.(event);
    },
    [isControlled, onValueChange, onChange],
  );

  const handleClear = useCallback(() => {
    if (disabled || readOnly) return;
    if (!isControlled) {
      setUncontrolled('');
    }
    const el = inputRef.current;
    if (el && onChange) {
      const nativeSetter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )?.set;
      nativeSetter?.call(el, '');
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
    onValueChange?.('');
    onClear?.();
    inputRef.current?.focus();
  }, [disabled, readOnly, isControlled, onChange, onValueChange, onClear]);

  return (
    <InputGroup
      size={size}
      invalid={invalid}
      disabled={disabled}
      readOnly={readOnly}
      className={groupClassName}
    >
      {startAddon !== undefined && startAddon !== null && (
        <InputAddon position="start">{startAddon}</InputAddon>
      )}
      <Input
        ref={inputRef}
        value={isControlled ? value : uncontrolled}
        onChange={handleChange}
        invalid={invalid}
        disabled={disabled}
        readOnly={readOnly}
        className={className}
        {...props}
      />
      {canClear && (
        <InputAddon position="end" interactive>
          <button
            type="button"
            aria-label={clearLabel}
            onClick={handleClear}
            className="ol-hit-expand inline-flex size-6 items-center justify-center rounded-sm text-fg-subtle transition-colors duration-[var(--ol-duration-fast)] hover:bg-fill-subtle hover:text-fg cursor-pointer"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </InputAddon>
      )}
      {endAddon !== undefined && endAddon !== null && (
        <InputAddon position="end">{endAddon}</InputAddon>
      )}
    </InputGroup>
  );
}

export interface TextareaProps extends ComponentPropsWithoutRef<'textarea'> {
  invalid?: boolean;
  monospace?: boolean;
  /** Enable progressive-enhancement `field-sizing: content` auto-height (capped at 20rem). */
  autoResize?: boolean;
  /** Show a `tabular-nums` character counter when `maxLength` is set. */
  showCount?: boolean;
}

export function Textarea({
  className,
  invalid,
  monospace = false,
  autoResize = false,
  showCount = false,
  rows = 3,
  maxLength,
  value,
  defaultValue,
  onChange,
  ...props
}: TextareaProps) {
  const isControlled = value !== undefined;
  const [uncontrolledLen, setUncontrolledLen] = useState<number>(() =>
    defaultValue !== undefined ? String(defaultValue).length : 0,
  );
  const currentLen = isControlled ? String(value ?? '').length : uncontrolledLen;

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    if (!isControlled) {
      setUncontrolledLen(event.target.value.length);
    }
    onChange?.(event);
  };

  const textareaEl = (
    <textarea
      rows={rows}
      maxLength={maxLength}
      value={value}
      defaultValue={defaultValue}
      onChange={handleChange}
      aria-invalid={invalid || undefined}
      data-invalid={invalid ? '' : undefined}
      className={cn(
        CONTROL_BASE,
        'min-h-20 resize-y py-2 leading-relaxed',
        autoResize && 'ol-textarea-auto',
        monospace && 'font-mono tabular-nums',
        className,
      )}
      {...props}
    />
  );

  if (!showCount || maxLength === undefined) {
    return textareaEl;
  }

  const ratio = maxLength > 0 ? currentLen / maxLength : 0;
  const countTone =
    ratio >= 1 ? 'text-danger-text' : ratio >= 0.9 ? 'text-warning-text' : 'text-fg-subtle';

  return (
    <div className="flex flex-col gap-1">
      {textareaEl}
      <div className={cn('text-end text-[11px] font-medium tabular-nums', countTone)}>
        {currentLen} / {maxLength}
      </div>
    </div>
  );
}

export interface FormFieldProps {
  label: ReactNode;
  htmlFor?: string;
  help?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  /**
   * Reserves a stable `min-h-4` feedback slot below the control so inline help/error
   * toggles never bounce buttons or sibling fields vertically (`0px` height shift).
   * @default false
   */
  reserveMessageSpace?: boolean;
  className?: string;
  children: ReactNode;
}

export function FormField({
  label,
  htmlFor,
  help,
  error,
  required = false,
  reserveMessageSpace = false,
  className,
  children,
}: FormFieldProps) {
  return (
    <Field invalid={Boolean(error)} className={className}>
      <FieldLabel htmlFor={htmlFor}>
        <span>{label}</span>
        {required && (
          <span className="ms-0.5 text-danger-text" aria-hidden="true">
            *
          </span>
        )}
      </FieldLabel>
      {children}
      {reserveMessageSpace ? (
        <div
          data-ol-message-slot="reserved"
          className="ol-field-message-slot flex min-h-4 items-start text-xs leading-4"
        >
          {error ? (
            <FieldError match={true}>{error}</FieldError>
          ) : help ? (
            <FieldDescription>{help}</FieldDescription>
          ) : null}
        </div>
      ) : (
        <>
          {help && <FieldDescription>{help}</FieldDescription>}
          {error && <FieldError match={true}>{error}</FieldError>}
        </>
      )}
    </Field>
  );
}
