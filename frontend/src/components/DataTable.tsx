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
export default function DataTable<T>({ data, columns, loading, emptyMessage = 'No data found.' }: DataTableProps<T>) {
  if (loading) {
    return (
      <div style={{padding: '16px'}}>
        {[1,2,3,4,5].map(i => (
          <div key={i} className="loading-skeleton" style={{height: '40px', marginBottom: '8px'}} />
        ))}
      </div>
    );
  }
  if (data.length === 0) {
    return <div className="empty-state">{emptyMessage}</div>;
  }
  return (
    <table style={{width: '100%', borderCollapse: 'collapse'}}>
      <thead>
        <tr>
          {columns.map(col => (
            <th key={String(col.key)} style={{textAlign: 'left', padding: '12px 16px', fontSize: '12px', fontWeight: 500, color: '#1B203C'}}>
              {col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, idx) => (
          <tr key={idx} style={{borderTop: '1px solid #E1E6EA'}}>
            {columns.map(col => (
              <td key={String(col.key)} style={{padding: '12px 16px', fontSize: '13px'}}>
                {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}