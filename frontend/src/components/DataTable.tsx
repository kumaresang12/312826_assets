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

export default function DataTable<T>({ data, columns, onRowClick, emptyMessage = 'No data found.' }: DataTableProps<T>) {
  if (data.length === 0) {
    return <div style={{ padding: '40px', textAlign: 'center', color: '#75787A' }}>{emptyMessage}</div>;
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={String(col.key)}
                style={{
                  textAlign: 'left',
                  padding: '12px 16px',
                  borderBottom: '1px solid #DFE7E8',
                  fontSize: '12px',
                  fontWeight: 500,
                  color: '#75787A',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr
              key={idx}
              onClick={() => onRowClick?.(row)}
              style={{ cursor: onRowClick ? 'pointer' : 'default' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = '#F5F8F8')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              {columns.map((col) => (
                <td
                  key={String(col.key)}
                  style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid #DFE7E8',
                    fontSize: '14px',
                    color: '#1D163D',
                  }}
                >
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