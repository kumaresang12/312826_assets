import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
  sortable?: boolean;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onSort?: (key: keyof T) => void;
  sortBy?: keyof T;
  sortOrder?: 'asc' | 'desc';
  keyExtractor: (row: T) => string;
}
export default function DataTable<T>({ data, columns, onSort, sortBy, sortOrder, keyExtractor }: DataTableProps<T>) {
  return (
    <div className="card table-container">
      <table>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={String(col.key)} onClick={() => col.sortable !== false && onSort?.(col.key)} style={{ cursor: col.sortable !== false ? 'pointer' : 'default' }}>
                {col.header}
                {sortBy === col.key && (sortOrder === 'asc' ? ' ↑' : ' ↓')}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={keyExtractor(row)}>
              {columns.map((col) => (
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