import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_employee, update_employee, list_assignments } from '../api-client';
import type { Employee, EmployeeUpdate, Assignment, AssignmentStatus, EmployeeStatus } from '../types';
import { EMPLOYEE_STATUS_OPTIONS } from '../types';
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPill(status: EmployeeStatus): string {
  const map: Record<EmployeeStatus, string> = { active: 'pill-green', on_leave: 'pill-yellow', terminated: 'pill-red' };
  return map[status] || 'pill-gray';
}
function getAssignmentStatusPill(status: AssignmentStatus): string {
  const map: Record<AssignmentStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', overdue: 'pill-red' };
  return map[status] || 'pill-gray';
}
export default function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [form, setForm] = useState<EmployeeUpdate>({});
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [emp, asgn] = await Promise.all([get_employee(id), list_assignments({ employee_id: id, page_size: 100 })]);
      setEmployee(emp);
      setAssignments(asgn.items);
      setForm({ first_name: emp.first_name, last_name: emp.last_name, email: emp.email, department: emp.department, job_title: emp.job_title, status: emp.status });
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const handleUpdate = async () => {
    if (!id) return;
    try {
      await update_employee(id, form);
      showToast('Employee updated');
      setShowEdit(false);
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!employee) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{employee.first_name} {employee.last_name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={() => setShowEdit(true)}>Edit</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Employee Details</div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Employee Number</div><div className="detail-value">{employee.employee_number}</div></div>
            <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{employee.email}</div></div>
            <div className="detail-item"><div className="detail-label">Department</div><div className="detail-value">{employee.department}</div></div>
            <div className="detail-item"><div className="detail-label">Job Title</div><div className="detail-value">{employee.job_title}</div></div>
            <div className="detail-item"><div className="detail-label">Hire Date</div><div className="detail-value">{formatDate(employee.hire_date)}</div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusPill(employee.status)}`}>{employee.status}</span></div></div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Training Assignments ({assignments.length})</div>
        <div className="card-body">
          {assignments.length === 0 ? (
            <div className="empty-state"><div className="empty-state-text">No assignments found</div></div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Program</th>
                    <th>Framework</th>
                    <th>Due Date</th>
                    <th>Status</th>
                    <th>Score</th>
                  </tr>
                </thead>
                <tbody>
                  {assignments.map(a => (
                    <tr key={a.id} onClick={() => navigate(`/assignments/${a.id}`)} style={{ cursor: 'pointer' }}>
                      <td>{a.program_name}</td>
                      <td>{a.compliance_framework}</td>
                      <td>{formatDate(a.due_date)}</td>
                      <td><span className={`pill ${getAssignmentStatusPill(a.status)}`}>{a.status}</span></td>
                      <td>{a.score !== null ? `${a.score}%` : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Employee</span>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input className="form-input" value={form.first_name || ''} onChange={e => setForm({ ...form, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input className="form-input" value={form.last_name || ''} onChange={e => setForm({ ...form, last_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input className="form-input" value={form.department || ''} onChange={e => setForm({ ...form, department: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Job Title</label>
                <input className="form-input" value={form.job_title || ''} onChange={e => setForm({ ...form, job_title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as EmployeeStatus })}>
                  {EMPLOYEE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}