import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react';
import { type ComponentPropsWithoutRef, type ReactNode, useMemo } from 'react';
import { cn } from '@/lib/utils';

type ComboboxPositionerProps = ComponentPropsWithoutRef<typeof BaseCombobox.Positioner>;

const DEFAULT_COMBOBOX_COLLISION_AVOIDANCE: ComboboxPositionerProps['collisionAvoidance'] = {
  side: 'flip',
  align: 'shift',
  fallbackAxisSide: 'none',
};

export const Combobox = BaseCombobox.Root;
export const ComboboxValue = BaseCombobox.Value;
export const ComboboxGroup = BaseCombobox.Group;
export const ComboboxCollection = BaseCombobox.Collection;
export const ComboboxStatus = BaseCombobox.Status;
export const useComboboxFilter = BaseCombobox.useFilter;

export interface ComboboxInputGroupProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseCombobox.InputGroup>, 'className'> {
  invalid?: boolean;
  className?: string;
}

export function ComboboxInputGroup({
  invalid = false,
  className,
  children,
  ...props
}: ComboboxInputGroupProps) {
  return (
    <BaseCombobox.InputGroup
      data-invalid={invalid ? '' : undefined}
      className={cn(
        'ol-search-well relative inline-flex min-h-[var(--ol-size-control-md)] w-full items-center gap-1 rounded-control px-2.5 text-fg',
        'data-[invalid]:border-danger-solid',
        className,
      )}
      {...props}
    >
      {children}
    </BaseCombobox.InputGroup>
  );
}

export interface ComboboxInputProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseCombobox.Input>, 'className'> {
  className?: string;
}

export function ComboboxInput({ className, ...props }: ComboboxInputProps) {
  return (
    <BaseCombobox.Input
      data-ol-focus-delegated=""
      className={cn(
        'min-w-0 flex-1 bg-transparent py-1.5 text-base text-fg placeholder:text-fg-subtle sm:text-sm',
        'disabled:cursor-not-allowed disabled:opacity-45',
        className,
      )}
      {...props}
    />
  );
}

export interface ComboboxTriggerProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseCombobox.Trigger>, 'className'> {
  className?: string;
}

export function ComboboxTrigger({ className, children, ...props }: ComboboxTriggerProps) {
  return (
    <BaseCombobox.Trigger
      aria-label={props['aria-label'] ?? 'Toggle options'}
      className={cn(
        'ol-hit-expand ol-overlay-trigger group/combobox-trigger inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-fg-subtle cursor-pointer',
        'transition-colors duration-[var(--ol-duration-fast)] ease-standard hover:bg-fill-hover hover:text-fg',
        'disabled:pointer-events-none disabled:opacity-45',
        className,
      )}
      {...props}
    >
      {children ?? (
        <ChevronDown
          className="size-3.5 transition-transform duration-[var(--ol-duration-fast)] ease-standard group-data-[popup-open]/combobox-trigger:rotate-180"
          aria-hidden="true"
        />
      )}
    </BaseCombobox.Trigger>
  );
}

export interface ComboboxClearProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseCombobox.Clear>, 'className'> {
  className?: string;
}

export function ComboboxClear({ className, children, ...props }: ComboboxClearProps) {
  return (
    <BaseCombobox.Clear
      aria-label={props['aria-label'] ?? 'Clear selection'}
      className={cn(
        'ol-hit-expand inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-fg-subtle cursor-pointer',
        'transition-colors duration-[var(--ol-duration-fast)] ease-standard hover:bg-fill-hover hover:text-fg',
        'disabled:pointer-events-none disabled:opacity-45',
        className,
      )}
      {...props}
    >
      {children ?? <X className="size-3.5" aria-hidden="true" />}
    </BaseCombobox.Clear>
  );
}

export interface ComboboxContentProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseCombobox.Popup>, 'className'> {
  side?: ComboboxPositionerProps['side'];
  align?: ComboboxPositionerProps['align'];
  sideOffset?: ComboboxPositionerProps['sideOffset'];
  alignOffset?: ComboboxPositionerProps['alignOffset'];
  collisionPadding?: ComboboxPositionerProps['collisionPadding'];
  collisionBoundary?: ComboboxPositionerProps['collisionBoundary'];
  collisionAvoidance?: ComboboxPositionerProps['collisionAvoidance'];
  className?: string;
}

