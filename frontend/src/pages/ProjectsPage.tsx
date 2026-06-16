import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ProjectResponse, ProjectListParams, ProjectCreateRequest, ClientResponse } from '../types';
import { get_projects, get_clients, create_project, delete_project, BASE } from '../api-client';
import { PROJECT_STATUS_OPTIONS } from '../types';

interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

const STATUS_BADGE_COLORS: Record<string, string> = {
  active: '#10B981',
  completed: '#3B82F6',
  on_hold: '#F59E0B',
  archived: '#6B7280'
};

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [filters, setFilters] = useState<ProjectListParams>({ page: 1, page_size: 10, sort_by: 'created_at', order: 'desc' });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState<ProjectCreateRequest>({ name: '', client_id: '', description: '', status: 'active' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadProjects = async (params: ProjectListParams) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await get_projects(params);
      setProjects(res.items);
      setPagination(res.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const loadClients = async () => {
    try {
      const res = await get_clients({ page_size: 100 });
      setClients(res.items);
    } catch (e) {
      console.error('Failed to load clients:', e);
    }
  };

  useEffect(() => {
    loadClients();
  }, []);

  useEffect(() => {
    loadProjects(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof ProjectListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined, page: 1 }));
  };

  const handleRowClick = (project: ProjectResponse) => {
    navigate(`/projects/${project.id}`);
  };

  const handleDelete = async (e: React.MouseEvent, project: ProjectResponse) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this project?')) return;
    try {
      await delete_project(project.id);
      setToast('Project deleted successfully');
      loadProjects(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.client_id) {
      setToast('Please fill in required fields');
      return;
    }
    setIsSubmitting(true);
    try {
      await create_project(formData);
      setToast('Project created successfully');
      setShowModal(false);
      setFormData({ name: '', client_id: '', description: '', status: 'active' });
      loadProjects(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };

  const handlePageSizeChange = (newSize: number) => {
    setFilters(prev => ({ ...prev, page_size: newSize, page: 1 }));
  };

  const handleSort = (col: string) => {
    setFilters(prev => ({
      ...prev,
      sort_by: col,
      order: prev.sort_by === col && prev.order === 'asc' ? 'desc' : 'asc'
    }));
  };

  const renderSortIcon = (col: string) => {
    return (
      <img
        src={`${BASE}/icons/button-2.svg`}
        alt="sort"
        style={{ width: 12, height: 12, opacity: filters.sort_by === col ? 1 : 0.5, transform: filters.sort_by === col && filters.order === 'asc' ? 'rotate(180deg)' : 'none' }}
      />
    );
  };

  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);

  return (
    <div style={{ width: '100%', maxWidth: 1298, padding: '64px 0 0 0', minHeight: '100%' }}>
      <div style={{ padding: '0 8px' }}>
        <div style={{ marginBottom: 15 }}>
          <h1 style={{ fontFamily: 'Inter', fontSize: 24, fontWeight: 500, lineHeight: '32px', color: '#1B203C', marginBottom: 2 }}>Projects</h1>
          <p style={{ fontFamily: 'Inter', fontSize: 14, fontWeight: 400, lineHeight: '20px', color: '#75787A' }}>Manage your projects across all clients</p>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <input
              type="text"
              placeholder="Search projects..."
              value={filters.search || ''}
              onChange={e => handleFilterChange('search', e.target.value)}
              style={{ width: '100%', height: 44, padding: '13px 16px 13px 40px', background: '#FCFCFC', border: '1px solid #E1E6EA', borderRadius: 8, fontFamily: 'Inter', fontSize: 14, color: '#1B203C', outline: 'none' }}
            />
            <img src={`${BASE}/icons/container.svg`} alt="search" style={{ position: 'absolute', left: 14, top: 14, width: 16, height: 16 }} />
          </div>
          <select
            value={filters.client_id || ''}
            onChange={e => handleFilterChange('client_id', e.target.value)}
            style={{ height: 44, padding: '0 16px', background: '#FCFCFC', border: '1px solid #E1E6EA', borderRadius: 8, fontFamily: 'Inter', fontSize: 14, color: '#1B203C', outline: 'none', minWidth: 140 }}
          >
            <option value="">All Clients</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select
            value={filters.status || ''}
            onChange={e => handleFilterChange('status', e.target.value)}
            style={{ height: 44, padding: '0 16px', background: '#FCFCFC', border: '1px solid #E1E6EA', borderRadius: 8, fontFamily: 'Inter', fontSize: 14, color: '#1B203C', outline: 'none', minWidth: 120 }}
          >
            <option value="">All Status</option>
            {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <button
            onClick={() => setShowModal(true)}
            style={{ height: 44, padding: '0 20px', background: 'linear-gradient(160deg, #64C4BC, #C09559)', border: 'none', borderRadius: 8, fontFamily: 'Inter', fontSize: 14, fontWeight: 500, color: '#FFFFFF', cursor: 'pointer', whiteSpace: 'nowrap' }}
          >
            Create Project
          </button>
        </div>
        <div style={{ background: '#FFFFFF', border: '1px solid #E1E6EA', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ display: 'flex', gap: 16, padding: '10px 16px', background: 'rgba(243, 245, 247, 0.30)', borderBottom: '1px solid #E1E6EA' }}>
            <div style={{ width: 265, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }} onClick={() => handleSort('name')}>
              <span style={{ fontFamily: 'Inter', fontSize: 12, fontWeight: 500, color: '#1B203C' }}>Project Name</span>
              {renderSortIcon('name')}
            </div>
            <div style={{ width: 180 }}>
              <span style={{ fontFamily: 'Inter', fontSize: 12, fontWeight: 500, color: '#1B203C' }}>Client</span>
            </div>
            <div style={{ width: 100 }}>
              <span style={{ fontFamily: 'Inter', fontSize: 12, fontWeight: 500, color: '#1B203C' }}>Status</span>
            </div>
            <div style={{ width: 80 }}>
              <span style={{ fontFamily: 'Inter', fontSize: 12, fontWeight: 500, color: '#1B203C' }}>Journeys</span>
            </div>
            <div style={{ width: 80 }}>
              <span style={{ fontFamily: 'Inter', fontSize: 12, fontWeight: 500, color: '#1B203C' }}>Tasks</span>
            </div>
            <div style={{ flex: 1 }} />
          </div>
          {isLoading ? (
            <div style={{ padding: 40, textAlign: 'center' }}>
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} style={{ height: 53, background: 'linear-gradient(90deg, #F3F5F7 25%, #E1E6EA 50%, #F3F5F7 75%)', backgroundSize: '200% 100%', animation: 'skeleton-loading 1.5s infinite', marginBottom: 1 }} />
              ))}
            </div>
          ) : error ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#DD3C3C' }}>{error}</div>
          ) : projects.length === 0 ? (
            <div style={{ padding: 60, textAlign: 'center' }}>
              <p style={{ fontFamily: 'Inter', fontSize: 14, color: '#75787A', marginBottom: 16 }}>No projects yet</p>
              <button
                onClick={() => setShowModal(true)}
                style={{ padding: '10px 20px', background: 'linear-gradient(160deg, #64C4BC, #C09559)', border: 'none', borderRadius: 8, fontFamily: 'Inter', fontSize: 14, fontWeight: 500, color: '#FFFFFF', cursor: 'pointer' }}
              >
                Create Project
              </button>
            </div>
          ) : (
            projects.map(project => (
              <div
                key={project.id}
                onClick={() => handleRowClick(project)}
                style={{ display: 'flex', gap: 16, padding: '16px', borderBottom: '1px solid #E1E6EA', cursor: 'pointer', alignItems: 'center' }}
              >
                <div style={{ width: 265 }}>
                  <span style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 500, color: '#1B203C' }}>{project.name}</span>
                </div>
                <div style={{ width: 180 }}>
                  <span style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 400, color: '#75787A' }}>{project.client_name}</span>
                </div>
                <div style={{ width: 100, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 9999, background: STATUS_BADGE_COLORS[project.status] || '#6B7280' }} />
                  <span style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 400, color: '#1B203C', textTransform: 'capitalize' }}>{project.status.replace('_', ' ')}</span>
                </div>
                <div style={{ width: 80 }}>
                  <span style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 400, color: '#75787A' }}>{project.journey_count ?? 0}</span>
                </div>
                <div style={{ width: 80 }}>
                  <span style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 400, color: '#75787A' }}>{project.task_count ?? 0}</span>
                </div>
                <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button
                    onClick={e => handleDelete(e, project)}
                    style={{ padding: '4px 10px', border: '1px solid #E1E6EA', borderRadius: 8, background: '#FCFCFC', fontFamily: 'Inter', fontSize: 12, fontWeight: 500, color: '#75787A', cursor: 'pointer' }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        {!isLoading && !error && projects.length > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 400, color: '#75787A' }}>
                Showing {startItem}–{endItem} of {pagination.total_items} results
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 400, color: '#75787A' }}>Results per page</span>
                <select
                  value={pagination.page_size}
                  onChange={e => handlePageSizeChange(Number(e.target.value))}
                  style={{ height: 32, padding: '0 10px', background: '#FCFCFC', border: '1px solid #E1E6EA', borderRadius: 8, fontFamily: 'Inter', fontSize: 13, color: '#1B203C', outline: 'none' }}
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page <= 1}
                style={{ width: 36, height: 36, display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#FCFCFC', border: '1px solid #E1E6EA', borderRadius: 8, cursor: pagination.page <= 1 ? 'not-allowed' : 'pointer', opacity: pagination.page <= 1 ? 0.4 : 1 }}
              >
                <img src={`${BASE}/icons/button-16.svg`} alt="prev" style={{ width: 16, height: 16 }} />
              </button>
              {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  onClick={() => handlePageChange(p)}
                  style={{ width: 36, height: 36, display: 'flex', justifyContent: 'center', alignItems: 'center', background: pagination.page === p ? '#1B203C' : '#FCFCFC', border: pagination.page === p ? 'none' : '1px solid #E1E6EA', borderRadius: 8, fontFamily: 'Inter', fontSize: 13, fontWeight: 500, color: pagination.page === p ? '#FCFCFC' : '#75787A', cursor: 'pointer' }}
                >
                  {p}
                </button>
              ))}
              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page >= pagination.total_pages}
                style={{ width: 36, height: 36, display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#FCFCFC', border: '1px solid #E1E6EA', borderRadius: 8, cursor: pagination.page >= pagination.total_pages ? 'not-allowed' : 'pointer', opacity: pagination.page >= pagination.total_pages ? 0.4 : 1 }}
              >
                <img src={`${BASE}/icons/button-17.svg`} alt="next" style={{ width: 16, height: 16 }} />
              </button>
            </div>
          </div>
        )}
      </div>
      <div style={{ padding: '20px 32px 18px 32px', display: 'flex', justifyContent: 'flex-end', marginTop: 40 }}>
        <span style={{ fontFamily: 'Inter', fontSize: 12, fontWeight: 400, color: '#75787A' }}>© 2026 Accenture. All rights reserved.</span>
      </div>
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div style={{ width: 480, background: '#FFFFFF', borderRadius: 12, padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ fontFamily: 'Inter', fontSize: 18, fontWeight: 500, color: '#1B203C' }}>Create Project</h2>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: '#75787A' }}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontFamily: 'Inter', fontSize: 14, fontWeight: 500, color: '#1B203C', marginBottom: 6 }}>Project Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  style={{ width: '100%', height: 44, padding: '0 16px', border: '1px solid #E1E6EA', borderRadius: 8, fontFamily: 'Inter', fontSize: 14, color: '#1B203C', outline: 'none' }}
                  required
                />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontFamily: 'Inter', fontSize: 14, fontWeight: 500, color: '#1B203C', marginBottom: 6 }}>Client *</label>
                <select
                  value={formData.client_id}
                  onChange={e => setFormData(prev => ({ ...prev, client_id: e.target.value }))}
                  style={{ width: '100%', height: 44, padding: '0 16px', border: '1px solid #E1E6EA', borderRadius: 8, fontFamily: 'Inter', fontSize: 14, color: '#1B203C', outline: 'none' }}
                  required
                >
                  <option value="">Select a client</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontFamily: 'Inter', fontSize: 14, fontWeight: 500, color: '#1B203C', marginBottom: 6 }}>Description</label>
                <textarea
                  value={formData.description || ''}
                  onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  style={{ width: '100%', height: 80, padding: 16, border: '1px solid #E1E6EA', borderRadius: 8, fontFamily: 'Inter', fontSize: 14, color: '#1B203C', outline: 'none', resize: 'none' }}
                />
              </div>
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontFamily: 'Inter', fontSize: 14, fontWeight: 500, color: '#1B203C', marginBottom: 6 }}>Status</label>
                <select
                  value={formData.status || 'active'}
                  onChange={e => setFormData(prev => ({ ...prev, status: e.target.value as typeof formData.status }))}
                  style={{ width: '100%', height: 44, padding: '0 16px', border: '1px solid #E1E6EA', borderRadius: 8, fontFamily: 'Inter', fontSize: 14, color: '#1B203C', outline: 'none' }}
                >
                  {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{ padding: '10px 20px', border: '1px solid #E1E6EA', borderRadius: 8, background: '#FCFCFC', fontFamily: 'Inter', fontSize: 14, fontWeight: 500, color: '#75787A', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{ padding: '10px 20px', background: 'linear-gradient(160deg, #64C4BC, #C09559)', border: 'none', borderRadius: 8, fontFamily: 'Inter', fontSize: 14, fontWeight: 500, color: '#FFFFFF', cursor: isSubmitting ? 'not-allowed' : 'pointer', opacity: isSubmitting ? 0.7 : 1 }}
                >
                  {isSubmitting ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, padding: '12px 20px', background: '#1B203C', color: '#FFFFFF', borderRadius: 8, fontFamily: 'Inter', fontSize: 14, zIndex: 1001 }}>
          {toast}
        </div>
      )}
    </div>
  );
}