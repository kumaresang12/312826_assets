import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { list_defects, create_defect, update_defect, delete_defect, list_components } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, DefectSeverity, DefectStatus, ComponentResponse } from '../types';
import { DEFECT_SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
const severityPillClass = (severity: DefectSeverity): string => {
  const map: Record<DefectSeverity, string> = { critical: 'pill-red', high: 'pill-orange', medium: 'pill-yellow', low: 'pill-gray' };
  return map[severity] || 'pill-gray';
};
const statusPillClass = (status: DefectStatus): string => {
  const map: Record<DefectStatus, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray' };
  return map[status] || 'pill-gray';
};
export default function DefectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [defects, setDefects] = useState<DefectResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [filters, setFilters] = useState<DefectListParams>({
    search: searchParams.get('search') || undefined,
    component_id: searchParams.get('component_id') || undefined,
    severity: (searchParams.get('severity') as DefectSeverity) || undefined,
    status: (searchParams.get('status') as DefectStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [form, setForm] = useState<DefectCreate>({
    title: '',
    description: '',
    severity: 'medium',
    component_id: '',
    status: 'open',
    resolution_notes: '',
  });
  const loadData = async (params: DefectListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_defects(params);
      setDefects(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadComponents();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleFilterChange = (key: keyof DefectListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined, page: 1 };
    setFilters(newFilters);
    const params: Record<string, string> = {};
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v && k !== 'page' && k !== 'page_size') params[k] = String(v);
    });
    setSearchParams(params);
  };
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      handleFilterChange('search', value);
    }, 300);
    setDebounceTimer(timer);
  };
  const openCreateModal = () => {
    setEditItem(null);
    setForm({
      title: '',
      description: '',
      severity: 'medium',
      component_id: components.length > 0 ? components[0].id : '',
      status: 'open',
      resolution_notes: '',
    });
    setModalOpen(true);
  };
  const openEditModal = (defect: DefectResponse) => {
    setEditItem(defect);
    setForm({
      title: defect.title,
      description: defect.description,
      severity: defect.severity,
      component_id: defect.component_id,
      status: defect.status,
      resolution_notes: defect.resolution_notes || '',
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updateData: DefectUpdate = { ...form };
        const updated = await update_defect(editItem.id, updateData);
        setDefects(defects.map((d) => (d.id === updated.id ? updated : d)));
        setToast('Defect updated successfully');
      } else {
        const created = await create_defect(form);
        setDefects([...defects, created]);
        setTotal(total + 1);
        setToast('Defect created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this defect?')) return;
    try {
      await delete_defect(id);
      setDefects(defects.filter((d) => d.id !== id));
      setTotal(total - 1);
      setToast('Defect deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString();
  };
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    {
      key: 'severity',
      header: 'Severity',
      render: (val) => <span className={`pill ${severityPillClass(val as DefectSeverity)}`}>{val}</span>,
    },
    { key: 'component_name', header: 'Component' },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={`pill ${statusPillClass(val as DefectStatus)}`}>{String(val).replace('_', ' ')}</span>,
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (val) => formatDate(val as string),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Defect</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search defects..." defaultValue={filters.search || ''} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select className="filter-select" value={filters.component_id || ''} onChange={(e) => handleFilterChange('component_id', e.target.value)}>
            <option value="">All Components</option>
            {components.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Severity</label>
          <select className="filter-select" value={filters.severity || ''} onChange={(e) => handleFilterChange('severity', e.target.value)}>
            <option value="">All Severities</option>
            {DEFECT_SEVERITY_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All Statuses</option>
            {DEFECT_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable
          data={defects}
          columns={columns}
          loading={loading}
          emptyMessage="No defects found"
          emptyAction={<button className="btn btn-primary" onClick={openCreateModal}>Report your first defect</button>}
        />
        {total > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {defects.length} of {total}</span>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Defect' : 'Create Defect'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={200} />
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={2000} />
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as DefectSeverity })}>
                  {DEFECT_SEVERITY_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Component</label>
                <select className="form-select" value={form.component_id} onChange={(e) => setForm({ ...form, component_id: e.target.value })}>
                  <option value="">Select a component</option>
                  {components.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as DefectStatus })}>
                  {DEFECT_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={form.resolution_notes} onChange={(e) => setForm({ ...form, resolution_notes: e.target.value })} maxLength={1000} />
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