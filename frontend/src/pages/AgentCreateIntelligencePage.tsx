import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_models } from '../api-client';
import { useWizard } from '../contexts/AgentCreationWizardContext';
import type { ModelResponse } from '../types';

const WIZARD_STEPS = [
  { label: 'Identity', completed: true },
  { label: 'Instructions', completed: true },
  { label: 'Intelligence', active: true },
  { label: 'Knowledge', completed: false },
  { label: 'Test & Preview', completed: false },
  { label: 'Publish', completed: false },
];

const PROMPT_EXAMPLES_DEFAULT = [
  { id: '1', text: 'What are the latest tech trends?', enabled: true },
  { id: '2', text: 'What are the latest tech trends?', enabled: true },
  { id: '3', text: 'What are the latest tech trends?', enabled: true },
];

export default function AgentCreateIntelligencePage() {
  const navigate = useNavigate();
  const { state, setState } = useWizard();
  const [models, setModels] = useState<ModelResponse[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
  const [temperature, setTemperature] = useState<number>(0.7);
  const [maxTokens, setMaxTokens] = useState<number>(2048);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [promptExamples, setPromptExamples] = useState(PROMPT_EXAMPLES_DEFAULT);
  const [tooltipVisible, setTooltipVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchModels = async () => {
      setIsLoading(true);
      try {
        const response = await get_models();
        setModels(response.items);
        if (state.intelligence?.model_id) {
          setSelectedModelId(state.intelligence.model_id);
        }
        if (state.intelligence?.temperature !== undefined) {
          setTemperature(state.intelligence.temperature);
        }
        if (state.intelligence?.max_tokens !== undefined) {
          setMaxTokens(state.intelligence.max_tokens);
        }
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchModels();
  }, [state.intelligence]);

  const handleModelSelect = (modelId: string) => {
    setSelectedModelId(modelId);
  };

  const handleBack = () => {
    navigate('/agents/create/instructions');
  };

  const handleNext = () => {
    setState({
      ...state,
      intelligence: {
        model_id: selectedModelId,
        temperature,
        max_tokens: maxTokens,
      },
    });
    navigate('/agents/create/knowledge');
  };

  const handleClose = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/marketplace');
    }
  };

  const handleAddExample = () => {
    const newExample = {
      id: String(Date.now()),
      text: '',
      enabled: true,
    };
    setPromptExamples([...promptExamples, newExample]);
  };

  const handleRemoveExample = (id: string) => {
    setPromptExamples(promptExamples.filter(ex => ex.id !== id));
  };

  const handleToggleExample = (id: string) => {
    setPromptExamples(promptExamples.map(ex => 
      ex.id === id ? { ...ex, enabled: !ex.enabled } : ex
    ));
  };

  const handleExampleTextChange = (id: string, text: string) => {
    setPromptExamples(promptExamples.map(ex => 
      ex.id === id ? { ...ex, text } : ex
    ));
  };

  // Suppress unused variable warnings
  void temperature;
  void maxTokens;

  return (
    <Layout>
      <div className="topbar">
        <div className="topbar-left">
          <img src={`${BASE}/icons/stars-01-1.svg`} alt="logo" className="logo-icon" />
          <span className="logo-text"><span>REINVENTION</span>.AI</span>
        </div>
        <div className="topbar-right">
          <button className="topbar-btn" onClick={() => navigate('/notifications')}>
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" className="topbar-icon" />
          </button>
          <button className="topbar-btn" onClick={() => navigate('/notifications')}>
            <img src={`${BASE}/icons/moon-01-1.svg`} alt="theme" className="topbar-icon" />
          </button>
          <button className="topbar-btn" style={{ position: 'relative' }}>
            <img src={`${BASE}/icons/bell-01-1.svg`} alt="notifications" className="topbar-icon" />
            <div className="notification-badge" />
          </button>
        </div>
      </div>
      <div className="page-content" style={{ padding: 0, display: 'flex', background: '#FAFBFC' }}>
        <div style={{ 
          width: 260, 
          minWidth: 260, 
          background: 'var(--color-secondary)', 
          borderRight: '1px solid var(--color-border)',
          padding: 'var(--space-6) var(--space-4)',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
            <span style={{ fontSize: 'var(--font-heading-sm)', fontWeight: 600, color: 'var(--color-accent)' }}>Create Agent</span>
            <button 
              onClick={handleClose}
              style={{ 
                background: 'none', 
                border: 'none', 
                cursor: 'pointer',
                fontSize: 18,
                color: 'var(--color-primary)',
                padding: 4
              }}
            >
              ×
            </button>
          </div>
          <div style={{ 
            height: 4, 
            background: 'var(--color-border)', 
            borderRadius: 2, 
            marginBottom: 'var(--space-2)',
            overflow: 'hidden'
          }}>
            <div style={{ 
              width: '20%', 
              height: '100%', 
              background: 'linear-gradient(90deg, var(--color-teal-start) 0%, var(--color-teal-end) 100%)',
              borderRadius: 2
            }} />
          </div>
          <span style={{ fontSize: 'var(--font-overline)', color: 'var(--color-primary)', marginBottom: 'var(--space-6)' }}>20% completed</span>
          <div className="wizard-progress" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            {WIZARD_STEPS.map((step, idx) => (
              <div 
                key={step.label}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 'var(--space-3)',
                  padding: 'var(--space-2) var(--space-1)',
                  borderRadius: 'var(--radius-sm)',
                  background: idx === 2 ? 'rgba(70, 175, 184, 0.08)' : 'transparent'
                }}
              >
                <div style={{ 
                  width: 20, 
                  height: 20, 
                  borderRadius: '50%', 
                  border: idx < 2 ? '2px solid var(--color-info)' : idx === 2 ? '2px solid var(--color-warning)' : '1px solid var(--color-border)',
                  background: idx < 2 ? 'var(--color-info)' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {idx < 2 && <img src={`${BASE}/icons/check.svg`} alt="done" style={{ width: 12, height: 12, filter: 'brightness(0) invert(1)' }} />}
                  {idx === 2 && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-warning)' }} />}
                </div>
                <span style={{ 
                  fontSize: 'var(--font-caption)', 
                  fontWeight: idx === 2 ? 500 : 400,
                  color: idx === 2 ? 'var(--color-accent)' : 'var(--color-primary)'
                }}>
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          <div className="wizard-content" style={{ 
            flex: 1,
            padding: 'var(--space-8) var(--space-10)',
            overflowY: 'auto',
            maxWidth: 720
          }}>
            <div className="wizard-header" style={{ marginBottom: 'var(--space-6)' }}>
              <h1 style={{ 
                fontSize: 'var(--font-heading-lg)', 
                fontWeight: 600, 
                color: 'var(--color-accent)',
                marginBottom: 'var(--space-2)'
              }}>
                Choose your model
              </h1>
              <p style={{ fontSize: 'var(--font-caption)', color: 'var(--color-primary)', lineHeight: 1.5 }}>
                Select the AI model that powers this agent, and provide example prompts to guide users.
              </p>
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
            <div className="wizard-form" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
              <div>
                <label style={{ 
                  display: 'block', 
                  fontSize: 'var(--font-caption)', 
                  fontWeight: 500, 
                  color: 'var(--color-accent)',
                  marginBottom: 'var(--space-3)'
                }}>
                  Model Selection
                </label>
                {isLoading ? (
                  <div style={{
                    padding: 'var(--space-4)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--color-secondary)',
                    color: 'var(--color-primary)',
                    fontSize: 'var(--font-caption)'
                  }}>
                    Loading models...
                  </div>
                ) : (
                  <div style={{ position: 'relative' }}>
                    <select
                      value={selectedModelId || ''}
                      onChange={(e) => handleModelSelect(e.target.value)}
                      style={{
                        width: '100%',
                        padding: 'var(--space-3) var(--space-4)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: 'var(--font-caption)',
                        color: selectedModelId ? 'var(--color-accent)' : 'var(--color-primary)',
                        background: 'var(--color-secondary)',
                        appearance: 'none',
                        cursor: 'pointer',
                        outline: 'none'
                      }}
                    >
                      <option value="" disabled>Select the model the agent will use</option>
                      {models.map((model) => (
                        <option key={model.id} value={model.id}>
                          {model.name} ({model.provider})
                        </option>
                      ))}
                    </select>
                    <img 
                      src={`${BASE}/icons/chevron-down.svg`} 
                      alt="dropdown" 
                      style={{ 
                        position: 'absolute', 
                        right: 16, 
                        top: '50%', 
                        transform: 'translateY(-50%)',
                        width: 16, 
                        height: 16,
                        pointerEvents: 'none'
                      }} 
                    />
                  </div>
                )}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
                  <label style={{ 
                    display: 'flex', 
                    alignItems: 'center',
                    gap: 'var(--space-1)',
                    fontSize: 'var(--font-caption)', 
                    fontWeight: 500, 
                    color: 'var(--color-accent)'
                  }}>
                    Prompt Examples
                    <button
                      type="button"
                      onMouseEnter={() => setTooltipVisible(true)}
                      onMouseLeave={() => setTooltipVisible(false)}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: 0,
                        display: 'flex',
                        alignItems: 'center',
                        position: 'relative'
                      }}
                    >
                      <img src={`${BASE}/icons/info-circle.svg`} alt="info" style={{ width: 14, height: 14 }} />
                      {tooltipVisible && (
                        <div style={{
                          position: 'absolute',
                          top: -8,
                          left: 24,
                          background: 'var(--color-secondary)',
                          border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-sm)',
                          padding: 'var(--space-2) var(--space-3)',
                          fontSize: 'var(--font-overline)',
                          color: 'var(--color-primary)',
                          boxShadow: '0px 4px 12px rgba(0,0,0,0.1)',
                          whiteSpace: 'nowrap',
                          zIndex: 10,
                          maxWidth: 220,
                          lineHeight: 1.4
                        }}>
                          Test your agent with example prompts. Improve it by adding conversation starters for common tasks.
                        </div>
                      )}
                    </button>
                  </label>
                  <button
                    type="button"
                    onClick={handleAddExample}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-2)',
                      padding: 'var(--space-2) var(--space-3)',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      background: 'transparent',
                      fontSize: 'var(--font-caption)',
                      color: 'var(--color-warning)',
                      cursor: 'pointer',
                      fontWeight: 500
                    }}
                  >
                    <img src={`${BASE}/icons/plus.svg`} alt="add" style={{ width: 16, height: 16, filter: 'sepia(1) saturate(5) hue-rotate(145deg)' }} />
                    Add Example
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                  {promptExamples.map((example, idx) => (
                    <div 
                      key={example.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-3)',
                        padding: 'var(--space-3) var(--space-4)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--color-secondary)'
                      }}
                    >
                      <input
                        type="text"
                        value={example.text}
                        onChange={(e) => handleExampleTextChange(example.id, e.target.value)}
                        placeholder={`Example ${idx + 1}: "What are the latest tech trends?"`}
                        style={{
                          flex: 1,
                          border: 'none',
                          outline: 'none',
                          fontSize: 'var(--font-caption)',
                          color: 'var(--color-accent)',
                          background: 'transparent'
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => handleToggleExample(example.id)}
                        style={{
                          width: 36,
                          height: 20,
                          borderRadius: 10,
                          border: 'none',
                          background: example.enabled ? 'var(--color-primary)' : 'var(--color-border)',
                          cursor: 'pointer',
                          position: 'relative',
                          transition: 'background 0.2s ease'
                        }}
                      >
                        <div style={{
                          width: 16,
                          height: 16,
                          borderRadius: '50%',
                          background: 'var(--color-secondary)',
                          position: 'absolute',
                          top: 2,
                          left: example.enabled ? 18 : 2,
                          transition: 'left 0.2s ease'
                        }} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveExample(example.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          padding: 4,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <img src={`${BASE}/icons/trash-01.svg`} alt="delete" style={{ width: 18, height: 18, opacity: 0.5 }} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="wizard-footer" style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginTop: 'var(--space-10)',
              paddingTop: 'var(--space-6)',
              borderTop: '1px solid var(--color-border)'
            }}>
              <button
                type="button"
                onClick={handleBack}
                style={{
                  padding: 'var(--space-3) var(--space-6)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--color-secondary)',
                  fontSize: 'var(--font-caption)',
                  fontWeight: 500,
                  color: 'var(--color-accent)',
                  cursor: 'pointer'
                }}
              >
                Previous
              </button>
              <button
                type="button"
                onClick={handleNext}
                style={{
                  padding: 'var(--space-3) var(--space-8)',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  background: 'linear-gradient(135deg, var(--color-teal-start) 0%, var(--color-info) 100%)',
                  fontSize: 'var(--font-caption)',
                  fontWeight: 500,
                  color: 'var(--color-secondary)',
                  cursor: 'pointer'
                }}
              >
                Next
              </button>
            </div>
          </div>
          <div style={{ 
            width: 340, 
            minWidth: 340,
            background: 'var(--color-secondary)',
            borderLeft: '1px solid var(--color-border)',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              padding: 'var(--space-4) var(--space-4)',
              borderBottom: '1px solid var(--color-border)'
            }}>
              <span style={{ fontSize: 'var(--font-caption)', fontWeight: 500, color: 'var(--color-accent)' }}>Chat</span>
              <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
                  <img src={`${BASE}/icons/clock.svg`} alt="history" style={{ width: 16, height: 16 }} />
                </button>
                <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
                  <img src={`${BASE}/icons/arrow-3-11.svg`} alt="expand" style={{ width: 16, height: 16 }} />
                </button>
              </div>
            </div>
            <div style={{ flex: 1, padding: 'var(--space-4)', overflowY: 'auto' }}>
              <div style={{ 
                background: 'var(--color-light)', 
                borderRadius: 'var(--radius-md)',
                padding: 'var(--space-4)',
                marginBottom: 'var(--space-4)'
              }}>
                <p style={{ fontSize: 'var(--font-caption)', color: 'var(--color-accent)', lineHeight: 1.5 }}>
                  Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginTop: 'var(--space-3)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                    <img src={`${BASE}/icons/clock.svg`} alt="time" style={{ width: 12, height: 12, opacity: 0.5 }} />
                    <span style={{ fontSize: 'var(--font-overline)', color: 'var(--color-primary)' }}>2s</span>
                  </div>
                  <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}>
                    <img src={`${BASE}/icons/copy-06.svg`} alt="copy" style={{ width: 14, height: 14, opacity: 0.5 }} />
                  </button>
                  <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}>
                    <img src={`${BASE}/icons/thumbs-up.svg`} alt="like" style={{ width: 14, height: 14, opacity: 0.5 }} />
                  </button>
                  <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}>
                    <img src={`${BASE}/icons/thumbs-down.svg`} alt="dislike" style={{ width: 14, height: 14, opacity: 0.5 }} />
                  </button>
                  <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, marginLeft: 'auto' }}>
                    <img src={`${BASE}/icons/outline.svg`} alt="more" style={{ width: 14, height: 14, opacity: 0.5 }} />
                  </button>
                </div>
              </div>
            </div>
            <div style={{ 
              padding: 'var(--space-4)',
              borderTop: '1px solid var(--color-border)'
            }}>
              <div style={{ 
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                padding: 'var(--space-3)'
              }}>
                <input
                  type="text"
                  placeholder="Type here"
                  style={{
                    width: '100%',
                    border: 'none',
                    outline: 'none',
                    fontSize: 'var(--font-caption)',
                    color: 'var(--color-accent)',
                    background: 'transparent',
                    marginBottom: 'var(--space-3)'
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                    <button style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: 'var(--space-1)',
                      padding: '4px 8px',
                      background: 'var(--color-light)',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-overline)',
                      color: 'var(--color-primary)',
                      cursor: 'pointer'
                    }}>
                      Agent
                      <img src={`${BASE}/icons/chevron-down.svg`} alt="dropdown" style={{ width: 12, height: 12 }} />
                    </button>
                    <button style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: 'var(--space-1)',
                      padding: '4px 8px',
                      background: 'var(--color-light)',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-overline)',
                      color: 'var(--color-primary)',
                      cursor: 'pointer'
                    }}>
                      Auto
                      <img src={`${BASE}/icons/chevron-down.svg`} alt="dropdown" style={{ width: 12, height: 12 }} />
                    </button>
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                    <button style={{ 
                      width: 28, 
                      height: 28, 
                      borderRadius: '50%',
                      border: '1px solid var(--color-border)',
                      background: 'transparent',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <img src={`${BASE}/icons/plus.svg`} alt="add" style={{ width: 14, height: 14 }} />
                    </button>
                    <button style={{ 
                      width: 28, 
                      height: 28, 
                      borderRadius: '50%',
                      border: '1px solid var(--color-border)',
                      background: 'transparent',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <img src={`${BASE}/icons/microphone-01.svg`} alt="voice" style={{ width: 14, height: 14 }} />
                    </button>
                    <button style={{ 
                      width: 28, 
                      height: 28, 
                      borderRadius: '50%',
                      border: 'none',
                      background: 'var(--color-light)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <img src={`${BASE}/icons/arrow-3-11.svg`} alt="send" style={{ width: 14, height: 14, transform: 'rotate(-90deg)' }} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}