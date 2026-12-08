import { Check, Copy } from 'lucide-react';
import { type HTMLAttributes, useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

function fallbackCopy(text: string): boolean {
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function') {
    return false;
  }
  const host = document.body;
  if (!host) return false;
  const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.setAttribute('aria-hidden', 'true');
  textarea.tabIndex = -1;
  textarea.className = 'fixed top-0 start-0 h-px w-px opacity-0 pointer-events-none';
  host.appendChild(textarea);
  try {
    textarea.focus({ preventScroll: true });
    textarea.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    textarea.remove();
    prevFocus?.focus({ preventScroll: true });
  }
}

async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return fallbackCopy(text);
    }
  }
  return fallbackCopy(text);
}

export interface CodeBlockProps extends HTMLAttributes<HTMLDivElement> {
  code: string;
  filename?: string;
  language?: string;
  showLineNumbers?: boolean;
  copyable?: boolean;
  copyLabel?: string;
  copiedLabel?: string;
  wrap?: boolean;
}

export function CodeBlock({
  code,
  filename,
  language,
  showLineNumbers = false,
  copyable = true,
  copyLabel = 'Copy code',
  copiedLabel = 'Copied',
  wrap = false,
  className,
  ...props
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(async () => {
    const ok = await copyToClipboard(code);
    if (!ok) return;
    setCopied(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      timerRef.current = null;
    }, 1800);
  }, [code]);

  const lines = code.replace(/\n$/, '').split('\n');
  const hasHeader = Boolean(filename || language || copyable);

  return (
    <div
      className={cn('ol-code-block ol-stage-matte overflow-hidden text-fg', className)}
      {...props}
    >
      {hasHeader && (
        <div className="flex min-h-9 items-center justify-between gap-2 px-3.5 py-2 shadow-[inset_0_-1px_0_var(--ol-color-gray-alpha-3)]">
          <div className="flex min-w-0 items-center gap-2">
            {filename && (
              <bdi
                dir="ltr"
                className="truncate font-mono text-xs font-medium tracking-normal text-fg"
              >
                {filename}
              </bdi>
            )}
            {language && (
              <span className="ol-pill-neutral inline-flex shrink-0 items-center rounded-full px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.04em] text-fg-muted">
                {language}
              </span>
            )}
          </div>
          {copyable && (
            <button
              type="button"
              onClick={() => void handleCopy()}
              aria-label={copied ? copiedLabel : copyLabel}
              className={cn(
                'ol-hit-expand ol-pill-chip ms-auto inline-flex h-7 shrink-0 items-center gap-1.5 px-2.5 text-xs font-medium cursor-pointer',
                copied && 'text-success-text',
              )}
            >
              {copied ? (
                <Check aria-hidden="true" className="size-3.5 shrink-0" />
              ) : (
                <Copy aria-hidden="true" className="size-3.5 shrink-0" />
              )}
              <span>{copied ? copiedLabel : 'Copy'}</span>
            </button>
          )}
        </div>
      )}

      <div className="overflow-x-auto p-3.5" dir="ltr">
        <pre
          className={cn(
            'm-0 font-mono text-xs leading-6 text-fg',
            wrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre',
          )}
        >
          {showLineNumbers ? (
            <code className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4">
              {lines.map((line, idx) => {
                const lineNum = idx + 1;
                return (
                  <span key={`code-line-${lineNum}`} className="contents">
                    <span
                      aria-hidden="true"
                      className="ol-tabular select-none text-end text-fg-subtle"
                    >
                      {lineNum}
                    </span>
                    <span className="min-w-0">{line || '\u00A0'}</span>
                  </span>
                );
              })}
            </code>
          ) : (
            <code>{code}</code>
          )}
        </pre>
      </div>

      <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {copied ? `${copiedLabel} to clipboard` : ''}
      </span>
    </div>
  );
}

export interface InlineCodeProps extends HTMLAttributes<HTMLElement> {
  code: string;
  copyable?: boolean;
  copyLabel?: string;
  copiedLabel?: string;
}

export function InlineCode({
  code,
  copyable = false,
  copyLabel = 'Copy value',
  copiedLabel = 'Copied',
  className,
  ...props
}: InlineCodeProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(async () => {
    const ok = await copyToClipboard(code);
    if (!ok) return;
    setCopied(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      timerRef.current = null;
    }, 1800);
  }, [code]);

  if (!copyable) {
    return (
      <code
        dir="ltr"
        className={cn(
          'ol-tabular rounded-xs border border-border bg-fill-subtle px-1.5 py-0.5 font-mono text-[0.85em] text-fg',
          className,
        )}
        {...props}
      >
        {code}
      </code>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center gap-1 rounded-xs border border-border bg-fill-subtle ps-1.5 pe-0.5 py-0.5 font-mono text-xs text-fg',
        className,
      )}
    >
      <bdi dir="ltr" className="ol-tabular truncate">
        <code {...props}>{code}</code>
      </bdi>
      <button
        type="button"
        onClick={() => void handleCopy()}
        aria-label={copied ? copiedLabel : copyLabel}
        className={cn(
          'ol-hit-expand inline-flex size-5 shrink-0 items-center justify-center rounded-xs cursor-pointer transition-colors duration-[var(--ol-duration-fast)] ease-standard',
          copied ? 'text-success-text' : 'text-fg-subtle hover:bg-fill-hover hover:text-fg',
        )}
      >
        {copied ? (
          <Check aria-hidden="true" className="size-3" />
        ) : (
          <Copy aria-hidden="true" className="size-3" />
        )}
      </button>
      <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {copied ? `${copiedLabel} to clipboard` : ''}
      </span>
    </span>
  );
}
