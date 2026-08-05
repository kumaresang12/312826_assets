import { useState, useEffect } from 'react';
import { get_rate_providers, update_rate_provider } from '../api-client';
import DataTable from '../components/DataTable';
import type { RateProvider, UpdateRateProviderInput } from '../types';

export default function ProvidersPage() {
  const [providers, setProviders] = useState<RateProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editModal, setEditModal] = useState<{ open: boolean; provider: RateProvider | null }>({ open: false, provider: null });
  const [editForm, setEditForm] = useState<UpdateRateProviderInput>({ is_active: false, config: {} });
  const [updating, setUpdating] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadProviders = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_rate_providers();
      setProviders(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (provider: RateProvider) => {
    setUpdating(provider.id);
    try {
      const updated = await update_rate_provider(provider.id, { is_active: !provider.is_active });
      setProviders(prev => prev.map(p => p.id === provider.id ? updated : p));
      setToast(`Provider ${updated.is_active ? 'activated' : 'deactivated'}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUpdating(null);
    }
  };

  const handleEditProvider = (provider: RateProvider) => {
    setEditModal({ open: true, provider });
    setEditForm({ is_active: provider.is_active, config: provider.config });
  };

  const handleSaveProvider = async () => {
    if (!editModal.provider) return;
    
    setUpdating(editModal.provider.id);
    try {
      const updated = await update_rate_provider(editModal.provider.id, editForm);
      setProviders(prev => prev.map(p => p.id === editModal.provider!.id ? updated : p));
      setEditModal({ open: false, provider: null });
      setToast('Provider updated successfully');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUpdating(null);
    }
  };

  const handleRefreshStatus = async () => {
    setToast('Refreshing provider status...');
    await loadProviders();
    setToast('Status updated');
  };

  useEffect(() => {
    loadProviders();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const columns = [
    {
      key: 'name' as keyof RateProvider,
      header: 'Name'
    },
    {
      key: 'type' as keyof RateProvider,
      header: 'Type',
      render: (value: RateProvider[keyof RateProvider]) => (
        <span style={{ textTransform: 'capitalize' }}>{String(value)}</span>
      )
    },
    {
      key: 'status' as keyof RateProvider,
      header: 'Status',
      render: (value: RateProvider[keyof RateProvider]) => (
        <span className={`status-badge status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'is_active' as keyof RateProvider,
      header: 'Active',
      render: (value: RateProvider[keyof RateProvider], row: RateProvider) => (
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={Boolean(value)}
            onChange={() => handleToggleActive(row)}
            disabled={updating === row.id}
          />
          <span className="toggle-slider"></span>
        </label>
      )
    },
    {
      key: 'last_updated' as keyof RateProvider,
      header: 'Last Updated',
      render: (value: RateProvider[keyof RateProvider]) => 
        new Date(String(value)).toLocaleString()
    },
    {
      key: 'id' as keyof RateProvider,
      header: 'Actions',
      render: (_: RateProvider[keyof RateProvider], row: RateProvider) => (
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => handleEditProvider(row)}
          disabled={updating === row.id}
        >
          {updating === row.id ? 'Updating...' : 'Edit Config'}
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Rate Providers</h1>
        <p className="page-description">Manage exchange rate data providers</p>
      </div>

      {error && (
        <div className="error">{error}</div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Providers</h2>
          <button onClick={handleRefreshStatus} className="btn btn-secondary btn-sm">
            Refresh Status
          </button>
        </div>

        <DataTable
          data={providers}
          columns={columns}
          loading={loading}
          emptyMessage="No rate providers found."
        />
      </div>

      {editModal.open && editModal.provider && (
        <div className="modal-overlay" onClick={() => setEditModal({ open: false, provider: null })}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Provider: {editModal.provider.name}</h3>
            </div>

            <div className="form-group">
              <label className="form-label">
                <input
                  type="checkbox"
                  checked={editForm.is_active}
                  onChange={(e) => setEditForm(prev => ({ ...prev, is_active: e.target.checked }))}
                />
                <span style={{ marginLeft: '0.5rem' }}>Active</span>
              </label>
            </div>

            <div className="form-group">
              <label className="form-label">Configuration (JSON)</label>
              <textarea
                className="form-input"
                rows={8}
                value={JSON.stringify(editForm.config, null, 2)}
                onChange={(e) => {
                  try {
                    const config = JSON.parse(e.target.value);
                    setEditForm(prev => ({ ...prev, config }));
                  } catch {
                    // Invalid JSON, don't update
                  }
                }}
                placeholder="Enter valid JSON configuration"
              />
            </div>

            <div className="modal-actions">
              <button
                className="btn btn-secondary"
                onClick={() => setEditModal({ open: false, provider: null })}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSaveProvider}
                disabled={updating === editModal.provider.id}
              >
                {updating === editModal.provider.id ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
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