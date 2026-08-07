import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_employee, update_employee } from '../api-client';
import type { EmployeeResponse, EmployeeUpdate, RolePackage, OnboardingStatus } from '../types';
import { ROLE_PACKAGE_OPTIONS, ONBOARDING_STATUS_OPTIONS } from '../types';
export default function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState<EmployeeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<EmployeeUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_employee(id);
        setEmployee(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEdit = () => {
    if (!employee) return;
    setForm({
      first_name: employee.first_name,
      last_name: employee.last_name,
      email: employee.email,
      department: employee.department,
      job_title: employee.job_title,
      manager_name: employee.manager_name,
      start_date: employee.start_date,
      work_location: employee.work_location,
      role_package: employee.role_package,
      onboarding_status: employee.onboarding_status
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_employee(id, form);
      setEmployee(updated);
      setShowModal(false);
      setToast('Employee updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state" style={{ color: 'var(--color-error)' }}>{error}</div>;
  if (!employee) return <div className="empty-state">Employee not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{employee.first_name} {employee.last_name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card card-body">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Employee Number</div><div className="detail-value">{employee.employee_number}</div></div>
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{employee.email}</div></div>
          <div className="detail-item"><div className="detail-label">Department</div><div className="detail-value">{employee.department}</div></div>
          <div className="detail-item"><div className="detail-label">Job Title</div><div className="detail-value">{employee.job_title}</div></div>
          <div className="detail-item"><div className="detail-label">Manager</div><div className="detail-value">{employee.manager_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Start Date</div><div className="detail-value">{employee.start_date}</div></div>
          <div className="detail-item"><div className="detail-label">Work Location</div><div className="detail-value">{employee.work_location || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Role Package</div><div className="detail-value">{employee.role_package.replace('_', ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${employee.onboarding_status}`}>{employee.onboarding_status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Day 1 Readiness</div><div className="detail-value">{employee.day1_readiness_score ?? 0}%</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(employee.created_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(employee.updated_at).toLocaleString()}</div></div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Employee</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input className="form-input" value={form.first_name || ''} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input className="form-input" value={form.last_name || ''} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input className="form-input" value={form.department || ''} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Job Title</label>
                <input className="form-input" value={form.job_title || ''} onChange={e => setForm(f => ({ ...f, job_title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Manager Name</label>
                <input className="form-input" value={form.manager_name || ''} onChange={e => setForm(f => ({ ...f, manager_name: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input className="form-input" type="date" value={form.start_date || ''} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Work Location</label>
                <input className="form-input" value={form.work_location || ''} onChange={e => setForm(f => ({ ...f, work_location: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Role Package</label>
                <select className="form-select" value={form.role_package || ''} onChange={e => setForm(f => ({ ...f, role_package: e.target.value as RolePackage }))}>
                  {ROLE_PACKAGE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.onboarding_status || ''} onChange={e => setForm(f => ({ ...f, onboarding_status: e.target.value as OnboardingStatus }))}>
                  {ONBOARDING_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}