import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_onboarding_steps, complete_onboarding_step } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { OnboardingStepResponse, OnboardingStepsResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<OnboardingStepsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [completingStep, setCompletingStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<{ status: string; required: boolean | null }>({
    status: 'all',
    required: null,
  });

  useEffect(() => {
    const loadOnboardingSteps = async () => {
      const storedStudent = localStorage.getItem('student');
      if (!storedStudent) {
        setError('Student not found');
        setLoading(false);
        return;
      }

      try {
        const studentData = JSON.parse(storedStudent);
        const response = await get_onboarding_steps(studentData.id);
        setData(response);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadOnboardingSteps();
  }, []);

  const handleCompleteStep = async (stepId: string) => {
    const storedStudent = localStorage.getItem('student');
    if (!storedStudent || !data) return;

    const studentData = JSON.parse(storedStudent);
    setCompletingStep(stepId);

    try {
      await complete_onboarding_step(stepId, {
        student_id: studentData.id,
        completion_data: { completed_via: 'dashboard' },
      });

      const updatedSteps = data.steps.map(step =>
        step.id === stepId
          ? { ...step, is_completed: true, completed_at: new Date().toISOString() }
          : step
      );

      const completedCount = updatedSteps.filter(step => step.is_completed).length;
      const completionPercentage = Math.round((completedCount / updatedSteps.length) * 100);

      setData({
        steps: updatedSteps,
        completion_percentage: completionPercentage,
      });

      setToast('Step completed successfully!');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setCompletingStep(null);
    }
  };

  const getProgressColor = (percentage: number) => {
    if (percentage <= 33) return 'progress-low';
    if (percentage <= 66) return 'progress-medium';
    return 'progress-high';
  };

  const filteredSteps = data?.steps.filter(step => {
    if (filters.status === 'completed' && !step.is_completed) return false;
    if (filters.status === 'pending' && step.is_completed) return false;
    if (filters.required !== null && step.is_required !== filters.required) return false;
    return true;
  }) || [];

  const columns: Column<OnboardingStepResponse>[] = [
    {
      key: 'step_name',
      header: 'Step',
      render: (value, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '1.2rem' }}>
            {row.is_completed ? '✓' : '○'}
          </span>
          <div>
            <div style={{ fontWeight: '500' }}>{String(value)}</div>
            {row.is_required && (
              <small style={{ color: 'var(--error)' }}>Required</small>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'step_description',
      header: 'Description',
    },
    {
      key: 'is_completed',
      header: 'Status',
      render: (value) => (
        <span className={`badge ${value ? 'badge-success' : 'badge-warning'}`}>
          {value ? 'Completed' : 'Pending'}
        </span>
      ),
    },
    {
      key: 'completed_at',
      header: 'Completed',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : '-',
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        !row.is_completed && (
          <button
            className="btn btn-primary btn-sm"
            onClick={() => handleCompleteStep(String(value))}
            disabled={completingStep === String(value)}
          >
            {completingStep === String(value) ? 'Completing...' : 'Complete'}
          </button>
        )
      ),
    },
  ];

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-description">Track your onboarding progress and complete required steps</p>
      </div>

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}

      {error && (
        <div style={{ marginBottom: '1rem', color: 'var(--error)' }}>
          {error}
        </div>
      )}

      {data && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{data.completion_percentage}%</div>
              <div className="stat-label">Profile Complete</div>
              <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
                <div 
                  className={`progress-fill ${getProgressColor(data.completion_percentage)}`}
                  style={{ width: `${data.completion_percentage}%` }}
                />
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-value">
                {data.steps.filter(step => step.is_completed).length}
              </div>
              <div className="stat-label">Steps Completed</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">
                {data.steps.filter(step => !step.is_completed && step.is_required).length}
              </div>
              <div className="stat-label">Required Remaining</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{data.steps.length}</div>
              <div className="stat-label">Total Steps</div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Onboarding Steps</h2>
            </div>
            <div className="card-body">
              <div className="filters">
                <div className="filter-group">
                  <label className="filter-label">Status</label>
                  <select
                    className="form-select"
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                  >
                    <option value="all">All Steps</option>
                    <option value="completed">Completed</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>
                <div className="filter-group">
                  <label className="filter-label">
                    <input
                      type="checkbox"
                      className="form-checkbox"
                      checked={filters.required === true}
                      onChange={(e) => setFilters({ 
                        ...filters, 
                        required: e.target.checked ? true : null 
                      })}
                    />
                    Required Only
                  </label>
                </div>
              </div>

              <DataTable
                data={filteredSteps}
                columns={columns}
                emptyMessage="No onboarding steps found."
              />
            </div>
          </div>

          <div style={{ marginTop: '2rem' }}>
            <button 
              className="btn btn-primary"
              onClick={() => navigate('/profile')}
            >
              Complete Profile
            </button>
          </div>
        </>
      )}
    </div>
  );
}