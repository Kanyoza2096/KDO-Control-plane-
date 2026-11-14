import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { Search, X } from 'lucide-react';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { AwaitingTelemetry, asList } from './AwaitingTelemetry';
import { displayMetric } from '../../utils/formatters';
import { sanitizeBackendPayload } from '../../lib/backendPayloadRegistry';
import { StructuredRecord } from './StructuredRecord';

type Fetcher = () => Promise<any>;

/**
 * A single column definition.
 *
 * - `string`: legacy label-only mode. Renders the item's first
 *   "name-like" field + a per-row "Inspect" expander.
 * - `ColumnDef`: explicit column. Label + renderer + optional layout.
 */
export type ColumnDef = {
  label: string;
  render: (row: any, idx: number) => ReactNode;
  width?: string;
  align?: 'left' | 'center' | 'right';
  headerHint?: string;
};

export type Column = string | ColumnDef;

function isColumnDef(col: Column): col is ColumnDef {
  return typeof col === 'object' && col !== null && 'render' in col;
}

/**
 * Pick the first name-shaped field from a row.
 *
 * The fallback order is chosen so that the most human-readable field
 * wins. When a row has `brand_name`, we render "Ships & Shrugs"; when it
 * has `brand_id`, we render the id (still better than a JSON blob).
 *
 * The previous version only checked `name`, `title`, `id`, `record_id`.
 * Brand rows have none of those, so every row fell through to
 * `JSON.stringify(...).slice(0, 80)` — that's why the Scheduler page
 * showed raw JSON in the "Schedule / id" column instead of the brand
 * name.
 */
function primaryLabel(item: any): ReactNode {
  if (!item || typeof item !== 'object') return String(item ?? '—');
  const candidates = [
    'name',
    'title',
    'label',
    'display_name',
    'brand_name',
    'workspace_name',
    'account_name',
    'member_name',
    'service_name',
    'repo_name',
    'repository_name',
    'subject',
    'email',
    'slug',
    'brand_id',
    'workspace_id',
    'account_id',
    'id',
    'record_id',
  ];
  for (const key of candidates) {
    const v = item[key];
    if (typeof v === 'string' && v.trim()) return v;
    if (typeof v === 'number') return v;
  }
  const safe = sanitizeBackendPayload(item);
  const count = safe && typeof safe === 'object' ? Object.keys(safe).length : 0;
  return <span className="text-slate-400">Backend record · {count || 'limited'} fields</span>;
}

/**
 * Pure-projector list shell: loads from backend, shows rows or honest empty state.
 *
 * Three rendering modes:
 *
 *   1. Default 2-column (legacy): "primary label + status" for every
 *      page that doesn't pass `columns` or `renderRow`. Uses
 *      `primaryLabel()` to pick the most human-readable field.
 *
 *   2. Explicit columns (elite): pass `columns: Column[]` with at least
 *      one `ColumnDef`. Each column has an explicit renderer. This is
 *      the "graduate from debug inspector to product table" mode.
 *
 *   3. Custom row (legacy escape hatch): pass `renderRow` to render
 *      each row's `<tr>` yourself. Used by a few pages that need
 *      layout the generic table can't express.
 *
 * The `cells` prop is a shorthand for elite mode without writing
 * renderers: pass `cells={[{ key: 'brand_name', label: 'Brand' }]}`.
 */
