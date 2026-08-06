import React from 'react';

export interface Column<T> {
  key: keyof T | 'actions';
  header: string;
  render?: (value: T[keyof T] | undefined, row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyField: keyof T;
}

export default function DataTable<T>({ data, columns, keyField }: DataTableProps<T>) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="data-table">
        <thead>
          <tr>
            {columns.map(col => (
              <th key={String(col.key)}>{col.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map(row => (
            <tr key={String(row[keyField])}>
              {columns.map(col => (
                <td key={String(col.key)}>
                  {col.render
                    ? col.render(col.key !== 'actions' ? row[col.key as keyof T] : undefined, row)
                    : col.key !== 'actions' ? String(row[col.key as keyof T] ?? '') : null}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}