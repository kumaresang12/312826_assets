import React from 'react';

export interface Column<T> {
  key: keyof T | 'actions' | 'checkbox';
  header: string;
  render?: (value: T[keyof T] | undefined, row: T) => React.ReactNode;
  sortable?: boolean;
  width?: string;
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

function DataTable<T>({ data, columns, loading, onRowClick, sortBy, order, onSort, emptyMessage = 'No data found' }: DataTableProps<T>) {
  if (loading) {
    return (
      <div>
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="skeleton-row">
            {columns.map((_, j) => (
              <div key={j} className={`skeleton skeleton-cell ${j === 0 ? 'sm' : j === 1 ? 'lg' : 'md'}`} />
            ))}
          </div>
        ))}
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" /><path d="M16 16s-1.5-2-4-2-4 2-4 2" /><line x1="9" y1="9" x2="9.01" y2="9" /><line x1="15" y1="9" x2="15.01" y2="9" />
          </svg>
        </div>
        <h3 className="empty-state-title">{emptyMessage}</h3>
        <p className="empty-state-text">Get started by creating your first item</p>
      </div>
    );
  }

  return (
    <table className="data-table">
      <thead>
        <tr>
          {columns.map((col) => (
            <th
              key={String(col.key)}
              style={{ width: col.width }}
              className={col.sortable ? 'sortable' : ''}
              onClick={() => col.sortable && onSort && onSort(String(col.key))}
            >
              {col.header}
              {col.sortable && sortBy === String(col.key) && (
                <span style={{ marginLeft: 4 }}>{order === 'asc' ? '↑' : '↓'}</span>
              )}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, idx) => (
          <tr
            key={idx}
            className={onRowClick ? 'clickable' : ''}
            onClick={() => onRowClick?.(row)}
          >
            {columns.map((col) => (
              <td key={String(col.key)} onClick={(e) => (col.key === 'actions' || col.key === 'checkbox') && e.stopPropagation()}>
                {col.render
                  ? col.render(col.key !== 'actions' && col.key !== 'checkbox' ? (row as Record<string, unknown>)[String(col.key)] as T[keyof T] : undefined, row)
                  : col.key !== 'actions' && col.key !== 'checkbox'
                    ? String((row as Record<string, unknown>)[String(col.key)] ?? '')
                    : null}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default DataTable;