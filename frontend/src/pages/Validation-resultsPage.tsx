import { useState, useEffect } from 'react';
import { list_validation_results } from '../api-client';
import type { ValidationResultResponse, ValidationResultListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ValidationResultsPage() {
  const [results, setResults] = useState<ValidationResultResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<ValidationResultListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_validation_results(filters);
      setResults(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setToast({ type: 'error', message: (e as Error).message }); setTimeout(() => setToast(null), 4000); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  const columns: Column<ValidationResultResponse>[] = [
    { key: 'rule_id', header: 'Rule ID', render: v => String(v).slice(0, 8) },
    { key: 'is_valid', header: 'Valid', render: v => <span className={`pill pill-${v ? 'valid' : 'invalid'}`}>{v ? 'Yes' : 'No'}</span> },
    { key: 'error_message', header: 'Error', render: v => v || '—' },
    { key: 'validated_value', header: 'Value' },
    { key: 'created_at', header: 'Date', render: v => new Date(String(v)).toLocaleString() }
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Validation Results</h1><p className="page-subtitle">{total} results</p></div>
        <button className="btn btn-secondary" onClick={loadData}>🔄</button>
      </div>
      <div className="filters-bar">
        <select className="select" value={filters.is_valid === undefined ? '' : String(filters.is_valid)} onChange={e => setFilters(f => ({ ...f, is_valid: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
          <option value="">All Results</option>
          <option value="true">Valid</option>
          <option value="false">Invalid</option>
        </select>
      </div>
      <DataTable data={results} columns={columns} loading={loading} emptyMessage="No validation results." />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" onClick={() => setFilters(f => ({ ...f, page: page - 1 }))} disabled={page <= 1}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="pagination-btn" onClick={() => setFilters(f => ({ ...f, page: page + 1 }))} disabled={page >= totalPages}>Next</button>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}