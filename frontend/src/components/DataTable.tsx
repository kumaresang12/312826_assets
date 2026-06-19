import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}
interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  sortable?: (keyof T)[];
  onSort?: (field: keyof T, order: 'asc' | 'desc') => void;
  onRowClick?: (row: T) => void;
  isLoading?: boolean;
  emptyMessage?: string;
}
export default function DataTable<T>({ columns, data, sortable = [], onSort, onRowClick, isLoading, emptyMessage = 'No data found.' }: DataTableProps<T>) {
  const [sortField, setSortField] = React.useState<keyof T | null>(null);
  const [sortOrder, setSortOrder] = React.useState<'asc' | 'desc'>('asc');
  const handleSort = (key: keyof T) => {
    if (!sortable.includes(key)) return;
    const newOrder = sortField === key && sortOrder === 'asc' ? 'desc' : 'asc';
    setSortField(key);
    setSortOrder(newOrder);
    onSort?.(key, newOrder);
  };
  if (isLoading) {
    return <div className="table-loading">Loading...</div>;
  }
  if (data.length === 0) {
    return <div className="table-empty">{emptyMessage}</div>;
  }
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map(col => (
              <th key={String(col.key)} onClick={() => handleSort(col.key)} style={{ cursor: sortable.includes(col.key) ? 'pointer' : 'default' }}>
                {col.header}
                {sortField === col.key && (sortOrder === 'asc' ? ' ↑' : ' ↓')}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={idx} onClick={() => onRowClick?.(row)} style={{ cursor: onRowClick ? 'pointer' : 'default' }}>
              {columns.map(col => (
                <td key={String(col.key)}>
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