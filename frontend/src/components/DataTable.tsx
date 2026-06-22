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
  keyField: keyof T;
}

export default function DataTable<T>({ data, columns, onRowClick, keyField }: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <p className="empty-state-title">No items found</p>
        <p>Try adjusting your filters or create a new item.</p>
      </div>
    );
  }
  return (
    <div className="table-container">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map(col => (
              <th key={String(col.key)}>{col.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map(row => (
            <tr key={String(row[keyField])} onClick={() => onRowClick?.(row)}>
              {columns.map(col => (
                <td key={String(col.key)} onClick={col.key === 'actions' ? e => e.stopPropagation() : undefined}>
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