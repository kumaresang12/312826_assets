import React from 'react'

export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  emptyMessage?: string;
  rowClassName?: (row: T) => string;
}

export default function DataTable<T>({ 
  data, 
  columns, 
  loading = false, 
  emptyMessage = 'No data found',
  rowClassName 
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="table-container">
        <div className="loading">Loading...</div>
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="table-container">
        <div className="empty-state">
          <h3>No Data</h3>
          <p>{emptyMessage}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="table-container">
      <table className="table">
        <thead>
          <tr>
            {columns.map(column => (
              <th key={String(column.key)}>{column.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => (
            <tr 
              key={index} 
              className={rowClassName ? rowClassName(row) : ''}
            >
              {columns.map(column => (
                <td key={String(column.key)}>
                  {column.render 
                    ? column.render(row[column.key], row)
                    : String(row[column.key] || '')
                  }
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}