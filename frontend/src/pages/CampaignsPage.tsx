import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_campaigns, create_campaign, update_campaign, delete_campaign } from '../api-client';
import type { CampaignResponse, CampaignCreate, CampaignUpdate, CampaignListParams, Segment } from '../types';
import { TRACK_OPTIONS, CAMPAIGN_STATUS_OPTIONS, SEGMENT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CampaignsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [campaigns, setCampaigns] = useState<CampaignResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CampaignListParams>({ search: '', track: undefined, status: undefined, page: 1, page_size: 20 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<CampaignResponse | null>(null);
  const [createForm, setCreateForm] = useState<CampaignCreate>({ name: '', track: 'A', target_segments: [], status: 'draft' });
  const [editForm, setEditForm] = useState<CampaignUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const status = searchParams.get('status');
    if (status) setFilters(f => ({ ...f, status: status as CampaignListParams['status'] }));
  }, [searchParams]);
  const loadCampaigns = async (params: CampaignListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_campaigns(params);
      setCampaigns(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadCampaigns(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    if (!createForm.name) { setToast('Name is required'); return; }
    setSubmitting(true);
    try {
      await create_campaign(createForm);
      setToast('Campaign created');
      setShowCreateModal(false);
      setCreateForm({ name: '', track: 'A', target_segments: [], status: 'draft' });
      loadCampaigns(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = (campaign: CampaignResponse) => {
    setEditingCampaign(campaign);
    setEditForm({ name: campaign.name, description: campaign.description || '', target_segments: campaign.target_segments as Segment[], status: campaign.status });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!editingCampaign) return;
    setSubmitting(true);
    try {
      await update_campaign(editingCampaign.id, editForm);
      setToast('Campaign updated');
      setShowEditModal(false);
      setEditingCampaign(null);
      loadCampaigns(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (campaign: CampaignResponse) => {
    if (campaign.status !== 'draft') { setToast('Only draft campaigns can be deleted'); return; }
    if (!window.confirm(`Delete campaign "${campaign.name}"?`)) return;
    try {
      await delete_campaign(campaign.id);
      setToast('Campaign deleted');
      loadCampaigns(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const toggleSegment = (seg: Segment, isCreate: boolean) => {
    if (isCreate) {
      const current = createForm.target_segments || [];
      if (current.includes(seg)) {
        setCreateForm(f => ({ ...f, target_segments: current.filter(s => s !== seg) }));
      } else {
        setCreateForm(f => ({ ...f, target_segments: [...current, seg] }));
      }
    } else {
      const current = editForm.target_segments || [];
      if (current.includes(seg)) {
        setEditForm(f => ({ ...f, target_segments: current.filter(s => s !== seg) }));
      } else {
        setEditForm(f => ({ ...f, target_segments: [...current, seg] }));
      }
    }
  };
  const columns: Column<CampaignResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'track', header: 'Track', render: (_, row) => <span className={`pill track-${row.track}`}>{row.track}</span> },
    { key: 'status', header: 'Status', render: (_, row) => <span className={`pill pill-${row.status}`}>{row.status}</span> },
    { key: 'enrolled_count', header: 'Enrolled' },
    { key: 'target_segments', header: 'Target Segments', render: (_, row) => (
      <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
        {row.target_segments.map(s => <span key={s} className={`pill segment-${s}`} style={{ fontSize: '0.7rem' }}>{s}</span>)}
      </div>
    )},
    { key: 'created_at', header: 'Created', render: (_, row) => new Date(row.created_at).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Campaigns ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Campaign</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Campaign name..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Track</label>
          <select className="filter-select" value={filters.track || ''} onChange={e => setFilters(f => ({ ...f, track: e.target.value as CampaignListParams['track'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {TRACK_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as CampaignListParams['status'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {CAMPAIGN_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading"><div className="spinner"></div>Loading...</div> : error ? <div className="empty-state"><p>Error: {error}</p></div> : (
        <>
          <DataTable<CampaignResponse> data={campaigns} columns={columns} keyField="id" onView={c => navigate(`/campaigns/${c.id}`)} onEdit={handleEdit} onDelete={handleDelete} />
          <div className="pagination">
            <div className="pagination-info">Page {page} of {totalPages} ({total} total)</div>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Campaign</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Track</label>
                <select className="form-select" value={createForm.track} onChange={e => setCreateForm(f => ({ ...f, track: e.target.value as CampaignCreate['track'] }))}>
                  {TRACK_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Target Segments</label>
                <div className="multi-select">
                  {(createForm.target_segments || []).map(s => <span key={s} className="multi-select-tag">{s}<button onClick={() => toggleSegment(s, true)}>&times;</button></span>)}
                  <select className="multi-select-add" onChange={e => { if (e.target.value) toggleSegment(e.target.value as Segment, true); e.target.value = ''; }}>
                    <option value="">+ Add</option>
                    {SEGMENT_OPTIONS.filter(s => !(createForm.target_segments || []).includes(s)).map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={createForm.status || 'draft'} onChange={e => setCreateForm(f => ({ ...f, status: e.target.value as CampaignCreate['status'] }))}>
                  <option value="draft">draft</option>
                  <option value="active">active</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingCampaign && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Campaign</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Segments</label>
                <div className="multi-select">
                  {(editForm.target_segments || []).map(s => <span key={s} className="multi-select-tag">{s}<button onClick={() => toggleSegment(s, false)}>&times;</button></span>)}
                  <select className="multi-select-add" onChange={e => { if (e.target.value) toggleSegment(e.target.value as Segment, false); e.target.value = ''; }}>
                    <option value="">+ Add</option>
                    {SEGMENT_OPTIONS.filter(s => !(editForm.target_segments || []).includes(s)).map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as CampaignUpdate['status'] }))}>
                  {CAMPAIGN_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}