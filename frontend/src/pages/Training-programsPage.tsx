import { useState, useEffect } from 'react';
import { list_training_programs, create_training_program, update_training_program, delete_training_program } from '../api-client';
import type { TrainingProgram, TrainingProgramCreate, TrainingProgramUpdate, TrainingProgramListParams, ComplianceFramework } from '../types';
import { COMPLIANCE_FRAMEWORK_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getFrameworkPill(fw: string): string {
  const map: Record<string, string> = { SOX: 'pill-purple', HIPAA: 'pill-blue', GDPR: 'pill-teal', ISO_27001: 'pill-indigo', OSHA: 'pill-orange' };
  return map[fw] || 'pill-gray';
}
export default function TrainingProgramsPage() {
  const [programs, setPrograms] = useState<TrainingProgram[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TrainingProgramListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TrainingProgram | null>(null);
  const [form, setForm] = useState<TrainingProgramCreate>({ program_code: '', name: '', description: '', compliance_framework: 'SOX', duration_minutes: 60, passing_score: 70, validity_months: 12, is_active: true });
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async (p: TrainingProgramListParams) => {
    setLoading(true);
    try {
      const res = await list_training_programs(p);
      setPrograms(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300));
  };
  const handleCreate = () => {
    setEditItem(null);
    setForm({ program_code: '', name: '', description: '', compliance_framework: 'SOX', duration_minutes: 60, passing_score: 70, validity_months: 12, is_active: true });
    setShowModal(true);
  };
  const handleEdit = (prog: TrainingProgram) => {
    setEditItem(prog);
    setForm({ program_code: prog.program_code, name: prog.name, description: prog.description, compliance_framework: prog.compliance_framework, duration_minutes: prog.duration_minutes, passing_score: prog.passing_score, validity_months: prog.validity_months, is_active: prog.is_active });
    setShowModal(true);
  };
  const handleDelete = async (prog: TrainingProgram) => {
    if (!window.confirm(`Delete program ${prog.name}?`)) return;
    try { await delete_training_program(prog.id); showToast('Program deleted'); loadData(filters); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleToggleActive = async (prog: TrainingProgram) => {
    try {
      await update_training_program(prog.id, { is_active: !prog.is_active });
      showToast(`Program ${!prog.is_active ? 'activated' : 'deactivated'}`);
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleSubmit = async () => {
    try {
      if (editItem) {
        const upd: TrainingProgramUpdate = { name: form.name, description: form.description, duration_minutes: form.duration_minutes, passing_score: form.passing_score, validity_months: form.validity_months, is_active: form.is_active };
        await update_training_program(editItem.id, upd);
        showToast('Program updated');
      } else {
        await create_training_program(form);
        showToast('Program created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const columns: Column<TrainingProgram>[] = [
    { key: 'program_code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'compliance_framework', header: 'Framework', render: v => <span className={`pill ${getFrameworkPill(v as string)}`}>{v}</span> },
    { key: 'duration_minutes', header: 'Duration (min)' },
    { key: 'passing_score', header: 'Pass Score' },
    { key: 'validity_months', header: 'Valid (months)' },
    { key: 'is_active', header: 'Active', render: (v, row) => (
      <label className="switch">
        <input type="checkbox" checked={v as boolean} onChange={() => handleToggleActive(row)} />
        <span className="switch-slider"></span>
      </label>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Training Programs</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Program</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Name or code..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Framework</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, compliance_framework: e.target.value as ComplianceFramework || undefined, page: 1 }))}>
            <option value="">All</option>
            {COMPLIANCE_FRAMEWORK_OPTIONS.map(fw => <option key={fw} value={fw}>{fw}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable<TrainingProgram>
          data={programs}
          columns={columns}
          loading={loading}
          emptyMessage="No training programs found"
          actions={prog => (
            <>
              <button className="btn btn-icon" onClick={() => handleEdit(prog)}>✏️</button>
              <button className="btn btn-icon" onClick={() => handleDelete(prog)}>🗑️</button>
            </>
          )}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editItem ? 'Edit Program' : 'Add Program'}</span>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Program Code <span className="required">*</span></label>
                <input className="form-input" value={form.program_code} onChange={e => setForm({ ...form, program_code: e.target.value })} disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Framework <span className="required">*</span></label>
                <select className="form-select" value={form.compliance_framework} onChange={e => setForm({ ...form, compliance_framework: e.target.value as ComplianceFramework })} disabled={!!editItem}>
                  {COMPLIANCE_FRAMEWORK_OPTIONS.map(fw => <option key={fw} value={fw}>{fw}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Duration (minutes) <span className="required">*</span></label>
                <input className="form-input" type="number" min="1" value={form.duration_minutes} onChange={e => setForm({ ...form, duration_minutes: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Passing Score (0-100) <span className="required">*</span></label>
                <input className="form-input" type="number" min="0" max="100" value={form.passing_score} onChange={e => setForm({ ...form, passing_score: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Validity (months) <span className="required">*</span></label>
                <input className="form-input" type="number" min="1" value={form.validity_months} onChange={e => setForm({ ...form, validity_months: Number(e.target.value) })} />
              </div>
              <div className="form-group form-checkbox">
                <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                <label className="form-label">Active</label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}