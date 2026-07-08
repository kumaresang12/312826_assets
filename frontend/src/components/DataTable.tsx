import type { WorklistItem } from '../types';
import { BASE } from '../api-client';
export interface Column<T> {
  key: keyof T;
  header: string;
  sortable?: boolean;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  sortBy?: string;
  order?: 'asc' | 'desc';
  onSort?: (field: string) => void;
  loading?: boolean;
}
export default function DataTable<T>({ data, columns, sortBy, order, onSort, loading }: DataTableProps<T>) {
  if (loading) {
    return <div className="loading-state">Loading...</div>;
  }
  if (data.length === 0) {
    return <div className="empty-state">No items found.</div>;
  }
  return (
    <div className="data-table-container">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={String(col.key)}>
                {col.sortable && onSort ? (
                  <div className="th-sortable" onClick={() => onSort(String(col.key))}>
                    {col.header}
                    <img src={`${BASE}/icons/svg-3.svg`} alt="sort" className="sort-icon" style={{ width: 12, height: 12 }} />
                    {sortBy === col.key && (
                      <span style={{ marginLeft: 2, fontSize: 10 }}>{order === 'asc' ? '▲' : '▼'}</span>
                    )}
                  </div>
                ) : (
                  col.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={(row as WorklistItem).id || idx}>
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