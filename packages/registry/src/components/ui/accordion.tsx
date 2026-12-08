import { Accordion as BaseAccordion } from '@base-ui/react/accordion';
import { ChevronDown } from 'lucide-react';
import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/utils';

export interface AccordionProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseAccordion.Root>, 'className'> {
  bordered?: boolean;
  className?: string;
}

export function Accordion({ bordered = false, className, ...props }: AccordionProps) {
  return (
    <BaseAccordion.Root
      className={cn(
        'flex w-full flex-col divide-y divide-border',
        bordered &&
          'ol-surface-card overflow-hidden rounded-container border border-border bg-surface',
        className,
      )}
      {...props}
    />
  );
}

export interface AccordionItemProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseAccordion.Item>, 'className'> {
  className?: string;
}

export function AccordionItem({ className, ...props }: AccordionItemProps) {
  return <BaseAccordion.Item className={cn('min-w-0', className)} {...props} />;
}

export interface AccordionTriggerProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseAccordion.Trigger>, 'className'> {
  className?: string;
  headerClassName?: string;
}

export function AccordionTrigger({
  className,
  headerClassName,
  children,
  ...props
}: AccordionTriggerProps) {
  return (
    <BaseAccordion.Header className={cn('m-0 flex', headerClassName)}>
      <BaseAccordion.Trigger
        className={cn(
          'group/acc flex min-h-11 w-full items-center justify-between gap-3 px-4 py-3 text-start text-sm font-medium tracking-[-0.01em] text-fg cursor-pointer select-none',
          'transition-colors duration-[var(--ol-duration-fast)] ease-standard hover:bg-fill-subtle/70',
          'disabled:pointer-events-none disabled:opacity-45',
          className,
        )}
        {...props}
      >
        <span className="min-w-0 flex-1">{children}</span>
        <ChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 text-fg-subtle transition-transform duration-[var(--ol-duration-normal)] ease-standard group-data-[panel-open]/acc:rotate-180"
        />
      </BaseAccordion.Trigger>
    </BaseAccordion.Header>
  );
}

export interface AccordionPanelProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseAccordion.Panel>, 'className'> {
  className?: string;
}

export function AccordionPanel({ className, children, ...props }: AccordionPanelProps) {
  return (
    <BaseAccordion.Panel
      className={cn(
        'ol-accordion-panel overflow-hidden text-sm leading-relaxed text-fg-muted',
        className,
      )}
      {...props}
    >
      <div className="px-4 pb-4 pt-0.5">{children}</div>
    </BaseAccordion.Panel>
  );
}

export const AccordionContent = AccordionPanel;
export type AccordionContentProps = AccordionPanelProps;
