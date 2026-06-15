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
  onSort?: (key: keyof T) => void;
  sortKey?: keyof T;
  sortOrder?: 'asc' | 'desc';
}
export default function DataTable<T>({ data, columns, onSort, sortKey, sortOrder }: DataTableProps<T>) {
  return (
    <div className="table-container">
      <div className="table-header">
        {columns.map((col) => (
          <button
            key={String(col.key)}
            className={`table-header-cell ${col.width || ''}`}
            onClick={() => onSort?.(col.key)}
            style={{ minWidth: col.width }}
          >
            {col.header}
            {sortKey === col.key && (
              <span>{sortOrder === 'asc' ? '↑' : '↓'}</span>
            )}
          </button>
        ))}
      </div>
      {data.map((row, idx) => (
        <div key={idx} className="table-row">
          {columns.map((col) => (
            <div key={String(col.key)} className={col.width || ''} style={{ minWidth: col.width }}>
              {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}