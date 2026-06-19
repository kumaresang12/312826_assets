import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { get_agent, preview_agent_chat, BASE } from '../api-client';
import type { AgentResponse } from '../types';
import './AgentCreatePreviewPage.css';

export default function AgentCreatePreviewPage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [agent, setAgent] = useState<AgentResponse | null>(null);
  const [messages, setMessages] = useState<Array<{ role: string; content: string }>>(state.previewMessages || []);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    const fetchAgent = async () => {
      if (state.agentId) {
        try {
          const data = await get_agent(state.agentId);
          setAgent(data);
        } catch (e) {
          console.error('Failed to fetch agent:', e);
        }
      }
    };
    fetchAgent();
  }, [state.agentId]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || !state.agentId || isSending) return;
    const userMessage = { role: 'user', content: inputValue };
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsSending(true);
    try {
      const response = await preview_agent_chat(state.agentId, { message: inputValue });
      const assistantMessage = { role: 'assistant', content: response.response };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (e) {
      const errorMessage = { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsSending(false);
    }
  };

  const handleClearChat = () => {
    setMessages([]);
  };

  const handleNext = () => {
    setState(prev => ({ ...prev, previewMessages: messages }));
    navigate('/agents/create/publish');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const agentName = agent?.name || state.identity?.name || 'Research Assistant';

  return (
    <Layout>
      <div className="preview-page">
        <div className="preview-page-bg">
          <div className="preview-bg-ellipse preview-bg-ellipse-1" />
          <div className="preview-bg-ellipse preview-bg-ellipse-2" />
          <div className="preview-bg-ellipse preview-bg-ellipse-3" />
        </div>
        <div className="preview-page-content">
          <div className="wizard-sidebar-panel">
            <div className="wizard-sidebar-header">
              <h2 className="wizard-sidebar-title">Create Agent</h2>
              <div className="wizard-progress-bar">
                <div className="wizard-progress-fill" style={{ width: '80%' }} />
              </div>
              <span className="wizard-progress-text">80% completed</span>
            </div>
            <div className="wizard-steps-list">
              <div className="wizard-step-item completed">
                <div className="wizard-step-check">
                  <img src={`${BASE}/icons/check.svg`} alt="Completed" style={{ width: 10, height: 10 }} />
                </div>
                <span className="wizard-step-label">Identity</span>
              </div>
              <div className="wizard-step-item completed">
                <div className="wizard-step-check">
                  <img src={`${BASE}/icons/check.svg`} alt="Completed" style={{ width: 10, height: 10 }} />
                </div>
                <span className="wizard-step-label">Instructions</span>
              </div>
              <div className="wizard-step-item completed">
                <div className="wizard-step-check">
                  <img src={`${BASE}/icons/check.svg`} alt="Completed" style={{ width: 10, height: 10 }} />
                </div>
                <span className="wizard-step-label">Intelligence</span>
              </div>
              <div className="wizard-step-item completed">
                <div className="wizard-step-check">
                  <img src={`${BASE}/icons/check.svg`} alt="Completed" style={{ width: 10, height: 10 }} />
                </div>
                <span className="wizard-step-label">Knowledge</span>
              </div>
              <div className="wizard-step-item current">
                <div className="wizard-step-circle" />
                <span className="wizard-step-label">Test & Preview</span>
              </div>
              <div className="wizard-step-item">
                <div className="wizard-step-empty" />
                <span className="wizard-step-label inactive">Publish</span>
              </div>
            </div>
          </div>
          <div className="preview-main-area">
            <div className="preview-header">
              <h1 className="preview-title">Preview Your Agent</h1>
              <p className="preview-description">Chat with your agent live using the instructions you defined. Refine before publishing.</p>
            </div>
            <div className="chat-panel">
              <div className="chat-panel-header">
                <span className="chat-panel-title">{agentName} - Live Test</span>
                <button className="clear-chat-btn" onClick={handleClearChat}>
                  <img src={`${BASE}/icons/container-12.svg`} alt="Clear" style={{ width: 14, height: 14 }} />
                  <span>Clear Chat</span>
                </button>
              </div>
              <div className="chat-messages-area">
                {messages.length === 0 ? (
                  <div className="chat-empty-state">
                    <div className="chat-empty-orb">
                      <img src={`${BASE}/icons/container-13.svg`} alt="Agent" style={{ width: 98, height: 98, opacity: 0.67 }} />
                    </div>
                    <h3 className="chat-empty-title">Preview Agent</h3>
                    <p className="chat-empty-text">Hello! I'm your {agentName}. I can help you analyze data, summarize reports, and find insights. Try asking me a question!</p>
                  </div>
                ) : (
                  <div className="chat-messages-list">
                    {messages.map((msg, idx) => (
                      <div key={idx} className={`chat-message ${msg.role}`}>
                        <div className="chat-message-content">{msg.content}</div>
                      </div>
                    ))}
                    {isSending && (
                      <div className="chat-message assistant">
                        <div className="chat-message-content typing">Thinking...</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="chat-input-wrapper">
                <div className="chat-input-box">
                  <input
                    type="text"
                    className="chat-input"
                    placeholder="Type here"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={isSending}
                  />
                  <div className="chat-input-actions">
                    <div className="chat-input-left">
                      <div className="chat-dropdown">
                        <span>Agent</span>
                        <img src={`${BASE}/icons/chevron-down.svg`} alt="Expand" style={{ width: 18, height: 18 }} />
                      </div>
                      <div className="chat-dropdown">
                        <span>Auto</span>
                        <img src={`${BASE}/icons/chevron-down.svg`} alt="Expand" style={{ width: 18, height: 18 }} />
                      </div>
                    </div>
                    <div className="chat-input-right">
                      <button className="chat-action-btn">
                        <img src={`${BASE}/icons/plus.svg`} alt="Add" style={{ width: 18, height: 18 }} />
                      </button>
                      <button className="chat-action-btn">
                        <img src={`${BASE}/icons/microphone-01.svg`} alt="Mic" style={{ width: 18, height: 18 }} />
                      </button>
                      <button className="chat-action-btn send" onClick={handleSendMessage} disabled={isSending || !inputValue.trim()}>
                        <img src={`${BASE}/icons/arrow-3-2.svg`} alt="Send" style={{ width: 12, height: 12 }} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="wizard-nav">
              <button className="wizard-btn-secondary" onClick={() => navigate('/agents/create/knowledge')}>Previous</button>
              <button className="wizard-btn-primary" onClick={handleNext}>Next</button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}