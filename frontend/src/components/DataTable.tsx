import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  onView?: (row: T) => void;
}
function DataTable<T extends { id: string }>({ data, columns, onEdit, onDelete, onView }: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <p>No records found</p>
      </div>
    );
  }
  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            {columns.map(col => (
              <th key={String(col.key)}>{col.header}</th>
            ))}
            {(onEdit || onDelete || onView) && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {data.map(row => (
            <tr key={row.id}>
              {columns.map(col => (
                <td key={String(col.key)}>
                  {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                </td>
              ))}
              {(onEdit || onDelete || onView) && (
                <td>
                  <div className="actions">
                    {onView && (
                      <button className="btn btn-icon" onClick={() => onView(row)} title="View">👁️</button>
                    )}
                    {onEdit && (
                      <button className="btn btn-icon" onClick={() => onEdit(row)} title="Edit">✏️</button>
                    )}
                    {onDelete && (
                      <button className="btn btn-icon" onClick={() => onDelete(row)} title="Delete">🗑️</button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export default DataTable;