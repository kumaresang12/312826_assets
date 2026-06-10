import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
  className?: string;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyField: keyof T;
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
}
export default function DataTable<T>({ data, columns, keyField, onRowClick, emptyMessage = 'No data found' }: DataTableProps<T>) {
  if (data.length === 0) {
    return <div className="empty-state">{emptyMessage}</div>;
  }
  return (
    <div className="data-table">
      {data.map(row => (
        <div
          key={String(row[keyField])}
          className="worklist-table-row"
          onClick={() => onRowClick?.(row)}
          style={{ cursor: onRowClick ? 'pointer' : 'default' }}
        >
          {columns.map(col => (
            <div key={String(col.key)} className={`worklist-table-cell ${col.className || ''}`}>
              {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}