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
  loading?: boolean;
}
export default function DataTable<T>({
  columns,
  data,
  onRowClick,
  loading,
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div style={{ padding: 'var(--space-4)' }}>
        {[1, 2, 3].map((i) => (
          <div key={i} className="loading-skeleton" style={{ height: 48, marginBottom: 8 }} />
        ))}
      </div>
    );
  }
  if (data.length === 0) {
    return <div style={{ padding: 'var(--space-6)', textAlign: 'center', color: 'var(--color-primary)' }}>No items found.</div>;
  }
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={String(col.key)} style={{ textAlign: 'left', padding: 'var(--space-3)', borderBottom: '1px solid var(--color-border)', fontSize: 12, fontWeight: 500, color: 'var(--color-primary)' }}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={idx} onClick={() => onRowClick?.(row)} style={{ cursor: onRowClick ? 'pointer' : 'default' }}>
              {columns.map((col) => (
                <td key={String(col.key)} style={{ padding: 'var(--space-3)', borderBottom: '1px solid var(--color-border)', fontSize: 14 }}>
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