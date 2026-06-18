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
  sortBy?: string;
  order?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  actions?: (row: T) => React.ReactNode;
}

export default function DataTable<T>({ data, columns, sortBy, order, onSort, actions }: DataTableProps<T>) {
  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={String(col.key)}
                onClick={() => col.sortable !== false && onSort?.(String(col.key))}
                style={{ cursor: col.sortable !== false ? 'pointer' : 'default' }}
              >
                {col.header}
                {sortBy === String(col.key) && (order === 'asc' ? ' ↑' : ' ↓')}
              </th>
            ))}
            {actions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={idx}>
              {columns.map((col) => (
                <td key={String(col.key)}>
                  {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                </td>
              ))}
              {actions && <td className="actions">{actions(row)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}