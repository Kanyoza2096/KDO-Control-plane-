import { useBackendQuery } from '../../hooks/useBackendQuery';
import { AwaitingTelemetry, asList } from './AwaitingTelemetry';
import { displayMetric } from '../../utils/formatters';

type Fetcher = () => Promise<any>;

/**
 * Pure-projector list shell: loads from backend, shows rows or honest empty state.
 */
export function LiveResourceList({
  queryKey,
  fetcher,
  listKeys = ['items', 'data', 'results', 'records'],
  title,
  columns,
  renderRow,
  emptyHint,
}: {
  queryKey: string | readonly unknown[];
  fetcher: Fetcher;
  listKeys?: string[];
  title?: string;
  columns?: string[];
  renderRow?: (item: any, idx: number) => any;
  emptyHint?: string;
}) {
  const { data, isLoading, isError, error } = useBackendQuery(queryKey, fetcher);
  const rows = asList(data, listKeys);

  if (isLoading) {
    return <AwaitingTelemetry label="Loading from backend…" />;
  }
  if (isError) {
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

  return (
    <div className="rounded-xl border border-slate-800 overflow-hidden">
      {title && (
        <div className="px-4 py-2 border-b border-slate-800 font-mono text-xs text-slate-400 flex justify-between">
          <span>{title}</span>
          <span>{displayMetric(rows.length)} rows</span>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-left font-mono text-xs">
          {columns && columns.length > 0 && (
            <thead>
              <tr className="border-b border-slate-800 text-slate-500 text-[11px] uppercase">
                {columns.map((c) => (
                  <th key={c} className="px-4 py-2 font-medium">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {rows.map((item, idx) =>
              renderRow ? (
                renderRow(item, idx)
              ) : (
                <tr key={item.id ?? idx} className="border-b border-slate-900/80 text-slate-300">
                  <td className="px-4 py-2">{item.name || item.title || item.id || JSON.stringify(item).slice(0, 80)}</td>
                  <td className="px-4 py-2 text-slate-500">{item.status || item.state || '—'}</td>
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
