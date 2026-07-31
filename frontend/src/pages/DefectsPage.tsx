import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, list_components, list_team_members } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, ComponentResponse, TeamMemberResponse } from '../types';
import { SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function DefectsPage() {
  const navigate = useNavigate();
  const [defects, setDefects] = useState<DefectResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', severity: 'p2', component_id: '' });
  const [sevDropdown, setSevDropdown] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [filters, setFilters] = useState<DefectListParams>({ sort_by: 'created_at', order: 'desc' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: DefectListParams, pg = 1) => {
    setLoading(true);
    try {
      const res = await list_defects({ ...params, page: pg, page_size: 20 });
      setDefects(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadRelated = async () => {
    try {
      const [compRes, teamRes] = await Promise.all([
        list_components({ page_size: 100 }),
        list_team_members({ page_size: 100 })
      ]);
      setComponents(compRes.items);
      setTeamMembers(teamRes.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadRelated();
  }, []);

  useEffect(() => {
    loadData(filters, page);
  }, [filters, page]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value }));
      setPage(1);
    }, 300);
    setDebounce(t);
  };

  const handleFilterChange = (key: keyof DefectListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined }));
    setPage(1);
  };

  const handleSort = (key: keyof DefectResponse) => {
    if (['created_at', 'severity', 'title'].includes(String(key))) {
      setFilters(f => ({
        ...f,
        sort_by: key as DefectListParams['sort_by'],
        order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc'
      }));
    }
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', severity: 'p2', component_id: components[0]?.id || '' });
    setModalOpen(true);
  };

  const openEdit = (item: DefectResponse) => {
    setEditItem(item);
    setForm({
      title: item.title,
      description: item.description,
      severity: item.severity,
      component_id: item.component_id,
      assignee_id: item.assignee_id,
      steps_to_reproduce: item.steps_to_reproduce,
      expected_behavior: item.expected_behavior,
      actual_behavior: item.actual_behavior
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updateData: DefectUpdate = { ...form, status: editItem.status, resolution_notes: editItem.resolution_notes };
        await update_defect(editItem.id, updateData);
        setToast('Defect updated');
      } else {
        await create_defect(form);
        setToast('Defect created');
      }
      setModalOpen(false);
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this defect?')) return;
    try {
      await delete_defect(id);
      setToast('Defect deleted');
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleSeverityChange = async (id: string, severity: DefectResponse['severity']) => {
    try {
      await update_defect(id, { severity });
      setDefects(prev => prev.map(d => d.id === id ? { ...d, severity } : d));
      setSevDropdown(null);
      setToast('Severity updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (id: string, status: DefectResponse['status']) => {
    try {
      await update_defect(id, { status });
      setDefects(prev => prev.map(d => d.id === id ? { ...d, status } : d));
      setStatusDropdown(null);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const sevClass = (s: string) => {
    const map: Record<string, string> = { p0: 'red', p1: 'orange', p2: 'yellow', p3: 'gray' };
    return `pill pill-${map[s] || 'gray'}`;
  };

  const statusClass = (s: string) => {
    const map: Record<string, string> = { open: 'red', investigating: 'orange', in_progress: 'blue', resolved: 'green', closed: 'gray' };
    return `pill pill-${map[s] || 'gray'}`;
  };

  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: '#' },
    { key: 'title', header: 'Title' },
    {
      key: 'severity', header: 'Severity', render: (_, row) => (
        <div className="inline-dropdown">
          <span className={sevClass(row.severity)} onClick={() => setSevDropdown(sevDropdown === row.id ? null : row.id)}>{row.severity.toUpperCase()}</span>
          {sevDropdown === row.id && (
            <div className="inline-dropdown-menu">
              {SEVERITY_OPTIONS.map(s => <div key={s} className="inline-dropdown-item" onClick={() => handleSeverityChange(row.id, s)}>{s.toUpperCase()}</div>)}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'status', header: 'Status', render: (_, row) => (
        <div className="inline-dropdown">
          <span className={statusClass(row.status)} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>{row.status.replace('_', ' ')}</span>
          {statusDropdown === row.id && (
            <div className="inline-dropdown-menu">
              {DEFECT_STATUS_OPTIONS.map(s => <div key={s} className="inline-dropdown-item" onClick={() => handleStatusChange(row.id, s)}>{s.replace('_', ' ')}</div>)}
            </div>
          )}
        </div>
      )
    },
    { key: 'component_name', header: 'Component' },
    { key: 'assignee_name', header: 'Assignee', render: v => v || '-' },
    { key: 'created_at', header: 'Created', render: v => new Date(v as string).toLocaleDateString() },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => navigate(`/defects/${row.id}`)}>👁</button>
          <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Defect</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" type="text" placeholder="Search..." defaultValue={filters.search} onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.severity || ''} onChange={e => handleFilterChange('severity', e.target.value)}>
          <option value="">All Severity</option>
          {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.component_id || ''} onChange={e => handleFilterChange('component_id', e.target.value)}>
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-select" value={filters.assignee_id || ''} onChange={e => handleFilterChange('assignee_id', e.target.value)}>
          <option value="">All Assignees</option>
          {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div>Loading...</div>
      ) : defects.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🐛</div>
          <p>No defects found</p>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Defect</button>
        </div>
      ) : (
        <>
          <div className="card">
            <DataTable data={defects} columns={columns} onSort={handleSort} sortBy={filters.sort_by as keyof DefectResponse} sortOrder={filters.order} />
          </div>
          <div className="pagination">
            <button className="page-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = Math.max(1, Math.min(totalPages - 4, page - 2)) + i;
              return <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>;
            })}
            <button className="page-btn" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editItem ? 'Edit Defect' : 'Add Defect'}</span>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-select" value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value as DefectCreate['severity'] }))}>
                  {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Component</label>
                <select className="form-select" value={form.component_id} onChange={e => setForm(f => ({ ...f, component_id: e.target.value }))}>
                  <option value="">Select component</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={form.assignee_id || ''} onChange={e => setForm(f => ({ ...f, assignee_id: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Steps to Reproduce</label>
                <textarea className="form-textarea" value={form.steps_to_reproduce || ''} onChange={e => setForm(f => ({ ...f, steps_to_reproduce: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Expected Behavior</label>
                <textarea className="form-textarea" value={form.expected_behavior || ''} onChange={e => setForm(f => ({ ...f, expected_behavior: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Behavior</label>
                <textarea className="form-textarea" value={form.actual_behavior || ''} onChange={e => setForm(f => ({ ...f, actual_behavior: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}