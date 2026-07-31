import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_client, update_client, delete_client, regenerate_client_secret } from '../api-client';
import type { ClientResponse, ClientUpdateRequest, Tier, ClientStatus, Scope } from '../types';
import { TIER_OPTIONS, CLIENT_STATUS_OPTIONS, SCOPE_OPTIONS } from '../types';
export default function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [client, setClient] = useState<ClientResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState<ClientUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [newSecret, setNewSecret] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        setLoading(true);
        const res = await get_client(id);
        setClient(res);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };
  const openEdit = () => {
    if (!client) return;
    setEditForm({
      name: client.name,
      description: client.description || '',
      tier: client.tier,
      status: client.status,
      scopes: client.scopes,
      contact_email: client.contact_email || '',
    });
    setEditModal(true);
  };
  const handleEdit = async () => {
    if (!id) return;
    try {
      setSubmitting(true);
      const res = await update_client(id, editForm);
      setClient(res);
      setEditModal(false);
      showToast('Client updated successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async () => {
    if (!client || !window.confirm(`Delete client "${client.name}"? This action cannot be undone.`)) return;
    try {
      await delete_client(client.id);
      showToast('Client deleted', 'success');
      navigate('/clients');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleRegenerate = async () => {
    if (!client || !window.confirm('This will invalidate the current secret. Continue?')) return;
    try {
      setSubmitting(true);
      const res = await regenerate_client_secret(client.id);
      setNewSecret(res.client_secret);
      showToast('Secret regenerated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) {
    return <div className="loading"><div className="spinner" /></div>;
  }
  if (error || !client) {
    return (
      <div className="card" style={{ color: 'var(--danger)' }}>
        Error: {error || 'Client not found'}
        <br />
        <button className="btn btn-secondary" onClick={() => navigate('/clients')}>Back to Clients</button>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/clients')} style={{ marginBottom: '0.5rem' }}>
            ← Back
          </button>
          <h1 className="page-title">{client.name}</h1>
        </div>
        <div className="actions-row">
          <button className="btn btn-secondary" onClick={openEdit}>✏️ Edit</button>
          <button className="btn btn-secondary" onClick={handleRegenerate} disabled={submitting}>
            🔑 Regenerate Secret
          </button>
          <button className="btn btn-danger" onClick={handleDelete}>🗑️ Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Client ID</div>
            <div className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>{client.id}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Name</div>
            <div className="detail-value">{client.name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Tier</div>
            <div className="detail-value">
              <span className={`pill ${client.tier === 'free' ? 'pill-gray' : client.tier === 'standard' ? 'pill-blue' : 'pill-gold'}`}>
                {client.tier}
              </span>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">
              <span className={`pill ${client.status === 'active' ? 'pill-green' : client.status === 'suspended' ? 'pill-orange' : 'pill-red'}`}>
                {client.status}
              </span>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Rate Limit</div>
            <div className="detail-value">{client.rate_limit} requests/day</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Requests Today</div>
            <div className="detail-value">{client.requests_today}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Scopes</div>
            <div className="detail-value">
              {client.scopes.map((s) => (
                <span key={s} className="pill pill-blue" style={{ marginRight: '0.5rem' }}>{s}</span>
              ))}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Contact Email</div>
            <div className="detail-value">{client.contact_email || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Description</div>
            <div className="detail-value">{client.description || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Last Used</div>
            <div className="detail-value">{client.last_used_at ? new Date(client.last_used_at).toLocaleString() : 'Never'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(client.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(client.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Client</h2>
              <button className="modal-close" onClick={() => setEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tier <span className="required">*</span></label>
                <select
                  className="form-input"
                  value={editForm.tier || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, tier: e.target.value as Tier }))}
                >
                  {TIER_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status <span className="required">*</span></label>
                <select
                  className="form-input"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as ClientStatus }))}
                >
                  {CLIENT_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Scopes</label>
                <div className="checkbox-group">
                  {SCOPE_OPTIONS.map((scope) => (
                    <label key={scope} className="checkbox-item">
                      <input
                        type="checkbox"
                        checked={editForm.scopes?.includes(scope) || false}
                        onChange={(e) => {
                          const scopes = editForm.scopes || [];
                          if (e.target.checked) {
                            setEditForm((f) => ({ ...f, scopes: [...scopes, scope] }));
                          } else {
                            setEditForm((f) => ({ ...f, scopes: scopes.filter((s) => s !== scope) }));
                          }
                        }}
                      />
                      {scope}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Contact Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={editForm.contact_email || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, contact_email: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {newSecret && (
        <div className="modal-overlay" onClick={() => setNewSecret(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Client Secret</h2>
              <button className="modal-close" onClick={() => setNewSecret(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <p>Your new client secret has been generated. Copy it now — it won't be shown again.</p>
              <div className="secret-display">{newSecret}</div>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  navigator.clipboard.writeText(newSecret);
                  showToast('Secret copied to clipboard', 'success');
                }}
              >
                📋 Copy to Clipboard
              </button>
              <div className="warning-text">
                ⚠️ The previous secret has been invalidated. Update your applications immediately.
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary" onClick={() => setNewSecret(null)}>Done</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}