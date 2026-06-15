import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyExtractor: (row: T) => string;
}
export default function DataTable<T>({ data, columns, keyExtractor }: DataTableProps<T>) {
  return (
    <div className="data-table">
      <div className="data-table-header">
        {columns.map(col => (
          <div key={String(col.key)} className="data-table-header-cell">{col.header}</div>
        ))}
      </div>
      <div className="data-table-body">
        {data.map(row => (
          <div key={keyExtractor(row)} className="data-table-row">
            {columns.map(col => (
              <div key={String(col.key)} className="data-table-cell">
                {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}