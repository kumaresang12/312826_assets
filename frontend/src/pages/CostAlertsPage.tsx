import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { type Column } from '../components/DataTable';
import { get_cost_alerts, create_cost_alert, update_cost_alert, delete_cost_alert, resolve_cost_alert, get_cloud_accounts } from '../api-client';
import type { CostAlertResponse, CostAlertRequest, CostAlertListParams, CloudAccountResponse } from '../types';
import { ALERT_TYPE_OPTIONS, THRESHOLD_TYPE_OPTIONS, CLOUD_PROVIDER_OPTIONS, ALERT_STATUS_OPTIONS, SEVERITY_OPTIONS } from '../types';

function CostAlertsPage() {
  const [alerts, setAlerts] = useState<CostAlertResponse[]>([]);
  const [accounts, setAccounts] = useState<CloudAccountResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [editingAlert, setEditingAlert] = useState<CostAlertResponse | null>(null);
  const [resolvingAlert, setResolvingAlert] = useState<CostAlertResponse | null>(null);
  const [filters, setFilters] = useState<CostAlertListParams>({});
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [resolving, setResolving] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const navigate = useNavigate();

  const [createForm, setCreateForm] = useState<CostAlertRequest>({
    name: '',
    description: '',
    alert_type: 'threshold_breach',
    threshold_value: 0,
    threshold_type: 'absolute',
    account_id: null,
    cloud_provider: null,
    is_enabled: true
  });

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

  const loadData = async (params: CostAlertListParams = {}) => {
    try {
      setLoading(true);
      const result = await get_cost_alerts(params);
      setAlerts(result.alerts);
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

  useEffect(() => {
    loadAccounts();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = async () => {
    try {
      setCreating(true);
      const newAlert = await create_cost_alert(createForm);
      setAlerts([...alerts, newAlert]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        description: '',
        alert_type: 'threshold_breach',
        threshold_value: 0,
        threshold_type: 'absolute',
        account_id: null,
        cloud_provider: null,
        is_enabled: true
      });
      setToast('Alert created successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCreating(false);
    }
  };

  const handleEdit = (alert: CostAlertResponse) => {
    setEditingAlert(alert);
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
    if (!editingAlert) return;
    try {
      setUpdating(true);
      const updatedAlert = await update_cost_alert(editingAlert.id, editForm);
      setAlerts(alerts.map(alert => alert.id === editingAlert.id ? updatedAlert : alert));
      setShowEditModal(false);
      setEditingAlert(null);
      setToast('Alert updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this alert?')) return;
    try {
      setDeleting(id);
      await delete_cost_alert(id);
      setAlerts(alerts.filter(alert => alert.id !== id));
      setToast('Alert deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const handleResolve = (alert: CostAlertResponse) => {
    setResolvingAlert(alert);
    setResolutionNotes('');
    setShowResolveModal(true);
  };

  const handleConfirmResolve = async () => {
    if (!resolvingAlert) return;
    try {
      setResolving(true);
      const updatedAlert = await resolve_cost_alert(resolvingAlert.id, { 
        resolution_notes: resolutionNotes || undefined 
      });
      setAlerts(alerts.map(alert => alert.id === resolvingAlert.id ? updatedAlert : alert));
      setShowResolveModal(false);
      setResolvingAlert(null);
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

  const getAccountName = (accountId: string | null) => {
    if (!accountId) return 'All Accounts';
    const account = accounts.find(acc => acc.id === accountId);
    return account ? account.account_name : 'Unknown Account';
  };

  const handleStatusChange = (status: string) => {
    const currentStatuses = filters.status || [];
    const newStatuses = currentStatuses.includes(status)
      ? currentStatuses.filter(s => s !== status)
      : [...currentStatuses, status];
    
    setFilters({ ...filters, status: newStatuses.length > 0 ? newStatuses : undefined });
  };

  const handleSeverityChange = (severity: string) => {
    const currentSeverities = filters.severity || [];
    const newSeverities = currentSeverities.includes(severity)
      ? currentSeverities.filter(s => s !== severity)
      : [...currentSeverities, severity];
    
    setFilters({ ...filters, severity: newSeverities.length > 0 ? newSeverities : undefined });
  };

  const columns: Column<CostAlertResponse>[] = [
    { key: 'name', header: 'Alert Name' },
    { key: 'alert_type', header: 'Type', render: (value) => String(value).replace('_', ' ') },
    { 
      key: 'threshold_value', 
      header: 'Threshold', 
      render: (value, row) => `${value} ${row.threshold_type === 'percentage' ? '%' : '$'}`
    },
    { 
      key: 'account_id', 
      header: 'Account', 
      render: (value) => getAccountName(String(value))
    },
    { key: 'status', header: 'Status', render: (value) => getStatusBadge(String(value)) },
    { key: 'severity', header: 'Severity', render: (value) => getSeverityBadge(String(value)) },
    { 
      key: 'last_triggered_at', 
      header: 'Last Triggered', 
      render: (value) => value ? new Date(String(value)).toLocaleString() : 'Never'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            onClick={() => navigate(`/alerts/${row.id}`)}
            className="btn btn-secondary"
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            Details
          </button>
          {row.status === 'active' && (
            <button
              onClick={() => handleResolve(row)}
              className="btn btn-primary"
              style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
            >
              Resolve
            </button>
          )}
          <button
            onClick={() => handleEdit(row)}
            className="icon-btn"
            title="Edit"
          >
            ✏️
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="icon-btn danger"
            disabled={deleting === row.id}
            title="Delete"
          >
            {deleting === row.id ? '⏳' : '🗑️'}
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Cost Alerts</h1>
        <p className="page-subtitle">Manage cost alert rules and notifications</p>
      </div>

      <div className="page-actions">
        <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
          + Add Alert
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label>Account</label>
          <select 
            value={filters.account_id || ''} 
            onChange={(e) => setFilters({ ...filters, account_id: e.target.value || undefined })}
          >
            <option value="">All Accounts</option>
            {accounts.map(account => (
              <option key={account.id} value={account.id}>{account.account_name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>Status</label>
          <div style={{ display: 'flex', gap: 'var(--spacing-sm)', flexWrap: 'wrap' }}>
            {ALERT_STATUS_OPTIONS.map(status => (
              <label key={status} className="checkbox-group">
                <input
                  type="checkbox"
                  checked={filters.status?.includes(status) || false}
                  onChange={() => handleStatusChange(status)}
                />
                <span>{status}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <label>Severity</label>
          <div style={{ display: 'flex', gap: 'var(--spacing-sm)', flexWrap: 'wrap' }}>
            {SEVERITY_OPTIONS.map(severity => (
              <label key={severity} className="checkbox-group">
                <input
                  type="checkbox"
                  checked={filters.severity?.includes(severity) || false}
                  onChange={() => handleSeverityChange(severity)}
                />
                <span>{severity}</span>
              </label>
            ))}
          </div>
        </div>
        <button onClick={() => setFilters({})} className="btn btn-secondary">
          Clear Filters
        </button>
      </div>

      {error && (
        <div className="card" style={{ marginBottom: 'var(--spacing-lg)' }}>
          <p style={{ color: 'var(--error-color)' }}>Error: {error}</p>
        </div>
      )}

      <div className="card">
        <DataTable
          data={alerts}
          columns={columns}
          loading={loading}
          emptyMessage="No cost alerts found. Create your first alert to get notified about cost thresholds."
        />
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Add Cost Alert</h2>
              <button onClick={() => setShowCreateModal(false)} className="modal-close">×</button>
            </div>
            <div className="form-group">
              <label>Alert Name *</label>
              <input
                type="text"
                value={createForm.name}
                onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                placeholder="Monthly spend alert"
              />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea
                value={createForm.description}
                onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                placeholder="Alert when monthly spending exceeds threshold"
              />
            </div>
            <div className="form-group">
              <label>Alert Type *</label>
              <select
                value={createForm.alert_type}
                onChange={(e) => setCreateForm({ ...createForm, alert_type: e.target.value as any })}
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
                value={createForm.threshold_value}
                onChange={(e) => setCreateForm({ ...createForm, threshold_value: Number(e.target.value) })}
              />
            </div>
            <div className="form-group">
              <label>Threshold Type *</label>
              <select
                value={createForm.threshold_type}
                onChange={(e) => setCreateForm({ ...createForm, threshold_type: e.target.value as any })}
              >
                {THRESHOLD_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Account (Optional)</label>
              <select
                value={createForm.account_id || ''}
                onChange={(e) => setCreateForm({ ...createForm, account_id: e.target.value || null })}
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
                value={createForm.cloud_provider || ''}
                onChange={(e) => setCreateForm({ ...createForm, cloud_provider: e.target.value as any || null })}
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
                  checked={createForm.is_enabled}
                  onChange={(e) => setCreateForm({ ...createForm, is_enabled: e.target.checked })}
                />
                <label>Enabled</label>
              </div>
            </div>
            <div className="form-actions">
              <button onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button 
                onClick={handleCreate} 
                className="btn btn-primary"
                disabled={creating || !createForm.name || createForm.threshold_value < 0}
              >
                {creating ? 'Creating...' : 'Create Alert'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editingAlert && (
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

      {showResolveModal && resolvingAlert && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Resolve Alert</h2>
              <button onClick={() => setShowResolveModal(false)} className="modal-close">×</button>
            </div>
            <p>Mark alert "{resolvingAlert.name}" as resolved?</p>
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

export default CostAlertsPage;