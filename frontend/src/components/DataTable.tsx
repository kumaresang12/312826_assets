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
  onSort?: (key: keyof T) => void;
  sortBy?: keyof T | null;
  sortOrder?: 'asc' | 'desc';
}
export default function DataTable<T>({ data, columns, onSort, sortBy, sortOrder }: DataTableProps<T>) {
  return (
    <div className="data-table-container">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map(col => (
              <th key={String(col.key)} className={col.className}>
                {col.sortable && onSort ? (
                  <button onClick={() => onSort(col.key)}>
                    {col.header}
                    <svg viewBox="0 0 12 12" fill="none" stroke="#75787A" strokeWidth="1">
                      <path d="M6 2V10M3 5L6 2L9 5M3 7L6 10L9 7" strokeOpacity={sortBy === col.key ? 1 : 0.5}/>
                    </svg>
                  </button>
                ) : (
                  col.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={idx}>
              {columns.map(col => (
                <td key={String(col.key)} className={col.className}>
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