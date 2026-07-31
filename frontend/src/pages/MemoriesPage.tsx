import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_memories, create_memory, update_memory, delete_memory, clear_memories } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { MemoryResponse, MemoryCreate, MemoryUpdate } from '../types';

export default function MemoriesPage() {
  const navigate = useNavigate();
  const [memories, setMemories] = useState<MemoryResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedMemory, setSelectedMemory] = useState<MemoryResponse | null>(null);
  const [createForm, setCreateForm] = useState<MemoryCreate>({ value: 0 });
  const [editForm, setEditForm] = useState<MemoryUpdate>({});
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    loadMemories();
  }, []);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const loadMemories = async () => {
    setLoading(true);
    try {
      const res = await list_memories();
      setMemories(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    setLoading(true);
    try {
      await create_memory(createForm);
      setToast('Memory saved');
      setShowCreateModal(false);
      setCreateForm({ value: 0 });
      loadMemories();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (mem: MemoryResponse) => {
    setSelectedMemory(mem);
    setEditForm({ name: mem.name || '', value: mem.value });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!selectedMemory) return;
    setLoading(true);
    try {
      await update_memory(selectedMemory.id, editForm);
      setToast('Memory updated');
      setShowEditModal(false);
      setSelectedMemory(null);
      loadMemories();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this memory?')) return;
    setDeleting(id);
    try {
      await delete_memory(id);
      setToast('Memory deleted');
      loadMemories();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Clear all memory values?')) return;
    setLoading(true);
    try {
      await clear_memories();
      setToast('All memories cleared');
      setMemories([]);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleUse = (value: number) => {
    navigate(`/?value=${value}`);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  const columns: Column<MemoryResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (val) => String(val || 'Unnamed')
    },
    { key: 'value_display', header: 'Value' },
    {
      key: 'created_at',
      header: 'Created',
      render: (val) => formatDate(String(val))
    },
    {
      key: 'updated_at',
      header: 'Updated',
      render: (val) => formatDate(String(val))
    }
  ];

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 className="page-title">Memory Storage</h1>
        <div className="actions">
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Memory
          </button>
          <button className="btn btn-danger" onClick={handleClearAll} disabled={loading || memories.length === 0}>
            Clear All
          </button>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading…</div>
        ) : memories.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">💾</div>
            <p>No saved values. Use M+ to save a value.</p>
          </div>
        ) : (
          <DataTable<MemoryResponse>
            data={memories}
            columns={columns}
            actions={(row) => (
              <div className="actions">
                <button className="btn btn-sm btn-primary" onClick={() => handleUse(row.value)}>
                  Use
                </button>
                <button className="btn btn-sm btn-ghost" onClick={() => handleEdit(row)}>
                  ✏️
                </button>
                <button
                  className="btn btn-sm btn-danger"
                  onClick={() => handleDelete(row.id)}
                  disabled={deleting === row.id}
                >
                  {deleting === row.id ? '…' : '🗑'}
                </button>
              </div>
            )}
          />
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Memory</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Value *</label>
              <input
                className="input"
                type="number"
                step="any"
                value={createForm.value}
                onChange={e => setCreateForm(prev => ({ ...prev, value: parseFloat(e.target.value) || 0 }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Name (optional)</label>
              <input
                className="input"
                type="text"
                value={createForm.name || ''}
                onChange={e => setCreateForm(prev => ({ ...prev, name: e.target.value || undefined }))}
                placeholder="e.g., Tax Rate"
              />
            </div>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={loading}>
                {loading ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedMemory && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Memory</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Value *</label>
              <input
                className="input"
                type="number"
                step="any"
                value={editForm.value ?? ''}
                onChange={e => setEditForm(prev => ({ ...prev, value: parseFloat(e.target.value) || 0 }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Name (optional)</label>
              <input
                className="input"
                type="text"
                value={editForm.name || ''}
                onChange={e => setEditForm(prev => ({ ...prev, name: e.target.value || undefined }))}
                placeholder="e.g., Tax Rate"
              />
            </div>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={loading}>
                {loading ? 'Saving…' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}