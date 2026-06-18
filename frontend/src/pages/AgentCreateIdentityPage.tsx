import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { create_agent, BASE } from '../api-client';
import type { AgentCreateRequest, AgentCategory } from '../types';
import { AGENT_CATEGORY_OPTIONS } from '../types';
import { useAgentCreationWizard, type AgentCreationState } from '../contexts/AgentCreationWizardContext';

const ICON_OPTIONS = [
  { id: 'robot', url: `${BASE}/icons/agent-creation-2.svg` },
  { id: 'chat', url: `${BASE}/icons/agent-creation-3.svg` },
  { id: 'heart', url: `${BASE}/icons/agent-creation-4.svg` },
  { id: 'bolt', url: `${BASE}/icons/agent-creation-5.svg` },
  { id: 'chart', url: `${BASE}/icons/agent-creation-6.svg` },
  { id: 'star', url: `${BASE}/icons/agent-creation-7.svg` },
];

export default function AgentCreateIdentityPage() {
  const navigate = useNavigate();
  const { setState } = useAgentCreationWizard();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [iconUrl, setIconUrl] = useState('');
  const [category, setCategory] = useState<AgentCategory | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateForm = (): boolean => {
    if (!name.trim()) {
      setError('Agent name is required');
      return false;
    }
    setError(null);
    return true;
  };

  const handleCancel = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/marketplace');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const payload: AgentCreateRequest = {
        name: name.trim(),
        description: description.trim() || undefined,
        icon_url: iconUrl || undefined,
        category: category || undefined,
      };
      const response = await create_agent(payload);
      setState((prev: AgentCreationState) => ({
        ...prev,
        agentId: response.id,
        identity: {
          name: payload.name,
          description: payload.description,
          icon_url: payload.icon_url,
          category: payload.category,
        },
      }));
      navigate(`/agents/${response.id}/instructions`);
    } catch (err) {
      setError((err as Error).message || 'Failed to create agent');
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
        {/* Left Panel - Wizard Steps */}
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
                width: '5%',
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
            }}>5% completed</span>
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            <StepItem stepNum={1} label="Identity" active />
            <StepItem stepNum={2} label="Instructions" />
            <StepItem stepNum={3} label="Intelligence" />
            <StepItem stepNum={4} label="Knowledge" />
            <StepItem stepNum={5} label="Test & Preview" />
            <StepItem stepNum={6} label="Publish" />
          </nav>
        </div>
        {/* Center Panel - Form */}
        <div style={{
          flex: 1,
          padding: 'var(--space-8) var(--space-12)',
          maxWidth: 720,
        }}>
          <button
            onClick={handleCancel}
            style={{
              position: 'absolute',
              top: 'calc(var(--topbar-height) + var(--space-4))',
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
          }}>Create Your Agent Identity</h1>
          <p style={{
            fontSize: 14,
            color: 'var(--color-primary)',
            marginBottom: 'var(--space-6)',
          }}>Start with the basics - what to call this agent and how to identify it across your workspace</p>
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
          <form onSubmit={handleSubmit} className="wizard-form">
            <div className="form-field" style={{ marginBottom: 'var(--space-5)' }}>
              <label style={{
                display: 'block',
                fontSize: 14,
                fontWeight: 500,
                color: 'var(--color-accent)',
                marginBottom: 'var(--space-2)',
              }}>
                Agent Name <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Research Assistant, Data Analyst..."
                required
                style={{
                  width: '100%',
                  padding: 'var(--space-3) var(--space-4)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 8,
                  fontSize: 14,
                  color: 'var(--color-accent)',
                  background: 'var(--color-secondary)',
                  outline: 'none',
                }}
              />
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
                Agent Description
                <span
                  title="This helps users understand your agent's purpose"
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
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what your agent does..."
                rows={4}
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
                }}
              />
            </div>
            <div className="form-field" style={{ marginBottom: 'var(--space-5)' }}>
              <label style={{
                display: 'block',
                fontSize: 14,
                fontWeight: 500,
                color: 'var(--color-accent)',
                marginBottom: 'var(--space-3)',
              }}>Select Agent Icon</label>
              <div style={{
                display: 'flex',
                gap: 'var(--space-3)',
                flexWrap: 'wrap',
              }}>
                {ICON_OPTIONS.map((icon) => (
                  <button
                    key={icon.id}
                    type="button"
                    onClick={() => setIconUrl(icon.url)}
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 12,
                      border: iconUrl === icon.url ? '2px solid var(--color-teal-start)' : '1px solid var(--color-border)',
                      background: 'var(--color-secondary)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'border-color 0.15s',
                    }}
                  >
                    <img src={icon.url} alt={icon.id} style={{ width: 28, height: 28 }} />
                  </button>
                ))}
              </div>
            </div>
            <div className="form-field" style={{ marginBottom: 'var(--space-6)' }}>
              <label style={{
                display: 'block',
                fontSize: 14,
                fontWeight: 500,
                color: 'var(--color-accent)',
                marginBottom: 'var(--space-2)',
              }}>Category</label>
              <select
                value={category || ''}
                onChange={(e) => setCategory(e.target.value as AgentCategory || null)}
                style={{
                  width: '100%',
                  padding: 'var(--space-3) var(--space-4)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 8,
                  fontSize: 14,
                  color: category ? 'var(--color-accent)' : 'var(--color-primary)',
                  background: 'var(--color-secondary)',
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                <option value="">Select a category</option>
                {AGENT_CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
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
                onClick={handleCancel}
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
                    Creating...
                  </>
                ) : 'Next'}
              </button>
            </div>
          </form>
        </div>
        {/* Right Panel - Chat Helper */}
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

function StepItem({ stepNum, label, active = false }: { stepNum: number; label: string; active?: boolean }) {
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
        border: active ? '2px solid var(--color-teal-start)' : '1px solid var(--color-border)',
        background: active ? 'transparent' : 'transparent',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        {active && (
          <div style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: 'var(--color-teal-start)',
          }} />
        )}
      </div>
      <span style={{
        fontSize: 14,
        fontWeight: active ? 500 : 400,
        color: active ? 'var(--color-accent)' : 'var(--color-primary)',
      }}>{label}</span>
    </div>
  );
}