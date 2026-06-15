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
  loading?: boolean;
  onSort?: (key: keyof T) => void;
  sortBy?: keyof T;
  sortOrder?: 'asc' | 'desc';
}

export default function DataTable<T extends { id: string }>({
  data,
  columns,
  loading,
  onSort,
  sortBy,
  sortOrder
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="worklist-table-container">
        <table className="worklist-table">
          <thead className="worklist-table-header">
            <tr>
              {columns.map((col, i) => (
                <th key={i}>{col.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[1, 2, 3, 4, 5].map(i => (
              <tr key={i} className="skeleton-row">
                {columns.map((_, j) => (
                  <td key={j}><div className={`loading-skeleton skeleton-cell skeleton-cell-${j + 1}`} /></td>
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
      <div className="worklist-table-container">
        <div className="empty-state">
          <p className="empty-state-text">No items found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="worklist-table-container">
      <table className="worklist-table">
        <thead className="worklist-table-header">
          <tr>
            {columns.map((col, i) => (
              <th key={i} style={{ width: col.width }}>
                {col.sortable && onSort ? (
                  <button className="sortable-header" onClick={() => onSort(col.key)}>
                    {col.header}
                    {sortBy === col.key && (
                      <span style={{ marginLeft: 4 }}>{sortOrder === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </button>
                ) : (
                  col.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="worklist-table-body">
          {data.map(row => (
            <tr key={row.id}>
              {columns.map((col, i) => (
                <td key={i}>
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