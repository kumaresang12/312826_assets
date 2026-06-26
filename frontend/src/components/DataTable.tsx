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
  rowClassName?: (row: T) => string;
  loading?: boolean;
  emptyMessage?: string;
}
export default function DataTable<T>({ data, columns, onRowClick, rowClassName, loading, emptyMessage = 'No data found' }: DataTableProps<T>) {
  if (loading) {
    return <div className="loading">Loading...</div>;
  }
  if (data.length === 0) {
    return <div className="empty-state"><p>{emptyMessage}</p></div>;
  }
  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            {columns.map(col => (
              <th key={String(col.key)}>{col.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr
              key={idx}
              onClick={() => onRowClick?.(row)}
              className={`${onRowClick ? 'clickable-row' : ''} ${rowClassName?.(row) || ''}`}
            >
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