import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_defects, list_modules, create_defect, update_defect, delete_defect } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, ModuleResponse, DefectSeverity, DefectStatus } from '../types';
import { DEFECT_SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

export default function DefectsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [defects, setDefects] = useState<DefectResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DefectListParams>({
    search: '',
    severity: (searchParams.get('severity') as DefectSeverity) || undefined,
    status: (searchParams.get('status') as DefectStatus) || undefined,
    module_id: '',
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', severity: 'p2', module_id: '' });
  const [editForm, setEditForm] = useState<DefectUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [severityDropdown, setSeverityDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: DefectListParams, p: number) => {
    setLoading(true);
    try {
      const data = await list_defects({ ...params, page: p, page_size: 20 });
      setDefects(data.items);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadModules = async () => {
    try {
      const data = await list_modules({ page_size: 100 });
      setModules(data.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadModules();
  }, []);

  useEffect(() => {
    loadData(filters, page);
  }, [filters, page]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value }));
      setPage(1);
    }, 300));
  };

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_defect(form);
      setShowModal(false);
      setForm({ title: '', severity: 'p2', module_id: '' });
      setToast('Defect created successfully');
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (!editItem) return;
    setSubmitting(true);
    try {
      await update_defect(editItem.id, editForm);
      setEditItem(null);
      setToast('Defect updated successfully');
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this defect?')) return;
    try {
      await delete_defect(id);
      setToast('Defect deleted');
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleSeverityChange = async (defect: DefectResponse, newSeverity: DefectSeverity) => {
    try {
      await update_defect(defect.id, { severity: newSeverity });
      setSeverityDropdown(null);
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (defect: DefectResponse) => {
    setEditItem(defect);
    setEditForm({
      title: defect.title,
      description: defect.description || '',
      severity: defect.severity,
      status: defect.status,
      module_id: defect.module_id,
      resolution_notes: defect.resolution_notes || '',
    });
  };

  const getSeverityPillClass = (severity: DefectSeverity) => {
    switch (severity) {
      case 'p0': return 'pill-red';
      case 'p1': return 'pill-orange';
      case 'p2': return 'pill-yellow';
      case 'p3': return 'pill-gray';
      default: return 'pill-gray';
    }
  };

  const getStatusPillClass = (status: DefectStatus) => {
    switch (status) {
      case 'open': return 'pill-red';
      case 'in_progress': return 'pill-blue';
      case 'resolved': return 'pill-green';
      case 'closed': return 'pill-gray';
      default: return 'pill-gray';
    }
  };

  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v, row) => (
      <div className="inline-dropdown">
        <span className={`pill ${getSeverityPillClass(v as DefectSeverity)}`} onClick={e => { e.stopPropagation(); setSeverityDropdown(severityDropdown === row.id ? null : row.id); }} style={{ cursor: 'pointer' }}>
          {(v as string).toUpperCase()}
        </span>
        {severityDropdown === row.id && (
          <div className="inline-dropdown-menu">
            {DEFECT_SEVERITY_OPTIONS.map(s => (
              <div key={s} className="inline-dropdown-item" onClick={e => { e.stopPropagation(); handleSeverityChange(row, s); }}>{s.toUpperCase()}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPillClass(v as DefectStatus)}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'module_name', header: 'Module' },
    { key: 'reported_by', header: 'Reporter', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Defect</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" type="text" placeholder="Search defects..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.severity || ''} onChange={e => { setFilters(f => ({ ...f, severity: e.target.value as DefectSeverity || undefined })); setPage(1); }}>
          <option value="">All Severities</option>
          {DEFECT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as DefectStatus || undefined })); setPage(1); }}>
          <option value="">All Statuses</option>
          {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.module_id || ''} onChange={e => { setFilters(f => ({ ...f, module_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Modules</option>
          {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable<DefectResponse>
            data={defects}
            columns={columns}
            onRowClick={(row) => navigate(`/defects/${row.id}`)}
            actions={(row) => (
              <>
                <button className="btn btn-icon btn-sm" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Defect</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-select" value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value as DefectSeverity }))}>
                  {DEFECT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Module</label>
                <select className="form-select" value={form.module_id} onChange={e => setForm(f => ({ ...f, module_id: e.target.value }))}>
                  <option value="">Select module...</option>
                  {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reported By</label>
                <input className="form-input" value={form.reported_by || ''} onChange={e => setForm(f => ({ ...f, reported_by: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.title || !form.module_id}>
                {submitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Defect</h2>
              <button className="btn btn-icon" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={editForm.title || ''} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-select" value={editForm.severity || 'p2'} onChange={e => setEditForm(f => ({ ...f, severity: e.target.value as DefectSeverity }))}>
                  {DEFECT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || 'open'} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as DefectStatus }))}>
                  {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Module</label>
                <select className="form-select" value={editForm.module_id || ''} onChange={e => setEditForm(f => ({ ...f, module_id: e.target.value }))}>
                  <option value="">Select module...</option>
                  {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={e => setEditForm(f => ({ ...f, resolution_notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}