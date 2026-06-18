import './DataTable.css';

export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (field: string) => void;
  onRowClick?: (row: T) => void;
  isLoading?: boolean;
}

export default function DataTable<T>({ columns, data, sortBy, sortOrder, onSort, onRowClick, isLoading }: DataTableProps<T>) {
  if (isLoading) {
    return (
      <div className="data-table-loading">
        <div className="loading-spinner"></div>
      </div>
    );
  }
  if (data.length === 0) {
    return <div className="data-table-empty">No items found.</div>;
  }
  return (
    <div className="data-table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={String(col.key)} onClick={() => onSort?.(String(col.key))} className={onSort ? 'sortable' : ''}>
                {col.header}
                {sortBy === col.key && <span className="sort-indicator">{sortOrder === 'asc' ? ' ↑' : ' ↓'}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={idx} onClick={() => onRowClick?.(row)} className={onRowClick ? 'clickable' : ''}>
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