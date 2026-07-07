import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_employee } from '../api-client';
import type { Employee } from '../types';

export default function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadEmployee();
    }
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadEmployee = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const employeeData = await get_employee(id);
      setEmployee(employeeData);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="empty-state">
        <div className="empty-state-title">Employee not found</div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Employee Details</h1>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">{employee.first_name} {employee.last_name}</h2>
          <span className={`status-pill employee-${employee.status.toLowerCase()}`}>
            {employee.status}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          <div>
            <div className="form-group">
              <label className="form-label">Employee Number</label>
              <div>{employee.employee_number}</div>
            </div>
            <div className="form-group">
              <label className="form-label">First Name</label>
              <div>{employee.first_name}</div>
            </div>
            <div className="form-group">
              <label className="form-label">Last Name</label>
              <div>{employee.last_name}</div>
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <div>{employee.email}</div>
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <div>{employee.department}</div>
            </div>
          </div>

          <div>
            <div className="form-group">
              <label className="form-label">Manager</label>
              <div>{employee.manager_name || 'N/A'}</div>
            </div>
            <div className="form-group">
              <label className="form-label">FTE</label>
              <div>{employee.fte}</div>
            </div>
            <div className="form-group">
              <label className="form-label">Hire Date</label>
              <div>{employee.hire_date}</div>
            </div>
            <div className="form-group">
              <label className="form-label">Created At</label>
              <div>{new Date(employee.created_at).toLocaleString()}</div>
            </div>
            <div className="form-group">
              <label className="form-label">Updated At</label>
              <div>{new Date(employee.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}