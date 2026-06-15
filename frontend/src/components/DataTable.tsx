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
    <div className="worklist-table">
      <div className="table-header">
        {columns.map((col) => (
          <div key={String(col.key)} className="table-col">
            <span className="col-header-text">{col.header}</span>
          </div>
        ))}
      </div>
      <div className="table-body">
        {data.map((row) => (
          <div key={keyExtractor(row)} className="table-row">
            {columns.map((col) => (
              <div key={String(col.key)} className="table-col">
                {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}