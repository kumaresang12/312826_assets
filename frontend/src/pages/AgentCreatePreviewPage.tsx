import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard, WizardState } from '../contexts/AgentCreationWizardContext';
import { get_agent, preview_agent, BASE } from '../api-client';
import type { AgentResponse } from '../types';

export default function AgentCreatePreviewPage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [agent, setAgent] = useState<AgentResponse | null>(null);
  const [previewMessages, setPreviewMessages] = useState<Array<{ role: string; content: string }>>(state.preview || []);
  const [inputMessage, setInputMessage] = useState('');
  const [isResponding, setIsResponding] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadAgent = async () => {
      if (!state.agentId) {
        setIsLoading(false);
        return;
      }
      try {
        const agentData = await get_agent(state.agentId);
        setAgent(agentData);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    loadAgent();
  }, [state.agentId]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || !state.agentId || isResponding) return;
    const userMsg = { role: 'user', content: inputMessage.trim() };
    setPreviewMessages((prev: Array<{ role: string; content: string }>) => [...prev, userMsg]);
    setInputMessage('');
    setIsResponding(true);
    try {
      const response = await preview_agent(state.agentId, { message: userMsg.content });
      const assistantMsg = { role: 'assistant', content: response.response };
      setPreviewMessages((prev: Array<{ role: string; content: string }>) => [...prev, assistantMsg]);
    } catch (e) {
      setPreviewMessages((prev: Array<{ role: string; content: string }>) => [...prev, { role: 'assistant', content: 'Error: ' + (e as Error).message }]);
    } finally {
      setIsResponding(false);
    }
  };

  const handleClearChat = () => {
    setPreviewMessages([]);
  };

  const handlePrevious = () => {
    setState((prev: WizardState) => ({ ...prev, preview: previewMessages }));
    navigate('/agents/create/knowledge');
  };

  const handleNext = () => {
    setState((prev: WizardState) => ({ ...prev, preview: previewMessages }));
    navigate('/agents/create/publish');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <Layout hideNav>
      <div className="wizard-container">
        <div className="wizard-bg-effects">
          <div className="wizard-bg-ellipse wizard-bg-ellipse-1" />
          <div className="wizard-bg-ellipse wizard-bg-ellipse-2" />
          <div className="wizard-bg-ellipse wizard-bg-ellipse-3" />
        </div>
        <div className="wizard-content">
          <div className="wizard-sidebar">
            <div className="wizard-sidebar-card">
              <h3 className="wizard-sidebar-title">Create Agent</h3>
              <div className="wizard-progress-bar">
                <div className="wizard-progress-fill" style={{ width: '80%' }} />
              </div>
              <span className="wizard-progress-text">80% completed</span>
              <div className="wizard-steps">
                <div className="wizard-step completed">
                  <div className="wizard-step-indicator completed">
                    <img src={`${BASE}/icons/check.svg`} alt="Done" style={{ width: 10, height: 10 }} />
                  </div>
                  <span className="wizard-step-label">Identity</span>
                </div>
                <div className="wizard-step completed">
                  <div className="wizard-step-indicator completed">
                    <img src={`${BASE}/icons/check.svg`} alt="Done" style={{ width: 10, height: 10 }} />
                  </div>
                  <span className="wizard-step-label">Instructions</span>
                </div>
                <div className="wizard-step completed">
                  <div className="wizard-step-indicator completed">
                    <img src={`${BASE}/icons/check.svg`} alt="Done" style={{ width: 10, height: 10 }} />
                  </div>
                  <span className="wizard-step-label">Intelligence</span>
                </div>
                <div className="wizard-step completed">
                  <div className="wizard-step-indicator completed">
                    <img src={`${BASE}/icons/check.svg`} alt="Done" style={{ width: 10, height: 10 }} />
                  </div>
                  <span className="wizard-step-label">Knowledge</span>
                </div>
                <div className="wizard-step active">
                  <div className="wizard-step-indicator active" />
                  <span className="wizard-step-label active">Test & Preview</span>
                </div>
                <div className="wizard-step">
                  <div className="wizard-step-indicator" />
                  <span className="wizard-step-label inactive">Publish</span>
                </div>
              </div>
            </div>
          </div>
          <div className="wizard-main">
            <div className="wizard-header">
              <h1 className="wizard-title">Preview Your Agent</h1>
              <p className="wizard-description">Chat with your agent live using the instructions you defined. Refine before publishing.</p>
            </div>
            {isLoading ? (
              <div className="wizard-loading">Loading agent...</div>
            ) : error ? (
              <div className="wizard-error">{error}</div>
            ) : (
              <div className="preview-chat-panel">
                <div className="preview-chat-header">
                  <span className="preview-chat-title">{agent?.name || 'Research Assistant'} - Live Test</span>
                  <button className="preview-clear-btn" onClick={handleClearChat}>
                    <img src={`${BASE}/icons/container-12.svg`} alt="Clear" style={{ width: 14, height: 14 }} />
                    <span>Clear Chat</span>
                  </button>
                </div>
                <div className="chat-messages">
                  {previewMessages.length === 0 ? (
                    <div className="chat-empty-state">
                      <div className="chat-empty-icon">
                        <img src={`${BASE}/icons/container-13.svg`} alt="Preview" style={{ width: 98, height: 98 }} />
                      </div>
                      <h2 className="chat-empty-title">Preview Agent</h2>
                      <p className="chat-empty-text">
                        Hello! I'm your {agent?.name || 'Research Assistant'}. I can help you analyze data, summarize reports, and find insights. Try asking me a question!
                      </p>
                    </div>
                  ) : (
                    previewMessages.map((msg, idx) => (
                      <div key={idx} className={`chat-message ${msg.role}`}>
                        <div className="chat-message-content">{msg.content}</div>
                      </div>
                    ))
                  )}
                  {isResponding && (
                    <div className="chat-message assistant">
                      <div className="chat-message-content typing">Thinking...</div>
                    </div>
                  )}
                </div>
                <div className="chat-input-bar">
                  <textarea
                    className="chat-textarea"
                    placeholder="Type here"
                    value={inputMessage}
                    onChange={e => setInputMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    rows={1}
                  />
                  <div className="chat-input-actions">
                    <div className="chat-input-tags">
                      <div className="chat-input-tag">
                        <span>Agent</span>
                        <img src={`${BASE}/icons/chevron-down.svg`} alt="Expand" style={{ width: 18, height: 18 }} />
                      </div>
                      <div className="chat-input-tag">
                        <span>Auto</span>
                        <img src={`${BASE}/icons/chevron-down.svg`} alt="Expand" style={{ width: 18, height: 18 }} />
                      </div>
                    </div>
                    <div className="chat-input-buttons">
                      <button className="chat-action-btn">
                        <img src={`${BASE}/icons/plus.svg`} alt="Add" style={{ width: 18, height: 18 }} />
                      </button>
                      <button className="chat-action-btn">
                        <img src={`${BASE}/icons/microphone-01.svg`} alt="Mic" style={{ width: 18, height: 18 }} />
                      </button>
                      <button className="chat-action-btn send" onClick={handleSendMessage} disabled={!inputMessage.trim() || isResponding}>
                        <img src={`${BASE}/icons/arrow-3-2.svg`} alt="Send" style={{ width: 12, height: 12 }} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="wizard-footer">
          <button className="wizard-btn-secondary" onClick={handlePrevious}>Previous</button>
          <button className="wizard-btn-primary" onClick={handleNext}>Next</button>
        </div>
      </div>
      <style>{`
        .wizard-container {
          position: relative;
          min-height: calc(100vh - var(--topbar-height));
          padding: var(--space-6);
          overflow: hidden;
        }
        .wizard-bg-effects {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          pointer-events: none;
          overflow: hidden;
        }
        .wizard-bg-ellipse {
          position: absolute;
          border-radius: 50%;
          filter: blur(300px);
        }
        .wizard-bg-ellipse-1 {
          width: 496px;
          height: 496px;
          right: -100px;
          bottom: -200px;
          background: rgba(239, 227, 203, 0.15);
        }
        .wizard-bg-ellipse-2 {
          width: 496px;
          height: 496px;
          left: -200px;
          top: -100px;
          background: rgba(123, 185, 190, 0.20);
        }
        .wizard-bg-ellipse-3 {
          width: 496px;
          height: 496px;
          left: 300px;
          top: -350px;
          background: rgba(239, 236, 229, 0.54);
        }
        .wizard-content {
          position: relative;
          z-index: 1;
          display: flex;
          gap: var(--space-6);
          max-width: 1100px;
          margin: 0 auto;
        }
        .wizard-sidebar {
          width: 197px;
          flex-shrink: 0;
        }
        .wizard-sidebar-card {
          background: var(--color-secondary);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-4);
        }
        .wizard-sidebar-title {
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          margin-bottom: var(--space-3);
          letter-spacing: -0.14px;
        }
        .wizard-progress-bar {
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          margin-bottom: var(--space-2);
          overflow: hidden;
        }
        .wizard-progress-fill {
          height: 100%;
          background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
          border-radius: 888px;
        }
        .wizard-progress-text {
          font-size: 10px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.10px;
          display: block;
          margin-bottom: var(--space-4);
        }
        .wizard-steps {
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
          border-top: 1px solid var(--color-border);
          padding-top: var(--space-4);
        }
        .wizard-step {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .wizard-step-indicator {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 1px solid var(--color-border);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .wizard-step-indicator.completed {
          background: #46AFB8;
          border-color: #46AFB8;
        }
        .wizard-step-indicator.active {
          border: 2px solid #46AFB8;
          background: transparent;
        }
        .wizard-step-label {
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          line-height: 150%;
          letter-spacing: -0.14px;
        }
        .wizard-step-label.inactive {
          font-weight: 400;
          color: var(--color-primary);
        }
        .wizard-step-label.active {
          color: var(--color-accent);
        }
        .wizard-main {
          flex: 1;
          min-width: 0;
        }
        .wizard-header {
          margin-bottom: var(--space-4);
        }
        .wizard-title {
          font-size: 18px;
          font-weight: 500;
          color: var(--color-accent);
          margin-bottom: var(--space-2);
        }
        .wizard-description {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          line-height: 100%;
        }
        .wizard-loading,
        .wizard-error {
          padding: var(--space-8);
          text-align: center;
          color: var(--color-primary);
        }
        .wizard-error {
          color: #dc2626;
        }
        .preview-chat-panel {
          background: var(--color-secondary);
          border: 1px solid #E5E7EB;
          border-radius: 10px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          height: 580px;
        }
        .preview-chat-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-4);
          border-bottom: 1px solid #E5E7EB;
        }
        .preview-chat-title {
          font-size: 16px;
          font-weight: 500;
          color: #1F2937;
          letter-spacing: -0.44px;
        }
        .preview-clear-btn {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          background: none;
          border: none;
          cursor: pointer;
          font-size: 14px;
          font-weight: 500;
          color: var(--color-primary);
        }
        .preview-clear-btn:hover {
          color: var(--color-accent);
        }
        .chat-messages {
          flex: 1;
          overflow-y: auto;
          padding: var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-3);
        }
        .chat-empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          text-align: center;
          padding: var(--space-6);
        }
        .chat-empty-icon {
          margin-bottom: var(--space-4);
          opacity: 0.67;
        }
        .chat-empty-title {
          font-size: 20px;
          font-weight: 600;
          color: var(--color-accent);
          margin-bottom: var(--space-3);
          letter-spacing: -0.60px;
        }
        .chat-empty-text {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          line-height: 21px;
          letter-spacing: -0.14px;
          max-width: 332px;
        }
        .chat-message {
          max-width: 80%;
          padding: var(--space-3) var(--space-4);
          border-radius: 12px;
        }
        .chat-message.user {
          align-self: flex-end;
          background: linear-gradient(135deg, #46AFB8, #62D1D8);
          color: white;
        }
        .chat-message.assistant {
          align-self: flex-start;
          background: var(--color-light);
          color: var(--color-accent);
        }
        .chat-message-content {
          font-size: 14px;
          line-height: 1.5;
        }
        .chat-message-content.typing {
          opacity: 0.7;
          font-style: italic;
        }
        .chat-input-bar {
          border-top: 1px solid var(--color-border);
          padding: var(--space-3) var(--space-4);
        }
        .chat-textarea {
          width: 100%;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-3);
          font-size: 14px;
          font-family: var(--font-family-primary);
          color: var(--color-accent);
          resize: none;
          outline: none;
          margin-bottom: var(--space-3);
        }
        .chat-textarea::placeholder {
          color: var(--color-primary);
        }
        .chat-textarea:focus {
          border-color: #46AFB8;
        }
        .chat-input-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .chat-input-tags {
          display: flex;
          gap: var(--space-2);
        }
        .chat-input-tag {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: 5px 12px;
          background: var(--color-light);
          border-radius: 8px;
          font-size: 14px;
          color: var(--color-primary);
          cursor: pointer;
        }
        .chat-input-buttons {
          display: flex;
          gap: var(--space-2);
        }
        .chat-action-btn {
          width: 30px;
          height: 30px;
          border-radius: 58px;
          border: 1px solid var(--color-border);
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 0.15s;
        }
        .chat-action-btn:hover {
          background: rgba(0, 0, 0, 0.02);
        }
        .chat-action-btn.send {
          background: #46AFB8;
          border-color: #46AFB8;
        }
        .chat-action-btn.send:hover {
          background: #3a9ca5;
        }
        .chat-action-btn.send:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .chat-action-btn.send img {
          filter: brightness(0) invert(1);
        }
        .wizard-footer {
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          display: flex;
          justify-content: flex-end;
          gap: var(--space-4);
          padding: var(--space-4) var(--space-6);
          background: var(--color-secondary);
          border-radius: 8px;
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          z-index: 10;
        }
        .wizard-btn-secondary {
          padding: 12px 16px;
          border: 1px solid #46AFB8;
          border-radius: 8px;
          background: var(--color-secondary);
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          cursor: pointer;
          transition: background 0.15s;
        }
        .wizard-btn-secondary:hover {
          background: rgba(70, 175, 184, 0.05);
        }
        .wizard-btn-primary {
          padding: 12px 16px;
          border: none;
          border-radius: 8px;
          background: #46AFB8;
          font-size: 14px;
          font-weight: 500;
          color: var(--color-secondary);
          cursor: pointer;
          min-width: 120px;
          transition: background 0.15s;
        }
        .wizard-btn-primary:hover {
          background: #3a9ca5;
        }
        @media (max-width: 768px) {
          .wizard-content {
            flex-direction: column;
          }
          .wizard-sidebar {
            width: 100%;
          }
          .preview-chat-panel {
            height: 450px;
          }
        }
      `}</style>
    </Layout>
  );
}