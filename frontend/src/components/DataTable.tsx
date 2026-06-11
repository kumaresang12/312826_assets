import React from 'react';
export interface Column<T> { key: keyof T; header: string; render?: (value: T[keyof T], row: T) => React.ReactNode; }
export default function DataTable<T>({ data, columns, emptyMessage = 'No data' }: { data: T[]; columns: Column<T>[]; emptyMessage?: string }) {
  if (data.length === 0) return <div className="state-block">{emptyMessage}</div>;
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead><tr>{columns.map(c => <th key={String(c.key)} style={{ textAlign: 'left', padding: 12, borderBottom: '1px solid var(--color-border)', fontSize: 12, fontWeight: 500, color: 'var(--color-secondary)' }}>{c.header}</th>)}</tr></thead>
      <tbody>
        {data.map((row, i) => (
          <tr key={i}>{columns.map(c => <td key={String(c.key)} style={{ padding: 12, borderBottom: '1px solid var(--color-border)', fontSize: 13 }}>{c.render ? c.render(row[c.key], row) : String(row[c.key] ?? '')}</td>)}</tr>
        ))}
      </tbody>
    </table>
  );
}