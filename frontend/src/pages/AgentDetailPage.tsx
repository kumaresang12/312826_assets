import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_agent, update_agent } from '../api-client';
import type { AgentResponse, UpdateAgentRequest } from '../types';
import { AGENT_STATUS_OPTIONS, ROLE_OPTIONS } from '../types';

export default function AgentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [agent, setAgent] = useState<AgentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<UpdateAgentRequest | null>(null);

  useEffect(() => {
    if (id) {
      loadAgent();
    }
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadAgent = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      const response = await get_agent(id);
      setAgent(response);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agent || !editForm || !id) return;

    try {
      const updatedAgent = await update_agent(id, editForm);
      setAgent(updatedAgent);
      setShowEditModal(false);
      setEditForm(null);
      setToast('Agent updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = () => {
    if (!agent) return;
    setEditForm({
      name: agent.name,
      email: agent.email,
      role: agent.role,
      status: agent.status,
      skills: agent.skills
    });
    setShowEditModal(true);
  };

  if (loading) {
    return <div className="loading">Loading agent...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  if (!agent) {
    return <div className="error">Agent not found</div>;
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div className="card-title">{agent.name}</div>
          <div className="actions">
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>
              Back
            </button>
            <button className="btn btn-primary" onClick={openEditModal}>
              Edit
            </button>
          </div>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-label">Name</div>
              <div className="detail-value">{agent.name}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Email</div>
              <div className="detail-value">{agent.email}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Role</div>
              <div className="detail-value">{agent.role}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`badge badge-${agent.status}`}>{agent.status}</span>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Active Tickets</div>
              <div className="detail-value">{agent.active_tickets}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Total Resolved</div>
              <div className="detail-value">{agent.total_resolved}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Avg Resolution Time</div>
              <div className="detail-value">{agent.avg_resolution_time ? `${agent.avg_resolution_time.toFixed(1)}h` : 'N/A'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(agent.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(agent.updated_at).toLocaleString()}</div>
            </div>
            {agent.skills && agent.skills.length > 0 && (
              <div className="detail-field" style={{ gridColumn: '1 / -1' }}>
                <div className="detail-label">Skills</div>
                <div className="detail-value">
                  {agent.skills.map((skill, index) => (
                    <span key={index} className="badge badge-secondary" style={{ marginRight: '8px', marginBottom: '4px' }}>
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setShowEditModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Edit Agent</div>
              <button onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditAgent}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editForm.email || ''}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select
                    className="form-select"
                    value={editForm.role || ''}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value as UpdateAgentRequest['role'] })}
                  >
                    {ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as UpdateAgentRequest['status'] })}
                  >
                    {AGENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Skills (comma separated)</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.skills?.join(', ') || ''}
                    onChange={(e) => setEditForm({ ...editForm, skills: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Agent
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}