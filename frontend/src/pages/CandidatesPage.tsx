import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_candidates, create_candidate, update_candidate, delete_candidate } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Candidate, CandidateCreate, CandidateUpdate, CandidateListParams } from '../types';
import { CANDIDATE_STATUS_OPTIONS, CANDIDATE_TYPE_OPTIONS, REGION_OPTIONS, STAGE_OPTIONS } from '../types';
export default function CandidatesPage() {
  const navigate = useNavigate();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CandidateListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Candidate | null>(null);
  const [form, setForm] = useState<CandidateCreate>({
    name: '', email: '', candidate_type: 'external', region: 'US',
    current_stage: 'application_review', position_title: '', ats_candidate_id: '',
    is_internal: false, is_silver_medalist: false, has_legal_hold: false
  });
  const loadData = async (params: CandidateListParams) => {
    setLoading(true);
    try {
      const data = await list_candidates({ ...params, page });
      setCandidates(data.items);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const handleCreate = async () => {
    try {
      await create_candidate(form);
      setShowModal(false);
      showToast('Candidate created');
      loadData(filters);
    } catch (e) { showToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updateData: CandidateUpdate = { ...form };
      await update_candidate(editItem.id, updateData);
      setEditItem(null);
      showToast('Candidate updated');
      loadData(filters);
    } catch (e) { showToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this candidate?')) return;
    try {
      await delete_candidate(id);
      showToast('Candidate deleted');
      loadData(filters);
    } catch (e) { showToast((e as Error).message); }
  };
  const openEdit = (item: Candidate) => {
    setEditItem(item);
    setForm({
      name: item.name, email: item.email, candidate_type: item.candidate_type,
      region: item.region, current_stage: item.current_stage, position_title: item.position_title,
      ats_candidate_id: item.ats_candidate_id, is_internal: item.is_internal,
      is_silver_medalist: item.is_silver_medalist, has_legal_hold: item.has_legal_hold
    });
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({
      name: '', email: '', candidate_type: 'external', region: 'US',
      current_stage: 'application_review', position_title: '', ats_candidate_id: '',
      is_internal: false, is_silver_medalist: false, has_legal_hold: false
    });
    setShowModal(true);
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { active: 'pill-blue', rejected: 'pill-red', hired: 'pill-green', withdrawn: 'pill-gray' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const getTypePill = (type: string) => {
    const colors: Record<string, string> = { external: 'pill-blue', internal: 'pill-purple', referral: 'pill-orange', agency: 'pill-teal' };
    return <span className={`pill ${colors[type] || 'pill-gray'}`}>{type}</span>;
  };
  const getRegionPill = (region: string) => {
    const colors: Record<string, string> = { US: 'pill-blue', EU: 'pill-green', APAC: 'pill-orange', LATAM: 'pill-purple' };
    return <span className={`pill ${colors[region] || 'pill-gray'}`}>{region}</span>;
  };
  const columns: Column<Candidate>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'candidate_type', header: 'Type', render: (v) => getTypePill(v as string) },
    { key: 'region', header: 'Region', render: (v) => getRegionPill(v as string) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as string) },
    { key: 'current_stage', header: 'Stage', render: (v) => <span className="pill pill-gray">{(v as string).replace(/_/g, ' ')}</span> },
    { key: 'position_title', header: 'Position' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Candidates</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => loadData(filters)}>🔄 Refresh</button>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Candidate</button>
        </div>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input placeholder="Name or email..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as typeof filters.status || undefined })}>
            <option value="">All</option>
            {CANDIDATE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select value={filters.candidate_type || ''} onChange={e => setFilters({ ...filters, candidate_type: e.target.value as typeof filters.candidate_type || undefined })}>
            <option value="">All</option>
            {CANDIDATE_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Region</label>
          <select value={filters.region || ''} onChange={e => setFilters({ ...filters, region: e.target.value as typeof filters.region || undefined })}>
            <option value="">All</option>
            {REGION_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner"></div></div> : error ? <div style={{ color: 'var(--danger)' }}>{error}</div> : (
          <DataTable data={candidates} columns={columns} onRowClick={item => navigate(`/candidates/${item.id}`)}
            actions={item => (
              <div className="actions">
                <button className="btn-icon" onClick={() => navigate(`/candidates/${item.id}`)}>👁️</button>
                <button className="btn-icon" onClick={() => openEdit(item)}>✏️</button>
                <button className="btn-icon" onClick={() => handleDelete(item.id)}>🗑️</button>
              </div>
            )}
          />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        )}
      </div>
      {(showModal || editItem) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditItem(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Candidate' : 'Add Candidate'}</h3>
              <button className="btn-icon" onClick={() => { setShowModal(false); setEditItem(null); }}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Type</label>
                  <select className="form-input" value={form.candidate_type} onChange={e => setForm({ ...form, candidate_type: e.target.value as typeof form.candidate_type })}>
                    {CANDIDATE_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Region</label>
                  <select className="form-input" value={form.region} onChange={e => setForm({ ...form, region: e.target.value as typeof form.region })}>
                    {REGION_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Stage</label>
                  <select className="form-input" value={form.current_stage} onChange={e => setForm({ ...form, current_stage: e.target.value as typeof form.current_stage })}>
                    {STAGE_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Position</label>
                  <input className="form-input" value={form.position_title} onChange={e => setForm({ ...form, position_title: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">ATS Candidate ID</label>
                <input className="form-input" value={form.ats_candidate_id} onChange={e => setForm({ ...form, ats_candidate_id: e.target.value })} disabled={!!editItem} />
              </div>
              <div className="form-row">
                <div className="form-group checkbox-group">
                  <input type="checkbox" checked={form.is_internal || false} onChange={e => setForm({ ...form, is_internal: e.target.checked })} />
                  <label>Internal</label>
                </div>
                <div className="form-group checkbox-group">
                  <input type="checkbox" checked={form.is_silver_medalist || false} onChange={e => setForm({ ...form, is_silver_medalist: e.target.checked })} />
                  <label>Silver Medalist</label>
                </div>
                <div className="form-group checkbox-group">
                  <input type="checkbox" checked={form.has_legal_hold || false} onChange={e => setForm({ ...form, has_legal_hold: e.target.checked })} />
                  <label>Legal Hold</label>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditItem(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}