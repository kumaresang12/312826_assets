import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  actions?: (row: T) => React.ReactNode;
  keyField: keyof T;
}
export default function DataTable<T>({ data, columns, actions, keyField }: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <h3>No data found</h3>
        <p>Try adjusting your filters or add a new item.</p>
      </div>
    );
  }
  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            {columns.map(col => <th key={String(col.key)}>{col.header}</th>)}
            {actions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {data.map(row => (
            <tr key={String(row[keyField])}>
              {columns.map(col => (
                <td key={String(col.key)}>
                  {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                </td>
              ))}
              {actions && <td><div className="actions">{actions(row)}</div></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}