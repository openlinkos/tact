import { ChevronRight, Folder, FolderOpen } from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export interface TreeNode {
  id: string;
  label: string;
  icon?: ReactNode;
  count?: number;
  children?: readonly TreeNode[];
  action?: ReactNode;
}

export interface TreeProps {
  nodes: readonly TreeNode[];
  selectedId?: string | null;
  onSelect?: (node: TreeNode) => void;
  defaultExpandedIds?: readonly string[];
  query?: string;
  emptyText?: string;
  ariaLabel?: string;
  className?: string;
}

interface FlatRow {
  node: TreeNode;
  depth: number;
  parentId: string | null;
  hasChildren: boolean;
  expanded: boolean;
}

function renderHighlighted(text: string, query: string): ReactNode {
  const q = query.trim();
  if (!q) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded-xs bg-accent-bg px-0.5 text-accent-text-strong">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
}

export function Tree({
  nodes,
  selectedId = null,
  onSelect,
  defaultExpandedIds = [],
  query = '',
  emptyText = 'No matching items.',
  ariaLabel = 'Hierarchy tree',
  className,
}: TreeProps) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(defaultExpandedIds));
  const [focusedId, setFocusedId] = useState<string | null>(selectedId ?? nodes[0]?.id ?? null);
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const filtering = query.trim().length > 0;
  const qLower = query.trim().toLowerCase();

  const keepIds = useMemo(() => {
    if (!filtering) return null;
    const keep = new Set<string>();
    const visit = (node: TreeNode): boolean => {
      const selfMatches = node.label.toLowerCase().includes(qLower);
      let childMatches = false;
      for (const child of node.children ?? []) {
        if (visit(child)) childMatches = true;
      }
      if (selfMatches || childMatches) {
        keep.add(node.id);
        return true;
      }
      return false;
    };
    for (const root of nodes) visit(root);
    return keep;
  }, [nodes, filtering, qLower]);

  const rows = useMemo(() => {
    const out: FlatRow[] = [];
    const walk = (list: readonly TreeNode[], depth: number, parentId: string | null) => {
      for (const node of list) {
        if (keepIds && !keepIds.has(node.id)) continue;
        const visibleChildren = (node.children ?? []).filter((c) => !keepIds || keepIds.has(c.id));
        const hasChildren = (node.children?.length ?? 0) > 0;
        const isExpanded = filtering ? visibleChildren.length > 0 : expanded.has(node.id);
        out.push({ node, depth, parentId, hasChildren, expanded: isExpanded });
        if (hasChildren && isExpanded) {
          walk(node.children ?? [], depth + 1, node.id);
        }
      }
    };
    walk(nodes, 0, null);
    return out;
  }, [nodes, keepIds, filtering, expanded]);

  useEffect(() => {
    if (rows.length === 0) return;
    if (!focusedId || !rows.some((r) => r.node.id === focusedId)) {
      const fallback =
        rows.find((r) => r.node.id === selectedId)?.node.id ?? rows[0]?.node.id ?? null;
      setFocusedId(fallback);
    }
  }, [rows, focusedId, selectedId]);

  const focusNode = useCallback((id: string) => {
    setFocusedId(id);
    const el = itemRefs.current.get(id);
    if (el) el.focus();
  }, []);

  const toggleExpand = useCallback((id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>, rowIndex: number) => {
    const row = rows[rowIndex];
    if (!row) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = rows[Math.min(rows.length - 1, rowIndex + 1)];
      if (next) focusNode(next.node.id);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = rows[Math.max(0, rowIndex - 1)];
      if (prev) focusNode(prev.node.id);
    } else if (event.key === 'Home') {
      event.preventDefault();
      const first = rows[0];
      if (first) focusNode(first.node.id);
    } else if (event.key === 'End') {
      event.preventDefault();
      const last = rows[rows.length - 1];
      if (last) focusNode(last.node.id);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      if (row.hasChildren && !row.expanded && !filtering) {
        toggleExpand(row.node.id);
      } else if (row.hasChildren && row.expanded) {
        const child = rows[rowIndex + 1];
        if (child && child.parentId === row.node.id) {
          focusNode(child.node.id);
        }
      }
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      if (row.hasChildren && row.expanded && !filtering) {
        toggleExpand(row.node.id);
      } else if (row.parentId) {
        focusNode(row.parentId);
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect?.(row.node);
    }
  };

  if (rows.length === 0) {
    return (
      <div
        role="tree"
        aria-label={ariaLabel}
        className={cn('px-3 py-4 text-sm text-fg-muted', className)}
      >
        {emptyText}
      </div>
    );
  }

  return (
    <div
      role="tree"
      aria-label={ariaLabel}
      className={cn('flex flex-col gap-0.5 select-none', className)}
    >
      {rows.map((row, idx) => {
        const isSelected = selectedId === row.node.id;
        const isFocusable = focusedId === row.node.id;
        const depthAttr = Math.min(row.depth, 8);
        return (
          <div
            key={row.node.id}
            ref={(el) => {
              if (el) itemRefs.current.set(row.node.id, el);
              else itemRefs.current.delete(row.node.id);
            }}
            role="treeitem"
            aria-level={row.depth + 1}
            aria-expanded={row.hasChildren ? row.expanded : undefined}
            aria-selected={isSelected}
            tabIndex={isFocusable ? 0 : -1}
            data-ol-tree-depth={depthAttr}
            onKeyDown={(e) => {
              const target = e.target instanceof Element ? e.target : null;
              if (!target || !e.currentTarget.contains(target)) return;
              if (target.closest('[data-ol-tree-action]')) return;
              handleKeyDown(e, idx);
            }}
            onClick={(e) => {
              const target = e.target instanceof Element ? e.target : null;
              if (!target || !e.currentTarget.contains(target)) return;
              if (target.closest('[data-ol-tree-action]')) return;
              setFocusedId(row.node.id);
              if (row.hasChildren && !filtering) {
                toggleExpand(row.node.id);
              }
              onSelect?.(row.node);
            }}
            className={cn(
              'group flex h-[var(--ol-size-control-sm)] items-center justify-between gap-2 rounded-control pr-2 text-sm outline-none cursor-pointer transition-colors duration-[var(--ol-duration-instant)] ease-standard',
              isSelected
                ? 'bg-accent-bg/65 font-medium text-fg shadow-rim-specular'
                : 'text-fg-muted hover:bg-fill-subtle hover:text-fg',
            )}
          >
            <div className="flex min-w-0 items-center gap-1.5">
              {row.hasChildren ? (
                <ChevronRight
                  aria-hidden="true"
                  className={cn(
                    'size-3.5 shrink-0 text-fg-subtle transition-transform duration-[var(--ol-duration-fast)] ease-spring',
                    row.expanded && 'rotate-90',
                  )}
                />
              ) : (
                <span className="size-3.5 shrink-0" aria-hidden="true" />
              )}
              <span
                className={cn('shrink-0', isSelected ? 'text-accent-text' : 'text-fg-subtle')}
                aria-hidden="true"
              >
                {row.node.icon ??
                  (row.hasChildren ? (
                    row.expanded ? (
                      <FolderOpen className="size-3.5" />
                    ) : (
                      <Folder className="size-3.5" />
                    )
                  ) : null)}
              </span>
              <span className="truncate tracking-[-0.005em]">
                {renderHighlighted(row.node.label, query)}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {row.node.count !== undefined && (
                <span className="font-mono text-[11px] tabular-nums text-fg-subtle">
                  {row.node.count}
                </span>
              )}
              {row.node.action && (
                <span data-ol-tree-action="" className="inline-flex items-center">
                  {row.node.action}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
