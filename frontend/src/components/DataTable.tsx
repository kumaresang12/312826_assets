import React from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
}

function DataTable<T>({ data, columns, onRowClick, emptyMessage = 'No data found.' }: DataTableProps<T>) {
  if (data.length === 0) {
    return <div style={{ padding: '20px', textAlign: 'center', color: 'var(--color-secondary)' }}>{emptyMessage}</div>;
  }
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={String(col.key)} style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid var(--color-success)', fontWeight: 500, fontSize: '14px', color: 'var(--color-secondary)' }}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={idx} onClick={() => onRowClick?.(row)} style={{ cursor: onRowClick ? 'pointer' : 'default' }}>
              {columns.map((col) => (
                <td key={String(col.key)} style={{ padding: '12px 16px', borderBottom: '1px solid var(--color-error)', fontSize: '14px', color: 'var(--color-accent)' }}>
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