import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE } from '../api-client';
import { useWizard } from '../contexts/AgentCreationWizardContext';

const WIZARD_STEPS = [
  { label: 'Identity', active: false },
  { label: 'Instructions', active: true },
  { label: 'Intelligence', active: false },
  { label: 'Knowledge', active: false },
  { label: 'Test & Preview', active: false },
  { label: 'Publish', active: false },
];

const QUICK_TEMPLATES = [
  { id: 'news', label: 'News Digest', icon: `${BASE}/icons/agent-creation-3.svg` },
  { id: 'data', label: 'Data Analyst', icon: `${BASE}/icons/agent-creation-4.svg` },
  { id: 'support', label: 'Support Agent', icon: `${BASE}/icons/agent-creation-5.svg` },
  { id: 'researcher', label: 'Researcher', icon: `${BASE}/icons/agent-creation-6.svg` },
  { id: 'custom', label: 'Custom', icon: `${BASE}/icons/agent-creation-7.svg` },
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
  const { state, setState } = useWizard();
  const [instructions, setInstructions] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [tooltipVisible, setTooltipVisible] = useState(false);

  useEffect(() => {
    if (state.instructions?.instructions) {
      setInstructions(state.instructions.instructions);
    } else {
      setInstructions(DEFAULT_INSTRUCTIONS);
    }
  }, [state.instructions]);

  const validateForm = (): boolean => {
    if (!instructions.trim()) {
      setError('Agent instructions are required');
      return false;
    }
    setError(null);
    return true;
  };

  const handleBack = () => {
    navigate('/agents/create');
  };

  const handleNext = () => {
    if (!validateForm()) return;
    setState({
      ...state,
      instructions: { instructions: instructions.trim() },
    });
    navigate('/agents/create/intelligence');
  };

  const handleClose = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/marketplace');
    }
  };

  const handleTemplateSelect = (templateId: string) => {
    let templateInstructions = DEFAULT_INSTRUCTIONS;
    if (templateId === 'news') {
      templateInstructions = `Your responsibilities include:
- Summarize daily news from specified sources
- Highlight key developments in specified topics
- Provide brief, factual overviews
You may use news APIs and web scraping tools to gather information.
Rules
Use Markdown formatting for clarity.
Always verify news from multiple sources before summarizing.
Never speculate or add personal opinions.
Respond in a professional, journalistic tone.`;
    } else if (templateId === 'data') {
      templateInstructions = `Your responsibilities include:
- Analyze datasets and provide insights
- Create visualizations and reports
- Answer questions about data trends
You may use data analysis tools, SQL, and visualization libraries.
Rules
Use Markdown formatting with tables and code blocks.
Always validate data quality before analysis.
Never make assumptions about missing data.
Respond in a technical, precise tone.`;
    } else if (templateId === 'support') {
      templateInstructions = `Your responsibilities include:
- Answer customer questions promptly
- Troubleshoot common issues
- Escalate complex problems appropriately
You may use the knowledge base and ticketing system.
Rules
Use clear, simple language.
Always verify the customer's issue before providing solutions.
Never share confidential information.
Respond in a friendly, helpful tone.`;
    } else if (templateId === 'researcher') {
      templateInstructions = `Your responsibilities include:
- Research topics thoroughly
- Compile findings into comprehensive reports
- Cite sources accurately
You may use academic databases, search engines, and reference tools.
Rules
Use Markdown formatting with citations.
Always cross-reference information from multiple sources.
Never present opinions as facts.
Respond in an academic, objective tone.`;
    }
    setInstructions(templateInstructions);
  };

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
              width: '10%', 
              height: '100%', 
              background: 'linear-gradient(90deg, var(--color-teal-start) 0%, var(--color-teal-end) 100%)',
              borderRadius: 2
            }} />
          </div>
          <span style={{ fontSize: 'var(--font-overline)', color: 'var(--color-primary)', marginBottom: 'var(--space-6)' }}>10% completed</span>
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
                  background: idx === 1 ? 'rgba(70, 175, 184, 0.08)' : 'transparent'
                }}
              >
                <div style={{ 
                  width: 20, 
                  height: 20, 
                  borderRadius: '50%', 
                  border: idx === 0 ? '2px solid var(--color-info)' : idx === 1 ? '2px solid var(--color-warning)' : '1px solid var(--color-border)',
                  background: idx === 0 ? 'var(--color-info)' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {idx === 0 && <img src={`${BASE}/icons/check.svg`} alt="done" style={{ width: 12, height: 12, filter: 'brightness(0) invert(1)' }} />}
                  {idx === 1 && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-warning)' }} />}
                </div>
                <span style={{ 
                  fontSize: 'var(--font-caption)', 
                  fontWeight: idx === 1 ? 500 : 400,
                  color: idx === 1 ? 'var(--color-accent)' : 'var(--color-primary)'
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
                Define Agent Instructions
              </h1>
              <p style={{ fontSize: 'var(--font-caption)', color: 'var(--color-primary)', lineHeight: 1.5 }}>
                Tell your agent how to behave and what to prioritize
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
                  Quick Templates
                </label>
                <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                  {QUICK_TEMPLATES.map((template) => (
                    <button
                      key={template.id}
                      type="button"
                      onClick={() => handleTemplateSelect(template.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-2)',
                        padding: 'var(--space-2) var(--space-4)',
                        borderRadius: 'var(--radius-full)',
                        border: '1px solid var(--color-border)',
                        background: 'var(--color-secondary)',
                        cursor: 'pointer',
                        fontSize: 'var(--font-caption)',
                        color: 'var(--color-accent)',
                        fontWeight: 400,
                        transition: 'border-color 0.15s ease'
                      }}
                    >
                      <img src={template.icon} alt={template.label} style={{ width: 18, height: 18 }} />
                      {template.label}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ position: 'relative' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-2)' }}>
                  <label style={{ 
                    display: 'flex', 
                    alignItems: 'center',
                    gap: 'var(--space-1)',
                    fontSize: 'var(--font-caption)', 
                    fontWeight: 500, 
                    color: 'var(--color-accent)'
                  }}>
                    Agent Instructions<span style={{ color: '#DC2626' }}>*</span>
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
                          zIndex: 10
                        }}>
                          Direct the behavior of the agent, including its tasks and how it completes them.
                        </div>
                      )}
                    </button>
                  </label>
                  <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                    <button
                      type="button"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-1)',
                        padding: 'var(--space-2) var(--space-3)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--color-secondary)',
                        fontSize: 'var(--font-overline)',
                        color: 'var(--color-accent)',
                        cursor: 'pointer'
                      }}
                    >
                      <img src={`${BASE}/icons/stars-01.svg`} alt="generate" style={{ width: 14, height: 14 }} />
                      Generate with AI
                    </button>
                    <button
                      type="button"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-1)',
                        padding: 'var(--space-2) var(--space-3)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--color-secondary)',
                        fontSize: 'var(--font-overline)',
                        color: 'var(--color-accent)',
                        cursor: 'pointer'
                      }}
                    >
                      <img src={`${BASE}/icons/stars-01.svg`} alt="improve" style={{ width: 14, height: 14 }} />
                      Improve
                    </button>
                  </div>
                </div>
                <textarea
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Enter agent instructions..."
                  className="instructions-textarea"
                  rows={16}
                  style={{
                    width: '100%',
                    padding: 'var(--space-4)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 'var(--font-caption)',
                    color: 'var(--color-accent)',
                    background: 'var(--color-secondary)',
                    outline: 'none',
                    resize: 'vertical',
                    fontFamily: 'inherit',
                    lineHeight: 1.6
                  }}
                />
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
                  <img src={`${BASE}/icons/arrow-3-2.svg`} alt="expand" style={{ width: 16, height: 16 }} />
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
                      <img src={`${BASE}/icons/arrow-3-2.svg`} alt="send" style={{ width: 14, height: 14, transform: 'rotate(-90deg)' }} />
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