import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_agent, preview_agent, BASE } from '../api-client';
import type { AgentDetailResponse, AgentPreviewResponse } from '../types';
import { useAgentCreationWizard, type AgentCreationState } from '../contexts/AgentCreationWizardContext';

export default function AgentCreatePreviewPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { setState } = useAgentCreationWizard();
  const [agent, setAgent] = useState<AgentDetailResponse | null>(null);
  const [testPrompt, setTestPrompt] = useState('');
  const [testResponse, setTestResponse] = useState<AgentPreviewResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isTesting, setIsTesting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAgent = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const agentData = await get_agent(id);
      setAgent(agentData);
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
    navigate(`/agents/${id}/knowledge`);
  };

  const handleCancel = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/marketplace');
    }
  };

  const handleTestPrompt = async () => {
    if (!id || !testPrompt.trim()) return;
    setIsTesting(true);
    setError(null);
    try {
      const response = await preview_agent(id, { prompt: testPrompt });
      setTestResponse(response);
    } catch (err) {
      setError((err as Error).message || 'Failed to test agent');
    } finally {
      setIsTesting(false);
    }
  };

  const handleClearResponse = () => {
    setTestResponse(null);
    setTestPrompt('');
  };

  const handleNext = () => {
    setState((prev: AgentCreationState) => ({
      ...prev,
      agentId: id || prev.agentId,
    }));
    navigate(`/agents/${id}/publish`);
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
                width: '80%',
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
            }}>80% completed</span>
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            <StepItem stepNum={1} label="Identity" completed />
            <StepItem stepNum={2} label="Instructions" completed />
            <StepItem stepNum={3} label="Intelligence" completed />
            <StepItem stepNum={4} label="Knowledge" completed />
            <StepItem stepNum={5} label="Test & Preview" active />
            <StepItem stepNum={6} label="Publish" />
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
          }}>Preview Your Agent</h1>
          <p style={{
            fontSize: 14,
            color: 'var(--color-primary)',
            marginBottom: 'var(--space-6)',
          }}>Chat with your agent live using the instructions you defined. Refine before publishing.</p>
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
              <div className="loading-skeleton" style={{ height: 200, marginBottom: 'var(--space-4)' }} />
              <div className="loading-skeleton" style={{ height: 100, marginBottom: 'var(--space-4)' }} />
            </div>
          ) : (
            <div className="preview-container">
              <div className="agent-summary" style={{
                background: 'var(--color-secondary)',
                border: '1px solid var(--color-border)',
                borderRadius: 12,
                padding: 'var(--space-4)',
                marginBottom: 'var(--space-6)',
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 'var(--space-3)',
                }}>
                  <span style={{
                    fontSize: 14,
                    fontWeight: 500,
                    color: 'var(--color-accent)',
                  }}>{agent?.name || 'Research Assistant'} - Live Test</span>
                  <button
                    onClick={handleClearResponse}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-1)',
                      padding: 'var(--space-1) var(--space-2)',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: 12,
                      color: 'var(--color-primary)',
                    }}
                  >
                    <img src={`${BASE}/icons/clock.svg`} alt="clear" style={{ width: 14, height: 14 }} />
                    Clear Chat
                  </button>
                </div>
                <div className="test-section" style={{
                  minHeight: 280,
                  background: 'var(--color-light)',
                  borderRadius: 8,
                  padding: 'var(--space-6)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: testResponse ? 'flex-start' : 'center',
                }}>
                  {!testResponse && !isTesting && (
                    <div style={{ textAlign: 'center' }}>
                      <div style={{
                        width: 64,
                        height: 64,
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, rgba(70, 175, 184, 0.2), rgba(89, 192, 183, 0.2))',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto var(--space-4)',
                      }}>
                        <img src={`${BASE}/icons/stars-01.svg`} alt="AI" style={{ width: 28, height: 28 }} />
                      </div>
                      <h3 style={{
                        fontSize: 16,
                        fontWeight: 600,
                        color: 'var(--color-accent)',
                        marginBottom: 'var(--space-2)',
                      }}>Preview Agent</h3>
                      <p style={{
                        fontSize: 14,
                        color: 'var(--color-primary)',
                        lineHeight: 1.5,
                        maxWidth: 320,
                      }}>
                        Hello! I'm your {agent?.name || 'Research Assistant'}. I can help you analyze data, summarize reports, and find insights. Try asking me a question!
                      </p>
                    </div>
                  )}
                  {isTesting && (
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 'var(--space-3)',
                    }}>
                      <span style={{
                        width: 24,
                        height: 24,
                        border: '2px solid var(--color-border)',
                        borderTopColor: 'var(--color-teal-start)',
                        borderRadius: '50%',
                        animation: 'spin 0.8s linear infinite',
                      }} />
                      <span style={{ fontSize: 14, color: 'var(--color-primary)' }}>Thinking...</span>
                    </div>
                  )}
                  {testResponse && !isTesting && (
                    <div className="response-section" style={{ width: '100%' }}>
                      <div style={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        marginBottom: 'var(--space-3)',
                      }}>
                        <div style={{
                          background: 'linear-gradient(135deg, var(--color-teal-start), var(--color-info))',
                          color: '#FFFFFF',
                          padding: 'var(--space-3) var(--space-4)',
                          borderRadius: '12px 12px 0 12px',
                          maxWidth: '80%',
                          fontSize: 14,
                          lineHeight: 1.5,
                        }}>
                          {testPrompt}
                        </div>
                      </div>
                      <div style={{
                        display: 'flex',
                        justifyContent: 'flex-start',
                        marginBottom: 'var(--space-3)',
                      }}>
                        <div style={{
                          background: 'var(--color-secondary)',
                          border: '1px solid var(--color-border)',
                          padding: 'var(--space-3) var(--space-4)',
                          borderRadius: '12px 12px 12px 0',
                          maxWidth: '80%',
                          fontSize: 14,
                          lineHeight: 1.5,
                          color: 'var(--color-accent)',
                        }}>
                          {testResponse.response}
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--space-3)',
                            marginTop: 'var(--space-2)',
                            paddingTop: 'var(--space-2)',
                            borderTop: '1px solid var(--color-border)',
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                              <img src={`${BASE}/icons/clock-fast-forward.svg`} alt="time" style={{ width: 14, height: 14, opacity: 0.5 }} />
                              <span style={{ fontSize: 12, color: 'var(--color-primary)' }}>{testResponse.latency_ms ? `${testResponse.latency_ms}ms` : '2s'}</span>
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
                    </div>
                  )}
                </div>
                <div style={{
                  border: '1px solid var(--color-border)',
                  borderRadius: 12,
                  padding: 'var(--space-3)',
                  marginTop: 'var(--space-4)',
                }}>
                  <input
                    type="text"
                    placeholder="Type here"
                    value={testPrompt}
                    onChange={(e) => setTestPrompt(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !isTesting) handleTestPrompt();
                    }}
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
                      <button
                        onClick={handleTestPrompt}
                        disabled={isTesting || !testPrompt.trim()}
                        style={{
                          width: 28,
                          height: 28,
                          border: 'none',
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg, var(--color-teal-start), var(--color-info))',
                          cursor: isTesting || !testPrompt.trim() ? 'not-allowed' : 'pointer',
                          opacity: isTesting || !testPrompt.trim() ? 0.6 : 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <img src={`${BASE}/icons/arrow-3-2.svg`} alt="send" style={{ width: 12, height: 12, filter: 'brightness(10)' }} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              <div className="wizard-actions" style={{
                display: 'flex',
                justifyContent: 'space-between',
                paddingTop: 'var(--space-6)',
                borderTop: '1px solid var(--color-border)',
                marginTop: 'var(--space-8)',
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
                  onClick={handleNext}
                  style={{
                    padding: 'var(--space-3) var(--space-8)',
                    border: 'none',
                    borderRadius: 8,
                    background: 'linear-gradient(135deg, var(--color-teal-start), var(--color-info))',
                    color: '#FFFFFF',
                    fontSize: 14,
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                  }}
                >Next</button>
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
              }}>
                Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
              </p>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-3)',
                marginTop: 'var(--space-3)',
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
                    <img src={`${BASE}/icons/arrow-3-2.svg`} alt="send" style={{ width: 12, height: 12, filter: 'brightness(10)' }} />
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
        background: completed ? 'var(--color-teal-start)' : 'transparent',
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