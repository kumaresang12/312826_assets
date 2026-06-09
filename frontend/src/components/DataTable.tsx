import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
  sortable?: boolean;
  width?: string;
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
  emptyMessage = 'No data found',
}: DataTableProps<T>) {
  const handleHeaderClick = (col: Column<T>) => {
    if (col.sortable !== false && onSort) {
      onSort(String(col.key));
    }
  };
  if (loading) {
    return (
      <div className="data-table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={String(col.key)} style={{ width: col.width }}>{col.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...Array(5)].map((_, i) => (
              <tr key={i}>
                {columns.map((col) => (
                  <td key={String(col.key)}>
                    <div className="loading-skeleton" style={{ height: '20px', width: '80%' }} />
                  </td>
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
              {columns.map((col) => (
                <th key={String(col.key)} style={{ width: col.width }}>{col.header}</th>
              ))}
            </tr>
          </thead>
        </table>
        <div className="empty-state">
          <div className="empty-state-text">{emptyMessage}</div>
        </div>
      </div>
    );
  }
  return (
    <div className="data-table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={String(col.key)}
                style={{ width: col.width }}
                onClick={() => handleHeaderClick(col)}
              >
                <div className="th-content">
                  <span>{col.header}</span>
                  {col.sortable !== false && (
                    <svg className="th-sort-icon" viewBox="0 0 12 12">
                      <path
                        d="M6 2v8M3 5l3-3 3 3M3 7l3 3 3-3"
                        fill="none"
                        strokeWidth="1"
                        style={{
                          opacity: sortBy === String(col.key) ? 1 : 0.4,
                        }}
                      />
                    </svg>
                  )}
                </div>
              </th>
            ))}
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
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}