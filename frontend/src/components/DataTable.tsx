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
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  loading?: boolean;
  emptyMessage?: string;
}
export default function DataTable<T>({ data, columns, keyField, onEdit, onDelete, loading, emptyMessage = 'No items found.' }: DataTableProps<T>) {
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading...</div>;
  }
  if (data.length === 0) {
    return <div className="empty-state"><div className="empty-state-icon">📭</div><p className="empty-state-text">{emptyMessage}</p></div>;
  }
  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            {columns.map(col => <th key={String(col.key)}>{col.header}</th>)}
            {(onEdit || onDelete) && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {data.map(row => (
            <tr key={String(row[keyField])}>
              {columns.map(col => (
                <td key={String(col.key)}>
                  {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                </td>
              ))}
              {(onEdit || onDelete) && (
                <td className="actions-cell">
                  {onEdit && <button className="icon-btn" onClick={() => onEdit(row)} title="Edit">✏️</button>}
                  {onDelete && <button className="icon-btn danger" onClick={() => onDelete(row)} title="Delete">🗑️</button>}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}