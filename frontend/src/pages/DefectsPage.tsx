import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_defects, create_defect, update_defect, delete_defect, list_waves, list_components } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, Severity, DefectStatus, WaveResponse, ComponentResponse } from '../types';
import { SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
export default function DefectsPage() {
  const [searchParams] = useSearchParams();
  const [defects, setDefects] = useState<DefectResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DefectListParams>({ status: searchParams.get('status') as DefectStatus || undefined, severity: searchParams.get('severity') as Severity || undefined });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editDefect, setEditDefect] = useState<DefectResponse | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadDefects = async (params: DefectListParams) => {
    setLoading(true);
    try {
      const data = await list_defects({ ...params, page, page_size: 20 });
      setDefects(data.items);
      setTotalPages(data.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const loadData = async () => {
      try {
        const [wavesData, componentsData] = await Promise.all([list_waves(), list_components({ page_size: 100 })]);
        setWaves(wavesData);
        setComponents(componentsData.items);
      } catch (e) { /* ignore */ }
    };
    loadData();
  }, []);
  useEffect(() => {
    loadDefects(filters);
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setPage(1);
      setFilters({ ...filters, search: value || undefined });
    }, 300));
  };
  const handleDelete = async (defect: DefectResponse) => {
    if (!window.confirm(`Delete defect "${defect.title}"?`)) return;
    try {
      await delete_defect(defect.id);
      setDefects(defects.filter(d => d.id !== defect.id));
      setToast('Defect deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getSeverityPill = (severity: Severity) => {
    const colors: Record<string, string> = { p1: 'pill-red', p2: 'pill-orange', p3: 'pill-yellow', p4: 'pill-gray' };
    return <span className={`pill ${colors[severity]}`}>{severity.toUpperCase()}</span>;
  };
  const getStatusPill = (status: DefectStatus) => {
    const colors: Record<string, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'component_name', header: 'Component' },
    { key: 'wave_name', header: 'Wave' },
    { key: 'severity', header: 'Severity', render: (v) => getSeverityPill(v as Severity) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as DefectStatus) },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Defect</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="filter-select" value={filters.wave_id || ''} onChange={e => { setPage(1); setFilters({ ...filters, wave_id: e.target.value || undefined }); }}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Severity</label>
          <select className="filter-select" value={filters.severity || ''} onChange={e => { setPage(1); setFilters({ ...filters, severity: e.target.value as Severity || undefined }); }}>
            <option value="">All Severities</option>
            {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => { setPage(1); setFilters({ ...filters, status: e.target.value as DefectStatus || undefined }); }}>
            <option value="">All Statuses</option>
            {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search defects..." onChange={e => handleSearch(e.target.value)} />
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading defects...</div>
        ) : error ? (
          <div className="empty-state"><p>Error: {error}</p></div>
        ) : (
          <>
            <DataTable<DefectResponse>
              data={defects}
              columns={columns}
              keyField="id"
              onEdit={setEditDefect}
              onDelete={handleDelete}
            />
            {totalPages > 1 && (
              <div style={{ padding: 16, display: 'flex', justifyContent: 'center', gap: 8 }}>
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
                <span style={{ padding: '6px 12px' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showCreateModal && <CreateDefectModal components={components} onClose={() => setShowCreateModal(false)} onCreated={(d) => { setDefects([d, ...defects]); setToast('Defect created'); setShowCreateModal(false); }} />}
      {editDefect && <EditDefectModal defect={editDefect} onClose={() => setEditDefect(null)} onUpdated={(d) => { setDefects(defects.map(x => x.id === d.id ? d : x)); setToast('Defect updated'); setEditDefect(null); }} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
function CreateDefectModal({ components, onClose, onCreated }: { components: ComponentResponse[]; onClose: () => void; onCreated: (d: DefectResponse) => void }) {
  const [form, setForm] = useState<DefectCreate>({ title: '', component_id: components[0]?.id || '', severity: 'p3' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await create_defect(form);
      onCreated(created);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Create Defect</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <p style={{ color: 'var(--red)', marginBottom: 12 }}>{error}</p>}
            <div className="form-group">
              <label className="form-label">Title <span>*</span></label>
              <input className="form-input" required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Component <span>*</span></label>
              <select className="form-select" required value={form.component_id} onChange={e => setForm({ ...form, component_id: e.target.value })}>
                {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Severity <span>*</span></label>
                <select className="form-select" required value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value as Severity })}>
                  {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reporter</label>
                <input className="form-input" value={form.reporter || ''} onChange={e => setForm({ ...form, reporter: e.target.value })} />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creating...' : 'Create'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
function EditDefectModal({ defect, onClose, onUpdated }: { defect: DefectResponse; onClose: () => void; onUpdated: (d: DefectResponse) => void }) {
  const [form, setForm] = useState<DefectUpdate>({ title: defect.title, description: defect.description || '', severity: defect.severity, status: defect.status, assignee: defect.assignee || '', resolution_notes: defect.resolution_notes || '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await update_defect(defect.id, form);
      onUpdated(updated);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Edit Defect</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <p style={{ color: 'var(--red)', marginBottom: 12 }}>{error}</p>}
            <div className="form-group">
              <label className="form-label">Title</label>
              <input className="form-input" value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Severity</label>
                <select className="form-select" value={form.severity || ''} onChange={e => setForm({ ...form, severity: e.target.value as Severity })}>
                  {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as DefectStatus })}>
                  {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Assignee</label>
              <input className="form-input" value={form.assignee || ''} onChange={e => setForm({ ...form, assignee: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Resolution Notes</label>
              <textarea className="form-textarea" value={form.resolution_notes || ''} onChange={e => setForm({ ...form, resolution_notes: e.target.value })} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}