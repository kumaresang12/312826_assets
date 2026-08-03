import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module, list_team_members } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, TeamMemberResponse, ModuleStatus, ModulePhase, RiskLevel } from '../types';
import { MODULE_STATUS_OPTIONS, MODULE_PHASE_OPTIONS, RISK_LEVEL_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

export default function ModulesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ModuleListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ModuleStatus) || undefined,
    phase: (searchParams.get('phase') as ModulePhase) || undefined,
    risk_level: (searchParams.get('risk_level') as RiskLevel) || undefined,
  });
  const [showModal, setShowModal] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleResponse | null>(null);
  const [form, setForm] = useState<ModuleCreate>({
    name: '',
    description: '',
    phase: 'phase_1',
    status: 'not_started',
    risk_level: 'low',
    progress_percent: 0,
    target_date: '',
    assigned_member_id: null,
    notes: '',
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: ModuleListParams) => {
    try {
      setLoading(true);
      const data = await list_modules(params);
      setModules(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTeamMembers = async () => {
    try {
      const data = await list_team_members({ page_size: 100 });
      setTeamMembers(data.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData(filters);
    loadTeamMembers();
  }, [filters.status, filters.phase, filters.risk_level]);

  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      loadData(filters);
    }, 300);
    setDebounce(timeout);
    return () => clearTimeout(timeout);
  }, [filters.search]);

  const handleCreate = async () => {
    try {
      const created = await create_module(form);
      setModules([...modules, created]);
      setShowModal(false);
      resetForm();
      setToast('Module created successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleUpdate = async () => {
    if (!editingModule) return;
    try {
      const updated = await update_module(editingModule.id, form as ModuleUpdate);
      setModules(modules.map((m) => (m.id === updated.id ? updated : m)));
      setShowModal(false);
      setEditingModule(null);
      resetForm();
      setToast('Module updated successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this module?')) return;
    try {
      await delete_module(id);
      setModules(modules.filter((m) => m.id !== id));
      setToast('Module deleted successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const openEditModal = (module: ModuleResponse) => {
    setEditingModule(module);
    setForm({
      name: module.name,
      description: module.description || '',
      phase: module.phase,
      status: module.status,
      risk_level: module.risk_level,
      progress_percent: module.progress_percent,
      target_date: module.target_date || '',
      assigned_member_id: module.assigned_member_id,
      notes: module.notes || '',
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setForm({
      name: '',
      description: '',
      phase: 'phase_1',
      status: 'not_started',
      risk_level: 'low',
      progress_percent: 0,
      target_date: '',
      assigned_member_id: null,
      notes: '',
    });
  };

  const getStatusPill = (status: ModuleStatus) => {
    const colors: Record<ModuleStatus, string> = {
      not_started: 'pill-gray',
      in_progress: 'pill-blue',
      testing: 'pill-yellow',
      completed: 'pill-green',
      blocked: 'pill-red',
    };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };

  const getPhasePill = (phase: ModulePhase) => {
    const colors: Record<ModulePhase, string> = {
      phase_1: 'pill-purple',
      phase_2: 'pill-blue',
      phase_3: 'pill-teal',
      phase_4: 'pill-green',
    };
    return <span className={`pill ${colors[phase]}`}>{phase.replace('_', ' ')}</span>;
  };

  const getRiskPill = (risk: RiskLevel) => {
    const colors: Record<RiskLevel, string> = {
      low: 'pill-green',
      medium: 'pill-yellow',
      high: 'pill-red',
    };
    return <span className={`pill ${colors[risk]}`}>{risk}</span>;
  };

  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phase', header: 'Phase', render: (v) => getPhasePill(v as ModulePhase) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ModuleStatus) },
    { key: 'risk_level', header: 'Risk', render: (v) => getRiskPill(v as RiskLevel) },
    {
      key: 'progress_percent',
      header: 'Progress',
      render: (v) => (
        <div>
          <div className="progress-bar" style={{ width: '80px' }}>
            <div className="progress-fill" style={{ width: `${v}%` }} />
          </div>
          <div className="progress-text">{v}%</div>
        </div>
      ),
    },
    { key: 'assigned_member_name', header: 'Assigned To', render: (v) => v || '-' },
    { key: 'target_date', header: 'Target Date', render: (v) => v || '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon" onClick={() => navigate(`/modules/${row.id}`)} title="View">👁️</button>
          <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditingModule(null); setShowModal(true); }}>
          + Add Module
        </button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search modules..."
          value={filters.search || ''}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: (e.target.value as ModuleStatus) || undefined })}
        >
          <option value="">All Status</option>
          {MODULE_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.phase || ''}
          onChange={(e) => setFilters({ ...filters, phase: (e.target.value as ModulePhase) || undefined })}
        >
          <option value="">All Phases</option>
          {MODULE_PHASE_OPTIONS.map((p) => (
            <option key={p} value={p}>{p.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.risk_level || ''}
          onChange={(e) => setFilters({ ...filters, risk_level: (e.target.value as RiskLevel) || undefined })}
        >
          <option value="">All Risk Levels</option>
          {RISK_LEVEL_OPTIONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? (
        <div className="loading">Loading...</div>
      ) : modules.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-title">No modules found</div>
          <p>Create your first module to get started</p>
          <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowModal(true)}>
            + Add Module
          </button>
        </div>
      ) : (
        <DataTable<ModuleResponse> data={modules} columns={columns} keyField="id" />
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingModule ? 'Edit Module' : 'Create Module'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Phase</label>
                <select className="form-select" value={form.phase} onChange={(e) => setForm({ ...form, phase: e.target.value as ModulePhase })}>
                  {MODULE_PHASE_OPTIONS.map((p) => (
                    <option key={p} value={p}>{p.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ModuleStatus })}>
                  {MODULE_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Risk Level</label>
                <select className="form-select" value={form.risk_level} onChange={(e) => setForm({ ...form, risk_level: e.target.value as RiskLevel })}>
                  {RISK_LEVEL_OPTIONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress ({form.progress_percent}%)</label>
                <input type="range" min="0" max="100" value={form.progress_percent} onChange={(e) => setForm({ ...form, progress_percent: Number(e.target.value) })} style={{ width: '100%' }} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input type="date" className="form-input" value={form.target_date} onChange={(e) => setForm({ ...form, target_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select className="form-select" value={form.assigned_member_id || ''} onChange={(e) => setForm({ ...form, assigned_member_id: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {teamMembers.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingModule ? handleUpdate : handleCreate}>
                {editingModule ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}