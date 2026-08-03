import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module, list_team_members } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, TeamMemberResponse } from '../types';
import { MODULE_STATUS_OPTIONS, PHASE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ModulesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ModuleListParams>({
    search: '',
    status: (searchParams.get('status') as ModuleListParams['status']) || undefined,
    phase: searchParams.get('phase') ? Number(searchParams.get('phase')) : undefined,
    sort_by: 'name',
    order: 'asc',
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleResponse | null>(null);
  const [form, setForm] = useState<ModuleCreate>({
    name: '',
    description: '',
    phase: 0,
    status: 'not_started',
    progress_percent: 0,
    rollout_percent: 0,
    test_coverage_percent: 0,
  });
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadModules = async (params: ModuleListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_modules(params);
      setModules(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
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
    loadModules(filters);
  }, [filters]);

  useEffect(() => {
    loadTeamMembers();
  }, []);

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleSort = (key: string) => {
    setFilters((f) => ({
      ...f,
      sort_by: key,
      order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters((f) => ({ ...f, page: newPage }));
  };

  const openCreateModal = () => {
    setEditingModule(null);
    setForm({
      name: '',
      description: '',
      phase: 0,
      status: 'not_started',
      progress_percent: 0,
      rollout_percent: 0,
      test_coverage_percent: 0,
    });
    setShowModal(true);
  };

  const openEditModal = (mod: ModuleResponse) => {
    setEditingModule(mod);
    setForm({
      name: mod.name,
      description: mod.description || '',
      phase: mod.phase,
      status: mod.status,
      progress_percent: mod.progress_percent,
      rollout_percent: mod.rollout_percent,
      target_start_week: mod.target_start_week || undefined,
      target_end_week: mod.target_end_week || undefined,
      assigned_member_id: mod.assigned_member_id,
      test_coverage_percent: mod.test_coverage_percent,
      bundle_size_kb: mod.bundle_size_kb,
      lighthouse_score: mod.lighthouse_score,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingModule) {
        const updated = await update_module(editingModule.id, form as ModuleUpdate);
        setModules((m) => m.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Module updated');
      } else {
        const created = await create_module(form);
        setModules((m) => [...m, created]);
        setToast('Module created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (mod: ModuleResponse) => {
    if (!window.confirm(`Delete module "${mod.name}"?`)) return;
    try {
      await delete_module(mod.id);
      setModules((m) => m.filter((x) => x.id !== mod.id));
      setToast('Module deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPillClass = (status: string) => {
    const map: Record<string, string> = {
      not_started: 'pill-gray',
      in_progress: 'pill-blue',
      testing: 'pill-yellow',
      completed: 'pill-green',
      rolled_back: 'pill-red',
    };
    return map[status] || 'pill-gray';
  };

  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phase', header: 'Phase', render: (v) => `Phase ${v}` },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <span className={`pill ${getStatusPillClass(String(v))}`}>{String(v).replace('_', ' ')}</span>,
    },
    {
      key: 'progress_percent',
      header: 'Progress',
      render: (v) => (
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${v}%` }} />
        </div>
      ),
    },
    {
      key: 'rollout_percent',
      header: 'Rollout',
      render: (v) => (
        <div className="progress-bar">
          <div className="progress-fill success" style={{ width: `${v}%` }} />
        </div>
      ),
    },
    { key: 'assigned_member_name', header: 'Assigned To', render: (v) => v || '-' },
    {
      key: 'test_coverage_percent',
      header: 'Test Coverage',
      render: (v) => (
        <span className={Number(v) < 85 ? 'warning' : ''}>{v}%</span>
      ),
    },
    {
      key: 'lighthouse_score',
      header: 'Lighthouse',
      render: (v) => (v !== null ? <span className={Number(v) < 85 ? 'warning' : ''}>{v}</span> : '-'),
    },
  ];

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Module</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="search-input"
          placeholder="Search modules..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as ModuleListParams['status'] || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {MODULE_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.phase ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, phase: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}
        >
          <option value="">All Phases</option>
          {PHASE_OPTIONS.map((p) => (
            <option key={p} value={p}>Phase {p}</option>
          ))}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading">Loading modules...</div>
      ) : modules.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <p className="empty-state-text">No modules found.</p>
            <button className="btn btn-primary" onClick={openCreateModal}>Add Module</button>
          </div>
        </div>
      ) : (
        <div className="card">
          <DataTable<ModuleResponse>
            data={modules}
            columns={columns}
            onRowClick={(row) => navigate(`/modules/${row.id}`)}
            sortBy={filters.sort_by}
            order={filters.order}
            onSort={handleSort}
            renderActions={(row) => (
              <>
                <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </>
            )}
          />
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => handlePageChange(page - 1)}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} items)</span>
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingModule ? 'Edit Module' : 'Add Module'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phase <span className="required">*</span></label>
                  <select className="form-select" value={form.phase} onChange={(e) => setForm({ ...form, phase: Number(e.target.value) })} required>
                    {PHASE_OPTIONS.map((p) => (
                      <option key={p} value={p}>Phase {p}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ModuleCreate['status'] })} required>
                    {MODULE_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Progress %</label>
                  <input type="number" className="form-input" min="0" max="100" value={form.progress_percent || 0} onChange={(e) => setForm({ ...form, progress_percent: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Rollout %</label>
                  <input type="number" className="form-input" min="0" max="100" value={form.rollout_percent || 0} onChange={(e) => setForm({ ...form, rollout_percent: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Start Week</label>
                  <input type="number" className="form-input" min="1" max="42" value={form.target_start_week || ''} onChange={(e) => setForm({ ...form, target_start_week: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target End Week</label>
                  <input type="number" className="form-input" min="1" max="42" value={form.target_end_week || ''} onChange={(e) => setForm({ ...form, target_end_week: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned Member</label>
                  <select className="form-select" value={form.assigned_member_id || ''} onChange={(e) => setForm({ ...form, assigned_member_id: e.target.value || null })}>
                    <option value="">None</option>
                    {teamMembers.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Test Coverage %</label>
                  <input type="number" className="form-input" min="0" max="100" value={form.test_coverage_percent || 0} onChange={(e) => setForm({ ...form, test_coverage_percent: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Bundle Size (KB)</label>
                  <input type="number" className="form-input" min="0" value={form.bundle_size_kb || ''} onChange={(e) => setForm({ ...form, bundle_size_kb: e.target.value ? Number(e.target.value) : null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Lighthouse Score</label>
                  <input type="number" className="form-input" min="0" max="100" value={form.lighthouse_score || ''} onChange={(e) => setForm({ ...form, lighthouse_score: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingModule ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}