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
function DataTable<T>({ data, columns, onRowClick, emptyMessage = 'No items found.' }: DataTableProps<T>) {
  if (data.length === 0) {
    return <div style={{ padding: 24, textAlign: 'center', color: '#75787A' }}>{emptyMessage}</div>;
  }
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            {columns.map(col => (
              <th key={String(col.key)} style={{ textAlign: 'left', padding: '12px 16px', borderBottom: '1px solid #DFE7E8', fontSize: 12, fontWeight: 500, color: '#75787A' }}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={idx} onClick={() => onRowClick?.(row)} style={{ cursor: onRowClick ? 'pointer' : 'default' }}>
              {columns.map(col => (
                <td key={String(col.key)} style={{ padding: '12px 16px', borderBottom: '1px solid #DFE7E8', fontSize: 14 }}>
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