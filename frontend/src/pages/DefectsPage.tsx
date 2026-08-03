import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, list_waves } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectSeverity, DefectStatus, WaveResponse, DefectListParams } from '../types';
import { DEFECT_SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';

export default function DefectsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [defects, setDefects] = useState<DefectResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DefectListParams>({
    wave_id: searchParams.get('wave_id') ?? '',
    severity: (searchParams.get('severity') as DefectSeverity) ?? undefined,
    status: (searchParams.get('status') as DefectStatus) ?? undefined,
    search: '',
    page: 1,
    page_size: 20,
  });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingDefect, setEditingDefect] = useState<DefectResponse | null>(null);
  const [createForm, setCreateForm] = useState<DefectCreate>({ title: '', severity: 'P2', wave_id: '' });
  const [editForm, setEditForm] = useState<DefectUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadWaves = async () => {
    try {
      const data = await list_waves();
      setWaves(data);
    } catch (e) {
      console.error(e);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const cleanFilters: DefectListParams = { page: filters.page, page_size: filters.page_size };
      if (filters.wave_id) cleanFilters.wave_id = filters.wave_id;
      if (filters.severity) cleanFilters.severity = filters.severity;
      if (filters.status) cleanFilters.status = filters.status;
      if (filters.search) cleanFilters.search = filters.search;
      const data = await list_defects(cleanFilters);
      setDefects(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWaves();
  }, []);

  useEffect(() => {
    loadData();
  }, [filters.wave_id, filters.severity, filters.status, filters.page]);

  useEffect(() => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const t = setTimeout(() => loadData(), 300);
    setSearchDebounce(t);
    return () => clearTimeout(t);
  }, [filters.search]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_defect(createForm);
      setShowCreateModal(false);
      setCreateForm({ title: '', severity: 'P2', wave_id: '' });
      setToast('Defect created successfully');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDefect) return;
    setSubmitting(true);
    try {
      await update_defect(editingDefect.id, editForm);
      setEditingDefect(null);
      setToast('Defect updated successfully');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (defect: DefectResponse) => {
    if (!window.confirm(`Delete defect "${defect.title}"?`)) return;
    try {
      await delete_defect(defect.id);
      setToast('Defect deleted');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (defect: DefectResponse, newStatus: DefectStatus) => {
    try {
      await update_defect(defect.id, { status: newStatus });
      setStatusDropdown(null);
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (defect: DefectResponse) => {
    setEditingDefect(defect);
    setEditForm({ title: defect.title, description: defect.description, severity: defect.severity, status: defect.status, affected_component: defect.affected_component, assigned_to: defect.assigned_to, resolution_notes: defect.resolution_notes });
  };

  const getSeverityPillClass = (severity: string) => {
    switch (severity) {
      case 'P0': return 'pill pill-red';
      case 'P1': return 'pill pill-orange';
      case 'P2': return 'pill pill-yellow';
      case 'P3': return 'pill pill-gray';
      default: return 'pill pill-gray';
    }
  };

  const getStatusPillClass = (status: string) => {
    switch (status) {
      case 'open': return 'pill pill-red';
      case 'in_progress': return 'pill pill-blue';
      case 'resolved': return 'pill pill-green';
      case 'closed': return 'pill pill-gray';
      default: return 'pill pill-gray';
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Defect</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input input-search" placeholder="Search defects..." value={filters.search ?? ''} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id ?? ''} onChange={(e) => setFilters({ ...filters, wave_id: e.target.value, page: 1 })}>
            <option value="">All Waves</option>
            {waves.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Severity</label>
          <select className="select" value={filters.severity ?? ''} onChange={(e) => setFilters({ ...filters, severity: e.target.value as DefectSeverity || undefined, page: 1 })}>
            <option value="">All</option>
            {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status ?? ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as DefectStatus || undefined, page: 1 })}>
            <option value="">All</option>
            {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : error ? (
          <div style={{ padding: '2rem', color: 'var(--color-danger)' }}>Error: {error}</div>
        ) : defects.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🐛</div>
            <p>No defects found. Click +Add Defect to create one.</p>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Title</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Wave</th>
                    <th>Component</th>
                    <th>Assigned To</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {defects.map((defect) => (
                    <tr key={defect.id}>
                      <td onClick={() => navigate(`/defects/${defect.id}`)} style={{ cursor: 'pointer' }}>{defect.defect_number}</td>
                      <td onClick={() => navigate(`/defects/${defect.id}`)} style={{ cursor: 'pointer' }}>{defect.title}</td>
                      <td><span className={getSeverityPillClass(defect.severity)}>{defect.severity}</span></td>
                      <td style={{ position: 'relative' }}>
                        <span className={`${getStatusPillClass(defect.status)} pill-clickable`} onClick={() => setStatusDropdown(statusDropdown === defect.id ? null : defect.id)}>
                          {defect.status.replace('_', ' ')}
                        </span>
                        {statusDropdown === defect.id && (
                          <div className="inline-dropdown">
                            {DEFECT_STATUS_OPTIONS.map((s) => (
                              <div key={s} className="inline-dropdown-item" onClick={() => handleStatusChange(defect, s)}>{s.replace('_', ' ')}</div>
                            ))}
                          </div>
                        )}
                      </td>
                      <td>{defect.wave_name}</td>
                      <td>{defect.affected_component || '-'}</td>
                      <td>{defect.assigned_to || '-'}</td>
                      <td>{new Date(defect.created_at).toLocaleDateString()}</td>
                      <td className="actions" onClick={(e) => e.stopPropagation()}>
                        <button className="btn btn-icon" onClick={() => openEditModal(defect)}>✏️</button>
                        <button className="btn btn-icon" onClick={() => handleDelete(defect)}>🗑️</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <button className="page-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) - 1 })}>Previous</button>
              <span className="page-info">Page {filters.page} of {totalPages} ({total} total)</span>
              <button className="page-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) + 1 })}>Next</button>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Defect</h2>
              <button className="btn btn-icon" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input className="form-input" required value={createForm.title} onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={createForm.description ?? ''} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Severity *</label>
                  <select className="form-select" required value={createForm.severity} onChange={(e) => setCreateForm({ ...createForm, severity: e.target.value as DefectSeverity })}>
                    {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Wave *</label>
                  <select className="form-select" required value={createForm.wave_id} onChange={(e) => setCreateForm({ ...createForm, wave_id: e.target.value })}>
                    <option value="">Select a wave</option>
                    {waves.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Affected Component</label>
                  <input className="form-input" value={createForm.affected_component ?? ''} onChange={(e) => setCreateForm({ ...createForm, affected_component: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <input className="form-input" value={createForm.assigned_to ?? ''} onChange={(e) => setCreateForm({ ...createForm, assigned_to: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {editingDefect && (
        <div className="modal-overlay" onClick={() => setEditingDefect(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Defect</h2>
              <button className="btn btn-icon" onClick={() => setEditingDefect(null)}>✕</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input className="form-input" required value={editForm.title ?? ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={editForm.description ?? ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Severity</label>
                  <select className="form-select" value={editForm.severity ?? ''} onChange={(e) => setEditForm({ ...editForm, severity: e.target.value as DefectSeverity })}>
                    {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status ?? ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as DefectStatus })}>
                    {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Affected Component</label>
                  <input className="form-input" value={editForm.affected_component ?? ''} onChange={(e) => setEditForm({ ...editForm, affected_component: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <input className="form-input" value={editForm.assigned_to ?? ''} onChange={(e) => setEditForm({ ...editForm, assigned_to: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Resolution Notes</label>
                  <textarea className="form-textarea" value={editForm.resolution_notes ?? ''} onChange={(e) => setEditForm({ ...editForm, resolution_notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingDefect(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}