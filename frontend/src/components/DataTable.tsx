import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
  width?: string;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyField: keyof T;
  loading?: boolean;
  emptyMessage?: string;
}
export default function DataTable<T>({ data, columns, keyField, loading, emptyMessage = 'No data found.' }: DataTableProps<T>) {
  if (loading) {
    return (
      <div style={{padding:40,textAlign:'center',color:'var(--color-primary)'}}>
        Loading...
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div style={{padding:40,textAlign:'center',color:'var(--color-primary)'}}>
        {emptyMessage}
      </div>
    );
  }
  return (
    <table style={{width:'100%',borderCollapse:'collapse'}}>
      <thead>
        <tr style={{background:'rgba(243,245,247,0.3)'}}>
          {columns.map(col => (
            <th key={String(col.key)} style={{padding:'10px 16px',textAlign:'left',fontSize:12,fontWeight:500,color:'var(--color-secondary)',lineHeight:'18px',width:col.width}}>
              {col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map(row => (
          <tr key={String(row[keyField])} style={{borderTop:'1px solid var(--color-text-secondary)'}}>
            {columns.map(col => (
              <td key={String(col.key)} style={{padding:'16px',fontSize:13,color:'var(--color-primary)',lineHeight:'20px'}}>
                {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}