import { useState, useEffect } from 'react';
import {
  Building2,
  User,
  Plus,
  X,
  AlertTriangle,
  Clock,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';
import {
  getDepartments,
  getDoctors,
  createDepartment,
  createDoctor,
  getUsers,
} from '../api-client';
import type {
  Department,
  DepartmentCreate,
  Doctor,
  DoctorCreate,
  User as UserType,
} from '../types';

type TabType = 'departments' | 'doctors' | 'users';

function Settings() {
  const [activeTab, setActiveTab] = useState<TabType>('departments');
  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [users, setUsers] = useState<UserType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Department Modal
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [deptForm, setDeptForm] = useState<DepartmentCreate>({
    code: '',
    name: '',
    description: '',
    floor: '',
    building: '',
    phone: '',
    operating_hours_start: '08:00',
    operating_hours_end: '18:00',
  });

  // Doctor Modal
  const [showDoctorModal, setShowDoctorModal] = useState(false);
  const [doctorForm, setDoctorForm] = useState<DoctorCreate>({
    first_name: '',
    last_name: '',
    specialization: '',
    department_id: '',
    email: '',
    phone: '',
    consultation_duration_minutes: 15,
  });

  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [depts, docs, usrs] = await Promise.all([
        getDepartments(false),
        getDoctors(undefined, false),
        getUsers(),
      ]);
      setDepartments(depts);
      setDoctors(docs);
      setUsers(usrs);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDepartment = async () => {
    if (!deptForm.code || !deptForm.name) {
      alert('Please fill in required fields');
      return;
    }

    try {
      setFormLoading(true);
      await createDepartment(deptForm);
      setShowDeptModal(false);
      setDeptForm({
        code: '',
        name: '',
        description: '',
        floor: '',
        building: '',
        phone: '',
        operating_hours_start: '08:00',
        operating_hours_end: '18:00',
      });
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create department');
    } finally {
      setFormLoading(false);
    }
  };

  const handleCreateDoctor = async () => {
    if (!doctorForm.first_name || !doctorForm.last_name || !doctorForm.department_id) {
      alert('Please fill in required fields');
      return;
    }

    try {
      setFormLoading(true);
      await createDoctor(doctorForm);
      setShowDoctorModal(false);
      setDoctorForm({
        first_name: '',
        last_name: '',
        specialization: '',
        department_id: '',
        email: '',
        phone: '',
        consultation_duration_minutes: 15,
      });
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create doctor');
    } finally {
      setFormLoading(false);
    }
  };

  const getDepartmentName = (departmentId: string): string => {
    const dept = departments.find((d) => d.id === departmentId);
    return dept?.name || 'N/A';
  };

  const getRoleBadge = (role: string) => {
    const roleMap: Record<string, { class: string; label: string }> = {
      SUPER_ADMIN: { class: 'badge-error', label: 'Super Admin' },
      ADMIN: { class: 'badge-purple', label: 'Admin' },
      NURSE: { class: 'badge-teal', label: 'Nurse' },
      FRONT_DESK: { class: 'badge-primary', label: 'Front Desk' },
    };
    const badge = roleMap[role] || { class: 'badge-gray', label: role };
    return <span className={`badge ${badge.class}`}>{badge.label}</span>;
  };

  return (
    <div>
      {/* Tabs */}
      <div className="card" style={{ marginBottom: 'var(--spacing-6)' }}>
        <div className="tabs" style={{ padding: 'var(--spacing-4)', borderBottom: 'none' }}>
          <button
            className={`tab ${activeTab === 'departments' ? 'active' : ''}`}
            onClick={() => setActiveTab('departments')}
          >
            <Building2 size={18} />
            Departments
          </button>
          <button
            className={`tab ${activeTab === 'doctors' ? 'active' : ''}`}
            onClick={() => setActiveTab('doctors')}
          >
            <User size={18} />
            Doctors
          </button>
          <button
            className={`tab ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <User size={18} />
            Users
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner" />
        </div>
      ) : error ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <AlertTriangle size={32} />
          </div>
          <p className="empty-state-description">{error}</p>
        </div>
      ) : (
        <>
          {/* Departments Tab */}
          {activeTab === 'departments' && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Departments</h3>
                <button className="btn btn-primary" onClick={() => setShowDeptModal(true)}>
                  <Plus size={18} />
                  Add Department
                </button>
              </div>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Name</th>
                      <th>Location</th>
                      <th>Operating Hours</th>
                      <th>Phone</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {departments.map((dept) => (
                      <tr key={dept.id}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{dept.code}</td>
                        <td>
                          <div style={{ fontWeight: 500 }}>{dept.name}</div>
                          {dept.description && (
                            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
                              {dept.description}
                            </div>
                          )}
                        </td>
                        <td>
                          {dept.building && dept.floor ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                              <MapPin size={14} style={{ color: 'var(--text-tertiary)' }} />
                              {dept.building}, Floor {dept.floor}
                            </div>
                          ) : (
                            <span style={{ color: 'var(--text-tertiary)' }}>—</span>
                          )}
                        </td>
                        <td>
                          {dept.operating_hours_start && dept.operating_hours_end ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                              <Clock size={14} style={{ color: 'var(--text-tertiary)' }} />
                              {dept.operating_hours_start} - {dept.operating_hours_end}
                            </div>
                          ) : (
                            <span style={{ color: 'var(--text-tertiary)' }}>—</span>
                          )}
                        </td>
                        <td>
                          {dept.phone ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                              <Phone size={14} style={{ color: 'var(--text-tertiary)' }} />
                              {dept.phone}
                            </div>
                          ) : (
                            <span style={{ color: 'var(--text-tertiary)' }}>—</span>
                          )}
                        </td>
                        <td>
                          <span className={`badge ${dept.is_active ? 'badge-success' : 'badge-gray'}`}>
                            {dept.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Doctors Tab */}
          {activeTab === 'doctors' && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Doctors</h3>
                <button className="btn btn-primary" onClick={() => setShowDoctorModal(true)}>
                  <Plus size={18} />
                  Add Doctor
                </button>
              </div>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Employee ID</th>
                      <th>Name</th>
                      <th>Specialization</th>
                      <th>Department</th>
                      <th>Contact</th>
                      <th>Consultation</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {doctors.map((doc) => (
                      <tr key={doc.id}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 500 }}>{doc.employee_id}</td>
                        <td style={{ fontWeight: 500 }}>
                          Dr. {doc.first_name} {doc.last_name}
                        </td>
                        <td>
                          {doc.specialization || (
                            <span style={{ color: 'var(--text-tertiary)' }}>—</span>
                          )}
                        </td>
                        <td>{getDepartmentName(doc.department_id)}</td>
                        <td>
                          <div style={{ fontSize: 'var(--font-size-sm)' }}>
                            {doc.email && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-1)' }}>
                                <Mail size={12} style={{ color: 'var(--text-tertiary)' }} />
                                {doc.email}
                              </div>
                            )}
                            {doc.phone && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-1)' }}>
                                <Phone size={12} style={{ color: 'var(--text-tertiary)' }} />
                                {doc.phone}
                              </div>
                            )}
                          </div>
                        </td>
                        <td>{doc.consultation_duration_minutes} min</td>
                        <td>
                          <span className={`badge ${doc.is_active ? 'badge-success' : 'badge-gray'}`}>
                            {doc.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Users Tab */}
          {activeTab === 'users' && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">System Users</h3>
                <span style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                  {users.length} users
                </span>
              </div>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Username</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Department</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr key={user.id}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 500 }}>{user.username}</td>
                        <td style={{ fontWeight: 500 }}>
                          {user.first_name} {user.last_name}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                            <Mail size={14} style={{ color: 'var(--text-tertiary)' }} />
                            {user.email}
                          </div>
                        </td>
                        <td>{getRoleBadge(user.role)}</td>
                        <td>
                          {user.department_id ? (
                            getDepartmentName(user.department_id)
                          ) : (
                            <span style={{ color: 'var(--text-tertiary)' }}>All</span>
                          )}
                        </td>
                        <td>
                          <span className={`badge ${user.is_active ? 'badge-success' : 'badge-gray'}`}>
                            {user.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Department Modal */}
      {showDeptModal && (
        <div className="modal-overlay" onClick={() => setShowDeptModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add New Department</h3>
              <button className="modal-close" onClick={() => setShowDeptModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="grid-2" style={{ marginBottom: 'var(--spacing-4)' }}>
                <div className="form-group">
                  <label className="form-label">Department Code *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={deptForm.code}
                    onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value.toUpperCase() })}
                    placeholder="e.g., CARD"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Department Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={deptForm.name}
                    onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                    placeholder="e.g., Cardiology"
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 'var(--spacing-4)' }}>
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={deptForm.description || ''}
                  onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
                  placeholder="Brief description of the department"
                  style={{ minHeight: '80px' }}
                />
              </div>

              <div className="grid-2" style={{ marginBottom: 'var(--spacing-4)' }}>
                <div className="form-group">
                  <label className="form-label">Building</label>
                  <input
                    type="text"
                    className="form-input"
                    value={deptForm.building || ''}
                    onChange={(e) => setDeptForm({ ...deptForm, building: e.target.value })}
                    placeholder="e.g., Main Building"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Floor</label>
                  <input
                    type="text"
                    className="form-input"
                    value={deptForm.floor || ''}
                    onChange={(e) => setDeptForm({ ...deptForm, floor: e.target.value })}
                    placeholder="e.g., 2"
                  />
                </div>
              </div>

              <div className="grid-2" style={{ marginBottom: 'var(--spacing-4)' }}>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={deptForm.phone || ''}
                    onChange={(e) => setDeptForm({ ...deptForm, phone: e.target.value })}
                    placeholder="e.g., 555-0100"
                  />
                </div>
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Operating Hours Start</label>
                  <input
                    type="time"
                    className="form-input"
                    value={deptForm.operating_hours_start || ''}
                    onChange={(e) => setDeptForm({ ...deptForm, operating_hours_start: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Operating Hours End</label>
                  <input
                    type="time"
                    className="form-input"
                    value={deptForm.operating_hours_end || ''}
                    onChange={(e) => setDeptForm({ ...deptForm, operating_hours_end: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDeptModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleCreateDepartment}
                disabled={formLoading}
              >
                {formLoading ? 'Creating...' : 'Create Department'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Doctor Modal */}
      {showDoctorModal && (
        <div className="modal-overlay" onClick={() => setShowDoctorModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add New Doctor</h3>
              <button className="modal-close" onClick={() => setShowDoctorModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="grid-2" style={{ marginBottom: 'var(--spacing-4)' }}>
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={doctorForm.first_name}
                    onChange={(e) => setDoctorForm({ ...doctorForm, first_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={doctorForm.last_name}
                    onChange={(e) => setDoctorForm({ ...doctorForm, last_name: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid-2" style={{ marginBottom: 'var(--spacing-4)' }}>
                <div className="form-group">
                  <label className="form-label">Department *</label>
                  <select
                    className="form-select"
                    value={doctorForm.department_id}
                    onChange={(e) => setDoctorForm({ ...doctorForm, department_id: e.target.value })}
                  >
                    <option value="">Select Department</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Specialization</label>
                  <input
                    type="text"
                    className="form-input"
                    value={doctorForm.specialization || ''}
                    onChange={(e) => setDoctorForm({ ...doctorForm, specialization: e.target.value })}
                    placeholder="e.g., Cardiologist"
                  />
                </div>
              </div>

              <div className="grid-2" style={{ marginBottom: 'var(--spacing-4)' }}>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={doctorForm.email || ''}
                    onChange={(e) => setDoctorForm({ ...doctorForm, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={doctorForm.phone || ''}
                    onChange={(e) => setDoctorForm({ ...doctorForm, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Consultation Duration (minutes)</label>
                <input
                  type="number"
                  className="form-input"
                  value={doctorForm.consultation_duration_minutes}
                  onChange={(e) =>
                    setDoctorForm({
                      ...doctorForm,
                      consultation_duration_minutes: parseInt(e.target.value) || 15,
                    })
                  }
                  min={5}
                  max={120}
                  step={5}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDoctorModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleCreateDoctor}
                disabled={formLoading}
              >
                {formLoading ? 'Creating...' : 'Create Doctor'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Settings;
