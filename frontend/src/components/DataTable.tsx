import { ReactNode } from 'react'

export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  rowClassName?: (row: T) => string;
}

export default function DataTable<T>({ data, columns, rowClassName }: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="empty">
        <p>No data found.</p>
      </div>
    )
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={String(column.key)}>{column.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => (
            <tr key={index} className={rowClassName?.(row) || ''}>
              {columns.map((column) => (
                <td key={String(column.key)}>
                  {column.render ? column.render(row[column.key], row) : String(row[column.key] || '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}