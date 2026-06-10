import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
  width?: string;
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
        {columns.map((col) => (
          <div key={String(col.key)} className="task-table-col" style={{ width: col.width }}>
            <span className="task-table-col-text">{col.header}</span>
            <img src="/icons/svg-3.svg" alt="sort" className="task-table-col-icon" />
          </div>
        ))}
      </div>
      {data.map((row, idx) => (
        <div key={idx} className="task-row" onClick={() => onRowClick?.(row)} style={{ cursor: onRowClick ? 'pointer' : 'default' }}>
          {columns.map((col) => (
            <div key={String(col.key)} className="task-cell" style={{ width: col.width }}>
              {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}