export function ComboboxContent({
  side = 'bottom',
  align = 'start',
  sideOffset = 6,
  alignOffset = 0,
  collisionPadding = 12,
  collisionBoundary,
  collisionAvoidance = DEFAULT_COMBOBOX_COLLISION_AVOIDANCE,
  className,
  children,
  ...props
}: ComboboxContentProps) {
  return (
    <BaseCombobox.Portal>
      <BaseCombobox.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        collisionBoundary={collisionBoundary}
        collisionAvoidance={collisionAvoidance}
        className="z-[var(--ol-z-dropdown)] outline-none"
      >
        <BaseCombobox.Popup
          data-ol-radius="lg"
          data-ol-inset="1-5"
          className={cn(
            'ol-glass-regular ol-concentric-parent min-w-[var(--anchor-width)] max-w-[min(28rem,var(--available-width))] overflow-hidden p-1.5 text-sm text-fg outline-none',
            'origin-[var(--transform-origin)] transition-[transform,opacity] duration-[var(--ol-duration-fast)] ease-enter',
            'data-[starting-style]:scale-[0.96] data-[starting-style]:opacity-0 data-[ending-style]:scale-[0.96] data-[ending-style]:opacity-0',
            className,
          )}
          {...props}
        >
          {children}
        </BaseCombobox.Popup>
      </BaseCombobox.Positioner>
    </BaseCombobox.Portal>
  );
}

export interface ComboboxListProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseCombobox.List>, 'className'> {
  className?: string;
}

export function ComboboxList({ className, ...props }: ComboboxListProps) {
  return (
    <BaseCombobox.List
      className={cn(
        'flex max-h-[min(18rem,var(--available-height))] flex-col overflow-y-auto overscroll-contain outline-none empty:hidden',
        className,
      )}
      {...props}
    />
  );
}

export interface ComboboxItemProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseCombobox.Item>, 'className'> {
  className?: string;
}

export function ComboboxItem({ className, children, ...props }: ComboboxItemProps) {
  return (
    <BaseCombobox.Item
      className={cn(
        'ol-concentric-child flex min-h-8 w-full items-center justify-between gap-2.5 px-2.5 py-1.5 text-start text-sm text-fg outline-none select-none cursor-pointer',
        'transition-colors duration-[var(--ol-duration-instant)] ease-standard',
        'data-[highlighted]:bg-fill-hover data-[selected]:font-medium data-[selected]:text-fg data-[disabled]:pointer-events-none data-[disabled]:opacity-45',
        className,
      )}
      {...props}
    >
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <BaseCombobox.ItemIndicator className="inline-flex size-4 shrink-0 items-center justify-center text-accent-text">
        <Check className="size-3.5" aria-hidden="true" />
      </BaseCombobox.ItemIndicator>
    </BaseCombobox.Item>
  );
}

export interface ComboboxEmptyProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseCombobox.Empty>, 'className'> {
  className?: string;
}

export function ComboboxEmpty({ className, ...props }: ComboboxEmptyProps) {
  return (
    <BaseCombobox.Empty
      className={cn('px-3 py-6 text-center text-xs text-fg-muted empty:p-0', className)}
      {...props}
    />
  );
}

export function ComboboxGroupLabel({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseCombobox.GroupLabel>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseCombobox.GroupLabel
      className={cn(
        'px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-fg-subtle select-none',
        className,
      )}
      {...props}
    />
  );
}

export function ComboboxSeparator({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseCombobox.Separator>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseCombobox.Separator className={cn('my-1 h-px bg-border-subtle', className)} {...props} />
  );
}

export function ComboboxChips({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseCombobox.Chips>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseCombobox.Chips
      className={cn('flex flex-wrap items-center gap-1 py-0.5', className)}
      {...props}
    />
  );
}

