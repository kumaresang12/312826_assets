import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, create_agent, preview_agent } from '../api-client';
import type { AgentCreateRequest } from '../types';

const WIZARD_STEPS = [
  { label: 'Identity', path: '/agents/create' },
  { label: 'Instructions', path: '/agents/create/instructions' },
  { label: 'Intelligence', path: '/agents/create/intelligence' },
  { label: 'Knowledge', path: '/agents/create/knowledge' },
  { label: 'Test & Preview', path: '/agents/create/preview' },
  { label: 'Publish', path: '/agents/create/publish' }
];

interface Message {
  role: string;
  content: string;
}

export default function AgentCreatePreviewPage() {
  const navigate = useNavigate();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [draftAgentId, setDraftAgentId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState<string>('');
  const [isCreating, setIsCreating] = useState<boolean>(true);
  const [isResponding, setIsResponding] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [agentName, setAgentName] = useState<string>('Preview Agent');

  useEffect(() => {
    createDraftAgent();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const createDraftAgent = async () => {
    setIsCreating(true);
    setError(null);
    try {
      const saved = sessionStorage.getItem('agentCreationWizard');
      const wizardData = saved ? JSON.parse(saved) : {};
      const agentData: AgentCreateRequest = {
        name: wizardData.identity?.name || 'Draft Agent',
        category: wizardData.identity?.category || 'Research',
        description: wizardData.identity?.description,
        instructions: wizardData.instructions?.instructions,
        model_id: wizardData.intelligence?.model_id,
        temperature: wizardData.intelligence?.temperature,
        max_tokens: wizardData.intelligence?.max_tokens,
        knowledge_file_ids: wizardData.knowledge?.files?.map((f: { id: string }) => f.id),
        connector_ids: wizardData.knowledge?.connector_ids
      };
      setAgentName(agentData.name);
      const response = await create_agent(agentData);
      setDraftAgentId(response.id);
      setMessages([{
        role: 'assistant',
        content: `Hello! I'm your ${agentData.name}. I can help you analyze data, summarize reports, and find insights. Try asking me a question!`
      }]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsCreating(false);
    }
  };

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !draftAgentId || isResponding) return;
    const userMessage = messageInput.trim();
    setMessageInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsResponding(true);
    setError(null);
    try {
      const response = await preview_agent(draftAgentId, { message: userMessage });
      setMessages(prev => [...prev, { role: 'assistant', content: response.response }]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsResponding(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleClearChat = () => {
    setMessages([{
      role: 'assistant',
      content: `Hello! I'm your ${agentName}. I can help you analyze data, summarize reports, and find insights. Try asking me a question!`
    }]);
  };

  const handleBack = () => {
    navigate('/agents/create/knowledge');
  };

  const handleNext = () => {
    const saved = sessionStorage.getItem('agentCreationWizard');
    const existing = saved ? JSON.parse(saved) : {};
    const wizardState = {
      ...existing,
      preview: {
        draft_agent_id: draftAgentId,
        tested: messages.length > 1
      }
    };
    sessionStorage.setItem('agentCreationWizard', JSON.stringify(wizardState));
    navigate('/agents/create/publish');
  };

  const currentStep = 5;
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
          <div className="wizard-header" style={{ marginBottom: 'var(--space-6)' }}>
            <h1 style={{
              fontSize: '24px',
              fontWeight: 'var(--font-weight-semibold)',
              color: 'var(--color-accent)',
              marginBottom: 'var(--space-2)'
            }}>Preview Your Agent</h1>
            <p style={{
              fontSize: 'var(--font-size-md)',
              color: 'var(--color-primary)',
              lineHeight: '1.5'
            }}>Chat with your agent live using the instructions you defined. Refine before publishing.</p>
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
          <div className="preview-chat" style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            background: 'var(--color-secondary)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: 'var(--space-4) var(--space-5)',
              borderBottom: '1px solid var(--color-border)'
            }}>
              <span style={{
                fontSize: 'var(--font-size-md)',
                fontWeight: 'var(--font-weight-medium)',
                color: 'var(--color-accent)'
              }}>{agentName} - Live Test</span>
              <button onClick={handleClearChat} style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
                padding: 'var(--space-1) var(--space-2)',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                fontSize: 'var(--font-size-sm)',
                color: 'var(--color-primary)'
              }}>
                <img src={`${BASE}/icons/clock-fast-forward.svg`} alt="Clear" style={{ width: '14px', height: '14px', opacity: 0.6 }} />
                Clear Chat
              </button>
            </div>
            <div className="chat-messages" style={{
              flex: 1,
              overflowY: 'auto',
              padding: 'var(--space-6)',
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-4)',
              minHeight: '300px'
            }}>
              {isCreating ? (
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flex: 1,
                  gap: 'var(--space-3)'
                }}>
                  <div style={{
                    width: '32px',
                    height: '32px',
                    border: '3px solid var(--color-border)',
                    borderTopColor: 'var(--color-warning)',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }} />
                  <span style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-primary)' }}>Creating preview agent...</span>
                </div>
              ) : (
                <>
                  {messages.length === 0 ? (
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flex: 1,
                      textAlign: 'center'
                    }}>
                      <div style={{
                        width: '80px',
                        height: '80px',
                        borderRadius: '50%',
                        background: 'var(--gradient-teal-gold)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 'var(--space-4)'
                      }}>
                        <img src={`${BASE}/icons/stars-01.svg`} alt="Agent" style={{ width: '40px', height: '40px' }} />
                      </div>
                      <h3 style={{
                        fontSize: 'var(--font-size-lg)',
                        fontWeight: 'var(--font-weight-semibold)',
                        color: 'var(--color-accent)',
                        marginBottom: 'var(--space-2)'
                      }}>{agentName}</h3>
                      <p style={{
                        fontSize: 'var(--font-size-md)',
                        color: 'var(--color-primary)',
                        lineHeight: '1.5'
                      }}>Start a conversation to test your agent</p>
                    </div>
                  ) : (
                    <>
                      <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        paddingBottom: 'var(--space-4)'
                      }}>
                        <div style={{
                          width: '64px',
                          height: '64px',
                          borderRadius: '50%',
                          background: 'var(--gradient-teal-gold)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginBottom: 'var(--space-3)'
                        }}>
                          <img src={`${BASE}/icons/stars-01.svg`} alt="Agent" style={{ width: '32px', height: '32px' }} />
                        </div>
                        <h3 style={{
                          fontSize: 'var(--font-size-lg)',
                          fontWeight: 'var(--font-weight-semibold)',
                          color: 'var(--color-accent)'
                        }}>{agentName}</h3>
                      </div>
                      {messages.map((msg, idx) => (
                        <div key={idx} style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start',
                          gap: 'var(--space-2)'
                        }}>
                          <div style={{
                            maxWidth: '80%',
                            padding: 'var(--space-4)',
                            background: msg.role === 'user' ? 'var(--color-warning)' : 'var(--color-input-bg)',
                            borderRadius: 'var(--radius-sm)',
                            color: msg.role === 'user' ? 'white' : 'var(--color-accent)'
                          }}>
                            <p style={{
                              fontSize: 'var(--font-size-md)',
                              lineHeight: '1.5',
                              margin: 0
                            }}>{msg.content}</p>
                          </div>
                          {msg.role === 'assistant' && (
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 'var(--space-3)',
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
                          )}
                        </div>
                      ))}
                      {isResponding && (
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 'var(--space-2)',
                          padding: 'var(--space-3) var(--space-4)',
                          background: 'var(--color-input-bg)',
                          borderRadius: 'var(--radius-sm)',
                          alignSelf: 'flex-start'
                        }}>
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <div style={{
                              width: '8px', height: '8px', borderRadius: '50%',
                              background: 'var(--color-warning)', animation: 'pulse 1.4s infinite', animationDelay: '0s'
                            }} />
                            <div style={{
                              width: '8px', height: '8px', borderRadius: '50%',
                              background: 'var(--color-warning)', animation: 'pulse 1.4s infinite', animationDelay: '0.2s'
                            }} />
                            <div style={{
                              width: '8px', height: '8px', borderRadius: '50%',
                              background: 'var(--color-warning)', animation: 'pulse 1.4s infinite', animationDelay: '0.4s'
                            }} />
                          </div>
                        </div>
                      )}
                      <div ref={messagesEndRef} />
                    </>
                  )}
                </>
              )}
            </div>
            <div className="chat-input" style={{
              padding: 'var(--space-4)',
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
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type here"
                  disabled={isCreating || isResponding}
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
                    <button
                      onClick={handleSendMessage}
                      disabled={isCreating || isResponding || !messageInput.trim()}
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        border: 'none',
                        background: isCreating || isResponding || !messageInput.trim() ? 'var(--color-border)' : 'var(--color-accent)',
                        cursor: isCreating || isResponding || !messageInput.trim() ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <img src={`${BASE}/icons/arrow-3-2.svg`} alt="Send" style={{ width: '14px', height: '14px', filter: 'brightness(10)' }} />
                    </button>
                  </div>
                </div>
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
              disabled={isCreating}
              style={{
                padding: 'var(--space-3) var(--space-8)',
                fontSize: 'var(--font-size-md)',
                fontWeight: 'var(--font-weight-medium)',
                color: 'white',
                background: isCreating ? 'var(--color-border)' : 'var(--color-warning)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                cursor: isCreating ? 'not-allowed' : 'pointer',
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
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes pulse {
          0%, 80%, 100% { opacity: 0.4; transform: scale(0.8); }
          40% { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </Layout>
  );
}