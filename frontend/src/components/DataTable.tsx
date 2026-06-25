import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  onRowClick?: (row: T) => void;
  keyField: keyof T;
}
export default function DataTable<T>({ data, columns, loading, onRowClick, keyField }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="table-container">
        <table className="data-table">
          <thead><tr>{columns.map(col => <th key={String(col.key)}>{col.header}</th>)}</tr></thead>
          <tbody>
            {[...Array(5)].map((_, i) => (
              <tr key={i} className="skeleton-row">
                {columns.map(col => <td key={String(col.key)}><div className="loading-skeleton"></div></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="table-container">
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <p>No records found</p>
        </div>
      </div>
    );
  }
  return (
    <div className="table-container">
      <table className="data-table">
        <thead><tr>{columns.map(col => <th key={String(col.key)}>{col.header}</th>)}</tr></thead>
        <tbody>
          {data.map(row => (
            <tr key={String(row[keyField])} onClick={() => onRowClick?.(row)} className={onRowClick ? 'row-clickable' : ''}>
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