export function ComboboxChip({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseCombobox.Chip>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseCombobox.Chip
      className={cn(
        'ol-pill-neutral inline-flex items-center gap-1 rounded-badge border px-2 py-0.5 text-xs font-medium text-fg outline-none',
        'transition-colors duration-[var(--ol-duration-instant)] ease-standard focus-within:border-accent-solid data-[highlighted]:border-accent-solid',
        className,
      )}
      {...props}
    />
  );
}

export function ComboboxChipRemove({
  className,
  children,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseCombobox.ChipRemove>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseCombobox.ChipRemove
      aria-label={props['aria-label'] ?? 'Remove item'}
      className={cn(
        'inline-flex size-4 items-center justify-center rounded-xs text-fg-subtle transition-colors duration-[var(--ol-duration-instant)] hover:bg-fill-hover hover:text-fg cursor-pointer',
        className,
      )}
      {...props}
    >
      {children ?? <X className="size-3" aria-hidden="true" />}
    </BaseCombobox.ChipRemove>
  );
}

export interface ComboboxOption {
  value: string;
  label: string;
  description?: string;
  group?: string;
  disabled?: boolean;
}

interface ComboboxOptionGroup {
  value: string;
  items: ComboboxOption[];
}

function buildOptionGroups(
  options: readonly ComboboxOption[],
  ungroupedLabel: string,
): readonly ComboboxOptionGroup[] | null {
  if (!options.some((opt) => Boolean(opt.group?.trim()))) {
    return null;
  }
  const map = new Map<string, ComboboxOption[]>();
  for (const option of options) {
    const key = option.group?.trim() || ungroupedLabel;
    const list = map.get(key);
    if (list) {
      list.push(option);
    } else {
      map.set(key, [option]);
    }
  }
  return Array.from(map.entries(), ([groupName, items]) => ({
    value: groupName,
    items,
  }));
}

function renderOptionItem(option: ComboboxOption) {
  return (
    <ComboboxItem key={option.value} value={option} disabled={option.disabled}>
      <span className="flex min-w-0 flex-col">
        <span className="truncate">{option.label}</span>
        {option.description && (
          <span className="truncate text-xs font-normal text-fg-muted">{option.description}</span>
        )}
      </span>
    </ComboboxItem>
  );
}

interface SimpleComboboxBaseProps {
  options: readonly ComboboxOption[];
  placeholder?: string;
  emptyMessage?: ReactNode;
  loading?: boolean;
  loadingMessage?: ReactNode;
  clearable?: boolean;
  autoHighlight?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  id?: string;
  name?: string;
  'aria-label'?: string;
  selectedChipsLabel?: string;
  ungroupedLabel?: string;
  side?: ComboboxPositionerProps['side'];
  align?: ComboboxPositionerProps['align'];
  sideOffset?: ComboboxPositionerProps['sideOffset'];
  collisionPadding?: ComboboxPositionerProps['collisionPadding'];
  className?: string;
}

export interface SimpleComboboxSingleProps extends SimpleComboboxBaseProps {
  multiple?: false;
  value?: ComboboxOption | null;
  defaultValue?: ComboboxOption | null;
  onValueChange?: (value: ComboboxOption | null) => void;
}

export interface SimpleComboboxMultipleProps extends SimpleComboboxBaseProps {
  multiple: true;
  value?: readonly ComboboxOption[];
  defaultValue?: readonly ComboboxOption[];
  onValueChange?: (value: ComboboxOption[]) => void;
}

export type SimpleComboboxProps = SimpleComboboxSingleProps | SimpleComboboxMultipleProps;

