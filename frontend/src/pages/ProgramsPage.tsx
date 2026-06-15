import { useState, useEffect } from 'react';
import { list_programs, create_program, update_program, delete_program, list_departments } from '../api-client';
import type { ProgramResponse, ProgramCreateRequest, ProgramListParams, DepartmentResponse } from '../types';
import { DEGREE_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ProgramsPage() {
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ProgramListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ProgramResponse | null>(null);
  const [form, setForm] = useState<ProgramCreateRequest>({ name: '', code: '', department_id: '', degree_type: 'bachelor', total_credits: 120 });
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [res, depts] = await Promise.all([list_programs(filters), list_departments({ page_size: 100 })]);
      setPrograms(res.items);
      setMeta(res.meta);
      setDepartments(depts.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  const handleCreate = async () => {
    try { await create_program(form); setModalOpen(false); setToast('Program created'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try { await update_program(editItem.id, form); setModalOpen(false); setToast('Program updated'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this program?')) return;
    try { await delete_program(id); setToast('Program deleted'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: ProgramResponse) => {
    setEditItem(item);
    setForm({ name: item.name, code: item.code, department_id: item.department_id, degree_type: item.degree_type, total_credits: item.total_credits, description: item.description || '', duration_years: item.duration_years || undefined, is_active: item.is_active });
    setModalOpen(true);
  };
  const columns: Column<ProgramResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'department_name', header: 'Department' },
    { key: 'degree_type', header: 'Degree', render: v => <span className="status-badge">{String(v)}</span> },
    { key: 'total_credits', header: 'Credits' },
    { key: 'enrolled_count', header: 'Enrolled' },
    { key: 'is_active', header: 'Status', render: v => <span className={`status-badge status-${v ? 'active' : 'inactive'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn btn-sm btn-secondary" onClick={e => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={e => { e.stopPropagation(); handleDelete(row.id); }}>Delete</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Programs</h1><p className="page-subtitle">Manage academic programs</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', code: '', department_id: '', degree_type: 'bachelor', total_credits: 120 }); setModalOpen(true); }}>+ Add Program</button>
      </div>
      <div className="card">
        <div className="filter-bar">
          <input className="form-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
          <select className="form-select" value={filters.department_id || ''} onChange={e => setFilters({ ...filters, department_id: e.target.value, page: 1 })}>
            <option value="">All Departments</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select className="form-select" value={filters.degree_type || ''} onChange={e => setFilters({ ...filters, degree_type: e.target.value as ProgramListParams['degree_type'], page: 1 })}>
            <option value="">All Degrees</option>
            {DEGREE_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <DataTable data={programs} columns={columns} loading={loading} emptyMessage="No programs found." />
        <div className="pagination">
          <div className="pagination-info">Showing {programs.length} of {meta.total_items}</div>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={meta.page <= 1} onClick={() => setFilters({ ...filters, page: meta.page - 1 })}>Previous</button>
            <span className="pagination-btn active">{meta.page}</span>
            <button className="pagination-btn" disabled={meta.page >= meta.total_pages} onClick={() => setFilters({ ...filters, page: meta.page + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editItem ? 'Edit' : 'Add'} Program</h3><button className="modal-close" onClick={() => setModalOpen(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Code *</label><input className="form-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Department *</label>
                  <select className="form-select" value={form.department_id} onChange={e => setForm({ ...form, department_id: e.target.value })}>
                    <option value="">Select Department</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="form-group"><label className="form-label">Degree Type *</label>
                  <select className="form-select" value={form.degree_type} onChange={e => setForm({ ...form, degree_type: e.target.value as ProgramCreateRequest['degree_type'] })}>
                    {DEGREE_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Total Credits *</label><input className="form-input" type="number" value={form.total_credits} onChange={e => setForm({ ...form, total_credits: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label">Duration (Years)</label><input className="form-input" type="number" step="0.5" value={form.duration_years || ''} onChange={e => setForm({ ...form, duration_years: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}