import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_employee, update_employee, get_employee_leave_balance } from '../api-client'
import type { EmployeeResponse, EmployeeUpdate, LeaveBalanceResponse } from '../types'

export default function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState<EmployeeResponse | null>(null);
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalanceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [processing, setProcessing] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EmployeeUpdate | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

  useEffect(() => {
    if (id) {
      loadEmployee();
      loadLeaveBalance();
    }
  }, [id, selectedYear]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadEmployee = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      const response = await get_employee(id);
      setEmployee(response);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadLeaveBalance = async () => {
    if (!id) return;
    
    try {
      const balance = await get_employee_leave_balance(id, selectedYear);
      setLeaveBalance(balance);
    } catch (err) {
      console.error('Failed to load leave balance:', err);
    }
  };

  const handleEdit = () => {
    if (!employee) return;
    setEditForm({
      name: employee.name,
      email: employee.email,
      department: employee.department,
      manager_id: employee.manager_id,
      hire_date: employee.hire_date || undefined
    });
    setShowEditModal(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employee || !editForm) return;
    
    try {
      setProcessing('edit');
      const updated = await update_employee(employee.id, editForm);
      setEmployee(updated);
      setToast('Employee updated successfully');
      setShowEditModal(false);
      setEditForm(null);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const getLeaveTypeBadge = (type: string) => {
    const className = `leave-type-badge leave-type-${type.toLowerCase()}`;
    return <span className={className}>{type}</span>;
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <div className="loading-skeleton" style={{ height: '2.5rem', width: '300px', marginBottom: '0.5rem' }} />
          <div className="loading-skeleton" style={{ height: '1.5rem', width: '200px' }} />
        </div>
        <div className="card">
          <div className="loading-skeleton" style={{ height: '1.5rem', marginBottom: '1rem' }} />
          <div className="loading-skeleton" style={{ height: '1rem', marginBottom: '0.5rem' }} />
          <div className="loading-skeleton" style={{ height: '1rem', marginBottom: '0.5rem' }} />
          <div className="loading-skeleton" style={{ height: '1rem' }} />
        </div>
      </div>
    );
  }

  if (error || !employee) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Employee Details</h1>
          <button className="btn btn-secondary" onClick={() => navigate('/employees')}>
            Back to List
          </button>
        </div>
        <div className="card">
          <p style={{ color: 'var(--danger)' }}>
            {error || 'Employee not found'}
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/employees')} style={{ marginTop: '1rem' }}>
            Back to Employees
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Employee Details</h1>
          <p className="page-subtitle">{employee.name}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-primary" onClick={handleEdit}>
            Edit Employee
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="card">
          <h2 style={{ marginBottom: '1.5rem' }}>Employee Information</h2>
          
          <div className="detail-item">
            <div className="detail-label">Name</div>
            <div className="detail-value">{employee.name}</div>
          </div>

          <div className="detail-item">
            <div className="detail-label">Email</div>
            <div className="detail-value">{employee.email}</div>
          </div>

          <div className="detail-item">
            <div className="detail-label">Department</div>
            <div className="detail-value">
              <span className="leave-type-badge leave-type-personal">{employee.department}</span>
            </div>
          </div>

          {employee.manager_name && (
            <div className="detail-item">
              <div className="detail-label">Manager</div>
              <div className="detail-value">{employee.manager_name}</div>
            </div>
          )}

          {employee.hire_date && (
            <div className="detail-item">
              <div className="detail-label">Hire Date</div>
              <div className="detail-value">{employee.hire_date}</div>
            </div>
          )}

          <div className="detail-item">
            <div className="detail-label">Created At</div>
            <div className="detail-value">{new Date(employee.created_at).toLocaleString()}</div>
          </div>

          <div className="detail-item">
            <div className="detail-label">Updated At</div>
            <div className="detail-value">{new Date(employee.updated_at).toLocaleString()}</div>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h2>Leave Balance</h2>
            <select
              className="form-select"
              style={{ width: 'auto' }}
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
            >
              <option value={2024}>2024</option>
              <option value={2023}>2023</option>
              <option value={2022}>2022</option>
            </select>
          </div>

          {leaveBalance.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {leaveBalance.map((balance) => (
                <div key={balance.leave_type} style={{ padding: '1rem', background: 'var(--gray-50)', borderRadius: 'var(--border-radius)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <div>{getLeaveTypeBadge(balance.leave_type)}</div>
                    <div style={{ fontWeight: '600' }}>
                      {balance.available} / {balance.total_allocated} days
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                    <div>Used: {balance.used}</div>
                    <div>Pending: {balance.pending}</div>
                    <div>Available: {balance.available}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No leave balance data available for {selectedYear}</p>
            </div>
          )}
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Employee</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, name: e.target.value } : null)}
                    maxLength={100}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editForm.email || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, email: e.target.value } : null)}
                    maxLength={255}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.department || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, department: e.target.value } : null)}
                    maxLength={100}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Hire Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.hire_date || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, hire_date: e.target.value || undefined } : null)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={processing === 'edit'}>
                  {processing === 'edit' ? 'Updating...' : 'Update Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('Failed') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}