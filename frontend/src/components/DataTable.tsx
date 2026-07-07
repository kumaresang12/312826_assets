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
  loading?: boolean;
  onRowClick?: (row: T) => void;
  sortBy?: string;
  order?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  emptyMessage?: string;
}

function DataTable<T extends { id: string }>({
  data,
  columns,
  loading,
  onRowClick,
  sortBy,
  order,
  onSort,
  emptyMessage = 'No items found.'
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="table-container">
        <div style={{ padding: 'var(--spacing-md)' }}>
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="skeleton skeleton-row" />
          ))}
        </div>
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="table-container">
        <div className="empty-state">
          <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
            <polyline points="13 2 13 9 20 9" />
          </svg>
          <p className="empty-state-title">{emptyMessage}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="table-container">
      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              {columns.map(col => (
                <th
                  key={String(col.key)}
                  className={col.sortable && onSort ? 'sortable' : ''}
                  onClick={() => col.sortable && onSort && onSort(String(col.key))}
                >
                  {col.header}
                  {sortBy === String(col.key) && (
                    <span style={{ marginLeft: '4px' }}>{order === 'asc' ? '▲' : '▼'}</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map(row => (
              <tr
                key={row.id}
                className={onRowClick ? 'clickable-row' : ''}
                onClick={() => onRowClick && onRowClick(row)}
              >
                {columns.map(col => (
                  <td key={String(col.key)}>
                    {col.render
                      ? col.render(row[col.key], row)
                      : String(row[col.key] ?? '-')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default DataTable;