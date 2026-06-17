import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE } from '../api-client';

const WIZARD_STEPS = [
  { label: 'Identity', path: '/agents/create' },
  { label: 'Instructions', path: '/agents/create/instructions' },
  { label: 'Intelligence', path: '/agents/create/intelligence' },
  { label: 'Knowledge', path: '/agents/create/knowledge' },
  { label: 'Test & Preview', path: '/agents/create/preview' },
  { label: 'Publish', path: '/agents/create/publish' }
];

const QUICK_TEMPLATES = [
  { id: 'news', label: 'News Digest', icon: `${BASE}/icons/agent-creation-3.svg` },
  { id: 'data', label: 'Data Analyst', icon: `${BASE}/icons/agent-creation-4.svg` },
  { id: 'support', label: 'Support Agent', icon: `${BASE}/icons/agent-creation-5.svg` },
  { id: 'researcher', label: 'Researcher', icon: `${BASE}/icons/agent-creation-6.svg` },
  { id: 'custom', label: 'Custom', icon: `${BASE}/icons/agent-creation-7.svg` }
];

const MAX_INSTRUCTIONS_LENGTH = 10000;

export default function AgentCreateInstructionsPage() {
  const navigate = useNavigate();
  const [instructions, setInstructions] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    const saved = sessionStorage.getItem('agentCreationWizard');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.instructions?.instructions) {
        setInstructions(parsed.instructions.instructions);
      }
    }
  }, []);

  const validateInstructions = (): boolean => {
    if (!instructions.trim()) {
      setError('Please provide instructions for your agent');
      return false;
    }
    if (instructions.length > MAX_INSTRUCTIONS_LENGTH) {
      setError(`Instructions must not exceed ${MAX_INSTRUCTIONS_LENGTH} characters`);
      return false;
    }
    setError(null);
    return true;
  };

  const handleBack = () => {
    navigate('/agents/create');
  };

  const handleNext = () => {
    if (!validateInstructions()) return;
    const saved = sessionStorage.getItem('agentCreationWizard');
    const existing = saved ? JSON.parse(saved) : {};
    const wizardState = {
      ...existing,
      instructions: { instructions: instructions.trim() }
    };
    sessionStorage.setItem('agentCreationWizard', JSON.stringify(wizardState));
    navigate('/agents/create/intelligence');
  };

  const handleTemplateSelect = (templateId: string) => {
    const templates: Record<string, string> = {
      news: `Your responsibilities include:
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
Maintain [insert standards, e.g., data privacy, compliance guidelines, internal policies] at all times.`,
      data: 'You are a data analyst assistant. Analyze data, create visualizations, and provide insights.',
      support: 'You are a customer support agent. Help users resolve issues with empathy and efficiency.',
      researcher: 'You are a research assistant. Gather, synthesize, and present information accurately.',
      custom: ''
    };
    setInstructions(templates[templateId] || '');
  };

  const currentStep = 2;
  const progressPercent = Math.round((currentStep / WIZARD_STEPS.length) * 100);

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
                }} onClick={() => isCompleted && navigate(step.path)}>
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
          <div className="wizard-header" style={{ marginBottom: 'var(--space-8)' }}>
            <h1 style={{
              fontSize: '24px',
              fontWeight: 'var(--font-weight-semibold)',
              color: 'var(--color-accent)',
              marginBottom: 'var(--space-2)'
            }}>Define Agent Instructions</h1>
            <p style={{
              fontSize: 'var(--font-size-md)',
              color: 'var(--color-primary)',
              lineHeight: '1.5'
            }}>Tell your agent how to behave and what to prioritize</p>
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
          <div className="wizard-form" style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-6)',
            flex: 1
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <span style={{
                fontSize: 'var(--font-size-md)',
                fontWeight: 'var(--font-weight-medium)',
                color: 'var(--color-accent)'
              }}>Quick Templates</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                {QUICK_TEMPLATES.map((template) => (
                  <button
                    key={template.id}
                    type="button"
                    onClick={() => handleTemplateSelect(template.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-2)',
                      padding: 'var(--space-2) var(--space-3)',
                      fontSize: 'var(--font-size-md)',
                      fontWeight: 'var(--font-weight-regular)',
                      color: 'var(--color-accent)',
                      background: 'var(--color-secondary)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-full)',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                  >
                    <img src={template.icon} alt="" style={{ width: '16px', height: '16px' }} />
                    {template.label}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', position: 'relative' }}>
                  <label style={{
                    fontSize: 'var(--font-size-md)',
                    fontWeight: 'var(--font-weight-medium)',
                    color: 'var(--color-accent)'
                  }}>
                    Agent Instructions<span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <div
                    style={{ position: 'relative', display: 'inline-flex' }}
                    onMouseEnter={() => setShowTooltip(true)}
                    onMouseLeave={() => setShowTooltip(false)}
                  >
                    <img
                      src={`${BASE}/icons/info-circle.svg`}
                      alt="Info"
                      style={{ width: '16px', height: '16px', cursor: 'help', opacity: 0.6 }}
                    />
                    {showTooltip && (
                      <div style={{
                        position: 'absolute',
                        top: '24px',
                        left: '0',
                        background: 'var(--color-accent)',
                        color: 'white',
                        padding: 'var(--space-2) var(--space-3)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: 'var(--font-size-sm)',
                        whiteSpace: 'nowrap',
                        zIndex: 100,
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                      }}>
                        Direct the behavior of the agent, including its tasks and how it completes them.
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <button
                    type="button"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-1)',
                      padding: 'var(--space-1) var(--space-2)',
                      fontSize: 'var(--font-size-sm)',
                      fontWeight: 'var(--font-weight-medium)',
                      color: 'var(--color-accent)',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <img src={`${BASE}/icons/stars-01-1.svg`} alt="" style={{ width: '14px', height: '14px' }} />
                    Generate with AI
                  </button>
                  <button
                    type="button"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-1)',
                      padding: 'var(--space-1) var(--space-2)',
                      fontSize: 'var(--font-size-sm)',
                      fontWeight: 'var(--font-weight-medium)',
                      color: 'var(--color-accent)',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <img src={`${BASE}/icons/stars-01-1.svg`} alt="" style={{ width: '14px', height: '14px' }} />
                    Improve
                  </button>
                </div>
              </div>
              <textarea
                className="instructions-textarea"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder={`Your responsibilities include:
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
Maintain [insert standards, e.g., data privacy, compliance guidelines, internal policies] at all times.`}
                rows={16}
                style={{
                  width: '100%',
                  padding: 'var(--space-4)',
                  fontSize: 'var(--font-size-md)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--color-secondary)',
                  color: 'var(--color-accent)',
                  outline: 'none',
                  resize: 'vertical',
                  fontFamily: 'inherit',
                  lineHeight: '1.6',
                  transition: 'border-color 0.2s'
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--color-warning)'}
                onBlur={(e) => e.target.style.borderColor = 'var(--color-border)'}
              />
              <div style={{
                display: 'flex',
                justifyContent: 'flex-end',
                fontSize: 'var(--font-size-sm)',
                color: instructions.length > MAX_INSTRUCTIONS_LENGTH ? '#DC2626' : 'var(--color-primary)'
              }}>
                {instructions.length} / {MAX_INSTRUCTIONS_LENGTH}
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
              onClick={handleNext}
              style={{
                padding: 'var(--space-3) var(--space-8)',
                fontSize: 'var(--font-size-md)',
                fontWeight: 'var(--font-weight-medium)',
                color: 'white',
                background: 'var(--color-warning)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                transition: 'all 0.2s',
                minWidth: '120px'
              }}
            >
              Next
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
                lineHeight: '1.5'
              }}>
                Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
              </p>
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
                    <img src={`${BASE}/icons/arrow-3-2.svg`} alt="Send" style={{ width: '14px', height: '14px', filter: 'brightness(10)' }} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}