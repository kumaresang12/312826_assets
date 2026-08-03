import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_cost_alert, update_cost_alert, resolve_cost_alert, get_cloud_accounts } from '../api-client';
import type { CostAlertResponse, CostAlertRequest, CloudAccountResponse } from '../types';
import { ALERT_TYPE_OPTIONS, THRESHOLD_TYPE_OPTIONS, CLOUD_PROVIDER_OPTIONS } from '../types';

function CostAlertDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [alert, setAlert] = useState<CostAlertResponse | null>(null);
  const [accounts, setAccounts] = useState<CloudAccountResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState('');

  const [editForm, setEditForm] = useState<CostAlertRequest>({
    name: '',
    description: '',
    alert_type: 'threshold_breach',
    threshold_value: 0,
    threshold_type: 'absolute',
    account_id: null,
    cloud_provider: null,
    is_enabled: true
  });

  useEffect(() => {
    if (id) {
      loadAlert(id);
    }
    loadAccounts();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadAlert = async (alertId: string) => {
    try {
      setLoading(true);
      const result = await get_cost_alert(alertId);
      setAlert(result);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadAccounts = async () => {
    try {
      const result = await get_cloud_accounts();
      setAccounts(result.accounts);
    } catch (e) {
      console.error('Failed to load accounts:', e);
    }
  };

  const handleEdit = () => {
    if (!alert) return;
    setEditForm({
      name: alert.name,
      description: alert.description,
      alert_type: alert.alert_type,
      threshold_value: alert.threshold_value,
      threshold_type: alert.threshold_type,
      account_id: alert.account_id,
      cloud_provider: alert.cloud_provider,
      is_enabled: alert.is_enabled
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!alert) return;
    try {
      setUpdating(true);
      const updatedAlert = await update_cost_alert(alert.id, editForm);
      setAlert(updatedAlert);
      setShowEditModal(false);
      setToast('Alert updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdating(false);
    }
  };

  const handleResolve = () => {
    setResolutionNotes('');
    setShowResolveModal(true);
  };

  const handleConfirmResolve = async () => {
    if (!alert) return;
    try {
      setResolving(true);
      const updatedAlert = await resolve_cost_alert(alert.id, { 
        resolution_notes: resolutionNotes || undefined 
      });
      setAlert(updatedAlert);
      setShowResolveModal(false);
      setToast('Alert resolved successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setResolving(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const className = status === 'active' ? 'badge-error' : 
                     status === 'resolved' ? 'badge-success' : 'badge-warning';
    return <span className={`badge ${className}`}>{status}</span>;
  };

  const getSeverityBadge = (severity: string) => {
    const className = severity === 'high' ? 'badge-error' : 
                     severity === 'medium' ? 'badge-warning' : 'badge-success';
    return <span className={`badge ${className}`}>{severity}</span>;
  };

  const getProviderBadge = (provider: string | null) => {
    if (!provider) return <span className="badge badge-secondary">All Providers</span>;
    return <span className={`badge badge-${provider}`}>{provider.toUpperCase()}</span>;
  };

  const getAccountName = (accountId: string | null) => {
    if (!accountId) return 'All Accounts';
    const account = accounts.find(acc => acc.id === accountId);
    return account ? account.account_name : 'Unknown Account';
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Cost Alert Details</h1>
        </div>
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  if (error || !alert) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Cost Alert Details</h1>
        </div>
        <div className="card">
          <p style={{ color: 'var(--error-color)' }}>
            {error || 'Alert not found'}
          </p>
          <button onClick={() => navigate('/alerts')} className="btn btn-primary">
            Back to Alerts
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{alert.name}</h1>
        <p className="page-subtitle">Cost alert configuration and status</p>
      </div>

      <div className="page-actions">
        <button onClick={() => navigate(-1)} className="btn btn-secondary">
          ← Back
        </button>
        {alert.status === 'active' && (
          <button onClick={handleResolve} className="btn btn-primary">
            Resolve Alert
          </button>
        )}
        <button onClick={handleEdit} className="btn btn-primary">
          Edit Alert
        </button>
      </div>

      <div className="card">
        <div className="detail-grid">
          <div>
            <div className="detail-field">
              <div className="detail-label">Alert Name</div>
              <div className="detail-value">{alert.name}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Description</div>
              <div className="detail-value">{alert.description || 'No description'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Alert Type</div>
              <div className="detail-value">{alert.alert_type.replace('_', ' ')}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Threshold</div>
              <div className="detail-value">
                {alert.threshold_value} {alert.threshold_type === 'percentage' ? '%' : '$'}
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Account</div>
              <div className="detail-value">{getAccountName(alert.account_id)}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Cloud Provider</div>
              <div className="detail-value">{getProviderBadge(alert.cloud_provider)}</div>
            </div>
          </div>
          <div>
            <div className="detail-field">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getStatusBadge(alert.status)}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Severity</div>
              <div className="detail-value">{getSeverityBadge(alert.severity)}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Enabled</div>
              <div className="detail-value">
                <span className={`badge ${alert.is_enabled ? 'badge-success' : 'badge-secondary'}`}>
                  {alert.is_enabled ? 'Yes' : 'No'}
                </span>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Last Triggered</div>
              <div className="detail-value">
                {alert.last_triggered_at ? new Date(alert.last_triggered_at).toLocaleString() : 'Never'}
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(alert.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(alert.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>

        {alert.resolution_notes && (
          <div style={{ marginTop: 'var(--spacing-lg)' }}>
            <div className="detail-label">Resolution Notes</div>
            <div className="detail-value" style={{ 
              padding: 'var(--spacing-md)', 
              backgroundColor: 'var(--background-color)',
              borderRadius: 'var(--border-radius)',
              marginTop: 'var(--spacing-xs)'
            }}>
              {alert.resolution_notes}
            </div>
          </div>
        )}
      </div>

      {showEditModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Cost Alert</h2>
              <button onClick={() => setShowEditModal(false)} className="modal-close">×</button>
            </div>
            <div className="form-group">
              <label>Alert Name *</label>
              <input
                type="text"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Alert Type *</label>
              <select
                value={editForm.alert_type}
                onChange={(e) => setEditForm({ ...editForm, alert_type: e.target.value as any })}
              >
                {ALERT_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Threshold Value *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={editForm.threshold_value}
                onChange={(e) => setEditForm({ ...editForm, threshold_value: Number(e.target.value) })}
              />
            </div>
            <div className="form-group">
              <label>Threshold Type *</label>
              <select
                value={editForm.threshold_type}
                onChange={(e) => setEditForm({ ...editForm, threshold_type: e.target.value as any })}
              >
                {THRESHOLD_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Account (Optional)</label>
              <select
                value={editForm.account_id || ''}
                onChange={(e) => setEditForm({ ...editForm, account_id: e.target.value || null })}
              >
                <option value="">All Accounts</option>
                {accounts.map(account => (
                  <option key={account.id} value={account.id}>{account.account_name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Cloud Provider (Optional)</label>
              <select
                value={editForm.cloud_provider || ''}
                onChange={(e) => setEditForm({ ...editForm, cloud_provider: e.target.value as any || null })}
              >
                <option value="">All Providers</option>
                {CLOUD_PROVIDER_OPTIONS.map(provider => (
                  <option key={provider} value={provider}>{provider.toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <div className="checkbox-group">
                <input
                  type="checkbox"
                  checked={editForm.is_enabled}
                  onChange={(e) => setEditForm({ ...editForm, is_enabled: e.target.checked })}
                />
                <label>Enabled</label>
              </div>
            </div>
            <div className="form-actions">
              <button onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button 
                onClick={handleUpdate} 
                className="btn btn-primary"
                disabled={updating || !editForm.name || editForm.threshold_value < 0}
              >
                {updating ? 'Updating...' : 'Update Alert'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showResolveModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Resolve Alert</h2>
              <button onClick={() => setShowResolveModal(false)} className="modal-close">×</button>
            </div>
            <p>Mark alert "{alert.name}" as resolved?</p>
            <div className="form-group">
              <label>Resolution Notes (Optional)</label>
              <textarea
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                placeholder="Describe how the issue was resolved..."
              />
            </div>
            <div className="form-actions">
              <button onClick={() => setShowResolveModal(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button 
                onClick={handleConfirmResolve} 
                className="btn btn-primary"
                disabled={resolving}
              >
                {resolving ? 'Resolving...' : 'Resolve Alert'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default CostAlertDetailPage;