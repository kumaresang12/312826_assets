import React from 'react';
import { BASE } from '../api-client';

export interface Column<T> {
  key: keyof T;
  header: string;
  className?: string;
  sortable?: boolean;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (key: string) => void;
}

export default function DataTable<T>({
  data,
  columns,
  loading,
  sortBy,
  sortOrder,
  onSort
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="data-table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col, idx) => (
                <th key={idx} className={col.className}>{col.header}</th>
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
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col, idx) => (
                <th key={idx} className={col.className}>{col.header}</th>
              ))}
            </tr>
          </thead>
        </table>
        <div className="empty-state">No items found.</div>
      </div>
    );
  }

  return (
    <div className="data-table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col, idx) => (
              <th key={idx} className={col.className}>
                {col.sortable && onSort ? (
                  <button onClick={() => onSort(String(col.key))}>
                    {col.header}
                    <img 
                      src={`${BASE}/icons/svg-3.svg`} 
                      alt="Sort" 
                      style={{ 
                        transform: sortBy === col.key && sortOrder === 'asc' ? 'rotate(180deg)' : 'none',
                        opacity: sortBy === col.key ? 1 : 0.5
                      }} 
                    />
                  </button>
                ) : col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, rowIdx) => (
            <tr key={rowIdx}>
              {columns.map((col, colIdx) => (
                <td key={colIdx}>
                  {col.render 
                    ? col.render(row[col.key], row) 
                    : String(row[col.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}