import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_cloud_account, update_cloud_account } from '../api-client';
import type { CloudAccountResponse, CloudAccountRequest } from '../types';
import { CLOUD_PROVIDER_OPTIONS } from '../types';

function CloudAccountDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [account, setAccount] = useState<CloudAccountResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [updating, setUpdating] = useState(false);

  const [editForm, setEditForm] = useState<CloudAccountRequest>({
    account_name: '',
    cloud_provider: 'aws',
    external_account_id: '',
    credentials: {},
    is_active: true
  });

  useEffect(() => {
    if (id) {
      loadAccount(id);
    }
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadAccount = async (accountId: string) => {
    try {
      setLoading(true);
      const result = await get_cloud_account(accountId);
      setAccount(result);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    if (!account) return;
    setEditForm({
      account_name: account.account_name,
      cloud_provider: account.cloud_provider,
      external_account_id: account.external_account_id,
      credentials: {},
      is_active: account.is_active
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!account) return;
    try {
      setUpdating(true);
      const updatedAccount = await update_cloud_account(account.id, editForm);
      setAccount(updatedAccount);
      setShowEditModal(false);
      setToast('Account updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdating(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const className = status === 'active' ? 'badge-success' : 
                     status === 'inactive' ? 'badge-secondary' : 'badge-error';
    return <span className={`badge ${className}`}>{status}</span>;
  };

  const getProviderBadge = (provider: string) => {
    return <span className={`badge badge-${provider}`}>{provider.toUpperCase()}</span>;
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Cloud Account Details</h1>
        </div>
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  if (error || !account) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Cloud Account Details</h1>
        </div>
        <div className="card">
          <p style={{ color: 'var(--error-color)' }}>
            {error || 'Account not found'}
          </p>
          <button onClick={() => navigate('/accounts')} className="btn btn-primary">
            Back to Accounts
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{account.account_name}</h1>
        <p className="page-subtitle">Cloud account details and configuration</p>
      </div>

      <div className="page-actions">
        <button onClick={() => navigate(-1)} className="btn btn-secondary">
          ← Back
        </button>
        <button onClick={handleEdit} className="btn btn-primary">
          Edit Account
        </button>
      </div>

      <div className="card">
        <div className="detail-grid">
          <div>
            <div className="detail-field">
              <div className="detail-label">Account Name</div>
              <div className="detail-value">{account.account_name}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Cloud Provider</div>
              <div className="detail-value">{getProviderBadge(account.cloud_provider)}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">External Account ID</div>
              <div className="detail-value">{account.external_account_id}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getStatusBadge(account.status)}</div>
            </div>
          </div>
          <div>
            <div className="detail-field">
              <div className="detail-label">Active</div>
              <div className="detail-value">
                <span className={`badge ${account.is_active ? 'badge-success' : 'badge-secondary'}`}>
                  {account.is_active ? 'Yes' : 'No'}
                </span>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Last Sync</div>
              <div className="detail-value">
                {account.last_sync_at ? new Date(account.last_sync_at).toLocaleString() : 'Never'}
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(account.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(account.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Cloud Account</h2>
              <button onClick={() => setShowEditModal(false)} className="modal-close">×</button>
            </div>
            <div className="form-group">
              <label>Account Name *</label>
              <input
                type="text"
                value={editForm.account_name}
                onChange={(e) => setEditForm({ ...editForm, account_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Cloud Provider *</label>
              <select
                value={editForm.cloud_provider}
                onChange={(e) => setEditForm({ ...editForm, cloud_provider: e.target.value as any })}
              >
                {CLOUD_PROVIDER_OPTIONS.map(provider => (
                  <option key={provider} value={provider}>{provider.toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>External Account ID *</label>
              <input
                type="text"
                value={editForm.external_account_id}
                onChange={(e) => setEditForm({ ...editForm, external_account_id: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Credentials (JSON)</label>
              <textarea
                value={JSON.stringify(editForm.credentials, null, 2)}
                onChange={(e) => {
                  try {
                    setEditForm({ ...editForm, credentials: JSON.parse(e.target.value) });
                  } catch {
                    // Invalid JSON, keep the string value
                  }
                }}
              />
            </div>
            <div className="form-group">
              <div className="checkbox-group">
                <input
                  type="checkbox"
                  checked={editForm.is_active}
                  onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                />
                <label>Active</label>
              </div>
            </div>
            <div className="form-actions">
              <button onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button 
                onClick={handleUpdate} 
                className="btn btn-primary"
                disabled={updating || !editForm.account_name || !editForm.external_account_id}
              >
                {updating ? 'Updating...' : 'Update Account'}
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

export default CloudAccountDetailPage;