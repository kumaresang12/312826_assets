import React, { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import { get_housing_applications, get_students, create_housing_application, update_housing_application } from '../api-client'
import type { HousingApplication, HousingApplicationCreate, HousingApplicationUpdate, HousingApplicationsListParams, Student } from '../types'
import { HOUSING_PREFERENCE_OPTIONS, MEAL_PLAN_OPTIONS, HOUSING_STATUS_OPTIONS } from '../types'

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<HousingApplication[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [assigningApp, setAssigningApp] = useState<HousingApplication | null>(null);
  const [filters, setFilters] = useState<HousingApplicationsListParams>({});
  const [selectedPreferences, setSelectedPreferences] = useState<string[]>([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const loadData = async (params: HousingApplicationsListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_housing_applications(params);
      setApplications(data.items);
      setPagination({ page: data.page, pages: data.pages, total: data.total });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadStudents = async () => {
    try {
      const data = await get_students({ page_size: 100 });
      setStudents(data.items);
    } catch (e) {
      console.error('Failed to load students:', e);
    }
  };

  useEffect(() => {
    loadData(filters);
    loadStudents();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters, selectedPreferences]);

  const updateFilters = (newFilters: Partial<HousingApplicationsListParams>) => {
    setFilters({ ...filters, ...newFilters, page: 1 });
  };

  const handlePreferenceFilter = (pref: string, checked: boolean) => {
    if (checked) {
      setSelectedPreferences([...selectedPreferences, pref]);
    } else {
      setSelectedPreferences(selectedPreferences.filter(p => p !== pref));
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: HousingApplicationCreate = {
      student_id: formData.get('student_id') as string,
      housing_preference: formData.get('housing_preference') as 'dormitory' | 'apartment' | 'shared' | 'single',
      meal_plan: (formData.get('meal_plan') as 'full' | 'partial' | 'none') || null,
      roommate_preference: formData.get('roommate_preference') as string || null,
      special_requirements: formData.get('special_requirements') as string || null
    };
    
    try {
      await create_housing_application(data);
      setShowCreateModal(false);
      setToast('Housing application submitted successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleApprove = async (app: HousingApplication) => {
    try {
      const updated = await update_housing_application(app.id, { status: 'approved' });
      setToast('Application approved successfully');
      setApplications(applications.map(a => a.id === updated.id ? updated : a));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDeny = async (app: HousingApplication) => {
    if (!window.confirm('Are you sure you want to deny this application?')) return;
    
    try {
      const updated = await update_housing_application(app.id, { status: 'denied' });
      setToast('Application denied');
      setApplications(applications.map(a => a.id === updated.id ? updated : a));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleAssignSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    if (!assigningApp) return;
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: HousingApplicationUpdate = {
      assigned_housing: formData.get('assigned_housing') as string
    };
    
    try {
      const updated = await update_housing_application(assigningApp.id, data);
      setAssigningApp(null);
      setToast('Housing assigned successfully');
      setApplications(applications.map(a => a.id === updated.id ? updated : a));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId);
    return student ? `${student.first_name} ${student.last_name}` : 'Unknown';
  };

  const columns: Column<HousingApplication>[] = [
    {
      key: 'student_id',
      header: 'Student',
      render: (value: HousingApplication[keyof HousingApplication]) => getStudentName(String(value))
    },
    { key: 'housing_preference', header: 'Housing Preference' },
    { key: 'meal_plan', header: 'Meal Plan', render: (value: HousingApplication[keyof HousingApplication]) => String(value || 'None') },
    {
      key: 'status',
      header: 'Status',
      render: (value: HousingApplication[keyof HousingApplication]) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'created_at', header: 'Applied', render: (value: HousingApplication[keyof HousingApplication]) => new Date(String(value)).toLocaleDateString() },
    { key: 'assigned_housing', header: 'Assigned Housing', render: (value: HousingApplication[keyof HousingApplication]) => String(value || 'Not assigned') },
    {
      key: 'id',
      header: 'Actions',
      render: (value: HousingApplication[keyof HousingApplication], row: HousingApplication) => (
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {row.status === 'submitted' && (
            <>
              <button className="btn btn-success" onClick={() => handleApprove(row)}>
                Approve
              </button>
              <button className="btn btn-error" onClick={() => handleDeny(row)}>
                Deny
              </button>
            </>
          )}
          {row.status === 'approved' && !row.assigned_housing && (
            <button className="btn btn-primary" onClick={() => setAssigningApp(row)}>
              Assign Housing
            </button>
          )}
        </div>
      )
    }
  ];

  if (loading && applications.length === 0) {
    return <div className="loading">Loading housing applications...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Housing Applications</h1>
        <p className="page-subtitle">Manage student housing requests and assignments</p>
      </div>

      <div className="card">
        <div className="filters">
          <input
            type="text"
            placeholder="Search by student..."
            className="input"
            value={filters.student_id || ''}
            onChange={(e) => updateFilters({ student_id: e.target.value || undefined })}
          />
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => updateFilters({ status: e.target.value || undefined })}
          >
            <option value="">All Status</option>
            {HOUSING_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + New Application
          </button>
        </div>

        <div className="checkbox-group">
          <strong>Housing Preferences:</strong>
          {HOUSING_PREFERENCE_OPTIONS.map(pref => (
            <label key={pref} className="checkbox-item">
              <input
                type="checkbox"
                checked={selectedPreferences.includes(pref)}
                onChange={(e) => handlePreferenceFilter(pref, e.target.checked)}
              />
              {pref}
            </label>
          ))}
        </div>

        {error && <div className="toast error">{error}</div>}

        <DataTable data={applications} columns={columns} />

        {pagination.pages > 1 && (
          <div className="pagination">
            <button
              className="btn btn-outline"
              disabled={pagination.page === 1}
              onClick={() => updateFilters({ page: pagination.page - 1 })}
            >
              Previous
            </button>
            <span>Page {pagination.page} of {pagination.pages}</span>
            <button
              className="btn btn-outline"
              disabled={pagination.page === pagination.pages}
              onClick={() => updateFilters({ page: pagination.page + 1 })}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">New Housing Application</h2>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Student *</label>
                <select name="student_id" className="form-select" required>
                  <option value="">Select Student</option>
                  {students.map(s => (
                    <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Housing Preference *</label>
                <select name="housing_preference" className="form-select" required>
                  <option value="">Select Preference</option>
                  {HOUSING_PREFERENCE_OPTIONS.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Meal Plan</label>
                <select name="meal_plan" className="form-select">
                  <option value="">No Meal Plan</option>
                  {MEAL_PLAN_OPTIONS.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Roommate Preference</label>
                <textarea name="roommate_preference" className="form-textarea" placeholder="Describe your ideal roommate..."></textarea>
              </div>
              <div className="form-group">
                <label className="form-label">Special Requirements</label>
                <textarea name="special_requirements" className="form-textarea" placeholder="Any accessibility needs or special requirements..."></textarea>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {assigningApp && (
        <div className="modal-overlay" onClick={() => setAssigningApp(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Assign Housing</h2>
            <p><strong>Student:</strong> {getStudentName(assigningApp.student_id)}</p>
            <p><strong>Preference:</strong> {assigningApp.housing_preference}</p>
            <form onSubmit={handleAssignSubmit}>
              <div className="form-group">
                <label className="form-label">Assigned Housing *</label>
                <input 
                  type="text" 
                  name="assigned_housing" 
                  className="form-input" 
                  placeholder="e.g., Dormitory A, Room 205"
                  required 
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setAssigningApp(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Assign Housing
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}