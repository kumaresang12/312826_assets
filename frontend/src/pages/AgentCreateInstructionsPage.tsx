import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_agent, update_agent_instructions, BASE } from '../api-client';
import type { AgentDetailResponse } from '../types';
import { useAgentCreationWizard, type AgentCreationState } from '../contexts/AgentCreationWizardContext';

const QUICK_TEMPLATES = [
  { id: 'news', label: 'News Digest', icon: `${BASE}/icons/agent-creation-15.svg` },
  { id: 'data', label: 'Data Analyst', icon: `${BASE}/icons/agent-creation-16.svg` },
  { id: 'support', label: 'Support Agent', icon: `${BASE}/icons/agent-creation-17.svg` },
  { id: 'researcher', label: 'Researcher', icon: `${BASE}/icons/agent-creation-18.svg` },
  { id: 'custom', label: 'Custom', icon: `${BASE}/icons/agent-creation-21.svg` },
];

const DEFAULT_INSTRUCTIONS = `Your responsibilities include:
[insert example task 1]
[insert example task 2]
[insert example task 3]
You may use [insert tools or resources] to perform tasks, provide answers, or guide users.
Rules
Use Markdown formatting for clarity (e.g., bullet points, headings, code blocks).
Always [insert required behavior, e.g., verify facts before answering].
Never [insert prohibited behavior, e.g., guess when uncertain].
Respond in a tone that is [insert tone, e.g., professional, friendly, technical].
If you're unsure or need more information, say so clearly.
Only take actions when [insert condition, e.g., all required data is available].
Maintain [insert standards, e.g., data privacy, compliance guidelines, internal policies] at all times.`;

export default function AgentCreateInstructionsPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { state, setState } = useAgentCreationWizard();
  const [agent, setAgent] = useState<AgentDetailResponse | null>(null);
  const [instructions, setInstructions] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAgent = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const data = await get_agent(id);
      setAgent(data);
      setInstructions(data.instructions || state.instructions?.instructions || DEFAULT_INSTRUCTIONS);
    } catch (err) {
      setError((err as Error).message || 'Failed to load agent');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAgent();
  }, [id]);

  void agent;

  const handleBack = () => {
    navigate('/agents/new');
  };

  const handleCancel = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/marketplace');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await update_agent_instructions(id, { instructions });
      setState((prev: AgentCreationState) => ({
        ...prev,
        instructions: { instructions },
      }));
      navigate(`/agents/${id}/intelligence`);
    } catch (err) {
      setError((err as Error).message || 'Failed to save instructions');
    } finally {
      setIsSubmitting(false);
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
                width: '10%',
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
            }}>10% completed</span>
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            <StepItem stepNum={1} label="Identity" completed />
            <StepItem stepNum={2} label="Instructions" active />
            <StepItem stepNum={3} label="Intelligence" />
            <StepItem stepNum={4} label="Knowledge" />
            <StepItem stepNum={5} label="Test & Preview" />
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
          }}>Define Agent Instructions</h1>
          <p style={{
            fontSize: 14,
            color: 'var(--color-primary)',
            marginBottom: 'var(--space-6)',
          }}>Tell your agent how to behave and what to prioritize</p>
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
              <div className="loading-skeleton" style={{ height: 40, marginBottom: 'var(--space-4)' }} />
              <div className="loading-skeleton" style={{ height: 300, marginBottom: 'var(--space-4)' }} />
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="wizard-form">
              <div style={{ marginBottom: 'var(--space-5)' }}>
                <span style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: 'var(--color-primary)',
                  marginBottom: 'var(--space-3)',
                  display: 'block',
                }}>Quick Templates</span>
                <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                  {QUICK_TEMPLATES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        if (t.id === 'custom') {
                          setInstructions('');
                        } else {
                          setInstructions(DEFAULT_INSTRUCTIONS);
                        }
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-2)',
                        padding: 'var(--space-2) var(--space-3)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 8,
                        background: 'var(--color-secondary)',
                        cursor: 'pointer',
                        fontSize: 14,
                        color: 'var(--color-accent)',
                      }}
                    >
                      <img src={t.icon} alt={t.label} style={{ width: 18, height: 18 }} />
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-field" style={{ marginBottom: 'var(--space-5)' }}>
                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-1)',
                  fontSize: 14,
                  fontWeight: 500,
                  color: 'var(--color-accent)',
                  marginBottom: 'var(--space-2)',
                }}>
                  Agent Instructions*
                  <span
                    title="Direct the behavior of the agent, including its tasks and how it completes them."
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: '50%',
                      border: '1px solid var(--color-border)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 11,
                      color: 'var(--color-primary)',
                      cursor: 'help',
                    }}
                  >?</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <textarea
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="Enter agent instructions..."
                    rows={14}
                    className="textarea-large"
                    style={{
                      width: '100%',
                      padding: 'var(--space-3) var(--space-4)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 8,
                      fontSize: 14,
                      color: 'var(--color-accent)',
                      background: 'var(--color-secondary)',
                      outline: 'none',
                      resize: 'vertical',
                      fontFamily: 'inherit',
                      lineHeight: 1.6,
                    }}
                  />
                  <div style={{
                    position: 'absolute',
                    top: 'var(--space-3)',
                    right: 'var(--space-3)',
                    display: 'flex',
                    gap: 'var(--space-2)',
                  }}>
                    <button
                      type="button"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-1)',
                        padding: 'var(--space-1) var(--space-2)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 6,
                        background: 'var(--color-secondary)',
                        cursor: 'pointer',
                        fontSize: 12,
                        color: 'var(--color-primary)',
                      }}
                    >
                      <img src={`${BASE}/icons/stars-01-1.svg`} alt="AI" style={{ width: 14, height: 14 }} />
                      Generate with AI
                    </button>
                    <button
                      type="button"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-1)',
                        padding: 'var(--space-1) var(--space-2)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 6,
                        background: 'var(--color-secondary)',
                        cursor: 'pointer',
                        fontSize: 12,
                        color: 'var(--color-primary)',
                      }}
                    >
                      <img src={`${BASE}/icons/agent-creation-26.svg`} alt="improve" style={{ width: 14, height: 14 }} />
                      Improve
                    </button>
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
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    padding: 'var(--space-3) var(--space-8)',
                    border: 'none',
                    borderRadius: 8,
                    background: 'linear-gradient(135deg, var(--color-teal-start), var(--color-info))',
                    color: '#FFFFFF',
                    fontSize: 14,
                    fontWeight: 500,
                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                    opacity: isSubmitting ? 0.7 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                  }}
                >
                  {isSubmitting ? (
                    <>
                      <span style={{
                        width: 16,
                        height: 16,
                        border: '2px solid rgba(255,255,255,0.3)',
                        borderTopColor: '#fff',
                        borderRadius: '50%',
                        animation: 'spin 0.8s linear infinite',
                      }} />
                      Saving...
                    </>
                  ) : 'Next'}
                </button>
              </div>
            </form>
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