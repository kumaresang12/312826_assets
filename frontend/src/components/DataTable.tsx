export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowSelect?: (row: T) => void;
  selectedRows?: Set<string>;
  onSelectRows?: (ids: string[]) => void;
  getRowId?: (row: T) => string;
}

export default function DataTable<T>({ data, columns, onRowSelect, selectedRows, onSelectRows, getRowId }: DataTableProps<T>) {
  const handleSelectAll = (checked: boolean) => {
    if (!onSelectRows || !getRowId) return
    if (checked) {
      onSelectRows(data.map(getRowId))
    } else {
      onSelectRows([])
    }
  }

  const handleSelectRow = (row: T, checked: boolean) => {
    if (!onSelectRows || !getRowId) return
    const id = getRowId(row)
    if (checked) {
      onSelectRows([...Array.from(selectedRows || []), id])
    } else {
      onSelectRows(Array.from(selectedRows || []).filter(selectedId => selectedId !== id))
    }
  }

  const allSelected = selectedRows && getRowId && data.length > 0 && data.every(row => selectedRows.has(getRowId(row)))
  const someSelected = selectedRows && selectedRows.size > 0

  return (
    <div className="card">
      <div className="table-container" style={{ overflowX: 'auto' }}>
        <table className="table">
          <thead>
            <tr>
              {onSelectRows && getRowId && (
                <th style={{ width: '40px' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(allSelected)}
                    ref={input => {
                      if (input) input.indeterminate = Boolean(someSelected && !allSelected)
                    }}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                  />
                </th>
              )}
              {columns.map(column => (
                <th key={String(column.key)}>{column.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (onSelectRows ? 1 : 0)} className="empty-state">
                  <div className="empty-state-title">No data found</div>
                  <div>No records match your current filters.</div>
                </td>
              </tr>
            ) : (
              data.map((row, index) => {
                const rowId = getRowId ? getRowId(row) : String(index)
                const isSelected = selectedRows?.has(rowId) || false
                
                return (
                  <tr key={rowId} onClick={() => onRowSelect?.(row)}>
                    {onSelectRows && getRowId && (
                      <td onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => handleSelectRow(row, e.target.checked)}
                        />
                      </td>
                    )}
                    {columns.map(column => (
                      <td key={String(column.key)}>
                        {column.render ? column.render(row[column.key], row) : String(row[column.key] ?? '')}
                      </td>
                    ))}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}