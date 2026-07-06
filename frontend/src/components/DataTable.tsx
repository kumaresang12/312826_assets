import React from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyExtractor: (item: T) => string;
}

function DataTable<T>({ data, columns, keyExtractor }: DataTableProps<T>): React.ReactElement {
  if (data.length === 0) {
    return <div className="empty-state">No data found.</div>;
  }
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr>
          {columns.map((col) => (
            <th key={String(col.key)} style={{ textAlign: 'left', padding: '12px 16px', borderBottom: '1px solid var(--color-success)', fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-medium)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
              {col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row) => (
          <tr key={keyExtractor(row)}>
            {columns.map((col) => (
              <td key={String(col.key)} style={{ padding: '12px 16px', borderBottom: '1px solid var(--color-success)', fontSize: 'var(--font-size-sm)', color: 'var(--color-secondary)' }}>
                {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default DataTable;