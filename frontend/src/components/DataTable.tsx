import React from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
  sortable?: boolean;
  width?: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (key: string) => void;
}

function DataTable<T>({ data, columns, loading, sortBy, sortOrder, onSort }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="data-table-container">
        <table className="data-table">
          <thead className="data-table-header">
            <tr>
              {columns.map((col, idx) => (
                <th key={idx} style={{ width: col.width }}>{col.header}</th>
              ))}
            </tr>
          </thead>
          <tbody className="data-table-body">
            {[...Array(5)].map((_, i) => (
              <tr key={i}>
                {columns.map((_, j) => (
                  <td key={j}><div className="loading-skeleton" style={{ height: 20, borderRadius: 4 }} /></td>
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
      <div className="data-table-container">
        <table className="data-table">
          <thead className="data-table-header">
            <tr>
              {columns.map((col, idx) => (
                <th key={idx} style={{ width: col.width }}>{col.header}</th>
              ))}
            </tr>
          </thead>
        </table>
        <div className="empty-state">
          <p className="empty-state-title">No items found</p>
          <p className="empty-state-text">Try adjusting your filters or create a new item.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="data-table-container">
      <table className="data-table">
        <thead className="data-table-header">
          <tr>
            {columns.map((col, idx) => (
              <th key={idx} style={{ width: col.width }}>
                {col.sortable && onSort ? (
                  <button className="sortable-header" onClick={() => onSort(String(col.key))} type="button" style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, padding: 0, font: 'inherit', color: 'inherit' }}>
                    {col.header}
                    <span className="sort-icon" style={{ opacity: sortBy === col.key ? 1 : 0.3 }}>
                      {sortBy === col.key && sortOrder === 'desc' ? '↓' : '↑'}
                    </span>
                  </button>
                ) : col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="data-table-body">
          {data.map((row, rowIdx) => (
            <tr key={rowIdx}>
              {columns.map((col, colIdx) => (
                <td key={colIdx}>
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

export default DataTable;