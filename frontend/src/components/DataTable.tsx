import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
  sortable?: boolean;
  width?: string;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  loading?: boolean;
  emptyMessage?: string;
}
export default function DataTable<T>({ data, columns, sortBy, sortOrder, onSort, loading, emptyMessage = 'No data found' }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>{columns.map(col => <th key={String(col.key)} style={{ width: col.width }}>{col.header}</th>)}</tr>
          </thead>
          <tbody>
            {[...Array(5)].map((_, i) => (
              <tr key={i} className="skeleton-row">
                {columns.map(col => (
                  <td key={String(col.key)}>
                    <div style={{ height: 20, background: 'var(--color-text-secondary)', borderRadius: 4, opacity: 0.3 }} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">
          <img src="/icons/svg-25.svg" alt="" style={{ width: 48, height: 48, opacity: 0.3 }} />
        </div>
        <p>{emptyMessage}</p>
      </div>
    );
  }
  return (
    <div className="table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map(col => (
              <th key={String(col.key)} style={{ width: col.width }}>
                {col.sortable && onSort ? (
                  <div className="sort-header" onClick={() => onSort(String(col.key))}>
                    <span>{col.header}</span>
                    <img src="/icons/svg-3.svg" alt="Sort" style={{ width: 12, height: 12, opacity: sortBy === col.key ? 1 : 0.5, transform: sortBy === col.key && sortOrder === 'asc' ? 'rotate(180deg)' : 'none' }} />
                  </div>
                ) : col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={idx}>
              {columns.map(col => (
                <td key={String(col.key)}>
                  {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}