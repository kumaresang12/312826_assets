import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_agent, publish_agent, BASE } from '../api-client';
import type { AgentDetailResponse, AgentVisibility } from '../types';
import { useAgentCreationWizard, type AgentCreationState } from '../contexts/AgentCreationWizardContext';

export default function AgentCreatePublishPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { setState } = useAgentCreationWizard();
  const [agent, setAgent] = useState<AgentDetailResponse | null>(null);
  const [visibility, setVisibility] = useState<AgentVisibility>('Private');
  const [isLoading, setIsLoading] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAgent = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const agentData = await get_agent(id);
      setAgent(agentData);
      if (agentData.visibility) {
        setVisibility(agentData.visibility);
      }
    } catch (err) {
      setError((err as Error).message || 'Failed to load agent');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAgent();
  }, [id]);

  const handleBack = () => {
    navigate(`/agents/${id}/preview`);
  };

  const handleCancel = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/marketplace');
    }
  };

  const handlePublish = async () => {
    if (!id) return;
    setIsPublishing(true);
    setError(null);
    try {
      await publish_agent(id, { visibility });
      setState((prev: AgentCreationState) => ({
        ...prev,
        publish: { visibility },
      }));
      navigate('/marketplace');
    } catch (err) {
      setError((err as Error).message || 'Failed to publish agent');
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <Layout>
      <div style={{
        display: 'flex',
        minHeight: 'calc(100vh - var(--topbar-height))',
        background: 'var(--color-secondary)',
      }}>
        <div style={{
          width: 280,
          padding: 'var(--space-6)',
          borderRight: '1px solid var(--color-border)',
          background: 'var(--color-secondary)',
        }}>
          <div style={{ marginBottom: 'var(--space-6)' }}>
            <h2 style={{
              fontSize: 16,
              fontWeight: 600,
              color: 'var(--color-accent)',
              marginBottom: 'var(--space-2)',
            }}>Create Agent</h2>
            <div style={{
              height: 4,
              borderRadius: 2,
              background: 'var(--color-border)',
              overflow: 'hidden',
            }}>
              <div style={{
                width: '97%',
                height: '100%',
                background: 'linear-gradient(90deg, var(--color-teal-start), var(--color-teal-end))',
                borderRadius: 2,
              }} />
            </div>
            <span style={{
              fontSize: 12,
              color: 'var(--color-primary)',
              marginTop: 'var(--space-1)',
              display: 'block',
            }}>97% completed</span>
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            <StepItem stepNum={1} label="Identity" completed />
            <StepItem stepNum={2} label="Instructions" completed />
            <StepItem stepNum={3} label="Intelligence" completed />
            <StepItem stepNum={4} label="Knowledge" completed />
            <StepItem stepNum={5} label="Test & Preview" completed />
            <StepItem stepNum={6} label="Publish" active />
          </nav>
        </div>
        <div style={{
          flex: 1,
          padding: 'var(--space-8) var(--space-12)',
          maxWidth: 720,
          position: 'relative',
        }}>
          <button
            onClick={handleCancel}
            style={{
              position: 'absolute',
              top: 'var(--space-4)',
              right: 'var(--space-6)',
              width: 32,
              height: 32,
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              fontSize: 20,
              color: 'var(--color-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            aria-label="Close"
          >×</button>
          <h1 style={{
            fontSize: 24,
            fontWeight: 600,
            color: 'var(--color-accent)',
            marginBottom: 'var(--space-2)',
          }}>Review & Publish</h1>
          <p style={{
            fontSize: 14,
            color: 'var(--color-primary)',
            marginBottom: 'var(--space-6)',
          }}>Everything looks good? Hit publish to deploy your agent to the workspace.</p>
          {error && (
            <div className="error-banner" role="alert" style={{
              padding: 'var(--space-3) var(--space-4)',
              background: '#FEF2F2',
              border: '1px solid #FCA5A5',
              borderRadius: 6,
              color: '#DC2626',
              marginBottom: 'var(--space-4)',
            }}>
              {error}
            </div>
          )}
          {isLoading ? (
            <div>
              <div className="loading-skeleton" style={{ height: 120, marginBottom: 'var(--space-4)' }} />
              <div className="loading-skeleton" style={{ height: 80, marginBottom: 'var(--space-4)' }} />
              <div className="loading-skeleton" style={{ height: 80, marginBottom: 'var(--space-4)' }} />
            </div>
          ) : (
            <div className="publish-container">
              <div className="agent-summary" style={{
                background: 'var(--color-secondary)',
                border: '1px solid var(--color-border)',
                borderRadius: 12,
                marginBottom: 'var(--space-4)',
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 'var(--space-4)',
                  borderBottom: '1px solid var(--color-border)',
                }}>
                  <span style={{
                    fontSize: 14,
                    fontWeight: 500,
                    color: 'var(--color-accent)',
                  }}>Identity</span>
                  <button
                    onClick={() => navigate(`/agents/${id}/instructions`)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-1)',
                      padding: 'var(--space-1) var(--space-2)',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: 12,
                      color: 'var(--color-teal-start)',
                    }}
                  >
                    <img src={`${BASE}/icons/agent-creation-26.svg`} alt="edit" style={{ width: 14, height: 14 }} />
                    Edit
                  </button>
                </div>
                <div style={{
                  padding: 'var(--space-4)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-3)',
                }}>
                  <div style={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, rgba(70, 175, 184, 0.2), rgba(89, 192, 183, 0.2))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    {agent?.icon_url ? (
                      <img src={agent.icon_url} alt="" style={{ width: 40, height: 40, borderRadius: '50%' }} />
                    ) : (
                      <img src={`${BASE}/icons/stars-01.svg`} alt="" style={{ width: 24, height: 24 }} />
                    )}
                  </div>
                  <div>
                    <h3 style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: 'var(--color-accent)',
                      marginBottom: 'var(--space-1)',
                    }}>{agent?.name || 'Research Assistant'}</h3>
                    <p style={{
                      fontSize: 13,
                      color: 'var(--color-primary)',
                      lineHeight: 1.4,
                    }}>{agent?.description ? (agent.description.length > 60 ? agent.description.slice(0, 57) + '...' : agent.description) : 'A Research Assistant agent that gathers, analyzes, and synthesizes information ...'}</p>
                  </div>
                </div>
              </div>
              <div style={{
                background: 'var(--color-secondary)',
                border: '1px solid var(--color-border)',
                borderRadius: 12,
                marginBottom: 'var(--space-4)',
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 'var(--space-4)',
                  borderBottom: '1px solid var(--color-border)',
                }}>
                  <span style={{
                    fontSize: 14,
                    fontWeight: 500,
                    color: 'var(--color-accent)',
                  }}>Instructions</span>
                  <button
                    onClick={() => navigate(`/agents/${id}/instructions`)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-1)',
                      padding: 'var(--space-1) var(--space-2)',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: 12,
                      color: 'var(--color-teal-start)',
                    }}
                  >
                    <img src={`${BASE}/icons/agent-creation-26.svg`} alt="edit" style={{ width: 14, height: 14 }} />
                    Edit
                  </button>
                </div>
                <div style={{ padding: 'var(--space-4)' }}>
                  <span style={{
                    fontSize: 13,
                    fontWeight: 500,
                    color: 'var(--color-accent)',
                    display: 'block',
                    marginBottom: 'var(--space-1)',
                  }}>Custom Template</span>
                  <p style={{
                    fontSize: 13,
                    color: 'var(--color-primary)',
                    lineHeight: 1.4,
                  }}>{agent?.instructions ? (agent.instructions.length > 80 ? agent.instructions.slice(0, 77) + '...' : agent.instructions) : 'Act as a reliable research partner that gathers, analyzes, and synthesizes information to deliver clear, ...'}</p>
                </div>
              </div>
              <div style={{
                background: 'var(--color-secondary)',
                border: '1px solid var(--color-border)',
                borderRadius: 12,
                marginBottom: 'var(--space-6)',
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 'var(--space-4)',
                  borderBottom: '1px solid var(--color-border)',
                }}>
                  <span style={{
                    fontSize: 14,
                    fontWeight: 500,
                    color: 'var(--color-accent)',
                  }}>Intelligence Model</span>
                  <button
                    onClick={() => navigate(`/agents/${id}/intelligence`)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-1)',
                      padding: 'var(--space-1) var(--space-2)',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: 12,
                      color: 'var(--color-teal-start)',
                    }}
                  >
                    <img src={`${BASE}/icons/agent-creation-26.svg`} alt="edit" style={{ width: 14, height: 14 }} />
                    Edit
                  </button>
                </div>
                <div style={{
                  padding: 'var(--space-4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}>
                  <div>
                    <span style={{
                      fontSize: 14,
                      fontWeight: 500,
                      color: 'var(--color-accent)',
                      display: 'block',
                      marginBottom: 'var(--space-1)',
                    }}>{agent?.model_name || 'GPT-5.4'}</span>
                    <p style={{
                      fontSize: 13,
                      color: 'var(--color-primary)',
                    }}>Most capable model for complex reasoning</p>
                  </div>
                  <span style={{
                    padding: 'var(--space-1) var(--space-2)',
                    background: 'rgba(70, 175, 184, 0.1)',
                    borderRadius: 6,
                    fontSize: 11,
                    fontWeight: 500,
                    color: 'var(--color-teal-start)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-1)',
                  }}>
                    <span style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: 'var(--color-teal-start)',
                    }} />
                    Recommended
                  </span>
                </div>
              </div>
              <div className="wizard-actions" style={{
                display: 'flex',
                justifyContent: 'space-between',
                paddingTop: 'var(--space-6)',
                borderTop: '1px solid var(--color-border)',
              }}>
                <button
                  type="button"
                  onClick={handleBack}
                  style={{
                    padding: 'var(--space-3) var(--space-6)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 8,
                    background: 'var(--color-secondary)',
                    color: 'var(--color-accent)',
                    fontSize: 14,
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >Previous</button>
                <button
                  type="button"
                  onClick={handlePublish}
                  disabled={isPublishing}
                  style={{
                    padding: 'var(--space-3) var(--space-8)',
                    border: 'none',
                    borderRadius: 8,
                    background: 'linear-gradient(135deg, var(--color-teal-start), var(--color-info))',
                    color: '#FFFFFF',
                    fontSize: 14,
                    fontWeight: 500,
                    cursor: isPublishing ? 'not-allowed' : 'pointer',
                    opacity: isPublishing ? 0.7 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                  }}
                >
                  {isPublishing ? (
                    <>
                      <span style={{
                        width: 16,
                        height: 16,
                        border: '2px solid rgba(255,255,255,0.3)',
                        borderTopColor: '#FFFFFF',
                        borderRadius: '50%',
                        animation: 'spin 0.8s linear infinite',
                      }} />
                      Publishing...
                    </>
                  ) : 'Publish Agent'}
                </button>
              </div>
            </div>
          )}
        </div>
        <div style={{
          width: 320,
          borderLeft: '1px solid var(--color-border)',
          background: 'var(--color-secondary)',
          display: 'flex',
          flexDirection: 'column',
        }}>
          <div style={{
            padding: 'var(--space-4) var(--space-5)',
            borderBottom: '1px solid var(--color-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--color-accent)' }}>Chat</span>
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <button style={{
                width: 24,
                height: 24,
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <img src={`${BASE}/icons/clock.svg`} alt="history" style={{ width: 16, height: 16 }} />
              </button>
              <button style={{
                width: 24,
                height: 24,
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="collapse" style={{ width: 16, height: 16, transform: 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
          <div style={{ flex: 1, padding: 'var(--space-4)', overflowY: 'auto' }}>
            <div style={{
              background: 'var(--color-light)',
              borderRadius: 12,
              padding: 'var(--space-4)',
              marginBottom: 'var(--space-4)',
            }}>
              <p style={{
                fontSize: 14,
                lineHeight: 1.5,
                color: 'var(--color-accent)',
                marginBottom: 'var(--space-3)',
              }}>
                Your agent has been successfully created and is ready to use.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-accent)', minWidth: 100 }}>Identity:</span>
                  <span style={{ fontSize: 13, color: 'var(--color-primary)' }}>{agent?.name || 'Research Assistant'}</span>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-accent)', minWidth: 100 }}>Description:</span>
                  <span style={{ fontSize: 13, color: 'var(--color-primary)', lineHeight: 1.4 }}>{agent?.description ? (agent.description.length > 80 ? agent.description.slice(0, 77) + '...' : agent.description) : 'A Research Assistant agent that gathers, analyzes, and synthesizes information to deliver clear, accurate, and actionable insights'}</span>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-accent)', minWidth: 100 }}>Instructions:</span>
                  <span style={{ fontSize: 13, color: 'var(--color-primary)' }}>Custom Template</span>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-accent)', minWidth: 100 }}>Intelligence Model:</span>
                  <span style={{ fontSize: 13, color: 'var(--color-primary)' }}>{agent?.model_name || 'GPT-5.4'} (Recommended) – Most capable model for complex reasoning</span>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-accent)', minWidth: 100 }}>Knowledge & Connectors:</span>
                  <span style={{ fontSize: 13, color: 'var(--color-primary)' }}>{agent?.connectors && agent.connectors.length > 0 ? agent.connectors.map(c => c.name).join(', ') : 'Google Drive'}</span>
                </div>
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-3)',
                marginTop: 'var(--space-3)',
                paddingTop: 'var(--space-3)',
                borderTop: '1px solid var(--color-border)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                  <img src={`${BASE}/icons/clock-fast-forward.svg`} alt="time" style={{ width: 14, height: 14, opacity: 0.5 }} />
                  <span style={{ fontSize: 12, color: 'var(--color-primary)' }}>2s</span>
                </div>
                <button style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}>
                  <img src={`${BASE}/icons/copy-06.svg`} alt="copy" style={{ width: 16, height: 16, opacity: 0.5 }} />
                </button>
                <button style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}>
                  <img src={`${BASE}/icons/thumbs-up.svg`} alt="like" style={{ width: 16, height: 16, opacity: 0.5 }} />
                </button>
                <button style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}>
                  <img src={`${BASE}/icons/thumbs-down.svg`} alt="dislike" style={{ width: 16, height: 16, opacity: 0.5 }} />
                </button>
              </div>
            </div>
          </div>
          <div style={{
            padding: 'var(--space-4)',
            borderTop: '1px solid var(--color-border)',
          }}>
            <div style={{
              border: '1px solid var(--color-border)',
              borderRadius: 12,
              padding: 'var(--space-3)',
            }}>
              <input
                type="text"
                placeholder="Type here"
                style={{
                  width: '100%',
                  border: 'none',
                  outline: 'none',
                  fontSize: 14,
                  color: 'var(--color-accent)',
                  background: 'transparent',
                  marginBottom: 'var(--space-3)',
                }}
              />
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <button style={{
                    padding: 'var(--space-1) var(--space-2)',
                    background: 'var(--color-light)',
                    border: 'none',
                    borderRadius: 6,
                    fontSize: 12,
                    color: 'var(--color-primary)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-1)',
                  }}>
                    Agent
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: 12, height: 12 }} />
                  </button>
                  <button style={{
                    padding: 'var(--space-1) var(--space-2)',
                    background: 'var(--color-light)',
                    border: 'none',
                    borderRadius: 6,
                    fontSize: 12,
                    color: 'var(--color-primary)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-1)',
                  }}>
                    Auto
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: 12, height: 12 }} />
                  </button>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <button style={{
                    width: 28,
                    height: 28,
                    border: '1px solid var(--color-border)',
                    borderRadius: '50%',
                    background: 'transparent',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <img src={`${BASE}/icons/plus.svg`} alt="add" style={{ width: 14, height: 14 }} />
                  </button>
                  <button style={{
                    width: 28,
                    height: 28,
                    border: '1px solid var(--color-border)',
                    borderRadius: '50%',
                    background: 'transparent',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <img src={`${BASE}/icons/microphone-01.svg`} alt="voice" style={{ width: 14, height: 14 }} />
                  </button>
                  <button style={{
                    width: 28,
                    height: 28,
                    border: 'none',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, var(--color-teal-start), var(--color-info))',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <img src={`${BASE}/icons/arrow-3-8.svg`} alt="send" style={{ width: 12, height: 12, filter: 'brightness(10)' }} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </Layout>
  );
}

function StepItem({ stepNum, label, active = false, completed = false }: { stepNum: number; label: string; active?: boolean; completed?: boolean }) {
  void stepNum;
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 'var(--space-3)',
      padding: 'var(--space-2) 0',
    }}>
      <div style={{
        width: 20,
        height: 20,
        borderRadius: '50%',
        border: active ? '2px solid var(--color-teal-start)' : completed ? '2px solid var(--color-teal-start)' : '1px solid var(--color-border)',
        background: completed && !active ? 'var(--color-teal-start)' : 'transparent',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        {completed && !active ? (
          <img src={`${BASE}/icons/check.svg`} alt="done" style={{ width: 12, height: 12, filter: 'brightness(10)' }} />
        ) : active ? (
          <div style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: 'var(--color-teal-start)',
          }} />
        ) : null}
      </div>
      <span style={{
        fontSize: 14,
        fontWeight: active ? 500 : 400,
        color: active ? 'var(--color-accent)' : 'var(--color-primary)',
      }}>{label}</span>
    </div>
  );
}