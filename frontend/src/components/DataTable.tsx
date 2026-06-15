import type { ReactNode } from 'react';
import { BASE } from '../api-client';

export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => ReactNode;
  sortable?: boolean;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (key: string) => void;
}

export default function DataTable<T>({ data, columns, loading, sortBy, sortOrder, onSort }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="data-table-container">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col, i) => (
                <th key={i}>{col.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 10 }).map((_, i) => (
              <tr key={i} className="skeleton-row">
                {columns.map((_, j) => (
                  <td key={j}><div style={{ height: 20, background: '#f0f0f0', borderRadius: 4 }} /></td>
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
      <div className="data-table-container">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col, i) => (
                <th key={i}>{col.header}</th>
              ))}
            </tr>
          </thead>
        </table>
        <div className="empty-state">
          <p className="empty-state-text">No tasks pending</p>
        </div>
      </div>
    );
  }

  return (
    <div className="data-table-container">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col, i) => (
              <th key={i}>
                {col.sortable && onSort ? (
                  <button
                    className="th-content"
                    onClick={() => onSort(String(col.key))}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    {col.header}
                    <img
                      src={`${BASE}/icons/svg-3.svg`}
                      alt="Sort"
                      className="sort-icon"
                      style={{
                        transform: sortBy === col.key && sortOrder === 'asc' ? 'rotate(180deg)' : 'none',
                        opacity: sortBy === col.key ? 1 : 0.5
                      }}
                    />
                  </button>
                ) : (
                  <div className="th-content">
                    {col.header}
                    {col.sortable && (
                      <img src={`${BASE}/icons/svg-3.svg`} alt="Sort" className="sort-icon" style={{ opacity: 0.5 }} />
                    )}
                  </div>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, rowIdx) => (
            <tr key={rowIdx}>
              {columns.map((col, colIdx) => (
                <td key={colIdx}>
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