import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_agent, chat_with_agent } from '../api-client';
import { useAgentCreationWizard, AgentCreationWizardState } from '../contexts/AgentCreationWizardContext';
import type { ChatMessageResponse, AgentResponse } from '../types';

const WIZARD_STEPS = [
  { label: 'Identity', completed: true },
  { label: 'Instructions', completed: true },
  { label: 'Intelligence', completed: true },
  { label: 'Knowledge', completed: true },
  { label: 'Test & Preview', active: true },
  { label: 'Publish', inactive: true }
];

export default function AgentCreatePreviewPage() {
  const navigate = useNavigate();
  const { state: wizardState, setState: setWizardState } = useAgentCreationWizard();
  const [messages, setMessages] = useState<ChatMessageResponse[]>([]);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [agent, setAgent] = useState<AgentResponse | null>(null);
  const [inputValue, setInputValue] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedbackMap, setFeedbackMap] = useState<Record<string, 'up' | 'down' | null>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchAgent = async () => {
      if (!wizardState.agentId) return;
      try {
        const response = await get_agent(wizardState.agentId);
        setAgent(response);
      } catch (e) {
        setError((e as Error).message);
      }
    };
    fetchAgent();
  }, [wizardState.agentId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || !wizardState.agentId || isSending) return;
    const userMessage: ChatMessageResponse = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: inputValue.trim(),
      response_time_ms: null,
      created_at: new Date().toISOString()
    };
    setMessages((prev: ChatMessageResponse[]) => [...prev, userMessage]);
    setInputValue('');
    setIsSending(true);
    setError(null);
    try {
      const response = await chat_with_agent(wizardState.agentId, { message: userMessage.content });
      setMessages((prev: ChatMessageResponse[]) => [...prev, response]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsSending(false);
    }
  };

  const handleClearChat = () => {
    setMessages([]);
    setFeedbackMap({});
  };

  const handleCopyResponse = async (content: string, id: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (e) {
      console.error('Failed to copy:', e);
    }
  };

  const handleFeedback = (messageId: string, type: 'up' | 'down') => {
    setFeedbackMap((prev: Record<string, 'up' | 'down' | null>) => ({
      ...prev,
      [messageId]: prev[messageId] === type ? null : type
    }));
  };

  const handleNext = () => {
    setWizardState((prev: AgentCreationWizardState) => ({
      ...prev,
      currentStep: 6
    }));
    navigate('/agents/create/publish');
  };

  const handlePrevious = () => {
    navigate('/agents/create/knowledge');
  };

  const handleClose = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const agentName = agent?.name || wizardState.identity?.name || 'Research Assistant';

  return (
    <Layout>
      <div className="wizard-page-container">
        <style>{`
          .wizard-page-container {
            display: flex;
            min-height: calc(100vh - var(--topbar-height));
            background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
            position: relative;
          }
          .wizard-sidebar {
            width: 197px;
            min-width: 197px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: var(--radius-sm);
            margin: var(--space-4);
            padding: var(--space-4);
            display: flex;
            flex-direction: column;
            gap: var(--space-4);
          }
          .wizard-sidebar-header {
            display: flex;
            flex-direction: column;
            gap: var(--space-2);
          }
          .wizard-sidebar-title {
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            color: #1D163D;
            letter-spacing: -0.14px;
          }
          .wizard-progress-bar {
            height: 6px;
            background: rgba(223, 231, 232, 0.6);
            border-radius: 888px;
            overflow: hidden;
          }
          .wizard-progress-fill {
            height: 100%;
            width: 80%;
            background: linear-gradient(153deg, #46AFB8, #D9A439);
            border-radius: 888px;
          }
          .wizard-progress-text {
            font-size: var(--font-size-xs);
            color: #74777A;
            letter-spacing: -0.10px;
          }
          .wizard-steps {
            display: flex;
            flex-direction: column;
            gap: var(--space-5);
            margin-top: var(--space-4);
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
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          .wizard-step-indicator.completed {
            background: #46AFB8;
          }
          .wizard-step-indicator.active {
            border: 2px solid #46AFB8;
            background: transparent;
          }
          .wizard-step-indicator.inactive {
            border: 1px solid var(--color-border);
            background: transparent;
          }
          .wizard-step-label {
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            color: #1D163D;
            line-height: 150%;
            letter-spacing: -0.14px;
          }
          .wizard-step-label.inactive {
            font-weight: var(--font-weight-regular);
            color: #74777A;
          }
          .wizard-main {
            flex: 1;
            display: flex;
            flex-direction: column;
            padding: var(--space-4);
            padding-left: 0;
          }
          .wizard-content {
            flex: 1;
            display: flex;
            gap: var(--space-6);
          }
          .wizard-form-area {
            flex: 1;
            max-width: 771px;
          }
          .wizard-header {
            margin-bottom: var(--space-6);
          }
          .wizard-header-title {
            font-size: var(--font-size-2xl);
            font-weight: var(--font-weight-medium);
            color: #1D163D;
            margin-bottom: var(--space-2);
          }
          .wizard-header-subtitle {
            font-size: var(--font-size-md);
            color: #74777A;
            line-height: 100%;
          }
          .preview-chat-panel {
            background: #FFFFFF;
            border: 1px solid #E5E7EB;
            border-radius: 10px;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            height: 680px;
          }
          .chat-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: var(--space-4);
            border-bottom: 1px solid #E5E7EB;
            min-height: 53px;
          }
          .chat-header-title {
            font-size: var(--font-size-lg);
            font-weight: var(--font-weight-medium);
            color: #1F2937;
            letter-spacing: -0.44px;
            line-height: 27px;
          }
          .clear-chat-btn {
            display: flex;
            align-items: center;
            gap: var(--space-1);
            background: none;
            border: none;
            cursor: pointer;
            padding: var(--space-1);
          }
          .clear-chat-btn img {
            width: 14px;
            height: 14px;
          }
          .clear-chat-btn span {
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            color: #74777A;
          }
          .clear-chat-btn:hover span {
            color: #1D163D;
          }
          .chat-messages {
            flex: 1;
            overflow-y: auto;
            padding: var(--space-4);
            display: flex;
            flex-direction: column;
          }
          .chat-empty-state {
            flex: 1;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: var(--space-8);
          }
          .preview-agent-icon {
            width: 98px;
            height: 98px;
            position: relative;
            margin-bottom: var(--space-4);
          }
          .preview-agent-ring {
            position: absolute;
            border-radius: 50%;
          }
          .preview-agent-ring-outer {
            width: 98px;
            height: 98px;
            border: 2px solid;
            border-image: linear-gradient(to bottom right, #E5C990, #46AFB8) 1;
            opacity: 0.5;
          }
          .preview-agent-ring-inner {
            width: 76px;
            height: 76px;
            top: 11px;
            left: 11px;
            border: 2px solid;
            border-image: linear-gradient(to bottom right, #E5C990, #46AFB8) 1;
            opacity: 0.7;
          }
          .preview-agent-ring-center {
            width: 40px;
            height: 40px;
            top: 29px;
            left: 29px;
            border: 12px solid transparent;
            background: linear-gradient(to bottom right, #E5C990, #46AFB8);
            border-radius: 50%;
            opacity: 0.3;
          }
          .chat-empty-title {
            font-size: 20px;
            font-weight: var(--font-weight-semibold);
            color: #1D163D;
            margin-bottom: var(--space-2);
            letter-spacing: -0.60px;
            line-height: 21px;
            text-align: center;
          }
          .chat-empty-subtitle {
            font-size: var(--font-size-md);
            color: #74777A;
            text-align: center;
            max-width: 332px;
            line-height: 21px;
            letter-spacing: -0.14px;
          }
          .chat-message {
            margin-bottom: var(--space-4);
            max-width: 80%;
          }
          .chat-message.user {
            align-self: flex-end;
            background: #46AFB8;
            color: #FFFFFF;
            padding: var(--space-3) var(--space-4);
            border-radius: var(--radius-sm);
          }
          .chat-message.assistant {
            align-self: flex-start;
          }
          .assistant-content {
            background: #F5F8F8;
            padding: var(--space-3) var(--space-4);
            border-radius: var(--radius-sm);
            color: #1D163D;
            font-size: var(--font-size-md);
            line-height: 150%;
          }
          .assistant-actions {
            display: flex;
            align-items: center;
            gap: var(--space-4);
            margin-top: var(--space-2);
          }
          .assistant-action {
            display: flex;
            align-items: center;
            gap: var(--space-1);
            background: none;
            border: none;
            cursor: pointer;
            padding: 0;
          }
          .assistant-action img {
            width: 16px;
            height: 16px;
          }
          .assistant-action span {
            font-size: 11px;
            color: #74777A;
            line-height: 150%;
            letter-spacing: -0.12px;
          }
          .assistant-action.active img {
            filter: brightness(0) saturate(100%) invert(58%) sepia(52%) saturate(407%) hue-rotate(131deg) brightness(95%) contrast(89%);
          }
          .typing-indicator {
            display: flex;
            gap: 4px;
            padding: var(--space-3) var(--space-4);
            background: #F5F8F8;
            border-radius: var(--radius-sm);
            align-self: flex-start;
          }
          .typing-dot {
            width: 8px;
            height: 8px;
            background: #74777A;
            border-radius: 50%;
            animation: typing 1.4s infinite ease-in-out;
          }
          .typing-dot:nth-child(1) { animation-delay: 0s; }
          .typing-dot:nth-child(2) { animation-delay: 0.2s; }
          .typing-dot:nth-child(3) { animation-delay: 0.4s; }
          @keyframes typing {
            0%, 60%, 100% { transform: translateY(0); }
            30% { transform: translateY(-4px); }
          }
          .chat-input-wrapper {
            padding: var(--space-4);
            border-top: 1px solid #E5E7EB;
          }
          .chat-input-container {
            border: 1px solid var(--color-border);
            border-radius: var(--radius-sm);
            padding: var(--space-3);
          }
          .chat-input {
            width: 100%;
            border: none;
            outline: none;
            font-size: var(--font-size-md);
            font-family: var(--font-family-primary);
            color: #1D163D;
            background: transparent;
            resize: none;
            line-height: 20px;
            letter-spacing: -0.35px;
          }
          .chat-input::placeholder {
            color: #74777A;
          }
          .chat-input-actions {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-top: var(--space-3);
          }
          .chat-input-left {
            display: flex;
            align-items: center;
            gap: var(--space-3);
          }
          .chat-input-right {
            display: flex;
            align-items: center;
            gap: var(--space-2);
          }
          .input-select {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            padding: 5px var(--space-3);
            background: #F5F8F8;
            border-radius: var(--radius-sm);
            cursor: pointer;
          }
          .input-select span {
            font-size: var(--font-size-md);
            color: #74777A;
            line-height: 21px;
            letter-spacing: -0.28px;
          }
          .input-select img {
            width: 18px;
            height: 18px;
          }
          .input-icon-btn {
            width: 30px;
            height: 30px;
            display: flex;
            align-items: center;
            justify-content: center;
            border: 1px solid var(--color-border);
            border-radius: 58px;
            background: none;
            cursor: pointer;
          }
          .input-icon-btn img {
            width: 18px;
            height: 18px;
          }
          .send-btn {
            width: 30px;
            height: 30px;
            display: flex;
            align-items: center;
            justify-content: center;
            border: 1px solid var(--color-border);
            border-radius: 58px;
            background: none;
            cursor: pointer;
          }
          .send-btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }
          .send-btn img {
            width: 12px;
            height: 12px;
          }
          .wizard-chat-preview {
            width: 353px;
            min-width: 353px;
          }
          .chat-preview-content {
            font-size: var(--font-size-md);
            color: #1D163D;
            line-height: 150%;
            letter-spacing: -0.15px;
          }
          .chat-preview-actions {
            display: flex;
            align-items: center;
            gap: var(--space-4);
            margin-top: var(--space-6);
          }
          .chat-preview-action {
            display: flex;
            align-items: center;
            gap: var(--space-1);
          }
          .chat-preview-action img {
            width: 16px;
            height: 16px;
          }
          .chat-preview-action span {
            font-size: 11px;
            color: #74777A;
            line-height: 150%;
            letter-spacing: -0.12px;
          }
          .wizard-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: var(--space-3) var(--space-6);
            background: #FFFEFE;
            border-radius: var(--radius-sm);
            box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
            margin-top: var(--space-4);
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
            font-family: var(--font-family-primary);
            color: #1D163D;
            cursor: pointer;
            transition: background-color 0.2s ease;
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
            min-width: 120px;
            background: #46AFB8;
            border: none;
            border-radius: var(--radius-sm);
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            font-family: var(--font-family-primary);
            color: #FFFFFF;
            cursor: pointer;
            transition: background-color 0.2s ease;
          }
          .btn-next:hover:not(:disabled) {
            background: #3D9BA3;
          }
          .btn-next:disabled {
            opacity: 0.7;
            cursor: not-allowed;
          }
          .error-banner {
            padding: var(--space-3) var(--space-4);
            background: #FEF2F2;
            border: 1px solid #FCA5A5;
            border-radius: 6px;
            color: #DC2626;
            margin-bottom: var(--space-4);
          }
          .tab-bar {
            display: flex;
            align-items: center;
            border-bottom: 1px solid var(--color-border);
            margin-bottom: var(--space-4);
            position: relative;
          }
          .tab-item {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            padding: var(--space-2) var(--space-3);
            font-size: var(--font-size-sm);
            color: #1D163D;
            cursor: pointer;
            border: none;
            background: none;
            position: relative;
          }
          .tab-item.active::after {
            content: '';
            position: absolute;
            bottom: -1px;
            left: 0;
            right: 0;
            height: 2px;
            background: linear-gradient(90deg, #1D163D, #FFFFFF);
          }
          .tab-close {
            width: 16px;
            height: 16px;
            cursor: pointer;
          }
          .tab-add {
            width: 14px;
            height: 14px;
            margin-left: var(--space-2);
            cursor: pointer;
          }
          .check-icon {
            width: 10px;
            height: 10px;
          }
        `}</style>
        <div className="wizard-sidebar">
          <div className="wizard-sidebar-header">
            <span className="wizard-sidebar-title">Create Agent</span>
            <div className="wizard-progress-bar">
              <div className="wizard-progress-fill"></div>
            </div>
            <span className="wizard-progress-text">80% completed</span>
          </div>
          <div className="wizard-steps">
            {WIZARD_STEPS.map((step) => (
              <div key={step.label} className="wizard-step">
                <div className={`wizard-step-indicator ${step.completed ? 'completed' : step.active ? 'active' : 'inactive'}`}>
                  {step.completed && (
                    <img src={`${BASE}/icons/check.svg`} alt="" className="check-icon" />
                  )}
                </div>
                <span className={`wizard-step-label ${step.inactive ? 'inactive' : ''}`}>{step.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="wizard-main">
          <div className="tab-bar">
            <button className="tab-item active">
              <span>Agent creation</span>
              <img src={`${BASE}/icons/agent-creation-6.svg`} alt="Close" className="tab-close" onClick={handleClose} />
            </button>
            <img src={`${BASE}/icons/plus.svg`} alt="Add" className="tab-add" />
          </div>
          <div className="wizard-content">
            <div className="wizard-form-area">
              <div className="wizard-header">
                <h1 className="wizard-header-title">Preview Your Agent</h1>
                <p className="wizard-header-subtitle">Chat with your agent live using the instructions you defined. Refine before publishing.</p>
              </div>
              {error && (
                <div className="error-banner" role="alert">{error}</div>
              )}
              <div className="preview-chat-panel">
                <div className="chat-header">
                  <span className="chat-header-title">{agentName} - Live Test</span>
                  <button className="clear-chat-btn" onClick={handleClearChat}>
                    <img src={`${BASE}/icons/container-12.svg`} alt="" />
                    <span>Clear Chat</span>
                  </button>
                </div>
                <div className="chat-messages">
                  {messages.length === 0 ? (
                    <div className="chat-empty-state">
                      <div className="preview-agent-icon">
                        <img src={`${BASE}/icons/container-13.svg`} alt="" style={{ width: 98, height: 98 }} />
                      </div>
                      <div className="chat-empty-title">Preview Agent</div>
                      <div className="chat-empty-subtitle">
                        Hello! I'm your {agentName}. I can help you analyze data, summarize reports, and find insights. Try asking me a question!
                      </div>
                    </div>
                  ) : (
                    <>
                      {messages.map((msg) => (
                        <div key={msg.id} className={`chat-message ${msg.role}`}>
                          {msg.role === 'user' ? (
                            msg.content
                          ) : (
                            <>
                              <div className="assistant-content">{msg.content}</div>
                              <div className="assistant-actions">
                                {msg.response_time_ms !== null && (
                                  <div className="assistant-action">
                                    <img src={`${BASE}/icons/clock.svg`} alt="Time" />
                                    <span>{Math.round(msg.response_time_ms / 1000)}s</span>
                                  </div>
                                )}
                                <button
                                  className={`assistant-action ${copiedId === msg.id ? 'active' : ''}`}
                                  onClick={() => handleCopyResponse(msg.content, msg.id)}
                                >
                                  <img src={`${BASE}/icons/copy-06.svg`} alt="Copy" />
                                </button>
                                <button
                                  className={`assistant-action ${feedbackMap[msg.id] === 'up' ? 'active' : ''}`}
                                  onClick={() => handleFeedback(msg.id, 'up')}
                                >
                                  <img src={`${BASE}/icons/thumbs-up.svg`} alt="Like" />
                                </button>
                                <button
                                  className={`assistant-action ${feedbackMap[msg.id] === 'down' ? 'active' : ''}`}
                                  onClick={() => handleFeedback(msg.id, 'down')}
                                >
                                  <img src={`${BASE}/icons/thumbs-down.svg`} alt="Dislike" />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                      {isSending && (
                        <div className="typing-indicator">
                          <div className="typing-dot"></div>
                          <div className="typing-dot"></div>
                          <div className="typing-dot"></div>
                        </div>
                      )}
                      <div ref={messagesEndRef} />
                    </>
                  )}
                </div>
                <div className="chat-input-wrapper">
                  <div className="chat-input-container">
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
                        <div className="input-select">
                          <span>Agent</span>
                          <img src={`${BASE}/icons/chevron-down.svg`} alt="" />
                        </div>
                        <div className="input-select">
                          <span>Auto</span>
                          <img src={`${BASE}/icons/chevron-down.svg`} alt="" />
                        </div>
                      </div>
                      <div className="chat-input-right">
                        <button className="input-icon-btn">
                          <img src={`${BASE}/icons/plus.svg`} alt="Add" />
                        </button>
                        <button className="input-icon-btn">
                          <img src={`${BASE}/icons/microphone-01.svg`} alt="Voice" />
                        </button>
                        <button
                          className="send-btn"
                          onClick={handleSendMessage}
                          disabled={!inputValue.trim() || isSending}
                        >
                          <img src={`${BASE}/icons/arrow-3-2.svg`} alt="Send" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="wizard-chat-preview">
              <p className="chat-preview-content">
                Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
              </p>
              <div className="chat-preview-actions">
                <div className="chat-preview-action">
                  <img src={`${BASE}/icons/clock.svg`} alt="Time" />
                  <span>2s</span>
                </div>
                <img src={`${BASE}/icons/copy-06.svg`} alt="Copy" style={{ width: 16, height: 16, cursor: 'pointer' }} />
                <img src={`${BASE}/icons/thumbs-up.svg`} alt="Like" style={{ width: 16, height: 16, cursor: 'pointer' }} />
                <img src={`${BASE}/icons/thumbs-down.svg`} alt="Dislike" style={{ width: 16, height: 16, cursor: 'pointer' }} />
                <img src={`${BASE}/icons/container-6.svg`} alt="More" style={{ width: 16, height: 16, cursor: 'pointer' }} />
              </div>
            </div>
          </div>
          <div className="wizard-footer">
            <button type="button" className="btn-previous" onClick={handlePrevious}>
              Previous
            </button>
            <button type="button" className="btn-next" onClick={handleNext}>
              Next
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}