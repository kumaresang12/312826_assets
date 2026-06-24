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
  extraActions?: (row: T) => React.ReactNode;
}
export default function DataTable<T extends { id: string }>({
  data,
  columns,
  onEdit,
  onDelete,
  onView,
  extraActions,
}: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📭</div>
        <div className="empty-state-text">No items found</div>
      </div>
    );
  }
  return (
    <div className="data-table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={String(col.key)}>{col.header}</th>
            ))}
            {(onEdit || onDelete || onView || extraActions) && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.id}>
              {columns.map((col) => (
                <td key={String(col.key)}>
                  {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '-')}
                </td>
              ))}
              {(onEdit || onDelete || onView || extraActions) && (
                <td>
                  <div className="actions-cell">
                    {onView && (
                      <button className="icon-btn" onClick={() => onView(row)} title="View">
                        👁️
                      </button>
                    )}
                    {onEdit && (
                      <button className="icon-btn" onClick={() => onEdit(row)} title="Edit">
                        ✏️
                      </button>
                    )}
                    {onDelete && (
                      <button className="icon-btn icon-btn-danger" onClick={() => onDelete(row)} title="Delete">
                        🗑️
                      </button>
                    )}
                    {extraActions && extraActions(row)}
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