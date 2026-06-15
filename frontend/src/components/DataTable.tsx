import React from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  width?: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  onSort?: (key: keyof T) => void;
  sortBy?: keyof T | null;
  sortOrder?: 'asc' | 'desc';
  sortIcon?: React.ReactNode;
}

export default function DataTable<T extends { id?: string }>({
  data,
  columns,
  loading,
  onSort,
  sortBy,
  sortOrder,
  sortIcon
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col, i) => (
                <th key={i} style={{ width: col.width }}>{col.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[1, 2, 3, 4, 5].map(i => (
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
      <div className="data-table-wrap">
        <div className="empty-state">No items found.</div>
      </div>
    );
  }

  return (
    <div className="data-table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col, i) => (
              <th key={i} style={{ width: col.width }}>
                {onSort ? (
                  <div className="th-content" onClick={() => onSort(col.key)}>
                    {col.header}
                    {sortIcon && sortBy === col.key && (
                      <span className="sort-icon" style={{ transform: sortOrder === 'desc' ? 'rotate(180deg)' : 'none' }}>
                        {sortIcon}
                      </span>
                    )}
                    {!sortBy || sortBy !== col.key ? sortIcon : null}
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
            <tr key={row.id || rowIndex}>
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