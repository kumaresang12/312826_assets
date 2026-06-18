import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, create_chat, send_chat_message } from '../api-client';

export default function HomePage() {
  const navigate = useNavigate();
  const [inputValue, setInputValue] = useState('');
  const [selectedAgent, setSelectedAgent] = useState('Agent');
  const [selectedMode, setSelectedMode] = useState('Auto');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeCard, setActiveCard] = useState(0);

  const handleSubmit = async () => {
    if (!inputValue.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const chat = await create_chat({});
      await send_chat_message(chat.id, { content: inputValue.trim() });
      navigate(`/chats/${chat.id}`);
    } catch {
      // handle error silently
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCardClick = (prompt: string) => {
    setInputValue(prompt);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="home-page">
      <div className="home-bg-effects">
        <div className="home-bg-ellipse home-bg-ellipse-1" />
        <div className="home-bg-ellipse home-bg-ellipse-2" />
        <div className="home-bg-ellipse home-bg-ellipse-3" />
        <div className="home-bg-ellipse home-bg-ellipse-4" />
        <div className="home-bg-ellipse home-bg-ellipse-5" />
        <div className="home-bg-ellipse home-bg-ellipse-6" />
      </div>
      <div className="home-orb-container">
        <div className="home-orb home-orb-outer" />
        <div className="home-orb home-orb-border" />
        <div className="home-orb home-orb-inner-1" />
        <div className="home-orb home-orb-inner-2" />
        <div className="home-orb home-orb-inner-3" />
        <div className="home-orb-decoration home-orb-deco-1" />
        <div className="home-orb-deco-group">
          <div className="home-orb-deco-2" />
          <div className="home-orb-deco-3" />
          <div className="home-orb-deco-4" />
          <div className="home-orb-deco-5" />
          <div className="home-orb-deco-ring-1" />
          <div className="home-orb-deco-ring-2" />
          <div className="home-orb-deco-dot" />
        </div>
      </div>
      <div className="home-content">
        <div className="home-header-row">
          <div>
            <span className="home-title">Reinvent </span>
            <span className="home-subtitle">What's Next.</span>
          </div>
          <div className="home-prompt-library" onClick={() => navigate('/marketplace')}>
            <span className="home-prompt-library-text">Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="" className="home-prompt-library-arrow" />
          </div>
        </div>
        <div className="home-cards">
          <div className="home-card" onClick={() => handleCardClick('Identify the next best move for your client and account')}>
            <img src={`${BASE}/icons/stars-01.svg`} alt="" className="home-card-icon" />
            <p className="home-card-text">
              Identify the <strong>next best move</strong> for your client and account​
            </p>
          </div>
          <div className="home-card" onClick={() => handleCardClick('Surface white-space and growth opportunities')}>
            <img src={`${BASE}/icons/stars-01.svg`} alt="" className="home-card-icon" />
            <p className="home-card-text">
              Surface <strong>white-space and growth opportunities</strong>
            </p>
          </div>
          <div className="home-card" onClick={() => handleCardClick('Identify next-wave reinvention opportunities in client processes')}>
            <img src={`${BASE}/icons/stars-01.svg`} alt="" className="home-card-icon" />
            <p className="home-card-text">
              Identify <strong>next-wave reinvention opportunities</strong> in client processes
            </p>
          </div>
        </div>
        <div className="home-dots">
          <div className={`home-dot ${activeCard === 0 ? 'active' : 'inactive'}`} />
          <div className={`home-dot ${activeCard === 1 ? 'active' : 'inactive'}`} />
          <div className={`home-dot ${activeCard === 2 ? 'active' : 'inactive'}`} />
        </div>
        <div className="home-chat-input">
          <input
            type="text"
            className="home-chat-placeholder"
            placeholder="Ask anything"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            style={{
              background: 'transparent',
              border: 'none',
              outline: 'none',
              width: '100%',
              fontSize: '14px',
              fontFamily: 'Inter',
              color: 'rgba(29, 22, 61, 1)',
            }}
          />
          <div className="home-chat-bottom">
            <div className="home-chat-selectors">
              <button className="home-chat-selector">
                <span className="home-chat-selector-text">{selectedAgent}</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="" className="home-chat-selector-icon" />
              </button>
              <button className="home-chat-selector">
                <span className="home-chat-selector-text">{selectedMode}</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="" className="home-chat-selector-icon" />
              </button>
            </div>
            <div className="home-chat-actions">
              <button className="home-chat-action-btn">
                <img src={`${BASE}/icons/plus.svg`} alt="Add" />
              </button>
              <button className="home-chat-action-btn">
                <img src={`${BASE}/icons/microphone-01.svg`} alt="Voice" />
              </button>
              <button className="home-chat-action-btn submit" onClick={handleSubmit} disabled={isSubmitting}>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="Send" />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="home-footer">
        <span className="home-footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
    </div>
  );
}