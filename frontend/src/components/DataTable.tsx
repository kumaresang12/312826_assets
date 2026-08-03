import type { ReactNode } from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  emptyMessage?: string;
}

function DataTable<T>({ data, columns, loading, emptyMessage }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="table-container">
        <div className="loading-skeleton">
          <div className="skeleton-row">
            {columns.map((_, i) => <div key={i} className="skeleton-cell"></div>)}
          </div>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton-row">
              {columns.map((_, j) => <div key={j} className="skeleton-cell"></div>)}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!data.length) {
    return (
      <div className="empty-state">
        <p>{emptyMessage || 'No data available.'}</p>
      </div>
    );
  }

  return (
    <div className="table-container">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={String(column.key)}>{column.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => (
            <tr key={index}>
              {columns.map((column) => (
                <td key={String(column.key)}>
                  {column.render
                    ? column.render(row[column.key], row)
                    : String(row[column.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;