import { useState, useEffect } from 'react';
import { Search, ChevronDown, ChevronRight, Check } from 'lucide-react';
import { getWorklist, updateTask } from '../api-client';
import type { WorklistResponse, WorklistClient, TaskStatus } from '../types';

function getStatusBadgeClass(status: TaskStatus): string {
  switch (status) {
    case 'Completed':
      return 'badge-success';
    case 'Approval':
      return 'badge-warning';
    case 'Input Required':
      return 'badge-danger';
    case 'Review':
      return 'badge-info';
    default:
      return 'badge-gray';
  }
}

export default function MyWorklist() {
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    loadData();
  }, [search]);

  async function loadData() {
    setLoading(true);
    try {
      const data = await getWorklist(undefined, search || undefined);
      setWorklist(data);
      // Expand first client by default
      if (data.clients.length > 0) {
        setExpandedClients(new Set([data.clients[0].id]));
        if (data.clients[0].projects.length > 0) {
          setExpandedProjects(new Set([data.clients[0].projects[0].id]));
        }
      }
    } catch (error) {
      console.error('Failed to load worklist:', error);
    } finally {
      setLoading(false);
    }
  }

  function toggleClient(clientId: string) {
    setExpandedClients((prev) => {
      const next = new Set(prev);
      if (next.has(clientId)) {
        next.delete(clientId);
      } else {
        next.add(clientId);
      }
      return next;
    });
  }

  function toggleProject(projectId: string) {
    setExpandedProjects((prev) => {
      const next = new Set(prev);
      if (next.has(projectId)) {
        next.delete(projectId);
      } else {
        next.add(projectId);
      }
      return next;
    });
  }

  async function handleMarkComplete(taskId: string) {
    try {
      await updateTask(taskId, { status: 'Completed' });
      loadData();
    } catch (error) {
      console.error('Failed to update task:', error);
    }
  }

  const paginatedClients = worklist?.clients.slice(
    (currentPage - 1) * clientsPerPage,
    currentPage * clientsPerPage
  ) || [];

  const totalPages = Math.ceil((worklist?.clients.length || 0) / clientsPerPage);

  return (
    <div>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">My Worklist</h1>
            <p className="page-subtitle">Tasks assigned to you across all projects</p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="search-input-wrapper" style={{ width: '350px' }}>
            <Search />
            <input
              type="text"
              className="form-input search-input"
              placeholder="Search clients, projects or steps..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center' }}>
            <span className="loading-spinner"></span>
          </div>
        ) : !worklist || worklist.clients.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No tasks found</div>
            <div className="empty-state-description">
              {search ? 'Try adjusting your search terms' : 'You have no assigned tasks at this time'}
            </div>
          </div>
        ) : (
          <div>
            {paginatedClients.map((client) => (
              <WorklistClientSection
                key={client.id}
                client={client}
                isExpanded={expandedClients.has(client.id)}
                onToggle={() => toggleClient(client.id)}
                expandedProjects={expandedProjects}
                onToggleProject={toggleProject}
                onMarkComplete={handleMarkComplete}
              />
            ))}
          </div>
        )}

        {worklist && worklist.clients.length > 0 && (
          <div className="table-footer">
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
              <span>
                {worklist.total_tasks} tasks across {worklist.total_clients} clients
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <span style={{ fontSize: 'var(--font-size-sm)' }}>Clients per page:</span>
                <select
                  className="form-select"
                  style={{ width: '80px', padding: 'var(--space-1) var(--space-2)' }}
                  value={clientsPerPage}
                  onChange={(e) => {
                    setClientsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                </select>
              </div>
            </div>
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="pagination-btn"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => p - 1)}
                >
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    className={`pagination-btn ${page === currentPage ? 'active' : ''}`}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                ))}
                <button
                  className="pagination-btn"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

interface WorklistClientSectionProps {
  client: WorklistClient;
  isExpanded: boolean;
  onToggle: () => void;
  expandedProjects: Set<string>;
  onToggleProject: (id: string) => void;
  onMarkComplete: (taskId: string) => void;
}

function WorklistClientSection({
  client,
  isExpanded,
  onToggle,
  expandedProjects,
  onToggleProject,
  onMarkComplete,
}: WorklistClientSectionProps) {
  return (
    <div className="worklist-client">
      <div className="worklist-client-header" onClick={onToggle}>
        <div className="worklist-client-info">
          {isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
          <span className="worklist-client-name">{client.name}</span>
          <span className="worklist-client-stats">
            · {client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}
          </span>
        </div>
      </div>
      
      {isExpanded && (
        <div>
          {client.projects.map((project) => (
            <div key={project.id} className="worklist-project">
              <div 
                className="worklist-project-header" 
                onClick={() => onToggleProject(project.id)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  {expandedProjects.has(project.id) ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  <span className="worklist-project-name">{project.name}</span>
                </div>
                <span className="worklist-project-stats">
                  {project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}
                </span>
              </div>

              {expandedProjects.has(project.id) && project.steps.map((step) => (
                <div key={step.id} className="worklist-step">
                  <div className="worklist-step-header">{step.name}</div>
                  {step.tasks.map((task) => (
                    <div key={task.id} className="worklist-task">
                      <div className="worklist-task-title">{task.title}</div>
                      <div className="worklist-task-actions">
                        <span className={`badge ${getStatusBadgeClass(task.status)}`}>
                          {task.status}
                        </span>
                        {task.status !== 'Completed' && (
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => onMarkComplete(task.id)}
                          >
                            <Check size={14} />
                            Mark as Completed
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
