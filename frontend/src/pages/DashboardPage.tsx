import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { create_chat, send_chat_message } from '../api-client';
import type { AgentMode } from '../types';
import { AGENT_MODE_OPTIONS } from '../types';
const PROMPT_CARDS = [
  { id: 1, text: 'Identify the next best move for your client and account', highlight: ['next best', 'move'] },
  { id: 2, text: 'Surface white-space and growth opportunities', highlight: ['white-space', 'growth opportunities'] },
  { id: 3, text: 'Identify next-wave reinvention opportunities in client processes', highlight: ['next-wave', 'reinvention opportunities'] },
];
export default function DashboardPage() {
  const navigate = useNavigate();
  const [activeSlide, setActiveSlide] = useState(0);
  const [agentMode, setAgentMode] = useState<AgentMode>('auto');
  const [showAgentDropdown, setShowAgentDropdown] = useState(false);
  const [showModeDropdown, setShowModeDropdown] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [sending, setSending] = useState(false);
  const handleCardClick = async (text: string) => {
    setSending(true);
    try {
      const chat = await create_chat({ title: text.slice(0, 50) });
      await send_chat_message(chat.id, { content: text, agent_mode: agentMode });
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error(e);
    } finally {
      setSending(false);
    }
  };
  const handleSendMessage = async () => {
    if (!inputValue.trim() || sending) return;
    setSending(true);
    try {
      const chat = await create_chat({ title: inputValue.slice(0, 50) });
      await send_chat_message(chat.id, { content: inputValue, agent_mode: agentMode });
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error(e);
    } finally {
      setSending(false);
    }
  };
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };
  const formatCardText = (text: string, highlights: string[]) => {
    let result = text;
    highlights.forEach(h => {
      result = result.replace(h, `<strong>${h}</strong>`);
    });
    return <span dangerouslySetInnerHTML={{ __html: result }} />;
  };
  const formatAgentMode = (mode: AgentMode) => {
    return mode.charAt(0).toUpperCase() + mode.slice(1);
  };
  return (
    <div className="dashboard-page">
      <div className="dashboard-bg">
        <div className="dashboard-bg-ellipse e1" />
        <div className="dashboard-bg-ellipse e2" />
        <div className="dashboard-bg-ellipse e3" />
        <div className="dashboard-bg-ellipse e4" />
        <div className="dashboard-bg-ellipse e5" />
        <div className="dashboard-bg-ellipse e6" />
      </div>
      <div className="dashboard-orb">
        <div className="dashboard-orb-inner">
          <div className="dashboard-orb-glow" />
          <div className="dashboard-orb-white" />
        </div>
        <svg className="dashboard-orb-bubbles" viewBox="0 0 160 127" fill="none">
          <ellipse cx="49.5" cy="77" rx="49.5" ry="50" fill="url(#bubbleGrad1)" fillOpacity="0.3" style={{ filter: 'blur(37px)' }} />
          <ellipse cx="96.5" cy="40" rx="25.5" ry="26" fill="url(#bubbleGrad1)" fillOpacity="0.3" style={{ filter: 'blur(37px)' }} />
          <ellipse cx="128.5" cy="21" rx="10.5" ry="11" fill="url(#bubbleGrad1)" fillOpacity="0.3" style={{ filter: 'blur(37px)' }} />
          <ellipse cx="124" cy="36" rx="36" ry="36" fill="url(#bubbleGrad1)" fillOpacity="0.2" style={{ filter: 'blur(37px)' }} />
          <ellipse cx="48" cy="76.5" rx="35" ry="35.5" stroke="#FDFEFD" strokeWidth="8" style={{ filter: 'blur(4px)' }} />
          <ellipse cx="101" cy="37" rx="13" ry="13" stroke="#FDFEFD" strokeWidth="3" style={{ filter: 'blur(3px)' }} />
          <ellipse cx="128" cy="18" rx="4" ry="4" fill="#FDFEFD" style={{ filter: 'blur(3px)' }} />
          <defs>
            <linearGradient id="bubbleGrad1" x1="0%" y1="0%" x2="100%" y2="100%" gradientTransform="rotate(157)">
              <stop offset="0%" stopColor="#9FDCE1" />
              <stop offset="100%" stopColor="#EFE3CB" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-hero-title">
            <h1>Reinvent</h1>
            <span>What's Next.</span>
          </div>
          <div className="dashboard-prompt-library">
            <span>Prompt Library</span>
            <svg viewBox="0 0 14 2" fill="none">
              <line x1="0" y1="1" x2="14" y2="1" stroke="#46AFB8" strokeWidth="2" />
            </svg>
          </div>
        </div>
        <div className="dashboard-cards">
          {PROMPT_CARDS.map((card) => (
            <div
              key={card.id}
              className="dashboard-card"
              onClick={() => !sending && handleCardClick(card.text)}
              style={{ opacity: sending ? 0.6 : 1, cursor: sending ? 'wait' : 'pointer' }}
            >
              <div className="dashboard-card-border" />
              <div className="dashboard-card-icon">
                <svg viewBox="0 0 26 26" fill="none">
                  <path d="M13 1L15.5 8.5L23 6L17.5 11.5L25 13L17.5 14.5L23 20L15.5 17.5L13 25L10.5 17.5L3 20L8.5 14.5L1 13L8.5 11.5L3 6L10.5 8.5L13 1Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="dashboard-card-text">
                {formatCardText(card.text, card.highlight)}
              </div>
            </div>
          ))}
        </div>
        <div className="dashboard-dots">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`dashboard-dot ${activeSlide === i ? 'active' : ''}`}
              onClick={() => setActiveSlide(i)}
            />
          ))}
        </div>
        <div className="dashboard-chat-input">
          <div className="dashboard-chat-input-top">
            <input
              type="text"
              className="dashboard-chat-input-placeholder"
              placeholder="Ask anything"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={sending}
              style={{ width: '100%', border: 'none', background: 'transparent', outline: 'none', font: 'inherit' }}
            />
          </div>
          <div className="dashboard-chat-input-bottom">
            <div className="dashboard-chat-dropdowns">
              <div
                className="dashboard-chat-dropdown"
                onClick={() => { setShowAgentDropdown(!showAgentDropdown); setShowModeDropdown(false); }}
                style={{ position: 'relative' }}
              >
                <span>Agent</span>
                <svg viewBox="0 0 18 18">
                  <path d="M5 7l4 4 4-4" />
                </svg>
              </div>
              <div
                className="dashboard-chat-dropdown"
                onClick={() => { setShowModeDropdown(!showModeDropdown); setShowAgentDropdown(false); }}
                style={{ position: 'relative' }}
              >
                <span>{formatAgentMode(agentMode)}</span>
                <svg viewBox="0 0 18 18">
                  <path d="M5 7l4 4 4-4" />
                </svg>
                {showModeDropdown && (
                  <div style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    marginTop: 4,
                    background: '#FFFFFF',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                    zIndex: 10,
                    minWidth: 100
                  }}>
                    {AGENT_MODE_OPTIONS.map((mode) => (
                      <div
                        key={mode}
                        onClick={(e) => { e.stopPropagation(); setAgentMode(mode); setShowModeDropdown(false); }}
                        style={{
                          padding: '8px 12px',
                          cursor: 'pointer',
                          fontSize: 14,
                          color: agentMode === mode ? 'var(--color-surface)' : 'var(--color-accent)',
                          background: agentMode === mode ? 'var(--color-surface-light)' : 'transparent'
                        }}
                      >
                        {formatAgentMode(mode)}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="dashboard-chat-actions">
              <button className="dashboard-chat-action" aria-label="Add attachment">
                <svg viewBox="0 0 12 12">
                  <path d="M6 1v10M1 6h10" />
                </svg>
              </button>
              <button className="dashboard-chat-action mic" aria-label="Voice input">
                <svg viewBox="0 0 12 17">
                  <rect x="2" y="1" width="8" height="11" rx="4" />
                  <path d="M1 9a5 5 0 0010 0" />
                  <path d="M6 14v2" />
                </svg>
              </button>
              <button
                className="dashboard-chat-action send"
                aria-label="Send message"
                onClick={handleSendMessage}
                disabled={sending || !inputValue.trim()}
              >
                <svg viewBox="0 0 13 13">
                  <path d="M6.5 1v11M1 6l5.5-5 5.5 5" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}