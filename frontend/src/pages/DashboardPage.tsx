import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { get_guardian_dashboard, add_dependent } from '../api-client';
import { RELATIONSHIP_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { GuardianDashboardResponse, DependentResponse, DependentRequest } from '../types';

export default function DashboardPage() {
  const { id } = useParams<{ id: string }>();
  const [dashboard, setDashboard] = useState<GuardianDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState<DependentRequest>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    relationship: 'child'
  });
  const [addingDependent, setAddingDependent] = useState(false);
  const [addError, setAddError] = useState('');

  useEffect(() => {
    if (id) {
      loadDashboard();
    }
  }, [id]);

  const loadDashboard = async () => {
    if (!id) return;
    
    try {
      const data = await get_guardian_dashboard(id);
      setDashboard(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddDependent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    setAddingDependent(true);
    setAddError('');

    try {
      await add_dependent(id, addForm);
      setShowAddModal(false);
      setAddForm({
        first_name: '',
        last_name: '',
        date_of_birth: '',
        relationship: 'child'
      });
      await loadDashboard();
    } catch (err) {
      setAddError((err as Error).message);
    } finally {
      setAddingDependent(false);
    }
  };

  const dependentColumns = [
    { key: 'first_name' as keyof DependentResponse, header: 'First Name' },
    { key: 'last_name' as keyof DependentResponse, header: 'Last Name' },
    { key: 'age' as keyof DependentResponse, header: 'Age' },
    {
      key: 'relationship' as keyof DependentResponse,
      header: 'Relationship',
      render: (value: DependentResponse[keyof DependentResponse]) => (
        <span className="status-pill status-verified">
          {String(value).charAt(0).toUpperCase() + String(value).slice(1)}
        </span>
      )
    },
    {
      key: 'created_at' as keyof DependentResponse,
      header: 'Added',
      render: (value: DependentResponse[keyof DependentResponse]) => 
        new Date(String(value)).toLocaleDateString()
    }
  ];

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Loading guardian dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="form-error">{error}</div>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="card">
        <div className="form-error">Dashboard data not found</div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1>Guardian Dashboard</h1>
        <p>Welcome, {dashboard.guardian.first_name} {dashboard.guardian.last_name}</p>
      </div>

      <div className="dashboard-grid">
        <div className="stat-card">
          <h3>{dashboard.summary.total_dependents}</h3>
          <p>Total Dependents</p>
        </div>
        <div className="stat-card">
          <h3>{dashboard.summary.verified_dependents}</h3>
          <p>Verified Dependents</p>
        </div>
        <div className="stat-card">
          <h3>{dashboard.summary.pending_verification}</h3>
          <p>Pending Verification</p>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2>Dependents</h2>
          <button 
            className="btn btn-primary"
            onClick={() => setShowAddModal(true)}
          >
            Add Dependent
          </button>
        </div>

        <DataTable data={dashboard.dependents} columns={dependentColumns} />
      </div>

      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Add Dependent</h3>
              <button 
                className="modal-close"
                onClick={() => setShowAddModal(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAddDependent}>
              <div className="form-group">
                <label>
                  First Name <span className="required">*</span>
                </label>
                <input
                  type="text"
                  value={addForm.first_name}
                  onChange={(e) => setAddForm({ ...addForm, first_name: e.target.value })}
                  required
                  maxLength={50}
                />
              </div>

              <div className="form-group">
                <label>
                  Last Name <span className="required">*</span>
                </label>
                <input
                  type="text"
                  value={addForm.last_name}
                  onChange={(e) => setAddForm({ ...addForm, last_name: e.target.value })}
                  required
                  maxLength={50}
                />
              </div>

              <div className="form-group">
                <label>
                  Date of Birth <span className="required">*</span>
                </label>
                <input
                  type="date"
                  value={addForm.date_of_birth}
                  onChange={(e) => setAddForm({ ...addForm, date_of_birth: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>
                  Relationship <span className="required">*</span>
                </label>
                <select
                  value={addForm.relationship}
                  onChange={(e) => setAddForm({ ...addForm, relationship: e.target.value as typeof addForm.relationship })}
                  required
                >
                  {RELATIONSHIP_OPTIONS.map((rel) => (
                    <option key={rel} value={rel}>
                      {rel.charAt(0).toUpperCase() + rel.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              {addError && <div className="form-error">{addError}</div>}

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button 
                  type="button" 
                  className="btn btn-outline"
                  onClick={() => setShowAddModal(false)}
                  disabled={addingDependent}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={addingDependent}
                >
                  {addingDependent ? 'Adding...' : 'Add Dependent'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}