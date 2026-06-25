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
  renderActions?: (row: T) => React.ReactNode;
}
export default function DataTable<T>({ data, columns, onView, onEdit, onDelete, renderActions }: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📭</div>
        <div className="empty-state-text">No records found</div>
      </div>
    );
  }
  return (
    <table className="data-table">
      <thead>
        <tr>
          {columns.map((col) => (<th key={String(col.key)}>{col.header}</th>))}
          {(onView || onEdit || onDelete || renderActions) && <th>Actions</th>}
        </tr>
      </thead>
      <tbody>
        {data.map((row, idx) => (
          <tr key={idx}>
            {columns.map((col) => (
              <td key={String(col.key)}>
                {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
              </td>
            ))}
            {(onView || onEdit || onDelete || renderActions) && (
              <td className="actions-cell">
                {renderActions ? renderActions(row) : (
                  <>
                    {onView && (<button className="icon-btn view" onClick={() => onView(row)} title="View">👁️</button>)}
                    {onEdit && (<button className="icon-btn edit" onClick={() => onEdit(row)} title="Edit">✏️</button>)}
                    {onDelete && (<button className="icon-btn delete" onClick={() => onDelete(row)} title="Delete">🗑️</button>)}
                  </>
                )}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}