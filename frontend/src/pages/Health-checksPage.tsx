import { useState, useEffect } from 'react';
import { list_health_checks, create_health_check, delete_health_check, list_services } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { HealthCheckResponse, HealthCheckCreate, HealthCheckListParams, ServiceResponse } from '../types';
import { HEALTH_STATUS_OPTIONS } from '../types';
export default function HealthChecksPage() {
  const [healthChecks, setHealthChecks] = useState<HealthCheckResponse[]>([]);
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<HealthCheckListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedCheck, setSelectedCheck] = useState<HealthCheckResponse | null>(null);
  const [form, setForm] = useState<HealthCheckCreate>({
    service_id: '',
    status: 'healthy',
    response_time_ms: undefined,
    http_status_code: undefined,
    error_message: null
  });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: HealthCheckListParams) => {
    try {
      setLoading(true);
      setError(null);
      const res = await list_health_checks({ ...params, page, page_size: pageSize });
      setHealthChecks(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadServices = async () => {
    try {
      const res = await list_services({ page_size: 100 });
      setServices(res.items);
    } catch (e) {
      console.error('Failed to load services', e);
    }
  };
  useEffect(() => {
    loadServices();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleFilterChange = (key: keyof HealthCheckListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined }));
    setPage(1);
  };
  const openCreateModal = () => {
    setForm({
      service_id: '',
      status: 'healthy',
      response_time_ms: undefined,
      http_status_code: undefined,
      error_message: null
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await create_health_check(form);
      setHealthChecks(checks => [created, ...checks]);
      setShowModal(false);
      setToast('Health check recorded');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (check: HealthCheckResponse) => {
    if (!window.confirm(`Delete this health check record?`)) return;
    try {
      await delete_health_check(check.id);
      setHealthChecks(checks => checks.filter(c => c.id !== check.id));
      setToast('Health check deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openDetailModal = (check: HealthCheckResponse) => {
    setSelectedCheck(check);
    setShowDetailModal(true);
  };
  const columns: Column<HealthCheckResponse>[] = [
    { key: 'service_name', header: 'Service' },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => <span className={`pill pill-${row.status}`}>{row.status}</span>
    },
    {
      key: 'response_time_ms',
      header: 'Response Time',
      render: v => v !== null ? `${v}ms` : '-'
    },
    {
      key: 'http_status_code',
      header: 'HTTP Code',
      render: v => v !== null ? String(v) : '-'
    },
    {
      key: 'error_message',
      header: 'Error',
      render: v => v || '-'
    },
    {
      key: 'checked_at',
      header: 'Checked At',
      render: v => new Date(v as string).toLocaleString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openDetailModal(row)} title="View">👁️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Health Checks</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Record Health Check</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Service</label>
          <select
            className="filter-select"
            onChange={e => handleFilterChange('service_id', e.target.value)}
          >
            <option value="">All</option>
            {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            onChange={e => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {HEALTH_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : (
          <>
            <DataTable data={healthChecks} columns={columns} keyExtractor={r => r.id} />
            <div className="pagination">
              <span className="pagination-info">
                Showing {healthChecks.length} of {total} records
              </span>
              <div className="pagination-controls">
                <button
                  className="btn btn-sm btn-secondary"
                  disabled={page === 1}
                  onClick={() => setPage(p => p - 1)}
                >
                  Previous
                </button>
                <button
                  className="btn btn-sm btn-secondary"
                  disabled={page * pageSize >= total}
                  onClick={() => setPage(p => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Health Check</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Service <span className="required">*</span></label>
                  <select
                    className="form-select"
                    value={form.service_id}
                    onChange={e => setForm(f => ({ ...f, service_id: e.target.value }))}
                    required
                  >
                    <option value="">Select service...</option>
                    {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={e => setForm(f => ({ ...f, status: e.target.value as typeof form.status }))}
                    required
                  >
                    {HEALTH_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Response Time (ms)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.response_time_ms ?? ''}
                    onChange={e => setForm(f => ({ ...f, response_time_ms: e.target.value ? Number(e.target.value) : undefined }))}
                    min={0}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">HTTP Status Code</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.http_status_code ?? ''}
                    onChange={e => setForm(f => ({ ...f, http_status_code: e.target.value ? Number(e.target.value) : undefined }))}
                    min={100}
                    max={599}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Error Message</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.error_message ?? ''}
                    onChange={e => setForm(f => ({ ...f, error_message: e.target.value || null }))}
                    placeholder="Error details if unhealthy"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showDetailModal && selectedCheck && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Health Check Details</h2>
              <button className="modal-close" onClick={() => setShowDetailModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-item-label">Service</div>
                  <div className="detail-item-value">{selectedCheck.service_name}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-item-label">Status</div>
                  <div className="detail-item-value">
                    <span className={`pill pill-${selectedCheck.status}`}>{selectedCheck.status}</span>
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-item-label">Response Time</div>
                  <div className="detail-item-value">{selectedCheck.response_time_ms !== null ? `${selectedCheck.response_time_ms}ms` : '-'}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-item-label">HTTP Status Code</div>
                  <div className="detail-item-value">{selectedCheck.http_status_code ?? '-'}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-item-label">Error Message</div>
                  <div className="detail-item-value">{selectedCheck.error_message || '-'}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-item-label">Checked At</div>
                  <div className="detail-item-value">{new Date(selectedCheck.checked_at).toLocaleString()}</div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}