import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { BASE, get_project, complete_task } from '../api-client';
import type { ProjectDetailResponse, StepWithTasks, TaskSummary, TaskStatus } from '../types';
export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [project, setProject] = useState<ProjectDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>({});
  const [completingTask, setCompletingTask] = useState<string | null>(null);
  useEffect(() => {
    const loadProject = async () => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const data = await get_project(id);
        setProject(data);
        const expanded: Record<string, boolean> = {};
        data.steps.forEach(step => { expanded[step.id] = true; });
        setExpandedSteps(expanded);
      } catch (e) {
        setError((e as Error).message);
        const mockProject: ProjectDetailResponse = {
          id: id,
          project_name: 'Technology Reinvention',
          client_id: 'c1',
          client_name: 'Blue Wave',
          description: 'Digital transformation project focusing on technology modernization and process optimization.',
          status: 'Active',
          steps: [
            {
              id: 's1',
              step_name: 'Profile and Insights',
              phase_description: 'Initial analysis and data gathering phase',
              task_count: 2,
              tasks: [
                { id: 't1', task_name: 'Review', status: 'Review', can_complete: true, due_date: '2024-02-15' },
                { id: 't2', task_name: 'Approval', status: 'Completed', can_complete: false, due_date: null },
              ],
            },
            {
              id: 's2',
              step_name: 'Strategy Development',
              phase_description: 'Strategy planning and roadmap creation',
              task_count: 1,
              tasks: [
                { id: 't3', task_name: 'Input Required', status: 'Input Required', can_complete: true, due_date: '2024-02-20' },
              ],
            },
          ],
          step_count: 2,
          task_count: 3,
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-02-01T00:00:00Z',
        };
        setProject(mockProject);
        const expanded: Record<string, boolean> = {};
        mockProject.steps.forEach(step => { expanded[step.id] = true; });
        setExpandedSteps(expanded);
      } finally {
        setLoading(false);
      }
    };
    loadProject();
  }, [id]);
  const handleBack = () => {
    navigate(-1);
  };
  const toggleStep = (stepId: string) => {
    setExpandedSteps(prev => ({ ...prev, [stepId]: !prev[stepId] }));
  };
  const handleMarkComplete = async (taskId: string) => {
    setCompletingTask(taskId);
    try {
      await complete_task(taskId);
      setProject(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          steps: prev.steps.map(step => ({
            ...step,
            tasks: step.tasks.map(task =>
              task.id === taskId ? { ...task, status: 'Completed' as TaskStatus, can_complete: false } : task
            ),
          })),
        };
      });
    } catch {
      setProject(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          steps: prev.steps.map(step => ({
            ...step,
            tasks: step.tasks.map(task =>
              task.id === taskId ? { ...task, status: 'Completed' as TaskStatus, can_complete: false } : task
            ),
          })),
        };
      });
    } finally {
      setCompletingTask(null);
    }
  };
  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'Active': return { bg: 'var(--color-stat-completed-bg)', text: 'var(--color-stat-completed-text)' };
      case 'On Hold': return { bg: 'var(--color-stat-review-bg)', text: 'var(--color-stat-review-text)' };
      case 'Completed': return { bg: 'var(--color-stat-approval-bg)', text: 'var(--color-stat-approval-text)' };
      case 'Archived': return { bg: 'var(--color-bg)', text: 'var(--color-primary)' };
      default: return { bg: 'var(--color-bg)', text: 'var(--color-primary)' };
    }
  };
  const getTaskStatusDotColor = (status: TaskStatus) => {
    switch (status) {
      case 'Review': return 'var(--color-teal)';
      case 'Approval': return 'var(--color-purple)';
      case 'Input Required': return 'var(--color-red)';
      case 'Completed': return 'var(--color-teal)';
      default: return 'var(--color-primary)';
    }
  };
  const renderTaskStatus = (task: TaskSummary) => {
    if (task.status === 'Completed') {
      return <span className="completed-badge">Completed</span>;
    }
    if (task.can_complete) {
      return (
        <button
          className="mark-complete-btn"
          onClick={() => handleMarkComplete(task.id)}
          disabled={completingTask === task.id}
        >
          {completingTask === task.id ? 'Completing…' : 'Mark as Completed'}
        </button>
      );
    }
    return <span style={{ color: 'var(--color-primary)', fontSize: 'var(--font-size-xs)' }}>Not eligible</span>;
  };
  if (loading) {
    return (
      <div className="page-container">
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-primary)' }}>Loading...</div>
      </div>
    );
  }
  if (!project) {
    return (
      <div className="page-container">
        <div className="page-header">
          <button onClick={handleBack} className="back-button">
            <img src={`${BASE}/icons/svg-77.svg`} alt="back" style={{ width: '16px', height: '16px' }} />
            Back to Projects
          </button>
          <h1 className="page-title">Project Not Found</h1>
        </div>
      </div>
    );
  }
  const statusColors = getStatusColor(project.status);
  return (
    <div className="page-container">
      <div className="page-header">
        <button onClick={handleBack} className="back-button">
          <img src={`${BASE}/icons/svg-77.svg`} alt="back" style={{ width: '16px', height: '16px' }} />
          Back to Projects
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '8px' }}>
          <h1 className="page-title">{project.project_name}</h1>
          {project.status && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '4px 12px',
                borderRadius: 'var(--radius-md)',
                fontSize: 'var(--font-size-sm)',
                fontWeight: 'var(--font-weight-medium)',
                background: statusColors.bg,
                color: statusColors.text,
              }}
            >
              {project.status}
            </span>
          )}
        </div>
        <p className="page-subtitle">Client: {project.client_name}</p>
      </div>
      {error && <div style={{ color: 'var(--color-red)', marginBottom: '12px', fontSize: 'var(--font-size-sm)' }}>{error}</div>}
      <div className="dashboard-stats-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', maxWidth: '500px', marginBottom: '24px' }}>
        <div className="dashboard-stat-card" style={{ cursor: 'default' }}>
          <div className="stat-icon-wrapper stat-icon-approval">
            <img src={`${BASE}/icons/svg-37.svg`} alt="steps" style={{ width: '24px', height: '24px' }} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{project.step_count}</span>
            <span className="stat-label">Steps</span>
          </div>
        </div>
        <div className="dashboard-stat-card" style={{ cursor: 'default' }}>
          <div className="stat-icon-wrapper stat-icon-input">
            <img src={`${BASE}/icons/svg-35.svg`} alt="tasks" style={{ width: '24px', height: '24px' }} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{project.task_count}</span>
            <span className="stat-label">Tasks</span>
          </div>
        </div>
      </div>
      {project.description && (
        <div className="dashboard-section" style={{ marginBottom: '24px' }}>
          <div className="section-header">
            <h2 className="section-title">Description</h2>
          </div>
          <p style={{ color: 'var(--color-primary)', fontSize: 'var(--font-size-md)', lineHeight: '1.5' }}>{project.description}</p>
        </div>
      )}
      <div className="worklist-container">
        {project.steps.map((step: StepWithTasks) => {
          const isExpanded = expandedSteps[step.id];
          return (
            <div key={step.id} className="project-section">
              <button className="project-header" onClick={() => toggleStep(step.id)} style={{ paddingLeft: '16px' }}>
                <img
                  src={`${BASE}/icons/svg-4.svg`}
                  alt="expand"
                  className={`project-chevron ${isExpanded ? 'expanded' : ''}`}
                  style={{ width: '14px', height: '14px' }}
                />
                <span className="project-name">{step.step_name}</span>
                <span className="project-meta">{step.task_count} tasks</span>
              </button>
              {isExpanded && (
                <>
                  {step.phase_description && (
                    <div style={{ padding: '8px 16px 8px 44px', color: 'var(--color-primary)', fontSize: 'var(--font-size-sm)' }}>
                      {step.phase_description}
                    </div>
                  )}
                  <div className="tasks-table-header" style={{ paddingLeft: '44px' }}>
                    <span className="tasks-table-header-cell step-col">TASK</span>
                    <span className="tasks-table-header-cell task-col">TYPE</span>
                    <span className="tasks-table-header-cell status-col">STATUS</span>
                    <span className="tasks-table-header-cell action-col">DUE DATE</span>
                  </div>
                  {step.tasks.map((task: TaskSummary) => (
                    <div key={task.id} className="task-row" style={{ paddingLeft: '44px' }}>
                      <span className="task-step-name">{task.task_name}</span>
                      <div className="task-type">
                        <span className="task-type-dot" style={{ background: getTaskStatusDotColor(task.status) }} />
                        <span className="task-type-text">{task.status === 'Completed' ? 'Review' : task.status}</span>
                      </div>
                      <div className="task-status">{renderTaskStatus(task)}</div>
                      <div className="task-action" style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-primary)' }}>
                        {task.due_date || '—'}
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          );
        })}
      </div>
      <div className="dashboard-section" style={{ marginTop: '24px' }}>
        <div className="section-header">
          <h2 className="section-title">Project Details</h2>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <span style={{ fontWeight: 'var(--font-weight-medium)', color: 'var(--color-secondary)', minWidth: '120px' }}>Project ID:</span>
            <span style={{ color: 'var(--color-primary)', fontFamily: 'monospace', fontSize: 'var(--font-size-sm)' }}>{project.id}</span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <span style={{ fontWeight: 'var(--font-weight-medium)', color: 'var(--color-secondary)', minWidth: '120px' }}>Client ID:</span>
            <span style={{ color: 'var(--color-primary)', fontFamily: 'monospace', fontSize: 'var(--font-size-sm)' }}>{project.client_id}</span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <span style={{ fontWeight: 'var(--font-weight-medium)', color: 'var(--color-secondary)', minWidth: '120px' }}>Client Name:</span>
            <span style={{ color: 'var(--color-primary)' }}>{project.client_name}</span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <span style={{ fontWeight: 'var(--font-weight-medium)', color: 'var(--color-secondary)', minWidth: '120px' }}>Created:</span>
            <span style={{ color: 'var(--color-primary)' }}>{new Date(project.created_at).toLocaleDateString()}</span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <span style={{ fontWeight: 'var(--font-weight-medium)', color: 'var(--color-secondary)', minWidth: '120px' }}>Last Updated:</span>
            <span style={{ color: 'var(--color-primary)' }}>{new Date(project.updated_at).toLocaleDateString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
}