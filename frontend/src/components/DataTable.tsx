export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  title: string;
  actions?: React.ReactNode;
  loading?: boolean;
}

export default function DataTable<T>({ data, columns, title, actions, loading }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="data-table">
        <div className="table-header">
          <div className="table-title">{title}</div>
          {actions}
        </div>
        <div className="loading">Loading...</div>
      </div>
    )
  }

  if (!data.length) {
    return (
      <div className="data-table">
        <div className="table-header">
          <div className="table-title">{title}</div>
          {actions}
        </div>
        <div className="empty-state">No items found</div>
      </div>
    )
  }

  return (
    <div className="data-table">
      <div className="table-header">
        <div className="table-title">{title}</div>
        {actions}
      </div>
      <table className="table">
        <thead>
          <tr>
            {columns.map(column => (
              <th key={String(column.key)}>{column.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => (
            <tr key={index}>
              {columns.map(column => (
                <td key={String(column.key)}>
                  {column.render 
                    ? column.render(row[column.key], row)
                    : String(row[column.key] || '')
                  }
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}