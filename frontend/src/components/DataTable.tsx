import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onSort?: (key: keyof T) => void;
  sortBy?: keyof T;
  sortOrder?: 'asc' | 'desc';
  loading?: boolean;
  emptyMessage?: string;
}
export default function DataTable<T>({ data, columns, onSort, sortBy, sortOrder, loading, emptyMessage = 'No data found' }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="task-table">
        <div className="task-table-header">
          {columns.map(col => (
            <div key={String(col.key)} className="table-header-cell">{col.header}</div>
          ))}
        </div>
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="task-row">
            {columns.map(col => (
              <div key={String(col.key)} className="task-cell">
                <div className="loading-skeleton" style={{ height: 16, width: '80%' }}></div>
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="task-table">
        <div className="task-table-header">
          {columns.map(col => (
            <div key={String(col.key)} className="table-header-cell">{col.header}</div>
          ))}
        </div>
        <div className="empty-state">
          <div className="empty-state-text">{emptyMessage}</div>
        </div>
      </div>
    );
  }
  return (
    <div className="task-table">
      <div className="task-table-header">
        {columns.map(col => (
          <div key={String(col.key)} className="table-header-cell" onClick={() => onSort?.(col.key)} style={{ cursor: onSort ? 'pointer' : 'default' }}>
            {col.header}
            {onSort && (
              <svg viewBox="0 0 12 12">
                <path d="M3 4h6M4 6h4M5 8h2" stroke={sortBy === col.key ? 'var(--color-secondary)' : 'var(--color-primary)'} fill="none"/>
              </svg>
            )}
          </div>
        ))}
      </div>
      {data.map((row, idx) => (
        <div key={idx} className="task-row">
          {columns.map(col => (
            <div key={String(col.key)} className="task-cell">
              {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}