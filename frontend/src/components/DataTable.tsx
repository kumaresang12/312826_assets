import React from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  className?: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  onSort?: (key: keyof T) => void;
  sortKey?: keyof T;
  sortOrder?: 'asc' | 'desc';
}

export default function DataTable<T>({ data, columns, loading, onSort, sortKey, sortOrder }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="data-table-wrapper">
        <table className="data-table">
          <thead className="data-table-header">
            <tr>
              {columns.map((col) => (
                <th key={String(col.key)} className={col.className}>
                  <span>{col.header}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="data-table-body">
            {[1, 2, 3, 4, 5].map((i) => (
              <tr key={i}>
                {columns.map((col) => (
                  <td key={String(col.key)}>
                    <div className="loading-skeleton" style={{ height: 20, width: '80%' }} />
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
      <div className="data-table-wrapper">
        <table className="data-table">
          <thead className="data-table-header">
            <tr>
              {columns.map((col) => (
                <th key={String(col.key)} className={col.className}>
                  <span>{col.header}</span>
                </th>
              ))}
            </tr>
          </thead>
        </table>
        <div className="empty-state">
          <span className="empty-state-text">No tasks pending</span>
        </div>
      </div>
    );
  }

  return (
    <div className="data-table-wrapper">
      <table className="data-table">
        <thead className="data-table-header">
          <tr>
            {columns.map((col) => (
              <th key={String(col.key)} className={col.className}>
                <div
                  className="data-table-header-cell"
                  onClick={() => onSort && onSort(col.key)}
                  style={{ cursor: onSort ? 'pointer' : 'default' }}
                >
                  <span>{col.header}</span>
                  {onSort && sortKey === col.key && (
                    <span style={{ fontSize: 10 }}>{sortOrder === 'asc' ? '↑' : '↓'}</span>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="data-table-body">
          {data.map((row, idx) => (
            <tr key={idx}>
              {columns.map((col) => (
                <td key={String(col.key)} className={col.className}>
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