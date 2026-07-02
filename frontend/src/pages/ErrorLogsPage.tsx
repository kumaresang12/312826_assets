import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_error_logs, resolve_error_log, list_pipelines } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { SEVERITY_OPTIONS } from '../types';
import type { ErrorLogResponse, ErrorLogListParams, PipelineResponse, Severity, ResolveErrorInput } from '../types';
export default function ErrorLogsPage() {
  const [searchParams] = useSearchParams();
  const [logs, setLogs] = useState<ErrorLogResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [filters, setFilters] = useState<ErrorLogListParams>({
    pipeline_id: searchParams.get('pipeline_id') || undefined,
    severity: (searchParams.get('severity') as Severity) || undefined,
    is_resolved: searchParams.get('is_resolved') === 'false' ? false : searchParams.get('is_resolved') === 'true' ? true : undefined,
    page: 1,
    page_size: 20,
  });
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [selectedLog, setSelectedLog] = useState<ErrorLogResponse | null>(null);
  const [resolveForm, setResolveForm] = useState<ResolveErrorInput>({ resolution_notes: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadPipelines = async () => {
    try {
      const data = await list_pipelines({ page_size: 100 });
      setPipelines(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadData = async (params: ErrorLogListParams) => {
    setLoading(true);
    try {
      const data = await list_error_logs(params);
      setLogs(data.items);
      setTotal(data.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadPipelines();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openDetail = (log: ErrorLogResponse) => {
    setSelectedLog(log);
    setShowDetailModal(true);
  };
  const openResolve = (log: ErrorLogResponse) => {
    setSelectedLog(log);
    setResolveForm({ resolution_notes: '' });
    setShowResolveModal(true);
  };
  const handleResolve = async () => {
    if (!selectedLog) return;
    setSaving(true);
    try {
      const updated = await resolve_error_log(selectedLog.id, resolveForm);
      setLogs((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      setShowResolveModal(false);
      setToast('Error resolved');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const getSeverityClass = (severity: string) => {
    switch (severity) {
      case 'critical': return 'pill-critical';
      case 'error': return 'pill-error';
      case 'warning': return 'pill-warning';
      default: return 'pill-gray';
    }
  };
  const columns: Column<ErrorLogResponse>[] = [
    { key: 'severity', header: 'Severity', render: (v) => <span className={`pill ${getSeverityClass(String(v))}`}>{String(v)}</span> },
    { key: 'error_code', header: 'Code' },
    { key: 'error_message', header: 'Message', render: (v) => <span style={{ maxWidth: 300, display: 'inline-block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{String(v)}</span> },
    { key: 'pipeline_name', header: 'Pipeline', render: (v) => v || '-' },
    { key: 'is_resolved', header: 'Resolved', render: (v) => v ? <span className="badge badge-success">✓ Yes</span> : <span className="badge badge-gray">✗ No</span> },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn-icon" onClick={() => openDetail(row)} title="View">👁️</button>
          {!row.is_resolved && (
            <button className="btn-icon" onClick={() => openResolve(row)} title="Resolve">✅</button>
          )}
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Error Logs</h1>
        <button className="btn btn-secondary" onClick={() => loadData(filters)}>🔄 Refresh</button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Pipeline</label>
              <select className="filter-select" value={filters.pipeline_id || ''} onChange={(e) => setFilters({ ...filters, pipeline_id: e.target.value || undefined, page: 1 })}>
                <option value="">All</option>
                {pipelines.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Severity</label>
              <select className="filter-select" value={filters.severity || ''} onChange={(e) => setFilters({ ...filters, severity: e.target.value as Severity || undefined, page: 1 })}>
                <option value="">All</option>
                {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Resolved</label>
              <select className="filter-select" value={filters.is_resolved === undefined ? '' : String(filters.is_resolved)} onChange={(e) => setFilters({ ...filters, is_resolved: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 })}>
                <option value="">All</option>
                <option value="true">Resolved</option>
                <option value="false">Unresolved</option>
              </select>
            </div>
          </div>
          <DataTable data={logs} columns={columns} loading={loading} emptyMessage="No error logs found" />
          {total > 0 && (
            <div className="pagination">
              <span className="pagination-info">Showing {logs.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
                <button className="btn btn-secondary" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {showDetailModal && selectedLog && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Error Details</span>
              <button className="btn-icon" onClick={() => setShowDetailModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="detail-item">
                <div className="detail-label">Severity</div>
                <div className="detail-value"><span className={`pill ${getSeverityClass(selectedLog.severity)}`}>{selectedLog.severity}</span></div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Error Code</div>
                <div className="detail-value">{selectedLog.error_code}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Error Message</div>
                <div className="detail-value" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{selectedLog.error_message}</div>
              </div>
              {selectedLog.stack_trace && (
                <div className="detail-item">
                  <div className="detail-label">Stack Trace</div>
                  <div className="detail-value" style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: '0.75rem', background: 'var(--bg-primary)', padding: '0.5rem', borderRadius: '4px', maxHeight: 200, overflow: 'auto' }}>{selectedLog.stack_trace}</div>
                </div>
              )}
              <div className="detail-item">
                <div className="detail-label">Pipeline</div>
                <div className="detail-value">{selectedLog.pipeline_name || '-'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Source Record ID</div>
                <div className="detail-value">{selectedLog.source_record_id || '-'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Resolved</div>
                <div className="detail-value">{selectedLog.is_resolved ? `Yes - ${selectedLog.resolved_at ? new Date(selectedLog.resolved_at).toLocaleString() : ''}` : 'No'}</div>
              </div>
              {selectedLog.resolution_notes && (
                <div className="detail-item">
                  <div className="detail-label">Resolution Notes</div>
                  <div className="detail-value">{selectedLog.resolution_notes}</div>
                </div>
              )}
              <div className="detail-item">
                <div className="detail-label">Created</div>
                <div className="detail-value">{new Date(selectedLog.created_at).toLocaleString()}</div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {showResolveModal && selectedLog && (
        <div className="modal-overlay" onClick={() => setShowResolveModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Resolve Error</span>
              <button className="btn-icon" onClick={() => setShowResolveModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Resolution Notes</label>
                <textarea className="form-textarea" rows={4} value={resolveForm.resolution_notes} onChange={(e) => setResolveForm({ resolution_notes: e.target.value })} placeholder="Describe how this error was resolved..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowResolveModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleResolve} disabled={saving || !resolveForm.resolution_notes.trim()}>
                {saving ? 'Resolving...' : 'Mark Resolved'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}