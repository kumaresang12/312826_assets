import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
  width?: string;
  className?: string;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (row: T) => void;
}
export default function DataTable<T>({ data, columns, onRowClick }: DataTableProps<T>) {
  return (
    <div className="task-table">
      <div className="task-table-header">
        {columns.map((col, i) => (
          <div key={i} className={`table-header-cell ${col.className || ''}`} style={{ width: col.width }}>
            <span>{col.header}</span>
          </div>
        ))}
      </div>
      {data.map((row, i) => (
        <div key={i} className="task-row" onClick={() => onRowClick?.(row)} style={{ cursor: onRowClick ? 'pointer' : 'default' }}>
          {columns.map((col, j) => (
            <div key={j} className={`task-cell ${col.className || ''}`} style={{ width: col.width }}>
              {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}