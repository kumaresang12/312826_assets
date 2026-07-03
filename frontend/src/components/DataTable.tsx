import React from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  emptyMessage?: string;
}

function DataTable<T>({ data, columns, loading, emptyMessage = 'No data found.' }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="task-list">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="skeleton-row loading-skeleton" />
        ))}
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="task-list">
        <div className="empty-state">{emptyMessage}</div>
      </div>
    );
  }

  return (
    <div className="task-list" style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: 'rgba(252, 252, 252, 0.5)' }}>
            {columns.map((col) => (
              <th
                key={String(col.key)}
                className="col-header"
                style={{ padding: '12px 16px', textAlign: 'left' }}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={idx} style={{ borderTop: '1px solid var(--color-border)' }}>
              {columns.map((col) => (
                <td key={String(col.key)} style={{ padding: '12px 16px' }}>
                  {col.render
                    ? col.render(row[col.key], row)
                    : String(row[col.key] ?? '')}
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