import { useState, useEffect } from 'react';
import { Search, X, Filter } from 'lucide-react';
import { getWorklist, getWorklistFilters } from '../api-client';
import type { WorklistResponse, FilterOptions, TaskStatus } from '../types';

export default function WorklistFilter() {
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [filters, setFilters] = useState<FilterOptions | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Filter state
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Pagination
  const [resultsPerPage, setResultsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  
  useEffect(() => {
    loadFilters();
  }, []);
  
  useEffect(() => {
    loadWorklist();
  }, [selectedClients, selectedStatus, searchTerm]);
  
  const loadFilters = async () => {
    try {
      const data = await getWorklistFilters();
      setFilters(data);
    } catch (error) {
      console.error('Failed to load filters:', error);
    }
  };
  
  const loadWorklist = async () => {
    try {
      setLoading(true);
      const data = await getWorklist({
        q: searchTerm || undefined,
        status: selectedStatus as TaskStatus || undefined,
      });
      
      // Filter by selected clients
      if (selectedClients.length > 0) {
        data.clients = data.clients.filter(c => selectedClients.includes(c.id));
        data.total_clients = data.clients.length;
        data.total_tasks = data.clients.reduce((sum, c) => sum + c.task_count, 0);
      }
      
      setWorklist(data);
      setCurrentPage(1);
    } catch (error) {
      console.error('Failed to load worklist:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const toggleClient = (clientId: string) => {
    setSelectedClients(prev => 
      prev.includes(clientId) 
        ? prev.filter(id => id !== clientId)
        : [...prev, clientId]
    );
  };
  
  const clearAllFilters = () => {
    setSelectedClients([]);
    setSelectedStatus(null);
    setSearchTerm('');
  };
  
  const activeFilterCount = selectedClients.length + (selectedStatus ? 1 : 0);
  
  // Flatten tasks for table display
  const allTasks = worklist?.clients.flatMap(client =>
    client.projects.flatMap(project =>
      project.steps.flatMap(step =>
        step.tasks.map(task => ({
          ...task,
          clientName: client.name,
          projectName: project.name,
          stepName: step.name,
        }))
      )
    )
  ) || [];
  
  // Pagination
  const totalTasks = allTasks.length;
  const totalPages = Math.ceil(totalTasks / resultsPerPage);
  const paginatedTasks = allTasks.slice(
    (currentPage - 1) * resultsPerPage,
    currentPage * resultsPerPage
  );
  const startItem = (currentPage - 1) * resultsPerPage + 1;
  const endItem = Math.min(currentPage * resultsPerPage, totalTasks);
  
  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'Review': return 'badge-task-review';
      case 'Input Required': return 'badge-task-input-required';
      case 'Approval': return 'badge-task-approval';
      case 'Completed': return 'badge-task-completed';
      default: return '';
    }
  };
  
  return (
    <div>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Worklist Filter</h1>
            <p className="page-subtitle">Filter and search your assigned tasks</p>
          </div>
        </div>
      </div>
      
      {/* Filter Panel */}
      <div className="filter-panel">
        <div className="filter-panel-header">
          <div className="flex items-center gap-2">
            <Filter size={20} />
            <span className="filter-panel-title">Filters</span>
          </div>
          {activeFilterCount > 0 && (
            <button className="btn btn-ghost btn-sm" onClick={clearAllFilters}>
              <X size={14} />
              Clear All
            </button>
          )}
        </div>
        
        {/* Search */}
        <div className="search-input-wrapper" style={{ marginBottom: 'var(--space-4)' }}>
          <Search />
          <input
            type="text"
            className="search-input"
            placeholder="Search tasks, steps, projects..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        {/* Client Filter Chips */}
        <div style={{ marginBottom: 'var(--space-4)' }}>
          <label className="form-label" style={{ marginBottom: 'var(--space-2)' }}>Clients</label>
          <div className="filter-chips">
            <button 
              className={`filter-chip ${selectedClients.length === 0 ? 'active' : ''}`}
              onClick={() => setSelectedClients([])}
            >
              All
            </button>
            {filters?.clients.map(client => (
              <button
                key={client.id}
                className={`filter-chip ${selectedClients.includes(client.id) ? 'active' : ''}`}
                onClick={() => toggleClient(client.id)}
              >
                {client.name}
                {selectedClients.includes(client.id) && (
                  <span className="filter-chip-remove">
                    <X size={10} />
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
        
        {/* Status Filter */}
        <div style={{ marginBottom: 'var(--space-4)' }}>
          <label className="form-label" style={{ marginBottom: 'var(--space-2)' }}>Status</label>
          <div className="filter-chips">
            <button 
              className={`filter-chip ${!selectedStatus ? 'active' : ''}`}
              onClick={() => setSelectedStatus(null)}
            >
              All
            </button>
            {filters?.statuses.map(status => (
              <button
                key={status}
                className={`filter-chip ${selectedStatus === status ? 'active' : ''}`}
                onClick={() => setSelectedStatus(selectedStatus === status ? null : status)}
              >
                {status}
                {selectedStatus === status && (
                  <span className="filter-chip-remove">
                    <X size={10} />
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
        
        <div className="filter-actions">
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
            Showing {startItem}–{endItem} of {totalTasks} results
          </span>
          <button className="btn btn-primary">
            Apply{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </button>
        </div>
      </div>
      
      {/* Results Table */}
      <div className="card">
        {loading ? (
          <div className="loading-page">
            <div className="loading-spinner" />
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Project</th>
                    <th>Step</th>
                    <th>Task</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedTasks.length === 0 ? (
                    <tr>
                      <td colSpan={5}>
                        <div className="empty-state">
                          <p className="empty-state-description">No tasks match your filters</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    paginatedTasks.map((task) => (
                      <tr key={task.id}>
                        <td>{task.clientName}</td>
                        <td>{task.projectName}</td>
                        <td>{task.stepName}</td>
                        <td>{task.name}</td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(task.status)}`}>
                            {task.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            
            <div className="table-footer">
              <div className="per-page-select">
                <span>Results per page:</span>
                <select 
                  value={resultsPerPage} 
                  onChange={(e) => {
                    setResultsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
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
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(page => (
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
          </>
        )}
      </div>
    </div>
  );
}
