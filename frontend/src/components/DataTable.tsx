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
  emptyMessage?: string;
}

function DataTable<T>({ data, columns, keyExtractor, emptyMessage = 'No data found.' }: DataTableProps<T>) {
  if (data.length === 0) {
    return <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-primary)' }}>{emptyMessage}</div>;
  }
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={String(col.key)} style={{ textAlign: 'left', padding: '12px 16px', borderBottom: '1px solid var(--color-border)', fontWeight: 500, fontSize: '14px', color: 'var(--color-primary)' }}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={keyExtractor(row)}>
              {columns.map((col) => (
                <td key={String(col.key)} style={{ padding: '12px 16px', borderBottom: '1px solid var(--color-border)', fontSize: '14px', color: 'var(--color-dark-text)' }}>
                  {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;