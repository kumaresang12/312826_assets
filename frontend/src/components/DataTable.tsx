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
  loading?: boolean;
  emptyMessage?: string;
}

function DataTable<T>({ data, columns, onRowClick, loading, emptyMessage = 'No data found.' }: DataTableProps<T>) {
  if (loading) {
    return (
      <div style={{ padding: 24 }}>
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="loading-skeleton" style={{ height: 48, marginBottom: 8 }} />
        ))}
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <p className="empty-state-text">{emptyMessage}</p>
      </div>
    );
  }
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr>
          {columns.map(col => (
            <th key={String(col.key)} style={{ textAlign: 'left', padding: '10px 16px', fontSize: 12, fontWeight: 500, color: '#1B203C' }}>
              {col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, idx) => (
          <tr key={idx} onClick={() => onRowClick?.(row)} style={{ cursor: onRowClick ? 'pointer' : 'default' }}>
            {columns.map(col => (
              <td key={String(col.key)} style={{ padding: '16px', verticalAlign: 'middle' }}>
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