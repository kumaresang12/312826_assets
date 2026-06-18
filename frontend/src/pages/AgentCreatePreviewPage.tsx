import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, create_agent, preview_agent } from '../api-client';
import { useWizard } from '../contexts/AgentCreationWizardContext';
import type { AgentResponse, AgentCreateRequest } from '../types';

const WIZARD_STEPS = [
  { label: 'Identity', completed: true },
  { label: 'Instructions', completed: true },
  { label: 'Intelligence', completed: true },
  { label: 'Knowledge', completed: true },
  { label: 'Test & Preview', active: true },
  { label: 'Publish', completed: false },
];

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export default function AgentCreatePreviewPage() {
  const navigate = useNavigate();
  const { state, setState } = useWizard();
  const [draftAgent, setDraftAgent] = useState<AgentResponse | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageInput, setMessageInput] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isResponding, setIsResponding] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const createDraftAgent = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const categoryValue = state.identity?.category || 'Custom';
        const agentData: AgentCreateRequest = {
          name: state.identity?.name || 'Preview Agent',
          category: categoryValue as AgentCreateRequest['category'],
          description: state.identity?.description || null,
          avatar_url: state.identity?.avatar_url || null,
          instructions: state.instructions?.instructions || null,
          model_id: state.intelligence?.model_id || null,
          temperature: state.intelligence?.temperature || null,
          max_tokens: state.intelligence?.max_tokens || null,
          knowledge_file_ids: state.knowledge?.file_ids || null,
          connector_ids: state.knowledge?.connector_ids || null,
        };
        const agent = await create_agent(agentData);
        setDraftAgent(agent);
        setMessages([{
          role: 'assistant',
          content: `Hello! I'm your ${agent.name}. I can help you analyze data, summarize reports, and find insights. Try asking me a question!`
        }]);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    createDraftAgent();
  }, [state]);

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !draftAgent || isResponding) return;
    const userMessage = messageInput.trim();
    setMessageInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsResponding(true);
    try {
      const response = await preview_agent(draftAgent.id, { message: userMessage });
      setMessages(prev => [...prev, { role: 'assistant', content: response.response }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${(e as Error).message}` }]);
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
    if (draftAgent) {
      setMessages([{
        role: 'assistant',
        content: `Hello! I'm your ${draftAgent.name}. I can help you analyze data, summarize reports, and find insights. Try asking me a question!`
      }]);
    }
  };

  const handleBack = () => {
    navigate('/agents/create/knowledge');
  };

  const handleNext = () => {
    setState({
      ...state,
      preview: {
        agent_id: draftAgent?.id || null,
        tested: messages.length > 1,
      },
    });
    navigate('/agents/create/publish');
  };

  const handleClose = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/marketplace');
    }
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
              width: '80%', 
              height: '100%', 
              background: 'linear-gradient(90deg, var(--color-teal-start) 0%, var(--color-teal-end) 100%)',
              borderRadius: 2
            }} />
          </div>
          <span style={{ fontSize: 'var(--font-overline)', color: 'var(--color-primary)', marginBottom: 'var(--space-6)' }}>80% completed</span>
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
                  background: idx === 4 ? 'rgba(70, 175, 184, 0.08)' : 'transparent'
                }}
              >
                <div style={{ 
                  width: 20, 
                  height: 20, 
                  borderRadius: '50%', 
                  border: idx < 4 ? '2px solid var(--color-info)' : idx === 4 ? '2px solid var(--color-warning)' : '1px solid var(--color-border)',
                  background: idx < 4 ? 'var(--color-info)' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {idx < 4 && <img src={`${BASE}/icons/check.svg`} alt="done" style={{ width: 12, height: 12, filter: 'brightness(0) invert(1)' }} />}
                  {idx === 4 && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-warning)' }} />}
                </div>
                <span style={{ 
                  fontSize: 'var(--font-caption)', 
                  fontWeight: idx === 4 ? 500 : 400,
                  color: idx === 4 ? 'var(--color-accent)' : 'var(--color-primary)'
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
                Preview Your Agent
              </h1>
              <p style={{ fontSize: 'var(--font-caption)', color: 'var(--color-primary)', lineHeight: 1.5 }}>
                Chat with your agent live using the instructions you defined. Refine before publishing.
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
            <div className="chat-preview" style={{
              background: 'var(--color-secondary)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              height: 480
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 'var(--space-4)',
                borderBottom: '1px solid var(--color-border)'
              }}>
                <span style={{ fontSize: 'var(--font-caption)', fontWeight: 500, color: 'var(--color-accent)' }}>
                  {draftAgent?.name || 'Research Assistant'} - Live Test
                </span>
                <button 
                  onClick={handleClearChat}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 'var(--font-caption)',
                    color: 'var(--color-primary)'
                  }}
                >
                  <img src={`${BASE}/icons/clock-fast-forward.svg`} alt="clear" style={{ width: 16, height: 16 }} />
                  Clear Chat
                </button>
              </div>
              <div className="message-list" style={{
                flex: 1,
                overflowY: 'auto',
                padding: 'var(--space-4)',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-4)'
              }}>
                {isLoading ? (
                  <div style={{ 
                    flex: 1, 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    color: 'var(--color-primary)',
                    fontSize: 'var(--font-caption)'
                  }}>
                    Creating preview agent...
                  </div>
                ) : (
                  <>
                    {messages.length === 0 && (
                      <div style={{ 
                        flex: 1, 
                        display: 'flex', 
                        flexDirection: 'column',
                        alignItems: 'center', 
                        justifyContent: 'center',
                        gap: 'var(--space-3)'
                      }}>
                        <div style={{
                          width: 64,
                          height: 64,
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg, rgba(70, 175, 184, 0.2) 0%, rgba(217, 164, 57, 0.2) 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          <img src={`${BASE}/icons/stars-01-1.svg`} alt="agent" style={{ width: 32, height: 32 }} />
                        </div>
                        <span style={{ fontSize: 'var(--font-heading-sm)', fontWeight: 500, color: 'var(--color-accent)' }}>Preview Agent</span>
                        <span style={{ fontSize: 'var(--font-caption)', color: 'var(--color-primary)', textAlign: 'center', maxWidth: 300 }}>
                          Start a conversation to test your agent's responses.
                        </span>
                      </div>
                    )}
                    {messages.map((msg, idx) => (
                      <div key={idx} style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start'
                      }}>
                        {msg.role === 'assistant' && messages.length > 0 && idx === 0 && (
                          <div style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            width: '100%',
                            marginBottom: 'var(--space-4)'
                          }}>
                            <div style={{
                              width: 56,
                              height: 56,
                              borderRadius: '50%',
                              background: 'linear-gradient(135deg, rgba(70, 175, 184, 0.15) 0%, rgba(217, 164, 57, 0.15) 100%)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginBottom: 'var(--space-2)'
                            }}>
                              <img src={`${BASE}/icons/stars-01-1.svg`} alt="agent" style={{ width: 28, height: 28 }} />
                            </div>
                            <span style={{ fontSize: 'var(--font-heading-sm)', fontWeight: 500, color: 'var(--color-accent)', marginBottom: 'var(--space-2)' }}>Preview Agent</span>
                          </div>
                        )}
                        <div style={{
                          maxWidth: '80%',
                          padding: 'var(--space-3) var(--space-4)',
                          borderRadius: 'var(--radius-md)',
                          background: msg.role === 'user' ? 'var(--color-warning)' : 'var(--color-light)',
                          color: msg.role === 'user' ? 'var(--color-secondary)' : 'var(--color-accent)',
                          fontSize: 'var(--font-caption)',
                          lineHeight: 1.5
                        }}>
                          {msg.content}
                        </div>
                        {msg.role === 'assistant' && idx > 0 && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginTop: 'var(--space-2)' }}>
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
                        )}
                      </div>
                    ))}
                    {isResponding && (
                      <div style={{
                        display: 'flex',
                        alignItems: 'flex-start'
                      }}>
                        <div style={{
                          padding: 'var(--space-3) var(--space-4)',
                          borderRadius: 'var(--radius-md)',
                          background: 'var(--color-light)',
                          fontSize: 'var(--font-caption)',
                          color: 'var(--color-primary)'
                        }}>
                          Typing...
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
              <div className="message-input" style={{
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
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={isLoading || isResponding}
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
                      <button 
                        onClick={handleSendMessage}
                        disabled={isLoading || isResponding || !messageInput.trim()}
                        style={{ 
                          width: 28, 
                          height: 28, 
                          borderRadius: '50%',
                          border: 'none',
                          background: 'var(--color-light)',
                          cursor: isLoading || isResponding || !messageInput.trim() ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          opacity: isLoading || isResponding || !messageInput.trim() ? 0.5 : 1
                        }}
                      >
                        <img src={`${BASE}/icons/arrow-3-2.svg`} alt="send" style={{ width: 14, height: 14, transform: 'rotate(-90deg)' }} />
                      </button>
                    </div>
                  </div>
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
                disabled={isLoading}
                style={{
                  padding: 'var(--space-3) var(--space-8)',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  background: 'linear-gradient(135deg, var(--color-teal-start) 0%, var(--color-info) 100%)',
                  fontSize: 'var(--font-caption)',
                  fontWeight: 500,
                  color: 'var(--color-secondary)',
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  opacity: isLoading ? 0.7 : 1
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
                  <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, marginLeft: 'auto' }}>
                    <img src={`${BASE}/icons/container-73.svg`} alt="more" style={{ width: 14, height: 14, opacity: 0.5 }} />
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