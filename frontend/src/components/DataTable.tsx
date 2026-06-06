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
  sortKey?: keyof T;
  sortOrder?: 'asc' | 'desc';
}
function DataTable<T>({ data, columns, onSort, sortKey, sortOrder }: DataTableProps<T>) {
  return (
    <div className="worklist-table-wrap">
      <table className="worklist-table">
        <thead className="worklist-table-header">
          <tr className="worklist-table-header-row">
            {columns.map(col => (
              <th key={String(col.key)} className="worklist-table-header-cell" onClick={() => col.sortable && onSort?.(col.key)}>
                <div className="worklist-table-header-cell-content">
                  <span>{col.header}</span>
                  {col.sortable && sortKey === col.key && (
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      {sortOrder === 'asc' ? (
                        <path d="M6 8l-3-3h6z" fill="#75787A"/>
                      ) : (
                        <path d="M6 4l3 3H3z" fill="#75787A"/>
                      )}
                    </svg>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={idx} className="worklist-table-body-row">
              {columns.map(col => (
                <td key={String(col.key)} className={`worklist-table-body-cell ${col.key === 'client_name' ? 'client' : ''}`}>
                  {col.render ? col.render(row[col.key], row) : String(row[col.key])}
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