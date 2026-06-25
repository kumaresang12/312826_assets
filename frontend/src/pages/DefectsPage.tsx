import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, list_features } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, FeatureResponse, DefectSeverity, DefectStatus } from '../types';
import { DEFECT_SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function DefectsPage() {
  const [searchParams] = useSearchParams();
  const [defects, setDefects] = useState<DefectResponse[]>([]);
  const [features, setFeatures] = useState<FeatureResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') as DefectStatus | null;
  const initialSeverity = searchParams.get('severity') as DefectSeverity | null;
  const [filters, setFilters] = useState<DefectListParams>({
    page: 1,
    page_size: 20,
    status: initialStatus || undefined,
    severity: initialSeverity || undefined,
  });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDefect, setEditingDefect] = useState<DefectResponse | null>(null);
  const [form, setForm] = useState<DefectCreate>({
    title: '',
    description: '',
    feature_id: '',
    severity: 'minor',
    reported_by: '',
    assigned_to: '',
  });
  const [saving, setSaving] = useState(false);
  const loadDefects = async (params: DefectListParams) => {
    try {
      setLoading(true);
      const data = await list_defects(params);
      setDefects(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadFeatures = async () => {
    try {
      const data = await list_features({ page_size: 100 });
      setFeatures(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadFeatures();
  }, []);
  useEffect(() => {
    loadDefects(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters({ ...filters, search: value, page: 1 });
    }, 300));
  };
  const openCreateModal = () => {
    setEditingDefect(null);
    setForm({
      title: '',
      description: '',
      feature_id: features.length > 0 ? features[0].id : '',
      severity: 'minor',
      reported_by: '',
      assigned_to: '',
    });
    setModalOpen(true);
  };
  const openEditModal = (defect: DefectResponse) => {
    setEditingDefect(defect);
    setForm({
      title: defect.title,
      description: defect.description || '',
      feature_id: defect.feature_id,
      severity: defect.severity,
      reported_by: defect.reported_by || '',
      assigned_to: defect.assigned_to || '',
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingDefect) {
        const updateData: DefectUpdate = {
          title: form.title,
          description: form.description,
          feature_id: form.feature_id,
          severity: form.severity,
          assigned_to: form.assigned_to,
        };
        const updated = await update_defect(editingDefect.id, updateData);
        setDefects(defects.map((d) => (d.id === updated.id ? updated : d)));
        setToast('Defect updated successfully');
      } else {
        await create_defect(form);
        loadDefects(filters);
        setToast('Defect created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (defect: DefectResponse) => {
    if (!window.confirm(`Delete defect "${defect.title}"?`)) return;
    try {
      await delete_defect(defect.id);
      loadDefects(filters);
      setToast('Defect deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_code', header: 'Code' },
    { key: 'title', header: 'Title' },
    { key: 'feature_name', header: 'Feature' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${String(v).replace('_', '-')}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'assigned_to', header: 'Assigned To', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="btn-icon delete" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Defect</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search defects..." value={searchInput} onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.feature_id || ''} onChange={(e) => setFilters({ ...filters, feature_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Features</option>
          {features.map((f) => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
        <select className="filter-select" value={filters.severity || ''} onChange={(e) => setFilters({ ...filters, severity: (e.target.value || undefined) as DefectSeverity | undefined, page: 1 })}>
          <option value="">All Severities</option>
          {DEFECT_SEVERITY_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: (e.target.value || undefined) as DefectStatus | undefined, page: 1 })}>
          <option value="">All Statuses</option>
          {DEFECT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>
      {error && <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>}
      {loading && defects.length === 0 && <div className="loading"><div className="spinner"></div></div>}
      {!loading && !error && defects.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">🐛</div>
          <div className="empty-state-text">No defects found</div>
          <button className="btn btn-primary" onClick={openCreateModal}>Create First Defect</button>
        </div>
      )}
      {defects.length > 0 && (
        <>
          <div className="card">
            <DataTable<DefectResponse> data={defects} columns={columns} keyField="id" />
          </div>
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingDefect ? 'Edit Defect' : 'Create Defect'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input type="text" className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={200} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={4000} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Feature</label>
                  <select className="form-select" value={form.feature_id} onChange={(e) => setForm({ ...form, feature_id: e.target.value })} required>
                    <option value="">Select Feature</option>
                    {features.map((f) => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Severity</label>
                  <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as DefectSeverity })} required>
                    {DEFECT_SEVERITY_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Reported By</label>
                  <input type="text" className="form-input" value={form.reported_by || ''} onChange={(e) => setForm({ ...form, reported_by: e.target.value })} maxLength={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <input type="text" className="form-input" value={form.assigned_to || ''} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} maxLength={100} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : (editingDefect ? 'Update' : 'Create')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}