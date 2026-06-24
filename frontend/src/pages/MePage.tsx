import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_current_profile, get_onboarding_checklist, complete_onboarding_task } from '../api-client';
import type { UserProfileResponse, OnboardingChecklistResponse, OnboardingTaskResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfileResponse | null>(null);
  const [checklist, setChecklist] = useState<OnboardingChecklistResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [completingTask, setCompletingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const loadData = async () => {
      try {
        const [profileData, checklistData] = await Promise.all([
          get_current_profile(),
          get_onboarding_checklist()
        ]);
        setProfile(profileData);
        setChecklist(checklistData);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleCompleteTask = async (task: OnboardingTaskResponse) => {
    if (task.is_completed) return;
    setCompletingTask(task.id);
    try {
      await complete_onboarding_task(task.id);
      setChecklist(prev => {
        if (!prev) return prev;
        const updatedTasks = prev.tasks.map(t =>
          t.id === task.id ? { ...t, is_completed: true, completed_at: new Date().toISOString() } : t
        );
        const completedCount = updatedTasks.filter(t => t.is_completed).length;
        return {
          ...prev,
          tasks: updatedTasks,
          completed_count: completedCount,
          progress_percentage: Math.round((completedCount / prev.total_count) * 100)
        };
      });
      setToast('Task completed!');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCompletingTask(null);
    }
  };
  const getCategoryClass = (category: string) => {
    return `pill pill-${category}`;
  };
  if (loading) {
    return (
      <div>
        <div className="stats-grid">
          {[1, 2, 3].map(i => (
            <div key={i} className="stat-card">
              <div className="skeleton skeleton-text" style={{ width: '60%' }}></div>
              <div className="skeleton skeleton-title" style={{ width: '40%', height: '32px', marginTop: '8px' }}></div>
            </div>
          ))}
        </div>
        <div className="card">
          <div className="card-header">
            <div className="skeleton skeleton-title" style={{ width: '150px' }}></div>
          </div>
          <div className="card-body">
            {[1, 2, 3, 4].map(i => (
              <div key={i} style={{ display: 'flex', gap: '14px', padding: '16px 0', borderBottom: '1px solid var(--color-border)' }}>
                <div className="skeleton" style={{ width: '22px', height: '22px', borderRadius: '4px' }}></div>
                <div style={{ flex: 1 }}>
                  <div className="skeleton skeleton-text" style={{ width: '70%' }}></div>
                  <div className="skeleton skeleton-text" style={{ width: '90%' }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (error) {
    return <div className="message-box error">{error}</div>;
  }
  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Onboarding Progress</div>
          <div className="stat-value">{checklist?.progress_percentage || 0}%</div>
          <div className="progress-bar-container">
            <div className="progress-bar" style={{ width: `${checklist?.progress_percentage || 0}%` }}></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Tasks Completed</div>
          <div className="stat-value">{checklist?.completed_count || 0} / {checklist?.total_count || 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Email Status</div>
          <div className={`verified-badge ${profile?.email_verified ? 'verified' : 'unverified'}`}>
            {profile?.email_verified ? '✓ Verified' : '⚠ Unverified'}
          </div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Welcome, {profile?.full_name}!</h3>
            <button className="btn btn-secondary" onClick={() => navigate('/profile')}>Edit Profile</button>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>Email</div>
                <div>{profile?.email}</div>
              </div>
              <div>
                <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>Student ID</div>
                <div>{profile?.student_id}</div>
              </div>
              {profile?.phone && (
                <div>
                  <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>Phone</div>
                  <div>{profile.phone}</div>
                </div>
              )}
              <div>
                <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>Member Since</div>
                <div>{profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : '-'}</div>
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Onboarding Tasks</h3>
          </div>
          <div className="card-body" style={{ padding: '0 20px' }}>
            {checklist?.tasks && checklist.tasks.length > 0 ? (
              <ul className="task-list">
                {checklist.tasks.sort((a, b) => a.order - b.order).map(task => (
                  <li key={task.id} className="task-item">
                    <div
                      className={`task-checkbox ${task.is_completed ? 'completed' : ''}`}
                      onClick={() => handleCompleteTask(task)}
                      style={{ cursor: task.is_completed || completingTask === task.id ? 'default' : 'pointer', opacity: completingTask === task.id ? 0.5 : 1 }}
                    ></div>
                    <div className="task-content">
                      <div className="task-title" style={{ textDecoration: task.is_completed ? 'line-through' : 'none', opacity: task.is_completed ? 0.7 : 1 }}>
                        {task.title}
                        <span className={getCategoryClass(task.category)} style={{ marginLeft: '10px' }}>{task.category}</span>
                      </div>
                      <div className="task-description">{task.description}</div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
                No onboarding tasks available.
              </div>
            )}
          </div>
        </div>
      </div>
      {toast && <div className={`toast ${toast.includes('completed') ? 'success' : 'error'}`}>{toast}</div>}
    </div>
  );
}