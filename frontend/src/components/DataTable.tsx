import { ReactNode } from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
}

export default function DataTable<T>({ data, columns }: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <h3>No data available</h3>
        <p>There are no records to display.</p>
      </div>
    );
  }

  return (
    <table className="data-table">
      <thead>
        <tr>
          {columns.map(col => (
            <th key={String(col.key)}>{col.header}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, index) => (
          <tr key={index}>
            {columns.map(col => (
              <td key={String(col.key)}>
                {col.render ? col.render(row[col.key], row) : String(row[col.key] || '')}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}