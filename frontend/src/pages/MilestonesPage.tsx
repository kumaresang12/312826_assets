import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_milestones, list_phases, list_team_members, create_milestone, update_milestone, delete_milestone } from '../api-client';
import type { MilestoneResponse, MilestoneCreate, MilestoneUpdate, MilestoneListParams, MilestoneStatus, MilestonePriority, PhaseResponse, TeamMemberResponse } from '../types';
import { MILESTONE_STATUS_OPTIONS, MILESTONE_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const getStatusColor = (status: MilestoneStatus) => {
  switch (status) {
    case 'pending': return 'pill-gray';
    case 'in_progress': return 'pill-blue';
    case 'completed': return 'pill-green';
    case 'at_risk': return 'pill-red';
    default: return 'pill-gray';
  }
};
const getPriorityColor = (priority: MilestonePriority) => {
  switch (priority) {
    case 'low': return 'pill-gray';
    case 'medium': return 'pill-yellow';
    case 'high': return 'pill-orange';
    case 'critical': return 'pill-red';
    default: return 'pill-gray';
  }
};
export default function MilestonesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [milestones, setMilestones] = useState<MilestoneResponse[]>([]);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<MilestoneResponse | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [filters, setFilters] = useState<MilestoneListParams>({
    search: searchParams.get('search') || '',
    phase_id: searchParams.get('phase_id') || '',
    status: (searchParams.get('status') as MilestoneStatus) || undefined,
    priority: (searchParams.get('priority') as MilestonePriority) || undefined,
    page: Number(searchParams.get('page')) || 1,
    page_size: 20
  });
  const [formData, setFormData] = useState<MilestoneCreate>({
    title: '',
    description: '',
    phase_id: '',
    due_date: '',
    priority: 'medium',
    status: 'pending',
    assignee_id: null,
    acceptance_criteria: ''
  });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadInitialData();
  }, []);
  useEffect(() => {
    loadMilestones();
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.phase_id) params.set('phase_id', filters.phase_id);
    if (filters.status) params.set('status', filters.status);
    if (filters.priority) params.set('priority', filters.priority);
    if (filters.page && filters.page > 1) params.set('page', String(filters.page));
    setSearchParams(params);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadInitialData = async () => {
    try {
      const [phasesData, teamData] = await Promise.all([
        list_phases(),
        list_team_members({ page_size: 100 })
      ]);
      setPhases(phasesData);
      setTeamMembers(teamData.items);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const loadMilestones = async () => {
    setLoading(true);
    setError(null);
    try {
      const cleanFilters: MilestoneListParams = { ...filters };
      if (!cleanFilters.search) delete cleanFilters.search;
      if (!cleanFilters.phase_id) delete cleanFilters.phase_id;
      if (!cleanFilters.status) delete cleanFilters.status;
      if (!cleanFilters.priority) delete cleanFilters.priority;
      const data = await list_milestones(cleanFilters);
      setMilestones(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters({ ...filters, search: value, page: 1 });
    }, 300);
    setDebounce(t);
  };
  const handleCreateMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...formData };
      if (!payload.assignee_id) payload.assignee_id = null;
      await create_milestone(payload);
      setShowCreateModal(false);
      resetForm();
      setToast('Milestone created successfully');
      loadMilestones();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdateMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMilestone) return;
    setSaving(true);
    try {
      const payload: MilestoneUpdate = { ...formData };
      if (!payload.assignee_id) payload.assignee_id = null;
      await update_milestone(editingMilestone.id, payload);
      setEditingMilestone(null);
      resetForm();
      setToast('Milestone updated successfully');
      loadMilestones();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteMilestone = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this milestone?')) return;
    try {
      await delete_milestone(id);
      setToast('Milestone deleted successfully');
      loadMilestones();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (id: string, status: MilestoneStatus) => {
    try {
      await update_milestone(id, { status });
      setMilestones(milestones.map(m => m.id === id ? { ...m, status } : m));
      setStatusDropdown(null);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (milestone: MilestoneResponse) => {
    setEditingMilestone(milestone);
    setFormData({
      title: milestone.title,
      description: milestone.description || '',
      phase_id: milestone.phase_id,
      due_date: milestone.due_date,
      priority: milestone.priority,
      status: milestone.status,
      assignee_id: milestone.assignee_id,
      acceptance_criteria: milestone.acceptance_criteria || ''
    });
  };
  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      phase_id: '',
      due_date: '',
      priority: 'medium',
      status: 'pending',
      assignee_id: null,
      acceptance_criteria: ''
    });
  };
  const columns: Column<MilestoneResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'phase_name', header: 'Phase' },
    { key: 'assignee_name', header: 'Assignee', render: (v) => v || '—' },
    { key: 'due_date', header: 'Due Date', render: (v, row) => <span className={row.is_overdue ? 'overdue' : ''}>{String(v)}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${getPriorityColor(v as MilestonePriority)}`}>{String(v)}</span> },
    {
      key: 'status', header: 'Status', render: (v, row) => (
        <div className="inline-dropdown">
          <span className={`pill ${getStatusColor(v as MilestoneStatus)}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>
            {String(v).replace(/_/g, ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="dropdown-menu">
              {MILESTONE_STATUS_OPTIONS.map(s => (
                <div key={s} className="dropdown-item" onClick={() => handleStatusChange(row.id, s)}>{s.replace(/_/g, ' ')}</div>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon btn-sm" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn btn-icon btn-sm" onClick={() => handleDeleteMilestone(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Milestones</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Milestone</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search milestones..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Phase</label>
          <select className="select" value={filters.phase_id || ''} onChange={e => setFilters({ ...filters, phase_id: e.target.value, page: 1 })}>
            <option value="">All Phases</option>
            {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as MilestoneStatus || undefined, page: 1 })}>
            <option value="">All Statuses</option>
            {MILESTONE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="select" value={filters.priority || ''} onChange={e => setFilters({ ...filters, priority: e.target.value as MilestonePriority || undefined, page: 1 })}>
            <option value="">All Priorities</option>
            {MILESTONE_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="loading">Loading milestones...</div>
      ) : error ? (
        <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>
      ) : (
        <>
          <DataTable<MilestoneResponse> data={milestones} columns={columns} keyField="id" />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
              <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          )}
        </>
      )}
      {(showCreateModal || editingMilestone) && (
        <div className="modal-overlay" onClick={() => { setShowCreateModal(false); setEditingMilestone(null); resetForm(); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editingMilestone ? 'Edit Milestone' : 'Create Milestone'}</div>
              <button className="btn btn-icon" onClick={() => { setShowCreateModal(false); setEditingMilestone(null); resetForm(); }}>✕</button>
            </div>
            <form onSubmit={editingMilestone ? handleUpdateMilestone : handleCreateMilestone}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input className="form-input" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={formData.description || ''} onChange={e => setFormData({ ...formData, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Phase</label>
                  <select className="form-select" value={formData.phase_id} onChange={e => setFormData({ ...formData, phase_id: e.target.value })} required>
                    <option value="">Select Phase</option>
                    {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Due Date</label>
                  <input className="form-input" type="date" value={formData.due_date} onChange={e => setFormData({ ...formData, due_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Priority</label>
                  <select className="form-select" value={formData.priority} onChange={e => setFormData({ ...formData, priority: e.target.value as MilestonePriority })} required>
                    {MILESTONE_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value as MilestoneStatus })}>
                    {MILESTONE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select className="form-select" value={formData.assignee_id || ''} onChange={e => setFormData({ ...formData, assignee_id: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {teamMembers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Acceptance Criteria</label>
                  <textarea className="form-textarea" value={formData.acceptance_criteria || ''} onChange={e => setFormData({ ...formData, acceptance_criteria: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowCreateModal(false); setEditingMilestone(null); resetForm(); }}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}