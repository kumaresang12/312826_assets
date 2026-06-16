import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, create_chat, send_chat_message } from '../api-client';
import type { ChatAgentType } from '../types';

const AIStartersPage: React.FC = () => {
  const navigate = useNavigate();
  const [inputValue, setInputValue] = useState('');
  const [agentType, setAgentType] = useState<ChatAgentType>('auto');
  const [isAgentDropdownOpen, setIsAgentDropdownOpen] = useState(false);
  const [isAutoDropdownOpen, setIsAutoDropdownOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || sending) return;
    setSending(true);
    try {
      const chat = await create_chat({ agent_type: agentType });
      await send_chat_message(chat.id, { content: inputValue.trim() });
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      setToast((e as Error).message);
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

  const promptCards = [
    {
      text: (
        <>Identify the <strong>next best move</strong> for your client and account​</>
      )
    },
    {
      text: (
        <>Surface <strong>white-space and growth opportunities</strong> </>
      )
    },
    {
      text: (
        <>Identify <strong>next-wave reinvention opportunities</strong> in client processes</>
      )
    }
  ];

  React.useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <div className="ai-starters-page">
      <div className="ai-starters-bg-effects">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
        <div className="bg-ellipse bg-ellipse-4" />
        <div className="bg-ellipse bg-ellipse-5" />
        <div className="bg-ellipse bg-ellipse-6" />
      </div>
      <div className="ai-starters-hero">
        <div className="ai-starters-orb">
          <div className="orb-outer" />
          <div className="orb-inner-fill" />
          <div className="orb-gradient-fill" />
          <div className="orb-white-fill" />
          <div className="orb-decorative-circles">
            <div className="orb-deco-1" />
            <div className="orb-deco-2" />
            <div className="orb-deco-3" />
            <div className="orb-deco-4" />
            <div className="orb-ring-1" />
            <div className="orb-ring-2" />
            <div className="orb-dot" />
          </div>
          <div className="orb-small-dot" />
        </div>
        <div className="ai-starters-content">
          <div className="ai-starters-title-row">
            <span className="ai-starters-title">Reinvent </span>
            <span className="ai-starters-subtitle">What's Next.</span>
            <a className="ai-starters-prompt-link" href="#" onClick={(e) => e.preventDefault()}>
              <span className="ai-starters-prompt-link-text">Prompt Library</span>
              <img src={`${BASE}/icons/arrow-3-1.svg`} alt="Arrow" style={{ width: 14, height: 14 }} />
            </a>
          </div>
          <div className="ai-starters-cards">
            {promptCards.map((card, idx) => (
              <div key={idx} className="ai-starter-card">
                <div className="ai-starter-card-border" />
                <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" className="ai-starter-card-icon" />
                <p className="ai-starter-card-text">{card.text}</p>
              </div>
            ))}
          </div>
          <div className="ai-starters-dots">
            <div className="ai-starter-dot active" />
            <div className="ai-starter-dot" />
            <div className="ai-starter-dot" />
          </div>
          <div className="ai-starters-input-container">
            <input
              type="text"
              className="ai-starters-input-field"
              placeholder="Ask anything"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <div className="ai-starters-input-actions">
              <div className="ai-starters-dropdowns">
                <div
                  className="ai-starters-dropdown"
                  onClick={() => setIsAgentDropdownOpen(!isAgentDropdownOpen)}
                >
                  <span className="ai-starters-dropdown-text">Agent</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" />
                </div>
                <div
                  className="ai-starters-dropdown"
                  onClick={() => setIsAutoDropdownOpen(!isAutoDropdownOpen)}
                >
                  <span className="ai-starters-dropdown-text">Auto</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" />
                </div>
              </div>
              <div className="ai-starters-input-buttons">
                <button className="ai-starters-btn" type="button">
                  <img src={`${BASE}/icons/plus.svg`} alt="Plus" />
                </button>
                <button className="ai-starters-btn" type="button">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="Microphone" />
                </button>
                <button
                  className="ai-starters-btn"
                  type="button"
                  onClick={handleSendMessage}
                  disabled={sending || !inputValue.trim()}
                  style={{ opacity: sending || !inputValue.trim() ? 0.5 : 1 }}
                >
                  <img src={`${BASE}/icons/arrow-3.svg`} alt="Send" style={{ transform: 'rotate(-90deg)' }} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="ai-starters-footer">
        <span className="ai-starters-footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};

export default AIStartersPage;