import { useState, useEffect } from 'react';
import { list_quality_checks, list_modules, create_quality_check, delete_quality_check } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { CHECK_TYPE_OPTIONS } from '../types';
import type { QualityCheckResponse, QualityCheckCreate, QualityCheckListParams, ModuleResponse, CheckType } from '../types';
export default function QualityChecksPage() {
  const [checks, setChecks] = useState<QualityCheckResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<QualityCheckListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const loadModules = async () => {
      try {
        const res = await list_modules({ page_size: 100 });
        setModules(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadModules();
  }, []);
  const loadData = async (params: QualityCheckListParams) => {
    setLoading(true);
    try {
      const res = await list_quality_checks(params);
      setChecks(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleCreate = async (data: QualityCheckCreate) => {
    try {
      await create_quality_check(data);
      setShowModal(false);
      setToast('Quality check recorded');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this quality check?')) return;
    try {
      await delete_quality_check(id);
      setToast('Quality check deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<QualityCheckResponse>[] = [
    { key: 'module_name', header: 'Module' },
    { key: 'check_type', header: 'Type', render: (v) => (v as string).replace('_', ' ') },
    { key: 'passed', header: 'Result', render: (v) => <span className={`pill ${v ? 'pill-green' : 'pill-red'}`}>{v ? 'Passed' : 'Failed'}</span> },
    { key: 'metric_value', header: 'Value', render: (v) => v !== null ? String(v) : '-' },
    { key: 'threshold', header: 'Threshold', render: (v) => v !== null ? String(v) : '-' },
    { key: 'executed_at', header: 'Date', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Checks</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Record Check</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.module_id || ''} onChange={e => setFilters(f => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Modules</option>
          {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className="filter-select" value={filters.check_type || ''} onChange={e => setFilters(f => ({ ...f, check_type: e.target.value as CheckType || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {CHECK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.passed === undefined ? '' : String(filters.passed)} onChange={e => setFilters(f => ({ ...f, passed: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
          <option value="">All Results</option>
          <option value="true">Passed</option>
          <option value="false">Failed</option>
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable data={checks} columns={columns} keyField="id" actions={(row) => (
            <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
            </button>
          )} />
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} items)</span>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </>
      )}
      {showModal && <CreateQCModal modules={modules} onClose={() => setShowModal(false)} onSubmit={handleCreate} />}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
function CreateQCModal({ modules, onClose, onSubmit }: { modules: ModuleResponse[]; onClose: () => void; onSubmit: (data: QualityCheckCreate) => void }) {
  const [form, setForm] = useState<QualityCheckCreate>({ module_id: '', check_type: 'compilation', passed: true });
  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); onSubmit(form); };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h2 className="modal-title">Record Quality Check</h2><button className="icon-btn" onClick={onClose}>✕</button></div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label required">Module</label>
              <select className="form-select" required value={form.module_id} onChange={e => setForm(f => ({ ...f, module_id: e.target.value }))}>
                <option value="">Select module...</option>
                {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Check Type</label>
              <select className="form-select" value={form.check_type} onChange={e => setForm(f => ({ ...f, check_type: e.target.value as CheckType }))}>
                {CHECK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-checkbox"><input type="checkbox" checked={form.passed} onChange={e => setForm(f => ({ ...f, passed: e.target.checked }))} /> Passed</label>
            </div>
            <div className="form-group">
              <label className="form-label">Metric Value</label>
              <input type="number" className="form-input" step="0.01" value={form.metric_value ?? ''} onChange={e => setForm(f => ({ ...f, metric_value: e.target.value ? Number(e.target.value) : null }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Threshold</label>
              <input type="number" className="form-input" step="0.01" value={form.threshold ?? ''} onChange={e => setForm(f => ({ ...f, threshold: e.target.value ? Number(e.target.value) : null }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Details</label>
              <textarea className="form-textarea" value={form.details || ''} onChange={e => setForm(f => ({ ...f, details: e.target.value }))} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Record</button>
          </div>
        </form>
      </div>
    </div>
  );
}