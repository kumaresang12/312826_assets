import { useState, useEffect, useCallback, useRef } from 'react';
import { get_clients, create_client, update_client, delete_client } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ClientResponse, ClientCreateRequest, ClientUpdateRequest } from '../types';
export default function ClientsPage() {
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientResponse | null>(null);
  const [form, setForm] = useState<ClientCreateRequest>({ name: '', description: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadClients = useCallback(async (searchTerm?: string) => {
    try {
      setLoading(true);
      const res = await get_clients(searchTerm);
      setClients(res.items);
    } catch (e) {
      setToast((e as Error).message || 'Failed to load clients');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadClients(search || undefined);
  }, [search, loadClients]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSearch(value);
    }, 300);
  };
  const openCreateModal = () => {
    setEditingClient(null);
    setForm({ name: '', description: '' });
    setShowModal(true);
  };
  const openEditModal = (client: ClientResponse) => {
    setEditingClient(client);
    setForm({ name: client.name, description: client.description || '' });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!form.name.trim()) {
      setToast('Name is required');
      return;
    }
    setSaving(true);
    try {
      if (editingClient) {
        const body: ClientUpdateRequest = { name: form.name, description: form.description };
        await update_client(editingClient.id, body);
        setToast('Client updated');
      } else {
        await create_client(form);
        setToast('Client created');
      }
      setShowModal(false);
      loadClients(search || undefined);
    } catch (e) {
      setToast((e as Error).message || 'Failed to save client');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this client? This will fail if there are associated projects.')) return;
    try {
      await delete_client(id);
      setToast('Client deleted');
      loadClients(search || undefined);
    } catch (e) {
      setToast((e as Error).message || 'Failed to delete client');
    }
  };
  const formatDate = (date: string) => new Date(date).toLocaleDateString();
  const columns: Column<ClientResponse>[] = [
    { key: 'name', header: 'Client Name' },
    {
      key: 'description',
      header: 'Description',
      render: (value) => (value as string) || '—'
    },
    { key: 'project_count', header: 'Projects' },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(value as string)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="3,6 5,6 21,6"/>
              <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
            </svg>
          </button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Clients</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Client</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search clients..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
      </div>
      <div className="card">
        <DataTable<ClientResponse>
          data={clients}
          columns={columns}
          loading={loading}
          emptyMessage="No clients found."
        />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingClient ? 'Edit Client' : 'Create Client'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
                {saving ? 'Saving...' : editingClient ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}