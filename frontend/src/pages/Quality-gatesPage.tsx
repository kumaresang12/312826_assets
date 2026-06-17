import { useState, useEffect } from 'react';
import { list_quality_gates, create_quality_gate, delete_quality_gate, list_components } from '../api-client';
import type { QualityGateResponse, QualityGateCreateRequest, QualityGateListParams, GateType, ComponentResponse } from '../types';
import { GATE_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
export default function QualityGatesPage() {
  const [gates, setGates] = useState<QualityGateResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<QualityGateListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<QualityGateCreateRequest>({ component_id: '', gate_type: 'performance', passed: true });
  const [saving, setSaving] = useState(false);
  const loadData = async (params: QualityGateListParams) => {
    setLoading(true);
    try {
      const res = await list_quality_gates(params);
      setGates(res.items);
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
  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadComponents();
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
  const openCreate = () => {
    setForm({ component_id: components[0]?.id || '', gate_type: 'performance', passed: true });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      await create_quality_gate(form);
      setToast('Quality gate recorded');
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this quality gate?')) return;
    try {
      await delete_quality_gate(id);
      setToast('Quality gate deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<QualityGateResponse>[] = [
    { key: 'component_name', header: 'Component' },
    { key: 'gate_type', header: 'Type', render: (val) => String(val).replace('_', ' ') },
    { key: 'passed', header: 'Result', render: (val) => val ? <span className="badge-passed">PASSED</span> : <span className="badge-failed">FAILED</span> },
    { key: 'actual_value', header: 'Actual', render: (val) => val !== null ? String(val) : '-' },
    { key: 'threshold', header: 'Threshold', render: (val) => val !== null ? String(val) : '-' },
    { key: 'checked_by', header: 'Checked By', render: (val) => String(val || '-') },
    { key: 'checked_at', header: 'Checked At', render: (val) => formatDate(String(val)) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Gates</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Gate Check</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select
            className="select"
            value={filters.component_id || ''}
            onChange={e => setFilters(f => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Gate Type</label>
          <select
            className="select"
            value={filters.gate_type || ''}
            onChange={e => setFilters(f => ({ ...f, gate_type: e.target.value as GateType || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {GATE_TYPE_OPTIONS.map(g => <option key={g} value={g}>{g.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Result</label>
          <select
            className="select"
            value={filters.passed === undefined ? '' : String(filters.passed)}
            onChange={e => setFilters(f => ({ ...f, passed: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}
          >
            <option value="">All</option>
            <option value="true">Passed</option>
            <option value="false">Failed</option>
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <>
            <DataTable
              data={gates}
              columns={columns}
              actions={(row) => (
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑</button>
              )}
            />
            {gates.length > 0 && (
              <div className="pagination">
                <span className="pagination-info">Showing {gates.length} of {total} quality gates</span>
                <div className="pagination-controls">
                  <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
                  <span style={{ padding: '0.5rem' }}>Page {page} of {totalPages}</span>
                  <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Gate Check</h2>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Component</label>
                <select className="form-select" value={form.component_id} onChange={e => setForm(f => ({ ...f, component_id: e.target.value }))}>
                  <option value="">Select component</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Gate Type</label>
                <select className="form-select" value={form.gate_type} onChange={e => setForm(f => ({ ...f, gate_type: e.target.value as GateType }))}>
                  {GATE_TYPE_OPTIONS.map(g => <option key={g} value={g}>{g.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <div className="checkbox-group">
                  <input type="checkbox" id="passed" checked={form.passed} onChange={e => setForm(f => ({ ...f, passed: e.target.checked }))} />
                  <label htmlFor="passed" className="form-label">Passed</label>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Threshold</label>
                <input type="number" step="any" className="form-input" value={form.threshold ?? ''} onChange={e => setForm(f => ({ ...f, threshold: e.target.value ? Number(e.target.value) : null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Value</label>
                <input type="number" step="any" className="form-input" value={form.actual_value ?? ''} onChange={e => setForm(f => ({ ...f, actual_value: e.target.value ? Number(e.target.value) : null }))} />
              </div>
              {!form.passed && (
                <div className="form-group">
                  <label className="form-label">Failure Reason</label>
                  <textarea className="form-textarea" value={form.failure_reason || ''} onChange={e => setForm(f => ({ ...f, failure_reason: e.target.value || null }))} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Checked By</label>
                <input className="form-input" value={form.checked_by || ''} onChange={e => setForm(f => ({ ...f, checked_by: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.component_id}>
                {saving ? 'Saving...' : 'Record'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}