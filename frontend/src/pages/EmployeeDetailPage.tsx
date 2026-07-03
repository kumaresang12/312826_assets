import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_employee, update_employee, get_onboarding_tasks } from '../api-client';
import type { EmployeeResponse, EmployeeRequest, OnboardingTaskResponse } from '../types';
import { EMPLOYEE_STATUS_OPTIONS, EMPLOYEE_TYPE_OPTIONS } from '../types';

export default function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState<EmployeeResponse | null>(null);
  const [tasks, setTasks] = useState<OnboardingTaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [form, setForm] = useState<EmployeeRequest>({
    first_name: '',
    last_name: '',
    email: '',
    department: '',
    role: '',
    manager_id: '',
    hire_date: '',
    phone: '',
    office_location: '',
    employee_type: 'full_time',
    status: 'pending',
  });

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [employeeData, tasksData] = await Promise.all([
        get_employee(id),
        get_onboarding_tasks({ employee_id: id })
      ]);
      setEmployee(employeeData);
      setTasks(tasksData.tasks);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleEdit = () => {
    if (!employee) return;
    setForm({
      first_name: employee.first_name,
      last_name: employee.last_name,
      email: employee.email,
      department: employee.department,
      role: employee.role,
      manager_id: employee.manager_id,
      hire_date: employee.hire_date,
      phone: employee.phone,
      office_location: employee.office_location,
      employee_type: employee.employee_type,
      status: employee.status,
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!employee) return;
    try {
      const updatedEmployee = await update_employee(employee.id, form);
      setEmployee(updatedEmployee);
      setShowEditModal(false);
      setToast('Employee updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  if (loading) {
    return <div className="loading">Loading employee details...</div>;
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <p>Error: {error}</p>
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            Back
          </button>
        </div>
      </div>
    );
  }

  if (!employee) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          {employee.first_name} {employee.last_name}
        </h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            Back
          </button>
          <button onClick={handleEdit} className="btn btn-primary">
            Edit
          </button>
        </div>
      </div>

      <div className="detail-section">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Employee Information</h3>
          </div>
          <div className="card-body">
            <div className="detail-grid">
              <div className="detail-field">
                <div className="detail-label">Employee Number</div>
                <div className="detail-value">{employee.employee_number}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Email</div>
                <div className="detail-value">{employee.email}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Department</div>
                <div className="detail-value">{employee.department}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Role</div>
                <div className="detail-value">{employee.role}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Manager</div>
                <div className="detail-value">{employee.manager_name}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Hire Date</div>
                <div className="detail-value">{new Date(employee.hire_date).toLocaleDateString()}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Phone</div>
                <div className="detail-value">{employee.phone}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Office Location</div>
                <div className="detail-value">{employee.office_location}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Employee Type</div>
                <div className="detail-value">
                  <span className={`badge badge-${employee.employee_type}`}>
                    {employee.employee_type}
                  </span>
                </div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Status</div>
                <div className="detail-value">
                  <span className={`badge badge-${employee.status}`}>
                    {employee.status}
                  </span>
                </div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Onboarding Progress</div>
                <div className="detail-value">
                  <div className="progress-bar">
                    <div 
                      className="progress-fill"
                      style={{ width: `${employee.onboarding_progress}%` }}
                    />
                  </div>
                  <span>{employee.onboarding_progress}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {tasks.length > 0 && (
        <div className="detail-section">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Related Tasks</h3>
            </div>
            <div className="card-body">
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Task</th>
                      <th>Category</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Due Date</th>
                      <th>Assignee</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tasks.map((task) => (
                      <tr key={task.id}>
                        <td>{task.title}</td>
                        <td>
                          <span className={`badge badge-${task.category}`}>
                            {task.category}
                          </span>
                        </td>
                        <td>
                          <span className={`badge badge-${task.priority}`}>
                            {task.priority}
                          </span>
                        </td>
                        <td>
                          <span className={`badge badge-${task.status}`}>
                            {task.status}
                          </span>
                        </td>
                        <td>{new Date(task.due_date).toLocaleDateString()}</td>
                        <td>{task.assignee_name}</td>
                        <td>
                          <button
                            onClick={() => navigate(`/tasks/${task.id}`)}
                            className="btn btn-sm btn-secondary"
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Employee</h3>
              <button onClick={() => setShowEditModal(false)} className="btn btn-secondary btn-sm">×</button>
            </div>
            <div className="modal-body">
              <div className="form-grid form-grid-2">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.first_name}
                    onChange={(e) => setForm({...form, first_name: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.last_name}
                    onChange={(e) => setForm({...form, last_name: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email}
                    onChange={(e) => setForm({...form, email: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Department *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.department}
                    onChange={(e) => setForm({...form, department: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.role}
                    onChange={(e) => setForm({...form, role: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Manager ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.manager_id}
                    onChange={(e) => setForm({...form, manager_id: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Hire Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.hire_date}
                    onChange={(e) => setForm({...form, hire_date: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.phone}
                    onChange={(e) => setForm({...form, phone: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Office Location</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.office_location}
                    onChange={(e) => setForm({...form, office_location: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Employee Type *</label>
                  <select
                    className="form-select"
                    value={form.employee_type}
                    onChange={(e) => setForm({...form, employee_type: e.target.value as any})}
                  >
                    {EMPLOYEE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={(e) => setForm({...form, status: e.target.value as any})}
                  >
                    {EMPLOYEE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button onClick={handleUpdate} className="btn btn-primary">
                Update
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}