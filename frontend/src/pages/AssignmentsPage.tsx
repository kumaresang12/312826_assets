import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_assignments, create_assignment, update_assignment, delete_assignment, list_employees, list_training_programs } from '../api-client';
import type { Assignment, AssignmentCreate, AssignmentUpdate, AssignmentListParams, AssignmentStatus, ComplianceFramework, Employee, TrainingProgram } from '../types';
import { ASSIGNMENT_STATUS_OPTIONS, COMPLIANCE_FRAMEWORK_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPill(status: AssignmentStatus): string {
  const map: Record<AssignmentStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', overdue: 'pill-red' };
  return map[status] || 'pill-gray';
}
function getFrameworkPill(fw: string): string {
  const map: Record<string, string> = { SOX: 'pill-purple', HIPAA: 'pill-blue', GDPR: 'pill-teal', ISO_27001: 'pill-indigo', OSHA: 'pill-orange' };
  return map[fw] || 'pill-gray';
}
export default function AssignmentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AssignmentListParams>(() => {
    const initial: AssignmentListParams = { page: 1, page_size: 20 };
    const status = searchParams.get('status');
    const framework = searchParams.get('compliance_framework');
    if (status) initial.status = status as AssignmentStatus;
    if (framework) initial.compliance_framework = framework as ComplianceFramework;
    return initial;
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Assignment | null>(null);
  const [form, setForm] = useState<AssignmentCreate>({ employee_id: '', program_id: '', due_date: '' });
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [programs, setPrograms] = useState<TrainingProgram[]>([]);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async (p: AssignmentListParams) => {
    setLoading(true);
    try {
      const res = await list_assignments(p);
      setAssignments(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  const loadDropdowns = async () => {
    try {
      const [empRes, progRes] = await Promise.all([list_employees({ page_size: 100 }), list_training_programs({ page_size: 100, is_active: true })]);
      setEmployees(empRes.items);
      setPrograms(progRes.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadData(filters); loadDropdowns(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  const handleCreate = () => {
    setEditItem(null);
    setForm({ employee_id: '', program_id: '', due_date: '' });
    setShowModal(true);
  };
  const handleEdit = (a: Assignment) => {
    setEditItem(a);
    setForm({ employee_id: a.employee_id, program_id: a.program_id, due_date: a.due_date });
    setShowModal(true);
  };
  const handleDelete = async (a: Assignment) => {
    if (!window.confirm(`Delete assignment for ${a.employee_name}?`)) return;
    try { await delete_assignment(a.id); showToast('Assignment deleted'); loadData(filters); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleSubmit = async () => {
    try {
      if (editItem) {
        const upd: AssignmentUpdate = { due_date: form.due_date };
        await update_assignment(editItem.id, upd);
        showToast('Assignment updated');
      } else {
        await create_assignment(form);
        showToast('Assignment created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const columns: Column<Assignment>[] = [
    { key: 'employee_name', header: 'Employee' },
    { key: 'program_name', header: 'Program' },
    { key: 'compliance_framework', header: 'Framework', render: v => <span className={`pill ${getFrameworkPill(v as string)}`}>{v}</span> },
    { key: 'assigned_date', header: 'Assigned', render: v => formatDate(v as string) },
    { key: 'due_date', header: 'Due', render: v => formatDate(v as string) },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPill(v as AssignmentStatus)}`}>{v}</span> },
    { key: 'score', header: 'Score', render: v => v !== null ? `${v}%` : '-' },
    { key: 'days_overdue', header: 'Overdue', render: (v, row) => row.status === 'overdue' ? <span style={{ color: 'var(--danger)', fontWeight: 600 }}>{v} days</span> : '-' }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Training Assignments</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Assignment</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AssignmentStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {ASSIGNMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Framework</label>
          <select className="filter-select" value={filters.compliance_framework || ''} onChange={e => setFilters(f => ({ ...f, compliance_framework: e.target.value as ComplianceFramework || undefined, page: 1 }))}>
            <option value="">All</option>
            {COMPLIANCE_FRAMEWORK_OPTIONS.map(fw => <option key={fw} value={fw}>{fw}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Due From</label>
          <input className="filter-input" type="date" value={filters.due_date_from || ''} onChange={e => setFilters(f => ({ ...f, due_date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Due To</label>
          <input className="filter-input" type="date" value={filters.due_date_to || ''} onChange={e => setFilters(f => ({ ...f, due_date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      <div className="card">
        <DataTable<Assignment>
          data={assignments}
          columns={columns}
          loading={loading}
          emptyMessage="No assignments found"
          onRowClick={a => navigate(`/assignments/${a.id}`)}
          actions={a => (
            <>
              <button className="btn btn-icon" onClick={() => navigate(`/assignments/${a.id}`)}>👁️</button>
              <button className="btn btn-icon" onClick={() => handleEdit(a)}>✏️</button>
              <button className="btn btn-icon" onClick={() => handleDelete(a)}>🗑️</button>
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
              <span className="modal-title">{editItem ? 'Edit Assignment' : 'Add Assignment'}</span>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Employee <span className="required">*</span></label>
                <select className="form-select" value={form.employee_id} onChange={e => setForm({ ...form, employee_id: e.target.value })} disabled={!!editItem}>
                  <option value="">Select employee...</option>
                  {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Training Program <span className="required">*</span></label>
                <select className="form-select" value={form.program_id} onChange={e => setForm({ ...form, program_id: e.target.value })} disabled={!!editItem}>
                  <option value="">Select program...</option>
                  {programs.map(prog => <option key={prog.id} value={prog.id}>{prog.name} ({prog.compliance_framework})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date <span className="required">*</span></label>
                <input className="form-input" type="date" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} />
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