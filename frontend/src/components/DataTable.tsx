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
  loading?: boolean;
  emptyMessage?: string;
}
export default function DataTable<T extends { id: string }>({
  data,
  columns,
  onEdit,
  onDelete,
  onView,
  loading,
  emptyMessage = 'No items found.',
}: DataTableProps<T>) {
  if (loading) {
    return <div className="loading">Loading...</div>;
  }
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📭</div>
        <p>{emptyMessage}</p>
      </div>
    );
  }
  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={String(col.key)}>{col.header}</th>
            ))}
            {(onEdit || onDelete || onView) && <th>Actions</th>}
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
              {(onEdit || onDelete || onView) && (
                <td>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    {onView && (
                      <button className="btn btn-secondary btn-sm" onClick={() => onView(row)}>
                        View
                      </button>
                    )}
                    {onEdit && (
                      <button className="btn-icon" onClick={() => onEdit(row)} title="Edit">
                        ✏️
                      </button>
                    )}
                    {onDelete && (
                      <button className="btn-icon" onClick={() => onDelete(row)} title="Delete">
                        🗑️
                      </button>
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