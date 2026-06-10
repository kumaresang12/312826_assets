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
  loading?: boolean;
  emptyMessage?: string;
  onRowClick?: (row: T) => void;
}
export default function DataTable<T>({ data, columns, loading, emptyMessage = 'No data found', onRowClick }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="task-table-wrapper">
        {[1,2,3,4,5].map(i => (
          <div key={i} className="task-table-row">
            {columns.map((col, j) => (
              <div key={j} className={`task-table-cell ${col.className || ''}`}>
                <div className="loading-skeleton" style={{height:'20px',width:'80%'}} />
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="task-table-wrapper">
        <div className="empty-state">{emptyMessage}</div>
      </div>
    );
  }
  return (
    <div className="task-table-wrapper">
      {data.map((row, idx) => (
        <div key={idx} className="task-table-row" onClick={() => onRowClick?.(row)} style={{cursor: onRowClick ? 'pointer' : 'default'}}>
          {columns.map((col, j) => (
            <div key={j} className={`task-table-cell ${col.className || ''}`} style={{width: col.width}}>
              {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}