import type { ReactNode } from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  width?: string;
  render?: (value: T[keyof T], row: T) => ReactNode;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (row: T) => void;
  loading?: boolean;
  emptyMessage?: string;
}
export default function DataTable<T>({ data, columns, onRowClick, loading, emptyMessage = 'No data found.' }: DataTableProps<T>) {
  if (loading) {
    return (
      <div style={{ padding: 20 }}>
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="loading-skeleton" style={{ height: 53, marginBottom: 1 }} />
        ))}
      </div>
    );
  }
  if (data.length === 0) {
    return <div className="empty-state">{emptyMessage}</div>;
  }
  return (
    <div>
      {data.map((row, idx) => (
        <div
          key={idx}
          className="task-table-row"
          onClick={() => onRowClick?.(row)}
          style={{ cursor: onRowClick ? 'pointer' : 'default' }}
        >
          {columns.map(col => (
            <div key={String(col.key)} className="task-cell" style={{ width: col.width, flex: col.width ? undefined : 1 }}>
              {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}