export function SimpleCombobox(props: SimpleComboboxProps) {
  const {
    options,
    placeholder = 'Search options…',
    emptyMessage = 'No matching options found',
    loading = false,
    loadingMessage = 'Loading options…',
    clearable = true,
    autoHighlight = true,
    disabled = false,
    invalid = false,
    id,
    name,
    'aria-label': ariaLabel,
    selectedChipsLabel = 'Selected items',
    ungroupedLabel = 'Other',
    side = 'bottom',
    align = 'start',
    sideOffset = 6,
    collisionPadding = 12,
    className,
  } = props;

  const groups = useMemo(
    () => buildOptionGroups(options, ungroupedLabel),
    [options, ungroupedLabel],
  );

  const popupContent = (
    <ComboboxContent
      side={side}
      align={align}
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
    >
      {loading ? (
        <ComboboxStatus className="flex items-center justify-center gap-2 px-3 py-6 text-xs text-fg-muted">
          <Loader2 className="size-3.5 animate-spin text-accent-text" aria-hidden="true" />
          <span>{loadingMessage}</span>
        </ComboboxStatus>
      ) : (
        <>
          <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
          {groups ? (
            <ComboboxList>
              {(group: ComboboxOptionGroup, groupIndex: number) => (
                <ComboboxGroup key={group.value} items={group.items}>
                  {groupIndex > 0 && <ComboboxSeparator />}
                  <ComboboxGroupLabel>{group.value}</ComboboxGroupLabel>
                  <ComboboxCollection>
                    {(option: ComboboxOption) => renderOptionItem(option)}
                  </ComboboxCollection>
                </ComboboxGroup>
              )}
            </ComboboxList>
          ) : (
            <ComboboxList>{(option: ComboboxOption) => renderOptionItem(option)}</ComboboxList>
          )}
        </>
      )}
    </ComboboxContent>
  );

  if (props.multiple) {
    return (
      <Combobox<ComboboxOption, true>
        multiple
        items={groups ?? options}
        value={props.value}
        defaultValue={props.defaultValue}
        onValueChange={(next) => props.onValueChange?.(next)}
        autoHighlight={autoHighlight}
        disabled={disabled}
        name={name}
        itemToStringLabel={(item) => item.label}
        itemToStringValue={(item) => item.value}
        isItemEqualToValue={(a, b) => a.value === b.value}
      >
        <ComboboxInputGroup invalid={invalid} className={cn('gap-1.5 py-1', className)}>
          <Search
            aria-hidden="true"
            className="ol-search-icon pointer-events-none size-3.5 shrink-0 text-fg-subtle"
          />
          <ComboboxValue>
            {(selected: ComboboxOption[]) => (
              <ComboboxChips
                className="min-w-0 flex-1 py-0"
                aria-label={selected.length > 0 ? selectedChipsLabel : undefined}
              >
                {selected.map((option) => (
                  <ComboboxChip key={option.value} aria-label={option.label}>
                    <span className="max-w-36 truncate">{option.label}</span>
                    <ComboboxChipRemove aria-label={`Remove ${option.label}`} />
                  </ComboboxChip>
                ))}
                <ComboboxInput
                  id={id}
                  placeholder={selected.length > 0 ? '' : placeholder}
                  aria-label={ariaLabel}
                  aria-invalid={invalid || undefined}
                  className="min-w-16 py-0.5"
                />
              </ComboboxChips>
            )}
          </ComboboxValue>
          {clearable && <ComboboxClear />}
          <ComboboxTrigger />
        </ComboboxInputGroup>
        {popupContent}
      </Combobox>
    );
  }

  return (
    <Combobox<ComboboxOption, false>
      items={groups ?? options}
      value={props.value}
      defaultValue={props.defaultValue}
      onValueChange={(next) => props.onValueChange?.(next ?? null)}
      autoHighlight={autoHighlight}
      disabled={disabled}
      name={name}
      itemToStringLabel={(item) => item.label}
      itemToStringValue={(item) => item.value}
      isItemEqualToValue={(a, b) => a.value === b.value}
    >
      <ComboboxInputGroup invalid={invalid} className={className}>
        <Search
          aria-hidden="true"
          className="ol-search-icon pointer-events-none size-3.5 shrink-0 text-fg-subtle"
        />
        <ComboboxInput
          id={id}
          placeholder={placeholder}
          aria-label={ariaLabel}
          aria-invalid={invalid || undefined}
        />
        {clearable && <ComboboxClear />}
        <ComboboxTrigger />
      </ComboboxInputGroup>
      {popupContent}
    </Combobox>
  );
}
