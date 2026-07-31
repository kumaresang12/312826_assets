export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (row: T) => void;
}
export default function DataTable<T extends { id: string }>({ data, columns, onRowClick }: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📭</div>
        <p className="empty-text">No items found</p>
      </div>
    );
  }
  return (
    <div>
      {data.map((row) => (
        <div
          key={row.id}
          className="history-item"
          onClick={() => onRowClick?.(row)}
          style={{ cursor: onRowClick ? 'pointer' : 'default' }}
        >
          {columns.map((col) => (
            <div key={String(col.key)} style={{ flex: 1 }}>
              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{col.header}</div>
              <div>{col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}</div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}