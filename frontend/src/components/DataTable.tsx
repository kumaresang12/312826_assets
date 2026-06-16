import React from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  className?: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (row: T) => void;
}

export default function DataTable<T>({ data, columns, onRowClick }: DataTableProps<T>) {
  return (
    <div className="data-table-wrapper">
      <div className="data-table">
        <div className="data-table-header">
          <div className="data-table-header-row">
            {columns.map((col) => (
              <div key={String(col.key)} className={`data-table-header-cell ${col.className || ''}`}>
                <span className="data-table-header-text">{col.header}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="data-table-body">
          {data.map((row, idx) => (
            <div
              key={idx}
              className="data-table-row"
              onClick={() => onRowClick?.(row)}
              style={{ cursor: onRowClick ? 'pointer' : 'default' }}
            >
              {columns.map((col) => (
                <div key={String(col.key)} className={`data-table-cell ${col.className || ''}`}>
                  {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}