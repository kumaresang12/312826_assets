import type { ReactNode } from 'react';
import { BASE } from '../api-client';

export interface Column<T> {
  key: keyof T;
  header: string;
  sortable?: boolean;
  render?: (value: T[keyof T], row: T) => ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  loading?: boolean;
  emptyMessage?: string;
}

export default function DataTable<T>({
  data,
  columns,
  sortBy,
  sortOrder,
  onSort,
  loading,
  emptyMessage = 'No items found.'
}: DataTableProps<T>) {
  if (loading) {
    return <div className="loading-spinner">Loading...</div>;
  }
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <span className="empty-state-text">{emptyMessage}</span>
      </div>
    );
  }
  return (
    <table className="data-table">
      <thead className="data-table-header">
        <tr>
          {columns.map(col => (
            <th key={String(col.key)}>
              {col.sortable && onSort ? (
                <button className="sortable-header" onClick={() => onSort(String(col.key))}>
                  {col.header}
                  <img src={`${BASE}/icons/svg-3.svg`} alt="sort" className="sort-icon" style={{ opacity: sortBy === col.key ? 1 : 0.5 }} />
                </button>
              ) : (
                col.header
              )}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="data-table-body">
        {data.map((row, idx) => (
          <tr key={idx}>
            {columns.map(col => (
              <td key={String(col.key)}>
                {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}