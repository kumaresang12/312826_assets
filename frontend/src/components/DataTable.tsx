import React from 'react';

export interface Column<T> {
  key: keyof T | 'checkbox' | 'actions';
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
  sortable?: boolean;
}

interface Props<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  onRowClick?: (row: T) => void;
  selectedIds?: string[];
  onSelectAll?: () => void;
  onSelectRow?: (id: string) => void;
  idKey?: keyof T;
}

export default function DataTable<T>({
  data, columns, loading, sortBy, sortOrder, onSort, onRowClick, selectedIds = [], onSelectAll, onSelectRow, idKey = 'id' as keyof T
}: Props<T>) {
  if (loading) {
    return (
      <div className="table-container">
        <table>
          <thead>
            <tr>{columns.map((col, i) => <th key={i}>{col.header}</th>)}</tr>
          </thead>
          <tbody>
            {[1,2,3,4,5].map(i => (
              <tr key={i}>
                {columns.map((_, j) => <td key={j}><div className="skeleton" style={{ height: 20, width: '80%' }} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <svg className="empty-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <p className="empty-title">No data found</p>
        <p className="empty-text">Try adjusting your filters or create a new item.</p>
      </div>
    );
  }
  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            {columns.map((col, i) => (
              <th key={i} onClick={() => col.sortable && onSort && col.key !== 'checkbox' && col.key !== 'actions' && onSort(String(col.key))}>
                {col.key === 'checkbox' && onSelectAll ? (
                  <input type="checkbox" className="checkbox" checked={selectedIds.length === data.length && data.length > 0} onChange={onSelectAll} />
                ) : (
                  <>
                    {col.header}
                    {col.sortable && sortBy === String(col.key) && (
                      <span style={{ marginLeft: 4 }}>{sortOrder === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, rowIndex) => (
            <tr key={rowIndex} onClick={() => onRowClick && onRowClick(row)} style={{ cursor: onRowClick ? 'pointer' : 'default' }}>
              {columns.map((col, colIndex) => (
                <td key={colIndex} onClick={col.key === 'checkbox' || col.key === 'actions' ? e => e.stopPropagation() : undefined}>
                  {col.key === 'checkbox' && onSelectRow ? (
                    <input type="checkbox" className="checkbox" checked={selectedIds.includes(String(row[idKey]))} onChange={() => onSelectRow(String(row[idKey]))} />
                  ) : col.render ? (
                    col.render(row[col.key as keyof T], row)
                  ) : (
                    String(row[col.key as keyof T] ?? '-')
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}