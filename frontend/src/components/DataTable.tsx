import React from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  sortable?: boolean;
  className?: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (field: string) => void;
  loading?: boolean;
  emptyMessage?: string;
}

export default function DataTable<T extends { id: string }>({ 
  data, 
  columns, 
  sortBy, 
  sortOrder, 
  onSort,
  loading,
  emptyMessage = 'No data found.'
}: DataTableProps<T>) {
  if (loading) {
    return <div className="loading-spinner">Loading...</div>;
  }

  if (data.length === 0) {
    return <div className="empty-state">{emptyMessage}</div>;
  }

  return (
    <table className="task-table">
      <thead>
        <tr>
          {columns.map(col => (
            <th 
              key={String(col.key)} 
              className={`${col.className || ''} ${col.sortable ? 'sortable' : ''}`}
              onClick={() => col.sortable && onSort?.(String(col.key))}
            >
              <div className="th-content">
                <span>{col.header}</span>
                {col.sortable && sortBy === col.key && (
                  <span>{sortOrder === 'asc' ? '▲' : '▼'}</span>
                )}
              </div>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map(row => (
          <tr key={row.id}>
            {columns.map(col => (
              <td key={String(col.key)} className={col.className || ''}>
                {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}