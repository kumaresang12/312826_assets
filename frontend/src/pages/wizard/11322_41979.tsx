import { useState, useRef, useEffect } from 'react';
import { useAgentCreation, PreviewMessage } from '../../contexts/AgentCreationContext';
import { update_agent, preview_agent, clear_agent_preview, BASE } from '../../api-client';
interface Step5Props {
  onToast: (msg: string) => void;
}
export default function Step5Preview({ onToast }: Step5Props) {
  const { formData, updateFormData, nextStep, prevStep } = useAgentCreation();
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [formData.previewMessages]);
  const handleSendMessage = async () => {
    if (!message.trim() || !formData.agentId) return;
    const userMessage: PreviewMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: message,
      timestamp: new Date().toISOString(),
    };
    updateFormData({
      previewMessages: [...formData.previewMessages, userMessage],
    });
    setMessage('');
    setSending(true);
    try {
      const response = await preview_agent(formData.agentId, { message: message.trim() });
      const assistantMessage: PreviewMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: response.response,
        timestamp: new Date().toISOString(),
      };
      updateFormData({
        previewMessages: [...formData.previewMessages, userMessage, assistantMessage],
      });
    } catch (e) {
      onToast((e as Error).message);
    } finally {
      setSending(false);
    }
  };
  const handleClearChat = async () => {
    if (!formData.agentId) return;
    try {
      await clear_agent_preview(formData.agentId);
      updateFormData({ previewMessages: [] });
      onToast('Chat cleared');
    } catch (e) {
      onToast((e as Error).message);
    }
  };
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };
  const handleNext = async () => {
    if (!formData.agentId) {
      onToast('Agent not created. Please go back to step 1.');
      return;
    }
    setLoading(true);
    try {
      await update_agent(formData.agentId, { current_step: 6 });
      nextStep();
    } catch (e) {
      onToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <>
      <div className="wizard-header">
        <h1 className="wizard-title">Preview Your Agent</h1>
        <p className="wizard-subtitle">
          Chat with your agent live using the instructions you defined. Refine before publishing.
        </p>
      </div>
      <div className="wizard-form" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div className="preview-container">
          <div className="preview-header">
            <h3 className="preview-title">{formData.agentName || 'Research Assistant'} - Live Test</h3>
            <button className="preview-clear" onClick={handleClearChat}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M2 4H14M5 4V3C5 2.5 5.5 2 6 2H10C10.5 2 11 2.5 11 3V4M13 4V13C13 13.5 12.5 14 12 14H4C3.5 14 3 13.5 3 13V4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              Clear Chat
            </button>
          </div>
          <div className="preview-body">
            {formData.previewMessages.length === 0 && (
              <div className="preview-message">
                <div className="preview-avatar" />
                <div className="preview-message-content">
                  <div className="preview-message-sender">Preview Agent</div>
                  <div className="preview-message-text">
                    Hello! I'm your {formData.agentName || 'Research Assistant'}. I can help you analyze data, summarize reports, and more. Try asking me a question!
                  </div>
                </div>
              </div>
            )}
            {formData.previewMessages.map((msg) => (
              <div key={msg.id} className="preview-message">
                <div
                  className="preview-avatar"
                  style={{
                    background:
                      msg.role === 'user'
                        ? 'linear-gradient(180deg, #B7A8F9, #FFD2D4)'
                        : 'linear-gradient(135deg, var(--color-teal), var(--color-gold))',
                  }}
                />
                <div className="preview-message-content">
                  <div className="preview-message-sender">
                    {msg.role === 'user' ? 'You' : formData.agentName || 'Preview Agent'}
                  </div>
                  <div className="preview-message-text">{msg.content}</div>
                </div>
              </div>
            ))}
            {sending && (
              <div className="preview-message">
                <div className="preview-avatar" />
                <div className="preview-message-content">
                  <div className="preview-message-sender">{formData.agentName || 'Preview Agent'}</div>
                  <div className="preview-message-text">
                    <span className="loading-spinner" />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          <div className="preview-input">
            <div className="chat-input-wrapper">
              <textarea
                className="chat-input"
                placeholder="Type here"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                rows={2}
              />
              <div className="chat-input-actions">
                <div className="chat-input-left">
                  <div className="chat-dropdown">
                    <span>Agent</span>
                    <svg width="9" height="5" viewBox="0 0 9 5" fill="none">
                      <path d="M1 1L4.5 4L8 1" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div className="chat-dropdown">
                    <span>Auto</span>
                    <svg width="9" height="5" viewBox="0 0 9 5" fill="none">
                      <path d="M1 1L4.5 4L8 1" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
                <div className="chat-input-right">
                  <button className="chat-icon-btn">
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path d="M5 1V9M1 5H9" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </button>
                  <button className="chat-icon-btn">
                    <svg width="11" height="15" viewBox="0 0 11 15" fill="none">
                      <path d="M5.5 1V9M5.5 9C3.5 9 2 7.5 2 5.5M5.5 9C7.5 9 9 7.5 9 5.5M2 11H9" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="wizard-footer">
        <button className="btn btn-secondary" onClick={prevStep}>
          Previous
        </button>
        <button className="btn btn-primary" onClick={handleNext} disabled={loading}>
          {loading ? <span className="loading-spinner" /> : 'Next'}
        </button>
      </div>
    </>
  );
}