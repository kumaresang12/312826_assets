import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_agent, get_models, get_connectors, update_agent_intelligence, BASE } from '../api-client';
import type { AgentDetailResponse, ModelResponse, ConnectorResponse } from '../types';
import { useAgentCreationWizard, type AgentCreationState } from '../contexts/AgentCreationWizardContext';

export default function AgentCreateIntelligencePage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { state, setState } = useAgentCreationWizard();
  const [agent, setAgent] = useState<AgentDetailResponse | null>(null);
  const [models, setModels] = useState<ModelResponse[]>([]);
  const [connectors, setConnectors] = useState<ConnectorResponse[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
  const [temperature, setTemperature] = useState<number>(0.7);
  const [maxTokens, setMaxTokens] = useState<number>(4096);
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [selectedConnectorIds, setSelectedConnectorIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [promptExamples, setPromptExamples] = useState<{ text: string; enabled: boolean }[]>([
    { text: 'What are the latest tech trends?', enabled: true },
    { text: 'What are the latest tech trends?', enabled: true },
    { text: 'What are the latest tech trends?', enabled: true },
  ]);

  const fetchData = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const [agentData, modelsData, connectorsData] = await Promise.all([
        get_agent(id),
        get_models(),
        get_connectors(),
      ]);
      setAgent(agentData);
      setModels(modelsData.items);
      setConnectors(connectorsData.items);
      setSelectedModelId(agentData.model_id || state.intelligence?.model_id || null);
      setTemperature(agentData.temperature ?? state.intelligence?.temperature ?? 0.7);
      setMaxTokens(agentData.max_tokens ?? state.intelligence?.max_tokens ?? 4096);
      setSelectedTools(agentData.tools || state.intelligence?.tools || []);
      setSelectedConnectorIds(
        agentData.connectors?.map((c) => c.id) || state.intelligence?.connector_ids || []
      );
    } catch (err) {
      setError((err as Error).message || 'Failed to load data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleBack = () => {
    navigate(`/agents/${id}/instructions`);
  };

  const handleCancel = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/marketplace');
    }
  };

  const handleModelChange = (modelId: string) => {
    setSelectedModelId(modelId || null);
  };

  const handleAddExample = () => {
    setPromptExamples((prev) => [...prev, { text: '', enabled: true }]);
  };

  const handleExampleChange = (index: number, text: string) => {
    setPromptExamples((prev) =>
      prev.map((ex, i) => (i === index ? { ...ex, text } : ex))
    );
  };

  const handleExampleToggle = (index: number) => {
    setPromptExamples((prev) =>
      prev.map((ex, i) => (i === index ? { ...ex, enabled: !ex.enabled } : ex))
    );
  };

  const handleExampleDelete = (index: number) => {
    setPromptExamples((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await update_agent_intelligence(id, {
        model_id: selectedModelId || undefined,
        temperature,
        max_tokens: maxTokens,
        tools: selectedTools,
        connector_ids: selectedConnectorIds,
      });
      setState((prev: AgentCreationState) => ({
        ...prev,
        intelligence: {
          model_id: selectedModelId || undefined,
          temperature,
          max_tokens: maxTokens,
          tools: selectedTools,
          connector_ids: selectedConnectorIds,
        },
      }));
      navigate(`/agents/${id}/knowledge`);
    } catch (err) {
      setError((err as Error).message || 'Failed to save intelligence settings');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Suppress unused variable warnings
  void agent;
  void connectors;
  void temperature;
  void maxTokens;
  void selectedTools;
  void selectedConnectorIds;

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
                width: '20%',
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
            }}>20% completed</span>
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            <StepItem stepNum={1} label="Identity" completed />
            <StepItem stepNum={2} label="Instructions" completed />
            <StepItem stepNum={3} label="Intelligence" active />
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
          }}>Choose your model</h1>
          <p style={{
            fontSize: 14,
            color: 'var(--color-primary)',
            marginBottom: 'var(--space-6)',
          }}>Select the AI model that powers this agent, and provide example prompts to guide users.</p>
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
              <div className="loading-skeleton" style={{ height: 48, marginBottom: 'var(--space-4)' }} />
              <div className="loading-skeleton" style={{ height: 200, marginBottom: 'var(--space-4)' }} />
              <div className="loading-skeleton" style={{ height: 100, marginBottom: 'var(--space-4)' }} />
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="wizard-form">
              <div className="model-section" style={{ marginBottom: 'var(--space-6)' }}>
                <label style={{
                  display: 'block',
                  fontSize: 14,
                  fontWeight: 500,
                  color: 'var(--color-accent)',
                  marginBottom: 'var(--space-2)',
                }}>Model Selection</label>
                <select
                  value={selectedModelId || ''}
                  onChange={(e) => handleModelChange(e.target.value)}
                  style={{
                    width: '100%',
                    padding: 'var(--space-3) var(--space-4)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 8,
                    fontSize: 14,
                    color: selectedModelId ? 'var(--color-accent)' : 'var(--color-primary)',
                    background: 'var(--color-secondary)',
                    outline: 'none',
                    cursor: 'pointer',
                    appearance: 'none',
                    backgroundImage: `url("${BASE}/icons/chevron-down.svg")`,
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'right 12px center',
                    backgroundSize: '16px',
                  }}
                >
                  <option value="">Select the model the agent will use</option>
                  {models.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.name} ({model.provider})
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: 'var(--space-6)' }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 'var(--space-3)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <label style={{
                      fontSize: 14,
                      fontWeight: 500,
                      color: 'var(--color-accent)',
                    }}>Prompt Examples</label>
                    <span
                      title="Test your agent with example prompts. Improve it by adding conversation starters for common tasks."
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
                  </div>
                  <button
                    type="button"
                    onClick={handleAddExample}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-1)',
                      padding: 'var(--space-1) var(--space-2)',
                      border: 'none',
                      borderRadius: 6,
                      background: 'transparent',
                      cursor: 'pointer',
                      fontSize: 14,
                      fontWeight: 500,
                      color: 'var(--color-teal-start)',
                    }}
                  >
                    <img src={`${BASE}/icons/plus.svg`} alt="add" style={{ width: 16, height: 16 }} />
                    Add Example
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                  {promptExamples.map((example, index) => (
                    <div key={index} style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-3)',
                      padding: 'var(--space-3) var(--space-4)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 8,
                      background: 'var(--color-secondary)',
                    }}>
                      <input
                        type="text"
                        value={example.text}
                        onChange={(e) => handleExampleChange(index, e.target.value)}
                        placeholder={`Example ${index + 1}: "What..."`}
                        style={{
                          flex: 1,
                          border: 'none',
                          outline: 'none',
                          fontSize: 14,
                          color: 'var(--color-accent)',
                          background: 'transparent',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => handleExampleToggle(index)}
                        style={{
                          width: 40,
                          height: 20,
                          borderRadius: 10,
                          border: 'none',
                          background: example.enabled ? 'var(--color-teal-start)' : 'var(--color-border)',
                          cursor: 'pointer',
                          position: 'relative',
                          transition: 'background 0.2s',
                        }}
                      >
                        <div style={{
                          width: 16,
                          height: 16,
                          borderRadius: '50%',
                          background: 'var(--color-secondary)',
                          position: 'absolute',
                          top: 2,
                          left: example.enabled ? 22 : 2,
                          transition: 'left 0.2s',
                          boxShadow: '0px 1px 2px rgba(0,0,0,0.1)',
                        }} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExampleDelete(index)}
                        style={{
                          width: 32,
                          height: 32,
                          border: 'none',
                          background: 'transparent',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <img src={`${BASE}/icons/trash-01.svg`} alt="delete" style={{ width: 18, height: 18, opacity: 0.5 }} />
                      </button>
                    </div>
                  ))}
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
                    <img src={`${BASE}/icons/arrow-3-11.svg`} alt="send" style={{ width: 12, height: 12, filter: 'brightness(10)' }} />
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