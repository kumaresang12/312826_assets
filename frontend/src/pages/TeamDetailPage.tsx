import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_team, update_team } from '../api-client';
import type { TeamResponse, TeamUpdate } from '../types';

export default function TeamDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [team, setTeam] = useState<TeamResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState<TeamUpdate>({});
  const [submitting, setSubmitting] = useState(false);

  const loadTeam = async () => {
    if (!id) return;
    try {
      const data = await get_team(id);
      setTeam(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeam();
  }, [id]);

  const openEdit = () => {
    if (!team) return;
    setEditForm({
      name: team.name,
      description: team.description || '',
      member_count: team.member_count,
      lead_name: team.lead_name || '',
    });
    setEditModal(true);
  };

  const handleEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_team(id, editForm);
      setTeam(updated);
      setEditModal(false);
      setToast('Team updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!team) return <div className="error-message">Team not found</div>;

  return (
    <div>
      <a className="back-link" onClick={() => navigate('/teams')} style={{ cursor: 'pointer' }}>← Back to Teams</a>
      <div className="page-header">
        <h1 className="page-title">{team.name}</h1>
        <button className="btn btn-primary" onClick={openEdit}>Edit Team</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Team Lead</div>
            <div className="detail-value">{team.lead_name || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Member Count</div>
            <div className="detail-value">{team.member_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Modules Assigned</div>
            <div className="detail-value">{team.modules_assigned}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{team.description || 'No description'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(team.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(team.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Team</h2>
              <button className="btn btn-icon" onClick={() => setEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Member Count</label>
                <input className="form-input" type="number" min="1" value={editForm.member_count || 1} onChange={e => setEditForm(f => ({ ...f, member_count: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Team Lead</label>
                <input className="form-input" value={editForm.lead_name || ''} onChange={e => setEditForm(f => ({ ...f, lead_name: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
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