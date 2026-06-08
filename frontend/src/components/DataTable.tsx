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
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  loading?: boolean;
  emptyMessage?: string;
}
export default function DataTable<T>({ data, columns, sortBy, sortOrder, onSort, loading, emptyMessage = 'No data found' }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="data-table-wrap">
        <table className="data-table">
          <thead className="data-table-header">
            <tr>{columns.map(col => <th key={String(col.key)}>{col.header}</th>)}</tr>
          </thead>
          <tbody>
            {[...Array(5)].map((_, i) => (
              <tr key={i}>
                {columns.map(col => (
                  <td key={String(col.key)}><div className="loading-skeleton" style={{ height: 20, width: '80%' }} /></td>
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
      <div className="data-table-wrap">
        <div className="empty-state">{emptyMessage}</div>
      </div>
    );
  }
  return (
    <div className="data-table-wrap">
      <table className="data-table">
        <thead className="data-table-header">
          <tr>
            {columns.map(col => (
              <th key={String(col.key)}>
                {col.sortable && onSort ? (
                  <button onClick={() => onSort(String(col.key))}>
                    {col.header}
                    <svg viewBox="0 0 12 12">
                      <path d="M6 2v8M3 5l3-3 3 3" style={{ opacity: sortBy === col.key && sortOrder === 'asc' ? 1 : 0.3 }} />
                      <path d="M3 7l3 3 3-3" style={{ opacity: sortBy === col.key && sortOrder === 'desc' ? 1 : 0.3 }} />
                    </svg>
                  </button>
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