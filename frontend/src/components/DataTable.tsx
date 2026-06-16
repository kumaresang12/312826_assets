export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  page?: number;
  pageSize?: number;
  total?: number;
  pages?: number;
  onPageChange?: (page: number) => void;
}
export default function DataTable<T>({ data, columns, page, pageSize, total, pages, onPageChange }: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="table-container">
        <div className="empty-state">
          <div className="empty-state-icon">📭</div>
          <div className="empty-state-text">No records found</div>
        </div>
      </div>
    );
  }
  return (
    <div className="table-container">
      <table className="table">
        <thead>
          <tr>
            {columns.map(col => (
              <th key={String(col.key)}>{col.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={idx}>
              {columns.map(col => (
                <td key={String(col.key)}>
                  {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {page !== undefined && total !== undefined && pages !== undefined && pageSize !== undefined && onPageChange && (
        <div className="pagination">
          <div className="pagination-info">
            Showing {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, total)} of {total}
          </div>
          <div className="pagination-controls">
            <button
              className="pagination-button"
              onClick={() => onPageChange(page - 1)}
              disabled={page === 1}
            >
              Previous
            </button>
            {Array.from({ length: Math.min(5, pages) }, (_, i) => {
              const p = i + 1;
              return (
                <button
                  key={p}
                  className={`pagination-button ${p === page ? 'active' : ''}`}
                  onClick={() => onPageChange(p)}
                >
                  {p}
                </button>
              );
            })}
            <button
              className="pagination-button"
              onClick={() => onPageChange(page + 1)}
              disabled={page === pages}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}