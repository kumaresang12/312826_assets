import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  sortable?: boolean;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  sortBy?: string;
  order?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  emptyMessage?: string;
  actions?: (row: T) => React.ReactNode;
}
export default function DataTable<T>({ data, columns, loading, sortBy, order, onSort, emptyMessage = 'No data found', actions }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="data-table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={String(col.key)}>{col.header}</th>
              ))}
              {actions && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {[...Array(5)].map((_, i) => (
              <tr key={i}>
                {columns.map((col) => (
                  <td key={String(col.key)}>
                    <div className="loading-skeleton skeleton-cell" style={{ width: '80%', height: '20px' }} />
                  </td>
                ))}
                {actions && (
                  <td>
                    <div className="loading-skeleton skeleton-cell" style={{ width: '60px', height: '20px' }} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="data-table-wrapper">
        <div className="empty-state">
          <div className="empty-state-icon">📋</div>
          <div className="empty-state-title">{emptyMessage}</div>
        </div>
      </div>
    );
  }
  return (
    <div className="data-table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col) => {
              const isSorted = sortBy === String(col.key);
              const className = col.sortable
                ? `sortable ${isSorted ? (order === 'asc' ? 'sort-asc' : 'sort-desc') : ''}`
                : '';
              return (
                <th
                  key={String(col.key)}
                  className={className}
                  onClick={() => col.sortable && onSort && onSort(String(col.key))}
                >
                  {col.header}
                </th>
              );
            })}
            {actions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={idx}>
              {columns.map((col) => (
                <td key={String(col.key)}>
                  {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                </td>
              ))}
              {actions && <td className="actions-cell">{actions(row)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}