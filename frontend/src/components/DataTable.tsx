import type { ReactNode } from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => ReactNode;
  sortable?: boolean;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onSort?: (key: keyof T) => void;
  sortBy?: keyof T;
  sortOrder?: 'asc' | 'desc';
  loading?: boolean;
}
import { BASE } from '../api-client';
export default function DataTable<T>({ data, columns, onSort, sortBy, sortOrder, loading }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="data-table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col, i) => (
                <th key={i}>{col.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...Array(5)].map((_, i) => (
              <tr key={i}>
                {columns.map((_, j) => (
                  <td key={j}><div className="loading-skeleton" style={{ height: 20, width: '80%' }} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="data-table-wrapper">
        <div className="empty-state">
          <p className="empty-state-text">No items found.</p>
        </div>
      </div>
    );
  }
  return (
    <div className="data-table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col, i) => (
              <th key={i}>
                {col.sortable && onSort ? (
                  <div className="th-content" onClick={() => onSort(col.key)}>
                    {col.header}
                    <img 
                      src={`${BASE}/icons/svg-3.svg`} 
                      alt="sort" 
                      className="th-sort-icon" 
                      style={{ 
                        transform: sortBy === col.key && sortOrder === 'desc' ? 'rotate(180deg)' : 'none',
                        opacity: sortBy === col.key ? 1 : 0.5
                      }} 
                    />
                  </div>
                ) : (
                  col.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {columns.map((col, colIndex) => (
                <td key={colIndex}>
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