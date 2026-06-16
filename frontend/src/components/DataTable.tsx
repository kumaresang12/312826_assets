import React from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  sortable?: boolean;
  onSort?: (field: string, order: 'asc' | 'desc') => void;
  onRowClick?: (row: T) => void;
  isLoading?: boolean;
}

function DataTable<T>({ columns, data, onRowClick, isLoading }: DataTableProps<T>) {
  if (isLoading) {
    return (
      <div style={{ padding: '20px' }}>
        <div className="loading-skeleton" style={{ height: '200px' }} />
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-secondary)' }}>
        No data found.
      </div>
    );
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
                  borderBottom: '1px solid var(--color-success)',
                  fontFamily: 'var(--font-graphik)',
                  fontSize: 'var(--font-size-sm)',
                  fontWeight: 500,
                  color: 'var(--color-secondary)'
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
            >
              {columns.map((col) => (
                <td
                  key={String(col.key)}
                  style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid var(--color-success)',
                    fontFamily: 'var(--font-inter)',
                    fontSize: 'var(--font-size-base)',
                    color: 'var(--color-accent)'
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

export default DataTable;