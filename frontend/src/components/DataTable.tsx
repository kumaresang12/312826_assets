import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onView?: (row: T) => void;
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
}
export default function DataTable<T extends { id: string }>({ data, columns, onView, onEdit, onDelete }: DataTableProps<T>) {
  return (
    <table className="data-table">
      <thead>
        <tr>
          {columns.map((col) => (
            <th key={String(col.key)}>{col.header}</th>
          ))}
          {(onView || onEdit || onDelete) && <th>Actions</th>}
        </tr>
      </thead>
      <tbody>
        {data.map((row) => (
          <tr key={row.id}>
            {columns.map((col) => (
              <td key={String(col.key)}>
                {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
              </td>
            ))}
            {(onView || onEdit || onDelete) && (
              <td className="actions-cell">
                {onView && (
                  <button className="btn btn-icon" onClick={() => onView(row)} title="View">👁️</button>
                )}
                {onEdit && (
                  <button className="btn btn-icon" onClick={() => onEdit(row)} title="Edit">✏️</button>
                )}
                {onDelete && (
                  <button className="btn btn-icon" onClick={() => onDelete(row)} title="Delete">🗑️</button>
                )}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}