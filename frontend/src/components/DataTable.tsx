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
  getId: (row: T) => string;
}
export default function DataTable<T>({
  data,
  columns,
  onRowClick,
  actions,
  expandedId,
  renderExpanded,
  getId
}: DataTableProps<T>) {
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
          {data.map(row => {
            const id = getId(row);
            return (
              <React.Fragment key={id}>
                <tr
                  className={onRowClick ? 'clickable' : ''}
                  onClick={() => onRowClick?.(row)}
                >
                  {columns.map(col => (
                    <td key={String(col.key)}>
                      {col.render
                        ? col.render(row[col.key], row)
                        : String(row[col.key] ?? '')}
                    </td>
                  ))}
                  {actions && (
                    <td onClick={e => e.stopPropagation()}>
                      <div className="actions">{actions(row)}</div>
                    </td>
                  )}
                </tr>
                {expandedId === id && renderExpanded && (
                  <tr className="expandable-row">
                    <td colSpan={columns.length + (actions ? 1 : 0)}>
                      <div className="expandable-content">{renderExpanded(row)}</div>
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