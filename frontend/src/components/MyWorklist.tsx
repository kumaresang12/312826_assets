import { useState, useEffect } from 'react';
import { Search, ChevronDown, ChevronRight, Check } from 'lucide-react';
import { getWorklist, updateTaskStatus } from '../api-client';
import type { WorklistResponse, WorklistClient, TaskStatus } from '../types';

export default function MyWorklist() {
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  
  useEffect(() => {
    loadWorklist();
  }, [searchTerm]);
  
  const loadWorklist = async () => {
    try {
      setLoading(true);
      const data = await getWorklist({ q: searchTerm || undefined });
      setWorklist(data);
      // Expand all clients by default
      setExpandedClients(new Set(data.clients.map(c => c.id)));
    } catch (error) {
      console.error('Failed to load worklist:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const toggleClient = (clientId: string) => {
    setExpandedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) {
        next.delete(clientId);
      } else {
        next.add(clientId);
      }
      return next;
    });
  };
  
  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) {
        next.delete(projectId);
      } else {
        next.add(projectId);
      }
      return next;
    });
  };
  
  const handleMarkComplete = async (taskId: string) => {
    try {
      await updateTaskStatus(taskId, { status: 'Completed' as TaskStatus });
      loadWorklist();
    } catch (error) {
      console.error('Failed to update task:', error);
    }
  };
  
  const getStatusBadgeClass = (status: TaskStatus) => {
    switch (status) {
      case 'Review': return 'badge-task-review';
      case 'Input Required': return 'badge-task-input-required';
      case 'Approval': return 'badge-task-approval';
      case 'Completed': return 'badge-task-completed';
      default: return '';
    }
  };
  
  // Pagination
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
      
      <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
        <div className="card-body" style={{ padding: 'var(--space-4)' }}>
          <div className="search-input-wrapper">
            <Search />
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>
      
      {loading ? (
        <div className="loading-page">
          <div className="loading-spinner" />
        </div>
      ) : (
        <>
          <div className="worklist-section">
            {paginatedClients.map((client: WorklistClient) => (
              <div key={client.id} className="worklist-client">
                <div 
                  className="worklist-client-header"
                  onClick={() => toggleClient(client.id)}
                >
                  <div className="worklist-client-info">
                    <span className={`worklist-client-toggle ${expandedClients.has(client.id) ? 'expanded' : ''}`}>
                      <ChevronDown size={20} />
                    </span>
                    <span className="worklist-client-name">{client.name}</span>
                    <span className="worklist-client-meta">
                      {client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>
                
                {expandedClients.has(client.id) && client.projects.map((project) => (
                  <div key={project.id} className="worklist-project">
                    <div 
                      className="worklist-project-header"
                      onClick={() => toggleProject(project.id)}
                    >
                      <div className="worklist-project-info">
                        <span style={{ color: 'var(--text-tertiary)' }}>
                          {expandedProjects.has(project.id) ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                        </span>
                        <span className="worklist-project-name">{project.name}</span>
                        <span className="worklist-project-meta">
                          {project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>
                    
                    {expandedProjects.has(project.id) && project.steps.map((step) => (
                      <div key={step.id}>
                        <table className="worklist-tasks-table">
                          <thead>
                            <tr>
                              <th style={{ width: '25%' }}>Step</th>
                              <th style={{ width: '35%' }}>Task</th>
                              <th style={{ width: '20%' }}>Status</th>
                              <th style={{ width: '20%' }}>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {step.tasks.map((task) => (
                              <tr key={task.id}>
                                <td style={{ color: 'var(--text-secondary)' }}>{step.name}</td>
                                <td>{task.name}</td>
                                <td>
                                  <span className={`badge ${getStatusBadgeClass(task.status)}`}>
                                    {task.status}
                                  </span>
                                </td>
                                <td>
                                  {task.status !== 'Completed' && (
                                    <button
                                      className="btn btn-sm btn-success"
                                      onClick={() => handleMarkComplete(task.id)}
                                    >
                                      <Check size={14} />
                                      Mark as Completed
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
          
          <div className="card">
            <div className="table-footer">
              <div>
                {worklist?.total_tasks || 0} task{(worklist?.total_tasks || 0) !== 1 ? 's' : ''} across {worklist?.total_clients || 0} client{(worklist?.total_clients || 0) !== 1 ? 's' : ''}
              </div>
              <div className="flex items-center gap-4">
                <div className="per-page-select">
                  <span>Clients per page:</span>
                  <select 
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
                
                {totalPages > 1 && (
                  <div className="pagination">
                    <button 
                      className="pagination-btn"
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(p => p - 1)}
                    >
                      ‹
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                      <button
                        key={page}
                        className={`pagination-btn ${currentPage === page ? 'active' : ''}`}
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </button>
                    ))}
                    <button 
                      className="pagination-btn"
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage(p => p + 1)}
                    >
                      ›
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
