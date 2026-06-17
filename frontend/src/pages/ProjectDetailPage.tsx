import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_project, BASE } from '../api-client';
import type { ProjectDetailResponse, JourneyResponse, StepResponse } from '../types';

export default function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedJourneys, setExpandedJourneys] = useState<Set<string>>(new Set());

  const fetchProject = async () => {
    if (!projectId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await get_project(projectId);
      setProject(data);
      if (data.journeys.length > 0) {
        setExpandedJourneys(new Set([data.journeys[0].id]));
      }
    } catch (e) {
      const errMsg = (e as Error).message;
      if (errMsg.includes('404') || errMsg.toLowerCase().includes('not found')) {
        setError('Project not found');
      } else {
        setError(errMsg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProject();
  }, [projectId]);

  const toggleJourneyExpand = (journeyId: string) => {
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

  const statusColors: Record<string, { bg: string; text: string }> = {
    active: { bg: '#DCFCE7', text: '#16A34A' },
    completed: { bg: '#DBEAFE', text: '#2563EB' },
    archived: { bg: '#F3F4F6', text: '#6B7280' }
  };

  return (
    <Layout>
      <main className="detail-content" style={{ padding: 'var(--space-6)' }}>
        <div
          className="back-link"
          onClick={() => navigate('/projects')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
            cursor: 'pointer',
            marginBottom: 'var(--space-6)',
            color: 'var(--color-bg)',
            fontFamily: 'var(--font-inter)',
            fontSize: '14px',
            fontWeight: 500
          }}
        >
          <img
            src={`${BASE}/icons/arrow-left.svg`}
            alt="Back"
            style={{ width: 16, height: 16 }}
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
          <span>Back to Projects</span>
        </div>
        {error && (
          <div className="error-banner" role="alert" style={{
            padding: 'var(--space-3) var(--space-4)',
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: '6px',
            color: '#DC2626',
            marginBottom: 'var(--space-4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <span>{error}</span>
            <button
              onClick={fetchProject}
              style={{
                background: '#DC2626',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '4px',
                padding: 'var(--space-1) var(--space-3)',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              Retry
            </button>
          </div>
        )}
        {isLoading && (
          <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton-row" style={{
                height: '48px',
                borderRadius: '4px',
                background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                backgroundSize: '200% 100%',
                animation: 'skeleton-pulse 1.5s infinite'
              }} />
            ))}
          </div>
        )}
        {!isLoading && !error && project && (
          <>
            <div className="project-header" style={{
              background: 'var(--color-primary)',
              borderRadius: '12px',
              padding: 'var(--space-6)',
              marginBottom: 'var(--space-6)',
              boxShadow: '0px 4px 27px 0px rgba(159, 190, 193, 0.09)'
            }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
                <div>
                  <h1 style={{
                    fontFamily: 'var(--font-inter)',
                    fontSize: '28px',
                    fontWeight: 500,
                    color: 'var(--color-accent)',
                    letterSpacing: '-0.56px',
                    marginBottom: 'var(--space-2)'
                  }}>
                    {project.name}
                  </h1>
                  <p style={{
                    fontFamily: 'var(--font-graphik)',
                    fontSize: '14px',
                    color: 'var(--color-secondary)',
                    letterSpacing: '-0.28px'
                  }}>
                    {project.client_name}
                  </p>
                </div>
                {project.status && (
                  <span style={{
                    display: 'inline-block',
                    padding: '4px 12px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: 500,
                    backgroundColor: statusColors[project.status]?.bg || '#F3F4F6',
                    color: statusColors[project.status]?.text || '#6B7280',
                    textTransform: 'capitalize'
                  }}>
                    {project.status}
                  </span>
                )}
              </div>
              {project.description && (
                <p style={{
                  fontFamily: 'var(--font-graphik)',
                  fontSize: '14px',
                  color: 'var(--color-secondary)',
                  lineHeight: '1.5',
                  marginBottom: 'var(--space-4)'
                }}>
                  {project.description}
                </p>
              )}
              <div style={{ display: 'flex', gap: 'var(--space-6)', fontSize: '12px', color: 'var(--color-secondary)' }}>
                <span>
                  <strong style={{ color: 'var(--color-accent)' }}>{project.journeys.length}</strong> Journeys
                </span>
                <span>
                  <strong style={{ color: 'var(--color-accent)' }}>
                    {project.journeys.reduce((acc, j) => acc + (j.steps?.length || 0), 0)}
                  </strong> Steps
                </span>
              </div>
            </div>
            <div className="journeys-section">
              <h2 style={{
                fontFamily: 'var(--font-inter)',
                fontSize: '18px',
                fontWeight: 500,
                color: 'var(--color-accent)',
                letterSpacing: '-0.36px',
                marginBottom: 'var(--space-4)'
              }}>
                Journeys
              </h2>
              {project.journeys.length === 0 && (
                <div className="empty-state" style={{
                  textAlign: 'center',
                  padding: 'var(--space-16) var(--space-4)',
                  color: 'var(--color-text-secondary)'
                }}>
                  <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-secondary)' }}>No journeys found</p>
                  <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-secondary)' }}>
                    This project doesn't have any journeys yet.
                  </p>
                </div>
              )}
              {project.journeys.map((journey: JourneyResponse) => (
                <div
                  key={journey.id}
                  className="journey-accordion"
                  style={{
                    background: 'var(--color-primary)',
                    borderRadius: '8px',
                    marginBottom: 'var(--space-3)',
                    boxShadow: '0px 2px 8px 0px rgba(0,0,0,0.06)',
                    overflow: 'hidden'
                  }}
                >
                  <div
                    onClick={() => toggleJourneyExpand(journey.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: 'var(--space-4)',
                      cursor: 'pointer',
                      borderBottom: expandedJourneys.has(journey.id) ? '1px solid var(--color-success)' : 'none'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                      <img
                        src={`${BASE}/icons/folder-check.svg`}
                        alt="Journey"
                        style={{ width: 20, height: 20 }}
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                      <span style={{
                        fontFamily: 'var(--font-graphik)',
                        fontSize: '14px',
                        fontWeight: 500,
                        color: 'var(--color-accent)'
                      }}>
                        {journey.name}
                      </span>
                      <span style={{
                        fontFamily: 'var(--font-graphik)',
                        fontSize: '12px',
                        color: 'var(--color-secondary)',
                        marginLeft: 'var(--space-2)'
                      }}>
                        {journey.steps?.length || 0} steps
                      </span>
                    </div>
                    <img
                      src={`${BASE}/icons/chevron-down.svg`}
                      alt="Toggle"
                      style={{
                        width: 16,
                        height: 16,
                        transform: expandedJourneys.has(journey.id) ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s ease'
                      }}
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                  {expandedJourneys.has(journey.id) && (
                    <div className="steps-list" style={{ padding: 'var(--space-2) var(--space-4) var(--space-4)' }}>
                      {(!journey.steps || journey.steps.length === 0) && (
                        <p style={{
                          fontFamily: 'var(--font-graphik)',
                          fontSize: '13px',
                          color: 'var(--color-secondary)',
                          padding: 'var(--space-3) 0',
                          textAlign: 'center'
                        }}>
                          No steps in this journey.
                        </p>
                      )}
                      {journey.steps && journey.steps.map((step: StepResponse, idx: number) => (
                        <div
                          key={step.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--space-3)',
                            padding: 'var(--space-3)',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            transition: 'background 0.2s ease'
                          }}
                          onMouseEnter={(e) => {
                            (e.currentTarget as HTMLDivElement).style.background = 'rgba(70, 175, 184, 0.05)';
                          }}
                          onMouseLeave={(e) => {
                            (e.currentTarget as HTMLDivElement).style.background = 'transparent';
                          }}
                        >
                          <span style={{
                            width: 24,
                            height: 24,
                            borderRadius: '50%',
                            background: 'var(--color-bg)',
                            color: 'var(--color-primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '11px',
                            fontWeight: 500,
                            flexShrink: 0
                          }}>
                            {step.order !== undefined ? step.order + 1 : idx + 1}
                          </span>
                          <span style={{
                            fontFamily: 'var(--font-graphik)',
                            fontSize: '13px',
                            color: 'var(--color-accent)',
                            flex: 1
                          }}>
                            {step.name}
                          </span>
                          <img
                            src={`${BASE}/icons/chevron-right.svg`}
                            alt="View"
                            style={{ width: 14, height: 14, opacity: 0.5 }}
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
        {!isLoading && !error && !project && (
          <div className="empty-state" style={{
            textAlign: 'center',
            padding: 'var(--space-16) var(--space-4)',
            color: 'var(--color-text-secondary)'
          }}>
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-secondary)' }}>Project not found</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-secondary)' }}>
              The project you're looking for doesn't exist or has been removed.
            </p>
          </div>
        )}
      </main>
    </Layout>
  );
}