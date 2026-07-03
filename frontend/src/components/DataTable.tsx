import React from 'react';
export interface Column<T> {
  key: keyof T | 'actions';
  header: string;
  sortable?: boolean;
  render?: (value: T[keyof T] | undefined, row: T) => React.ReactNode;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  sortBy?: string;
  order?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  rowClassName?: (row: T) => string;
  emptyMessage?: string;
}
export default function DataTable<T>({ data, columns, sortBy, order, onSort, rowClassName, emptyMessage = 'No data found' }: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📋</div>
        <div className="empty-state-title">{emptyMessage}</div>
      </div>
    );
  }
  return (
    <table className="data-table">
      <thead>
        <tr>
          {columns.map(col => (
            <th
              key={String(col.key)}
              className={col.sortable ? 'sortable' : ''}
              onClick={() => col.sortable && onSort && onSort(String(col.key))}
            >
              {col.header}
              {col.sortable && sortBy === col.key && (
                <span style={{ marginLeft: '4px' }}>{order === 'asc' ? '↑' : '↓'}</span>
              )}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, idx) => (
          <tr key={idx} className={rowClassName ? rowClassName(row) : ''}>
            {columns.map(col => (
              <td key={String(col.key)}>
                {col.render
                  ? col.render(col.key !== 'actions' ? (row[col.key as keyof T] as T[keyof T]) : undefined, row)
                  : col.key !== 'actions' ? String(row[col.key as keyof T] ?? '') : null}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}