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
  onRowClick?: (row: T) => void;
  keyExtractor: (row: T) => string;
  sortBy?: string;
  order?: 'asc' | 'desc';
  onSort?: (key: string) => void;
}
export default function DataTable<T>({
  data, columns, loading, onRowClick, keyExtractor, sortBy, order, onSort
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="table-container">
        {[...Array(5)].map((_, i) => <div key={i} className="skeleton skeleton-row" />)}
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📋</div>
        <div className="empty-title">No records found</div>
        <div className="empty-text">Try adjusting your filters or create a new record.</div>
      </div>
    );
  }
  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            {columns.map(col => (
              <th key={String(col.key)} onClick={() => onSort?.(String(col.key))}>
                {col.header}
                {sortBy === String(col.key) && (order === 'asc' ? ' ↑' : ' ↓')}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map(row => (
            <tr key={keyExtractor(row)} className={onRowClick ? 'clickable' : ''} onClick={() => onRowClick?.(row)}>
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