import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_campaign, update_campaign, enroll_lead_in_campaign, list_leads } from '../api-client';
import type { CampaignResponse, CampaignUpdate, LeadResponse, Segment } from '../types';
import { CAMPAIGN_STATUS_OPTIONS, SEGMENT_OPTIONS } from '../types';
export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [campaign, setCampaign] = useState<CampaignResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [editForm, setEditForm] = useState<CampaignUpdate>({});
  const [leads, setLeads] = useState<LeadResponse[]>([]);
  const [selectedLeadId, setSelectedLeadId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const loadCampaign = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_campaign(id);
      setCampaign(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadCampaign(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEnrollModal = async () => {
    try {
      const res = await list_leads({ page_size: 100 });
      setLeads(res.items);
      setShowEnrollModal(true);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEnroll = async () => {
    if (!id || !selectedLeadId) { setToast('Please select a lead'); return; }
    setEnrolling(true);
    try {
      await enroll_lead_in_campaign(id, selectedLeadId);
      setToast('Lead enrolled successfully');
      setShowEnrollModal(false);
      setSelectedLeadId('');
      loadCampaign();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setEnrolling(false);
    }
  };
  const openEditModal = () => {
    if (!campaign) return;
    setEditForm({ name: campaign.name, description: campaign.description || '', target_segments: campaign.target_segments as Segment[], status: campaign.status });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_campaign(id, editForm);
      setCampaign(updated);
      setToast('Campaign updated');
      setShowEditModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const toggleSegment = (seg: Segment) => {
    const current = editForm.target_segments || [];
    if (current.includes(seg)) {
      setEditForm(f => ({ ...f, target_segments: current.filter(s => s !== seg) }));
    } else {
      setEditForm(f => ({ ...f, target_segments: [...current, seg] }));
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading campaign...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button></div>;
  if (!campaign) return <div className="empty-state"><p>Campaign not found</p></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Campaign Details</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-secondary" onClick={openEnrollModal}>👤 Enroll Lead</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{campaign.name}</div></div>
            <div className="detail-item"><div className="detail-label">Track</div><div className="detail-value"><span className={`pill track-${campaign.track}`}>{campaign.track}</span></div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${campaign.status}`}>{campaign.status}</span></div></div>
            <div className="detail-item"><div className="detail-label">Enrolled Count</div><div className="detail-value" style={{ fontWeight: 600, fontSize: '1.25rem' }}>{campaign.enrolled_count}</div></div>
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Description</div><div className="detail-value">{campaign.description || '-'}</div></div>
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
              <div className="detail-label">Target Segments</div>
              <div className="detail-value" style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                {campaign.target_segments.length > 0 ? campaign.target_segments.map(s => <span key={s} className={`pill segment-${s}`}>{s}</span>) : '-'}
              </div>
            </div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(campaign.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(campaign.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
      </div>
      {showEditModal && (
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
                  {(editForm.target_segments || []).map(s => <span key={s} className="multi-select-tag">{s}<button onClick={() => toggleSegment(s)}>&times;</button></span>)}
                  <select className="multi-select-add" onChange={e => { if (e.target.value) toggleSegment(e.target.value as Segment); e.target.value = ''; }}>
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
      {showEnrollModal && (
        <div className="modal-overlay" onClick={() => setShowEnrollModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Enroll Lead in Campaign</h3>
              <button className="modal-close" onClick={() => setShowEnrollModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Select Lead</label>
                <select className="form-select" value={selectedLeadId} onChange={e => setSelectedLeadId(e.target.value)}>
                  <option value="">-- Select a lead --</option>
                  {leads.map(l => <option key={l.id} value={l.id}>{l.email} ({l.first_name} {l.last_name})</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEnrollModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEnroll} disabled={enrolling}>{enrolling ? 'Enrolling...' : 'Enroll'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}