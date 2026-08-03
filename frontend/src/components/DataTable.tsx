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
  actions?: (row: T) => React.ReactNode;
}
export default function DataTable<T>({ data, columns, onRowClick, actions }: DataTableProps<T>) {
  return (
    <table className="data-table">
      <thead>
        <tr>
          {columns.map((col) => (
            <th key={String(col.key)}>{col.header}</th>
          ))}
          {actions && <th>Actions</th>}
        </tr>
      </thead>
      <tbody>
        {data.map((row, idx) => (
          <tr key={idx} onClick={() => onRowClick?.(row)}>
            {columns.map((col) => (
              <td key={String(col.key)} onClick={(e) => { if (actions) e.stopPropagation(); }}>
                {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '-')}
              </td>
            ))}
            {actions && <td className="actions-cell" onClick={(e) => e.stopPropagation()}>{actions(row)}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}