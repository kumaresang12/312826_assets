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
  loading?: boolean;
  emptyMessage?: string;
}
export default function DataTable<T>({ data, columns, loading, emptyMessage = 'No data found' }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="task-table-wrapper">
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="task-row">
            {columns.map((col, idx) => (
              <div key={idx} className="task-cell" style={{ width: col.width }}>
                <div className="loading-skeleton" style={{ width: '80%', height: 20 }} />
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
        <div className="empty-state"><span className="empty-state-text">{emptyMessage}</span></div>
      </div>
    );
  }
  return (
    <div className="task-table-wrapper">
      <div className="task-table-header">
        {columns.map((col, idx) => (
          <div key={idx} className="table-header-cell" style={{ width: col.width }}>
            <span className="header-label">{col.header}</span>
          </div>
        ))}
      </div>
      {data.map((row, rowIdx) => (
        <div key={rowIdx} className="task-row">
          {columns.map((col, colIdx) => (
            <div key={colIdx} className="task-cell" style={{ width: col.width }}>
              {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}