import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_lists, create_list, update_list, delete_list } from '../api-client';
import type { LinkedListResponse, LinkedListRequest, LinkedListListParams } from '../types';
import { NODE_TYPE_OPTIONS, LIST_STATUS_OPTIONS } from '../types';

export default function ListsPage() {
  const navigate = useNavigate();
  const [lists, setLists] = useState<LinkedListResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<LinkedListListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingList, setEditingList] = useState<LinkedListResponse | null>(null);
  const [form, setForm] = useState<LinkedListRequest>({
    name: '',
    node_type: 'Integer',
    values: [],
    description: ''
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadLists = async (params: LinkedListListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_lists(params);
      setLists(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLists(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = () => {
    setEditingList(null);
    setForm({
      name: '',
      node_type: 'Integer',
      values: [],
      description: ''
    });
    setShowModal(true);
  };

  const handleEdit = (list: LinkedListResponse) => {
    setEditingList(list);
    setForm({
      name: list.name,
      node_type: list.node_type,
      values: list.values,
      description: list.description || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = {
        ...form,
        values: typeof form.values === 'string' 
          ? (form.values as string).split(',').map((v: string) => v.trim()).filter(Boolean)
          : form.values
      };
      
      if (editingList) {
        const updated = await update_list(editingList.id, data);
        setLists(prev => prev.map(item => item.id === updated.id ? updated : item));
        setToast('List updated successfully');
      } else {
        const created = await create_list(data);
        setLists(prev => [...prev, created]);
        setToast('List created successfully');
      }
      setShowModal(false);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (list: LinkedListResponse) => {
    if (!window.confirm('Are you sure you want to delete this list?')) return;
    
    try {
      await delete_list(list.id);
      setLists(prev => prev.filter(item => item.id !== list.id));
      setToast('List deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<LinkedListResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'node_type', header: 'Node Type' },
    { key: 'node_count', header: 'Node Count' },
    {
      key: 'status',
      header: 'Status',
      render: (status) => (
        <span className={`pill pill-${status}`}>{String(status)}</span>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (date) => new Date(String(date)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/lists/${row.id}`)}
          >
            Details
          </button>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          <button
            className="btn btn-sm btn-error"
            onClick={() => handleDelete(row)}
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Linked Lists</h1>
        <button className="btn btn-primary" onClick={handleCreate}>
          + Add List
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Node Type</label>
          <select
            className="select"
            value={filters.node_type || ''}
            onChange={(e) => setFilters({ ...filters, node_type: e.target.value as any || undefined })}
          >
            <option value="">All Types</option>
            {NODE_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All Statuses</option>
            {LIST_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        data={lists}
        columns={columns}
        loading={loading}
        error={error || undefined}
        emptyMessage="No lists found"
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingList ? 'Edit List' : 'Create List'}
              </h2>
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    maxLength={100}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Node Type</label>
                  <select
                    className="form-select"
                    value={form.node_type}
                    onChange={(e) => setForm({ ...form, node_type: e.target.value as any })}
                    required
                  >
                    {NODE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Values (comma-separated)</label>
                  <textarea
                    className="form-textarea"
                    value={Array.isArray(form.values) ? form.values.join(', ') : String(form.values)}
                    onChange={(e) => setForm({ ...form, values: e.target.value.split(',').map(v => v.trim()).filter(Boolean) })}
                    required
                    placeholder="1, 2, 3, 4, 5"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={form.description || ''}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    maxLength={500}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : editingList ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}