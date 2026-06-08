import type { ReactNode } from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => ReactNode;
}
interface Props<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  onSort?: (key: keyof T) => void;
  sortBy?: keyof T;
  sortOrder?: 'asc' | 'desc';
}
export default function DataTable<T>({ data, columns, loading, onSort, sortBy, sortOrder }: Props<T>) {
  if (loading) {
    return (
      <div className="table-container">
        <div className="table-header">
          {columns.map((col, i) => (
            <div key={i} className="table-header-cell">{col.header}</div>
          ))}
        </div>
        {[1,2,3,4,5].map(i => (
          <div key={i} className="table-row">
            {columns.map((_, j) => (
              <div key={j} className="table-cell"><div className="loading-skeleton" /></div>
            ))}
          </div>
        ))}
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="table-container">
        <div className="empty-state">No items found.</div>
      </div>
    );
  }
  return (
    <div className="table-container">
      <div className="table-header">
        {columns.map((col, i) => (
          <div key={i} className="table-header-cell" onClick={() => onSort?.(col.key)} style={{cursor: onSort ? 'pointer' : 'default'}}>
            {col.header}
            {onSort && (
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d={sortBy === col.key && sortOrder === 'asc' ? "M3 7L6 4L9 7" : sortBy === col.key && sortOrder === 'desc' ? "M3 5L6 8L9 5" : "M3 4L6 7L9 4M3 8L6 5L9 8"} stroke="currentColor" strokeWidth="1.5"/>
              </svg>
            )}
          </div>
        ))}
      </div>
      {data.map((row, idx) => (
        <div key={idx} className="table-row">
          {columns.map((col, j) => (
            <div key={j} className="table-cell">
              {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}