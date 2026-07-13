import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_student_profile, create_student_profile, update_student_profile } from '../api-client';
import type { StudentProfileResponse, CreateStudentProfileRequest, UpdateStudentProfileRequest, GradeLevel } from '../types';
import { GRADE_LEVEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function StudentProfilesPage() {
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState<StudentProfileResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingProfile, setEditingProfile] = useState<StudentProfileResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateStudentProfileRequest>({
    user_id: '',
    first_name: '',
    last_name: '',
    date_of_birth: '',
    country: '',
    timezone: '',
    grade_level: 'elementary',
    school: '',
    learning_goals: []
  });
  const [editForm, setEditForm] = useState<UpdateStudentProfileRequest>({});
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    grade_level: '',
    country: ''
  });

  useEffect(() => {
    loadProfiles();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadProfiles = async () => {
    try {
      const userId = localStorage.getItem('user_id');
      if (userId) {
        try {
          const profile = await get_student_profile(userId);
          setProfiles([profile]);
        } catch (err) {
          // Profile doesn't exist yet
          setProfiles([]);
        }
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    
    try {
      const userId = localStorage.getItem('user_id');
      if (!userId) throw new Error('User not logged in');
      
      const profileData = {
        ...createForm,
        user_id: userId,
        learning_goals: createForm.learning_goals || []
      };
      
      const newProfile = await create_student_profile(profileData);
      setProfiles([newProfile]);
      setShowCreateForm(false);
      setCreateForm({
        user_id: '',
        first_name: '',
        last_name: '',
        date_of_birth: '',
        country: '',
        timezone: '',
        grade_level: 'elementary',
        school: '',
        learning_goals: []
      });
      setToast('Profile created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setCreating(false);
    }
  };

  const handleEdit = (profile: StudentProfileResponse) => {
    setEditingProfile(profile);
    setEditForm({
      first_name: profile.first_name,
      last_name: profile.last_name,
      date_of_birth: profile.date_of_birth,
      country: profile.country,
      timezone: profile.timezone,
      grade_level: profile.grade_level,
      school: profile.school,
      learning_goals: profile.learning_goals
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProfile) return;

    setUpdating(true);
    try {
      const updated = await update_student_profile(editingProfile.id, editForm);
      setProfiles(prev => prev.map(p => p.id === updated.id ? updated : p));
      setEditingProfile(null);
      setToast('Profile updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdating(false);
    }
  };

  const handleViewDetails = (profile: StudentProfileResponse) => {
    navigate(`/profile/${profile.id}`);
  };

  const filteredProfiles = profiles.filter(profile => {
    if (filters.grade_level && profile.grade_level !== filters.grade_level) return false;
    if (filters.country && !profile.country.toLowerCase().includes(filters.country.toLowerCase())) return false;
    return true;
  });

  const columns: Column<StudentProfileResponse>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { 
      key: 'grade_level', 
      header: 'Grade Level',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {String(value).charAt(0).toUpperCase() + String(value).slice(1)}
        </span>
      )
    },
    { key: 'school', header: 'School' },
    { key: 'country', header: 'Country' },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => handleEdit(row)} className="btn btn-sm btn-primary">
            Edit
          </button>
          <button onClick={() => handleViewDetails(row)} className="btn btn-sm btn-secondary">
            View Details
          </button>
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading profiles...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Student Profile</h1>
        <p className="page-subtitle">Manage your student information</p>
      </div>

      {profiles.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <h3>No profile created yet</h3>
            <p>Create your student profile to get started</p>
            <button 
              onClick={() => setShowCreateForm(true)}
              className="btn btn-primary"
              style={{ marginTop: '1rem' }}
            >
              Create Profile
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="filters">
            <div className="filter-group">
              <label>Grade Level</label>
              <select
                value={filters.grade_level}
                onChange={(e) => setFilters(prev => ({ ...prev, grade_level: e.target.value }))}
              >
                <option value="">All Grades</option>
                {GRADE_LEVEL_OPTIONS.map(level => (
                  <option key={level} value={level}>
                    {level.charAt(0).toUpperCase() + level.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label>Country</label>
              <input
                type="text"
                placeholder="Search by country"
                value={filters.country}
                onChange={(e) => setFilters(prev => ({ ...prev, country: e.target.value }))}
              />
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Your Profile</h2>
              <button 
                onClick={() => setShowCreateForm(true)}
                className="btn btn-primary"
              >
                Edit Profile
              </button>
            </div>
            <DataTable data={filteredProfiles} columns={columns} />
          </div>
        </>
      )}

      {showCreateForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {profiles.length === 0 ? 'Create Profile' : 'Edit Profile'}
              </h2>
              <button 
                className="modal-close"
                onClick={() => setShowCreateForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.first_name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, first_name: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.last_name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, last_name: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Date of Birth *</label>
                <input
                  type="date"
                  className="form-input"
                  value={createForm.date_of_birth}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Country *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.country}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, country: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Timezone *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.timezone}
                  placeholder="e.g. America/New_York"
                  onChange={(e) => setCreateForm(prev => ({ ...prev, timezone: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Grade Level</label>
                <select
                  className="form-select"
                  value={createForm.grade_level}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, grade_level: e.target.value as GradeLevel }))}
                >
                  {GRADE_LEVEL_OPTIONS.map(level => (
                    <option key={level} value={level}>
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">School</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.school || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, school: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Learning Goals</label>
                <textarea
                  className="form-textarea"
                  value={createForm.learning_goals?.join('\n') || ''}
                  onChange={(e) => setCreateForm(prev => ({ 
                    ...prev, 
                    learning_goals: e.target.value.split('\n').filter(g => g.trim())
                  }))}
                  placeholder="Enter each goal on a new line"
                />
              </div>

              <div className="modal-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCreateForm(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={creating}
                >
                  {creating ? 'Creating...' : 'Create Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingProfile && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Profile</h2>
              <button 
                className="modal-close"
                onClick={() => setEditingProfile(null)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleUpdate}>
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.first_name || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, first_name: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.last_name || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, last_name: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  type="date"
                  className="form-input"
                  value={editForm.date_of_birth || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Country</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.country || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, country: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Timezone</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.timezone || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, timezone: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Grade Level</label>
                <select
                  className="form-select"
                  value={editForm.grade_level || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, grade_level: e.target.value as GradeLevel }))}
                >
                  {GRADE_LEVEL_OPTIONS.map(level => (
                    <option key={level} value={level}>
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">School</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.school || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, school: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Learning Goals</label>
                <textarea
                  className="form-textarea"
                  value={editForm.learning_goals?.join('\n') || ''}
                  onChange={(e) => setEditForm(prev => ({ 
                    ...prev, 
                    learning_goals: e.target.value.split('\n').filter(g => g.trim())
                  }))}
                  placeholder="Enter each goal on a new line"
                />
              </div>

              <div className="modal-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setEditingProfile(null)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={updating}
                >
                  {updating ? 'Updating...' : 'Update Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}