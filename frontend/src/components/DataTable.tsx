import React from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (row: T) => void;
  actions?: (row: T) => React.ReactNode;
  expandedId?: string | null;
  renderExpanded?: (row: T) => React.ReactNode;
  getRowId?: (row: T) => string;
}

export default function DataTable<T>({ data, columns, onRowClick, actions, expandedId, renderExpanded, getRowId }: DataTableProps<T>) {
  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            {columns.map(col => (
              <th key={String(col.key)}>{col.header}</th>
            ))}
            {actions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => {
            const rowId = getRowId ? getRowId(row) : String(idx);
            const isExpanded = expandedId === rowId;
            return (
              <React.Fragment key={rowId}>
                <tr className={onRowClick ? 'clickable-row' : ''} onClick={() => onRowClick?.(row)}>
                  {columns.map(col => (
                    <td key={String(col.key)}>
                      {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '-')}
                    </td>
                  ))}
                  {actions && <td onClick={e => e.stopPropagation()}>{actions(row)}</td>}
                </tr>
                {isExpanded && renderExpanded && (
                  <tr className="expanded-row">
                    <td colSpan={columns.length + (actions ? 1 : 0)}>
                      <div className="expanded-content">{renderExpanded(row)}</div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}