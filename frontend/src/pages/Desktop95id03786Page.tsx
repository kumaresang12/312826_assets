import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, create_chat } from '../api-client';
export default function AIChatHomePage() {
  const navigate = useNavigate();
  const [agentOpen, setAgentOpen] = useState(false);
  const [modeOpen, setModeOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState('Agent');
  const [selectedMode, setSelectedMode] = useState('Auto');
  const [inputValue, setInputValue] = useState('');
  const [sending, setSending] = useState(false);
  const handleSend = async () => {
    if (!inputValue.trim() || sending) return;
    setSending(true);
    try {
      const chat = await create_chat({ title: inputValue.slice(0, 50) || 'New Chat' });
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error(e);
    } finally {
      setSending(false);
    }
  };
  const handlePromptClick = (text: string) => {
    setInputValue(text);
  };
  return (
    <div className="ai-chat-page">
      <div className="ai-chat-bg">
        <div className="ai-bg-ellipse ai-bg-ellipse-1" />
        <div className="ai-bg-ellipse ai-bg-ellipse-2" />
        <div className="ai-bg-ellipse ai-bg-ellipse-3" />
        <div className="ai-bg-ellipse ai-bg-ellipse-4" />
        <div className="ai-bg-ellipse ai-bg-ellipse-5" />
        <div className="ai-bg-ellipse ai-bg-ellipse-6" />
        <div className="ai-orb-container">
          <div className="ai-orb-outer" />
          <div className="ai-orb-inner-blur" />
          <div className="ai-orb-glow" />
          <div className="ai-orb-white" />
          <div className="ai-orb-ring" />
          <div className="ai-orb-bubbles">
            <div className="ai-bubble ai-bubble-1" />
            <div className="ai-bubble ai-bubble-2" />
            <div className="ai-bubble ai-bubble-3" />
            <div className="ai-bubble ai-bubble-4" />
            <div className="ai-bubble ai-bubble-ring-1" />
            <div className="ai-bubble ai-bubble-ring-2" />
            <div className="ai-bubble ai-bubble-dot" />
          </div>
          <div className="ai-bubble-highlight">
            <img src={`${BASE}/icons/ellipse-1162.svg`} alt="" style={{ width: 19, height: 19, opacity: 0.3 }} />
          </div>
        </div>
      </div>
      <div className="ai-chat-content">
        <button className="ai-prompt-library-link" onClick={() => {}}>
          <span className="ai-prompt-library-text">Prompt Library</span>
          <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" style={{ width: 14, height: 2 }} />
        </button>
        <div className="ai-chat-hero">
          <span className="ai-chat-title">Reinvent </span>
          <span className="ai-chat-subtitle">What's Next.</span>
        </div>
        <div className="ai-prompt-cards">
          <div className="ai-prompt-card" onClick={() => handlePromptClick('Identify the next best move for your client and account')}>
            <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="ai-prompt-card-icon" />
            <p className="ai-prompt-card-text">
              Identify the <strong>next best move</strong> for your client and account
            </p>
          </div>
          <div className="ai-prompt-card" onClick={() => handlePromptClick('Surface white-space and growth opportunities')}>
            <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="ai-prompt-card-icon" />
            <p className="ai-prompt-card-text">
              Surface <strong>white-space and growth opportunities</strong>
            </p>
          </div>
          <div className="ai-prompt-card" onClick={() => handlePromptClick('Identify next-wave reinvention opportunities in client processes')}>
            <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="ai-prompt-card-icon" />
            <p className="ai-prompt-card-text">
              Identify <strong>next-wave reinvention opportunities</strong> in client processes
            </p>
          </div>
        </div>
        <div className="ai-carousel-dots">
          <div className="ai-carousel-dot active" />
          <div className="ai-carousel-dot" />
          <div className="ai-carousel-dot" />
        </div>
        <div className="ai-chat-input-container">
          <input
            type="text"
            className="ai-chat-input-placeholder"
            placeholder="Ask anything"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            style={{ border: 'none', outline: 'none', background: 'transparent', width: '100%', fontSize: 14, fontFamily: 'var(--font-family)' }}
          />
          <div className="ai-chat-input-row">
            <div className="ai-chat-selectors">
              <button className="ai-chat-selector" onClick={() => setAgentOpen(!agentOpen)}>
                <span className="ai-chat-selector-text">{selectedAgent}</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="ai-chat-selector-icon" />
              </button>
              <button className="ai-chat-selector" onClick={() => setModeOpen(!modeOpen)}>
                <span className="ai-chat-selector-text">{selectedMode}</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="ai-chat-selector-icon" />
              </button>
            </div>
            <div className="ai-chat-actions">
              <button className="ai-chat-action-btn" onClick={() => {}}>
                <img src={`${BASE}/icons/plus.svg`} alt="plus" className="ai-chat-action-icon" />
              </button>
              <button className="ai-chat-action-btn" onClick={() => {}}>
                <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" className="ai-chat-action-icon" />
              </button>
              <div className="ai-chat-send-divider">
                <img src={`${BASE}/icons/arrow-3.svg`} alt="" style={{ width: 1, height: 13 }} />
              </div>
              <button className="ai-chat-action-btn" onClick={handleSend} disabled={sending}>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ width: 13, height: 1, transform: 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
        </div>
      </div>
      <span className="ai-chat-footer">© 2026 Accenture. All rights reserved.</span>
    </div>
  );
}