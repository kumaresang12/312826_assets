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
  onSort?: (key: keyof T) => void;
  sortKey?: keyof T;
  sortOrder?: 'asc' | 'desc';
  loading?: boolean;
  emptyMessage?: string;
}
export default function DataTable<T extends { id: string }>({ data, columns, onSort, sortKey, sortOrder, loading, emptyMessage = 'No data found.' }: DataTableProps<T>) {
  if (loading) {
    return <div className="loading-spinner">Loading...</div>;
  }
  if (data.length === 0) {
    return <div className="empty-state">{emptyMessage}</div>;
  }
  return (
    <table className="data-table">
      <thead>
        <tr>
          {columns.map(col => (
            <th key={String(col.key)} className={`${col.className || ''} ${onSort ? 'sortable' : ''}`} onClick={() => onSort?.(col.key)}>
              <div className="th-content">
                <span>{col.header}</span>
                {onSort && (
                  <svg className="sort-icon" viewBox="0 0 12 12" fill="none">
                    <path d="M6 2v8M8 8l-2 2-2-2M4 4l2-2 2 2" stroke={sortKey === col.key ? '#1B203C' : '#75787A'} strokeLinecap="round" strokeLinejoin="round" opacity={sortKey === col.key ? 1 : 0.5}/>
                  </svg>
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
              <td key={String(col.key)} className={col.className}>
                {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}