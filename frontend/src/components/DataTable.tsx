import React from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  width?: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface Props<T> {
  data: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
}

export default function DataTable<T>({ data, columns, rowKey }: Props<T>) {
  return (
    <div className="worklist-card">
      <div className="worklist-table__header">
        {columns.map(c => (
          <div key={String(c.key)} style={{ flex: c.width || '1' }}>{c.header}</div>
        ))}
      </div>
      {data.map(row => (
        <div key={rowKey(row)} className="worklist-table__row">
          {columns.map(c => (
            <div key={String(c.key)} style={{ flex: c.width || '1' }}>
              {c.render ? c.render(row[c.key], row) : String(row[c.key] ?? '')}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}