import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { ProjectDetailResponse, ProjectUpdateRequest, JourneySummary } from '../types';
import { get_project, update_project, add_favorite, BASE } from '../api-client';
import { PROJECT_STATUS_OPTIONS } from '../types';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState<ProjectUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [favoriting, setFavoriting] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [expandedJourneys, setExpandedJourneys] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const loadProject = async () => {
      setIsLoading(true);
      setError(null);
      setNotFound(false);
      try {
        const data = await get_project(id);
        setProject(data);
        setEditForm({ name: data.name, description: data.description || '', status: data.status });
      } catch (e) {
        const msg = (e as Error).message;
        if (msg.includes('404') || msg.toLowerCase().includes('not found')) {
          setNotFound(true);
        } else {
          setError(msg);
        }
      } finally {
        setIsLoading(false);
      }
    };
    loadProject();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      await update_project(id, editForm);
      const data = await get_project(id);
      setProject(data);
      setEditModalOpen(false);
      setToast('Project updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleFavorite = async () => {
    if (!id || favoriting) return;
    setFavoriting(true);
    try {
      await add_favorite({ item_type: 'project', item_id: id });
      setIsFavorite(true);
      setToast('Added to favorites');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setFavoriting(false);
    }
  };

  const toggleJourney = (journeyId: string) => {
    setExpandedJourneys(prev => {
      const next = new Set(prev);
      if (next.has(journeyId)) {
        next.delete(journeyId);
      } else {
        next.add(journeyId);
      }
      return next;
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'var(--color-bg)';
      case 'completed': return 'var(--color-success)';
      case 'on_hold': return 'var(--color-warning)';
      case 'archived': return 'var(--color-secondary)';
      default: return 'var(--color-secondary)';
    }
  };

  if (isLoading) {
    return (
      <div style={{ width: '100%', maxWidth: 1000, padding: '40px', margin: '0 auto' }}>
        <div className="skeleton" style={{ width: 120, height: 32, marginBottom: 24 }} />
        <div className="skeleton" style={{ width: '100%', height: 200, marginBottom: 24 }} />
        <div className="skeleton" style={{ width: '100%', height: 300 }} />
      </div>
    );
  }

  if (notFound) {
    return (
      <div style={{ width: '100%', maxWidth: 1000, padding: '40px', margin: '0 auto', textAlign: 'center' }}>
        <h2 style={{ fontSize: 24, fontWeight: 500, color: 'var(--color-accent)', marginBottom: 16 }}>Project not found</h2>
        <p style={{ color: 'var(--color-secondary)', marginBottom: 24 }}>The project you're looking for doesn't exist or has been removed.</p>
        <button onClick={() => navigate('/projects')} style={{ padding: '10px 20px', background: 'var(--color-bg)', color: 'var(--color-primary)', border: 'none', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: 500 }}>
          Back to Projects
        </button>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ width: '100%', maxWidth: 1000, padding: '40px', margin: '0 auto', textAlign: 'center' }}>
        <h2 style={{ fontSize: 24, fontWeight: 500, color: 'var(--color-accent)', marginBottom: 16 }}>Error loading project</h2>
        <p style={{ color: 'var(--color-secondary)', marginBottom: 24 }}>{error}</p>
        <button onClick={() => navigate('/projects')} style={{ padding: '10px 20px', background: 'var(--color-bg)', color: 'var(--color-primary)', border: 'none', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: 500 }}>
          Back to Projects
        </button>
      </div>
    );
  }

  if (!project) return null;

  return (
    <div style={{ width: '100%', maxWidth: 1000, padding: '40px', margin: '0 auto' }}>
      {toast && (
        <div style={{ position: 'fixed', top: 100, right: 40, background: 'var(--color-accent)', color: 'var(--color-primary)', padding: '12px 20px', borderRadius: 'var(--radius-md)', zIndex: 1000, boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
          {toast}
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32 }}>
        <button onClick={() => navigate('/projects')} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--color-secondary)', fontSize: 14 }}>
          <img src={`${BASE}/icons/chevron-down.svg`} alt="back" style={{ width: 16, height: 16, transform: 'rotate(90deg)' }} />
          Back to Projects
        </button>
      </div>
      <div style={{ background: 'var(--color-primary)', borderRadius: 'var(--radius-xl)', boxShadow: '0 4px 27px 0 var(--color-shadow)', padding: 32, marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
              <h1 style={{ fontSize: 28, fontWeight: 500, color: 'var(--color-accent)', margin: 0 }}>{project.name}</h1>
              <span style={{ padding: '4px 12px', borderRadius: 'var(--radius-full)', background: getStatusColor(project.status), color: project.status === 'active' ? 'var(--color-primary)' : 'var(--color-accent)', fontSize: 12, fontWeight: 500, textTransform: 'capitalize' }}>
                {project.status.replace('_', ' ')}
              </span>
            </div>
            <p style={{ color: 'var(--color-secondary)', fontSize: 14, marginBottom: 16 }}>
              Client: <span style={{ color: 'var(--color-accent)', fontWeight: 500 }}>{project.client_name}</span>
            </p>
            {project.description && (
              <p style={{ color: 'var(--color-secondary)', fontSize: 14, lineHeight: 1.6 }}>{project.description}</p>
            )}
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button onClick={handleFavorite} disabled={favoriting || isFavorite} style={{ width: 40, height: 40, borderRadius: 'var(--radius-full)', border: '1px solid var(--color-success)', background: isFavorite ? 'var(--color-warning)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: favoriting ? 'wait' : 'pointer' }}>
              <img src={`${BASE}/icons/star-01.svg`} alt="favorite" style={{ width: 20, height: 20, filter: isFavorite ? 'brightness(0) invert(1)' : 'none' }} />
            </button>
            <button onClick={() => setEditModalOpen(true)} style={{ padding: '10px 20px', background: 'var(--color-bg)', color: 'var(--color-primary)', border: 'none', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: 500, fontSize: 14 }}>
              Edit
            </button>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 32, borderTop: '1px solid var(--color-success)', paddingTop: 20 }}>
          <div>
            <p style={{ color: 'var(--color-secondary)', fontSize: 12, marginBottom: 4 }}>Created</p>
            <p style={{ color: 'var(--color-accent)', fontSize: 14, fontWeight: 500 }}>{new Date(project.created_at).toLocaleDateString()}</p>
          </div>
          <div>
            <p style={{ color: 'var(--color-secondary)', fontSize: 12, marginBottom: 4 }}>Updated</p>
            <p style={{ color: 'var(--color-accent)', fontSize: 14, fontWeight: 500 }}>{new Date(project.updated_at).toLocaleDateString()}</p>
          </div>
          <div>
            <p style={{ color: 'var(--color-secondary)', fontSize: 12, marginBottom: 4 }}>Journeys</p>
            <p style={{ color: 'var(--color-accent)', fontSize: 14, fontWeight: 500 }}>{project.journeys.length}</p>
          </div>
        </div>
      </div>
      <div style={{ background: 'var(--color-primary)', borderRadius: 'var(--radius-xl)', boxShadow: '0 4px 27px 0 var(--color-shadow)', padding: 32 }}>
        <h2 style={{ fontSize: 18, fontWeight: 500, color: 'var(--color-accent)', marginBottom: 20 }}>Journeys</h2>
        {project.journeys.length === 0 ? (
          <p style={{ color: 'var(--color-secondary)', textAlign: 'center', padding: 40 }}>No journeys found for this project.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {project.journeys.map((journey: JourneySummary) => (
              <div key={journey.id} style={{ border: '1px solid var(--color-success)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                <div onClick={() => toggleJourney(journey.id)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', cursor: 'pointer', background: expandedJourneys.has(journey.id) ? 'var(--color-error)' : 'transparent' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <img src={`${BASE}/icons/folder-check.svg`} alt="journey" style={{ width: 20, height: 20 }} />
                    <span style={{ fontWeight: 500, color: 'var(--color-accent)', fontSize: 14 }}>{journey.name}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <span style={{ color: 'var(--color-secondary)', fontSize: 12 }}>{journey.step_count} steps</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: 16, height: 16, transform: expandedJourneys.has(journey.id) ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }} />
                  </div>
                </div>
                {expandedJourneys.has(journey.id) && (
                  <div style={{ padding: '16px 20px', borderTop: '1px solid var(--color-success)', background: 'var(--color-error)' }}>
                    <p style={{ color: 'var(--color-secondary)', fontSize: 13 }}>
                      This journey contains <strong>{journey.step_count}</strong> step{journey.step_count !== 1 ? 's' : ''}.
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      {editModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'var(--color-primary)', borderRadius: 'var(--radius-xl)', padding: 32, width: '100%', maxWidth: 500, boxShadow: '0 8px 32px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h2 style={{ fontSize: 20, fontWeight: 500, color: 'var(--color-accent)', margin: 0 }}>Edit Project</h2>
              <button onClick={() => setEditModalOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 4 }}>
                <img src={`${BASE}/icons/x-close.svg`} alt="close" style={{ width: 20, height: 20 }} />
              </button>
            </div>
            <form onSubmit={handleEdit}>
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', marginBottom: 6, fontSize: 14, fontWeight: 500, color: 'var(--color-accent)' }}>
                  Project Name <span style={{ color: 'var(--color-bg)' }}>*</span>
                </label>
                <input type="text" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} required style={{ width: '100%', padding: '10px 14px', border: '1px solid var(--color-success)', borderRadius: 'var(--radius-md)', fontSize: 14, outline: 'none' }} />
              </div>
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', marginBottom: 6, fontSize: 14, fontWeight: 500, color: 'var(--color-accent)' }}>Description</label>
                <textarea value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} rows={4} style={{ width: '100%', padding: '10px 14px', border: '1px solid var(--color-success)', borderRadius: 'var(--radius-md)', fontSize: 14, outline: 'none', resize: 'vertical' }} />
              </div>
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', marginBottom: 6, fontSize: 14, fontWeight: 500, color: 'var(--color-accent)' }}>Status</label>
                <select value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as ProjectUpdateRequest['status'] })} style={{ width: '100%', padding: '10px 14px', border: '1px solid var(--color-success)', borderRadius: 'var(--radius-md)', fontSize: 14, outline: 'none', background: 'var(--color-primary)' }}>
                  {PROJECT_STATUS_OPTIONS.map(s => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setEditModalOpen(false)} style={{ padding: '10px 20px', background: 'transparent', border: '1px solid var(--color-success)', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontSize: 14, color: 'var(--color-secondary)' }}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} style={{ padding: '10px 20px', background: 'var(--color-bg)', color: 'var(--color-primary)', border: 'none', borderRadius: 'var(--radius-md)', cursor: saving ? 'wait' : 'pointer', fontWeight: 500, fontSize: 14 }}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}