import React from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  sortable?: boolean;
  onSort?: (field: string, order: 'asc' | 'desc') => void;
  onRowClick?: (row: T) => void;
  isLoading?: boolean;
}

export default function DataTable<T>({
  columns,
  data,
  sortable = false,
  onSort,
  onRowClick,
  isLoading = false,
}: DataTableProps<T>) {
  const [sortField, setSortField] = React.useState<string | null>(null);
  const [sortOrder, setSortOrder] = React.useState<'asc' | 'desc'>('asc');

  const handleSort = (key: string) => {
    if (!sortable) return;
    const newOrder = sortField === key && sortOrder === 'asc' ? 'desc' : 'asc';
    setSortField(key);
    setSortOrder(newOrder);
    onSort?.(key, newOrder);
  };

  if (isLoading) {
    return <div className="data-table-loading">Loading...</div>;
  }

  if (data.length === 0) {
    return <div className="data-table-empty">No items found.</div>;
  }

  return (
    <div className="data-table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={String(col.key)}
                onClick={() => handleSort(String(col.key))}
                style={{ cursor: sortable ? 'pointer' : 'default' }}
              >
                {col.header}
                {sortable && sortField === String(col.key) && (
                  <span>{sortOrder === 'asc' ? ' ↑' : ' ↓'}</span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr
              key={idx}
              onClick={() => onRowClick?.(row)}
              style={{ cursor: onRowClick ? 'pointer' : 'default' }}
            >
              {columns.map((col) => (
                <td key={String(col.key)}>
                  {col.render
                    ? col.render(row[col.key], row)
                    : String(row[col.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}