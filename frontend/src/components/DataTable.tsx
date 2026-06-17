import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyField: keyof T;
  loading?: boolean;
  emptyMessage?: string;
}
export default function DataTable<T>({ data, columns, keyField, loading, emptyMessage = 'No records found.' }: DataTableProps<T>) {
  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }
  if (data.length === 0) {
    return <div className="empty-state"><div className="empty-icon">📭</div><p>{emptyMessage}</p></div>;
  }
  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>{columns.map(col => <th key={String(col.key)}>{col.header}</th>)}</tr>
        </thead>
        <tbody>
          {data.map(row => (
            <tr key={String(row[keyField])}>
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