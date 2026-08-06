import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_validation_errors, update_validation_error } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ValidationErrorResponse, ValidationErrorListParams, Severity } from '../types';
import { SEVERITY_OPTIONS } from '../types';
export default function ValidationErrorsPage() {
  const [searchParams] = useSearchParams();
  const [errors, setErrors] = useState<ValidationErrorResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedError, setSelectedError] = useState<ValidationErrorResponse | null>(null);
  const [resolving, setResolving] = useState<string | null>(null);
  const resolvedParam = searchParams.get('resolved');
  const [filters, setFilters] = useState<ValidationErrorListParams>({
    student_id: '',
    severity: undefined,
    resolved: resolvedParam === 'false' ? false : resolvedParam === 'true' ? true : undefined,
    page: 1,
    page_size: 20
  });
  const loadData = async (params: ValidationErrorListParams) => {
    setLoading(true);
    try {
      const res = await list_validation_errors(params);
      setErrors(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleResolve = async (id: string) => {
    setResolving(id);
    try {
      await update_validation_error(id, { resolved: true, resolved_by: 'Admin' });
      loadData(filters);
      setToast('Error marked as resolved');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setResolving(null);
    }
  };
  const columns: Column<ValidationErrorResponse>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'field_name', header: 'Field' },
    { key: 'error_code', header: 'Code' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'resolved', header: 'Resolved', render: (v) => v ? <span className="icon-success">✓</span> : <span className="icon-error">✗</span> },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Validation Errors ({total})</h1>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Filter by Student ID..."
          value={filters.student_id || ''}
          onChange={e => setFilters(f => ({ ...f, student_id: e.target.value || undefined, page: 1 }))}
        />
        <select
          className="filter-select"
          value={filters.severity || ''}
          onChange={e => setFilters(f => ({ ...f, severity: (e.target.value as Severity) || undefined, page: 1 }))}
        >
          <option value="">All Severities</option>
          {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.resolved === undefined ? '' : String(filters.resolved)}
          onChange={e => setFilters(f => ({ ...f, resolved: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}
        >
          <option value="">All</option>
          <option value="false">Unresolved</option>
          <option value="true">Resolved</option>
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <div style={{ color: 'var(--error)' }}>Error: {error}</div>
        ) : errors.length === 0 ? (
          <div className="empty-state"><p>No validation errors found</p></div>
        ) : (
          <>
            <DataTable
              data={errors}
              columns={columns}
              onRowClick={row => setSelectedError(row)}
              actions={row => (
                <div className="actions">
                  {!row.resolved && (
                    <button className="btn btn-sm btn-primary" onClick={() => handleResolve(row.id)} disabled={resolving === row.id}>
                      {resolving === row.id ? '...' : 'Resolve'}
                    </button>
                  )}
                </div>
              )}
            />
            <div className="pagination">
              <button className="page-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button className="page-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {selectedError && (
        <div className="modal-overlay" onClick={() => setSelectedError(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Error Details</h2>
              <button className="modal-close" onClick={() => setSelectedError(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="detail-item">
                <div className="detail-label">Student</div>
                <div className="detail-value">{selectedError.student_name}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Field</div>
                <div className="detail-value">{selectedError.field_name}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Error Code</div>
                <div className="detail-value">{selectedError.error_code}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Message</div>
                <div className="detail-value">{selectedError.error_message}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Severity</div>
                <div className="detail-value"><span className={`pill pill-${selectedError.severity}`}>{selectedError.severity}</span></div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Resolved</div>
                <div className="detail-value">{selectedError.resolved ? `Yes (by ${selectedError.resolved_by} at ${selectedError.resolved_at ? new Date(selectedError.resolved_at).toLocaleString() : '-'})` : 'No'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Created</div>
                <div className="detail-value">{new Date(selectedError.created_at).toLocaleString()}</div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setSelectedError(null)}>Close</button>
              {!selectedError.resolved && (
                <button className="btn btn-primary" onClick={() => { handleResolve(selectedError.id); setSelectedError(null); }}>Mark Resolved</button>
              )}
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}