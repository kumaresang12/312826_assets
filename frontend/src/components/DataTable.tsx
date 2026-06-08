import type { ReactNode } from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  className?: string;
  render?: (value: T[keyof T], row: T) => ReactNode;
  sortable?: boolean;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  onSort?: (key: keyof T) => void;
  sortBy?: keyof T;
  sortOrder?: 'asc' | 'desc';
  rowKey: (row: T) => string;
  renderActions?: (row: T) => ReactNode;
}
export default function DataTable<T>({ data, columns, loading, onSort, sortBy, sortOrder, rowKey, renderActions }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="table-container">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {columns.map(col => <th key={String(col.key)} className={col.className}>{col.header}</th>)}
                {renderActions && <th className="col-actions"></th>}
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3, 4, 5].map(i => (
                <tr key={i} className="skeleton-row">
                  {columns.map(col => <td key={String(col.key)}><div className="skeleton-cell" style={{ width: '80%' }} /></td>)}
                  {renderActions && <td><div className="skeleton-cell" style={{ width: 32 }} /></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="table-container">
        <div className="empty-state">No data found</div>
      </div>
    );
  }
  return (
    <div className="table-container">
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map(col => (
                <th key={String(col.key)} className={col.className}>
                  {col.sortable && onSort ? (
                    <button onClick={() => onSort(col.key)}>
                      {col.header}
                      <svg viewBox="0 0 12 12">
                        <path d="M3 4L6 1L9 4" stroke={sortBy === col.key && sortOrder === 'asc' ? 'currentColor' : '#ccc'} fill="none"/>
                        <path d="M3 8L6 11L9 8" stroke={sortBy === col.key && sortOrder === 'desc' ? 'currentColor' : '#ccc'} fill="none"/>
                      </svg>
                    </button>
                  ) : col.header}
                </th>
              ))}
              {renderActions && <th className="col-actions"></th>}
            </tr>
          </thead>
          <tbody>
            {data.map(row => (
              <tr key={rowKey(row)}>
                {columns.map(col => (
                  <td key={String(col.key)} className={col.className}>
                    {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                  </td>
                ))}
                {renderActions && <td>{renderActions(row)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}