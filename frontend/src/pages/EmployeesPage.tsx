import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_employees, create_employee, update_employee } from '../api-client'
import type { EmployeeResponse, EmployeeCreate, EmployeeUpdate, EmployeeListParams } from '../types'

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [managers, setManagers] = useState<EmployeeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeResponse | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState({ filters: true });
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useNavigate();

  const [filters, setFilters] = useState<EmployeeListParams>({
    department: undefined,
    manager_id: undefined,
    search: undefined,
    sort_by: 'name',
    order: 'asc',
    page: 1,
    page_size: 20
  });

  const [createForm, setCreateForm] = useState<EmployeeCreate>({
    name: '',
    email: '',
    department: '',
    manager_id: undefined,
    hire_date: undefined
  });

  const [editForm, setEditForm] = useState<EmployeeUpdate | null>(null);

  const departments = [...new Set(employees.map(emp => emp.department))].filter(Boolean).sort();

  useEffect(() => {
    loadData();
    loadManagers();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    try {
      setLoading(true);
      const response = await get_employees(filters);
      setEmployees(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadManagers = async () => {
    try {
      const response = await get_employees({ page_size: 100 });
      setManagers(response.items);
    } catch (err) {
      console.error('Failed to load managers:', err);
    }
  };

  const handleFilterChange = (key: keyof EmployeeListParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  };

  const handleArrayFilterChange = (key: 'department', value: string, checked: boolean) => {
    setFilters(prev => {
      const current = prev[key] as string[] || [];
      const updated = checked 
        ? [...current, value]
        : current.filter(v => v !== value);
      return { ...prev, [key]: updated.length > 0 ? updated : undefined, page: 1 };
    });
  };

  const handleSearchChange = (value: string) => {
    if (searchDebounce) {
      clearTimeout(searchDebounce);
    }
    
    const timer = setTimeout(() => {
      handleFilterChange('search', value || undefined);
    }, 500);
    
    setSearchDebounce(timer);
  };

  const resetFilters = () => {
    setFilters({
      sort_by: 'name',
      order: 'asc',
      page: 1,
      page_size: 20
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setProcessing('create');
      await create_employee(createForm);
      setToast('Employee created successfully');
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        email: '',
        department: '',
        manager_id: undefined,
        hire_date: undefined
      });
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const handleEdit = (employee: EmployeeResponse) => {
    setSelectedEmployee(employee);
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
    if (!selectedEmployee || !editForm) return;
    
    try {
      setProcessing('edit');
      await update_employee(selectedEmployee.id, editForm);
      setToast('Employee updated successfully');
      setShowEditModal(false);
      setSelectedEmployee(null);
      setEditForm(null);
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const columns: Column<EmployeeResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { 
      key: 'department', 
      header: 'Department',
      render: (value) => (
        <span className="leave-type-badge leave-type-personal">{String(value)}</span>
      )
    },
    { key: 'manager_name', header: 'Manager' },
    { key: 'hire_date', header: 'Hire Date', render: (value) => value ? String(value) : '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button 
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/employees/${row.id}`)}
          >
            View
          </button>
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => handleEdit(row)}
            disabled={processing === row.id}
          >
            Edit
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          Add Employee
        </button>
      </div>

      <div className="filters-section">
        <div 
          className="filters-header"
          onClick={() => setOpenSections(prev => ({ ...prev, filters: !prev.filters }))}
        >
          <h3>Filters</h3>
          <span>{openSections.filters ? '−' : '+'}</span>
        </div>
        {openSections.filters && (
          <div className="filters-content">
            <div className="filters-grid">
              <div className="form-group">
                <label className="form-label">Search</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Search by name or email..."
                  onChange={(e) => handleSearchChange(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Department</label>
                <div className="checkbox-group">
                  {departments.map(dept => (
                    <div key={dept} className="checkbox-item">
                      <input
                        type="checkbox"
                        checked={(filters.department || []).includes(dept)}
                        onChange={(e) => handleArrayFilterChange('department', dept, e.target.checked)}
                      />
                      <label>{dept}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Manager</label>
                <select
                  className="form-select"
                  value={filters.manager_id || ''}
                  onChange={(e) => handleFilterChange('manager_id', e.target.value || undefined)}
                >
                  <option value="">All Managers</option>
                  {managers.map(mgr => (
                    <option key={mgr.id} value={mgr.id}>{mgr.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Sort By</label>
                <select
                  className="form-select"
                  value={filters.sort_by || 'name'}
                  onChange={(e) => handleFilterChange('sort_by', e.target.value)}
                >
                  <option value="name">Name</option>
                  <option value="email">Email</option>
                  <option value="department">Department</option>
                </select>
              </div>
            </div>
            <div style={{ marginTop: '1rem' }}>
              <button className="btn btn-secondary" onClick={resetFilters}>
                Reset Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="card" style={{ marginBottom: '1rem', borderColor: 'var(--danger)' }}>
          <p style={{ color: 'var(--danger)' }}>Error: {error}</p>
        </div>
      )}

      <DataTable
        data={employees}
        columns={columns}
        loading={loading}
        emptyMessage="No employees found."
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add Employee</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                    maxLength={100}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={createForm.email}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                    required
                    maxLength={255}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Department *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.department}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, department: e.target.value }))}
                    required
                    maxLength={100}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Manager</label>
                  <select
                    className="form-select"
                    value={createForm.manager_id || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, manager_id: e.target.value || undefined }))}
                  >
                    <option value="">No Manager</option>
                    {managers.map(mgr => (
                      <option key={mgr.id} value={mgr.id}>{mgr.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Hire Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.hire_date || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, hire_date: e.target.value || undefined }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={processing === 'create'}>
                  {processing === 'create' ? 'Creating...' : 'Add Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
                  <label className="form-label">Manager</label>
                  <select
                    className="form-select"
                    value={editForm.manager_id || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, manager_id: e.target.value || undefined } : null)}
                  >
                    <option value="">No Manager</option>
                    {managers.map(mgr => (
                      <option key={mgr.id} value={mgr.id}>{mgr.name}</option>
                    ))}
                  </select>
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