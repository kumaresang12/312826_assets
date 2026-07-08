import React from 'react';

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
}

function DataTable<T>({ data, columns, loading = false, emptyMessage = "No items found" }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="data-card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={String(column.key)}>{column.header}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...Array(5)].map((_, i) => (
                <tr key={i}>
                  {columns.map((column, j) => (
                    <td key={j}>
                      <div style={{ width: '100px', height: '20px', background: '#f3f4f6', borderRadius: '4px' }} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="data-card">
        <div className="empty-state">
          <div className="empty-state-icon">📭</div>
          <div className="empty-state-text">{emptyMessage}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="data-card">
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={String(column.key)}>{column.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, index) => (
              <tr key={index}>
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
    </div>
  );
}

export default DataTable;