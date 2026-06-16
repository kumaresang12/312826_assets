import React from 'react';
export interface Column<T> {
  key: keyof T | 'actions';
  header: string;
  render?: (value: T[keyof T] | undefined, row: T) => React.ReactNode;
  width?: string;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
  emptyIcon?: string;
}
function DataTable<T>({ data, columns, onRowClick, emptyMessage = 'No data found', emptyIcon = '📭' }: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">{emptyIcon}</div>
        <div className="empty-title">{emptyMessage}</div>
        <div className="empty-text">Try adjusting your search or filters</div>
      </div>
    );
  }
  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            {columns.map(col => (
              <th key={String(col.key)} style={{ width: col.width }}>{col.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr
              key={idx}
              onClick={() => onRowClick?.(row)}
              style={{ cursor: onRowClick ? 'pointer' : 'default' }}
            >
              {columns.map(col => (
                <td key={String(col.key)}>
                  {col.render
                    ? col.render(col.key === 'actions' ? undefined : row[col.key as keyof T], row)
                    : col.key !== 'actions' ? String(row[col.key as keyof T] ?? '-') : null
                  }
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export default DataTable;