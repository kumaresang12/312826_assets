import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { BASE, get_agent, preview_agent, clear_agent_preview, update_agent } from '../api-client';
import type { AgentResponse } from '../types';

export default function AgentCreatePreviewPage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [agent, setAgent] = useState<AgentResponse | null>(null);
  const [previewMessages, setPreviewMessages] = useState<Array<{ role: string; content: string }>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isResponding, setIsResponding] = useState(false);
  const [messageInput, setMessageInput] = useState('');

  const fetchAgent = async () => {
    if (!state.agentId) {
      setIsLoading(false);
      return;
    }
    try {
      const data = await get_agent(state.agentId);
      setAgent(data);
    } catch (e) {
      console.error('Failed to load agent:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAgent();
  }, [state.agentId]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !state.agentId || isResponding) return;
    const userMsg = messageInput.trim();
    setPreviewMessages((prev) => [...prev, { role: 'user', content: userMsg }]);
    setMessageInput('');
    setIsResponding(true);
    try {
      const response = await preview_agent(state.agentId, { message: userMsg });
      setPreviewMessages((prev) => [...prev, { role: 'assistant', content: response.assistant_response }]);
    } catch (e) {
      setPreviewMessages((prev) => [...prev, { role: 'assistant', content: 'Error: Unable to get response.' }]);
    } finally {
      setIsResponding(false);
    }
  };

  const handleClearChat = async () => {
    if (!state.agentId) return;
    try {
      await clear_agent_preview(state.agentId);
      setPreviewMessages([]);
    } catch (e) {
      console.error('Failed to clear chat:', e);
    }
  };

  const handleNext = async () => {
    if (!state.agentId) return;
    try {
      await update_agent(state.agentId, { current_step: 6 });
      setState((prev) => ({ ...prev, currentStep: 6 }));
      navigate('/agents/create/publish');
    } catch (e) {
      console.error('Failed to update agent:', e);
    }
  };

  const agentName = agent?.name || state.identity?.name || 'Research Assistant';

  return (
    <Layout>
      <style>{`
        .preview-page {
          padding: var(--space-6);
          padding-top: 72px;
          min-height: 100vh;
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
        }
        .preview-layout {
          display: flex;
          gap: var(--space-6);
          max-width: 1200px;
          margin: 0 auto;
        }
        .preview-sidebar {
          width: 197px;
          min-width: 197px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding: var(--space-4);
        }
        .preview-main {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
        }
        .preview-header-section {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .preview-title {
          font-size: var(--font-size-2xl);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          line-height: 100%;
        }
        .preview-subtitle {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-regular);
          color: var(--color-primary);
          line-height: 100%;
        }
        .sidebar-title {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          margin-bottom: var(--space-2);
        }
        .sidebar-progress-wrap {
          margin-bottom: var(--space-4);
        }
        .sidebar-progress-text {
          font-size: var(--font-size-xs);
          color: var(--color-primary);
          margin-bottom: var(--space-2);
        }
        .sidebar-progress-bar {
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          overflow: hidden;
        }
        .sidebar-progress-fill {
          height: 100%;
          width: 83%;
          background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
          border-radius: 888px;
        }
        .sidebar-divider {
          height: 1px;
          background: var(--color-border);
          margin: var(--space-4) 0;
        }
        .sidebar-steps {
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
        }
        .sidebar-step {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .sidebar-step-icon {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .sidebar-step-icon.completed {
          background: #46AFB8;
        }
        .sidebar-step-icon.active {
          border: 2px solid #46AFB8;
          background: transparent;
        }
        .sidebar-step-icon.pending {
          border: 1px solid var(--color-border);
          background: transparent;
        }
        .sidebar-step-label {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          line-height: 150%;
        }
        .sidebar-step-label.pending {
          font-weight: var(--font-weight-regular);
          color: var(--color-primary);
        }
        .preview-panel {
          background: #FFFFFF;
          border: 1px solid #E5E7EB;
          border-radius: 10px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          height: 680px;
        }
        .preview-panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-4);
          border-bottom: 1px solid #E5E7EB;
          height: 53px;
        }
        .preview-panel-title {
          font-size: var(--font-size-lg);
          font-weight: var(--font-weight-medium);
          color: #1F2937;
          line-height: 27px;
        }
        .clear-chat-btn {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          background: transparent;
          border: none;
          cursor: pointer;
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-primary);
        }
        .clear-chat-btn:hover {
          color: var(--color-accent);
        }
        .preview-messages {
          flex: 1;
          overflow-y: auto;
          padding: var(--space-4);
          display: flex;
          flex-direction: column;
        }
        .preview-empty {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: var(--space-8);
        }
        .preview-avatar {
          width: 98px;
          height: 98px;
          margin-bottom: var(--space-4);
          position: relative;
        }
        .preview-avatar-ring {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          border: 2px solid transparent;
          background: linear-gradient(135deg, #E5C990, #46AFB8) border-box;
          -webkit-mask: linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          opacity: 0.5;
        }
        .preview-avatar-inner {
          position: absolute;
          top: 11px;
          left: 11px;
          width: 76px;
          height: 76px;
          border-radius: 50%;
          border: 2px solid transparent;
          background: linear-gradient(135deg, #E5C990, #46AFB8) border-box;
          -webkit-mask: linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          opacity: 0.7;
        }
        .preview-avatar-core {
          position: absolute;
          top: 29px;
          left: 29px;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          border: 12px solid transparent;
          background: linear-gradient(135deg, #E5C990, #46AFB8) border-box;
          -webkit-mask: linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          opacity: 0.3;
        }
        .preview-agent-name {
          font-size: 20px;
          font-weight: var(--font-weight-semibold);
          color: var(--color-accent);
          line-height: 21px;
          margin-bottom: var(--space-3);
        }
        .preview-agent-desc {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-regular);
          color: var(--color-primary);
          line-height: 21px;
          max-width: 332px;
        }
        .message-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .message-item {
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
        }
        .message-item.user {
          align-items: flex-end;
        }
        .message-item.assistant {
          align-items: flex-start;
        }
        .message-bubble {
          max-width: 70%;
          padding: var(--space-3) var(--space-4);
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          line-height: 21px;
        }
        .message-item.user .message-bubble {
          background: #46AFB8;
          color: #FFFFFF;
        }
        .message-item.assistant .message-bubble {
          background: #F5F8F8;
          color: var(--color-accent);
        }
        .typing-indicator {
          display: flex;
          gap: 4px;
          padding: var(--space-3) var(--space-4);
          background: #F5F8F8;
          border-radius: var(--radius-sm);
          width: fit-content;
        }
        .typing-dot {
          width: 8px;
          height: 8px;
          background: var(--color-primary);
          border-radius: 50%;
          animation: typing 1.4s infinite ease-in-out;
        }
        .typing-dot:nth-child(2) { animation-delay: 0.2s; }
        .typing-dot:nth-child(3) { animation-delay: 0.4s; }
        @keyframes typing {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-4px); }
        }
        .preview-input {
          padding: var(--space-4);
          border-top: 1px solid #E5E7EB;
        }
        .preview-input-form {
          display: flex;
          flex-direction: column;
          gap: var(--space-3);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding: var(--space-3);
        }
        .preview-input-field {
          border: none;
          outline: none;
          font-size: var(--font-size-md);
          font-family: var(--font-family);
          color: var(--color-accent);
          resize: none;
          min-height: 40px;
        }
        .preview-input-field::placeholder {
          color: var(--color-primary);
        }
        .preview-input-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .preview-input-left {
          display: flex;
          gap: var(--space-2);
        }
        .preview-input-right {
          display: flex;
          gap: var(--space-2);
        }
        .input-pill {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          padding: 5px var(--space-3);
          background: #F5F8F8;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          color: var(--color-primary);
        }
        .input-icon-btn {
          width: 30px;
          height: 30px;
          border-radius: 58px;
          border: 1px solid var(--color-border);
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .input-icon-btn:hover {
          background: #F5F8F8;
        }
        .footer-actions {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-4);
          background: #FFFEFE;
          border-radius: var(--radius-sm);
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
        }
        .btn-previous {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          background: #FFFFFF;
          border: 1px solid #46AFB8;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          cursor: pointer;
          min-width: 96px;
        }
        .btn-previous:hover {
          background: #F5F8F8;
        }
        .btn-next {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          background: #46AFB8;
          border: none;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #FFFFFF;
          cursor: pointer;
          min-width: 120px;
        }
        .btn-next:hover {
          background: #3a9aa3;
        }
        .loading-skeleton {
          background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite;
          border-radius: var(--radius-sm);
        }
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
      <div className="preview-page">
        <div className="preview-layout">
          <aside className="preview-sidebar">
            <div className="sidebar-title">Create Agent</div>
            <div className="sidebar-progress-wrap">
              <div className="sidebar-progress-text">80% completed</div>
              <div className="sidebar-progress-bar">
                <div className="sidebar-progress-fill" />
              </div>
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-steps">
              <div className="sidebar-step">
                <div className="sidebar-step-icon completed">
                  <img src={`${BASE}/icons/check.svg`} alt="check" style={{ width: 10, height: 10 }} />
                </div>
                <span className="sidebar-step-label">Identity</span>
              </div>
              <div className="sidebar-step">
                <div className="sidebar-step-icon completed">
                  <img src={`${BASE}/icons/check.svg`} alt="check" style={{ width: 10, height: 10 }} />
                </div>
                <span className="sidebar-step-label">Instructions</span>
              </div>
              <div className="sidebar-step">
                <div className="sidebar-step-icon completed">
                  <img src={`${BASE}/icons/check.svg`} alt="check" style={{ width: 10, height: 10 }} />
                </div>
                <span className="sidebar-step-label">Intelligence</span>
              </div>
              <div className="sidebar-step">
                <div className="sidebar-step-icon completed">
                  <img src={`${BASE}/icons/check.svg`} alt="check" style={{ width: 10, height: 10 }} />
                </div>
                <span className="sidebar-step-label">Knowledge</span>
              </div>
              <div className="sidebar-step">
                <div className="sidebar-step-icon active" />
                <span className="sidebar-step-label">Test & Preview</span>
              </div>
              <div className="sidebar-step">
                <div className="sidebar-step-icon pending" />
                <span className="sidebar-step-label pending">Publish</span>
              </div>
            </div>
          </aside>
          <div className="preview-main">
            <div className="preview-header-section">
              <h1 className="preview-title">Preview Your Agent</h1>
              <p className="preview-subtitle">Chat with your agent live using the instructions you defined. Refine before publishing.</p>
            </div>
            <div className="preview-panel">
              <div className="preview-panel-header">
                <span className="preview-panel-title">{agentName} - Live Test</span>
                <button className="clear-chat-btn" onClick={handleClearChat}>
                  <img src={`${BASE}/icons/container-12.svg`} alt="clear" style={{ width: 14, height: 14 }} />
                  Clear Chat
                </button>
              </div>
              <div className="preview-messages">
                {isLoading ? (
                  <div className="preview-empty">
                    <div className="loading-skeleton" style={{ width: 98, height: 98, borderRadius: '50%', marginBottom: 16 }} />
                    <div className="loading-skeleton" style={{ width: 150, height: 22, marginBottom: 12 }} />
                    <div className="loading-skeleton" style={{ width: 280, height: 42 }} />
                  </div>
                ) : previewMessages.length === 0 ? (
                  <div className="preview-empty">
                    <div className="preview-avatar">
                      <div className="preview-avatar-ring" />
                      <div className="preview-avatar-inner" />
                      <div className="preview-avatar-core" />
                    </div>
                    <div className="preview-agent-name">Preview Agent</div>
                    <div className="preview-agent-desc">
                      Hello! I'm your {agentName}. I can help you analyze data, summarize reports, and find insights. Try asking me a question!
                    </div>
                  </div>
                ) : (
                  <div className="message-list">
                    {previewMessages.map((msg, idx) => (
                      <div key={idx} className={`message-item ${msg.role}`}>
                        <div className="message-bubble">{msg.content}</div>
                      </div>
                    ))}
                    {isResponding && (
                      <div className="message-item assistant">
                        <div className="typing-indicator">
                          <div className="typing-dot" />
                          <div className="typing-dot" />
                          <div className="typing-dot" />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="preview-input">
                <form className="preview-input-form" onSubmit={handleSendMessage}>
                  <input
                    type="text"
                    className="preview-input-field"
                    placeholder="Type here"
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    disabled={isResponding}
                  />
                  <div className="preview-input-actions">
                    <div className="preview-input-left">
                      <div className="input-pill">
                        <span>Agent</span>
                        <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: 18, height: 18 }} />
                      </div>
                      <div className="input-pill">
                        <span>Auto</span>
                        <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: 18, height: 18 }} />
                      </div>
                    </div>
                    <div className="preview-input-right">
                      <button type="button" className="input-icon-btn">
                        <img src={`${BASE}/icons/plus.svg`} alt="add" style={{ width: 18, height: 18 }} />
                      </button>
                      <button type="button" className="input-icon-btn">
                        <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" style={{ width: 18, height: 18 }} />
                      </button>
                      <button type="submit" className="input-icon-btn" disabled={isResponding}>
                        <img src={`${BASE}/icons/arrow-3-2.svg`} alt="send" style={{ width: 12, height: 12 }} />
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
            <div className="footer-actions">
              <button type="button" className="btn-previous" onClick={() => navigate('/agents/create/knowledge')}>
                Previous
              </button>
              <button type="button" className="btn-next" onClick={handleNext}>
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}