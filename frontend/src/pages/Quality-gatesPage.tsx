import { useState, useEffect } from 'react';
import { list_quality_gates, create_quality_gate, delete_quality_gate, list_components } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { GATE_TYPE_OPTIONS } from '../types';
import type { QualityGateResponse, QualityGateCreate, QualityGateListParams, GateType, ComponentResponse } from '../types';
export default function QualityGatesPage() {
  const [items, setItems] = useState<QualityGateResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [viewItem, setViewItem] = useState<QualityGateResponse | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [filters, setFilters] = useState<QualityGateListParams>({
    component_id: undefined,
    gate_type: undefined,
    passed: undefined,
  });
  const [form, setForm] = useState<QualityGateCreate>({
    component_id: '',
    gate_type: 'pre_migration',
    passed: false,
    unit_test_coverage: undefined,
    integration_test_coverage: undefined,
    lighthouse_score: undefined,
    bundle_size_kb: undefined,
    notes: '',
  });
  useEffect(() => {
    const loadComponents = async () => {
      try {
        const res = await list_components({ page_size: 100 });
        setComponents(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadComponents();
  }, []);
  const loadData = async (params: QualityGateListParams) => {
    setLoading(true);
    try {
      const res = await list_quality_gates({ ...params, page, page_size: pageSize });
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters, page]);
  const handleFilterChange = (key: keyof QualityGateListParams, value: string) => {
    if (key === 'passed') {
      setFilters((f) => ({ ...f, passed: value === '' ? undefined : value === 'true' }));
    } else {
      setFilters((f) => ({ ...f, [key]: value || undefined }));
    }
    setPage(1);
  };
  const handleCreate = async () => {
    try {
      await create_quality_gate(form);
      setShowModal(false);
      setForm({ component_id: '', gate_type: 'pre_migration', passed: false, unit_test_coverage: undefined, integration_test_coverage: undefined, lighthouse_score: undefined, bundle_size_kb: undefined, notes: '' });
      setToast('Quality gate recorded');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (item: QualityGateResponse) => {
    if (!window.confirm(`Delete this quality gate check?`)) return;
    try {
      await delete_quality_gate(item.id);
      setToast('Quality gate deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<QualityGateResponse>[] = [
    { key: 'component_name', header: 'Component' },
    { key: 'gate_type', header: 'Gate Type', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'passed', header: 'Passed', render: (v) => <span className={`pass-badge ${v ? 'passed' : 'failed'}`}>{v ? '✓ Passed' : '✕ Failed'}</span> },
    { key: 'unit_test_coverage', header: 'Unit Test', render: (v) => v !== null && v !== undefined ? `${v}%` : '-' },
    { key: 'lighthouse_score', header: 'Lighthouse', render: (v) => v ?? '-' },
    { key: 'bundle_size_kb', header: 'Bundle (KB)', render: (v) => v ?? '-' },
    { key: 'checked_at', header: 'Checked', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="card">
        <div className="card-header">
          <span className="card-title">Quality Gates</span>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Quality Gate</button>
        </div>
        <div className="card-body">
          <div className="filters-row">
            <select className="filter-select" value={filters.component_id || ''} onChange={(e) => handleFilterChange('component_id', e.target.value)}>
              <option value="">All Components</option>
              {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select className="filter-select" value={filters.gate_type || ''} onChange={(e) => handleFilterChange('gate_type', e.target.value)}>
              <option value="">All Gate Types</option>
              {GATE_TYPE_OPTIONS.map((g) => <option key={g} value={g}>{g.replace(/_/g, ' ')}</option>)}
            </select>
            <select className="filter-select" value={filters.passed === undefined ? '' : String(filters.passed)} onChange={(e) => handleFilterChange('passed', e.target.value)}>
              <option value="">All Results</option>
              <option value="true">Passed</option>
              <option value="false">Failed</option>
            </select>
          </div>
          {loading ? (
            <div className="loading">Loading...</div>
          ) : error ? (
            <div className="empty-state"><p>Error: {error}</p></div>
          ) : items.length === 0 ? (
            <div className="empty-state">
              <p>No quality gate checks found</p>
              <button className="btn btn-primary" onClick={() => setShowModal(true)}>Add Quality Gate</button>
            </div>
          ) : (
            <>
              <DataTable<QualityGateResponse>
                data={items}
                columns={columns}
                onView={(item) => setViewItem(item)}
                onDelete={handleDelete}
              />
              <div className="pagination">
                <span className="pagination-info">Showing {items.length} of {total}</span>
                <div className="pagination-buttons">
                  <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
                  <button className="btn btn-secondary btn-sm" disabled={items.length < pageSize} onClick={() => setPage(page + 1)}>Next</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Add Quality Gate</span>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Component</label>
                <select className="form-select" value={form.component_id} onChange={(e) => setForm({ ...form, component_id: e.target.value })}>
                  <option value="">Select component</option>
                  {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Gate Type</label>
                <select className="form-select" value={form.gate_type} onChange={(e) => setForm({ ...form, gate_type: e.target.value as GateType })}>
                  {GATE_TYPE_OPTIONS.map((g) => <option key={g} value={g}>{g.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.passed} onChange={(e) => setForm({ ...form, passed: e.target.checked })} />
                  <span>Passed</span>
                </label>
              </div>
              <div className="form-group">
                <label className="form-label">Unit Test Coverage (%)</label>
                <input type="number" min="0" max="100" className="form-input" value={form.unit_test_coverage ?? ''} onChange={(e) => setForm({ ...form, unit_test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Integration Test Coverage (%)</label>
                <input type="number" min="0" max="100" className="form-input" value={form.integration_test_coverage ?? ''} onChange={(e) => setForm({ ...form, integration_test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Lighthouse Score (0-100)</label>
                <input type="number" min="0" max="100" className="form-input" value={form.lighthouse_score ?? ''} onChange={(e) => setForm({ ...form, lighthouse_score: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Bundle Size (KB)</label>
                <input type="number" min="0" className="form-input" value={form.bundle_size_kb ?? ''} onChange={(e) => setForm({ ...form, bundle_size_kb: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!form.component_id}>Create</button>
            </div>
          </div>
        </div>
      )}
      {viewItem && (
        <div className="modal-overlay" onClick={() => setViewItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Quality Gate Details</span>
              <button className="btn btn-icon" onClick={() => setViewItem(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">Component</div>
                  <div className="detail-value">{viewItem.component_name}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Gate Type</div>
                  <div className="detail-value">{viewItem.gate_type.replace(/_/g, ' ')}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Result</div>
                  <div className="detail-value"><span className={`pass-badge ${viewItem.passed ? 'passed' : 'failed'}`}>{viewItem.passed ? '✓ Passed' : '✕ Failed'}</span></div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Unit Test Coverage</div>
                  <div className="detail-value">{viewItem.unit_test_coverage !== null ? `${viewItem.unit_test_coverage}%` : '-'}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Integration Test Coverage</div>
                  <div className="detail-value">{viewItem.integration_test_coverage !== null ? `${viewItem.integration_test_coverage}%` : '-'}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Lighthouse Score</div>
                  <div className="detail-value">{viewItem.lighthouse_score ?? '-'}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Bundle Size</div>
                  <div className="detail-value">{viewItem.bundle_size_kb ? `${viewItem.bundle_size_kb} KB` : '-'}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Checked At</div>
                  <div className="detail-value">{new Date(viewItem.checked_at).toLocaleString()}</div>
                </div>
              </div>
              {viewItem.notes && (
                <div style={{ marginTop: '1rem' }}>
                  <div className="detail-label">Notes</div>
                  <div className="detail-value">{viewItem.notes}</div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setViewItem(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}