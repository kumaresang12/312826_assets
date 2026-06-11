import React from 'react';

export interface Column<T> {
  key: keyof T | string;
  header: string;
  width?: string;
  sortable?: boolean;
  render?: (row: T) => React.ReactNode;
}

interface Props<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  emptyMessage?: string;
  onSort?: (key: string) => void;
  sortKey?: string;
  sortOrder?: 'asc' | 'desc';
}

export default function DataTable<T>({ data, columns, loading, emptyMessage, onSort, sortKey, sortOrder }: Props<T>) {
  return (
    <div className="table-wrap">
      <table className="tbl">
        <thead>
          <tr>
            {columns.map(col => (
              <th key={String(col.key)} style={col.width ? { width: col.width } : undefined}>
                {col.sortable && onSort ? (
                  <span className="sort" onClick={() => onSort(String(col.key))}>
                    {col.header}
                    <span style={{ opacity: sortKey === col.key ? 1 : 0.5 }}>
                      {sortKey === col.key && sortOrder === 'asc' ? '↑' : '↕'}
                    </span>
                  </span>
                ) : col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <tr key={i}>{columns.map((c, j) => <td key={j}><div className="skel" /></td>)}</tr>
            ))
          ) : data.length === 0 ? (
            <tr><td colSpan={columns.length} style={{ textAlign: 'center', padding: 40, color: 'var(--color-primary)' }}>
              {emptyMessage || 'No items found.'}
            </td></tr>
          ) : (
            data.map((row, i) => (
              <tr key={(row as { id?: string }).id || i}>
                {columns.map(col => (
                  <td key={String(col.key)} className={col.key === 'client_name' ? 'client' : ''}>
                    {col.render ? col.render(row) : String((row as Record<string, unknown>)[col.key as string] ?? '')}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}