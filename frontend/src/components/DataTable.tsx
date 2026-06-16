import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (row: T) => void;
  keyExtractor: (row: T) => string;
}
export default function DataTable<T>({ data, columns, onRowClick, keyExtractor }: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <svg className="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2"/></svg>
        <div className="empty-title">No records found</div>
        <div className="empty-text">Try adjusting your filters or add a new record</div>
      </div>
    );
  }
  return (
    <table className="data-table">
      <thead>
        <tr>
          {columns.map(col => <th key={String(col.key)}>{col.header}</th>)}
        </tr>
      </thead>
      <tbody>
        {data.map(row => (
          <tr key={keyExtractor(row)} onClick={() => onRowClick?.(row)}>
            {columns.map(col => (
              <td key={String(col.key)} onClick={col.key === 'actions' ? e => e.stopPropagation() : undefined}>
                {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '-')}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}