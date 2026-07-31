import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_clients, create_client, update_client, delete_client } from '../api-client';
import type { ClientResponse, ClientCreateRequest, ClientUpdateRequest, ClientListParams, Tier, ClientStatus, Scope } from '../types';
import { TIER_OPTIONS, CLIENT_STATUS_OPTIONS, SCOPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ClientsPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<ClientListParams>({ page: 1, page_size: 10 });
  const [search, setSearch] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState<ClientResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createForm, setCreateForm] = useState<ClientCreateRequest>({ name: '', tier: 'free', scopes: ['time:read', 'time:convert'] });
  const [editForm, setEditForm] = useState<ClientUpdateRequest>({});
  const [newSecret, setNewSecret] = useState<string | null>(null);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    try {
      setLoading(true);
      const res = await list_clients(filters);
      setClients(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined, page: 1 }));
    }, 300));
  };
  const handleCreate = async () => {
    if (!createForm.name.trim()) return;
    try {
      setSubmitting(true);
      const res = await create_client(createForm);
      setNewSecret(res.client_secret);
      showToast('Client created successfully', 'success');
      setCreateModal(false);
      setCreateForm({ name: '', tier: 'free', scopes: ['time:read', 'time:convert'] });
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editModal) return;
    try {
      setSubmitting(true);
      await update_client(editModal.id, editForm);
      showToast('Client updated successfully', 'success');
      setEditModal(null);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (client: ClientResponse) => {
    if (!window.confirm(`Delete client "${client.name}"? This action cannot be undone.`)) return;
    try {
      await delete_client(client.id);
      showToast('Client deleted', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEdit = (client: ClientResponse) => {
    setEditModal(client);
    setEditForm({
      name: client.name,
      description: client.description || '',
      tier: client.tier,
      status: client.status,
      scopes: client.scopes,
      contact_email: client.contact_email || '',
    });
  };
  const columns: Column<ClientResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'tier',
      header: 'Tier',
      render: (v) => (
        <span className={`pill ${v === 'free' ? 'pill-gray' : v === 'standard' ? 'pill-blue' : 'pill-gold'}`}>
          {String(v)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (v) => (
        <span className={`pill ${v === 'active' ? 'pill-green' : v === 'suspended' ? 'pill-orange' : 'pill-red'}`}>
          {String(v)}
        </span>
      ),
    },
    { key: 'rate_limit', header: 'Rate Limit' },
    { key: 'requests_today', header: 'Requests Today' },
    {
      key: 'last_used_at',
      header: 'Last Used',
      render: (v) => (v ? new Date(String(v)).toLocaleString() : '-'),
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (v) => new Date(String(v)).toLocaleDateString(),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-row" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-secondary btn-sm btn-icon" onClick={() => openEdit(row)} title="Edit">
            ✏️
          </button>
          <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(row)} title="Delete">
            🗑️
          </button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">API Clients</h1>
        <button className="btn btn-primary" onClick={() => setCreateModal(true)}>
          + Add Client
        </button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="search"
            placeholder="Search clients..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Tier</label>
          <select
            value={filters.tier || ''}
            onChange={(e) => setFilters((f) => ({ ...f, tier: (e.target.value as Tier) || undefined, page: 1 }))}
          >
            <option value="">All Tiers</option>
            {TIER_OPTIONS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            value={filters.status || ''}
            onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value as ClientStatus) || undefined, page: 1 }))}
          >
            <option value="">All Statuses</option>
            {CLIENT_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner" /></div>
        ) : clients.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">👥</div>
            <div className="empty-title">No clients found</div>
            <p className="empty-text">Create your first API client to get started.</p>
            <button className="btn btn-primary" onClick={() => setCreateModal(true)}>Add your first client</button>
          </div>
        ) : (
          <>
            <DataTable
              data={clients}
              columns={columns}
              keyField="id"
              onRowClick={(row) => navigate(`/clients/${row.id}`)}
            />
            <div className="pagination">
              <div className="pagination-info">
                Showing {(page - 1) * 10 + 1} to {Math.min(page * 10, total)} of {total}
              </div>
              <div className="pagination-controls">
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}
                >
                  Previous
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {createModal && (
        <div className="modal-overlay" onClick={() => setCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Client</h2>
              <button className="modal-close" onClick={() => setCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.name}
                  onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  value={createForm.description || ''}
                  onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tier <span className="required">*</span></label>
                <select
                  className="form-input"
                  value={createForm.tier}
                  onChange={(e) => setCreateForm((f) => ({ ...f, tier: e.target.value as Tier }))}
                >
                  {TIER_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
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
                        checked={createForm.scopes?.includes(scope) || false}
                        onChange={(e) => {
                          const scopes = createForm.scopes || [];
                          if (e.target.checked) {
                            setCreateForm((f) => ({ ...f, scopes: [...scopes, scope] }));
                          } else {
                            setCreateForm((f) => ({ ...f, scopes: scopes.filter((s) => s !== scope) }));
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
                  value={createForm.contact_email || ''}
                  onChange={(e) => setCreateForm((f) => ({ ...f, contact_email: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>
                {submitting ? 'Creating...' : 'Create Client'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Client</h2>
              <button className="modal-close" onClick={() => setEditModal(null)}>&times;</button>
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
              <button className="btn btn-secondary" onClick={() => setEditModal(null)}>Cancel</button>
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
              <h2 className="modal-title">Client Secret</h2>
              <button className="modal-close" onClick={() => setNewSecret(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <p>Your client secret has been generated. Copy it now — it won't be shown again.</p>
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
                ⚠️ This secret will not be displayed again. Store it securely.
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