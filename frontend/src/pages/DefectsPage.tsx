import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, list_modules } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, DefectStatus, Severity, ModuleResponse } from '../types';
import { DEFECT_STATUS_OPTIONS, SEVERITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

function getStatusPillClass(status: DefectStatus): string {
  switch (status) {
    case 'open': return 'pill pill-red';
    case 'in_progress': return 'pill pill-blue';
    case 'resolved': return 'pill pill-green';
    case 'closed': return 'pill pill-gray';
    default: return 'pill pill-gray';
  }
}

function getSeverityPillClass(severity: Severity): string {
  switch (severity) {
    case 'low': return 'pill pill-gray';
    case 'medium': return 'pill pill-yellow';
    case 'high': return 'pill pill-orange';
    case 'critical': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
}

export default function DefectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [defects, setDefects] = useState<DefectResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<DefectListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as DefectStatus) || undefined,
    severity: (searchParams.get('severity') as Severity) || undefined,
    module_id: searchParams.get('module_id') || undefined,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editDefect, setEditDefect] = useState<DefectResponse | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', description: '', severity: 'medium', module_id: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [severityDropdown, setSeverityDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async (params: DefectListParams) => {
    setLoading(true);
    try {
      const [defectsRes, modulesRes] = await Promise.all([
        list_defects({ ...params, page, page_size: 20 }),
        list_modules({ page_size: 100 }),
      ]);
      setDefects(defectsRes.items);
      setTotal(defectsRes.total);
      setModules(modulesRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters, page]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined }));
      setPage(1);
    }, 300);
    setDebounce(t);
  };

  const handleFilterChange = (key: keyof DefectListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined };
    setFilters(newFilters);
    setPage(1);
    const sp = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => { if (v) sp.set(k, String(v)); });
    setSearchParams(sp);
  };

  const openCreate = () => {
    setEditDefect(null);
    setForm({ title: '', description: '', severity: 'medium', module_id: modules[0]?.id || '' });
    setModalOpen(true);
  };

  const openEdit = (defect: DefectResponse) => {
    setEditDefect(defect);
    setForm({
      title: defect.title,
      description: defect.description,
      severity: defect.severity,
      module_id: defect.module_id,
      steps_to_reproduce: defect.steps_to_reproduce,
      assignee: defect.assignee,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editDefect) {
        const updateData: DefectUpdate = { ...form };
        await update_defect(editDefect.id, updateData);
        showToast('Defect updated', 'success');
      } else {
        await create_defect(form);
        showToast('Defect created', 'success');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this defect?')) return;
    try {
      await delete_defect(id);
      showToast('Defect deleted', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleStatusChange = async (defect: DefectResponse, newStatus: DefectStatus) => {
    setStatusDropdown(null);
    try {
      await update_defect(defect.id, { status: newStatus });
      setDefects((prev) => prev.map((d) => (d.id === defect.id ? { ...d, status: newStatus } : d)));
      showToast('Status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleSeverityChange = async (defect: DefectResponse, newSeverity: Severity) => {
    setSeverityDropdown(null);
    try {
      await update_defect(defect.id, { severity: newSeverity });
      setDefects((prev) => prev.map((d) => (d.id === defect.id ? { ...d, severity: newSeverity } : d)));
      showToast('Severity updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID', render: (v) => <span style={{ fontFamily: 'monospace' }}>{String(v)}</span> },
    { key: 'title', header: 'Title', render: (v) => <span className="text-truncate">{String(v)}</span> },
    {
      key: 'severity',
      header: 'Severity',
      render: (v, row) => (
        <div style={{ position: 'relative' }}>
          <span className={getSeverityPillClass(v as Severity)} onClick={(e) => { e.stopPropagation(); setSeverityDropdown(severityDropdown === row.id ? null : row.id); }}>
            {String(v)}
          </span>
          {severityDropdown === row.id && (
            <div className="dropdown-menu">
              {SEVERITY_OPTIONS.map((s) => (
                <div key={s} className="dropdown-item" onClick={(e) => { e.stopPropagation(); handleSeverityChange(row, s); }}>
                  {s}
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (v, row) => (
        <div style={{ position: 'relative' }}>
          <span className={getStatusPillClass(v as DefectStatus)} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>
            {String(v).replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="dropdown-menu">
              {DEFECT_STATUS_OPTIONS.map((s) => (
                <div key={s} className="dropdown-item" onClick={(e) => { e.stopPropagation(); handleStatusChange(row, s); }}>
                  {s.replace('_', ' ')}
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    { key: 'module_name', header: 'Module', render: (v) => String(v) },
    { key: 'assignee', header: 'Assignee', render: (v) => String(v ?? '-') },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={openCreate} disabled={modules.length === 0}>+ Add Defect</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search defects..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.severity || ''} onChange={(e) => handleFilterChange('severity', e.target.value)}>
          <option value="">All Severities</option>
          {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.module_id || ''} onChange={(e) => handleFilterChange('module_id', e.target.value)}>
          <option value="">All Modules</option>
          {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<DefectResponse> data={defects} columns={columns} loading={loading} emptyMessage="No defects found." onRowClick={(row) => openEdit(row)} />
        {total > 20 && (
          <div className="pagination">
            <span className="pagination-info">Showing {defects.length} of {total}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page * 20 >= total} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editDefect ? 'Edit Defect' : 'Add Defect'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Description</label>
                  <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Severity</label>
                  <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as Severity })}>
                    {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Module</label>
                  <select className="form-select" value={form.module_id} onChange={(e) => setForm({ ...form, module_id: e.target.value })} required>
                    <option value="">Select a module</option>
                    {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Steps to Reproduce</label>
                  <textarea className="form-textarea" value={form.steps_to_reproduce || ''} onChange={(e) => setForm({ ...form, steps_to_reproduce: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input className="form-input" value={form.assignee || ''} onChange={(e) => setForm({ ...form, assignee: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}