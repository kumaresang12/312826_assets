import { useEffect, useState } from 'react';
import { list_validation_reports, create_validation_report, update_validation_report, delete_validation_report, list_deployments } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { ValidationReportResponse, ValidationReportCreateRequest, ValidationReportUpdateRequest, ValidationReportListParams, DeploymentResponse } from '../types';
import { REPORT_TYPE_OPTIONS, VALIDATION_STATUS_OPTIONS } from '../types';
export default function ValidationReportsPage() {
  const [reports, setReports] = useState<ValidationReportResponse[]>([]);
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ValidationReportListParams>({ page: 1, page_size: 20 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ValidationReportResponse | null>(null);
  const [createForm, setCreateForm] = useState<ValidationReportCreateRequest>({
    deployment_id: '',
    report_type: 'unit_test',
    description: ''
  });
  const [editForm, setEditForm] = useState<ValidationReportUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const loadDeps = async () => {
      try {
        const res = await list_deployments({ page_size: 100 });
        setDeployments(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadDeps();
  }, []);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_validation_reports(filters);
        setReports(res.items);
        setTotal(res.total);
        setPage(res.page);
        setTotalPages(res.total_pages);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters]);
  const handleCreate = async () => {
    if (!createForm.deployment_id || !createForm.report_type) {
      setToast('Please fill all required fields');
      return;
    }
    setSubmitting(true);
    try {
      const newReport = await create_validation_report(createForm);
      setReports(r => [newReport, ...r]);
      setShowCreateModal(false);
      setCreateForm({ deployment_id: '', report_type: 'unit_test', description: '' });
      setToast('Report created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedItem) return;
    setSubmitting(true);
    try {
      const updated = await update_validation_report(selectedItem.id, editForm);
      setReports(r => r.map(x => x.id === updated.id ? updated : x));
      setShowEditModal(false);
      setSelectedItem(null);
      setToast('Report updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this report?')) return;
    try {
      await delete_validation_report(id);
      setReports(r => r.filter(x => x.id !== id));
      setToast('Report deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: ValidationReportResponse) => {
    setSelectedItem(item);
    setEditForm({
      status: item.status,
      total_tests: item.total_tests ?? undefined,
      passed_tests: item.passed_tests ?? undefined,
      failed_tests: item.failed_tests ?? undefined,
      skipped_tests: item.skipped_tests ?? undefined,
      coverage_percentage: item.coverage_percentage ?? undefined,
      duration_seconds: item.duration_seconds ?? undefined,
      summary: item.summary ?? '',
      error_details: item.error_details ?? ''
    });
    setShowEditModal(true);
  };
  const openDetail = (item: ValidationReportResponse) => {
    setSelectedItem(item);
    setShowDetailModal(true);
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString();
  const columns: Column<ValidationReportResponse>[] = [
    { key: 'report_number', header: 'Number' },
    { key: 'deployment_name', header: 'Deployment' },
    { key: 'report_type', header: 'Type', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'passed_tests', header: 'Passed', render: (v) => v !== null ? String(v) : '-' },
    { key: 'failed_tests', header: 'Failed', render: (v) => v !== null ? String(v) : '-' },
    { key: 'coverage_percentage', header: 'Coverage', render: (v) => v !== null ? `${v}%` : '-' },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) }
  ];
  if (loading && reports.length === 0) return <div className="loading">Loading validation reports...</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Validation Reports</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Report</button>
      </div>
      {error && <div className="empty-state">Error: {error}</div>}
      <div className="filters-bar">
        <select
          className="filter-select"
          value={filters.deployment_id || ''}
          onChange={e => setFilters(f => ({ ...f, deployment_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Deployments</option>
          {deployments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.report_type || ''}
          onChange={e => setFilters(f => ({ ...f, report_type: e.target.value as ValidationReportListParams['report_type'], page: 1 }))}
        >
          <option value="">All Types</option>
          {REPORT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as ValidationReportListParams['status'], page: 1 }))}
        >
          <option value="">All Statuses</option>
          {VALIDATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<ValidationReportResponse>
          data={reports}
          columns={columns}
          actions={(row) => (
            <>
              <button className="icon-btn" onClick={() => openDetail(row)}>👁</button>
              <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
              <button className="icon-btn icon-btn-danger" onClick={() => handleDelete(row.id)}>🗑</button>
            </>
          )}
        />
      </div>
      {totalPages > 1 && (
        <div className="pagination">
          <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
          <span className="page-info">Page {page} of {totalPages} ({total} total)</span>
          <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">New Validation Report</span>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Deployment</label>
                <select className="form-select" value={createForm.deployment_id} onChange={e => setCreateForm(f => ({ ...f, deployment_id: e.target.value }))}>
                  <option value="">Select deployment</option>
                  {deployments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Report Type</label>
                <select className="form-select" value={createForm.report_type} onChange={e => setCreateForm(f => ({ ...f, report_type: e.target.value as ValidationReportCreateRequest['report_type'] }))}>
                  {REPORT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedItem && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Validation Report</span>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ValidationReportUpdateRequest['status'] }))}>
                  {VALIDATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Total Tests</label>
                <input className="form-input" type="number" min={0} value={editForm.total_tests ?? ''} onChange={e => setEditForm(f => ({ ...f, total_tests: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Passed Tests</label>
                <input className="form-input" type="number" min={0} value={editForm.passed_tests ?? ''} onChange={e => setEditForm(f => ({ ...f, passed_tests: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Failed Tests</label>
                <input className="form-input" type="number" min={0} value={editForm.failed_tests ?? ''} onChange={e => setEditForm(f => ({ ...f, failed_tests: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Skipped Tests</label>
                <input className="form-input" type="number" min={0} value={editForm.skipped_tests ?? ''} onChange={e => setEditForm(f => ({ ...f, skipped_tests: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Coverage %</label>
                <input className="form-input" type="number" min={0} max={100} step={0.1} value={editForm.coverage_percentage ?? ''} onChange={e => setEditForm(f => ({ ...f, coverage_percentage: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (seconds)</label>
                <input className="form-input" type="number" min={0} value={editForm.duration_seconds ?? ''} onChange={e => setEditForm(f => ({ ...f, duration_seconds: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Summary</label>
                <textarea className="form-textarea" value={editForm.summary || ''} onChange={e => setEditForm(f => ({ ...f, summary: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Error Details</label>
                <textarea className="form-textarea" value={editForm.error_details || ''} onChange={e => setEditForm(f => ({ ...f, error_details: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showDetailModal && selectedItem && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Report Details</span>
              <button className="modal-close" onClick={() => setShowDetailModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item"><div className="detail-label">Number</div><div className="detail-value">{selectedItem.report_number}</div></div>
                <div className="detail-item"><div className="detail-label">Deployment</div><div className="detail-value">{selectedItem.deployment_name}</div></div>
                <div className="detail-item"><div className="detail-label">Type</div><div className="detail-value"><span className={`pill pill-${selectedItem.report_type}`}>{selectedItem.report_type}</span></div></div>
                <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${selectedItem.status}`}>{selectedItem.status}</span></div></div>
                <div className="detail-item"><div className="detail-label">Total Tests</div><div className="detail-value">{selectedItem.total_tests ?? '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Passed</div><div className="detail-value">{selectedItem.passed_tests ?? '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Failed</div><div className="detail-value">{selectedItem.failed_tests ?? '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Skipped</div><div className="detail-value">{selectedItem.skipped_tests ?? '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Coverage</div><div className="detail-value">{selectedItem.coverage_percentage !== null ? `${selectedItem.coverage_percentage}%` : '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Duration</div><div className="detail-value">{selectedItem.duration_seconds !== null ? `${selectedItem.duration_seconds}s` : '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(selectedItem.created_at).toLocaleString()}</div></div>
                <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(selectedItem.updated_at).toLocaleString()}</div></div>
              </div>
              {selectedItem.description && (
                <div style={{ marginTop: 16 }}>
                  <div className="detail-label">Description</div>
                  <div className="detail-value">{selectedItem.description}</div>
                </div>
              )}
              {selectedItem.summary && (
                <div style={{ marginTop: 16 }}>
                  <div className="detail-label">Summary</div>
                  <div className="detail-value">{selectedItem.summary}</div>
                </div>
              )}
              {selectedItem.error_details && (
                <div style={{ marginTop: 16 }}>
                  <div className="detail-label">Error Details</div>
                  <div className="detail-value" style={{ fontFamily: 'monospace', whiteSpace: 'pre-wrap', background: '#fee2e2', padding: 12, borderRadius: 4 }}>{selectedItem.error_details}</div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}