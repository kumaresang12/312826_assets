import React from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (row: T) => void;
  loading?: boolean;
  emptyMessage?: string;
  actions?: (row: T) => React.ReactNode;
}

export default function DataTable<T>({ data, columns, onRowClick, loading, emptyMessage = 'No data found.', actions }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="card">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col, i) => <th key={i}>{col.header}</th>)}
              {actions && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {[...Array(5)].map((_, i) => (
              <tr key={i}>
                {columns.map((_, j) => (
                  <td key={j}><div className="loading-skeleton skeleton-cell" /></td>
                ))}
                {actions && <td><div className="loading-skeleton skeleton-cell" style={{ width: 80 }} /></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="card">
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <div className="empty-title">{emptyMessage}</div>
          <p className="empty-text">Create a new record to get started.</p>
        </div>
      </div>
    );
  }
  return (
    <div className="card">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col, i) => <th key={i}>{col.header}</th>)}
            {actions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={i} className={onRowClick ? 'clickable' : ''} onClick={() => onRowClick?.(row)}>
              {columns.map((col, j) => (
                <td key={j}>{col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}</td>
              ))}
              {actions && <td onClick={e => e.stopPropagation()}><div className="actions-cell">{actions(row)}</div></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}