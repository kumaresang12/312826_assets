import React from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  width?: string;
  sortable?: boolean;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface Props<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  empty?: React.ReactNode;
  onSort?: (key: keyof T) => void;
  sortKey?: keyof T;
  sortOrder?: 'asc' | 'desc';
}

export function DataTable<T>({ data, columns, loading, empty, onSort, sortKey, sortOrder }: Props<T>) {
  if (loading) {
    return (
      <table className="wl-table">
        <thead><tr>{columns.map((c, i) => <th key={i} style={{ width: c.width }}>{c.header}</th>)}</tr></thead>
        <tbody>
          {Array.from({ length: 10 }).map((_, i) => (
            <tr key={i} className="skeleton-row">
              {columns.map((_c, j) => <td key={j}><div className="skeleton-bar" /></td>)}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  if (data.length === 0 && empty) return <div className="wl-empty">{empty}</div>;

  return (
    <table className="wl-table">
      <thead>
        <tr>
          {columns.map((c, i) => (
            <th key={i} style={{ width: c.width }}>
              {c.sortable ? (
                <span className="th-inner" onClick={() => onSort?.(c.key)}>
                  {c.header}
                  <span style={{ fontSize: 10, color: sortKey === c.key ? 'var(--color-secondary)' : 'var(--color-primary)' }}>
                    {sortKey === c.key ? (sortOrder === 'asc' ? '↑' : '↓') : '↕'}
                  </span>
                </span>
              ) : c.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, ri) => (
          <tr key={ri}>
            {columns.map((c, ci) => (
              <td key={ci}>
                {c.render ? c.render(row[c.key], row) : String(row[c.key] ?? '')}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default DataTable;