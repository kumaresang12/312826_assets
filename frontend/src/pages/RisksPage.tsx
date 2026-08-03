import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_risks, create_risk, update_risk, delete_risk, list_modules, list_team_members } from '../api-client';
import type { RiskResponse, RiskCreate, RiskUpdate, RiskListParams, ModuleResponse, TeamMemberResponse } from '../types';
import { RISK_SEVERITY_OPTIONS, RISK_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function RisksPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [risks, setRisks] = useState<RiskResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<RiskListParams>({
    search: '',
    severity: (searchParams.get('severity') as RiskListParams['severity']) || undefined,
    status: (searchParams.get('status') as RiskListParams['status']) || undefined,
    module_id: searchParams.get('module_id') || undefined,
    sort_by: 'created_at',
    order: 'desc',
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editingRisk, setEditingRisk] = useState<RiskResponse | null>(null);
  const [form, setForm] = useState<RiskCreate>({
    title: '',
    description: '',
    severity: 'medium',
    status: 'identified',
  });
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadRisks = async (params: RiskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_risks(params);
      setRisks(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadModules = async () => {
    try {
      const data = await list_modules({ page_size: 100 });
      setModules(data.items);
    } catch (e) {
      console.error(e);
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
    loadRisks(filters);
  }, [filters]);

  useEffect(() => {
    loadModules();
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
    setEditingRisk(null);
    setForm({
      title: '',
      description: '',
      severity: 'medium',
      status: 'identified',
    });
    setShowModal(true);
  };

  const openEditModal = (risk: RiskResponse) => {
    setEditingRisk(risk);
    setForm({
      title: risk.title,
      description: risk.description || '',
      severity: risk.severity,
      status: risk.status,
      mitigation_plan: risk.mitigation_plan,
      module_id: risk.module_id,
      owner_member_id: risk.owner_member_id,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRisk) {
        const updated = await update_risk(editingRisk.id, form as RiskUpdate);
        setRisks((r) => r.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Risk updated');
      } else {
        const created = await create_risk(form);
        setRisks((r) => [...r, created]);
        setToast('Risk created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (risk: RiskResponse) => {
    if (!window.confirm(`Delete risk "${risk.title}"?`)) return;
    try {
      await delete_risk(risk.id);
      setRisks((r) => r.filter((x) => x.id !== risk.id));
      setToast('Risk deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getSeverityPillClass = (severity: string) => {
    const map: Record<string, string> = {
      low: 'pill-green',
      medium: 'pill-yellow',
      high: 'pill-orange',
      critical: 'pill-red',
    };
    return map[severity] || 'pill-gray';
  };

  const getStatusPillClass = (status: string) => {
    const map: Record<string, string> = {
      identified: 'pill-blue',
      mitigating: 'pill-yellow',
      resolved: 'pill-green',
      accepted: 'pill-gray',
    };
    return map[status] || 'pill-gray';
  };

  const columns: Column<RiskResponse>[] = [
    { key: 'title', header: 'Title' },
    {
      key: 'severity',
      header: 'Severity',
      render: (v) => <span className={`pill ${getSeverityPillClass(String(v))}`}>{String(v)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <span className={`pill ${getStatusPillClass(String(v))}`}>{String(v)}</span>,
    },
    { key: 'module_name', header: 'Module', render: (v) => v || '-' },
    { key: 'owner_name', header: 'Owner', render: (v) => v || '-' },
    {
      key: 'created_at',
      header: 'Created',
      render: (v) => new Date(String(v)).toLocaleDateString(),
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
        <h1 className="page-title">Risks</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Risk</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="search-input"
          placeholder="Search risks..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.severity || ''}
          onChange={(e) => setFilters((f) => ({ ...f, severity: e.target.value as RiskListParams['severity'] || undefined, page: 1 }))}
        >
          <option value="">All Severities</option>
          {RISK_SEVERITY_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as RiskListParams['status'] || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {RISK_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.module_id || ''}
          onChange={(e) => setFilters((f) => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Modules</option>
          {modules.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading">Loading risks...</div>
      ) : risks.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <p className="empty-state-text">No risks found.</p>
            <button className="btn btn-primary" onClick={openCreateModal}>Add Risk</button>
          </div>
        </div>
      ) : (
        <div className="card">
          <DataTable<RiskResponse>
            data={risks}
            columns={columns}
            onRowClick={(row) => navigate(`/risks/${row.id}`)}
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
              <h2 className="modal-title">{editingRisk ? 'Edit Risk' : 'Add Risk'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Severity <span className="required">*</span></label>
                  <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as RiskCreate['severity'] })} required>
                    {RISK_SEVERITY_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as RiskCreate['status'] })} required>
                    {RISK_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Mitigation Plan</label>
                  <textarea className="form-textarea" value={form.mitigation_plan || ''} onChange={(e) => setForm({ ...form, mitigation_plan: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Module</label>
                  <select className="form-select" value={form.module_id || ''} onChange={(e) => setForm({ ...form, module_id: e.target.value || null })}>
                    <option value="">None</option>
                    {modules.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Owner</label>
                  <select className="form-select" value={form.owner_member_id || ''} onChange={(e) => setForm({ ...form, owner_member_id: e.target.value || null })}>
                    <option value="">None</option>
                    {teamMembers.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingRisk ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}