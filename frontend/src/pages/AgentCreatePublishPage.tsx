import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, publish_agent } from '../api-client';

const WIZARD_STEPS = [
  { label: 'Identity', path: '/agents/create' },
  { label: 'Instructions', path: '/agents/create/instructions' },
  { label: 'Intelligence', path: '/agents/create/intelligence' },
  { label: 'Knowledge', path: '/agents/create/knowledge' },
  { label: 'Test & Preview', path: '/agents/create/preview' },
  { label: 'Publish', path: '/agents/create/publish' }
];

interface WizardState {
  identity?: {
    name?: string;
    category?: string;
    description?: string;
    avatar_url?: string;
  };
  instructions?: {
    template?: string;
    instructions?: string;
  };
  intelligence?: {
    model_id?: string;
    model_name?: string;
    temperature?: number;
    max_tokens?: number;
  };
  knowledge?: {
    files?: Array<{ id: string; filename: string }>;
    connector_ids?: string[];
    connector_names?: string[];
  };
  preview?: {
    draft_agent_id?: string;
    tested?: boolean;
  };
}

export default function AgentCreatePublishPage() {
  const navigate = useNavigate();
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const saved = sessionStorage.getItem('agentCreationWizard');
  const wizardState: WizardState = saved ? JSON.parse(saved) : {};

  const currentStep = 6;
  const progressPercent = Math.round((currentStep / WIZARD_STEPS.length) * 100);

  const handleBack = () => {
    navigate('/agents/create/preview');
  };

  const navigateToStep = (path: string) => {
    navigate(path);
  };

  const handlePublish = async () => {
    const agentId = wizardState.preview?.draft_agent_id;
    if (!agentId) {
      setError('No agent to publish. Please complete the preview step first.');
      return;
    }
    setIsPublishing(true);
    setError(null);
    try {
      await publish_agent(agentId);
      const updatedState = { ...wizardState, publish: { published: true, published_at: new Date().toISOString() } };
      sessionStorage.setItem('agentCreationWizard', JSON.stringify(updatedState));
      sessionStorage.removeItem('agentCreationWizard');
      navigate('/marketplace');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <Layout>
      <div className="wizard-content" style={{
        display: 'flex',
        minHeight: 'calc(100vh - var(--topbar-height))',
        background: 'var(--color-secondary)'
      }}>
        <div style={{
          width: '280px',
          minWidth: '280px',
          padding: 'var(--space-6)',
          borderRight: '1px solid var(--color-border)',
          background: 'rgba(255,255,255,0.98)'
        }}>
          <div style={{ marginBottom: 'var(--space-6)' }}>
            <h2 style={{
              fontSize: 'var(--font-size-lg)',
              fontWeight: 'var(--font-weight-semibold)',
              color: 'var(--color-accent)',
              marginBottom: 'var(--space-2)'
            }}>Create Agent</h2>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              marginBottom: 'var(--space-1)'
            }}>
              <div style={{
                flex: 1,
                height: '4px',
                background: 'var(--color-border)',
                borderRadius: '2px',
                overflow: 'hidden'
              }}>
                <div style={{
                  width: `${progressPercent}%`,
                  height: '100%',
                  background: 'var(--gradient-brand-90)',
                  borderRadius: '2px',
                  transition: 'width 0.3s ease'
                }} />
              </div>
            </div>
            <span style={{
              fontSize: 'var(--font-size-sm)',
              color: 'var(--color-primary)'
            }}>{progressPercent}% completed</span>
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            {WIZARD_STEPS.map((step, index) => {
              const stepNum = index + 1;
              const isActive = stepNum === currentStep;
              const isCompleted = stepNum < currentStep;
              return (
                <div key={step.label} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-3)',
                  padding: 'var(--space-3) var(--space-2)',
                  borderRadius: 'var(--radius-sm)',
                  background: isActive ? 'rgba(70,175,184,0.08)' : 'transparent',
                  cursor: isCompleted ? 'pointer' : 'default'
                }} onClick={() => isCompleted && navigateToStep(step.path)}>
                  <div style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: isActive ? '2px solid var(--color-warning)' : isCompleted ? '2px solid var(--color-info)' : '2px solid var(--color-border)',
                    background: isCompleted ? 'var(--color-info)' : 'transparent',
                    color: isCompleted ? 'white' : isActive ? 'var(--color-warning)' : 'var(--color-primary)',
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 'var(--font-weight-medium)'
                  }}>
                    {isCompleted ? '✓' : ''}
                  </div>
                  <span style={{
                    fontSize: 'var(--font-size-md)',
                    fontWeight: isActive ? 'var(--font-weight-medium)' : 'var(--font-weight-regular)',
                    color: isActive ? 'var(--color-accent)' : 'var(--color-primary)'
                  }}>{step.label}</span>
                </div>
              );
            })}
          </nav>
        </div>
        <div style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          padding: 'var(--space-8)',
          maxWidth: '800px'
        }}>
          <div className="wizard-header" style={{ marginBottom: 'var(--space-6)' }}>
            <h1 style={{
              fontSize: '24px',
              fontWeight: 'var(--font-weight-semibold)',
              color: 'var(--color-accent)',
              marginBottom: 'var(--space-2)'
            }}>Review & Publish</h1>
            <p style={{
              fontSize: 'var(--font-size-md)',
              color: 'var(--color-primary)',
              lineHeight: '1.5'
            }}>Everything looks good? Hit publish to deploy your agent to the workspace.</p>
          </div>
          {error && (
            <div className="error-banner" role="alert" style={{
              padding: 'var(--space-3) var(--space-4)',
              background: '#FEF2F2',
              border: '1px solid #FCA5A5',
              borderRadius: '6px',
              color: '#DC2626',
              marginBottom: 'var(--space-4)'
            }}>
              {error}
            </div>
          )}
          <div className="agent-summary" style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-4)'
          }}>
            <div className="summary-section" style={{
              background: 'var(--color-secondary)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--space-5)'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 'var(--space-4)'
              }}>
                <h3 style={{
                  fontSize: 'var(--font-size-lg)',
                  fontWeight: 'var(--font-weight-medium)',
                  color: 'var(--color-accent)'
                }}>Identity</h3>
                <button className="edit-link" onClick={() => navigateToStep('/agents/create')} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-1)',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--color-primary)',
                  fontSize: 'var(--font-size-sm)'
                }}>
                  <img src={`${BASE}/icons/agent-creation-4.svg`} alt="Edit" style={{ width: '14px', height: '14px' }} />
                  Edit
                </button>
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-4)'
              }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  background: 'var(--gradient-teal-gold)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <img src={`${BASE}/icons/stars-01.svg`} alt="Agent" style={{ width: '24px', height: '24px' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <h4 style={{
                    fontSize: 'var(--font-size-md)',
                    fontWeight: 'var(--font-weight-semibold)',
                    color: 'var(--color-accent)',
                    marginBottom: 'var(--space-1)'
                  }}>{wizardState.identity?.name || 'Research Assistant'}</h4>
                  <p style={{
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--color-primary)',
                    lineHeight: '1.4'
                  }}>{wizardState.identity?.description || 'A Research Assistant agent that gathers, analyzes, and synthesizes information ...'}</p>
                </div>
              </div>
            </div>
            <div className="summary-section" style={{
              background: 'var(--color-secondary)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--space-5)'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 'var(--space-4)'
              }}>
                <h3 style={{
                  fontSize: 'var(--font-size-lg)',
                  fontWeight: 'var(--font-weight-medium)',
                  color: 'var(--color-accent)'
                }}>Instructions</h3>
                <button className="edit-link" onClick={() => navigateToStep('/agents/create/instructions')} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-1)',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--color-primary)',
                  fontSize: 'var(--font-size-sm)'
                }}>
                  <img src={`${BASE}/icons/agent-creation-4.svg`} alt="Edit" style={{ width: '14px', height: '14px' }} />
                  Edit
                </button>
              </div>
              <div>
                <span style={{
                  display: 'inline-block',
                  padding: 'var(--space-1) var(--space-2)',
                  background: 'var(--color-input-bg)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: 'var(--font-size-sm)',
                  fontWeight: 'var(--font-weight-medium)',
                  color: 'var(--color-accent)',
                  marginBottom: 'var(--space-2)'
                }}>{wizardState.instructions?.template || 'Custom Template'}</span>
                <p style={{
                  fontSize: 'var(--font-size-sm)',
                  color: 'var(--color-primary)',
                  lineHeight: '1.5'
                }}>{wizardState.instructions?.instructions || 'Act as a reliable research partner that gathers, analyzes, and synthesizes information to deliver clear, ...'}</p>
              </div>
            </div>
            <div className="summary-section" style={{
              background: 'var(--color-secondary)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--space-5)'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 'var(--space-4)'
              }}>
                <h3 style={{
                  fontSize: 'var(--font-size-lg)',
                  fontWeight: 'var(--font-weight-medium)',
                  color: 'var(--color-accent)'
                }}>Intelligence Model</h3>
                <button className="edit-link" onClick={() => navigateToStep('/agents/create/intelligence')} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-1)',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--color-primary)',
                  fontSize: 'var(--font-size-sm)'
                }}>
                  <img src={`${BASE}/icons/agent-creation-4.svg`} alt="Edit" style={{ width: '14px', height: '14px' }} />
                  Edit
                </button>
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div>
                  <h4 style={{
                    fontSize: 'var(--font-size-md)',
                    fontWeight: 'var(--font-weight-semibold)',
                    color: 'var(--color-accent)',
                    marginBottom: 'var(--space-1)'
                  }}>{wizardState.intelligence?.model_name || 'GPT-5.4'}</h4>
                  <p style={{
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--color-primary)'
                  }}>Most capable model for complex reasoning</p>
                </div>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 'var(--space-1)',
                  padding: 'var(--space-1) var(--space-2)',
                  background: 'rgba(89, 192, 183, 0.1)',
                  borderRadius: 'var(--radius-full)',
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 'var(--font-weight-medium)',
                  color: 'var(--color-info)'
                }}>
                  <span style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: 'var(--color-info)'
                  }} />
                  Recommended
                </span>
              </div>
            </div>
          </div>
          <div className="wizard-actions" style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 'var(--space-8)',
            paddingTop: 'var(--space-6)',
            borderTop: '1px solid var(--color-border)'
          }}>
            <button
              type="button"
              onClick={handleBack}
              style={{
                padding: 'var(--space-3) var(--space-6)',
                fontSize: 'var(--font-size-md)',
                fontWeight: 'var(--font-weight-medium)',
                color: 'var(--color-primary)',
                background: 'transparent',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              Previous
            </button>
            <button
              type="button"
              onClick={handlePublish}
              disabled={isPublishing}
              style={{
                padding: 'var(--space-3) var(--space-8)',
                fontSize: 'var(--font-size-md)',
                fontWeight: 'var(--font-weight-medium)',
                color: 'white',
                background: isPublishing ? 'var(--color-border)' : 'var(--color-warning)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                cursor: isPublishing ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s',
                minWidth: '140px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 'var(--space-2)'
              }}
            >
              {isPublishing ? (
                <>
                  <span style={{
                    width: '16px',
                    height: '16px',
                    border: '2px solid rgba(255,255,255,0.3)',
                    borderTopColor: 'white',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }} />
                  Publishing...
                </>
              ) : 'Publish Agent'}
            </button>
          </div>
        </div>
        <div style={{
          width: '320px',
          minWidth: '320px',
          padding: 'var(--space-6)',
          borderLeft: '1px solid var(--color-border)',
          background: 'rgba(255,255,255,0.98)',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 'var(--space-4)'
          }}>
            <span style={{
              fontSize: 'var(--font-size-md)',
              fontWeight: 'var(--font-weight-medium)',
              color: 'var(--color-accent)'
            }}>Chat</span>
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <button style={{
                width: '24px',
                height: '24px',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <img src={`${BASE}/icons/clock.svg`} alt="History" style={{ width: '16px', height: '16px' }} />
              </button>
              <button style={{
                width: '24px',
                height: '24px',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Collapse" style={{ width: '16px', height: '16px', transform: 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
          <div style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-4)'
          }}>
            <div style={{
              background: 'var(--color-input-bg)',
              borderRadius: 'var(--radius-sm)',
              padding: 'var(--space-4)'
            }}>
              <p style={{
                fontSize: 'var(--font-size-md)',
                color: 'var(--color-accent)',
                lineHeight: '1.5',
                marginBottom: 'var(--space-3)'
              }}>
                Your agent has been successfully created and is ready to use.
              </p>
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-2)',
                fontSize: 'var(--font-size-sm)',
                color: 'var(--color-primary)'
              }}>
                <p><strong style={{ color: 'var(--color-accent)' }}>Identity:</strong> {wizardState.identity?.name || 'Research Assistant'}</p>
                <p><strong style={{ color: 'var(--color-accent)' }}>Description:</strong> {wizardState.identity?.description || 'A Research Assistant agent that gathers, analyzes, and synthesizes information to deliver clear, accurate, and actionable insights'}</p>
                <p><strong style={{ color: 'var(--color-accent)' }}>Instructions:</strong> {wizardState.instructions?.template || 'Custom Template'}</p>
                <p style={{ fontSize: 'var(--font-size-xs)', lineHeight: '1.4' }}>{wizardState.instructions?.instructions || 'Act as a reliable research partner that gathers, analyzes, and synthesizes information to deliver clear, accurate, and actionable insights'}</p>
                <p><strong style={{ color: 'var(--color-accent)' }}>Intelligence Model:</strong> {wizardState.intelligence?.model_name || 'GPT-5.4'} (Recommended) – Most capable model for complex reasoning</p>
                <p><strong style={{ color: 'var(--color-accent)' }}>Knowledge & Connectors:</strong> {wizardState.knowledge?.connector_names?.join(', ') || 'Google Drive'}</p>
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-3)',
                marginTop: 'var(--space-3)',
                fontSize: 'var(--font-size-sm)',
                color: 'var(--color-primary)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                  <img src={`${BASE}/icons/clock.svg`} alt="Time" style={{ width: '14px', height: '14px', opacity: 0.6 }} />
                  <span>2s</span>
                </div>
                <button style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}>
                  <img src={`${BASE}/icons/copy-06.svg`} alt="Copy" style={{ width: '14px', height: '14px', opacity: 0.6 }} />
                </button>
                <button style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}>
                  <img src={`${BASE}/icons/thumbs-up.svg`} alt="Like" style={{ width: '14px', height: '14px', opacity: 0.6 }} />
                </button>
                <button style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}>
                  <img src={`${BASE}/icons/thumbs-down.svg`} alt="Dislike" style={{ width: '14px', height: '14px', opacity: 0.6 }} />
                </button>
              </div>
            </div>
          </div>
          <div style={{
            marginTop: 'auto',
            paddingTop: 'var(--space-4)',
            borderTop: '1px solid var(--color-border)'
          }}>
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-3)',
              padding: 'var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--color-secondary)'
            }}>
              <input
                type="text"
                placeholder="Type here"
                style={{
                  border: 'none',
                  outline: 'none',
                  fontSize: 'var(--font-size-md)',
                  color: 'var(--color-accent)',
                  background: 'transparent',
                  width: '100%'
                }}
              />
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-1)',
                    padding: 'var(--space-1) var(--space-2)',
                    background: 'var(--color-input-bg)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--color-primary)'
                  }}>
                    Agent
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: '12px', height: '12px' }} />
                  </div>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-1)',
                    padding: 'var(--space-1) var(--space-2)',
                    background: 'var(--color-input-bg)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--color-primary)'
                  }}>
                    Auto
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: '12px', height: '12px' }} />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <button style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    border: '1px solid var(--color-border)',
                    background: 'transparent',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <img src={`${BASE}/icons/plus.svg`} alt="Add" style={{ width: '14px', height: '14px' }} />
                  </button>
                  <button style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    border: '1px solid var(--color-border)',
                    background: 'transparent',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <img src={`${BASE}/icons/microphone-01.svg`} alt="Voice" style={{ width: '14px', height: '14px' }} />
                  </button>
                  <button style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    border: 'none',
                    background: 'var(--color-accent)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <img src={`${BASE}/icons/arrow-3-8.svg`} alt="Send" style={{ width: '14px', height: '14px', filter: 'brightness(10)' }} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </Layout>
  );
}