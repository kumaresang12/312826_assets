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
  onSort?: (key: keyof T) => void;
  sortBy?: keyof T;
  sortOrder?: 'asc' | 'desc';
  loading?: boolean;
  emptyMessage?: string;
}
function DataTable<T>({ data, columns, onSort, sortBy, sortOrder, loading, emptyMessage = 'No data found' }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="table-container">
        <div className="table-header">
          {columns.map((col, i) => (
            <div key={i} className="table-header-cell">{col.header}</div>
          ))}
        </div>
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="table-row">
            {columns.map((_, j) => (
              <div key={j} className="loading-skeleton" style={{ height: 20, width: '80%' }} />
            ))}
          </div>
        ))}
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="table-container">
        <div className="empty-state">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <rect x="8" y="8" width="32" height="32" rx="4" stroke="#75787A" strokeWidth="2"/>
            <path d="M16 24H32M16 32H24" stroke="#75787A" strokeWidth="2"/>
          </svg>
          <span className="empty-state-text">{emptyMessage}</span>
        </div>
      </div>
    );
  }
  return (
    <div className="table-container">
      <div className="table-header">
        {columns.map((col, i) => (
          <div
            key={i}
            className="table-header-cell"
            onClick={() => onSort?.(col.key)}
            style={{ cursor: onSort ? 'pointer' : 'default' }}
          >
            {col.header}
            {onSort && (
              <svg className="sort-icon" width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M3 4L6 2L9 4" stroke={sortBy === col.key && sortOrder === 'asc' ? '#1B203C' : '#75787A'} strokeWidth="1.5"/>
                <path d="M3 8L6 10L9 8" stroke={sortBy === col.key && sortOrder === 'desc' ? '#1B203C' : '#75787A'} strokeWidth="1.5"/>
              </svg>
            )}
          </div>
        ))}
      </div>
      {data.map((row, rowIndex) => (
        <div key={rowIndex} className="table-row">
          {columns.map((col, colIndex) => (
            <div key={colIndex}>
              {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
export default DataTable;