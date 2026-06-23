import { useState, useEffect } from 'react';
import { list_validations, list_services, create_validation, update_validation, delete_validation } from '../api-client';
import type { ValidationResponse, ValidationCreate, ValidationUpdate, ValidationListParams, ValidationResult, ServiceResponse } from '../types';
import { VALIDATION_RESULT_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ValidationsPage() {
  const [validations, setValidations] = useState<ValidationResponse[]>([]);
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ValidationListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingValidation, setEditingValidation] = useState<ValidationResponse | null>(null);
  const [form, setForm] = useState<ValidationCreate>({ service_id: '', run_date: new Date().toISOString().slice(0, 16) });
  const [editForm, setEditForm] = useState<ValidationUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: ValidationListParams) => {
    setLoading(true);
    try {
      const [vData, sData] = await Promise.all([list_validations(params), list_services({ page_size: 100 })]);
      setValidations(vData.items);
      setTotal(vData.total);
      setServices(sData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_validation(form);
      setShowModal(false);
      setForm({ service_id: '', run_date: new Date().toISOString().slice(0, 16) });
      setToast('Validation created successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editingValidation) return;
    setSaving(true);
    try {
      await update_validation(editingValidation.id, editForm);
      setEditingValidation(null);
      setToast('Validation updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (validation: ValidationResponse) => {
    if (!window.confirm('Delete this validation run?')) return;
    try {
      await delete_validation(validation.id);
      setToast('Validation deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (validation: ValidationResponse) => {
    setEditingValidation(validation);
    setEditForm({
      result: validation.result,
      pylint_score: validation.pylint_score,
      test_coverage_unit: validation.test_coverage_unit,
      test_coverage_integration: validation.test_coverage_integration,
      contract_tests_passed: validation.contract_tests_passed,
      latency_p95_ms: validation.latency_p95_ms,
      throughput_rps: validation.throughput_rps,
      memory_usage_mb: validation.memory_usage_mb,
      security_vulnerabilities_critical: validation.security_vulnerabilities_critical,
      security_vulnerabilities_high: validation.security_vulnerabilities_high,
      notes: validation.notes,
    });
  };
  const getResultPillClass = (result: ValidationResult) => {
    const map: Record<ValidationResult, string> = {
      passed: 'pill-green',
      failed: 'pill-red',
      in_progress: 'pill-yellow',
    };
    return map[result] || 'pill-gray';
  };
  const formatDate = (val?: string) => {
    if (!val) return '-';
    return new Date(val).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  const columns: Column<ValidationResponse>[] = [
    { key: 'service_name', header: 'Service', render: (val) => val || '-' },
    { key: 'run_date', header: 'Run Date', render: (val) => formatDate(val as string) },
    {
      key: 'result',
      header: 'Result',
      render: (val) => <span className={`pill ${getResultPillClass(val as ValidationResult)}`}>{String(val).replace('_', ' ')}</span>,
    },
    { key: 'pylint_score', header: 'Pylint', render: (val) => (val !== undefined && val !== null ? String(val) : '-') },
    { key: 'test_coverage_unit', header: 'Unit Cov %', render: (val) => (val !== undefined && val !== null ? `${val}%` : '-') },
    { key: 'contract_tests_passed', header: 'Contract', render: (val) => (val === true ? '✓' : val === false ? '✗' : '-') },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon btn-sm" onClick={() => openEdit(row)} title="Edit">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          </button>
          <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row)} title="Delete">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
        </div>
      ),
    },
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Validations ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Validation</button>
      </div>
      <div className="filters-bar">
        <select
          className="filter-select"
          value={filters.service_id || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, service_id: e.target.value || undefined }))}
        >
          <option value="">All Services</option>
          {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.result || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, result: e.target.value || undefined }))}
        >
          <option value="">All Results</option>
          {VALIDATION_RESULT_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading">Loading validations...</div>
      ) : (
        <DataTable data={validations} columns={columns} keyField="id" />
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Validation</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Service <span className="required">*</span></label>
                <select className="form-select" value={form.service_id} onChange={(e) => setForm({ ...form, service_id: e.target.value })}>
                  <option value="">Select service...</option>
                  {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Run Date <span className="required">*</span></label>
                <input type="datetime-local" className="form-input" value={form.run_date} onChange={(e) => setForm({ ...form, run_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Pylint Score (0-10)</label>
                <input type="number" step="0.1" min="0" max="10" className="form-input" value={form.pylint_score || ''} onChange={(e) => setForm({ ...form, pylint_score: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Unit Test Coverage %</label>
                <input type="number" min="0" max="100" className="form-input" value={form.test_coverage_unit || ''} onChange={(e) => setForm({ ...form, test_coverage_unit: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Integration Test Coverage %</label>
                <input type="number" min="0" max="100" className="form-input" value={form.test_coverage_integration || ''} onChange={(e) => setForm({ ...form, test_coverage_integration: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group form-checkbox">
                <input type="checkbox" checked={form.contract_tests_passed || false} onChange={(e) => setForm({ ...form, contract_tests_passed: e.target.checked })} />
                <label className="form-label" style={{ margin: 0 }}>Contract Tests Passed</label>
              </div>
              <div className="form-group">
                <label className="form-label">P95 Latency (ms)</label>
                <input type="number" className="form-input" value={form.latency_p95_ms || ''} onChange={(e) => setForm({ ...form, latency_p95_ms: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Throughput (RPS)</label>
                <input type="number" className="form-input" value={form.throughput_rps || ''} onChange={(e) => setForm({ ...form, throughput_rps: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Memory Usage (MB)</label>
                <input type="number" className="form-input" value={form.memory_usage_mb || ''} onChange={(e) => setForm({ ...form, memory_usage_mb: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Critical Vulnerabilities</label>
                <input type="number" min="0" className="form-input" value={form.security_vulnerabilities_critical || ''} onChange={(e) => setForm({ ...form, security_vulnerabilities_critical: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">High Vulnerabilities</label>
                <input type="number" min="0" className="form-input" value={form.security_vulnerabilities_high || ''} onChange={(e) => setForm({ ...form, security_vulnerabilities_high: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.service_id || !form.run_date}>
                {saving ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editingValidation && (
        <div className="modal-overlay" onClick={() => setEditingValidation(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Validation</h3>
              <button className="modal-close" onClick={() => setEditingValidation(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Result</label>
                <select className="form-select" value={editForm.result || ''} onChange={(e) => setEditForm({ ...editForm, result: e.target.value as ValidationResult })}>
                  {VALIDATION_RESULT_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Pylint Score (0-10)</label>
                <input type="number" step="0.1" min="0" max="10" className="form-input" value={editForm.pylint_score || ''} onChange={(e) => setEditForm({ ...editForm, pylint_score: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Unit Test Coverage %</label>
                <input type="number" min="0" max="100" className="form-input" value={editForm.test_coverage_unit || ''} onChange={(e) => setEditForm({ ...editForm, test_coverage_unit: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Integration Test Coverage %</label>
                <input type="number" min="0" max="100" className="form-input" value={editForm.test_coverage_integration || ''} onChange={(e) => setEditForm({ ...editForm, test_coverage_integration: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group form-checkbox">
                <input type="checkbox" checked={editForm.contract_tests_passed || false} onChange={(e) => setEditForm({ ...editForm, contract_tests_passed: e.target.checked })} />
                <label className="form-label" style={{ margin: 0 }}>Contract Tests Passed</label>
              </div>
              <div className="form-group">
                <label className="form-label">P95 Latency (ms)</label>
                <input type="number" className="form-input" value={editForm.latency_p95_ms || ''} onChange={(e) => setEditForm({ ...editForm, latency_p95_ms: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Throughput (RPS)</label>
                <input type="number" className="form-input" value={editForm.throughput_rps || ''} onChange={(e) => setEditForm({ ...editForm, throughput_rps: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Memory Usage (MB)</label>
                <input type="number" className="form-input" value={editForm.memory_usage_mb || ''} onChange={(e) => setEditForm({ ...editForm, memory_usage_mb: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Critical Vulnerabilities</label>
                <input type="number" min="0" className="form-input" value={editForm.security_vulnerabilities_critical || ''} onChange={(e) => setEditForm({ ...editForm, security_vulnerabilities_critical: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">High Vulnerabilities</label>
                <input type="number" min="0" className="form-input" value={editForm.security_vulnerabilities_high || ''} onChange={(e) => setEditForm({ ...editForm, security_vulnerabilities_high: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingValidation(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}