import React from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
  sortable?: boolean;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (row: T) => void;
  sortBy?: string;
  order?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  renderActions?: (row: T) => React.ReactNode;
}

export default function DataTable<T extends { id: string }>({
  data,
  columns,
  onRowClick,
  sortBy,
  order,
  onSort,
  renderActions
}: DataTableProps<T>) {
  return (
    <div className="table-container">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map(col => (
              <th
                key={String(col.key)}
                onClick={() => col.sortable !== false && onSort?.(String(col.key))}
              >
                {col.header}
                {sortBy === col.key && (order === 'asc' ? ' ↑' : ' ↓')}
              </th>
            ))}
            {renderActions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length + (renderActions ? 1 : 0)}>
                <div className="empty-state">
                  <div className="empty-state-icon">📭</div>
                  <div className="empty-state-title">No items found</div>
                  <p>Try adjusting your filters or create a new item.</p>
                </div>
              </td>
            </tr>
          ) : (
            data.map(row => (
              <tr key={row.id} onClick={() => onRowClick?.(row)}>
                {columns.map(col => (
                  <td key={String(col.key)} onClick={e => col.key === 'status' && e.stopPropagation()}>
                    {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '-')}
                  </td>
                ))}
                {renderActions && (
                  <td className="actions-cell" onClick={e => e.stopPropagation()}>
                    {renderActions(row)}
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}