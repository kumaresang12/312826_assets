import React from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
  width?: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyExtractor: (row: T) => string;
  loading?: boolean;
  emptyMessage?: string;
}

export default function DataTable<T>({ data, columns, keyExtractor, loading, emptyMessage = 'No data found.' }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="worklist-table-container">
        <table className="worklist-table">
          <thead className="worklist-table-header">
            <tr>
              {columns.map(col => (
                <th key={String(col.key)} style={{ width: col.width }}>{col.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[1, 2, 3, 4, 5].map(i => (
              <tr key={i} className="worklist-table-row">
                {columns.map(col => (
                  <td key={String(col.key)}>
                    <div className="loading-skeleton" style={{ height: 20, width: '80%' }} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="worklist-table-container">
        <table className="worklist-table">
          <thead className="worklist-table-header">
            <tr>
              {columns.map(col => (
                <th key={String(col.key)} style={{ width: col.width }}>{col.header}</th>
              ))}
            </tr>
          </thead>
        </table>
        <div className="empty-state">{emptyMessage}</div>
      </div>
    );
  }
  return (
    <div className="worklist-table-container">
      <table className="worklist-table">
        <thead className="worklist-table-header">
          <tr>
            {columns.map(col => (
              <th key={String(col.key)} style={{ width: col.width }}>{col.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map(row => (
            <tr key={keyExtractor(row)} className="worklist-table-row">
              {columns.map(col => (
                <td key={String(col.key)}>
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