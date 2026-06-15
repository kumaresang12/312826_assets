import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
  sortable?: boolean;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyField: keyof T;
  onRowClick?: (row: T) => void;
  selectable?: boolean;
  selectedIds?: Set<string>;
  onSelectionChange?: (ids: Set<string>) => void;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  loading?: boolean;
}
export default function DataTable<T>({ data, columns, keyField, onRowClick, selectable, selectedIds, onSelectionChange, sortBy, sortOrder, onSort, loading }: DataTableProps<T>) {
  const handleSelectAll = () => {
    if (!onSelectionChange) return;
    if (selectedIds?.size === data.length) {
      onSelectionChange(new Set());
    } else {
      onSelectionChange(new Set(data.map(row => String(row[keyField]))));
    }
  };
  const handleSelectRow = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onSelectionChange || !selectedIds) return;
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    onSelectionChange(newSet);
  };
  if (loading) {
    return (
      <div className="table-container">
        <div style={{ padding: '20px' }}>
          {[1, 2, 3, 4, 5].map(i => <div key={i} className="skeleton skeleton-row" />)}
        </div>
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="table-container">
        <div className="empty-state">
          <div className="empty-state-icon">📋</div>
          <div className="empty-state-title">No items found</div>
          <p>Try adjusting your filters or create a new item.</p>
        </div>
      </div>
    );
  }
  return (
    <div className="table-container">
      <table className="table">
        <thead>
          <tr>
            {selectable && (
              <th style={{ width: 40 }}>
                <input type="checkbox" checked={selectedIds?.size === data.length && data.length > 0} onChange={handleSelectAll} />
              </th>
            )}
            {columns.map(col => (
              <th key={String(col.key)} className={col.sortable ? 'sortable' : ''} onClick={() => col.sortable && onSort?.(String(col.key))}>
                {col.header}
                {sortBy === String(col.key) && <span style={{ marginLeft: 4 }}>{sortOrder === 'asc' ? '↑' : '↓'}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map(row => {
            const id = String(row[keyField]);
            const isSelected = selectedIds?.has(id);
            return (
              <tr key={id} className={isSelected ? 'selected' : ''} onClick={() => onRowClick?.(row)} style={{ cursor: onRowClick ? 'pointer' : 'default' }}>
                {selectable && (
                  <td onClick={e => handleSelectRow(id, e)}>
                    <input type="checkbox" checked={isSelected || false} onChange={() => {}} />
                  </td>
                )}
                {columns.map(col => (
                  <td key={String(col.key)}>
                    {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}