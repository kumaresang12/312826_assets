import { useState, useEffect } from 'react';
import { list_validation_results, list_executions } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { VALIDATION_TYPE_OPTIONS, VALIDATION_STATUS_OPTIONS } from '../types';
import type { ValidationResult, ValidationResultListParams, Execution, ValidationType, ValidationStatus } from '../types';
export default function ValidationResultsPage() {
  const [results, setResults] = useState<ValidationResult[]>([]);
  const [executions, setExecutions] = useState<Execution[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ValidationResultListParams>({ execution_id: undefined, validation_type: undefined, status: undefined });
  useEffect(() => {
    const loadExecutions = async () => {
      try {
        const res = await list_executions({ page_size: 100 });
        setExecutions(res.items);
      } catch (_) {}
    };
    loadExecutions();
  }, []);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_validation_results({ ...filters, page, page_size: 20 });
        setResults(res.items);
        setTotal(res.total);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters, page]);
  const getStatusPill = (s: string) => {
    const colors: Record<string, string> = { passed: 'pill-green', failed: 'pill-red', warning: 'pill-yellow' };
    return <span className={`pill ${colors[s] || 'pill-gray'}`}>{s}</span>;
  };
  const columns: Column<ValidationResult>[] = [
    { key: 'validation_type', header: 'Type' },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'source_value', header: 'Source Value' },
    { key: 'target_value', header: 'Target Value' },
    { key: 'validated_at', header: 'Validated', render: v => new Date(String(v)).toLocaleString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Validation Results</h1>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.execution_id || ''} onChange={e => setFilters(f => ({ ...f, execution_id: e.target.value || undefined }))}>
          <option value="">All Executions</option>
          {executions.map(e => <option key={e.id} value={e.id}>{e.pipeline_name} - {new Date(e.started_at).toLocaleDateString()}</option>)}
        </select>
        <select className="filter-select" value={filters.validation_type || ''} onChange={e => setFilters(f => ({ ...f, validation_type: (e.target.value as ValidationType) || undefined }))}>
          <option value="">All Types</option>
          {VALIDATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as ValidationStatus) || undefined }))}>
          <option value="">All Statuses</option>
          {VALIDATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div style={{ color: 'var(--danger)' }}>{error}</div> : (
          <>
            <DataTable data={results} columns={columns} />
            {total > 20 && (
              <div className="pagination">
                <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <span>Page {page} of {Math.ceil(total / 20)}</span>
                <button className="btn btn-sm btn-secondary" disabled={page >= Math.ceil(total / 20)} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}