export function LiveResourceList({
  queryKey,
  fetcher,
  listKeys = ['items', 'data', 'results', 'records'],
  title,
  columns,
  cells,
  renderRow,
  emptyHint,
  rowKey,
  density = 'comfortable',
  showInspector = true,
}: {
  queryKey: string | readonly unknown[];
  fetcher: Fetcher;
  listKeys?: string[];
  title?: string;
  columns?: Column[];
  cells?: Array<{
    key: string;
    label: string;
    format?: (value: any, row: any) => ReactNode;
    render?: (row: any, idx: number) => ReactNode;
    width?: string;
    align?: 'left' | 'center' | 'right';
  }>;
  renderRow?: (item: any, idx: number) => any;
  emptyHint?: string;
  rowKey?: (row: any, idx: number) => string | number;
  density?: 'compact' | 'comfortable';
  showInspector?: boolean;
}) {
  const { data, isLoading, isError, error } = useBackendQuery(queryKey, fetcher);
  const [search, setSearch] = useState('');
  const rows = asList(data, listKeys);

  const filteredRows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((item: any) =>
      JSON.stringify(sanitizeBackendPayload(item)).toLowerCase().includes(needle)
    );
  }, [rows, search]);

  const resolvedColumns: Column[] = useMemo(() => {
    if (cells && cells.length > 0) {
      return cells.map((c) => ({
        label: c.label,
        width: c.width,
        align: c.align,
        render: c.render
          ? (row: any, idx: number) => c.render!(row, idx)
          : (row: any) => {
              const raw = c.key.includes('.')
                ? c.key.split('.').reduce((acc: any, part) => acc?.[part], row)
                : row?.[c.key];
              return c.format ? c.format(raw, row) : defaultCellValue(raw);
            },
      })) satisfies ColumnDef[];
    }
    if (columns && columns.length > 0) return columns;
    return [];
  }, [cells, columns]);

  const hasExplicitColumns = resolvedColumns.some(isColumnDef);

  if (isLoading && !rows.length) {
    return <AwaitingTelemetry label="Loading from backend…" />;
  }
  if (isError && !rows.length) {
    return <AwaitingTelemetry error={error?.message || 'Request failed'} />;
  }
  if (!rows.length) {
    return (
      <AwaitingTelemetry
        label="No records from backend"
        detail={emptyHint || 'Endpoint returned an empty list'}
      />
    );
  }

  const rowPad = density === 'compact' ? 'px-3 py-1.5' : 'px-4 py-2.5';
  const headPad = density === 'compact' ? 'px-3 py-1.5' : 'px-4 py-2';

  return (
    <div className="rounded-xl border border-slate-800 overflow-hidden">
      {title && (
        <div className="px-4 py-2 border-b border-slate-800 font-mono text-xs text-slate-400 flex justify-between">
          <span className="flex items-center gap-2">{title}<span className={`rounded-full px-2 py-0.5 text-[9px] ${isError ? 'bg-amber-400/10 text-amber-300' : 'bg-emerald-400/10 text-emerald-300'}`}>{isError ? 'STALE SNAPSHOT' : 'OBSERVED'}</span></span>
          <span>{displayMetric(filteredRows.length)} / {displayMetric(rows.length)} rows</span>
        </div>
      )}
      {isError && <div role="status" className="border-b border-amber-400/15 bg-amber-400/[.04] px-3 py-2 text-[10px] text-amber-200">Refresh failed: {error?.message || 'request failed'}. Last successful rows are retained and may be stale.</div>}
      <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-950/30 px-3 py-2 text-slate-500">
        <Search className="h-3.5 w-3.5 shrink-0" />
        <input
          aria-label={`Search ${title || 'backend records'}`}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search every sanitized field…"
          className="min-w-0 flex-1 bg-transparent py-1 text-xs text-slate-200 outline-none placeholder:text-slate-600"
        />
        {search && (
          <button
            type="button"
            aria-label="Clear record search"
            onClick={() => setSearch('')}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {filteredRows.length === 0 ? (
        <div className="p-5 text-center text-xs text-slate-500">
          {rows.length ? 'No records match this search.' : 'No records available.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            {hasExplicitColumns && resolvedColumns.length > 0 && (
              <thead>
                <tr className="border-b border-slate-800 text-slate-500 text-[11px] uppercase">
                  {resolvedColumns.map((c, i) => {
                    const def = isColumnDef(c) ? c : null;
                    return (
                      <th
                        key={`${typeof c === 'string' ? c : c.label}-${i}`}
                        className={`${headPad} font-medium`}
                        style={{ width: def?.width, textAlign: def?.align }}
                        title={def?.headerHint}
                      >
                        {typeof c === 'string' ? c : c.label}
                      </th>
                    );
                  })}
                  {showInspector && (
                    <th className={`${headPad} font-medium w-8`} aria-label="Inspect" />
                  )}
                </tr>
              </thead>
            )}
            <tbody>
              {filteredRows.map((item, idx) => {
                const key = rowKey
                  ? rowKey(item, idx)
                  : item?.id ?? item?.record_id ?? item?.brand_id ?? idx;

                if (renderRow && !hasExplicitColumns) {
                  return <Fragment key={key}>{renderRow(item, idx)}</Fragment>;
                }

                if (hasExplicitColumns) {
                  return (
                    <tr
                      key={key}
                      className="border-b border-slate-900/80 text-slate-300 align-top hover:bg-slate-950/40 transition-colors"
                    >
                      {resolvedColumns.map((c, colIdx) => {
                        if (isColumnDef(c)) {
                          return (
                            <td
                              key={colIdx}
                              className={rowPad}
                              style={{ textAlign: c.align }}
                            >
                              {c.render(item, idx)}
                            </td>
                          );
                        }
                        return (
                          <td key={colIdx} className={rowPad}>
                            {defaultLegacyCell(item, colIdx, c)}
                          </td>
                        );
                      })}
                      {showInspector && (
                        <td className={`${rowPad} text-right`}>
                          <details className="inline-block">
                            <summary
                              className="cursor-pointer text-[10px] text-slate-600 hover:text-cyan-300 select-none"
                              aria-label="Inspect full sanitized record"
                              title="Inspect full sanitized record"
                            >
                              ⋯
                            </summary>
                            <StructuredRecord value={sanitizeBackendPayload(item)} className="mt-2 min-w-[280px] max-w-[70vw] text-left"/>
                          </details>
                        </td>
                      )}
                    </tr>
                  );
                }

                // Default 2-column layout — with the primaryLabel() fix
                // so non-{name,title,id,record_id} entities render a
                // readable label instead of a JSON blob.
                return (
                  <tr
                    key={key}
                    className="border-b border-slate-900/80 text-slate-300 align-top hover:bg-slate-950/40 transition-colors"
                  >
                    <td className={rowPad}>
                      <div className="break-words">{primaryLabel(item)}</div>
                      {showInspector && (
                        <details className="mt-2 max-w-[70vw]">
                          <summary className="cursor-pointer text-[10px] text-cyan-300/80 hover:text-cyan-200">
                            Inspect full sanitized record
                          </summary>
                          <StructuredRecord value={sanitizeBackendPayload(item)} className="mt-2 min-w-[280px] max-w-[70vw] text-left"/>
                        </details>
                      )}
                    </td>
                    <td className={`${rowPad} text-slate-500 whitespace-nowrap`}>
                      {item.status || item.state || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/**
 * Renders the raw value of a cell in "elite" mode when the caller
 * supplied a `cells` entry without an explicit `render`.
 */
function defaultCellValue(value: any): ReactNode {
  if (value === null || value === undefined) {
    return <span className="text-slate-600">—</span>;
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-slate-600">—</span>;
    if (value.every((v) => v === null || ['string', 'number', 'boolean'].includes(typeof v))) return value.map(String).join(', ');
    return `${value.length} records`;
  }
  if (typeof value === 'object') {
    const count = Object.keys(value).length;
    return <span className="text-slate-400">{count} fields</span>;
  }
  return String(value);
}

/**
 * Legacy cell fallback for a "string" column mixed with `ColumnDef`s.
 */
function defaultLegacyCell(item: any, idx: number, label: string): ReactNode {
  if (idx === 0) {
    return <div className="break-words">{primaryLabel(item)}</div>;
  }
  if (idx === 1) {
    return <span className="text-slate-500 whitespace-nowrap">{item.status || item.state || '—'}</span>;
  }
  return <span className="text-slate-500">—</span>;
}

export type { Column as LiveResourceColumn };
