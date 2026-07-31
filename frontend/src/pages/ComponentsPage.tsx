import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, list_team_members } from '../api-client';
import type { Component, ComponentCreate, ComponentUpdate, ComponentListParams, TeamMember, ComponentStatus, Phase, Complexity } from '../types';
import { COMPONENT_STATUS_OPTIONS, PHASE_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const statusPillClass = (s: ComponentStatus) => {
  switch (s) {
    case 'not_started': return 'pill-gray';
    case 'in_progress': return 'pill-blue';
    case 'in_review': return 'pill-yellow';
    case 'completed': return 'pill-green';
    case 'blocked': return 'pill-red';
  }
};

const complexityPillClass = (c: Complexity) => {
  switch (c) {
    case 'low': return 'pill-green';
    case 'medium': return 'pill-yellow';
    case 'high': return 'pill-red';
  }
};

export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [filters, setFilters] = useState<ComponentListParams>({
    status: (searchParams.get('status') as ComponentStatus) || undefined
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Component | null>(null);
  const [form, setForm] = useState<ComponentCreate>({
    name: '', angular_path: '', status: 'not_started', phase: 'foundation', complexity: 'medium', estimated_hours: 8
  });

  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const res = await list_components(params);
      setItems(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTeam = async () => {
    try {
      const res = await list_team_members({ page_size: 100 });
      setTeamMembers(res.items);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => {
    loadData(filters);
    loadTeam();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300);
    setDebounce(t);
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', angular_path: '', status: 'not_started', phase: 'foundation', complexity: 'medium', estimated_hours: 8 });
    setModalOpen(true);
  };

  const openEdit = (item: Component) => {
    setEditItem(item);
    setForm({
      name: item.name, description: item.description, angular_path: item.angular_path,
      react_path: item.react_path, status: item.status, phase: item.phase,
      complexity: item.complexity, estimated_hours: item.estimated_hours,
      assigned_to: item.assigned_to, notes: item.notes
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_component(editItem.id, form as ComponentUpdate);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        setToast('Component updated');
      } else {
        const created = await create_component(form);
        setItems([created, ...items]);
        setToast('Component created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setItems(items.filter(i => i.id !== id));
      setToast('Component deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (item: Component, status: ComponentStatus) => {
    try {
      const updated = await update_component(item.id, { status });
      setItems(items.map(i => i.id === updated.id ? updated : i));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<Component>[] = [
    { key: 'name', header: 'Name' },
    { key: 'angular_path', header: 'Angular Path' },
    {
      key: 'status', header: 'Status', render: (_, row) => (
        <select
          className={`inline-select pill ${statusPillClass(row.status)}`}
          value={row.status}
          onClick={e => e.stopPropagation()}
          onChange={e => handleStatusChange(row, e.target.value as ComponentStatus)}
        >
          {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      )
    },
    { key: 'phase', header: 'Phase', render: v => <span className="pill pill-blue">{String(v).replace('_', ' ')}</span> },
    { key: 'complexity', header: 'Complexity', render: (_, row) => <span className={`pill ${complexityPillClass(row.complexity)}`}>{row.complexity}</span> },
    { key: 'estimated_hours', header: 'Est. Hours' },
    { key: 'assigned_to_name', header: 'Assigned To', render: v => v || '-' },
    { key: 'test_coverage', header: 'Coverage', render: v => v !== null ? `${v}%` : '-' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div style={{ display: 'flex', gap: '4px' }} onClick={e => e.stopPropagation()}>
          <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          </button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ComponentStatus || undefined }))}>
          <option value="">All Statuses</option>
          {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.phase || ''} onChange={e => setFilters(f => ({ ...f, phase: e.target.value as Phase || undefined }))}>
          <option value="">All Phases</option>
          {PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.assigned_to || ''} onChange={e => setFilters(f => ({ ...f, assigned_to: e.target.value || undefined }))}>
          <option value="">All Assignees</option>
          {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} loading={loading} onRowClick={row => navigate(`/components/${row.id}`)} />
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editItem ? 'Edit Component' : 'Add Component'}</h3>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path <span className="required">*</span></label>
                <input className="form-input" value={form.angular_path} onChange={e => setForm({ ...form, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path || ''} onChange={e => setForm({ ...form, react_path: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status <span className="required">*</span></label>
                <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                  {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phase <span className="required">*</span></label>
                <select className="form-select" value={form.phase} onChange={e => setForm({ ...form, phase: e.target.value as Phase })}>
                  {PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity <span className="required">*</span></label>
                <select className="form-select" value={form.complexity} onChange={e => setForm({ ...form, complexity: e.target.value as Complexity })}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours <span className="required">*</span></label>
                <input className="form-input" type="number" min="1" max="200" value={form.estimated_hours} onChange={e => setForm({ ...form, estimated_hours: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select className="form-select" value={form.assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}