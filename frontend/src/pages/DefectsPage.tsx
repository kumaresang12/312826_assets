import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, list_components } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, DefectSeverity, DefectStatus, ComponentResponse } from '../types';
import { DEFECT_SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const severityPillClass = (s: DefectSeverity) => {
  switch (s) {
    case 'low': return 'pill pill-green';
    case 'medium': return 'pill pill-yellow';
    case 'high': return 'pill pill-orange';
    case 'critical': return 'pill pill-red';
  }
};
const statusPillClass = (s: DefectStatus) => {
  switch (s) {
    case 'open': return 'pill pill-red';
    case 'in_progress': return 'pill pill-blue';
    case 'resolved': return 'pill pill-green';
    case 'closed': return 'pill pill-gray';
    case 'wont_fix': return 'pill pill-orange';
  }
};
export default function DefectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [defects, setDefects] = useState<DefectResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<DefectListParams>({
    search: searchParams.get('search') || '',
    severity: (searchParams.get('severity') as DefectSeverity) || undefined,
    status: (searchParams.get('status') as DefectStatus) || undefined,
    page: 1,
    page_size: 20
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [formData, setFormData] = useState<DefectCreate>({ title: '', component_id: '', severity: 'medium' });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadComponents = async () => {
      try {
        const res = await list_components({ page_size: 100 });
        setComponents(res.items);
      } catch (e) { console.error(e); }
    };
    loadComponents();
  }, []);
  const loadData = async (params: DefectListParams) => {
    setLoading(true);
    try {
      const res = await list_defects(params);
      setDefects(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
      setSearchParams(p => { if (value) p.set('search', value); else p.delete('search'); return p; });
    }, 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: keyof DefectListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
    setSearchParams(p => { if (value) p.set(key, value); else p.delete(key); return p; });
  };
  const openCreateModal = () => {
    setEditItem(null);
    setFormData({ title: '', component_id: components[0]?.id || '', severity: 'medium', status: 'open', reported_by: '' });
    setModalOpen(true);
  };
  const openEditModal = (item: DefectResponse) => {
    setEditItem(item);
    setFormData({
      title: item.title,
      description: item.description || '',
      component_id: item.component_id,
      severity: item.severity,
      status: item.status,
      reported_by: item.reported_by || ''
    });
    setModalOpen(true);
  };
  const closeModal = () => { setModalOpen(false); setEditItem(null); };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: DefectUpdate = { ...formData, resolution_notes: (formData as DefectUpdate).resolution_notes };
        const updated = await update_defect(editItem.id, updateData);
        setDefects(ds => ds.map(d => d.id === updated.id ? updated : d));
        showToast('Defect updated', 'success');
      } else {
        const created = await create_defect(formData);
        setDefects(ds => [created, ...ds]);
        showToast('Defect created', 'success');
      }
      closeModal();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this defect?')) return;
    try {
      await delete_defect(id);
      setDefects(ds => ds.filter(d => d.id !== id));
      showToast('Defect deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString();
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID', render: (_, row) => <span className="table-link" onClick={() => openEditModal(row)}>{row.defect_number}</span> },
    { key: 'title', header: 'Title' },
    { key: 'component_name', header: 'Component' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={severityPillClass(v as DefectSeverity)}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={statusPillClass(v as DefectStatus)}>{String(v).replace('_', ' ')}</span> },
    { key: 'reported_by', header: 'Reporter', render: (v) => v || '—' },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-icon btn-sm" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Report Defect</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search defects..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.severity || ''} onChange={e => handleFilterChange('severity', e.target.value)}>
          <option value="">All Severities</option>
          {DEFECT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={defects} columns={columns} keyField="id" loading={loading} emptyMessage="No defects found." />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {defects.length} of {total} items</div>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Defect' : 'Report Defect'}</h2>
              <button className="modal-close" onClick={closeModal}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input type="text" className="form-input" value={formData.title} onChange={e => setFormData(f => ({ ...f, title: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={formData.description || ''} onChange={e => setFormData(f => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Component</label>
                  <select className="form-select" value={formData.component_id} onChange={e => setFormData(f => ({ ...f, component_id: e.target.value }))} required>
                    <option value="">Select Component</option>
                    {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Severity</label>
                  <select className="form-select" value={formData.severity} onChange={e => setFormData(f => ({ ...f, severity: e.target.value as DefectSeverity }))} required>
                    {DEFECT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                {editItem && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={formData.status || 'open'} onChange={e => setFormData(f => ({ ...f, status: e.target.value as DefectStatus }))}>
                      {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Reported By</label>
                  <input type="text" className="form-input" value={formData.reported_by || ''} onChange={e => setFormData(f => ({ ...f, reported_by: e.target.value }))} />
                </div>
                {editItem && (
                  <div className="form-group">
                    <label className="form-label">Resolution Notes</label>
                    <textarea className="form-textarea" value={(formData as DefectUpdate).resolution_notes || ''} onChange={e => setFormData(f => ({ ...f, resolution_notes: e.target.value }))} />
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}