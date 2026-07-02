import { useState, useEffect } from 'react';
import { list_worklist_items, create_worklist_item, update_worklist_item, delete_worklist_item, list_agents } from '../api-client';
import { WORKLIST_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import type { WorklistItemResponse, WorklistItemCreateRequest, WorklistItemUpdateRequest, WorklistItemListParams, AgentResponse, WorklistStatus, Priority } from '../types';
import DataTable, { Column } from '../components/DataTable';

type FormState = (WorklistItemCreateRequest & Partial<WorklistItemUpdateRequest>) | WorklistItemUpdateRequest;

export default function WorklistPage() {
  const [items, setItems] = useState<WorklistItemResponse[]>([]);
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<WorklistItemListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<WorklistItemResponse | null>(null);
  const [form, setForm] = useState<FormState>({ title: '', agent_id: '', priority: 'medium' });

  const loadData = async (params: WorklistItemListParams) => {
    setLoading(true);
    try {
      const [workRes, agentRes] = await Promise.all([
        list_worklist_items({ ...params, page }),
        list_agents({ page_size: 100 })
      ]);
      setItems(workRes.items);
      setTotalPages(workRes.total_pages);
      setAgents(agentRes.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters, page]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openCreateModal = () => {
    setEditItem(null);
    setForm({ title: '', agent_id: agents[0]?.id || '', priority: 'medium', description: '', due_date: '' });
    setShowModal(true);
  };

  const openEditModal = (item: WorklistItemResponse) => {
    setEditItem(item);
    setForm({ title: item.title, description: item.description || '', status: item.status, priority: item.priority, due_date: item.due_date || '' });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    if (!form.title) { setToast('Title is required'); return; }
    try {
      if (editItem) {
        await update_worklist_item(editItem.id, form as WorklistItemUpdateRequest);
        setToast('Task updated');
      } else {
        if (!('agent_id' in form) || !form.agent_id) { setToast('Agent is required'); return; }
        await create_worklist_item(form as WorklistItemCreateRequest);
        setToast('Task created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_worklist_item(id);
      setItems(items.filter(i => i.id !== id));
      setToast('Task deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (item: WorklistItemResponse, newStatus: WorklistStatus) => {
    try {
      await update_worklist_item(item.id, { status: newStatus });
      setItems(items.map(i => i.id === item.id ? { ...i, status: newStatus } : i));
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPill = (s: WorklistStatus) => {
    const map: Record<WorklistStatus, string> = { pending: 'pill-yellow', in_progress: 'pill-blue', completed: 'pill-green', failed: 'pill-red' };
    return <span className={`pill ${map[s]}`}>{s.replace('_', ' ')}</span>;
  };

  const getPriorityPill = (p: Priority) => {
    const map: Record<Priority, string> = { low: 'pill-gray', medium: 'pill-yellow', high: 'pill-red' };
    return <span className={`pill ${map[p]}`}>{p}</span>;
  };

  const columns: Column<WorklistItemResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'agent_name', header: 'Agent' },
    { key: 'priority', header: 'Priority', render: v => getPriorityPill(v as Priority) },
    {
      key: 'status', header: 'Status', render: (v, row) => (
        <select value={v as string} onChange={e => handleStatusChange(row, e.target.value as WorklistStatus)} onClick={e => e.stopPropagation()} style={{ padding: '0.25rem 0.5rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '0.75rem' }}>
          {WORKLIST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      )
    },
    { key: 'due_date', header: 'Due Date', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    {
      key: 'is_overdue', header: 'Overdue', render: (_, row) => row.is_overdue ? (
        <span className="overdue">⚠️ Overdue</span>
      ) : '-'
    },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell">
          <button className="action-btn" onClick={e => { e.stopPropagation(); openEditModal(row); }}>✏️</button>
          <button className="action-btn danger" onClick={e => handleDelete(row.id, e)}>🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 className="page-title">Worklist</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Task</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.status || ''} onChange={e => { setFilters({ ...filters, status: e.target.value as WorklistStatus || undefined }); setPage(1); }}>
            <option value="">All Statuses</option>
            {WORKLIST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Priority</label>
          <select value={filters.priority || ''} onChange={e => { setFilters({ ...filters, priority: e.target.value as Priority || undefined }); setPage(1); }}>
            <option value="">All Priorities</option>
            {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Agent</label>
          <select value={filters.agent_id || ''} onChange={e => { setFilters({ ...filters, agent_id: e.target.value || undefined }); setPage(1); }}>
            <option value="">All Agents</option>
            {agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div>Loading tasks...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <p>No tasks found.</p>
            <button className="btn btn-primary" onClick={openCreateModal}>Create Your First Task</button>
          </div>
        ) : (
          <DataTable<WorklistItemResponse> data={items} columns={columns} onRowClick={row => openEditModal(row)} />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Task' : 'New Task'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input className="form-input" value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            {!editItem && (
              <div className="form-group">
                <label className="form-label">Agent *</label>
                <select className="form-select" value={'agent_id' in form ? form.agent_id : ''} onChange={e => setForm({ ...form, agent_id: e.target.value })}>
                  <option value="">Select Agent</option>
                  {agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
            )}
            {editItem && (
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as WorklistStatus })}>
                  {WORKLIST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-select" value={form.priority || 'medium'} onChange={e => setForm({ ...form, priority: e.target.value as Priority })}>
                {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input className="form-input" type="datetime-local" value={form.due_date ? form.due_date.slice(0, 16) : ''} onChange={e => setForm({ ...form, due_date: e.target.value ? new Date(e.target.value).toISOString() : undefined })} />
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}